import { NextRequest, NextResponse } from 'next/server';
import { CoinGeckoApiError } from '@/lib/coingecko/client';
import { getWrappedReportForWallet } from '@/lib/coach/orchestrator';
import { isValidSolanaAddress } from '@/lib/format';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  const { address } = await context.params;
  const clean = (address || '').trim();

  if (!isValidSolanaAddress(clean)) {
    return NextResponse.json(
      {
        error:
          'That does not look like a valid Solana wallet address. Paste a standard Solana Base58 address (32–44 characters) or pick a live sample wallet.',
      },
      { status: 400 }
    );
  }

  try {
    const report = await getWrappedReportForWallet(clean);
    return NextResponse.json(report, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
      },
    });
  } catch (err) {
    if (err instanceof CoinGeckoApiError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.endpoint,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      {
        error: 'Unable to unwrap this wallet right now. Please try again in a few seconds.',
      },
      { status: 500 }
    );
  }
}
