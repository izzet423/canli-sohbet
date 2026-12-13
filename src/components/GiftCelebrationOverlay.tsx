import React, { useEffect, useRef } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import type { GiftCategory, GiftCelebrationEvent } from '../types/pultok';

interface GiftCelebrationOverlayProps {
  event: GiftCelebrationEvent | null;
  soundEnabled: boolean;
  onComplete: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  rotationSpeed: number;
  shape: 'confetti' | 'spark' | 'heart' | 'coin';
}

interface CanvasRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

const CATEGORY_PALETTES: Record<
  GiftCategory,
  {
    colors: string[];
    ringColor: string;
    glowClass: string;
    borderClass: string;
    accentTextClass: string;
  }
> = {
  daily: {
    colors: ['#FBBF24', '#FB7185', '#FDE68A', '#F8FAFC', '#38BDF8'],
    ringColor: 'rgba(251, 191, 36, 0.75)',
    glowClass: 'bg-amber-400/25',
    borderClass: 'border-amber-400/50 shadow-[0_0_45px_rgba(251,191,36,0.35)]',
    accentTextClass: 'text-amber-300',
  },
  luxury: {
    colors: ['#38BDF8', '#FB923C', '#FACC15', '#F43F5E', '#E0F2FE'],
    ringColor: 'rgba(56, 189, 248, 0.8)',
    glowClass: 'bg-sky-400/30',
    borderClass: 'border-sky-400/55 shadow-[0_0_55px_rgba(56,189,248,0.42)]',
    accentTextClass: 'text-sky-300',
  },
  legendary: {
    colors: ['#FDE047', '#F59E0B', '#F43F5E', '#A855F7', '#38BDF8', '#FFFFFF'],
    ringColor: 'rgba(250, 204, 21, 0.92)',
    glowClass: 'bg-amber-400/35',
    borderClass: 'border-amber-300/75 shadow-[0_0_75px_rgba(245,158,11,0.55)]',
    accentTextClass: 'text-amber-200',
  },
};

