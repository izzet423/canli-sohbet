import React, { useEffect, useRef, useState } from 'react';
import { Coins, RotateCw, Sparkles, Trophy } from 'lucide-react';
import { soundFX } from '../../lib/sound';

interface LuckyWheelGameProps {
  coins: number;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
}

interface WheelSegment {
  label: string;
  multiplier: number;
  color: string;
  textColor: string;
  weight: number;
}

const SEGMENTS: WheelSegment[] = [
  { label: '5x VIP', multiplier: 5, color: '#EAB308', textColor: '#0F172A', weight: 4 },
  { label: '0x', multiplier: 0, color: '#1E293B', textColor: '#94A3B8', weight: 22 },
  { label: '1.5x', multiplier: 1.5, color: '#059669', textColor: '#FFFFFF', weight: 18 },
  { label: '0.5x', multiplier: 0.5, color: '#4F46E5', textColor: '#FFFFFF', weight: 16 },
  { label: '3x', multiplier: 3, color: '#D97706', textColor: '#FFFFFF', weight: 7 },
  { label: '0x', multiplier: 0, color: '#334155', textColor: '#94A3B8', weight: 20 },
  { label: '2x', multiplier: 2, color: '#0284C7', textColor: '#FFFFFF', weight: 11 },
  { label: '1.2x', multiplier: 1.2, color: '#9333EA', textColor: '#FFFFFF', weight: 14 },
];

const BET_OPTIONS = [10, 50, 100, 250] as const;

