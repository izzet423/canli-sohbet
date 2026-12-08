import React, { useEffect, useRef, useState } from 'react';
import { Crown, Sparkles, Trophy } from 'lucide-react';
import { soundFX } from '../../lib/sound';

interface JackpotGameProps {
  coins: number;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
}

interface SlotSymbol {
  id: string;
  emoji: string;
  label: string;
  tripleMultiplier: number;
  weight: number;
}

const SYMBOLS: SlotSymbol[] = [
  { id: 'crown', emoji: '👑', label: 'Kral Tacı', tripleMultiplier: 10, weight: 8 },
  { id: 'diamond', emoji: '💎', label: 'Almaz', tripleMultiplier: 6, weight: 12 },
  { id: 'car', emoji: '🏎️', label: 'Qızıl Avto', tripleMultiplier: 4, weight: 16 },
  { id: 'seven', emoji: '7️⃣', label: 'Şanslı 7', tripleMultiplier: 3, weight: 22 },
  { id: 'coin', emoji: '🪙', label: 'Sikkə', tripleMultiplier: 2, weight: 30 },
];

const BET_OPTIONS = [10, 50, 100, 250] as const;

function drawWeightedSymbol(): SlotSymbol {
  const total = SYMBOLS.reduce((sum, s) => sum + s.weight, 0);
  let r = Math.random() * total;
  for (const sym of SYMBOLS) {
    r -= sym.weight;
    if (r <= 0) return sym;
  }
  return SYMBOLS[SYMBOLS.length - 1];
}

