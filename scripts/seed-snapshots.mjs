import dns from 'node:dns';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dns.setDefaultResultOrder('ipv4first');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env.local');

if (!fs.existsSync(envPath)) {
  console.error('Missing .env.local');
  process.exit(1);
}

const envRaw = fs.readFileSync(envPath, 'utf8');
const apiKey = envRaw.match(/COINGECKO_API_KEY=(.+)/)?.[1]?.trim();
const baseUrl = (envRaw.match(/COINGECKO_BASE_URL=(.+)/)?.[1]?.trim() || 'https://pro-api.coingecko.com/api/v3').replace(/\/+$/, '');

const SAMPLE_WALLETS = [
  '7RVBUXG2eP2zYCWbMyYM3bxikEgsn85NYyaDFBUsMkFe',
  '8KsoQCz4LMRk6qRYN5kujh7rv74qt8ArdjJUX4iyybhs',
  '8ujsLbeWtufjCtbA4fx7Fg4YcD2CtpeBpa5reHiQVhAp',
];

async function cg(ep) {
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(`${baseUrl}${ep}`, {
        headers: { 'x-cg-pro-api-key': apiKey, accept: 'application/json' },
        signal: AbortSignal.timeout(9500),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} on ${ep}`);
      return await res.json();
    } catch (e) {
      if (i === 1) throw e;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
}

async function main() {
  console.log('Verifying live CoinGecko Pro endpoints across all 3 sample wallets...');
  for (const addr of SAMPLE_WALLETS) {
    const t0 = Date.now();
    const [pnl, bal, trades] = await Promise.all([
      cg(`/onchain/wallets/${addr}/pnl?networks=solana`),
      cg(`/onchain/wallets/${addr}/balances?networks=solana`),
      cg(`/onchain/networks/solana/wallets/${addr}/trades`),
    ]);
    const ms = Date.now() - t0;
    console.log(
      `✓ ${addr.slice(0, 6)}... | tokens=${pnl.data?.attributes?.total_tokens} | holdings=${bal.data?.attributes?.total_holdings} | trades=${trades.data?.length} | ${ms}ms`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
