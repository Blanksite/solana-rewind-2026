import { Disc3 } from 'lucide-react';

export default function LoadingWrapped() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center">
      <div className="glass-velvet p-8 sm:p-10 rounded-3xl max-w-md w-full border border-white/10 space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-aurora-lime/15 border border-aurora-lime/30 flex items-center justify-center">
          <Disc3 className="w-7 h-7 text-aurora-lime animate-spin" style={{ animationDuration: '3s' }} />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold text-white mb-2">
            Reading your 2026 rhythm...
          </h2>
          <p className="text-sm text-white/65 leading-relaxed">
            Checking your real Solana swaps, post-exit price action, and smart holder benchmarks via CoinGecko Onchain API.
          </p>
        </div>
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-2/3 bg-aurora-lime rounded-full animate-pulse" />
        </div>
      </div>
    </div>
  );
}
