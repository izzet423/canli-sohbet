import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Coins, Pause, Play, RotateCcw, Sparkles, Trophy, Zap } from 'lucide-react';
import { soundFX } from '../../lib/sound';

interface LotoGameProps {
  coins: number;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
}

type LotoCard = (number | null)[][]; // 3 rows x 9 columns

const BET_OPTIONS = [10, 50, 100] as const;

function generateAzerbaijanLotoCard(): LotoCard {
  // 3 rows x 9 cols; each row has exactly 5 numbers; column c holds numbers from its decade
  const colRanges: [number, number][] = [
    [1, 9],
    [10, 19],
    [20, 29],
    [30, 39],
    [40, 49],
    [50, 59],
    [60, 69],
    [70, 79],
    [80, 90],
  ];

  // Build valid 3x9 presence matrix: 5 true per row, at least 1 true per column
  let grid: boolean[][] = [];
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const candidate = Array.from({ length: 3 }, () => Array(9).fill(false));
    for (let r = 0; r < 3; r += 1) {
      const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5).slice(0, 5);
      cols.forEach((c) => {
        candidate[r][c] = true;
      });
    }
    const allColsOccupied = Array.from({ length: 9 }, (_, c) =>
      candidate[0][c] || candidate[1][c] || candidate[2][c]
    ).every(Boolean);
    if (allColsOccupied) {
      grid = candidate;
      break;
    }
  }

  const card: LotoCard = Array.from({ length: 3 }, () => Array(9).fill(null));
  for (let c = 0; c < 9; c += 1) {
    const [min, max] = colRanges[c];
    const pool: number[] = [];
    for (let n = min; n <= max; n += 1) pool.push(n);
    pool.sort(() => Math.random() - 0.5);

    const rowsInCol = [0, 1, 2].filter((r) => grid[r][c]);
    const picked = pool.slice(0, rowsInCol.length).sort((a, b) => a - b);
    rowsInCol.forEach((r, idx) => {
      card[r][c] = picked[idx];
    });
  }
  return card;
}

