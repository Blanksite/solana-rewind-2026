import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { getWrappedReportForWallet } from '@/lib/coach/orchestrator';
import { formatPct, formatUsd, isValidSolanaAddress, shortenAddress } from '@/lib/format';

const accentHexMap = {
  lime: '#C8FF62',
  coral: '#FF6B7A',
  mint: '#3EE8B5',
  violet: '#9E7BFF',
};

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  const { address } = await context.params;
  const clean = decodeURIComponent(address || '').trim();
  const { searchParams } = new URL(req.url);

  const hideUsd = searchParams.get('hideUsd') !== '0';
  const maskAddr = searchParams.get('maskAddr') !== '0';
  const isStory = searchParams.get('format') === 'story';

  const width = isStory ? 1080 : 1200;
  const height = isStory ? 1920 : 630;

  if (!isValidSolanaAddress(clean)) {
    return new Response('Invalid Solana wallet address', { status: 400 });
  }

  try {
    const report = await getWrappedReportForWallet(clean);
    const accent = accentHexMap[report.persona.accentTheme] || '#C8FF62';
    const walletDisplay = maskAddr
      ? report.shortAddress
      : `${clean.slice(0, 12)}...${clean.slice(-8)}`;

    return new ImageResponse(
      (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#09090E',
            backgroundImage: `radial-gradient(circle at 85% 15%, ${accent}28 0%, transparent 52%), radial-gradient(circle at 15% 88%, #3EE8B51F 0%, transparent 50%)`,
            color: '#F6F5F2',
            padding: isStory ? '88px 72px' : '48px 58px',
            fontFamily: 'sans-serif',
          }}
        >
          {/* Top Brand + Privacy Badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: isStory ? '52px' : '40px',
                  height: isStory ? '52px' : '40px',
                  borderRadius: '14px',
                  backgroundColor: `${accent}22`,
                  border: `2px solid ${accent}66`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: accent,
                  fontSize: isStory ? '26px' : '20px',
                  fontWeight: 800,
                }}
              >
                R
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: isStory ? '34px' : '24px',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                  }}
                >
                  Rewind 2026
                </span>
                <span
                  style={{
                    fontSize: isStory ? '18px' : '13px',
                    color: '#A1A1B5',
                  }}
                >
                  Solana Money Rhythm &amp; Habit Coach
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {hideUsd && (
                <div
                  style={{
                    display: 'flex',
                    padding: isStory ? '10px 20px' : '6px 14px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(62, 232, 181, 0.14)',
                    border: '1px solid rgba(62, 232, 181, 0.4)',
                    color: '#3EE8B5',
                    fontSize: isStory ? '20px' : '13px',
                    fontWeight: 700,
                  }}
                >
                  % ONLY · PRIVACY SAFE
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  padding: isStory ? '10px 20px' : '6px 14px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  color: '#D4D4E0',
                  fontSize: isStory ? '20px' : '14px',
                }}
              >
                {walletDisplay}
              </div>
            </div>
          </div>

          {/* Center Persona Hero */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: isStory ? '28px' : '14px',
              marginTop: isStory ? '40px' : '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  padding: isStory ? '10px 22px' : '6px 14px',
                  borderRadius: '999px',
                  backgroundColor: `${accent}20`,
                  border: `1px solid ${accent}55`,
                  color: accent,
                  fontSize: isStory ? '22px' : '14px',
                  fontWeight: 700,
                }}
              >
                {report.persona.tempoLabel}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: isStory ? '78px' : '54px',
                fontWeight: 800,
                letterSpacing: '-0.03em',
                lineHeight: 1.06,
                color: '#FFFFFF',
              }}
            >
              {report.persona.name}
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: isStory ? '30px' : '20px',
                color: '#C4C4D4',
                lineHeight: 1.4,
                maxWidth: isStory ? '920px' : '980px',
              }}
            >
              {report.persona.tagline}
            </div>
          </div>

          {/* Stats Strip */}
          <div
            style={{
              display: 'flex',
              flexDirection: isStory ? 'column' : 'row',
              gap: isStory ? '24px' : '18px',
              width: '100%',
            }}
          >
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: isStory ? '36px' : '20px 24px',
                borderRadius: '24px',
                backgroundColor: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <span style={{ fontSize: isStory ? '22px' : '14px', color: '#9A9AB0' }}>
                2026 Win Rate
              </span>
              <span
                style={{
                  fontSize: isStory ? '54px' : '34px',
                  fontWeight: 800,
                  color: '#FFFFFF',
                  marginTop: '6px',
                }}
              >
                {report.overview.winRatePct}%
              </span>
              <span style={{ fontSize: isStory ? '20px' : '13px', color: '#7E7E96', marginTop: '4px' }}>
                Across {report.overview.tokensTouched} Solana tokens
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: isStory ? '36px' : '20px 24px',
                borderRadius: '24px',
                backgroundColor: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <span style={{ fontSize: isStory ? '22px' : '14px', color: '#9A9AB0' }}>
                2026 Net Rhythm
              </span>
              <span
                style={{
                  fontSize: isStory ? '54px' : '34px',
                  fontWeight: 800,
                  color: report.overview.netReturnPct >= 0 ? '#C8FF62' : '#FF6B7A',
                  marginTop: '6px',
                }}
              >
                {formatPct(report.overview.netReturnPct)}
              </span>
              <span style={{ fontSize: isStory ? '20px' : '13px', color: '#7E7E96', marginTop: '4px' }}>
                {hideUsd
                  ? `Best catch: ${report.moments.bestWin.tokenSymbol} (${formatPct(
                      report.moments.bestWin.pctChange
                    )})`
                  : `${formatUsd(report.overview.netReturnUsd, true)} net result`}
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: isStory ? '36px' : '20px 24px',
                borderRadius: '24px',
                backgroundColor: 'rgba(200, 255, 98, 0.09)',
                border: '1px solid rgba(200, 255, 98, 0.35)',
              }}
            >
              <span style={{ fontSize: isStory ? '22px' : '14px', color: '#C8FF62' }}>
                With 2027 Habit Rule
              </span>
              <span
                style={{
                  fontSize: isStory ? '54px' : '34px',
                  fontWeight: 800,
                  color: '#C8FF62',
                  marginTop: '6px',
                }}
              >
                {formatPct(report.rule2027.counterfactual.simulatedNetPct)}
              </span>
              <span style={{ fontSize: isStory ? '20px' : '13px', color: '#D9FF96', marginTop: '4px' }}>
                {hideUsd
                  ? `${report.rule2027.ruleTitle}`
                  : `${formatUsd(report.rule2027.counterfactual.simulatedNetUsd, true)} replayed`}
              </span>
            </div>
          </div>

          {/* Footer Attribution */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: isStory ? '32px' : '18px',
              borderTop: '1px solid rgba(255,255,255,0.1)',
              fontSize: isStory ? '22px' : '14px',
              color: '#8E8EA6',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>#1 Focus for 2027:</span>
              <span style={{ color: '#FFFFFF', fontWeight: 600 }}>
                {report.rule2027.ruleTitle}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: '#C8FF62',
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: '#C8FF62',
                  display: 'flex',
                }}
              />
              <span>Powered by CoinGecko Onchain API</span>
            </div>
          </div>
        </div>
      ),
      {
        width,
        height,
      }
    );
  } catch {
    return new Response('Unable to render Rewind card right now', { status: 500 });
  }
}
