export type PersonaId =
  | 'impatient-prophet'
  | 'spark-chaser'
  | 'calm-collector'
  | 'early-sniper';

export interface SolscanProofLink {
  label: string;
  type: 'tx' | 'token' | 'wallet';
  url: string;
  hashOrAddress: string;
  timestampIso?: string;
  summaryPct: string;
  summaryUsd: string;
}

export interface MomentHighlight {
  title: string;
  tokenSymbol: string;
  tokenName: string;
  tokenAddress: string;
  pctChange: number; // e.g. +184.5 or -42.1
  usdImpact: number; // e.g. +1240 or -310
  holdDurationLabel: string; // e.g. "Held for 19 minutes"
  plainStoryPct: string; // 100% dollar-free narrative
  plainStoryFull: string; // includes USD context when hideUsd=false
  txHash?: string;
  solscanTokenUrl: string;
  solscanTxUrl?: string;
}

export interface SoldTooSoonMoment {
  found: boolean;
  tokenSymbol: string;
  tokenName: string;
  tokenAddress: string;
  capturedPct: number;
  postExitPeakPct: number; // how much higher it went after user sold
  missedUsdUpside: number;
  windowLabel: string; // e.g. "within 3 hours after you sold"
  plainStoryPct: string;
  plainStoryFull: string;
  txHash?: string;
  solscanTxUrl?: string;
  solscanTokenUrl: string;
}

export interface TopHolderCohortComparison {
  tokenSymbol: string;
  tokenAddress: string;
  topHoldersAvgPnlPct: number;
  userPnlPct: number;
  entryGapPct: number; // e.g. top holders entered 34% lower
  plainComparison: string;
  solscanTokenUrl: string;
}

export interface HabitDiagnosis {
  id: 'spike-chasing' | 'premature-exit' | 'bag-holding' | 'overtrading';
  headline: string;
  severityLabel: string; // e.g. "Costliest 2026 Pattern"
  metricHighlightPct: string; // e.g. "68% of losses started right after sudden 15-min price jumps"
  metricHighlightFull: string;
  plainExplanation: string;
  tempoComparison: {
    yourAvgHoldLabel: string;
    sweetSpotHoldLabel: string;
    fomoEntryRatePct: number;
    quickExitRatePct: number;
  };
  cohortBenchmark?: TopHolderCohortComparison;
}

export interface PersonalRule2027 {
  ruleTitle: string;
  ruleStatement: string;
  threeStepChecklist: string[];
  counterfactual: {
    actualNetPct: number;
    simulatedNetPct: number;
    actualNetUsd: number;
    simulatedNetUsd: number;
    pctDelta: number;
    usdDelta: number;
    headlinePctOnly: string;
    headlineWithUsd: string;
    explanation: string;
  };
}

export interface WrappedReport {
  walletAddress: string;
  shortAddress: string;
  generatedAtIso: string;
  dataSource: 'live-coingecko-pro' | 'verified-snapshot-fallback';
  endpointsUsed: string[];

  // Overview stats (always dual-formatted for instant % Only stripping)
  overview: {
    tokensTouched: number;
    swapsAnalyzed: number;
    winRatePct: number;
    winnersCount: number;
    losersCount: number;
    netReturnPct: number;
    netReturnUsd: number;
    realizedPnlUsd: number;
    unrealizedPnlUsd: number;
    totalVolumeUsd: number;
    activePortfolioUsd: number;
    activeHoldingsCount: number;
  };

  // Slide 1: Persona & Tempo Rhythm
  persona: {
    id: PersonaId;
    name: string;
    tagline: string;
    tempoBpm: number;
    tempoLabel: string; // e.g. "146 BPM · Presto Impulse" or "84 BPM · Steady Groove"
    accentTheme: 'lime' | 'coral' | 'mint' | 'violet';
    descriptionPct: string;
    descriptionFull: string;
    traits: string[];
  };

  // Slide 2: Best & Worst Moments
  moments: {
    bestWin: MomentHighlight;
    toughestLoss: MomentHighlight;
    soldTooSoon: SoldTooSoonMoment;
    winRateSentence: string;
  };

  // Slide 3: #1 Money Habit
  habit: HabitDiagnosis;

  // Slide 4: 2027 Personal Rule
  rule2027: PersonalRule2027;

  // Verifiable Solscan ground-truth links for judges
  proofLinks: SolscanProofLink[];
}

export interface SampleWalletMeta {
  address: string;
  shortAddress: string;
  personaBadge: string;
  tempoTag: string;
  hookLine: string;
  winRatePreview: string;
  netPctPreview: string;
  accent: 'lime' | 'coral' | 'mint';
}
