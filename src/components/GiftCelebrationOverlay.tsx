import React, { useEffect, useRef } from 'react';
import { Crown, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import type { GiftCategory, GiftCelebrationEvent } from '../types/pultok';
import { LuxuryGiftIcon3D } from './LuxuryGiftIcon3D';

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
  shape: 'confetti' | 'spark' | 'heart' | 'coin' | 'flame';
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
    ringColor: 'rgba(251, 191, 36, 0.78)',
    glowClass: 'bg-amber-400/25',
    borderClass: 'border-amber-400/55 shadow-[0_0_45px_rgba(251,191,36,0.38)]',
    accentTextClass: 'text-amber-300',
  },
  luxury: {
    colors: ['#38BDF8', '#FB923C', '#FACC15', '#F43F5E', '#E0F2FE'],
    ringColor: 'rgba(56, 189, 248, 0.85)',
    glowClass: 'bg-sky-400/30',
    borderClass: 'border-amber-300/65 shadow-[0_0_60px_rgba(56,189,248,0.45)]',
    accentTextClass: 'text-sky-300',
  },
  legendary: {
    colors: ['#FDE047', '#F59E0B', '#F43F5E', '#A855F7', '#38BDF8', '#FFFFFF'],
    ringColor: 'rgba(250, 204, 21, 0.94)',
    glowClass: 'bg-amber-400/40',
    borderClass: 'border-amber-300/85 shadow-[0_0_85px_rgba(245,158,11,0.6)]',
    accentTextClass: 'text-amber-200',
  },
};

function isFlyingVehicleGift(giftId: string, emoji: string): boolean {
  const id = (giftId || '').toLowerCase();
  return (
    id.includes('car') ||
    id.includes('rocket') ||
    id.includes('yacht') ||
    emoji === '🏎️' ||
    emoji === '🚀' ||
    emoji === '🛥️'
  );
}