export const GiftCelebrationOverlay: React.FC<GiftCelebrationOverlayProps> = ({
  event,
  soundEnabled,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!event) return;
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animationFrameId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = CATEGORY_PALETTES[event.gift.category];
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2 - 24;

    const particles: Particle[] = [];
    const rings: CanvasRing[] = [];

    const spawnBurst = (cx: number, cy: number, count: number, speedScale = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = (3.5 + Math.random() * 11.5) * speedScale;
        const shape: Particle['shape'] =
          i % 5 === 0 ? 'heart' : i % 3 === 0 ? 'spark' : 'confetti';
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.4,
          size:
            shape === 'heart'
              ? 8 + Math.random() * 5
              : shape === 'spark'
              ? 3 + Math.random() * 4
              : 6 + Math.random() * 6,
          color:
            shape === 'heart'
              ? i % 2 === 0
                ? '#FB7185'
                : '#F43F5E'
              : palette.colors[Math.floor(Math.random() * palette.colors.length)],
          alpha: 1,
          decay: 0.0062 + Math.random() * 0.005,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.2,
          shape,
        });
      }
    };

    const spawnCoinAndHeartShower = (coinCount: number, heartCount: number) => {
      for (let i = 0; i < coinCount; i++) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: -20 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 3.4 + Math.random() * 4.2,
          size: 8 + Math.random() * 5,
          color: i % 2 === 0 ? '#FBBF24' : '#FDE047',
          alpha: 1,
          decay: 0.0042 + Math.random() * 0.003,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.24,
          shape: 'coin',
        });
      }
      for (let i = 0; i < heartCount; i++) {
        particles.push({
          x: window.innerWidth * (0.12 + Math.random() * 0.76),
          y: window.innerHeight + 10 + Math.random() * 80,
          vx: (Math.random() - 0.5) * 2.6,
          vy: -(4.2 + Math.random() * 4.5),
          size: 9 + Math.random() * 6,
          color: i % 3 === 0 ? '#FBBF24' : '#FB7185',
          alpha: 0.96,
          decay: 0.0048 + Math.random() * 0.0035,
          rotation: (Math.random() - 0.5) * 0.4,
          rotationSpeed: (Math.random() - 0.5) * 0.06,
          shape: 'heart',
        });
      }
    };

    const spawnRing = (maxRadius: number, lineWidth: number) => {
      rings.push({
        radius: 18,
        maxRadius,
        alpha: 0.95,
        color: palette.ringColor,
        lineWidth,
      });
    };

    // Initial shockwave, fireworks, flying hearts & gold coin rain
    const initialCount =
      event.gift.category === 'legendary' ? 140 : event.gift.category === 'luxury' ? 95 : 65;
    spawnBurst(centerX, centerY, initialCount, event.gift.category === 'legendary' ? 1.25 : 1);
    spawnCoinAndHeartShower(
      event.gift.category === 'legendary' ? 56 : 34,
      event.gift.category === 'legendary' ? 32 : 20
    );
    spawnRing(Math.max(window.innerWidth, window.innerHeight) * 0.45, 5);

    // Secondary firework waves for Luxury & Legendary
    let secondWaveTimer: number | null = null;
    let thirdWaveTimer: number | null = null;
    if (event.gift.category !== 'daily') {
      secondWaveTimer = window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.28, window.innerHeight * 0.36, 48, 0.95);
        spawnBurst(window.innerWidth * 0.72, window.innerHeight * 0.36, 48, 0.95);
        spawnCoinAndHeartShower(24, 14);
        spawnRing(Math.max(window.innerWidth, window.innerHeight) * 0.52, 4);
      }, 650);
    }

    if (event.gift.category === 'legendary') {
      thirdWaveTimer = window.setTimeout(() => {
        spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.38, 85, 1.15);
        spawnCoinAndHeartShower(32, 18);
        spawnRing(Math.max(window.innerWidth, window.innerHeight) * 0.65, 6);
      }, 1400);
    }

    const drawHeart = (size: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      const s = size * 0.55;
      ctx.moveTo(0, s * 0.65);
      ctx.bezierCurveTo(s * 1.4, -s * 0.4, s * 0.9, -s * 1.5, 0, -s * 0.55);
      ctx.bezierCurveTo(-s * 0.9, -s * 1.5, -s * 1.4, -s * 0.4, 0, s * 0.65);
      ctx.fill();
    };

    const drawCoin = (size: number, color: string, spin: number) => {
      const rx = Math.max(2, Math.abs(Math.cos(spin)) * size);
      ctx.fillStyle = color;
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    };

    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.08 + 5;
        ring.alpha *= 0.945;

        if (ring.alpha <= 0.02 || ring.radius >= ring.maxRadius) {
          rings.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(centerX, centerY, ring.radius, 0, Math.PI * 2);
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = ring.alpha;
        ctx.lineWidth = ring.lineWidth;
        ctx.stroke();
        ctx.restore();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.shape === 'coin') {
          p.vy = Math.min(9.5, p.vy + 0.06);
          p.x += p.vx;
          p.y += p.vy;
        } else if (p.shape === 'heart' && p.vy < 0) {
          p.x += p.vx + Math.sin(p.y * 0.04) * 0.5;
          p.y += p.vy;
        } else {
          p.vx *= 0.985;
          p.vy = p.vy * 0.985 + 0.14;
          p.x += p.vx;
          p.y += p.vy;
        }
        p.rotation += p.rotationSpeed;
        p.alpha -= p.decay;

        if (p.alpha <= 0.01) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);

        if (p.shape === 'coin') {
          drawCoin(p.size, p.color, p.rotation);
        } else if (p.shape === 'heart') {
          ctx.rotate(p.rotation * 0.25);
          drawHeart(p.size, p.color);
        } else if (p.shape === 'spark') {
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          const flutter = Math.cos(p.rotation * 2);
          ctx.fillRect(-p.size / 2, (-p.size * 0.45 * flutter) / 2, p.size, p.size * 0.5);
        }
        ctx.restore();
      }

      if (particles.length > 0 || rings.length > 0) {
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    animationFrameId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationFrameId);
      if (secondWaveTimer !== null) window.clearTimeout(secondWaveTimer);
      if (thirdWaveTimer !== null) window.clearTimeout(thirdWaveTimer);
    };
  }, [event]);

  if (!event) return null;

  const palette = CATEGORY_PALETTES[event.gift.category];

  return (
    <div
      key={event.id}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[140] w-screen h-[100dvh] pointer-events-none flex items-center justify-center p-4 animate-gift-lifecycle"
    >
      <div className="absolute inset-0 bg-radial from-black/55 via-black/25 to-transparent" />

      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />

      <div className="relative mx-auto flex flex-col items-center justify-center text-center max-w-xl w-full">
        <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72">
          <div
            className={`absolute -inset-4 rounded-full blur-3xl opacity-95 ${palette.glowClass}`}
          />
          {event.gift.cost >= 1000 && (
            <div
              aria-hidden="true"
              className="absolute -inset-8 rounded-full bg-gradient-to-tr from-amber-400/35 via-purple-500/25 to-yellow-300/35 blur-3xl animate-pulse"
            />
          )}
          {/* 3D Rotating Perspective Orbital Pedestal Ring */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 bottom-5 h-28 rounded-full border-2 border-amber-300/60 shadow-[0_0_40px_rgba(251,191,36,0.55)] animate-gift-3d-ring"
          />
          <div
            aria-hidden="true"
            style={{ animationDirection: 'reverse', animationDuration: '5.5s' }}
            className="absolute inset-x-7 bottom-7 h-24 rounded-full border border-white/45 animate-gift-3d-ring"
          />
          <span
            aria-hidden="true"
            className={`absolute inset-6 rounded-full border-2 ${palette.borderClass} animate-gift-shockwave`}
          />
          <span
            aria-hidden="true"
            style={{ animationDelay: '0.45s' }}
            className={`absolute inset-6 rounded-full border ${palette.borderClass} animate-gift-shockwave`}
          />
          {event.gift.category === 'legendary' && (
            <span
              aria-hidden="true"
              style={{ animationDelay: '0.9s' }}
              className="absolute inset-4 rounded-full border-2 border-rose-400/60 animate-gift-shockwave"
            />
          )}

          <div className="relative z-10 select-none animate-gift-emblem">
            <span
              role="img"
              aria-label={event.gift.name}
              className={`block drop-shadow-[0_14px_42px_rgba(251,191,36,0.92)] ${
                event.gift.cost >= 1000
                  ? 'text-[108px] sm:text-[132px]'
                  : 'text-8xl sm:text-9xl'
              }`}
            >
              {event.gift.emoji}
            </span>
          </div>
        </div>

        <div
          className={`relative z-10 mx-auto pointer-events-auto -mt-3 w-full max-w-lg rounded-3xl border bg-[#090613]/92 backdrop-blur-2xl px-6 py-4 sm:px-8 sm:py-5 animate-gift-banner ${palette.borderClass}`}
        >
          <button
            type="button"
            onClick={onComplete}
            aria-label="Animasiyanı bağla"
            className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-300">
            <span className={palette.accentTextClass}>
              #{event.gift.order} · {event.gift.categoryLabel} Hədiyyə
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold text-amber-400">
              +{event.gift.cost} PulTok Sikkəsi
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-slate-400">
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
            </span>
          </div>

          <p className="font-display text-lg sm:text-2xl font-bold text-white mt-2 leading-snug pr-6 pl-6">
            <span className="text-amber-300">{event.senderName}</span>
            <span className="mx-1.5 text-white/60">→</span>
            <span>{event.creatorName}</span>
          </p>
          <p className="text-xs sm:text-sm font-semibold text-amber-100/90 mt-0.5">
            {event.gift.emoji} {event.gift.name} hədiyyə şousu göndərdi!
          </p>

          {event.isPreview && (
            <p className="text-[11px] text-slate-400 mt-1.5">
              Önizləmə rejimi (Sikkə balansınızdan çıxılmadı)
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
