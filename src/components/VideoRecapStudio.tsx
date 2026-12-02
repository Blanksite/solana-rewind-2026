'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Film,
  Loader2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TempoBeatEngine } from '@/lib/video/beatAudioEngine';
import {
  RECAP_DURATION_SEC,
  renderRewindVideoFrame,
  VideoFormat,
} from '@/lib/video/rewindCanvasRenderer';
import { WrappedReport } from '@/types/wrapped';

function pickSupportedRecorderMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    } catch {
      // continue checking
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export function VideoRecapStudio({
  report,
  hideUsd,
  maskAddr,
  onShareX,
}: {
  report: WrappedReport;
  hideUsd: boolean;
  maskAddr: boolean;
  onShareX: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const beatRef = useRef<TempoBeatEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const [format, setFormat] = useState<VideoFormat>('story');
  const [isPlaying, setIsPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [timeSec, setTimeSec] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [renderedVideo, setRenderedVideo] = useState<{
    url: string;
    file: File;
    ext: 'mp4' | 'webm';
  } | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const timeRef = useRef(0);
  const lastFrameMsRef = useRef<number | null>(null);

  const width = format === 'story' ? 720 : 1280;
  const height = format === 'story' ? 1280 : 720;

  // Clean up object URL & audio on unmount
  useEffect(() => {
    return () => {
      beatRef.current?.stop();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (renderedVideo?.url) URL.revokeObjectURL(renderedVideo.url);
    };
  }, [renderedVideo]);

  // Invalidate cached video when privacy toggles or aspect ratio change
  useEffect(() => {
    setRenderedVideo((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setStatusNote(null);
  }, [hideUsd, maskAddr, format]);

  // Main animation loop for live preview & recording
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = (t: number) => {
      renderRewindVideoFrame({
        ctx,
        width,
        height,
        timeSec: t,
        report,
        hideUsd,
        maskAddr,
        format,
      });
    };

    // Immediate frame paint
    draw(timeRef.current);

    if (!isPlaying && !isRecording) {
      lastFrameMsRef.current = null;
      return;
    }

    lastFrameMsRef.current = performance.now();
    const tick = (now: number) => {
      const prev = lastFrameMsRef.current ?? now;
      const dt = Math.min(0.1, (now - prev) / 1000);
      lastFrameMsRef.current = now;

      let nextT = timeRef.current + dt;
      if (isRecording) {
        if (nextT >= RECAP_DURATION_SEC) {
          nextT = RECAP_DURATION_SEC;
          timeRef.current = nextT;
          setTimeSec(nextT);
          setRecordProgress(100);
          draw(nextT);
          if (recorderRef.current && recorderRef.current.state === 'recording') {
            recorderRef.current.stop();
          }
          return;
        }
        setRecordProgress(Math.min(99, Math.round((nextT / RECAP_DURATION_SEC) * 100)));
      } else if (nextT >= RECAP_DURATION_SEC) {
        nextT = 0; // loop smoothly in preview mode
      }

      timeRef.current = nextT;
      setTimeSec(nextT);
      draw(nextT);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, isRecording, width, height, report, hideUsd, maskAddr, format]);

  const toggleSound = useCallback(() => {
    if (isRecording) return;
    setSoundOn((prev) => {
      const next = !prev;
      if (next) {
        if (!beatRef.current) beatRef.current = new TempoBeatEngine();
        beatRef.current.start(report.persona.tempoBpm, { muted: false });
        setIsPlaying(true);
      } else {
        beatRef.current?.stop();
      }
      return next;
    });
  }, [isRecording, report.persona.tempoBpm]);

  const handlePlayPause = useCallback(() => {
    if (isRecording) return;
    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) {
        beatRef.current?.stop();
      } else if (soundOn) {
        if (!beatRef.current) beatRef.current = new TempoBeatEngine();
        beatRef.current.start(report.persona.tempoBpm, { muted: false });
      }
      return next;
    });
  }, [isRecording, soundOn, report.persona.tempoBpm]);

  const handleRestart = useCallback(() => {
    if (isRecording) return;
    timeRef.current = 0;
    setTimeSec(0);
    setIsPlaying(true);
  }, [isRecording]);

  const handleExportVideo = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording) return;

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setStatusNote('Your browser does not support in-browser video export. Use Chrome, Edge, or Safari 18+.');
      return;
    }

    try {
      setStatusNote(null);
      setRecordProgress(0);
      beatRef.current?.stop();

      // Rewind to 0.0s before starting capture
      timeRef.current = 0;
      setTimeSec(0);

      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      // Attach live BPM-synced Web Audio track directly into recorded video!
      // Respects user's speaker mute while still embedding crisp music into the video file.
      if (!beatRef.current) beatRef.current = new TempoBeatEngine();
      const audioStream = beatRef.current.start(report.persona.tempoBpm, {
        muted: !soundOn,
        captureStream: true,
      });
      if (audioStream) {
        for (const t of audioStream.getAudioTracks()) {
          tracks.push(t);
        }
      }

      const combined = new MediaStream(tracks);
      const { mimeType, ext } = pickSupportedRecorderMime();
      const recorder = new MediaRecorder(combined, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: 5_500_000,
        audioBitsPerSecond: 128_000,
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        beatRef.current?.stop();
        if (soundOn) {
          // Resume preview audio softly if user had sound on
          beatRef.current?.start(report.persona.tempoBpm, { muted: false });
        }
        setIsRecording(false);
        setRecordProgress(100);

        const finalMime = mimeType || (ext === 'mp4' ? 'video/mp4' : 'video/webm');
        const blob = new Blob(chunks, { type: finalMime });
        const fileName = `solana-rewind-2026-${hideUsd ? 'pct-only' : 'full'}-${format}.${ext}`;
        const file = new File([blob], fileName, { type: finalMime });
        const url = URL.createObjectURL(blob);

        setRenderedVideo((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return { url, file, ext };
        });

        // Auto-download immediately
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();

        setStatusNote(
          `Saved ${fileName} (${(blob.size / (1024 * 1024)).toFixed(1)} MB · ${report.persona.tempoBpm} BPM beat included). Ready to post on Reels, TikTok, or X!`
        );
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setIsPlaying(true);
      setIsRecording(true);
    } catch {
      beatRef.current?.stop();
      setIsRecording(false);
      setStatusNote('Could not record video in this browser tab. Try downloading the PNG card or retrying.');
    }
  }, [isRecording, report.persona.tempoBpm, soundOn, hideUsd, format]);

  const handleNativeShareVideo = useCallback(async () => {
    if (!renderedVideo) return;
    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      navigator.canShare?.({ files: [renderedVideo.file] })
    ) {
      try {
        await navigator.share({
          title: `My 2026 Solana Rewind — ${report.persona.name}`,
          text: `Unwrapped my 2026 Solana money rhythm (${report.persona.name}) on Rewind!`,
          files: [renderedVideo.file],
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    // Fallback: open X share intent
    onShareX();
  }, [renderedVideo, report.persona.name, onShareX]);

  return (
    <div className="space-y-4">
      {/* Studio Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center p-1 rounded-xl bg-white/[0.05] border border-white/10">
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setFormat('story')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              format === 'story'
                ? 'bg-aurora-lime text-obsidian'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>9:16 Reels / Story</span>
          </button>
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setFormat('landscape')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              format === 'landscape'
                ? 'bg-aurora-lime text-obsidian'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>16:9 X Video</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            disabled={isRecording}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              soundOn
                ? 'bg-aurora-lime/15 text-aurora-lime border-aurora-lime/40'
                : 'bg-white/[0.05] text-white/70 border-white/10 hover:text-white'
            }`}
          >
            {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundOn ? `${report.persona.tempoBpm} BPM Beat On` : 'Enable Beat Audio'}</span>
          </button>

          <button
            type="button"
            onClick={handlePlayPause}
            disabled={isRecording}
            aria-label={isPlaying ? 'Pause video preview' : 'Play video preview'}
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white disabled:opacity-40"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            disabled={isRecording}
            aria-label="Replay video from start"
            className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/12 border border-white/10 text-white disabled:opacity-40"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Kinetic Canvas Stage */}
      <div className="relative flex flex-col items-center justify-center rounded-2xl bg-[#07070B] border border-white/12 p-3 sm:p-4 overflow-hidden">
        <div
          className={`relative overflow-hidden rounded-xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85)] border border-white/15 ${
            format === 'story' ? 'w-full max-w-[260px] aspect-[9/16]' : 'w-full max-w-[560px] aspect-video'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className="w-full h-full block"
          />

          {isRecording && (
            <div className="absolute inset-x-3 bottom-3 px-3 py-2 rounded-xl bg-black/80 backdrop-blur-md border border-aurora-lime/40 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-aurora-lime font-semibold">
                <span className="w-2 h-2 rounded-full bg-aurora-coral animate-ping" />
                Recording 12.5s Reel...
              </span>
              <span className="font-mono font-bold text-white">{recordProgress}%</span>
            </div>
          )}
        </div>

        {/* Interactive Scrubber */}
        <div className="w-full max-w-md mt-3 flex items-center gap-3 text-[11px] font-mono text-white/55">
          <span>{timeSec.toFixed(1)}s</span>
          <input
            type="range"
            min={0}
            max={RECAP_DURATION_SEC}
            step={0.05}
            value={timeSec}
            disabled={isRecording}
            onChange={(e) => {
              const val = Number(e.target.value);
              timeRef.current = val;
              setTimeSec(val);
              const canvas = canvasRef.current;
              const ctx = canvas?.getContext('2d');
              if (ctx) {
                renderRewindVideoFrame({
                  ctx,
                  width,
                  height,
                  timeSec: val,
                  report,
                  hideUsd,
                  maskAddr,
                  format,
                });
              }
            }}
            aria-label="Video timeline scrubber"
            className="flex-1 accent-[#C8FF62] h-1.5 cursor-pointer"
          />
          <span>{RECAP_DURATION_SEC.toFixed(1)}s</span>
        </div>
      </div>

      {/* Export & Share Video Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleExportVideo}
          disabled={isRecording}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-aurora-lime text-obsidian font-semibold text-xs sm:text-sm hover:bg-[#d6ff85] transition-colors disabled:opacity-70"
        >
          {isRecording ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Exporting Video ({recordProgress}%)...</span>
            </>
          ) : (
            <>
              <Film className="w-4 h-4" />
              <span>
                {renderedVideo
                  ? `Re-Export ${format === 'story' ? '9:16' : '16:9'} Video`
                  : `Download 12s Recap Video (${hideUsd ? '% Only' : 'Full $'})`}
              </span>
            </>
          )}
        </button>

        {renderedVideo && (
          <>
            <button
              type="button"
              onClick={handleNativeShareVideo}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-aurora-mint/20 hover:bg-aurora-mint/30 border border-aurora-mint/45 text-aurora-mint font-semibold text-xs sm:text-sm transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Video</span>
            </button>

            <a
              href={renderedVideo.url}
              download={renderedVideo.file.name}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/14 border border-white/15 text-white text-xs sm:text-sm font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Save .{renderedVideo.ext}</span>
            </a>
          </>
        )}

        {!renderedVideo && (
          <button
            type="button"
            onClick={onShareX}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/14 border border-white/15 text-white text-xs sm:text-sm font-medium transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>Share on X</span>
          </button>
        )}
      </div>

      {statusNote && (
        <div className="p-3 rounded-xl bg-aurora-lime/10 border border-aurora-lime/30 text-xs text-aurora-lime flex items-start gap-2">
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{statusNote}</span>
        </div>
      )}
    </div>
  );
}