function isSpinningCrownGift(giftId: string, emoji: string): boolean {
  const id = (giftId || '').toLowerCase();
  return id.includes('crown') || emoji === '👑';
}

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
    }, 3500);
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
    const centerY = window.innerHeight / 2;
    const vehicleShow = isFlyingVehicleGift(event.gift.id, event.gift.emoji);
    const crownShow = isSpinningCrownGift(event.gift.id, event.gift.emoji);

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
              ? 3.5 + Math.random() * 4.5
              : 6 + Math.random() * 6,
          color:
            shape === 'heart'
              ? i % 2 === 0
                ? '#FB7185'
                : '#F43F5E'
              : palette.colors[Math.floor(Math.random() * palette.colors.length)],
          alpha: 1,
          decay: 0.0055 + Math.random() * 0.0045,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.2,
          shape,
        });
      }
    };

    const spawnFlameTrail = (cx: number, cy: number, count: number) => {
      const flameColors = ['#FEF08A', '#FBBF24', '#F97316', '#EF4444', '#38BDF8'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: cx - 10 + (Math.random() - 0.5) * 38,
          y: cy + (Math.random() - 0.5) * 28,
          vx: -(4 + Math.random() * 7),
          vy: (Math.random() - 0.35) * 3.5,
          size: 5 + Math.random() * 7,
          color: flameColors[Math.floor(Math.random() * flameColors.length)],
          alpha: 0.96,
          decay: 0.02 + Math.random() * 0.015,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: 0.12,
          shape: 'flame',
        });
      }
    };

    const spawnCoinAndHeartShower = (coinCount: number, heartCount: number) => {
      for (let i = 0; i < coinCount; i++) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: -20 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 3.6 + Math.random() * 4.5,
          size: 8 + Math.random() * 6,
          color: i % 3 === 0 ? '#F59E0B' : i % 2 === 0 ? '#FBBF24' : '#FEF08A',
          alpha: 1,
          decay: 0.0038 + Math.random() * 0.0028,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.26,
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
          decay: 0.0046 + Math.random() * 0.0035,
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

    const initialCount =
      event.gift.category === 'legendary' || crownShow || vehicleShow
        ? 150
        : event.gift.category === 'luxury'
        ? 100
        : 70;
    spawnBurst(centerX, centerY, initialCount, event.gift.category === 'legendary' ? 1.25 : 1);
    spawnCoinAndHeartShower(
      crownShow ? 95 : event.gift.category === 'legendary' ? 60 : 34,
      crownShow ? 22 : event.gift.category === 'legendary' ? 32 : 20
    );
    spawnRing(Math.max(window.innerWidth, window.innerHeight) * 0.46, 5);

    const timers: number[] = [];
    if (vehicleShow) {
      for (let step = 0; step < 18; step++) {
        const t = window.setTimeout(() => {
          const progress = step / 18;
          const vx = window.innerWidth * (0.12 + progress * 0.76);
          const vy = window.innerHeight * (0.64 - progress * 0.28);
          spawnFlameTrail(vx, vy, 12);
        }, step * 165);
        timers.push(t);
      }
    }

    if (event.gift.category !== 'daily' || crownShow || vehicleShow) {
      timers.push(
        window.setTimeout(() => {
          spawnBurst(window.innerWidth * 0.28, window.innerHeight * 0.36, 48, 0.95);
          spawnBurst(window.innerWidth * 0.72, window.innerHeight * 0.36, 48, 0.95);
          spawnCoinAndHeartShower(crownShow ? 65 : 28, 14);
          spawnRing(Math.max(window.innerWidth, window.innerHeight) * 0.52, 4);
        }, 700)
      );
    }

    if (event.gift.category === 'legendary' || crownShow) {
      timers.push(
        window.setTimeout(() => {
          spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, 85, 1.15);
          spawnCoinAndHeartShower(crownShow ? 75 : 36, 18);
          spawnRing(Math.max(window.innerWidth, window.innerHeight) * 0.65, 6);
        }, 1550)
      );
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
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 1.5;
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
        } else if (p.shape === 'flame') {
          p.x += p.vx;
          p.y += p.vy;
          p.size *= 0.97;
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
        } else if (p.shape === 'flame') {
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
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
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [event]);

  if (!event) return null;

  const palette = CATEGORY_PALETTES[event.gift.category];
  const isVehicle = isFlyingVehicleGift(event.gift.id, event.gift.emoji);
  const isCrown = isSpinningCrownGift(event.gift.id, event.gift.emoji);

  return (
    <div
      key={event.id}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[140] w-screen h-[100dvh] pointer-events-none flex flex-col items-center justify-between px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] animate-gift-lifecycle"
    >
      <div className="absolute inset-0 bg-radial from-black/60 via-black/30 to-transparent" />

      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />

      {/* TOP LUXURY GOLDEN VIP BANNER */}
      <div
        className={`relative z-20 pointer-events-auto w-full max-w-lg rounded-2xl border-2 border-amber-300/80 bg-gradient-to-r from-[#2D1405]/95 via-[#1C0F30]/95 to-[#2D1405]/95 backdrop-blur-2xl px-4 py-3 shadow-[0_0_45px_rgba(251,191,36,0.65)] animate-gift-banner`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.75)] shrink-0">
              <Crown className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>Lüks VIP Hədiyyə Şousu</span>
                <span className="font-mono-num text-amber-300">· +{event.gift.cost} Sikkə</span>
              </div>
              <p className="font-display text-sm sm:text-base font-black text-white truncate">
                <span className="text-amber-300">{event.senderName}</span>
                <span className="mx-1.5 text-amber-200">➡️</span>
                <span>{event.creatorName}</span>
                <span className="text-amber-100/90 font-bold"> · {event.gift.name}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white/10 text-slate-300">
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-500" />
              )}
            </span>
            <button
              type="button"
              onClick={onComplete}
              aria-label="Animasiyanı bağla"
              className="p-1.5 rounded-lg text-amber-200/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* CENTER 3.5s 3D SHOW STAGE */}
      <div className="relative z-10 mx-auto flex flex-col items-center justify-center text-center max-w-xl w-full my-auto">
        <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80">
          <div
            className={`absolute -inset-6 rounded-full blur-3xl opacity-95 ${palette.glowClass}`}
          />
          {event.gift.cost >= 1000 && (
            <div
              aria-hidden="true"
              className="absolute -inset-10 rounded-full bg-gradient-to-tr from-amber-400/40 via-purple-500/30 to-cyan-400/35 blur-3xl animate-pulse"
            />
          )}

          {/* 3D Rotating Perspective Orbital Pedestal Ring */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 bottom-4 h-28 rounded-full border-2 border-amber-300/70 shadow-[0_0_45px_rgba(251,191,36,0.65)] animate-gift-3d-ring"
          />
          <div
            aria-hidden="true"
            style={{ animationDirection: 'reverse', animationDuration: '5s' }}
            className="absolute inset-x-7 bottom-6 h-24 rounded-full border border-cyan-300/50 animate-gift-3d-ring"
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

          {/* 3D Metallic/Neon Emblem with Gift-Specific Flight / Crown Spin */}
          <div
            className={`relative z-10 select-none ${
              isVehicle
                ? 'animate-gift-vehicle-fly'
                : isCrown
                ? 'animate-gift-crown-spin'
                : 'animate-gift-emblem'
            }`}
          >
            {isVehicle && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-28 h-12 rounded-full bg-gradient-to-r from-transparent via-orange-500/80 to-amber-300 blur-md"
              />
            )}
            <LuxuryGiftIcon3D
              giftId={event.gift.id}
              emoji={event.gift.emoji}
              size="xl"
            />
          </div>
        </div>
      </div>

      {/* BOTTOM CALLOUT BADGE */}
      <div
        className={`relative z-20 mx-auto w-full max-w-md rounded-2xl border bg-[#090613]/90 backdrop-blur-2xl px-5 py-3 text-center ${palette.borderClass}`}
      >
        <p className="text-xs sm:text-sm font-extrabold text-amber-200">
          {event.gift.name} · #{event.gift.order} {event.gift.categoryLabel} Hədiyyə
        </p>
        {event.isPreview && (
          <p className="text-[11px] text-slate-400 mt-0.5">
            Önizləmə rejimi (Sikkə balansınızdan çıxılmadı)
          </p>
        )}
      </div>
    </div>
  );
};
