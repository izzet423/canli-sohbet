import type { GiftCategory } from '../types/pultok';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

function createMasterBus(ctx: AudioContext, gainValue = 0.85): GainNode {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, ctx.currentTime);
  compressor.knee.setValueAtTime(18, ctx.currentTime);
  compressor.ratio.setValueAtTime(6, ctx.currentTime);
  compressor.attack.setValueAtTime(0.005, ctx.currentTime);
  compressor.release.setValueAtTime(0.2, ctx.currentTime);

  const master = ctx.createGain();
  master.gain.setValueAtTime(gainValue, ctx.currentTime);

  master.connect(compressor);
  compressor.connect(ctx.destination);
  return master;
}

function playBellTone(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain = 0.22
): void {
  const oscMain = ctx.createOscillator();
  const oscHarmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  oscMain.type = 'sine';
  oscMain.frequency.setValueAtTime(freq, startTime);

  // Bright metallic bell partial
  oscHarmonic.type = 'triangle';
  oscHarmonic.frequency.setValueAtTime(freq * 2.756, startTime);

  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.25, startTime);
  harmonicGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.45);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscMain.connect(gain);
  oscHarmonic.connect(harmonicGain);
  harmonicGain.connect(gain);
  gain.connect(dest);

  oscMain.start(startTime);
  oscHarmonic.start(startTime);
  oscMain.stop(startTime + duration + 0.05);
  oscHarmonic.stop(startTime + duration + 0.05);
}

function playBrassNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  duration: number,
  peakGain = 0.16,
  brightness = 2800
): void {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, startTime);
  osc2.frequency.setValueAtTime(freq * 1.004, startTime);

  filter.type = 'lowpass';
  filter.Q.setValueAtTime(1.8, startTime);
  filter.frequency.setValueAtTime(420, startTime);
  filter.frequency.exponentialRampToValueAtTime(brightness, startTime + Math.min(0.14, duration * 0.35));
  filter.frequency.exponentialRampToValueAtTime(900, startTime + duration);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.045);
  gain.gain.setValueAtTime(peakGain * 0.85, startTime + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.06);
  osc2.stop(startTime + duration + 0.06);
}

function playRisingFlameWhoosh(
  ctx: AudioContext,
  dest: AudioNode,
  startTime: number,
  duration = 0.72
): void {
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;

  for (let i = 0; i < sampleCount; i++) {
    const white = Math.random() * 2 - 1;
    // Smooth warm pink-ish noise
    lastOut = (lastOut + 0.08 * white) / 1.08;
    data[i] = lastOut * 2.5;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.4, startTime);
  filter.frequency.setValueAtTime(150, startTime);
  filter.frequency.exponentialRampToValueAtTime(2600, startTime + duration * 0.85);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(0.32, startTime + duration * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  noise.start(startTime);
  noise.stop(startTime + duration + 0.05);
}

function playSubBassImpact(ctx: AudioContext, dest: AudioNode, startTime: number): void {
  // Deep cinematic sub drop
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(125, startTime);
  subOsc.frequency.exponentialRampToValueAtTime(34, startTime + 0.55);

  subGain.gain.setValueAtTime(0.0001, startTime);
  subGain.gain.linearRampToValueAtTime(0.55, startTime + 0.015);
  subGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.75);

  subOsc.connect(subGain);
  subGain.connect(dest);
  subOsc.start(startTime);
  subOsc.stop(startTime + 0.8);

  // Punchy low impact transient
  const sampleCount = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.045));
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(360, startTime);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.38, startTime);
  nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

  noise.connect(lowpass);
  lowpass.connect(nGain);
  nGain.connect(dest);
  noise.start(startTime);
  noise.stop(startTime + 0.26);
}

/**
 * Plays synthesized category-specific gift sound via Web Audio API (no external audio files).
 * - daily (1-10): Pleasant chime & golden coin jingle
 * - luxury (11-30): Dynamic rising flame whoosh + luxury fanfare
 * - legendary (31-45): Deep bass impact + imperial fanfare & crystalline sparkle
 */
