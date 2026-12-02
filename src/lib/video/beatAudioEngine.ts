'use client';

/**
 * Lightweight Web Audio API beat synthesizer synced to the wallet's Tempo BPM.
 * Plays live preview audio AND optionally pipes into a MediaStreamAudioDestinationNode
 * so recorded .mp4 / .webm recap videos include crisp beat-matched music with zero external audio assets.
 */
export class TempoBeatEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;
  private bpm = 120;
  private isMuted = false;

  start(bpm: number, opts?: { muted?: boolean; captureStream?: boolean }): MediaStream | null {
    this.stop();
    this.bpm = Math.min(168, Math.max(76, bpm || 120));
    this.isMuted = Boolean(opts?.muted);

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.34;

    // Route to speakers unless muted
    const speakerGain = ctx.createGain();
    speakerGain.gain.value = this.isMuted ? 0 : 1;
    masterGain.connect(speakerGain);
    speakerGain.connect(ctx.destination);

    let capturedStream: MediaStream | null = null;
    if (opts?.captureStream) {
      const dest = ctx.createMediaStreamDestination();
      masterGain.connect(dest);
      this.streamDest = dest;
      capturedStream = dest.stream;
    }

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.currentStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;

    // 16th-note lookahead scheduler
    const stepDuration = 60 / this.bpm / 4;
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.masterGain) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.12) {
        this.scheduleStep(this.currentStep, this.nextNoteTime, stepDuration);
        this.nextNoteTime += stepDuration;
        this.currentStep = (this.currentStep + 1) % 32;
      }
    }, 25);

    return capturedStream;
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      // Smooth quick ramp for live preview toggle
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.34, this.ctx.currentTime, 0.03);
    }
  }

  stop() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.streamDest = null;
  }

  private scheduleStep(step: number, time: number, stepDur: number) {
    if (!this.ctx || !this.masterGain) return;

    // Four-on-the-floor / syncopated electronic pop kick (Spotify Wrapped energy)
    if (step % 4 === 0 || step === 14 || step === 30) {
      this.playKick(time);
    }

    // Crisp offbeat hi-hat
    if (step % 2 === 1) {
      this.playHat(time, step % 4 === 3 ? 0.14 : 0.07);
    }

    // Snare/clap on beats 2 & 4
    if (step % 8 === 4) {
      this.playClap(time);
    }

    // Warm upbeat synth chord stabs (D minor 9 -> Bb maj7 -> G minor 7 -> A minor 7)
    const chords: Record<number, number[]> = {
      0: [293.66, 349.23, 440.0, 523.25], // Dm7
      8: [233.08, 293.66, 349.23, 440.0], // BbMaj7
      16: [196.0, 233.08, 293.66, 349.23], // Gm7
      24: [220.0, 261.63, 329.63, 392.0], // Am7
    };

    if (chords[step]) {
      this.playChord(chords[step], time, stepDur * 6.5);
    }

    // Melodic bouncy bassline
    const bassNotes: Record<number, number> = {
      0: 73.42,
      6: 73.42,
      8: 58.27,
      14: 65.41,
      16: 98.0,
      22: 87.31,
      24: 110.0,
      28: 82.41,
    };
    if (bassNotes[step]) {
      this.playBass(bassNotes[step], time, stepDur * 2.2);
    }
  }

  private playKick(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(0.85, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.17);
  }

  private playHat(time: number, vol: number) {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.045);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  private playClap(time: number) {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.11);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  private playChord(freqs: number[], time: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + duration);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.001, time);
    chordGain.gain.linearRampToValueAtTime(0.11, time + 0.03);
    chordGain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    filter.connect(chordGain);
    chordGain.connect(this.masterGain);

    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }

  private playBass(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, time);

    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }
}
