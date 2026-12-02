import { SampleWalletMeta } from '@/types/wrapped';

export const SAMPLE_WALLETS: SampleWalletMeta[] = [
  {
    address: '7RVBUXG2eP2zYCWbMyYM3bxikEgsn85NYyaDFBUsMkFe',
    shortAddress: '7RVB...MkFe',
    personaBadge: 'The Impatient Prophet',
    tempoTag: '144 BPM · Fast Exit',
    hookLine: 'Wins 7 out of 10 picks — yet cashes out minutes before the real wave.',
    winRatePreview: '70% Win Rate',
    netPctPreview: '+1.5% Net',
    accent: 'lime',
  },
  {
    address: '8KsoQCz4LMRk6qRYN5kujh7rv74qt8ArdjJUX4iyybhs',
    shortAddress: '8Kso...ybhs',
    personaBadge: 'The Spark Chaser',
    tempoTag: '158 BPM · Hype Rush',
    hookLine: 'Jumps into sudden price bursts — 4 out of 5 entries pull back fast.',
    winRatePreview: '20% Win Rate',
    netPctPreview: '+3.6% Net',
    accent: 'coral',
  },
  {
    address: '8ujsLbeWtufjCtbA4fx7Fg4YcD2CtpeBpa5reHiQVhAp',
    shortAddress: '8ujs...VhAp',
    personaBadge: 'The Calm Collector',
    tempoTag: '82 BPM · Steady Groove',
    hookLine: 'Selective 35-token year — gives conviction picks room to breathe.',
    winRatePreview: 'Selective Picks',
    netPctPreview: '+108% Net',
    accent: 'mint',
  },
];

export const SAMPLE_WALLET_ADDRESSES = new Set(SAMPLE_WALLETS.map((w) => w.address));
