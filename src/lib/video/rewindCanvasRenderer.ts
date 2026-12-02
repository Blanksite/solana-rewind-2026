'use client';

import { formatPct, formatUsd } from '@/lib/format';
import { WrappedReport } from '@/types/wrapped';

export type VideoFormat = 'story' | 'landscape';

export interface RenderVideoFrameOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number; // 0 .. RECAP_DURATION_SEC
  report: WrappedReport;
  hideUsd: boolean;
  maskAddr: boolean;
  format: VideoFormat;
}

export const RECAP_DURATION_SEC = 12.5;

const PALETTE = {
  lime: { main: '#C8FF62', secondary: '#3EE8B5', dark: '#0B1206' },
  coral: { main: '#FF6B7A', secondary: '#FFB547', dark: '#17070A' },
  mint: { main: '#3EE8B5', secondary: '#C8FF62', dark: '#061310' },
  violet: { main: '#9E7BFF', secondary: '#3EE8B5', dark: '#0D0817' },
};

// --- Easing Helpers (Spotify Wrapped Elastic Snaps) ---
function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: {
    bg: string;
    border: string;
    color: string;
    fontSize: number;
    align?: 'left' | 'center' | 'right';
    padX?: number;
    padY?: number;
  }
) {
  ctx.save();
  ctx.font = `700 ${opts.fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const textW = ctx.measureText(text).width;
  const padX = opts.padX ?? opts.fontSize * 0.9;
  const padY = opts.padY ?? opts.fontSize * 0.45;
  const w = textW + padX * 2;
  const h = opts.fontSize + padY * 2;
  let drawX = x;
  if (opts.align === 'center') drawX = x - w / 2;
  if (opts.align === 'right') drawX = x - w;

  roundedRect(ctx, drawX, y, w, h, h / 2);
  ctx.fillStyle = opts.bg;
  ctx.fill();
  ctx.strokeStyle = opts.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = opts.color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, drawX + padX, y + h / 2 + 1);
  ctx.restore();
}

function drawScrollingTicker(
  ctx: CanvasRenderingContext2D,
  y: number,
  width: number,
  timeSec: number,
  text: string,
  bg: string,
  fg: string,
  speedPx: number,
  height: number,
  angleRad = 0
) {
  ctx.save();
  ctx.translate(width / 2, y);
  ctx.rotate(angleRad);
  ctx.fillStyle = bg;
  ctx.fillRect(-width, -height / 2, width * 2, height);

  ctx.font = `800 ${Math.round(height * 0.56)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = fg;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  const unit = `${text}   •   `;
  const unitW = ctx.measureText(unit).width;
  const offset = ((timeSec * speedPx) % unitW + unitW) % unitW;

  for (let x = -width - offset; x < width + unitW; x += unitW) {
    ctx.fillText(unit, x, 1);
  }
  ctx.restore();
}

function drawSubtleGridAndNoise(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accent: string,
  alpha = 0.06
) {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 1;
  const step = Math.round(Math.min(width, height) / 10);
  for (let x = step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Tactile analog dots
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 24; i++) {
    const px = ((i * 197) % 100) / 100 * width;
    const py = ((i * 313) % 100) / 100 * height;
    ctx.beginPath();
    ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWipeCurtain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  progress: number, // 0..1 during 0.28s transition
  color: string
) {
  if (progress <= 0 || progress >= 1) return;
  ctx.save();
  const p = easeInOutCubic(progress);
  const offset = (p - 0.5) * 2; // -1 -> +1
  ctx.fillStyle = color;
  ctx.beginPath();
  const cx = width * (0.5 + offset * 0.9);
  const skew = width * 0.28;
  ctx.moveTo(cx - width * 0.45 + skew, 0);
  ctx.lineTo(cx + width * 0.45 + skew, 0);
  ctx.lineTo(cx + width * 0.45 - skew, height);
  ctx.lineTo(cx - width * 0.45 - skew, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderRewindVideoFrame(opts: RenderVideoFrameOptions) {
  const { ctx, width, height, timeSec, report, hideUsd, maskAddr, format } = opts;
  const isStory = format === 'story';
  const pal = PALETTE[report.persona.accentTheme] || PALETTE.lime;

  // Beat pulse synchronized to the wallet's real Tempo BPM!
  const beatsPerSec = Math.max(1.2, Math.min(2.8, report.persona.tempoBpm / 60));
  const beatPhase = (timeSec * beatsPerSec) % 1;
  const beatPulse = Math.pow(1 - beatPhase, 3); // sharp hit on beat, smooth decay

  const walletTag = maskAddr
    ? report.shortAddress
    : `${report.walletAddress.slice(0, 10)}...${report.walletAddress.slice(-6)}`;

  const pad = isStory ? 54 : 64;

  // Scene timeline (12.5 seconds total — 5 rapid-fire Spotify Wrapped chapters)
  // S1: 0.0 - 2.5  | Visual Mixtape Intro ("YOUR 2026 SOLANA REWIND")
  // S2: 2.5 - 5.2  | Full-Bleed Color Flip Persona Drop + Rolling Win Rate
  // S3: 5.2 - 7.8  | Best Catch + "Sold Too Soon" Plot Twist
  // S4: 7.8 - 10.3 | 2027 Rule Replay Animated Bar Race
  // S5: 10.3 - 12.5| Studio Share Outro Card + CoinGecko Attribution

  if (timeSec < 2.5) {
    // =========================================================================
    // SCENE 1: VISUAL MIXTAPE INTRO
    // =========================================================================
    const t = timeSec / 2.5;
    ctx.fillStyle = '#09090E';
    ctx.fillRect(0, 0, width, height);

    // Pulsing radial neon aura
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      20,
      width * 0.5,
      height * 0.45,
      Math.max(width, height) * (0.55 + beatPulse * 0.08)
    );
    grad.addColorStop(0, `${pal.main}44`);
    grad.addColorStop(0.5, `${pal.secondary}16`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    drawSubtleGridAndNoise(ctx, width, height, pal.main, 0.05);

    // Spinning vinyl grooves pulsing to BPM
    ctx.save();
    ctx.translate(width / 2, height * (isStory ? 0.46 : 0.5));
    const maxR = Math.min(width, height) * 0.42;
    for (let i = 1; i <= 5; i++) {
      const r = (maxR * i) / 5 + beatPulse * (i * 3.5);
      ctx.beginPath();
      ctx.arc(0, 0, r, timeSec * (i % 2 ? 1.4 : -1.1), timeSec * (i % 2 ? 1.4 : -1.1) + Math.PI * 1.45);
      ctx.strokeStyle = i === 5 ? pal.main : 'rgba(255,255,255,0.16)';
      ctx.lineWidth = i === 5 ? 4 : 2;
      ctx.stroke();
    }
    ctx.restore();

    // Diagonal scrolling ticker bands (classic Wrapped energy)
    drawScrollingTicker(
      ctx,
      isStory ? height * 0.12 : height * 0.11,
      width,
      timeSec,
      'SOLANA REWIND 2026   •   MONEY RHYTHM',
      pal.main,
      '#09090E',
      115,
      isStory ? 44 : 38,
      -0.045
    );

    drawScrollingTicker(
      ctx,
      isStory ? height * 0.88 : height * 0.89,
      width,
      timeSec,
      `${report.persona.tempoLabel.toUpperCase()}   •   POWERED BY COINGECKO`,
      'rgba(255,255,255,0.1)',
      '#F6F5F2',
      -95,
      isStory ? 40 : 34,
      0.035
    );

    // Kinetic stacked headline slams
    const lines = [
      { text: 'YOUR 2026', delay: 0.08, color: '#FFFFFF' },
      { text: 'SOLANA', delay: 0.24, color: pal.main },
      { text: 'REWIND.', delay: 0.42, color: '#FFFFFF' },
    ];
    const baseFont = isStory ? 104 : 88;
    const startY = height * (isStory ? 0.36 : 0.31);

    lines.forEach((item, idx) => {
      const p = easeOutBack((timeSec - item.delay) / 0.45);
      const alpha = clamp01((timeSec - item.delay) / 0.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      const scale = 0.72 + 0.28 * p + beatPulse * 0.02;
      ctx.translate(width / 2, startY + idx * (baseFont * 1.05));
      ctx.scale(scale, scale);
      ctx.font = `900 ${baseFont}px "Fraunces", Georgia, serif`;
      ctx.fillStyle = item.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.text, 0, 0);
      ctx.restore();
    });

    // Wallet & Privacy pill
    if (t > 0.35) {
      const pillAlpha = clamp01((t - 0.35) / 0.2);
      ctx.save();
      ctx.globalAlpha = pillAlpha;
      drawPill(
        ctx,
        hideUsd ? `${walletTag}  ·  % ONLY SAFE MODE` : walletTag,
        width / 2,
        height * (isStory ? 0.67 : 0.72),
        {
          bg: 'rgba(15, 15, 24, 0.88)',
          border: `${pal.main}88`,
          color: '#FFFFFF',
          fontSize: isStory ? 22 : 18,
          align: 'center',
        }
      );
      ctx.restore();
    }
  } else if (timeSec < 5.2) {
    // =========================================================================
    // SCENE 2: FULL-BLEED COLOR FLIP — PERSONA DROP
    // =========================================================================
    const localT = timeSec - 2.5;
    // Stark Spotify-style bright neon background with obsidian ink!
    ctx.fillStyle = pal.main;
    ctx.fillRect(0, 0, width, height);

    // Bold black geometric corner accents (positioned clear of top pill)
    ctx.save();
    ctx.fillStyle = '#09090E';
    ctx.beginPath();
    ctx.arc(width * 1.02, height * 0.24, (isStory ? 118 : 115) + beatPulse * 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Animated BPM equalizer bars along bottom
    const barCount = isStory ? 18 : 28;
    const barW = (width - pad * 2) / barCount;
    for (let i = 0; i < barCount; i++) {
      const wave = Math.abs(Math.sin(timeSec * 5.2 + i * 0.55));
      const h = (26 + wave * 82) * (0.85 + beatPulse * 0.35);
      ctx.fillStyle = 'rgba(9, 9, 14, 0.16)';
      roundedRect(ctx, pad + i * barW + 3, height - pad - h, barW - 6, h, 6);
      ctx.fill();
    }

    // Header pill
    drawPill(ctx, `2026 PERSONA  ·  ${report.persona.tempoLabel.toUpperCase()}`, pad, pad, {
      bg: '#09090E',
      border: '#09090E',
      color: pal.main,
      fontSize: isStory ? 18 : 16,
      align: 'left',
    });

    // Massive kinetic Persona Title
    const titleP = easeOutBack(localT / 0.52);
    ctx.save();
    const personaFont = isStory ? 80 : 72;
    ctx.font = `900 ${personaFont}px "Fraunces", Georgia, serif`;
    const titleLines = wrapTextLines(ctx, report.persona.name, width - pad * 2, 3);
    const titleStartY = isStory ? height * 0.2 : height * 0.25;

    titleLines.forEach((ln, i) => {
      ctx.save();
      const slideX = (1 - easeOutExpo((localT - i * 0.08) / 0.45)) * -120;
      ctx.translate(pad + slideX, titleStartY + i * (personaFont * 1.06));
      ctx.scale(0.92 + 0.08 * titleP, 0.92 + 0.08 * titleP);
      ctx.fillStyle = '#09090E';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ln, 0, 0);
      ctx.restore();
    });
    ctx.restore();

    // Tagline (full 3-line wrap with zero truncation)
    ctx.save();
    ctx.globalAlpha = clamp01((localT - 0.35) / 0.3);
    ctx.font = `600 ${isStory ? 26 : 22}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(9, 9, 14, 0.84)';
    const tagLines = wrapTextLines(ctx, `“${report.persona.tagline}”`, width - pad * 2, 3);
    const tagY = isStory ? height * 0.45 : height * 0.49;
    tagLines.forEach((ln, i) => {
      ctx.fillText(ln, pad, tagY + i * (isStory ? 35 : 29));
    });
    ctx.restore();

    // Giant Animated Win Rate + Net Rhythm Block
    const statP = easeOutExpo((localT - 0.45) / 0.8);
    const displayWinRate = Math.round(report.overview.winRatePct * statP);
    const cardY = isStory ? height * 0.61 : height * 0.66;
    const cardH = isStory ? 240 : 155;

    ctx.save();
    roundedRect(ctx, pad, cardY, width - pad * 2, cardH, 28);
    ctx.fillStyle = '#09090E';
    ctx.fill();

    // Left metric: Win Rate
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = `600 ${isStory ? 22 : 17}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('2026 WIN RATE', pad + 32, cardY + (isStory ? 48 : 38));

    ctx.fillStyle = pal.main;
    ctx.font = `900 ${isStory ? 86 : 62}px "JetBrains Mono", monospace`;
    ctx.fillText(`${displayWinRate}%`, pad + 32, cardY + (isStory ? 148 : 108));

    // Right metric: Net 2026 Rhythm
    const midX = pad + (width - pad * 2) * 0.52;
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.font = `600 ${isStory ? 22 : 17}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('NET 2026 RHYTHM', midX, cardY + (isStory ? 48 : 38));

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 72 : 56}px "JetBrains Mono", monospace`;
    ctx.fillText(formatPct(report.overview.netReturnPct), midX, cardY + (isStory ? 144 : 106));

    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = `600 ${isStory ? 20 : 15}px "Plus Jakarta Sans", sans-serif`;
    const subMetric = hideUsd
      ? `${report.overview.tokensTouched} Solana tokens · % Only`
      : `${formatUsd(report.overview.netReturnUsd, true)} across ${report.overview.tokensTouched} tokens`;
    ctx.fillText(subMetric, midX, cardY + (isStory ? 196 : 138));
    ctx.restore();
  } else if (timeSec < 7.8) {
    // =========================================================================
    // SCENE 3: BEST CATCH & "SOLD TOO SOON" PLOT TWIST
    // =========================================================================
    const localT = timeSec - 5.2;
    ctx.fillStyle = '#09090E';
    ctx.fillRect(0, 0, width, height);

    // Dramatic warm amber/coral glow
    const grad = ctx.createRadialGradient(
      width * 0.8,
      height * 0.72,
      20,
      width * 0.8,
      height * 0.72,
      Math.max(width, height) * 0.65
    );
    grad.addColorStop(0, 'rgba(255, 181, 71, 0.28)');
    grad.addColorStop(0.5, 'rgba(255, 107, 122, 0.12)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    drawSubtleGridAndNoise(ctx, width, height, '#FFB547', 0.05);

    drawPill(ctx, 'PLOT TWIST · YOUR BIGGEST MOMENTS', pad, pad, {
      bg: 'rgba(255, 181, 71, 0.16)',
      border: 'rgba(255, 181, 71, 0.5)',
      color: '#FFB547',
      fontSize: isStory ? 20 : 16,
    });

    // Card A: Brightest Catch
    const p1 = easeOutBack(localT / 0.45);
    const boxW = isStory ? width - pad * 2 : (width - pad * 2 - 24) * 0.46;
    const box1Y = isStory ? pad + 92 : pad + 84;
    const box1H = isStory ? 310 : height - pad * 2 - 120;

    ctx.save();
    ctx.translate(0, (1 - p1) * 40);
    roundedRect(ctx, pad, box1Y, boxW, box1H, 28);
    ctx.fillStyle = 'rgba(200, 255, 98, 0.09)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 255, 98, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#C8FF62';
    ctx.font = `800 ${isStory ? 20 : 16}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('BRIGHTEST 2026 CATCH', pad + 30, box1Y + 46);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 66 : 54}px "Fraunces", Georgia, serif`;
    ctx.fillText(report.moments.bestWin.tokenSymbol, pad + 30, box1Y + (isStory ? 128 : 118));

    ctx.fillStyle = '#C8FF62';
    ctx.font = `900 ${isStory ? 76 : 62}px "JetBrains Mono", monospace`;
    ctx.fillText(formatPct(report.moments.bestWin.pctChange), pad + 30, box1Y + (isStory ? 222 : 200));

    if (!hideUsd) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `600 ${isStory ? 22 : 18}px "JetBrains Mono", monospace`;
      ctx.fillText(
        `${formatUsd(report.moments.bestWin.usdImpact, true)} net catch`,
        pad + 30,
        box1Y + (isStory ? 270 : 246)
      );
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = `600 ${isStory ? 21 : 17}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(report.moments.bestWin.holdDurationLabel, pad + 30, box1Y + (isStory ? 270 : 246));
    }
    ctx.restore();

    // Card B: Sold Too Soon Spotlight (with live animated rising trajectory line!)
    const p2 = easeOutBack((localT - 0.35) / 0.5);
    const box2X = isStory ? pad : pad + boxW + 24;
    const box2Y = isStory ? box1Y + box1H + 34 : box1Y;
    const box2W = isStory ? width - pad * 2 : width - pad * 2 - boxW - 24;
    const box2H = isStory ? height - box2Y - pad - 40 : box1H;

    ctx.save();
    ctx.globalAlpha = clamp01((localT - 0.25) / 0.25);
    ctx.translate(0, (1 - p2) * 50);
    roundedRect(ctx, box2X, box2Y, box2W, box2H, 28);
    ctx.fillStyle = 'rgba(255, 181, 71, 0.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 181, 71, 0.52)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFB547';
    ctx.font = `800 ${isStory ? 21 : 17}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('“SOLD TOO SOON” CHECK', box2X + 30, box2Y + 46);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 54 : 44}px "Fraunces", Georgia, serif`;
    ctx.fillText(report.moments.soldTooSoon.tokenSymbol, box2X + 30, box2Y + (isStory ? 116 : 104));

    const rallyCount = Math.round(
      report.moments.soldTooSoon.postExitPeakPct * easeOutExpo((localT - 0.4) / 0.9)
    );
    ctx.fillStyle = '#FFB547';
    ctx.font = `900 ${isStory ? 84 : 68}px "JetBrains Mono", monospace`;
    ctx.fillText(`+${rallyCount}%`, box2X + 30, box2Y + (isStory ? 216 : 188));

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 ${isStory ? 24 : 19}px "Plus Jakarta Sans", sans-serif`;
    const soonCaption = hideUsd
      ? `rallied right after you exited at ${formatPct(report.moments.soldTooSoon.capturedPct)}`
      : `rallied after exit (${formatUsd(report.moments.soldTooSoon.missedUsdUpside, true)} missed)`;
    const soonLines = wrapTextLines(ctx, soonCaption, box2W - 60, 2);
    soonLines.forEach((ln, i) => {
      ctx.fillText(ln, box2X + 30, box2Y + (isStory ? 276 : 238) + i * 30);
    });

    // Animated rising curve visual showing post-exit takeoff
    const curveProg = easeOutExpo((localT - 0.45) / 1.1);
    const chartLeft = box2X + 34;
    const chartRight = box2X + box2W - 34;
    const chartBottom = box2Y + box2H - 36;
    const chartHeight = isStory ? 150 : 90;

    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps * curveProg; i++) {
      const f = i / steps;
      const cx = chartLeft + f * (chartRight - chartLeft);
      const cy =
        chartBottom -
        (f < 0.35
          ? f * 0.45 * chartHeight
          : (0.16 + Math.pow((f - 0.35) / 0.65, 1.8) * 0.84) * chartHeight);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.strokeStyle = '#FFB547';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // "YOU EXITED" dot at 35% mark
    if (curveProg > 0.35) {
      const exitX = chartLeft + 0.35 * (chartRight - chartLeft);
      const exitY = chartBottom - 0.16 * chartHeight;
      ctx.fillStyle = '#FF6B7A';
      ctx.beginPath();
      ctx.arc(exitX, exitY, 9 + beatPulse * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${isStory ? 17 : 13}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('YOU SOLD HERE', exitX - 10, exitY + 26);
    }
    ctx.restore();
  } else if (timeSec < 10.3) {
    // =========================================================================
    // SCENE 4: YOUR 2027 PERSONAL RULE — COUNTERFACTUAL BAR RACE
    // =========================================================================
    const localT = timeSec - 7.8;
    ctx.fillStyle = '#09090E';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.3,
      30,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.7
    );
    grad.addColorStop(0, 'rgba(62, 232, 181, 0.25)');
    grad.addColorStop(0.5, 'rgba(200, 255, 98, 0.12)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    drawSubtleGridAndNoise(ctx, width, height, '#3EE8B5', 0.05);

    drawPill(ctx, 'YOUR 2027 MONEY-HABIT COACH', pad, pad, {
      bg: 'rgba(62, 232, 181, 0.16)',
      border: 'rgba(62, 232, 181, 0.45)',
      color: '#3EE8B5',
      fontSize: isStory ? 20 : 16,
    });

    // Rule Headline
    ctx.save();
    const titleFont = isStory ? 62 : 52;
    ctx.font = `900 ${titleFont}px "Fraunces", Georgia, serif`;
    ctx.fillStyle = '#FFFFFF';
    const ruleLines = wrapTextLines(ctx, report.rule2027.ruleTitle, width - pad * 2, 2);
    const ruleY = pad + (isStory ? 96 : 74);
    ruleLines.forEach((ln, i) => {
      ctx.fillText(ln, pad, ruleY + i * (titleFont * 1.1));
    });
    ctx.restore();

    // Animated Before vs After Bar Race
    const barAnim = easeOutExpo((localT - 0.25) / 1.0);
    const actualPct = report.rule2027.counterfactual.actualNetPct;
    const simPct = report.rule2027.counterfactual.simulatedNetPct;
    const maxScale = Math.max(Math.abs(actualPct), Math.abs(simPct), 20);

    const raceY = isStory ? height * 0.38 : height * 0.4;
    const raceH = isStory ? 440 : 250;
    const barMaxW = width - pad * 2 - 64;

    ctx.save();
    roundedRect(ctx, pad, raceY, width - pad * 2, raceH, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Bar 1: Actual 2026
    const b1Y = raceY + (isStory ? 54 : 34);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `700 ${isStory ? 22 : 17}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('ACTUAL 2026 RHYTHM', pad + 32, b1Y);

    const b1Ratio = Math.max(0.14, Math.abs(actualPct) / maxScale);
    const b1W = barMaxW * b1Ratio * clamp01(barAnim * 1.3);
    roundedRect(ctx, pad + 32, b1Y + (isStory ? 26 : 16), Math.max(120, b1W), isStory ? 76 : 52, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 38 : 28}px "JetBrains Mono", monospace`;
    ctx.fillText(
      hideUsd
        ? formatPct(actualPct)
        : `${formatPct(actualPct)} (${formatUsd(report.rule2027.counterfactual.actualNetUsd, true)})`,
      pad + 50,
      b1Y + (isStory ? 76 : 51)
    );

    // Bar 2: Replayed With 2027 Rule (shoots across the screen!)
    const b2Y = raceY + (isStory ? 216 : 134);
    ctx.fillStyle = '#C8FF62';
    ctx.font = `800 ${isStory ? 22 : 17}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('REPLAYED WITH YOUR 2027 RULE', pad + 32, b2Y);

    const b2W = barMaxW * Math.max(0.45, Math.abs(simPct) / maxScale) * barAnim;
    roundedRect(ctx, pad + 32, b2Y + (isStory ? 26 : 16), Math.max(150, b2W), isStory ? 96 : 64, 18);
    ctx.fillStyle = '#C8FF62';
    ctx.fill();

    const animatedSimPct = actualPct + (simPct - actualPct) * barAnim;
    ctx.fillStyle = '#09090E';
    ctx.font = `900 ${isStory ? 44 : 32}px "JetBrains Mono", monospace`;
    ctx.fillText(
      hideUsd
        ? formatPct(animatedSimPct)
        : `${formatPct(animatedSimPct)} (${formatUsd(
            report.rule2027.counterfactual.simulatedNetUsd,
            true
          )})`,
      pad + 50,
      b2Y + (isStory ? 88 : 58)
    );
    ctx.restore();

    // Bottom plain-English rule note
    ctx.save();
    ctx.globalAlpha = clamp01((localT - 0.5) / 0.35);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `500 ${isStory ? 26 : 20}px "Plus Jakarta Sans", sans-serif`;
    const noteLines = wrapTextLines(ctx, report.rule2027.ruleStatement, width - pad * 2, 3);
    const noteY = isStory ? height * 0.78 : height * 0.81;
    noteLines.forEach((ln, i) => {
      ctx.fillText(ln, pad, noteY + i * (isStory ? 36 : 28));
    });
    ctx.restore();
  } else {
    // =========================================================================
    // SCENE 5: ICONIC OUTRO SHARE CARD (FREEZE-FRAME THUMBNAIL READY!)
    // =========================================================================
    const localT = timeSec - 10.3;
    const zoomP = easeOutBack(localT / 0.55);

    ctx.fillStyle = '#09090E';
    ctx.fillRect(0, 0, width, height);

    const grad = ctx.createRadialGradient(
      width * 0.85,
      height * 0.18,
      20,
      width * 0.85,
      height * 0.18,
      Math.max(width, height) * 0.7
    );
    grad.addColorStop(0, `${pal.main}3A`);
    grad.addColorStop(0.55, `${pal.secondary}15`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    drawSubtleGridAndNoise(ctx, width, height, pal.main, 0.045);

    ctx.save();
    const scale = 0.94 + 0.06 * zoomP;
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-width / 2, -height / 2);

    // Inner Studio Card Frame
    const cx = pad;
    const cy = isStory ? pad + 60 : pad - 6;
    const cw = width - pad * 2;
    const ch = isStory ? height - pad * 2 - 120 : height - pad * 2 + 12;

    roundedRect(ctx, cx, cy, cw, ch, 34);
    ctx.fillStyle = 'rgba(16, 16, 26, 0.92)';
    ctx.fill();
    ctx.strokeStyle = `${pal.main}66`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Top row: Rewind 2026 + Privacy/Wallet Badge
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isStory ? 34 : 26}px "Fraunces", Georgia, serif`;
    ctx.fillText('Rewind 2026', cx + 38, cy + 58);

    drawPill(
      ctx,
      hideUsd ? `% ONLY · ${walletTag}` : walletTag,
      cx + cw - 38,
      cy + 30,
      {
        bg: hideUsd ? 'rgba(62, 232, 181, 0.15)' : 'rgba(255,255,255,0.08)',
        border: hideUsd ? 'rgba(62, 232, 181, 0.5)' : 'rgba(255,255,255,0.18)',
        color: hideUsd ? '#3EE8B5' : '#FFFFFF',
        fontSize: isStory ? 18 : 15,
        align: 'right',
      }
    );

    // Tempo Pill + Persona Name
    drawPill(ctx, report.persona.tempoLabel.toUpperCase(), cx + 38, cy + (isStory ? 116 : 92), {
      bg: `${pal.main}22`,
      border: `${pal.main}66`,
      color: pal.main,
      fontSize: isStory ? 18 : 14,
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 68 : 54}px "Fraunces", Georgia, serif`;
    const outroLines = wrapTextLines(ctx, report.persona.name, cw - 76, 2);
    outroLines.forEach((ln, i) => {
      ctx.fillText(ln, cx + 38, cy + (isStory ? 226 : 182) + i * (isStory ? 74 : 58));
    });

    // 3 Stat Tiles
    const tiles = [
      { label: 'WIN RATE', val: `${report.overview.winRatePct}%`, sub: `${report.overview.tokensTouched} tokens`, highlight: false },
      {
        label: '2026 NET',
        val: formatPct(report.overview.netReturnPct),
        sub: hideUsd ? `Best: ${report.moments.bestWin.tokenSymbol}` : formatUsd(report.overview.netReturnUsd, true),
        highlight: false,
      },
      {
        label: '2027 RULE',
        val: formatPct(report.rule2027.counterfactual.simulatedNetPct),
        sub: hideUsd ? 'Simulated lift' : formatUsd(report.rule2027.counterfactual.simulatedNetUsd, true),
        highlight: true,
      },
    ];

    const tileTop = cy + (isStory ? 410 : 284);
    if (isStory) {
      tiles.forEach((tile, idx) => {
        const ty = tileTop + idx * 144;
        roundedRect(ctx, cx + 38, ty, cw - 76, 124, 22);
        ctx.fillStyle = tile.highlight ? `${pal.main}1F` : 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = tile.highlight ? `${pal.main}66` : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = tile.highlight ? pal.main : 'rgba(255,255,255,0.55)';
        ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(tile.label, cx + 66, ty + 42);

        ctx.fillStyle = tile.highlight ? pal.main : '#FFFFFF';
        ctx.font = '900 46px "JetBrains Mono", monospace';
        ctx.fillText(tile.val, cx + 66, ty + 96);

        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(tile.sub, cx + cw - 66, ty + 76);
        ctx.textAlign = 'left';
      });
    } else {
      const tileW = (cw - 76 - 32) / 3;
      tiles.forEach((tile, idx) => {
        const tx = cx + 38 + idx * (tileW + 16);
        roundedRect(ctx, tx, tileTop, tileW, 146, 22);
        ctx.fillStyle = tile.highlight ? `${pal.main}1F` : 'rgba(255,255,255,0.045)';
        ctx.fill();
        ctx.strokeStyle = tile.highlight ? `${pal.main}66` : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = tile.highlight ? pal.main : 'rgba(255,255,255,0.55)';
        ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(tile.label, tx + 24, tileTop + 36);

        ctx.fillStyle = tile.highlight ? pal.main : '#FFFFFF';
        ctx.font = '900 42px "JetBrains Mono", monospace';
        ctx.fillText(tile.val, tx + 24, tileTop + 90);

        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.font = '600 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(tile.sub, tx + 24, tileTop + 124);
      });
    }

    // Footer lockup inside card
    const footY = cy + ch - 42;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 38, footY - 34);
    ctx.lineTo(cx + cw - 38, footY - 34);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = `700 ${isStory ? 19 : 15}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('solrewind.app · Solana 2026', cx + 38, footY);

    ctx.fillStyle = pal.main;
    ctx.textAlign = 'right';
    ctx.fillText('● Powered by CoinGecko Onchain API', cx + cw - 38, footY);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // Diagonal Spotify-Wrapped Curtain Wipes between chapters
  const cuts = [2.5, 5.2, 7.8, 10.3];
  for (const cut of cuts) {
    const dt = timeSec - (cut - 0.14);
    if (dt >= 0 && dt <= 0.28) {
      drawWipeCurtain(ctx, width, height, dt / 0.28, pal.main);
    }
  }

  // Thin top progress bar across entire 12.5s reel
  const totalProg = clamp01(timeSec / RECAP_DURATION_SEC);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 0, width, 6);
  ctx.fillStyle = pal.main;
  ctx.fillRect(0, 0, width * totalProg, 6);
}
