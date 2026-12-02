import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { StoryPlayer } from '@/components/StoryPlayer';
import { getWrappedReportForWallet } from '@/lib/coach/orchestrator';
import { isValidSolanaAddress, shortenAddress } from '@/lib/format';
import { SAMPLE_WALLETS } from '@/data/sample-wallets';

interface PageProps {
  params: Promise<{ address: string }>;
  searchParams: Promise<{ privacy?: string }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const { address } = await params;
  const sp = await searchParams;
  const hideUsd = sp.privacy !== 'full';
  const short = shortenAddress(decodeURIComponent(address));
  const ogUrl = `/api/og/${encodeURIComponent(address)}?hideUsd=${
    hideUsd ? '1' : '0'
  }&maskAddr=1&format=landscape`;

  return {
    title: `${short} · Solana Rewind 2026`,
    description:
      'Unwrap your 2026 Solana trading persona, timing counterfactuals, and 2027 money-habit rule. Powered by CoinGecko Onchain API.',
    openGraph: {
      title: `${short} · Solana Rewind 2026`,
      description: 'My 2026 money rhythm on Solana & personal 2027 habit rule.',
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${short} · Solana Rewind 2026`,
      description: 'My 2026 money rhythm on Solana & personal 2027 habit rule.',
      images: [ogUrl],
    },
  };
}

export default async function WrappedWalletPage({ params, searchParams }: PageProps) {
  const { address } = await params;
  const sp = await searchParams;
  const clean = decodeURIComponent(address || '').trim();
  const initialHideUsd = sp.privacy !== 'full';

  if (!isValidSolanaAddress(clean)) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-velvet p-8 rounded-3xl max-w-lg w-full text-center space-y-5">
          <AlertCircle className="w-10 h-10 text-aurora-coral mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-white">
            Invalid Solana Wallet Address
          </h1>
          <p className="text-sm text-white/70">
            Please paste a valid Base58 Solana wallet address (32–44 characters), or tap one of our live sample wallets below.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {SAMPLE_WALLETS.map((s) => (
              <Link
                key={s.address}
                href={`/wrapped/${s.address}`}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
              >
                Try {s.personaBadge}
              </Link>
            ))}
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-aurora-lime hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    );
  }

  try {
    const report = await getWrappedReportForWallet(clean);
    return <StoryPlayer report={report} initialHideUsd={initialHideUsd} />;
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Could not load on-chain data for this wallet right now.';
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-velvet p-8 rounded-3xl max-w-lg w-full text-center space-y-5">
          <AlertCircle className="w-10 h-10 text-aurora-amber mx-auto" />
          <h1 className="font-display text-2xl font-semibold text-white">
            Couldn&apos;t Unwrap This Wallet Yet
          </h1>
          <p className="text-sm text-white/70 leading-relaxed">{message}</p>
          <div className="pt-2 space-y-3">
            <p className="text-xs uppercase tracking-wider text-white/45">
              Or jump into a live Solana wallet instantly:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SAMPLE_WALLETS.map((s) => (
                <Link
                  key={s.address}
                  href={`/wrapped/${s.address}`}
                  className="px-3.5 py-2 rounded-xl bg-aurora-lime/15 border border-aurora-lime/30 hover:bg-aurora-lime/25 text-xs font-semibold text-aurora-lime"
                >
                  {s.personaBadge}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-white/65 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }
}