function pickWeightedIndex(): number {
  const total = SEGMENTS.reduce((sum, s) => sum + s.weight, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < SEGMENTS.length; i += 1) {
    roll -= SEGMENTS[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

export const LuckyWheelGame: React.FC<LuckyWheelGameProps> = ({
  coins,
  onPlaceBet,
  onSettleWin,
}) => {
  const [selectedBet, setSelectedBet] = useState<number>(50);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [spinning, setSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<{
    segment: WheelSegment;
    bet: number;
    netPayout: number;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    'Mərc məbləğini seçin və VIP Şans Çarxını fırladın!'
  );
  const [history, setHistory] = useState<WheelSegment[]>([]);

  const spinTimeoutRef = useRef<number | null>(null);
  const tickIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) window.clearTimeout(spinTimeoutRef.current);
      if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    };
  }, []);

  const segAngle = 360 / SEGMENTS.length;
  const conicStops = SEGMENTS.map((seg, i) => {
    const start = i * segAngle;
    const end = (i + 1) * segAngle;
    return `${seg.color} ${start}deg ${end}deg`;
  }).join(', ');

  const handleSpin = () => {
    if (spinning) return;
    const betCheck = onPlaceBet(selectedBet, 'Şans Çarxı');
    if (!betCheck.ok) {
      soundFX.playError();
      setStatusMessage(betCheck.message || 'Balansınızda kifayət qədər sikkə yoxdur.');
      return;
    }

    const targetIdx = pickWeightedIndex();
    const targetSeg = SEGMENTS[targetIdx];

    // Segment center angle is (targetIdx + 0.5) * segAngle clockwise from top.
    // Rotating wheel clockwise by (360 - centerAngle) brings that segment to 12 o'clock pointer.
    const centerAngle = (targetIdx + 0.5) * segAngle;
    const jitter = (Math.random() - 0.5) * (segAngle * 0.55);
    const desiredFinalMod = (360 - centerAngle + jitter + 360) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const deltaMod = (desiredFinalMod - currentMod + 360) % 360;
    const nextRotation = rotationDeg + 360 * 6 + deltaMod;

    setSpinning(true);
    setLastResult(null);
    setStatusMessage('Çarx fırlanır... Uğurlar!');
    setRotationDeg(nextRotation);
    soundFX.playCoin();

    let ticks = 0;
    if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    tickIntervalRef.current = window.setInterval(() => {
      ticks += 1;
      if (ticks <= 16) soundFX.playTick();
    }, 220);

    if (spinTimeoutRef.current) window.clearTimeout(spinTimeoutRef.current);
    spinTimeoutRef.current = window.setTimeout(() => {
      if (tickIntervalRef.current) {
        window.clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
      setSpinning(false);
      setHistory((prev) => [targetSeg, ...prev].slice(0, 8));

      if (targetSeg.multiplier > 0) {
        const grossWin = Math.max(1, Math.round(selectedBet * targetSeg.multiplier));
        const settled = onSettleWin(grossWin, `Şans Çarxı (${targetSeg.label})`);
        soundFX.playWin();
        setLastResult({
          segment: targetSeg,
          bet: selectedBet,
          netPayout: settled.netPayout,
        });
        setStatusMessage(
          `Təbriklər! ${targetSeg.label} bölməsinə düşdünüz — +${settled.netPayout} Sikkə qazandınız!`
        );
      } else {
        soundFX.playError();
        setLastResult({
          segment: targetSeg,
          bet: selectedBet,
          netPayout: 0,
        });
        setStatusMessage('Bu dəfə 0x düşdü. Yenidən şansınızı sınayın!');
      }
    }, 4100);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-1.5">
        <p className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>VIP Party Casino · 5x-ə qədər ani çarpan</span>
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Şans Çarxı (Lucky Wheel)
        </h3>
        <p className="text-xs sm:text-sm text-slate-400">{statusMessage}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Wheel Stage */}
        <div className="md:col-span-7 flex flex-col items-center justify-center rounded-3xl border border-purple-400/25 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.22),transparent_65%),linear-gradient(180deg,#1B0E36_0%,#0B0617_100%)] p-6 relative overflow-hidden">
          {/* Top Pointer */}
          <div className="relative z-20 -mb-3 flex flex-col items-center">
            <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-amber-400 drop-shadow-[0_4px_10px_rgba(251,191,36,0.65)]" />
          </div>

          <div className="relative w-64 h-64 sm:w-76 sm:h-76 rounded-full p-2.5 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 shadow-[0_0_45px_rgba(251,191,36,0.25)]">
            <div
              className="relative w-full h-full rounded-full overflow-hidden border-4 border-[#120726]"
              style={{
                background: `conic-gradient(${conicStops})`,
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning
                  ? 'transform 4s cubic-bezier(0.12, 0.85, 0.18, 1)'
                  : 'none',
              }}
            >
              {SEGMENTS.map((seg, i) => {
                const angle = (i + 0.5) * segAngle;
                return (
                  <div
                    key={`${seg.label}-${i}`}
                    className="absolute inset-0 flex justify-center pt-4 pointer-events-none"
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <span
                      className="font-mono-num text-xs sm:text-sm font-black tracking-tight"
                      style={{ color: seg.textColor }}
                    >
                      {seg.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Center Hub */}
            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || coins < selectedBet}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-b from-[#1E103C] to-[#0E071D] border-4 border-amber-400 shadow-xl flex flex-col items-center justify-center text-amber-300 hover:scale-105 active:scale-95 disabled:opacity-60 transition-transform cursor-pointer z-20"
            >
              <RotateCw className={`w-5 h-5 ${spinning ? 'animate-spin' : ''}`} />
              <span className="font-mono-num text-[10px] font-bold mt-0.5">
                {spinning ? '...' : 'FIRLAT'}
              </span>
            </button>
          </div>

          {history.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
              {history.map((h, i) => (
                <span
                  key={`${h.label}-${i}`}
                  className="px-2 py-0.5 rounded-md font-mono-num text-[11px] font-bold border border-white/15"
                  style={{ backgroundColor: h.color, color: h.textColor }}
                >
                  {h.label}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Bet & Payout Panel */}
        <div className="md:col-span-5 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Mərc Məbləği</span>
              <span className="font-mono-num text-amber-400 font-bold">
                Balans: {coins} Sikkə
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {BET_OPTIONS.map((bet) => (
                <button
                  key={bet}
                  type="button"
                  disabled={spinning}
                  onClick={() => setSelectedBet(bet)}
                  className={`py-3 px-3 rounded-xl border text-center transition-colors cursor-pointer min-h-[44px] disabled:opacity-50 ${
                    selectedBet === bet
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300 font-bold'
                      : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span className="font-mono-num text-sm">{bet} Sikkə</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || coins < selectedBet}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold text-sm hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              <span>
                {spinning ? 'Çarx Fırlanır...' : `Fırlat (${selectedBet} Sikkə)`}
              </span>
            </button>
          </div>

          {lastResult && (
            <div
              className={`rounded-2xl border p-4 flex items-center gap-3 ${
                lastResult.netPayout > 0
                  ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-black/30 flex items-center justify-center shrink-0">
                {lastResult.netPayout > 0 ? (
                  <Trophy className="w-5 h-5 text-amber-400" />
                ) : (
                  <Coins className="w-5 h-5 text-rose-300" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {lastResult.netPayout > 0
                    ? `+${lastResult.netPayout} Sikkə Qazandınız!`
                    : 'Uduş olmadı (0x)'}
                </p>
                <p className="text-xs opacity-80 font-mono-num">
                  Bölmə: {lastResult.segment.label} · Mərc: {lastResult.bet} Sikkə
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
