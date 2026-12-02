'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { VideoRecapStudio } from '@/components/VideoRecapStudio';
import {
  buildPersonalRuleIcs,
  formatPct,
  formatUsd,
} from '@/lib/format';
import { WrappedReport } from '@/types/wrapped';

const SLIDE_TITLES = [
  '2026 Persona',
  'Best & Worst',
  '#1 Money Habit',
  '2027 Rule',
  'Share Video',
];

const AUTO_ADVANCE_MS = 9500;

const themeMap = {
  lime: {
    pill: 'bg-aurora-lime/15 text-aurora-lime border-aurora-lime/30',
    accentText: 'text-aurora-lime',
    accentBg: 'bg-aurora-lime',
    glow: 'from-aurora-lime/20 via-aurora-mint/5 to-transparent',
  },
  coral: {
    pill: 'bg-aurora-coral/15 text-aurora-coral border-aurora-coral/30',
    accentText: 'text-aurora-coral',
    accentBg: 'bg-aurora-coral',
    glow: 'from-aurora-coral/20 via-aurora-amber/5 to-transparent',
  },
  mint: {
    pill: 'bg-aurora-mint/15 text-aurora-mint border-aurora-mint/30',
    accentText: 'text-aurora-mint',
    accentBg: 'bg-aurora-mint',
    glow: 'from-aurora-mint/20 via-aurora-lime/5 to-transparent',
  },
  violet: {
    pill: 'bg-aurora-violet/15 text-aurora-violet border-aurora-violet/30',
    accentText: 'text-aurora-violet',
    accentBg: 'bg-aurora-violet',
    glow: 'from-aurora-violet/20 via-aurora-mint/5 to-transparent',
  },
};

