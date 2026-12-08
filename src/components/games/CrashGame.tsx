import React, { useEffect, useRef, useState } from 'react';
import { Flame, Rocket, ShieldAlert, Trophy } from 'lucide-react';
import { soundFX } from '../../lib/sound';

interface CrashGameProps {
  coins: number;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
}

type CrashPhase = 'READY' | 'FLYING' | 'CASHED' | 'CRASHED';

const BET_OPTIONS = [10, 50, 100, 250] as const;

function generateCrashPoint(): number {
  const r = Math.random();
  if (r < 0.08) return 1.02;
  const raw = 0.96 / (1 - Math.random() * 0.91);
  return Math.max(1.08, Math.min(15.0, Number(raw.toFixed(2))));
}

export const CrashGame: React.FC<CrashGameProps> = ({
  coins,
  onPlaceBet,
  onSettleWin,
}) => {
  const [selectedBet, setSelectedBet] = useState<number>(50);
  const [phase, setPhase] = useState<CrashPhase>('READY');
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [crashTarget, setCrashTarget] = useState<number>(2.0);
  const [cashedMultiplier, setCashedMultiplier] = useState<number | null>(null);
  const [netPayout, setNetPayout] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState(
    'Mərcinizi seçin, raket qalxarkən partlamadan "Nağdlaşdır" düyməsini sıxın!'
  );
  const [history, setHistory] = useState<number[]>([2.45, 1.38, 4.12, 1.85, 6.2]);

  const intervalRef = useRef<number | null>(null);
  const activeBetRef = useRef<number>(50);
  const cashedRef = useRef<boolean>(false);

  const stopLoop = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopLoop();
  }, []);

  const handleLaunch = () => {
    if (phase === 'FLYING') return;
    const betCheck = onPlaceBet(selectedBet, 'Crash Raketi');
    if (!betCheck.ok) {
      soundFX.playError();
      setStatusMessage(betCheck.message || 'Balansınızda kifayət qədər sikkə yoxdur.');
      return;
    }

    stopLoop();
    const target = generateCrashPoint();
    activeBetRef.current = selectedBet;
    cashedRef.current = false;
    setCrashTarget(target);
    setCashedMultiplier(null);
    setNetPayout(0);
    setMultiplier(1.0);
    setPhase('FLYING');
    setStatusMessage('Raket yüksəlir! Vaxtında Nağdlaşdır düyməsinə toxunun.');
    soundFX.playCoin();

    const startTime = Date.now();
    intervalRef.current = window.setInterval(() => {
      const elapsedSec = (Date.now() - startTime) / 1000;
      const nextMult = Number(Math.pow(Math.E, 0.24 * elapsedSec).toFixed(2));

      if (nextMult >= target) {
        stopLoop();
        setMultiplier(target);
        setHistory((prev) => [target, ...prev].slice(0, 8));
        if (!cashedRef.current) {
          setPhase('CRASHED');
          soundFX.playError();
          setStatusMessage(`Raket ${target.toFixed(2)}x nöqtəsində partladı!`);
        }
        return;
      }
      setMultiplier(nextMult);
    }, 50);
  };

  const handleCashOut = () => {
    if (phase !== 'FLYING' || cashedRef.current) return;
    cashedRef.current = true;
    stopLoop();

    const lockedMult = multiplier;
    const grossWin = Math.max(1, Math.round(activeBetRef.current * lockedMult));
    const settled = onSettleWin(grossWin, `Crash (${lockedMult.toFixed(2)}x)`);
    soundFX.playWin();

    setCashedMultiplier(lockedMult);
    setNetPayout(settled.netPayout);
    setPhase('CASHED');
    setHistory((prev) => [lockedMult, ...prev].slice(0, 8));
    setStatusMessage(
      `Möhtəşəm! ${lockedMult.toFixed(2)}x çarpanında +${settled.netPayout} Sikkə nağdlaşdırdınız!`
    );
  };

  const curveProgress = Math.min(1, (multiplier - 1) / 4);
  const rocketX = 24 + curveProgress * 240;
  const rocketY = 148 - Math.pow(curveProgress, 1.35) * 124;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="text-center space-y-1.5">
        <p className="text-xs font-semibold text-rose-400 inline-flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5" />
          <span>Anlıq Çarpan Oyunu · 15x-ə qədər yüksəliş</span>
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Crash Raketi
        </h3>
        <p className="text-xs sm:text-sm text-slate-400">{statusMessage}</p>
      </div>

      {/* Recent Crash History */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {history.map((val, idx) => (
          <span
            key={`${val}-${idx}`}
            className={`px-2.5 py-1 rounded-lg font-mono-num text-xs font-bold border ${
              val >= 2
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                : 'border-rose-400/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {val.toFixed(2)}x
          </span>
        ))}
      </div>

      {/* Live Multiplier Arena */}
      <div className="rounded-3xl border border-purple-400/25 bg-[radial-gradient(circle_at_top_right,rgba(236,72,153,0.18),transparent_55%),linear-gradient(180deg,#1B0E36_0%,#090514_100%)] p-5 sm:p-6 relative overflow-hidden">
        <div className="relative h-52 sm:h-60 w-full rounded-2xl border border-white/10 bg-black/35 overflow-hidden flex items-center justify-center">
          <svg
            viewBox="0 0 300 170"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="crashStroke" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="50%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#FBBF24" />
              </linearGradient>
            </defs>
            <path
              d={`M 20 152 Q ${20 + curveProgress * 120} 150 ${rocketX} ${rocketY}`}
              fill="none"
              stroke={phase === 'CRASHED' ? '#F43F5E' : 'url(#crashStroke)'}
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>

          {/* Rocket Badge */}
          <div
            className="absolute transition-all duration-75 pointer-events-none"
            style={{
              left: `${Math.min(86, Math.max(8, (rocketX / 300) * 100))}%`,
              top: `${Math.min(82, Math.max(12, (rocketY / 170) * 100))}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg ${
                phase === 'CRASHED'
                  ? 'bg-rose-500 text-white'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              {phase === 'CRASHED' ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <Rocket className="w-5 h-5" />
              )}
            </div>
          </div>

          {/* Center Readout */}
          <div className="relative z-10 text-center">
            <p
              className={`font-mono-num text-4xl sm:text-5xl font-black tracking-tight ${
                phase === 'CRASHED'
                  ? 'text-rose-400'
                  : phase === 'CASHED'
                    ? 'text-emerald-400'
                    : 'text-white'
              }`}
            >
              {multiplier.toFixed(2)}x
            </p>
            <p className="text-xs font-semibold mt-1 text-slate-300">
              {phase === 'FLYING'
                ? `Cari Qazanc: ${Math.round(activeBetRef.current * multiplier)} Sikkə`
                : phase === 'CASHED'
                  ? `Nağdlaşdırıldı: +${netPayout} Sikkə`
                  : phase === 'CRASHED'
                    ? `Partladı (${crashTarget.toFixed(2)}x)`
                    : 'Uçuşa Hazırdır'}
            </p>
          </div>
        </div>

        {/* Bet & Control Row */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-7 grid grid-cols-4 gap-2">
            {BET_OPTIONS.map((bet) => (
              <button
                key={bet}
                type="button"
                disabled={phase === 'FLYING'}
                onClick={() => setSelectedBet(bet)}
                className={`py-3 rounded-xl border text-center transition-colors cursor-pointer min-h-[46px] disabled:opacity-45 ${
                  selectedBet === bet
                    ? 'border-amber-400 bg-amber-400/15 text-amber-300 font-bold'
                    : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                }`}
              >
                <span className="font-mono-num text-xs sm:text-sm">{bet}</span>
              </button>
            ))}
          </div>

          <div className="sm:col-span-5">
            {phase === 'FLYING' ? (
              <button
                type="button"
                onClick={handleCashOut}
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 text-slate-950 font-black text-sm hover:bg-emerald-400 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer min-h-[48px] shadow-[0_0_24px_rgba(16,185,129,0.45)]"
              >
                <Trophy className="w-4 h-4" />
                <span className="font-mono-num">
                  Nağdlaşdır ({Math.round(activeBetRef.current * multiplier)})
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLaunch}
                disabled={coins < selectedBet}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold text-sm hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
              >
                <Rocket className="w-4 h-4" />
                <span>Başlat ({selectedBet} Sikkə)</span>
              </button>
            )}
          </div>
        </div>

        {cashedMultiplier && phase === 'CASHED' && (
          <div className="mt-4 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between">
            <span>Qalibiyyət Çarpanı: {cashedMultiplier.toFixed(2)}x</span>
            <span className="font-mono-num font-bold text-emerald-300">
              +{netPayout} Sikkə
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
