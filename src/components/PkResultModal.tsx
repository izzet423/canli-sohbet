import React from 'react';
import { Trophy } from 'lucide-react';

export interface PkResultBannerState {
  winnerName: string;
  winnerSide: 'red' | 'blue' | 'draw';
  leftName: string;
  rightName: string;
  leftAvatar: string;
  rightAvatar: string;
  leftScore: number;
  rightScore: number;
}

interface PkResultModalProps {
  result: PkResultBannerState | null;
  onClose: () => void;
}

export const PkResultModal: React.FC<PkResultModalProps> = ({
  result,
  onClose,
}) => {
  if (!result) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[135] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-md w-full rounded-3xl border border-amber-400/55 bg-[#0D071A]/95 p-5 shadow-[0_0_60px_rgba(251,191,36,0.38)] space-y-3"
      >
        <div className="grid grid-cols-2 gap-3">
          {/* Left Side (Sol Komanda) */}
          <div
            className={`rounded-2xl border p-4 text-center space-y-2 transition-all ${
              result.winnerSide === 'red'
                ? 'border-amber-300 bg-gradient-to-b from-amber-400/30 via-rose-500/20 to-black/40 shadow-[0_0_36px_rgba(251,191,36,0.5)]'
                : result.winnerSide === 'blue'
                ? 'border-white/10 bg-white/5 opacity-75'
                : 'border-amber-300/40 bg-white/10'
            }`}
          >
            {result.winnerSide === 'red' ? (
              <div className="inline-flex flex-col items-center animate-pk-victory-crown">
                <span className="text-3xl">👑</span>
                <span className="mt-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 text-[10px] font-black tracking-wide whitespace-nowrap">
                  👑 QALİB (VICTORY)
                </span>
              </div>
            ) : result.winnerSide === 'blue' ? (
              <div className="inline-flex flex-col items-center">
                <span className="text-3xl">💔</span>
                <span className="mt-1 px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-500/45 text-rose-300 text-[10px] font-black whitespace-nowrap">
                  💔 MƏĞLUB
                </span>
              </div>
            ) : (
              <div className="inline-flex flex-col items-center">
                <Trophy className="w-7 h-7 text-amber-300" />
                <span className="mt-1 text-[10px] font-black text-amber-200">
                  BƏRABƏRLİK
                </span>
              </div>
            )}

            <div className="mx-auto w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-rose-500 to-amber-300">
              {result.leftAvatar ? (
                <img
                  src={result.leftAvatar}
                  alt={result.leftName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover border-2 border-[#0D071A]"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-rose-900/60 border-2 border-[#0D071A] flex items-center justify-center font-bold text-white">
                  {result.leftName.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>

            <p className="text-xs font-bold text-white truncate">
              {result.leftName}
            </p>
            <p className="font-mono-num text-lg font-black text-rose-300">
              {result.leftScore}
            </p>
          </div>

          {/* Right Side (Sağ Komanda) */}
          <div
            className={`rounded-2xl border p-4 text-center space-y-2 transition-all ${
              result.winnerSide === 'blue'
                ? 'border-amber-300 bg-gradient-to-b from-amber-400/30 via-cyan-500/20 to-black/40 shadow-[0_0_36px_rgba(251,191,36,0.5)]'
                : result.winnerSide === 'red'
                ? 'border-white/10 bg-white/5 opacity-75'
                : 'border-amber-300/40 bg-white/10'
            }`}
          >
            {result.winnerSide === 'blue' ? (
              <div className="inline-flex flex-col items-center animate-pk-victory-crown">
                <span className="text-3xl">👑</span>
                <span className="mt-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 text-[10px] font-black tracking-wide whitespace-nowrap">
                  👑 QALİB (VICTORY)
                </span>
              </div>
            ) : result.winnerSide === 'red' ? (
              <div className="inline-flex flex-col items-center">
                <span className="text-3xl">💔</span>
                <span className="mt-1 px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-500/45 text-rose-300 text-[10px] font-black whitespace-nowrap">
                  💔 MƏĞLUB
                </span>
              </div>
            ) : (
              <div className="inline-flex flex-col items-center">
                <Trophy className="w-7 h-7 text-amber-300" />
                <span className="mt-1 text-[10px] font-black text-amber-200">
                  BƏRABƏRLİK
                </span>
              </div>
            )}

            <div className="mx-auto w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-sky-500 to-cyan-300">
              {result.rightAvatar ? (
                <img
                  src={result.rightAvatar}
                  alt={result.rightName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover border-2 border-[#0D071A]"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-sky-900/60 border-2 border-[#0D071A] flex items-center justify-center font-bold text-white">
                  {result.rightName.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>

            <p className="text-xs font-bold text-white truncate">
              {result.rightName}
            </p>
            <p className="font-mono-num text-lg font-black text-cyan-300">
              {result.rightScore}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
