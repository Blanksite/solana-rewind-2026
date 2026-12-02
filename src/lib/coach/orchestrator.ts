import 'server-only';
import { unstable_cache } from 'next/cache';
import {
  CoinGeckoApiError,
  fetchPoolOhlcv,
  fetchTokenPools,
  fetchTokenTopHolders,
  fetchWalletBalances,
  fetchWalletPnl,
  fetchWalletTrades,
} from '@/lib/coingecko/client';
import {
  buildWrappedReport,
  extractActionableTokenStats,
  PivotalOhlcvBundle,
} from '@/lib/coach/analyzer';
import { SAMPLE_WALLET_ADDRESSES } from '@/data/sample-wallets';
import { WrappedReport } from '@/types/wrapped';
import fs from 'node:fs';
import path from 'node:path';

function loadVerifiedSnapshotFallback(address: string): WrappedReport | null {
  try {
    const snapPath = path.join(process.cwd(), 'src', 'data', 'verified-snapshots.json');
    if (!fs.existsSync(snapPath)) return null;
    const raw = JSON.parse(fs.readFileSync(snapPath, 'utf8')) as Record<string, WrappedReport>;
    const hit = raw[address];
    if (!hit) return null;
    return {
      ...hit,
      dataSource: 'verified-snapshot-fallback',
    };
  } catch {
    return null;
  }
}

async function generateLiveWrappedReport(address: string): Promise<WrappedReport> {
  const endpointsUsed = new Set<string>();

  // Stage 1: Parallel Core Wallet Fetch (Endpoints #1, #2, #3)
  const [pnlRes, balancesRes, tradesRes] = await Promise.all([
    fetchWalletPnl(address).then((r) => {
      endpointsUsed.add('GET /onchain/wallets/{address}/pnl?networks=solana');
      return r;
    }),
    fetchWalletBalances(address).then((r) => {
      endpointsUsed.add('GET /onchain/wallets/{address}/balances?networks=solana');
      return r;
    }),
    fetchWalletTrades(address).then((r) => {
      endpointsUsed.add('GET /onchain/networks/solana/wallets/{address}/trades');
      return r;
    }),
  ]);

  const rawStats = pnlRes.data?.attributes?.token_stats || [];
  const trades = tradesRes.data || [];

  if (rawStats.length === 0 && trades.length === 0) {
    throw new CoinGeckoApiError(
      'No Solana DEX trading activity found for this wallet address yet. Try an active Solana trader wallet or tap one of the 3 live sample wallets!',
      404,
      'empty_wallet'
    );
  }

  const actionable = extractActionableTokenStats(rawStats, trades);

  // Pick up to 3 most pivotal tokens (top winner, top volume sold, worst loss)
  const sortedWin = [...actionable].sort((a, b) => b.netUsd - a.netUsd);
  const sortedLoss = [...actionable].sort((a, b) => a.netUsd - b.netUsd);
  const sortedSold = [...actionable]
    .filter((t) => t.sellUsd > 5)
    .sort((a, b) => b.sellUsd - a.sellUsd);

  const pivotalMap = new Map<string, (typeof actionable)[number]>();
  for (const candidate of [sortedWin[0], sortedSold[0], sortedLoss[0], sortedWin[1]]) {
    if (candidate && pivotalMap.size < 3) {
      pivotalMap.set(candidate.address, candidate);
    }
  }
  const pivotalTokens = [...pivotalMap.values()];

  // Stage 2: Parallel Deep-Dive on Pivotal Tokens (Endpoints #4 & #5)
  const nowSec = Math.floor(Date.now() / 1000);

  const ohlcvPromises = pivotalTokens.map(async (tok): Promise<PivotalOhlcvBundle | null> => {
    try {
      let poolAddr = tok.poolAddress;
      if (!poolAddr) {
        const poolsRes = await fetchTokenPools(tok.address);
        endpointsUsed.add('GET /onchain/networks/solana/tokens/{token}/pools');
        const firstPool = poolsRes.data?.[0];
        poolAddr =
          firstPool?.attributes?.address || firstPool?.id?.replace(/^solana_/, '');
      }
      if (!poolAddr) return null;

      const refTs = tok.lastSellTs || tok.firstBuyTs;
      const beforeTs = refTs ? Math.min(nowSec, Math.floor(refTs + 3 * 3600)) : undefined;

      const [m5, h1] = await Promise.all([
        fetchPoolOhlcv({
          poolAddress: poolAddr,
          timeframe: 'minute',
          aggregate: 5,
          limit: 48,
          beforeTimestamp: beforeTs,
        }),
        fetchPoolOhlcv({
          poolAddress: poolAddr,
          timeframe: 'hour',
          aggregate: 1,
          limit: 24,
        }),
      ]);
      endpointsUsed.add('GET /onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}');

      return {
        tokenAddress: tok.address,
        poolAddress: poolAddr,
        candles5m: m5.data?.attributes?.ohlcv_list || [],
        candles1h: h1.data?.attributes?.ohlcv_list || [],
      };
    } catch {
      return null;
    }
  });

  const signatureToken = pivotalTokens[0];
  const topHoldersPromise = signatureToken
    ? fetchTokenTopHolders(signatureToken.address)
        .then((res) => {
          endpointsUsed.add(
            'GET /onchain/networks/solana/tokens/{token}/top_holders?include_pnl_details=true'
          );
          return {
            tokenAddress: signatureToken.address,
            tokenSymbol: signatureToken.symbol,
            userPnlPct: signatureToken.pnlPct,
            userAvgBuyPrice: signatureToken.avgBuyPrice,
            response: res,
          };
        })
        .catch(() => undefined)
    : Promise.resolve(undefined);

  const [ohlcvResults, topHoldersTarget] = await Promise.all([
    Promise.all(ohlcvPromises),
    topHoldersPromise,
  ]);

  return buildWrappedReport({
    walletAddress: address,
    pnlRes,
    balancesRes,
    tradesRes,
    ohlcvBundles: ohlcvResults.filter((b): b is PivotalOhlcvBundle => b !== null),
    topHoldersTarget,
    dataSource: 'live-coingecko-pro',
    endpointsUsed: [...endpointsUsed],
  });
}

// 15-minute server-side cache per wallet so repeated views & sample wallets respond in <100ms
const getCachedReport = unstable_cache(
  async (address: string) => generateLiveWrappedReport(address),
  ['solana-rewind-2026-v1'],
  { revalidate: 900 }
);

export async function getWrappedReportForWallet(address: string): Promise<WrappedReport> {
  const clean = address.trim();
  try {
    return await getCachedReport(clean);
  } catch (err) {
    // Graceful rate-limit / transient network fallback ONLY for verified sample wallets
    // Note: Missing API key (401) intentionally does NOT silently fake custom wallets (Unplug-Key Proof!)
    if (
      SAMPLE_WALLET_ADDRESSES.has(clean) &&
      err instanceof CoinGeckoApiError &&
      (err.status === 429 || err.status >= 500)
    ) {
      const snap = loadVerifiedSnapshotFallback(clean);
      if (snap) return snap;
    }
    throw err;
  }
}
