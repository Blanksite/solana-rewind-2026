<div align="center">

# Rewind 2026 — Your Money Rhythm on Solana

### *Solana Wrapped 2026 & Personal Money-Habit Coach*

[![Track: Consumer Apps](https://img.shields.io/badge/Track-Consumer_Apps-C8FF62?style=for-the-badge&labelColor=09090E)](https://superteam.fun/earn/t/Ariefffnh)
[![Powered by CoinGecko Onchain API](https://img.shields.io/badge/Powered_by-CoinGecko_Onchain_API-3EE8B5?style=for-the-badge&labelColor=09090E)](https://docs.coingecko.com/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-white?style=for-the-badge&labelColor=09090E)](https://nextjs.org/)
[![Zero Wallet Connect](https://img.shields.io/badge/Wallet_Connect-None_Required-9E7BFF?style=for-the-badge&labelColor=09090E)](#3-live-sample-wallets-instant-5s-judge-loop)

**Built for Long Tail — A CoinGecko API Hackathon on Solana (CoinGecko API × Superteam Earn)**

*Heavy CoinGecko Analyst on-chain math under the hood. Calm, human-language answers on screen — zero trader jargon, zero wallet-connect walls.*

</div>

---

## What Is Rewind 2026?

Most crypto analytics apps overwhelm everyday people with multi-tab trader terminals, raw slippage tables, and intimidating wallet-connect popups.

**Rewind 2026** turns any Solana wallet's real on-chain swap history into a **5-Slide Interactive Story + Personal Money-Habit Coach + 12.5-Second Shareable Recap Video** in under 2 seconds:

1. **Slide 1 · Your 2026 Solana Persona** — Classifies your on-chain rhythm into a relatable archetype (*The Impatient Prophet*, *The Spark Chaser*, *The Calm Collector*, or *The Early Sniper*) paired with your personal **Tempo BPM**.
2. **Slide 2 · Best & Worst Moments** — Surfaces your brightest catch, sharpest pullback, plain-English win rate, and a **"Sold Too Soon" timing counterfactual** computed from real post-exit pool price action — each backed by 1:1 Solscan links.
3. **Slide 3 · The #1 Habit Costing You Money** — Diagnoses the behavioral pattern quietly draining returns (zero jargon: no *OHLCV*, *FDV*, or *slippage* on story slides) and benchmarks your signature token against patient **Top Holders**.
4. **Slide 4 · Your 2027 Personal Rule** — Replays your real 2026 trades under one calm, concrete habit rule (e.g. *Actual `+1.5%` → Replayed `+17.6%`*) with 1-click safe consumer actions: **Add Weekly Rhythm Reminder (`.ics`)** and **Copy Pre-Swap Checklist**.
5. **Slide 5 · Spotify-Wrapped Recap Video & Privacy-First Card** —
   - **12.5s Kinetic Recap Video Studio (`.mp4` / `.webm`)**: 5 rapid-fire chapters with diagonal color-block wipes, rolling counters, animated post-exit curve, 2027 rule bar-race, and a **real Web Audio beat synthesizer synced to the wallet's exact Tempo BPM** — rendered 100% client-side in **9:16 Reels/TikTok/Story** or **16:9 X Video**.
   - **Studio PNG Cards (`/api/og/[address]`)**: Instant server-rendered `1200×630` X Cards and `1080×1920` Story PNGs with dynamic OpenGraph previews.
   - **1-Tap `"Hide $ Amounts (% Only)"` + `"Mask Wallet"`**: Active by default so dollar balances and USD figures are stripped **at the pixel level** from both videos and PNGs for safe social sharing.

---

## 3 Live Sample Wallets (Instant `<5s` Judge Loop)

No Solana wallet needed to test. Tap any of the 3 curated real on-chain Solana wallets right on the landing page:

| Sample Archetype | Real Solana Address | Tempo Rhythm | What Judges See |
| :--- | :--- | :--- | :--- |
| **The Impatient Prophet** | `7RVBUXG2eP2zYCWbMyYM3bxikEgsn85NYyaDFBUsMkFe` | `132 BPM · Fast-Exit` | Wins ~70% of picks yet finishes near flat — cashes out winners minutes before +300% post-exit rallies. |
| **The Spark Chaser** | `8KsoQCz4LMRk6qRYN5kujh7rv74qt8ArdjJUX4iyybhs` | `158 BPM · Hype Rush` | ~20% win rate — jumps into vertical bursts where 4 in 5 entries pull back fast. |
| **The Calm Collector** | `8ujsLbeWtufjCtbA4fx7Fg4YcD2CtpeBpa5reHiQVhAp` | `82 BPM · Steady Groove` | Selective 35-token year with patient conviction holds and `+108%` net rhythm. |

---

## CoinGecko Pro / Analyst API Integration

All CoinGecko calls execute strictly server-side in [`src/lib/coingecko/client.ts`](src/lib/coingecko/client.ts) (`import 'server-only'`) using the `x-cg-pro-api-key` header against `https://pro-api.coingecko.com/api/v3`.

| # | CoinGecko Analyst Endpoint | Purpose in Rewind 2026 |
| :-: | :--- | :--- |
| 1 | `GET /onchain/wallets/{address}/pnl?networks=solana` | Realized & unrealized PnL per token, win/loss ratio, average entry/exit prices, and capital deployed. |
| 2 | `GET /onchain/wallets/{address}/balances?networks=solana` | Live Solana portfolio holdings and active USD valuations to spot unclosed bag drag. |
| 3 | `GET /onchain/networks/solana/wallets/{address}/trades` | Historical DEX buy/sell swaps with timestamps, pool addresses, and exact `tx_hash` values for 1:1 Solscan proof links. |
| 4 | `GET /onchain/networks/solana/tokens/{token}/pools`<br>`GET /onchain/networks/solana/pools/{pool}/ohlcv/{minute\|hour}` | Pre-buy & post-exit candle analysis around pivotal swaps to compute FOMO spike entries and *"Sold Too Soon"* counterfactuals. |
| 5 | `GET /onchain/networks/solana/tokens/{token}/top_holders?include_pnl_details=true` | Benchmarks the wallet's entry timing and return on its signature token against patient top holders. |

---

## Architecture Overview

```text
Landing Page (/) — Zero Wallet Connect + 3 Live Sample Wallets
        │
        ▼
/wrapped/[address] (Next.js 15 App Router · Node.js Runtime · 15m Server Cache)
        │
        ├──► Stage 1 (Parallel Fan-Out via Promise.all)
        │      • wallets/{address}/pnl?networks=solana
        │      • wallets/{address}/balances?networks=solana
        │      • networks/solana/wallets/{address}/trades
        │
        ├──► Stage 2 (Targeted Deep-Dive on Top 3 Pivotal Tokens)
        │      • tokens/{token}/pools + pools/{pool}/ohlcv/{minute|hour}
        │      • tokens/{token}/top_holders?include_pnl_details=true
        │
        ├──► Behavioral Habit Coach Engine (src/lib/coach/analyzer.ts)
        │      • Persona & BPM Tempo Classifier
        │      • Post-Exit Counterfactual & 2027 Rule Replay Simulator
        │      • 1:1 Solscan Ground-Truth Proof Link Builder
        │
        └──► Privacy-Safe Share Outputs (% Only Default)
               • Client-Side 12.5s Kinetic Canvas + Web Audio Beat Video Export (.mp4 / .webm)
               • Server-Side Dynamic OG / PNG Card Generator (/api/og/[address])
```

---

## Verification & Quality Gates

- **Unplug-Key Proof:** Core Wrapped metrics, counterfactuals, and cohort benchmarks depend directly on live CoinGecko Pro/Analyst endpoints. Removing `COINGECKO_API_KEY` immediately returns a transparent `401` auth error instead of serving fabricated custom wallet results.
- **5-Second Non-Trader UX:** Zero raw jargon (`OHLCV`, `FDV`, `slippage`) on story slides; human-first copy with `<1.7s` cold API orchestration and `<50ms` cached sample loads.
- **Solscan 1:1 Audit Trail:** Every highlighted token and swap links straight to `solscan.io/tx/...`, `solscan.io/token/...`, and `solscan.io/account/...` inside the Slide 2 cards and Slide 5 **Verify On-Chain Proofs** drawer.
- **Strict API Key Hygiene:** `COINGECKO_API_KEY` stays strictly in `.env.local` (git-ignored, `server-only` guarded, zero presence in `.next/static` client bundles).

---

## Local Development

### Prerequisites
- Node.js `20+` (tested on Node `25.x`)
- A **CoinGecko Pro / Analyst API Key**

### Setup & Run
```bash
git clone https://github.com/Blanksite/solana-rewind-2026.git
cd solana-rewind-2026

npm install
cp .env.example .env.local
```

Add your server-side CoinGecko Pro key inside `.env.local`:
```env
COINGECKO_API_KEY=your_coingecko_pro_api_key_here
COINGECKO_BASE_URL=https://pro-api.coingecko.com/api/v3
NEXT_PUBLIC_APP_NAME=Rewind
NEXT_PUBLIC_APP_DOMAIN=solrewind.app
```

Start the app:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and tap any of the 3 live sample wallets (or paste any active Solana wallet address).

### Useful Scripts
```bash
npm run typecheck       # TypeScript strict verification
npm run build           # Production Next.js build
npm run seed:snapshots  # Verify live CoinGecko API latency across all 3 sample wallets
```

---

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                          # Consumer landing screen + 3 live sample wallets
│   ├── wrapped/[address]/page.tsx        # Server-rendered 5-slide story + dynamic OG metadata
│   ├── api/wrapped/[address]/route.ts    # Server-side JSON orchestrator endpoint
│   └── api/og/[address]/route.tsx        # Pixel-level % Only PNG card generator (1200×630 & 1080×1920)
├── components/
│   ├── LandingExperience.tsx             # Zero-friction paste bar & live sample persona cards
│   ├── StoryPlayer.tsx                   # 5-slide Spotify-Wrapped story player & proof drawer
│   └── VideoRecapStudio.tsx              # 12.5s kinetic recap video studio (.mp4 / .webm export)
├── data/
│   └── sample-wallets.ts                 # 3 curated live Solana wallets
├── lib/
│   ├── coingecko/client.ts               # server-only CoinGecko Pro API wrapper
│   ├── coach/analyzer.ts                 # Persona, habit diagnosis & 2027 counterfactual engine
│   ├── coach/orchestrator.ts             # 2-stage parallel fan-out & 15-min server cache
│   ├── video/rewindCanvasRenderer.ts     # 5-chapter Spotify-Wrapped kinetic canvas renderer
│   ├── video/beatAudioEngine.ts          # BPM-synced Web Audio beat synthesizer
│   └── format.ts                         # Human-language formatters & .ics calendar generator
└── types/
    └── wrapped.ts                        # End-to-end TypeScript data contracts
```

---

<div align="center">

Built by **Arief** ([GitHub @Blanksite](https://github.com/Blanksite) · [Superteam Earn](https://superteam.fun/earn/t/Ariefffnh))  
*Powered by CoinGecko Onchain API*

</div>