export const JackpotGame: React.FC<JackpotGameProps> = ({
  coins,
  onPlaceBet,
  onSettleWin,
}) => {
  const [selectedBet, setSelectedBet] = useState<number>(50);
  const [reels, setReels] = useState<[SlotSymbol, SlotSymbol, SlotSymbol]>([
    SYMBOLS[0],
    SYMBOLS[1],
    SYMBOLS[0],
  ]);
  const [spinningReels, setSpinningReels] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [jackpotPool, setJackpotPool] = useState<number>(5420);
  const [lastOutcome, setLastOutcome] = useState<{
    won: boolean;
    netPayout: number;
    comboLabel: string;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    '3 eyni simvolla Jackpotu qazanın — Kral Tacı 10x ödəyir!'
  );

  const timersRef = useRef<number[]>([]);
  const rollIntervalRef = useRef<number | null>(null);

  const clearAllTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (rollIntervalRef.current) {
      window.clearInterval(rollIntervalRef.current);
      rollIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const isSpinning = spinningReels[0] || spinningReels[1] || spinningReels[2];

  const handleSpin = () => {
    if (isSpinning) return;
    const betCheck = onPlaceBet(selectedBet, 'VIP Jackpot Slot');
    if (!betCheck.ok) {
      soundFX.playError();
      setStatusMessage(betCheck.message || 'Balansınızda kifayət qədər sikkə yoxdur.');
      return;
    }

    clearAllTimers();
    setLastOutcome(null);
    setJackpotPool((prev) => prev + Math.max(5, Math.round(selectedBet * 0.25)));
    setSpinningReels([true, true, true]);
    setStatusMessage('Barabanlar fırlanır... Jackpot gözlənilir!');
    soundFX.playCoin();

    const finalReels: [SlotSymbol, SlotSymbol, SlotSymbol] = [
      drawWeightedSymbol(),
      drawWeightedSymbol(),
      drawWeightedSymbol(),
    ];

    rollIntervalRef.current = window.setInterval(() => {
      setReels((prev) => [
        drawWeightedSymbol(),
        drawWeightedSymbol(),
        prev[2],
      ]);
    }, 90);

    const t1 = window.setTimeout(() => {
      setSpinningReels((prev) => [false, prev[1], prev[2]]);
      setReels((prev) => [finalReels[0], prev[1], prev[2]]);
      soundFX.playTick();
    }, 700);

    const t2 = window.setTimeout(() => {
      setSpinningReels((prev) => [false, false, prev[2]]);
      setReels((prev) => [finalReels[0], finalReels[1], prev[2]]);
      soundFX.playTick();
    }, 1250);

    const t3 = window.setTimeout(() => {
      if (rollIntervalRef.current) {
        window.clearInterval(rollIntervalRef.current);
        rollIntervalRef.current = null;
      }
      setSpinningReels([false, false, false]);
      setReels(finalReels);

      const [r1, r2, r3] = finalReels;
      let mult = 0;
      let comboLabel = 'Uyğunluq yoxdur';

      if (r1.id === r2.id && r2.id === r3.id) {
        mult = r1.tripleMultiplier;
        comboLabel = `3× ${r1.label} (${mult}x)`;
      } else {
        const counts = new Map<string, number>();
        for (const r of finalReels) counts.set(r.id, (counts.get(r.id) || 0) + 1);
        if ((counts.get('crown') || 0) === 2) {
          mult = 1.6;
          comboLabel = '2× Kral Tacı (1.6x)';
        } else if ((counts.get('diamond') || 0) === 2) {
          mult = 1.4;
          comboLabel = '2× Almaz (1.4x)';
        } else if ((counts.get('seven') || 0) === 2) {
          mult = 1.25;
          comboLabel = '2× Şanslı 7 (1.25x)';
        }
      }

      if (mult > 0) {
        const grossWin = Math.max(1, Math.round(selectedBet * mult));
        const settled = onSettleWin(grossWin, `VIP Jackpot (${comboLabel})`);
        soundFX.playWin();
        setLastOutcome({ won: true, netPayout: settled.netPayout, comboLabel });
        setStatusMessage(`Jackpot Qələbəsi! ${comboLabel} — +${settled.netPayout} Sikkə qazandınız!`);
      } else {
        soundFX.playError();
        setLastOutcome({ won: false, netPayout: 0, comboLabel });
        setStatusMessage('Bu fırlanışda kombinasiya düşmədi. Yenidən cəhd edin!');
      }
    }, 1850);

    timersRef.current = [t1, t2, t3];
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="text-center space-y-1.5">
        <p className="text-xs font-semibold text-amber-400 inline-flex items-center gap-1.5">
          <Crown className="w-3.5 h-3.5" />
          <span>VIP Party Slot · 10x-a qədər Jackpot çarpanı</span>
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
          VIP Jackpot
        </h3>
        <p className="text-xs sm:text-sm text-slate-400">{statusMessage}</p>
      </div>

      {/* Jackpot Pot Display */}
      <div className="rounded-3xl border border-amber-400/35 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.2),transparent_60%),linear-gradient(180deg,#1F0E3D_0%,#0B0617_100%)] p-5 sm:p-7 space-y-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-black/40 px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span className="text-xs sm:text-sm font-semibold text-amber-200">
              Canlı Jackpot Fondu
            </span>
          </div>
          <span className="font-mono-num text-xl sm:text-2xl font-black text-amber-300">
            🪙 {jackpotPool.toLocaleString('az-AZ')}
          </span>
        </div>

        {/* 3 Slot Reels */}
        <div className="grid grid-cols-3 gap-3 sm:gap-5 max-w-md mx-auto">
          {reels.map((sym, idx) => {
            const spinning = spinningReels[idx];
            return (
              <div
                key={`reel-${idx}`}
                className={`h-28 sm:h-36 rounded-2xl border-2 flex flex-col items-center justify-center bg-gradient-to-b from-[#160A2D] to-[#080411] shadow-inner transition-all ${
                  spinning
                    ? 'border-purple-400/70 animate-pulse'
                    : lastOutcome?.won
                      ? 'border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.35)]'
                      : 'border-white/15'
                }`}
              >
                <span className={`text-4xl sm:text-5xl select-none ${spinning ? 'blur-[1px]' : ''}`}>
                  {sym.emoji}
                </span>
                <span className="text-[10px] sm:text-xs font-semibold text-purple-200/80 mt-2">
                  {spinning ? '...' : sym.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Payout Multipliers Legend */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono-num">
          {SYMBOLS.map((s) => (
            <span
              key={s.id}
              className="px-2.5 py-1 rounded-lg border border-white/10 bg-black/30 text-slate-200"
            >
              {s.emoji}×3 = <strong className="text-amber-300">{s.tripleMultiplier}x</strong>
            </span>
          ))}
        </div>

        {/* Bet Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-7 grid grid-cols-4 gap-2">
            {BET_OPTIONS.map((bet) => (
              <button
                key={bet}
                type="button"
                disabled={isSpinning}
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
            <button
              type="button"
              onClick={handleSpin}
              disabled={isSpinning || coins < selectedBet}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-sm hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 cursor-pointer min-h-[48px]"
            >
              <Crown className="w-4 h-4" />
              <span>{isSpinning ? 'Fırlanır...' : `Çevir (${selectedBet} Sikkə)`}</span>
            </button>
          </div>
        </div>

        {lastOutcome && (
          <div
            className={`rounded-xl border px-4 py-3 flex items-center justify-between text-xs sm:text-sm ${
              lastOutcome.won
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 bg-black/30 text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-2 font-semibold">
              {lastOutcome.won && <Trophy className="w-4 h-4 text-amber-400" />}
              <span>{lastOutcome.comboLabel}</span>
            </span>
            <span className="font-mono-num font-bold text-amber-300">
              {lastOutcome.won ? `+${lastOutcome.netPayout} Sikkə` : '0 Sikkə'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