function getShuffledBag(): number[] {
  const bag = Array.from({ length: 90 }, (_, i) => i + 1);
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function countMatchedRows(card: LotoCard, marked: Set<number>): number {
  let rows = 0;
  for (let r = 0; r < 3; r += 1) {
    const rowNums = card[r].filter((v): v is number => v !== null);
    if (rowNums.length > 0 && rowNums.every((n) => marked.has(n))) {
      rows += 1;
    }
  }
  return rows;
}

export const LotoGame: React.FC<LotoGameProps> = ({
  coins,
  onPlaceBet,
  onSettleWin,
}) => {
  const [selectedBet, setSelectedBet] = useState<number>(10);
  const [phase, setPhase] = useState<'MENU' | 'PLAYING' | 'FINISHED'>('MENU');
  const [playerCard, setPlayerCard] = useState<LotoCard>(() => generateAzerbaijanLotoCard());
  const [botCard, setBotCard] = useState<LotoCard>(() => generateAzerbaijanLotoCard());
  const [bag, setBag] = useState<number[]>([]);
  const [drawnNumbers, setDrawnNumbers] = useState<number[]>([]);
  const [playerMarked, setPlayerMarked] = useState<Set<number>>(new Set());
  const [botMarked, setBotMarked] = useState<Set<number>>(new Set());
  const [autoMark, setAutoMark] = useState(true);
  const [fastMode, setFastMode] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [firstLineWinner, setFirstLineWinner] = useState<'player' | 'bot' | null>(null);
  const [resultInfo, setResultInfo] = useState<{
    won: boolean;
    netPayout: number;
    siteFee: number;
    summary: string;
  } | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const drawnSet = useMemo(() => new Set(drawnNumbers), [drawnNumbers]);
  const latestBall = drawnNumbers.length > 0 ? drawnNumbers[drawnNumbers.length - 1] : null;
  const recentBalls = drawnNumbers.slice(-7).reverse();

  const botMatchCount = botMarked.size;
  const playerMatchCount = playerMarked.size;

  const startLotoMatch = () => {
    const check = onPlaceBet(selectedBet, 'Azərbaycan Lotosu (90-lıq)');
    if (!check.ok) {
      soundFX.playError();
      return;
    }
    soundFX.playTick();
    setPlayerCard(generateAzerbaijanLotoCard());
    setBotCard(generateAzerbaijanLotoCard());
    setBag(getShuffledBag());
    setDrawnNumbers([]);
    setPlayerMarked(new Set());
    setBotMarked(new Set());
    setFirstLineWinner(null);
    setIsPaused(false);
    setResultInfo(null);
    setPhase('PLAYING');
  };

  const evaluateBoardEnd = (nextPlayerMarked: Set<number>, nextBotMarked: Set<number>) => {
    const pRows = countMatchedRows(playerCard, nextPlayerMarked);
    const bRows = countMatchedRows(botCard, nextBotMarked);

    if (!firstLineWinner) {
      if (pRows >= 1 && bRows === 0) {
        setFirstLineWinner('player');
        soundFX.playCoin();
      } else if (bRows >= 1 && pRows === 0) {
        setFirstLineWinner('bot');
      } else if (pRows >= 1 && bRows >= 1) {
        setFirstLineWinner('player');
      }
    }

    const pComplete = nextPlayerMarked.size >= 15;
    const bComplete = nextBotMarked.size >= 15;

    if (pComplete || bComplete) {
      const pot = selectedBet * 2;
      if (pComplete) {
        soundFX.playWin();
        const settled = onSettleWin(pot, 'Azərbaycan Lotosu (Tam Kart)');
        setResultInfo({
          won: true,
          netPayout: settled.netPayout,
          siteFee: settled.siteFee,
          summary: `${drawnNumbers.length + 1} daşda Tam Kart (15/15) bağladınız!`,
        });
      } else {
        soundFX.playError();
        setResultInfo({
          won: false,
          netPayout: 0,
          siteFee: 0,
          summary: `PulTok Bot ${drawnNumbers.length + 1} daşda Tam Kartı (15/15) sizdən əvvəl bağladı.`,
        });
      }
      setPhase('FINISHED');
    }
  };

  const drawNextBall = () => {
    if (phase !== 'PLAYING' || bag.length === 0) return;
    const nextBall = bag[0];
    const restBag = bag.slice(1);
    const nextDrawn = [...drawnNumbers, nextBall];
    setBag(restBag);
    setDrawnNumbers(nextDrawn);
    soundFX.playTick();

    // Update Bot marks automatically
    const nextBotMarked = new Set(botMarked);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        if (botCard[r][c] === nextBall) {
          nextBotMarked.add(nextBall);
        }
      }
    }
    setBotMarked(nextBotMarked);

    // Update Player marks if auto-mark enabled
    let nextPlayerMarked = playerMarked;
    if (autoMark) {
      const hasOnPlayerCard = playerCard.some((row) => row.includes(nextBall));
      if (hasOnPlayerCard) {
        nextPlayerMarked = new Set(playerMarked);
        nextPlayerMarked.add(nextBall);
        setPlayerMarked(nextPlayerMarked);
        soundFX.playCoin();
      }
    }

    evaluateBoardEnd(nextPlayerMarked, nextBotMarked);
  };

  useEffect(() => {
    if (phase !== 'PLAYING' || isPaused || bag.length === 0) return;
    const delay = fastMode ? 950 : 1900;
    timerRef.current = window.setTimeout(() => {
      drawNextBall();
    }, delay);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, isPaused, bag.length, fastMode, autoMark, drawnNumbers.length]);

  const handleTapPlayerNumber = (num: number | null) => {
    if (phase !== 'PLAYING' || num === null) return;
    if (!drawnSet.has(num)) {
      soundFX.playError();
      return;
    }
    if (playerMarked.has(num)) return;
    const next = new Set(playerMarked);
    next.add(num);
    setPlayerMarked(next);
    soundFX.playCoin();
    evaluateBoardEnd(next, botMarked);
  };

  if (phase === 'MENU') {
    return (
      <div className="max-w-2xl mx-auto py-4 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-medium text-amber-400">
            90-lıq Torba · 3×9 Ənənəvi Kart · 10% Sayt Komissiyası
          </p>
          <h3 className="font-display text-2xl font-bold text-white">
            Azərbaycan Lotosu
          </h3>
          <p className="text-sm text-slate-400">
            Torbadan 1-dən 90-a qədər daşlar çıxarılır. 15 ədədli kartını PulTok Botdan əvvəl tam
            bağlayan oyunçu potun 90%-ni qazanır.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">Kart Mərcini Seçin (Balans: {coins} Sikkə)</p>
          <div className="grid grid-cols-3 gap-3">
            {BET_OPTIONS.map((bet) => {
              const pot = bet * 2;
              const payout = pot - Math.max(1, Math.round(pot * 0.1));
              return (
                <button
                  key={bet}
                  type="button"
                  onClick={() => setSelectedBet(bet)}
                  className={`p-3.5 rounded-xl border text-center transition-colors cursor-pointer ${
                    selectedBet === bet
                      ? 'border-amber-400 bg-amber-400/10 text-white'
                      : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <p className="font-mono-num text-base font-bold text-amber-400">{bet} Sikkə</p>
                  <p className="font-mono-num text-[11px] text-slate-400 mt-0.5">
                    Loto: {payout} Sikkə
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={startLotoMatch}
            disabled={coins < selectedBet}
            className="px-8 py-3.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Torbanı Qarışdır və Başla ({selectedBet} Sikkə)</span>
          </button>
          {coins < selectedBet && (
            <p className="text-xs text-rose-400">
              Bu mərc üçün balansınızda kifayət qədər sikkə yoxdur.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-3 font-mono-num">
          <span className="text-amber-400 font-bold">Pot: {selectedBet * 2} Sikkə</span>
          <span className="text-slate-500">·</span>
          <span className="text-emerald-400">Sizin Kart: {playerMatchCount}/15</span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-300">Bot Kartı: {botMatchCount}/15</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoMark((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              autoMark
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-white/10 bg-[#131A2A] text-slate-300'
            }`}
          >
            Avto-İşarə: {autoMark ? 'Açıq' : 'Əl ilə'}
          </button>
          <button
            type="button"
            onClick={() => setFastMode((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors inline-flex items-center gap-1 ${
              fastMode
                ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                : 'border-white/10 bg-[#131A2A] text-slate-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{fastMode ? 'Sürətli' : 'Normal'}</span>
          </button>
          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setIsPaused((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-white/10 bg-[#131A2A] text-xs font-medium text-white hover:border-white/25 cursor-pointer inline-flex items-center gap-1"
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{isPaused ? 'Davam' : 'Fasilə'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Torba Draw Display */}
      <div className="rounded-2xl border border-amber-400/20 bg-[#0B0F19] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex flex-col items-center justify-center shadow-lg border-4 border-amber-200/60 shrink-0">
            <span className="font-mono-num text-2xl font-black leading-none">
              {latestBall ?? '—'}
            </span>
          </div>
          <div>
            <p className="text-xs text-slate-400">
              Torbadan Çıxan Daş ({drawnNumbers.length}/90)
            </p>
            <p className="text-sm font-semibold text-white mt-0.5">
              {latestBall
                ? `Nömrə ${latestBall} çıxdı`
                : 'İlk daş torbadan çıxarılır...'}
            </p>
            {firstLineWinner && (
              <p className="text-xs text-emerald-400 mt-0.5 inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Birinci Xətt: {firstLineWinner === 'player' ? 'Siz bağladınız!' : 'PulTok Bot bağladı'}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center">
          {recentBalls.slice(1).map((n) => (
            <span
              key={n}
              className="w-9 h-9 rounded-full bg-[#131A2A] border border-white/15 text-slate-200 font-mono-num text-xs font-bold flex items-center justify-center"
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      {/* Player 3x9 Loto Ticket */}
      <div className="rounded-2xl border border-amber-400/30 bg-[#1B2436] p-3 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-white">Sizin Loto Kartınız (3×9)</span>
          <span className="text-slate-400">
            {autoMark
              ? 'Çıxan nömrələr avtomatik bağlanır'
              : 'Çıxan nömrələrin üstünə toxunun'}
          </span>
        </div>

        <div className="grid grid-cols-9 gap-1 sm:gap-1.5 bg-[#0B0F19] p-1.5 sm:p-2.5 rounded-xl border border-white/10">
          {playerCard.map((row, rIdx) =>
            row.map((num, cIdx) => {
              const isMarked = num !== null && playerMarked.has(num);
              const isDrawnUnmarked = num !== null && drawnSet.has(num) && !isMarked;
              return (
                <button
                  key={`${rIdx}-${cIdx}`}
                  type="button"
                  disabled={num === null || phase !== 'PLAYING'}
                  onClick={() => handleTapPlayerNumber(num)}
                  className={`min-h-[44px] sm:min-h-[54px] rounded-lg border font-mono-num text-sm sm:text-lg font-bold flex items-center justify-center relative transition-colors ${
                    num === null
                      ? 'bg-[#131A2A]/40 border-white/5 cursor-default'
                      : isMarked
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-inner cursor-default'
                        : isDrawnUnmarked
                          ? 'bg-amber-400/20 text-amber-200 border-amber-400 cursor-pointer animate-pulse'
                          : 'bg-[#F8FAFC] text-slate-900 border-slate-300 hover:bg-amber-50 cursor-pointer'
                  }`}
                >
                  {num !== null && (
                    <>
                      <span>{num}</span>
                      {isMarked && (
                        <Check className="w-3 h-3 absolute top-1 right-1 text-slate-950" />
                      )}
                    </>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Opponent Compact Ticket Preview */}
      <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-300">PulTok Bot Rəqib Kartı</p>
          <p className="text-[11px] text-slate-400 mt-0.5 font-mono-num">
            Bağlanan daş: {botMatchCount} / 15 · Hər iki kart ədalətli torba ilə yarışır
          </p>
        </div>
        <div className="w-full sm:w-48 h-2 rounded-full bg-[#131A2A] overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${Math.round((botMatchCount / 15) * 100)}%` }}
          />
        </div>
      </div>

      {/* Match Result */}
      {phase === 'FINISHED' && resultInfo && (
        <div className="rounded-2xl border border-white/15 bg-[#0B0F19] p-6 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400">
            {resultInfo.won ? <Trophy className="w-6 h-6" /> : <Coins className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-display text-xl font-bold text-white">
              {resultInfo.won
                ? `LOTO! +${resultInfo.netPayout} Sikkə Qazandınız`
                : 'Bu dəfə PulTok Bot Qalib Gəldi'}
            </h4>
            <p className="text-sm text-slate-400 mt-1">{resultInfo.summary}</p>
            {resultInfo.won && (
              <p className="font-mono-num text-xs text-emerald-400 mt-1">
                Ümumi Pot: {selectedBet * 2} Sikkə · 10% Sayt Komissiyası: {resultInfo.siteFee}{' '}
                Sikkə · Balansa köçürüldü: {resultInfo.netPayout} Sikkə
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setPhase('MENU')}
            className="px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Yenidən Oyna</span>
          </button>
        </div>
      )}
    </div>
  );
};