export function playGiftSound(category: GiftCategory, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.01;
  const master = createMasterBus(ctx, 0.85);

  if (category === 'daily') {
    // 1-10: Xoş zınqırov və qızıl sikkə cingiltisi
    playBellTone(ctx, master, 1318.51, now, 0.48, 0.2); // E6
    playBellTone(ctx, master, 1760.0, now + 0.09, 0.52, 0.22); // A6
    playBellTone(ctx, master, 2093.0, now + 0.18, 0.65, 0.25); // C7
    // Golden coin clink double-ring
    playBellTone(ctx, master, 2637.02, now + 0.29, 0.55, 0.21); // E7
    playBellTone(ctx, master, 3135.96, now + 0.36, 0.7, 0.16); // G7
    return;
  }

  if (category === 'luxury') {
    // 11-30: Dinamik yüksələn alov və lüks fanfar
    playRisingFlameWhoosh(ctx, master, now, 0.7);

    // Rising luxury fanfare motif
    playBrassNote(ctx, master, 392.0, now + 0.22, 0.28, 0.15, 2400); // G4
    playBrassNote(ctx, master, 523.25, now + 0.38, 0.32, 0.17, 2700); // C5
    playBrassNote(ctx, master, 659.25, now + 0.56, 0.36, 0.18, 3000); // E5
    playBrassNote(ctx, master, 783.99, now + 0.76, 0.95, 0.2, 3400); // G5
    playBrassNote(ctx, master, 1046.5, now + 0.78, 1.05, 0.16, 3600); // C6

    // Luxury shimmer tail
    playBellTone(ctx, master, 1567.98, now + 0.82, 0.75, 0.14);
    playBellTone(ctx, master, 2093.0, now + 0.96, 0.95, 0.17);
    return;
  }

  // 31-45: Əfsanəvi — Möhtəşəm bass zərbəsi ilə başlayan kral/imperator fanfarı və parıltı səsi
  playSubBassImpact(ctx, master, now);
  playRisingFlameWhoosh(ctx, master, now + 0.08, 0.65);

  // Imperial fanfare phrase (G4 -> C5 -> G5 -> E5 -> C6 heroic chord)
  playBrassNote(ctx, master, 196.0, now + 0.18, 0.45, 0.15, 1600); // G3 foundation
  playBrassNote(ctx, master, 392.0, now + 0.18, 0.3, 0.16, 2600); // G4
  playBrassNote(ctx, master, 523.25, now + 0.38, 0.32, 0.18, 3000); // C5
  playBrassNote(ctx, master, 659.25, now + 0.58, 0.3, 0.18, 3200); // E5
  playBrassNote(ctx, master, 783.99, now + 0.8, 0.42, 0.2, 3500); // G5

  // Royal triumphant sustained chord at +1.12s
  playBrassNote(ctx, master, 130.81, now + 1.12, 1.45, 0.18, 1200); // C3 deep brass
  playBrassNote(ctx, master, 261.63, now + 1.12, 1.45, 0.16, 2400); // C4
  playBrassNote(ctx, master, 523.25, now + 1.12, 1.45, 0.18, 3400); // C5
  playBrassNote(ctx, master, 659.25, now + 1.14, 1.4, 0.15, 3600); // E5
  playBrassNote(ctx, master, 783.99, now + 1.16, 1.4, 0.16, 3800); // G5
  playBrassNote(ctx, master, 1046.5, now + 1.18, 1.5, 0.18, 4200); // C6

  // Crystalline sparkle cascade
  const sparkleNotes = [1567.98, 2093.0, 2637.02, 3135.96, 3520.0, 4186.01];
  sparkleNotes.forEach((freq, idx) => {
    playBellTone(ctx, master, freq, now + 1.25 + idx * 0.12, 0.9, 0.13);
  });
}

export function playSoundToggleFeedback(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const master = createMasterBus(ctx, 0.5);
  playBellTone(ctx, master, 1760, now, 0.22, 0.18);
  playBellTone(ctx, master, 2349.32, now + 0.07, 0.28, 0.16);
}

export function playVipSeatChime(enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const master = createMasterBus(ctx, 0.55);
  playBellTone(ctx, master, 987.77, now, 0.2, 0.16); // B5
  playBellTone(ctx, master, 1479.98, now + 0.06, 0.34, 0.18); // F#6
}

export function playRoomSoundEffect(
  effect: 'applause' | 'laugh' | 'dj',
  enabled = true
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const master = createMasterBus(ctx, 0.72);

  if (effect === 'applause') {
    for (let i = 0; i < 8; i += 1) {
      const start = now + i * 0.095 + (i % 2) * 0.02;
      const sampleCount = Math.floor(ctx.sampleRate * 0.11);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let s = 0; s < sampleCount; s += 1) {
        data[s] = (Math.random() * 2 - 1) * Math.exp(-s / (ctx.sampleRate * 0.035));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150 + (i % 3) * 380, start);
      filter.Q.setValueAtTime(1.1, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(start);
      src.stop(start + 0.11);
    }
    return;
  }

  if (effect === 'laugh') {
    const bursts = [440, 520, 490, 580, 540, 640];
    bursts.forEach((freq, idx) => {
      const t = now + idx * 0.115;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.24, t + 0.075);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.1);
    });
    return;
  }

  // DJ Airhorn + Sub Bass + Synth Drop
  playSubBassImpact(ctx, master, now);
  playBrassNote(ctx, master, 587.33, now + 0.04, 0.24, 0.2, 3400);
  playBrassNote(ctx, master, 587.33, now + 0.3, 0.45, 0.22, 3800);
  playBellTone(ctx, master, 1174.66, now + 0.32, 0.55, 0.16);
}
