import type { StudioFilterId } from '../types/pultok';

export interface StudioFilterPreset {
  id: StudioFilterId;
  label: string;
  cssFilter: string;
  swatchClass: string;
}

export const STUDIO_FILTERS: StudioFilterPreset[] = [
  {
    id: 'natural',
    label: 'Təbii',
    cssFilter: 'none',
    swatchClass: 'from-slate-600 to-slate-800',
  },
  {
    id: 'bright',
    label: 'Parlaq',
    cssFilter: 'brightness(1.16) contrast(1.08) saturate(1.26)',
    swatchClass: 'from-emerald-400 to-teal-500',
  },
  {
    id: 'cinema',
    label: 'Kino',
    cssFilter: 'contrast(1.18) saturate(0.86) sepia(0.14)',
    swatchClass: 'from-cyan-500 to-slate-800',
  },
  {
    id: 'night',
    label: 'Gecə',
    cssFilter: 'brightness(0.92) contrast(1.18) saturate(1.18) hue-rotate(-14deg)',
    swatchClass: 'from-indigo-600 to-slate-950',
  },
  {
    id: 'retro',
    label: 'Retro',
    cssFilter: 'sepia(0.42) contrast(1.08) brightness(1.04) saturate(1.15)',
    swatchClass: 'from-amber-400 to-rose-500',
  },
];

export const STUDIO_HASHTAGS = [
  '#Oyun',
  '#Musiqi',
  '#Bakı',
  '#Trend',
  '#CanlıYayım',
] as const;

export interface StudioAudioTrack {
  id: string;
  label: string;
  artist: string;
  bpm: number;
  notes: number[];
}

export const STUDIO_AUDIO_TRACKS: StudioAudioTrack[] = [
  {
    id: 'original',
    label: 'Orijinal Səs',
    artist: 'Kamera / Video səsi',
    bpm: 0,
    notes: [],
  },
  {
    id: 'baku_night',
    label: 'Bakı Gecələri',
    artist: 'Lo-Fi Chill Beat',
    bpm: 92,
    notes: [220, 261.63, 329.63, 392],
  },
  {
    id: 'caspian_wave',
    label: 'Xəzər Dalğası',
    artist: 'Deep House',
    bpm: 118,
    notes: [261.63, 311.13, 392, 466.16],
  },
  {
    id: 'trend_trap',
    label: 'Trend Enerji',
    artist: 'Urban Synth',
    bpm: 128,
    notes: [196, 246.94, 293.66, 392],
  },
  {
    id: 'az_rhythm',
    label: 'Şərq Ritmi',
    artist: 'Muğam Groove',
    bpm: 108,
    notes: [246.94, 293.66, 349.23, 440],
  },
];

export const LIVE_STUDIO_CATEGORIES = [
  'Söhbət',
  'Musiqi',
  'Oyun',
  'Yarış',
] as const;

export function getStudioFilterCss(
  filterId?: StudioFilterId,
  lightBoost = false
): string {
  const preset = STUDIO_FILTERS.find((f) => f.id === filterId);
  const base = preset && preset.cssFilter !== 'none' ? preset.cssFilter : '';
  if (!lightBoost) return base || 'none';
  return `${base ? `${base} ` : ''}brightness(1.18) contrast(1.04)`;
}

export function playAudioTrackPreview(trackId: string): () => void {
  const track = STUDIO_AUDIO_TRACKS.find((t) => t.id === trackId);
  if (!track || track.bpm === 0 || track.notes.length === 0) {
    return () => {};
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return () => {};

  let ctx: AudioContext | null = null;
  let timerId: number | null = null;
  let step = 0;

  try {
    ctx = new AudioCtx();
    const intervalMs = Math.max(240, Math.round((60 / track.bpm) * 1000));

    const playBeat = () => {
      if (!ctx || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = step % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(
        track.notes[step % track.notes.length],
        now
      );
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      step += 1;
    };

    playBeat();
    timerId = window.setInterval(playBeat, intervalMs);
  } catch {
    // Ignore Web Audio errors on restricted devices
  }

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
    if (ctx && ctx.state !== 'closed') {
      ctx.close().catch(() => {});
    }
  };
}