export function StoryPlayer({
  report,
  initialHideUsd = true,
}: {
  report: WrappedReport;
  initialHideUsd?: boolean;
}) {
  const [slide, setSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  // Privacy-safe "% Only" ON by default for safe consumer sharing
  const [hideUsd, setHideUsd] = useState(initialHideUsd);
  const [maskAddr, setMaskAddr] = useState(true);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [shareTab, setShareTab] = useState<'video' | 'card'>('video');
  const [downloadingFmt, setDownloadingFmt] = useState<'landscape' | 'story' | null>(null);

  const theme = themeMap[report.persona.accentTheme] || themeMap.lime;

  const goNext = useCallback(() => {
    setSlide((s) => (s < SLIDE_TITLES.length - 1 ? s + 1 : s));
  }, []);

  const goPrev = useCallback(() => {
    setSlide((s) => (s > 0 ? s - 1 : 0));
  }, []);

  // Auto-advance on slides 0..2 unless paused
  useEffect(() => {
    if (isPaused || slide >= 3) return;
    const id = setTimeout(() => {
      setSlide((s) => (s < SLIDE_TITLES.length - 1 ? s + 1 : s));
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(id);
  }, [slide, isPaused]);

  // Keyboard arrow navigation
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  function handleDownloadIcs() {
    const ics = buildPersonalRuleIcs({
      personaName: report.persona.name,
      ruleTitle: report.rule2027.ruleTitle,
      ruleStatement: report.rule2027.ruleStatement,
      checklist: report.rule2027.threeStepChecklist,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rewind-2027-rule-${report.shortAddress.replace(/\./g, '')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCopyChecklist() {
    const text = [
      `My 2027 Solana Money Rule (${report.persona.name})`,
      `"${report.rule2027.ruleTitle}"`,
      report.rule2027.ruleStatement,
      '',
      ...report.rule2027.threeStepChecklist.map((c, i) => `${i + 1}. ${c}`),
    ].join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedChecklist(true);
    setTimeout(() => setCopiedChecklist(false), 2200);
  }

  async function handleDownloadCard(format: 'landscape' | 'story') {
    try {
      setDownloadingFmt(format);
      const url = `/api/og/${encodeURIComponent(report.walletAddress)}?hideUsd=${
        hideUsd ? '1' : '0'
      }&maskAddr=${maskAddr ? '1' : '0'}&format=${format}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed generating PNG');
      const blob = await res.blob();
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = `solana-rewind-2026-${
        hideUsd ? 'pct-only' : 'full'
      }-${format}.png`;
      a.click();
      URL.revokeObjectURL(dlUrl);
    } finally {
      setDownloadingFmt(null);
    }
  }

  function handleShareX() {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://solrewind.app';
    const shareUrl = `${origin}/wrapped/${report.walletAddress}?privacy=${
      hideUsd ? 'pct' : 'full'
    }`;
    const returnText = hideUsd
      ? `${formatPct(report.overview.netReturnPct)} net rhythm (${report.overview.winRatePct}% win rate)`
      : `${formatPct(report.overview.netReturnPct)} (${formatUsd(
          report.overview.netReturnUsd,
          true
        )})`;

    const tweet = [
      `Unwrapped my 2026 Solana Rewind: I'm "${report.persona.name}" (${report.persona.tempoLabel})`,
      `• ${returnText}`,
      `• 2027 Rule replay shifts me to ${formatPct(
        report.rule2027.counterfactual.simulatedNetPct
      )}`,
      '',
      `Check your Solana money rhythm (no wallet connect, % Only safe mode):`,
    ].join('\n');

    const intent = `https://x.com/intent/tweet?text=${encodeURIComponent(
      tweet
    )}&url=${encodeURIComponent(shareUrl)}`;
    window.open(intent, '_blank', 'noopener,noreferrer');
  }

  async function handleCopyShareLink() {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = `${origin}/wrapped/${report.walletAddress}?privacy=${
      hideUsd ? 'pct' : 'full'
    }`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  }

  return (
    <div className="min-h-screen flex flex-col justify-between px-3 sm:px-6 py-4 sm:py-6 max-w-4xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs text-white/80 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>New Wallet</span>
          </Link>

          <a
            href={`https://solscan.io/account/${report.walletAddress}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs font-mono text-white/70 transition-colors"
            title="Verify wallet on Solscan"
          >
            <span>{report.shortAddress}</span>
            <ExternalLink className="w-3 h-3 text-white/45" />
          </a>
        </div>

        {/* Global Privacy Toggle + Pause */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHideUsd((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              hideUsd
                ? 'bg-aurora-mint/15 text-aurora-mint border-aurora-mint/35'
                : 'bg-white/[0.06] text-white/80 border-white/15 hover:bg-white/10'
            }`}
            title="Toggle between % Only privacy mode and $ USD figures"
          >
            {hideUsd ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Hide $ (% Only)</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Showing $ Amounts</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'Resume story' : 'Pause story'}
            className="p-2 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-white/75"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Spotify-Wrapped Segmented Progress Bar */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2 mb-4">
        {SLIDE_TITLES.map((label, idx) => {
          const isDone = idx < slide;
          const isCurrent = idx === slide;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                setSlide(idx);
                setIsPaused(true);
              }}
              className="group text-left focus:outline-none"
            >
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden mb-1.5">
                {isDone && <div className={`h-full w-full ${theme.accentBg}`} />}
                {isCurrent && (
                  <motion.div
                    key={`bar-${slide}-${isPaused}`}
                    initial={{ width: isPaused || slide >= 3 ? '100%' : '0%' }}
                    animate={{ width: '100%' }}
                    transition={{
                      duration: isPaused || slide >= 3 ? 0.2 : AUTO_ADVANCE_MS / 1000,
                      ease: 'linear',
                    }}
                    className={`h-full ${theme.accentBg}`}
                  />
                )}
              </div>
              <span
                className={`hidden sm:block text-[11px] font-medium truncate transition-colors ${
                  isCurrent ? 'text-white' : 'text-white/40 group-hover:text-white/70'
                }`}
              >
                0{idx + 1} · {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Story Card Container */}
      <div className="relative glass-velvet rounded-3xl overflow-hidden shadow-2xl border border-white/10 my-auto min-h-[540px] flex flex-col justify-between">
        {/* Top Ambient Aura */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b ${theme.glow}`}
        />

        <div className="relative z-10 p-6 sm:p-10 flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {/* SLIDE 1: PERSONA */}
            {slide === 0 && (
              <motion.div
                key="slide-0"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full border ${theme.pill}`}
                  >
                    <Disc3 className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '6s' }} />
                    <span>{report.persona.tempoLabel}</span>
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/45 font-medium">
                    Slide 1 of 5 · Your 2026 Persona
                  </span>
                </div>

                <div>
                  <p className="text-sm text-white/60 mb-2">In 2026 on Solana, you moved like</p>
                  <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white tracking-tight mb-3">
                    {report.persona.name}
                  </h1>
                  <p className={`text-base sm:text-lg font-medium ${theme.accentText}`}>
                    “{report.persona.tagline}”
                  </p>
                </div>

                <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-2xl">
                  {hideUsd ? report.persona.descriptionPct : report.persona.descriptionFull}
                </p>

                <div className="flex flex-wrap gap-2">
                  {report.persona.traits.map((trait) => (
                    <span
                      key={trait}
                      className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-white/85"
                    >
                      {trait}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                    <div className="text-xs text-white/50 mb-1">Win Rate</div>
                    <div className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      {report.overview.winRatePct}%
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                    <div className="text-xs text-white/50 mb-1">Net 2026 Rhythm</div>
                    <div
                      className={`font-display text-2xl sm:text-3xl font-semibold ${
                        report.overview.netReturnPct >= 0 ? 'text-aurora-lime' : 'text-aurora-coral'
                      }`}
                    >
                      {formatPct(report.overview.netReturnPct)}
                    </div>
                    {!hideUsd && (
                      <div className="text-xs font-mono text-white/55 mt-0.5">
                        {formatUsd(report.overview.netReturnUsd, true)}
                      </div>
                    )}
                  </div>
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                    <div className="text-xs text-white/50 mb-1">Tokens Touched</div>
                    <div className="font-display text-2xl sm:text-3xl font-semibold text-white">
                      {report.overview.tokensTouched}
                    </div>
                    {!hideUsd && (
                      <div className="text-xs font-mono text-white/55 mt-0.5">
                        {formatUsd(report.overview.totalVolumeUsd)} vol
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 2: BEST & WORST MOMENTS */}
            {slide === 1 && (
              <motion.div
                key="slide-1"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-aurora-mint">
                    Highs, Lows &amp; Early Exits
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/45 font-medium">
                    Slide 2 of 5 · Moments
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white leading-snug">
                  {report.moments.winRateSentence}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Best Win */}
                  <div className="p-4 rounded-2xl bg-aurora-lime/[0.07] border border-aurora-lime/25 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-aurora-lime">
                          {report.moments.bestWin.title}
                        </span>
                        <a
                          href={
                            report.moments.bestWin.solscanTxUrl ||
                            report.moments.bestWin.solscanTokenUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white"
                        >
                          <span>Solscan</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex items-baseline gap-2 mb-1.5">
                        <span className="font-display text-2xl font-semibold text-white">
                          ${report.moments.bestWin.tokenSymbol}
                        </span>
                        <span className="font-mono text-lg font-semibold text-aurora-lime">
                          {formatPct(report.moments.bestWin.pctChange)}
                        </span>
                        {!hideUsd && (
                          <span className="font-mono text-xs text-white/65">
                            ({formatUsd(report.moments.bestWin.usdImpact, true)})
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                        {hideUsd
                          ? report.moments.bestWin.plainStoryPct
                          : report.moments.bestWin.plainStoryFull}
                      </p>
                    </div>
                  </div>

                  {/* Toughest Twist */}
                  <div className="p-4 rounded-2xl bg-aurora-coral/[0.07] border border-aurora-coral/25 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-aurora-coral">
                          {report.moments.toughestLoss.title}
                        </span>
                        <a
                          href={
                            report.moments.toughestLoss.solscanTxUrl ||
                            report.moments.toughestLoss.solscanTokenUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white"
                        >
                          <span>Solscan</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                      <div className="flex items-baseline gap-2 mb-1.5">
                        <span className="font-display text-2xl font-semibold text-white">
                          ${report.moments.toughestLoss.tokenSymbol}
                        </span>
                        <span className="font-mono text-lg font-semibold text-aurora-coral">
                          {formatPct(report.moments.toughestLoss.pctChange)}
                        </span>
                        {!hideUsd && (
                          <span className="font-mono text-xs text-white/65">
                            ({formatUsd(report.moments.toughestLoss.usdImpact, true)})
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                        {hideUsd
                          ? report.moments.toughestLoss.plainStoryPct
                          : report.moments.toughestLoss.plainStoryFull}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sold Too Soon Counterfactual Spotlight */}
                <div className="p-4 sm:p-5 rounded-2xl bg-aurora-amber/[0.08] border border-aurora-amber/30">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-aurora-amber">
                      “Sold Too Soon” Timing Check · ${report.moments.soldTooSoon.tokenSymbol}
                    </span>
                    <a
                      href={
                        report.moments.soldTooSoon.solscanTxUrl ||
                        report.moments.soldTooSoon.solscanTokenUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-aurora-amber/80 hover:text-aurora-amber"
                    >
                      <span>Verify Exit</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-sm text-white/85 leading-relaxed">
                    {hideUsd
                      ? report.moments.soldTooSoon.plainStoryPct
                      : report.moments.soldTooSoon.plainStoryFull}
                  </p>
                </div>
              </motion.div>
            )}

            {/* SLIDE 3: #1 MONEY HABIT */}
            {slide === 2 && (
              <motion.div
                key="slide-2"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-aurora-coral">
                    {report.habit.severityLabel}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/45 font-medium">
                    Slide 3 of 5 · Habit Coach
                  </span>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider text-white/50 mb-1">
                    The #1 Habit Costing You Money
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight">
                    {report.habit.headline}
                  </h2>
                </div>

                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10">
                  <p className="text-sm sm:text-base font-semibold text-aurora-lime mb-1.5">
                    {hideUsd
                      ? report.habit.metricHighlightPct
                      : report.habit.metricHighlightFull}
                  </p>
                  <p className="text-sm text-white/75 leading-relaxed">
                    {report.habit.plainExplanation}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                    <div className="text-xs text-white/50 mb-1">Your Typical Pace</div>
                    <div className="font-display text-xl font-semibold text-white">
                      {report.habit.tempoComparison.yourAvgHoldLabel}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-aurora-mint/[0.08] border border-aurora-mint/25">
                    <div className="text-xs text-aurora-mint/80 mb-1">Calm Sweet Spot</div>
                    <div className="font-display text-xl font-semibold text-aurora-mint">
                      {report.habit.tempoComparison.sweetSpotHoldLabel}
                    </div>
                  </div>
                </div>

                {report.habit.cohortBenchmark && (
                  <div className="p-4 rounded-2xl bg-aurora-violet/[0.08] border border-aurora-violet/25 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-aurora-violet mb-1">
                        How Patient Top Holders Played ${report.habit.cohortBenchmark.tokenSymbol}
                      </div>
                      <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                        {report.habit.cohortBenchmark.plainComparison}
                      </p>
                    </div>
                    <a
                      href={report.habit.cohortBenchmark.solscanTokenUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/50 hover:text-white shrink-0 mt-0.5"
                      title="View token holders on Solscan"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 4: 2027 PERSONAL RULE */}
            {slide === 3 && (
              <motion.div
                key="slide-3"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-aurora-lime">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Your 2027 Personal Rule</span>
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/45 font-medium">
                    Slide 4 of 5 · 2027 Playbook
                  </span>
                </div>

                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  {report.rule2027.ruleTitle}
                </h2>

                {/* Counterfactual Replay Visual */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-white/[0.04] via-aurora-lime/[0.09] to-aurora-mint/[0.09] border border-aurora-lime/30">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                    <div>
                      <div className="text-xs text-white/55 mb-0.5">Actual 2026 Rhythm</div>
                      <div className="font-mono text-2xl font-semibold text-white/80">
                        {formatPct(report.rule2027.counterfactual.actualNetPct)}
                        {!hideUsd && (
                          <span className="text-sm text-white/50 ml-1.5">
                            ({formatUsd(report.rule2027.counterfactual.actualNetUsd, true)})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center text-aurora-lime">
                      <TrendingUp className="w-6 h-6" />
                    </div>

                    <div className="sm:text-right">
                      <div className="text-xs text-aurora-lime font-semibold mb-0.5">
                        Replayed With Your 2027 Rule
                      </div>
                      <div className="font-mono text-3xl font-bold text-aurora-lime">
                        {formatPct(report.rule2027.counterfactual.simulatedNetPct)}
                        {!hideUsd && (
                          <span className="text-sm text-aurora-lime/80 ml-1.5">
                            ({formatUsd(report.rule2027.counterfactual.simulatedNetUsd, true)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    {hideUsd
                      ? report.rule2027.counterfactual.headlinePctOnly
                      : report.rule2027.counterfactual.headlineWithUsd}
                  </p>
                </div>

                {/* 3-Step Checklist */}
                <div className="space-y-2">
                  {report.rule2027.threeStepChecklist.map((step, i) => (
                    <div
                      key={step}
                      className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                    >
                      <span className="w-5 h-5 rounded-full bg-aurora-lime/20 text-aurora-lime text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-sm text-white/85">{step}</span>
                    </div>
                  ))}
                </div>

                {/* Safe 1-Click Consumer Actions */}
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadIcs}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-aurora-lime text-obsidian font-semibold text-xs sm:text-sm hover:bg-[#d6ff85] transition-colors"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>Add Weekly Rhythm Reminder (.ics)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyChecklist}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/12 border border-white/15 text-white text-xs sm:text-sm font-medium transition-colors"
                  >
                    {copiedChecklist ? (
                      <>
                        <Check className="w-4 h-4 text-aurora-mint" />
                        <span>Checklist Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Pre-Swap Checklist</span>
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {/* SLIDE 5: SHAREABLE PRIVACY-SAFE CARD */}
            {slide === 4 && (
              <motion.div
                key="slide-4"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.28 }}
                className="space-y-5"
              >
                {/* Privacy Control Bar */}
                <div className="p-3.5 rounded-2xl bg-aurora-mint/[0.08] border border-aurora-mint/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-aurora-mint shrink-0" />
                    <div>
                      <div className="text-xs sm:text-sm font-semibold text-white">
                        {hideUsd
                          ? 'Safe-to-Share Mode Active (% Only — $0 Shown)'
                          : 'Full Amounts Mode ($ USD Values Visible)'}
                      </div>
                      <div className="text-[11px] text-white/60">
                        Both the 12s recap video &amp; PNG cards strip dollar figures at the pixel level when % Only is on.
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHideUsd((v) => !v)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        hideUsd
                          ? 'bg-aurora-mint text-obsidian border-aurora-mint'
                          : 'bg-white/10 text-white border-white/20'
                      }`}
                    >
                      {hideUsd ? '✓ Hide $ (% Only)' : 'Hide $ (% Only)'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setMaskAddr((v) => !v)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        maskAddr
                          ? 'bg-white/15 text-white border-white/30'
                          : 'bg-white/5 text-white/65 border-white/10'
                      }`}
                    >
                      {maskAddr ? '✓ Mask Wallet' : 'Full Wallet'}
                    </button>
                  </div>
                </div>

                {/* Video vs Static Card Switcher */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex p-1 rounded-xl bg-white/[0.05] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setShareTab('video')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                        shareTab === 'video'
                          ? 'bg-aurora-lime text-obsidian'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Recap Video (12s Reel)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareTab('card')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                        shareTab === 'card'
                          ? 'bg-aurora-lime text-obsidian'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Static Card (PNG)</span>
                    </button>
                  </div>

                  <span className="text-[11px] text-white/45">
                    {shareTab === 'video'
                      ? 'Spotify-Wrapped kinetic motion + BPM beat'
                      : 'Instant HD PNG for X & Stories'}
                  </span>
                </div>

                {shareTab === 'video' ? (
                  <VideoRecapStudio
                    report={report}
                    hideUsd={hideUsd}
                    maskAddr={maskAddr}
                    onShareX={handleShareX}
                  />
                ) : (
                  <>
                {/* Studio-Grade Shareable Card Preview */}
                <div className="relative rounded-2xl p-6 bg-[#0B0B13] border border-white/15 shadow-2xl overflow-hidden">
                  <div
                    className={`pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full blur-3xl opacity-30 ${theme.accentBg}`}
                  />

                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-lg font-semibold text-white">
                          Rewind 2026
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${theme.pill}`}
                        >
                          {report.persona.tempoLabel}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-white/55">
                        {maskAddr ? report.shortAddress : report.walletAddress.slice(0, 16) + '...'}
                      </span>
                    </div>

                    <div>
                      <div className="text-[11px] uppercase tracking-widest text-white/45 mb-0.5">
                        2026 Solana Persona
                      </div>
                      <div className="font-display text-2xl sm:text-3xl font-semibold text-white">
                        {report.persona.name}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                        <div className="text-[11px] text-white/50">Win Rate</div>
                        <div className="font-mono text-lg sm:text-xl font-bold text-white">
                          {report.overview.winRatePct}%
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                        <div className="text-[11px] text-white/50">2026 Net</div>
                        <div className="font-mono text-lg sm:text-xl font-bold text-aurora-lime">
                          {formatPct(report.overview.netReturnPct)}
                        </div>
                        {!hideUsd && (
                          <div className="font-mono text-[11px] text-white/60">
                            {formatUsd(report.overview.netReturnUsd, true)}
                          </div>
                        )}
                      </div>
                      <div className="p-3 rounded-xl bg-aurora-lime/10 border border-aurora-lime/25">
                        <div className="text-[11px] text-aurora-lime/80">2027 Rule Replay</div>
                        <div className="font-mono text-lg sm:text-xl font-bold text-aurora-lime">
                          {formatPct(report.rule2027.counterfactual.simulatedNetPct)}
                        </div>
                        {!hideUsd && (
                          <div className="font-mono text-[11px] text-aurora-lime/75">
                            {formatUsd(report.rule2027.counterfactual.simulatedNetUsd, true)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-white/55">
                      <span>2027 Rule: {report.rule2027.ruleTitle}</span>
                      <span className="inline-flex items-center gap-1.5 text-aurora-lime font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-aurora-lime" />
                        Powered by CoinGecko Onchain API
                      </span>
                    </div>
                  </div>
                </div>

                {/* Download & Share Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleShareX}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-aurora-lime text-obsidian font-semibold text-xs sm:text-sm hover:bg-[#d6ff85] transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share on X</span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingFmt !== null}
                    onClick={() => handleDownloadCard('landscape')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/15 border border-white/15 text-white font-medium text-xs sm:text-sm transition-colors disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {downloadingFmt === 'landscape'
                        ? 'Rendering...'
                        : 'Download X Card (PNG)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingFmt !== null}
                    onClick={() => handleDownloadCard('story')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/15 border border-white/15 text-white font-medium text-xs sm:text-sm transition-colors disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {downloadingFmt === 'story' ? 'Rendering...' : 'Download Story (9:16)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-white/80 text-xs font-medium transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-aurora-mint" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
                  </>
                )}

                {/* Verifiable Solscan Proof Drawer */}
                <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setProofOpen((o) => !o)}
                    className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-white/75 hover:text-white"
                  >
                    <span className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-aurora-mint" />
                      <span>
                        Verify 1:1 On-Chain Solscan Proofs ({report.proofLinks.length} links) &amp;
                        CoinGecko API Source
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${proofOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {proofOpen && (
                    <div className="px-4 pb-4 pt-1 border-t border-white/10 space-y-2.5 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {report.proofLinks.map((proof) => (
                          <a
                            key={proof.url}
                            href={proof.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">
                                {proof.label}
                              </div>
                              <div className="text-[11px] text-white/55 truncate">
                                {hideUsd ? proof.summaryPct : proof.summaryUsd}
                              </div>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-aurora-lime shrink-0" />
                          </a>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-white/[0.06] text-[11px] text-white/45 flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Source:{' '}
                          {report.dataSource === 'live-coingecko-pro'
                            ? 'Live CoinGecko Pro / Analyst API'
                            : 'Verified Snapshot Fallback'}
                        </span>
                        <span>{report.endpointsUsed.length} Onchain Endpoints Verified</span>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Navigation Controls */}
        <div className="relative z-10 px-6 py-4 border-t border-white/[0.08] bg-black/20 flex items-center justify-between">
          <button
            type="button"
            onClick={goPrev}
            disabled={slide === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 disabled:opacity-30 text-xs sm:text-sm font-medium text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="text-xs text-white/45 font-medium">
            {slide + 1} / {SLIDE_TITLES.length} · Use ← → keys
          </div>

          {slide < SLIDE_TITLES.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-aurora-lime text-obsidian text-xs sm:text-sm font-semibold hover:bg-[#d6ff85] transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-medium transition-colors"
            >
              <span>Try Another Wallet</span>
            </Link>
          )}
        </div>
      </div>

      {/* Subtle Footer Attribution */}
      <div className="mt-3 text-center text-[11px] text-white/40">
        Powered by CoinGecko Onchain API · Zero wallet permissions · Verify every swap on Solscan
      </div>
    </div>
  );
}
