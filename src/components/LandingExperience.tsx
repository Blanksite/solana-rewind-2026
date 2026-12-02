'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Disc3,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Timer,
  Wallet,
} from 'lucide-react';
import { SAMPLE_WALLETS } from '@/data/sample-wallets';
import { isValidSolanaAddress } from '@/lib/format';

const accentStyles = {
  lime: {
    badge: 'bg-aurora-lime/15 text-aurora-lime border-aurora-lime/30',
    glow: 'hover:border-aurora-lime/50 hover:shadow-[0_0_35px_-10px_rgba(200,255,98,0.35)]',
    dot: 'bg-aurora-lime',
  },
  coral: {
    badge: 'bg-aurora-coral/15 text-aurora-coral border-aurora-coral/30',
    glow: 'hover:border-aurora-coral/50 hover:shadow-[0_0_35px_-10px_rgba(255,107,122,0.35)]',
    dot: 'bg-aurora-coral',
  },
  mint: {
    badge: 'bg-aurora-mint/15 text-aurora-mint border-aurora-mint/30',
    glow: 'hover:border-aurora-mint/50 hover:shadow-[0_0_35px_-10px_rgba(62,232,181,0.35)]',
    dot: 'bg-aurora-mint',
  },
};

export function LandingExperience() {
  const router = useRouter();
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = address.trim();
    if (!trimmed) {
      setError('Paste any Solana wallet address above, or tap a live sample wallet below.');
      return;
    }
    if (trimmed.startsWith('0x')) {
      setError('That looks like an Ethereum (0x) address — paste a Solana wallet address instead.');
      return;
    }
    if (!isValidSolanaAddress(trimmed)) {
      setError('Please enter a valid Solana address (32–44 Base58 characters).');
      return;
    }
    setError(null);
    setIsNavigating(true);
    router.push(`/wrapped/${encodeURIComponent(trimmed)}`);
  }

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
      {/* Top Navbar */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-aurora-lime/15 border border-aurora-lime/30 flex items-center justify-center">
            <Disc3 className="w-5 h-5 text-aurora-lime animate-spin" style={{ animationDuration: '9s' }} />
          </div>
          <div>
            <span className="font-display text-xl font-semibold tracking-tight text-white">
              Rewind
            </span>
            <span className="ml-2 text-[11px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-white/75 font-medium">
              2026 Solana
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-white/65 bg-white/[0.04] border border-white/10 px-3.5 py-1.5 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5 text-aurora-mint" />
          <span>Read-only · Zero wallet connect required</span>
        </div>
      </header>

      {/* Main Hero */}
      <main className="my-auto py-10 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-aurora-lime/10 border border-aurora-lime/25 text-aurora-lime text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Your 2026 Solana Wrapped & Personal Money-Habit Coach</span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.08] text-white mb-5">
            Find your money{' '}
            <span className="italic font-normal text-aurora-lime">rhythm</span> on
            Solana.
          </h1>

          <p className="text-base sm:text-lg text-white/70 max-w-2xl mx-auto leading-relaxed mb-8">
            Paste any Solana wallet to unwrap your 2026 trading persona, see the{' '}
            <span className="text-white font-medium">#1 timing habit</span> quietly
            costing you returns, and get one calm rule for 2027 — in plain English,
            never trader jargon.
          </p>

          {/* Address Input Bar */}
          <form onSubmit={handleSubmit} className="max-w-2xl mx-auto mb-3">
            <div className="glass-velvet p-2 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-2xl focus-within:border-aurora-lime/50 transition-colors">
              <div className="flex items-center gap-3 flex-1 px-3 py-2">
                <Wallet className="w-5 h-5 text-white/40 shrink-0" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Paste any Solana wallet address (no connect needed)..."
                  aria-label="Solana wallet address"
                  className="w-full bg-transparent text-sm sm:text-base text-white placeholder:text-white/40 focus:outline-none font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={isNavigating}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-aurora-lime text-obsidian font-semibold text-sm sm:text-base hover:bg-[#d6ff85] active:scale-[0.99] transition-all disabled:opacity-60 shrink-0"
              >
                <span>{isNavigating ? 'Unwrapping...' : 'Unwrap 2026'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {error && (
            <p className="text-xs sm:text-sm text-aurora-coral mt-2 font-medium">
              {error}
            </p>
          )}
        </motion.div>

        {/* 3 Live Sample Wallets (<5s Judge Loop) */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-10 sm:mt-12"
        >
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full bg-aurora-mint animate-ping" />
            <p className="text-xs uppercase tracking-[0.18em] text-white/60 font-semibold">
              Try Instantly (&lt;2s) · Tap a Real On-Chain Solana Wallet
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SAMPLE_WALLETS.map((sample) => {
              const style = accentStyles[sample.accent];
              return (
                <Link
                  key={sample.address}
                  href={`/wrapped/${sample.address}`}
                  prefetch={true}
                  className={`group glass-velvet rounded-2xl p-5 transition-all duration-200 flex flex-col justify-between text-left ${style.glow}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${style.badge}`}
                      >
                        {sample.tempoTag}
                      </span>
                      <span className="font-mono text-xs text-white/45">
                        {sample.shortAddress}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-white group-hover:text-aurora-lime transition-colors mb-1.5">
                      {sample.personaBadge}
                    </h2>

                    <p className="text-sm text-white/65 leading-relaxed mb-4">
                      {sample.hookLine}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-white/75 font-medium">
                      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                      <span>{sample.winRatePreview}</span>
                      <span className="text-white/30">·</span>
                      <span className="font-mono">{sample.netPctPreview}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-white font-semibold group-hover:translate-x-0.5 transition-transform">
                      Play <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </motion.section>

        {/* 3 Consumer Pillars */}
        <section className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left max-w-4xl mx-auto">
          <div className="px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-aurora-lime text-xs font-semibold uppercase tracking-wider mb-1">
              <Timer className="w-3.5 h-3.5" />
              <span>Timing Counterfactuals</span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Checks real post-exit price action to spot when nerves made you sell winners minutes too early.
            </p>
          </div>

          <div className="px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-aurora-mint text-xs font-semibold uppercase tracking-wider mb-1">
              <EyeOff className="w-3.5 h-3.5" />
              <span>12s Recap Video · % Only</span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Export a beat-synced Spotify-Wrapped video reel or PNG card with 1-tap dollar stripping — zero balances exposed.
            </p>
          </div>

          <div className="px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-aurora-violet text-xs font-semibold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>1:1 Solscan Verified</span>
            </div>
            <p className="text-xs text-white/60 leading-relaxed">
              Every highlighted moment links directly to its on-chain Solscan proof so you can trust every number.
            </p>
          </div>
        </section>
      </main>

      {/* Footer Attribution */}
      <footer className="pt-4 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/45">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-aurora-lime" />
          <span>Powered by CoinGecko Onchain API (Analyst Tier)</span>
        </div>
        <div>
          Built for Long Tail: CoinGecko × Superteam Solana Hackathon · Rewind 2026
        </div>
      </footer>
    </div>
  );
}
