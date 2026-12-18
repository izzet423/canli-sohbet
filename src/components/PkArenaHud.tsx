import React from 'react';
import { Flame, X, Zap } from 'lucide-react';

export interface PkComboBannerState {
  id: string;
  count: number;
  side: 'red' | 'blue';
  senderName: string;
  emoji: string;
}

interface PkArenaHudProps {
  leftName: string;
  rightName: string;
  leftScore: number;
  rightScore: number;
  remainingSec: number;
  comboBanner: PkComboBannerState | null;
  onEndPk?: () => void;
  canEndPk?: boolean;
}

export const PkArenaHud: React.FC<PkArenaHudProps> = ({
  leftName,
  rightName,
  leftScore,
  rightScore,
  remainingSec,
  comboBanner,
  onEndPk,
  canEndPk,
}) => {
  const total = leftScore + rightScore;
  const redPct =
    total === 0
      ? 50
      : Math.min(88, Math.max(12, Math.round((leftScore / total) * 100)));

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');
  const isUrgent = remainingSec > 0 && remainingSec <= 15;

  return (
    <div className="relative rounded-2xl border border-white/20 bg-black/60 backdrop-blur-2xl p-3 space-y-2 shadow-[0_12px_36px_rgba(0,0,0,0.6)] overflow-visible">
      {/* Floating 🔥 COMBO x2, x3... Effect */}
      {comboBanner && (
        <div
          key={comboBanner.id}
          className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 z-30 animate-pk-combo-pop"
        >
          <div
            className={`px-4 py-1.5 rounded-full border-2 font-display text-xs sm:text-sm font-black tracking-wide text-white shadow-[0_0_26px_rgba(251,146,60,0.9)] flex items-center gap-1.5 whitespace-nowrap ${
              comboBanner.side === 'red'
                ? 'bg-gradient-to-r from-rose-600 via-orange-500 to-amber-400 border-amber-200'
                : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 border-cyan-200'
            }`}
          >
            <span>🔥 COMBO x{comboBanner.count}</span>
            <span>{comboBanner.emoji}</span>
          </div>
        </div>
      )}

      {/* Teams, Scores, Center Electric PK Emblem & Fiery Timer */}
      <div className="flex items-center justify-between gap-2">
        {/* Left Team (Sol Komanda) */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-rose-500 to-pink-400 shadow-[0_0_12px_rgba(244,63,94,0.95)] shrink-0" />
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-rose-300/90 truncate flex items-center gap-1">
              {leftScore > rightScore && <span>👑</span>}
              <span className="truncate">Sol Komanda · {leftName}</span>
            </p>
            <p className="font-mono-num text-sm sm:text-base font-black text-rose-400 leading-tight">
              {leftScore} sikkə
            </p>
          </div>
        </div>

        {/* Center Electric Neon PK Emblem + Fiery Timer */}
        <div className="flex flex-col items-center shrink-0">
          <div className="pk-emblem-badge px-2.5 py-0.5 rounded-full flex items-center gap-0.5 animate-pk-lightning">
            <Zap className="w-3 h-3 text-white" />
            <span className="font-display text-sm sm:text-base font-black italic tracking-wide text-white drop-shadow">
              PK
            </span>
            <Zap className="w-3 h-3 text-white" />
          </div>
          <span
            className={`mt-0.5 px-2.5 py-0.5 rounded-full border text-[11px] font-mono-num font-black inline-flex items-center gap-1 transition-colors ${
              isUrgent
                ? 'bg-rose-600 border-rose-200 text-white animate-pk-urgent-pulse'
                : 'bg-gradient-to-r from-amber-500/30 via-orange-500/25 to-rose-500/30 border-amber-300/65 text-amber-200 shadow-[0_0_14px_rgba(251,146,60,0.45)]'
            }`}
          >
            <Flame className="w-3 h-3" />
            <span>
              {mins}:{secs}
            </span>
          </span>
          {canEndPk && onEndPk && (
            <button
              type="button"
              onClick={onEndPk}
              title="PK Yarışını dərhal bitir və qalibi elan et"
              className="mt-1 px-2.5 py-0.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold border border-rose-300/70 shadow-[0_0_12px_rgba(244,63,94,0.6)] inline-flex items-center gap-1 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <X className="w-3 h-3" />
              <span>PK-nı Bitir</span>
            </button>
          )}
        </div>

        {/* Right Team (Sağ Komanda) */}
        <div className="flex-1 min-w-0 flex items-center justify-end gap-2 text-right">
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-cyan-300/90 truncate flex items-center justify-end gap-1">
              <span className="truncate">{rightName} · Sağ Komanda</span>
              {rightScore > leftScore && <span>👑</span>}
            </p>
            <p className="font-mono-num text-sm sm:text-base font-black text-cyan-300 leading-tight">
              {rightScore} sikkə
            </p>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-sky-500 to-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.95)] shrink-0" />
        </div>
      </div>

      {/* Glowing Red-Pink vs Sky-Cyan Energy Progress Bar */}
      <div className="relative h-4 w-full rounded-full overflow-hidden bg-gradient-to-r from-sky-500 via-cyan-400 to-blue-600 border border-white/25 shadow-inner flex">
        <div
          style={{ width: `${redPct}%` }}
          className="relative h-full bg-gradient-to-r from-rose-600 via-pink-500 to-rose-400 transition-all duration-500 shadow-[0_0_18px_rgba(244,63,94,0.85)] overflow-hidden"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-pk-shimmer"
          />
        </div>
        {/* Electric Neon Clash Spark at Divider */}
        <div
          style={{ left: `calc(${redPct}% - 4px)` }}
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-2 bg-white shadow-[0_0_14px_4px_rgba(253,224,71,0.95)] transition-all duration-500 pointer-events-none"
        />
      </div>
    </div>
  );
};
