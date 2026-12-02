import 'server-only';
import dns from 'node:dns';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore if unsupported in current runtime
}

const DEFAULT_BASE_URL = 'https://pro-api.coingecko.com/api/v3';

export class CoinGeckoApiError extends Error {
  status: number;
  endpoint: string;
  constructor(message: string, status: number, endpoint: string) {
    super(message);
    this.name = 'CoinGeckoApiError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

function getApiKey(): string {
  const key = process.env.COINGECKO_API_KEY?.trim();
  if (!key) {
    throw new CoinGeckoApiError(
      'Missing COINGECKO_API_KEY in server environment (.env.local)',
      401,
      'auth'
    );
  }
  return key;
}

function getBaseUrl(): string {
  return (process.env.COINGECKO_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

async function cgFetch<T>(path: string, revalidateSec = 900): Promise<T> {
  const apiKey = getApiKey();
  const url = `${getBaseUrl()}${path}`;

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'x-cg-pro-api-key': apiKey,
          accept: 'application/json',
        },
        signal: AbortSignal.timeout(9500),
        next: { revalidate: revalidateSec },
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new CoinGeckoApiError(
          `CoinGecko ${res.status} on ${path}: ${errBody.slice(0, 180)}`,
          res.status,
          path
        );
      }

      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (err instanceof CoinGeckoApiError && err.status !== 429 && err.status < 500) {
        throw err;
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new CoinGeckoApiError(`Failed fetching ${path}`, 503, path);
}

// --- Raw CoinGecko Pro / Analyst API Response Shapes ---

export interface CgWalletTokenStat {
  network: string;
  address: string;
  name: string;
  symbol: string;
  decimals: number;
  realized_pnl_usd: string | null;
  unrealized_pnl_usd: string | null;
  average_buy_price_usd: string | null;
  average_sell_price_usd: string | null;
  total_buy_count: number;
  total_sell_count: number;
  total_buy_token_amount: string | null;
  total_sell_token_amount: string | null;
  total_buy_usd: string | null;
  total_sell_usd: string | null;
}

export interface CgWalletPnlResponse {
  data?: {
    id: string;
    type: string;
    attributes?: {
      wallet_address: string;
      total_realized_pnl_usd: string | null;
      total_unrealized_pnl_usd: string | null;
      total_tokens: number;
      token_stats?: CgWalletTokenStat[];
    };
  };
}

export interface CgWalletBalanceItem {
  network: string;
  address: string;
  token_type: string;
  name: string;
  symbol: string;
  decimals: number;
  balance: string;
  price_usd: string | null;
  value_usd: string | null;
  h24_price_change_percentage?: string | null;
}

export interface CgWalletBalancesResponse {
  data?: {
    id: string;
    attributes?: {
      wallet_address: string;
      total_value_usd: string | null;
      total_holdings: number;
      balances?: CgWalletBalanceItem[];
    };
  };
}

export interface CgWalletTradeItem {
  id: string;
  type: string;
  attributes: {
    pool_address: string;
    pool_dex?: string;
    block_number: number;
    block_timestamp: string;
    tx_hash: string;
    tx_from_address: string;
    kind: 'buy' | 'sell' | string;
    from_token_address: string;
    to_token_address: string;
    from_token_amount: string;
    to_token_amount: string;
    price_from_in_usd: string | null;
    price_to_in_usd: string | null;
    volume_in_usd: string | null;
    is_anomalous?: boolean;
  };
}

export interface CgWalletTradesResponse {
  data?: CgWalletTradeItem[];
}

export interface CgPoolsResponse {
  data?: Array<{
    id: string;
    attributes?: {
      address?: string;
      name?: string;
      reserve_in_usd?: string;
    };
  }>;
}

export interface CgOhlcvResponse {
  data?: {
    attributes?: {
      // [timestampSec, open, high, low, close, volume]
      ohlcv_list?: Array<[number, number, number, number, number, number]>;
    };
  };
}

export interface CgTopHolderItem {
  rank: number;
  address: string;
  label: string | null;
  amount: string;
  percentage: string;
  value: string;
  average_buy_price_usd: string | null;
  total_buy_count: number;
  total_sell_count: number;
  unrealized_pnl_usd: string | null;
  unrealized_pnl_percentage: string | null;
  realized_pnl_usd: string | null;
  realized_pnl_percentage: string | null;
  explorer_url?: string;
}

export interface CgTopHoldersResponse {
  data?: {
    attributes?: {
      holders?: CgTopHolderItem[];
    };
  };
}

// --- Endpoint Wrappers (All 5 Required Analyst Endpoints) ---

export async function fetchWalletPnl(address: string): Promise<CgWalletPnlResponse> {
  return cgFetch<CgWalletPnlResponse>(
    `/onchain/wallets/${encodeURIComponent(address)}/pnl?networks=solana`
  );
}

export async function fetchWalletBalances(address: string): Promise<CgWalletBalancesResponse> {
  return cgFetch<CgWalletBalancesResponse>(
    `/onchain/wallets/${encodeURIComponent(address)}/balances?networks=solana`
  );
}

export async function fetchWalletTrades(address: string): Promise<CgWalletTradesResponse> {
  return cgFetch<CgWalletTradesResponse>(
    `/onchain/networks/solana/wallets/${encodeURIComponent(address)}/trades`
  );
}

export async function fetchTokenPools(tokenAddress: string): Promise<CgPoolsResponse> {
  return cgFetch<CgPoolsResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(tokenAddress)}/pools?page=1`
  );
}

export async function fetchPoolOhlcv(params: {
  poolAddress: string;
  timeframe?: 'second' | 'minute' | 'hour';
  aggregate?: number;
  limit?: number;
  beforeTimestamp?: number;
}): Promise<CgOhlcvResponse> {
  const tf = params.timeframe || 'minute';
  const qs = new URLSearchParams();
  if (params.aggregate) qs.set('aggregate', String(params.aggregate));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.beforeTimestamp) qs.set('before_timestamp', String(params.beforeTimestamp));
  return cgFetch<CgOhlcvResponse>(
    `/onchain/networks/solana/pools/${encodeURIComponent(params.poolAddress)}/ohlcv/${tf}?${qs.toString()}`
  );
}

export async function fetchTokenTopHolders(tokenAddress: string): Promise<CgTopHoldersResponse> {
  return cgFetch<CgTopHoldersResponse>(
    `/onchain/networks/solana/tokens/${encodeURIComponent(tokenAddress)}/top_holders?include_pnl_details=true`
  );
}
