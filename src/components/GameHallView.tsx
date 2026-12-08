import React, { useState } from 'react';
import {
  Brain,
  Coins,
  Crown,
  Dices,
  Flame,
  Grid3X3,
  RotateCw,
  ShieldCheck,
  Spade,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundFX } from '../lib/sound';
import { QuizBattleGame } from './games/QuizBattleGame';
import { DominoGame } from './games/DominoGame';
import { LotoGame } from './games/LotoGame';
import { PokerGame } from './games/PokerGame';
import { LuckyWheelGame } from './games/LuckyWheelGame';
import { CrashGame } from './games/CrashGame';
import { JackpotGame } from './games/JackpotGame';

export type SelectedGameId =
  | 'domino'
  | 'poker'
  | 'lucky_wheel'
  | 'crash'
  | 'jackpot'
  | 'loto'
  | 'quiz';

interface GameHallViewProps {
  coins: number;
  onAdjustCoins: (delta: number, source: string) => void;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
  onOpenLeaderboard: () => void;
  initialGame?: SelectedGameId;
}

const GAME_TABS: {
  id: SelectedGameId;
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'domino',
    title: 'Domino',
    subtitle: '28 daş · Klassik & 101',
    badge: '10-100 Sikkə',
    icon: <Dices className="w-4 h-4" />,
  },
  {
    id: 'poker',
    title: 'Online Poker',
    subtitle: "Texas Hold'em · 52 kart",
    badge: '10-100 Sikkə',
    icon: <Spade className="w-4 h-4" />,
  },
  {
    id: 'lucky_wheel',
    title: 'Şans Çarxı',
    subtitle: 'Lucky Wheel · 5x-ə qədər',
    badge: '10-250 Sikkə',
    icon: <RotateCw className="w-4 h-4" />,
  },
  {
    id: 'crash',
    title: 'Crash Raketi',
    subtitle: 'Canlı çarpan · 15x-ə qədər',
    badge: '10-250 Sikkə',
    icon: <Flame className="w-4 h-4" />,
  },
  {
    id: 'jackpot',
    title: 'VIP Jackpot',
    subtitle: '3 baraban · 10x Kral Tacı',
    badge: '10-250 Sikkə',
    icon: <Crown className="w-4 h-4" />,
  },
  {
    id: 'loto',
    title: 'Azərbaycan Lotosu',
    subtitle: '90-lıq torba · 3×9 kart',
    badge: '10-100 Sikkə',
    icon: <Grid3X3 className="w-4 h-4" />,
  },
  {
    id: 'quiz',
    title: 'Bilik Viktorinası',
    subtitle: '5 sual · Sürət yarışı',
    badge: 'Pulsuz (+155)',
    icon: <Brain className="w-4 h-4" />,
  },
];

export const GameHallView: React.FC<GameHallViewProps> = ({
  coins,
  onAdjustCoins,
  onPlaceBet,
  onSettleWin,
  onOpenLeaderboard,
  initialGame = 'domino',
}) => {
  const [activeGame, setActiveGame] = useState<SelectedGameId>(initialGame);
  const [muted, setMuted] = useState(soundFX.muted);

  const toggleMute = () => {
    const next = !muted;
    soundFX.muted = next;
    setMuted(next);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header Strip */}
      <section className="rounded-2xl border border-purple-400/20 bg-gradient-to-r from-[#1A0D36] via-[#131A2A] to-[#0E1322] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Real PulTok Sikkə Balansı · Ani Uduş Hesablanması</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            PulTok VIP Oyun &amp; Kazino Zalı
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Domino, Poker, Şans Çarxı, Crash, VIP Jackpot, Loto və Bilik Viktorinası — bütün
            oyunlar birbaşa hesabınızdakı PulTok Sikkəsi ilə işləyir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-xl border border-amber-400/30 bg-[#0B0F19] px-4 py-2.5 flex items-center gap-3">
            <Coins className="w-5 h-5 text-amber-400" />
            <div>
              <p className="font-mono-num text-base font-bold text-white leading-none">
                {coins} Sikkə
              </p>
              <p className="text-xs text-amber-400 mt-1">Mövcud Balans</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="px-4 py-3 rounded-xl border border-white/10 bg-[#0B0F19] text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Liderlər Cədvəli</span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="p-3 rounded-xl border border-white/10 bg-[#0B0F19] text-slate-300 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
            title={muted ? 'Səsi aç' : 'Səsi bağla'}
            aria-label={muted ? 'Səsi aç' : 'Səsi bağla'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </section>

      {/* 7-Game Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {GAME_TABS.map((game) => {
          const isActive = activeGame === game.id;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                soundFX.playTick();
                setActiveGame(game.id);
              }}
              className={`rounded-2xl border p-3.5 sm:p-4 text-left transition-colors cursor-pointer flex items-start gap-3 ${
                isActive
                  ? 'border-amber-400 bg-amber-400/12 text-white shadow-[0_0_20px_rgba(251,191,36,0.12)]'
                  : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#0B0F19] text-amber-400 border-white/10'
                }`}
              >
                {game.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white truncate">{game.title}</p>
                <p className="text-[11px] sm:text-xs text-slate-400 truncate mt-0.5">
                  {game.subtitle}
                </p>
                <p className="font-mono-num text-[10px] sm:text-[11px] font-semibold text-amber-400 mt-1">
                  {game.badge}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Game Arena */}
      <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-4 sm:p-7">
        {activeGame === 'domino' && (
          <DominoGame coins={coins} onPlaceBet={onPlaceBet} onSettleWin={onSettleWin} />
        )}
        {activeGame === 'poker' && (
          <PokerGame coins={coins} onPlaceBet={onPlaceBet} onSettleWin={onSettleWin} />
        )}
        {activeGame === 'lucky_wheel' && (
          <LuckyWheelGame coins={coins} onPlaceBet={onPlaceBet} onSettleWin={onSettleWin} />
        )}
        {activeGame === 'crash' && (
          <CrashGame coins={coins} onPlaceBet={onPlaceBet} onSettleWin={onSettleWin} />
        )}
        {activeGame === 'jackpot' && (
          <JackpotGame coins={coins} onPlaceBet={onPlaceBet} onSettleWin={onSettleWin} />
        )}
        {activeGame === 'loto' && (
          <LotoGame coins={coins} onPlaceBet={onPlaceBet} onSettleWin={onSettleWin} />
        )}
        {activeGame === 'quiz' && (
          <QuizBattleGame onEarnCoins={(amount, source) => onAdjustCoins(amount, source)} />
        )}
      </section>
    </div>
  );
};
