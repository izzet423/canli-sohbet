import React, { useMemo, useState } from 'react';
import { Coins, Play, RotateCcw, Shield, Trophy } from 'lucide-react';
import { soundFX } from '../../lib/sound';

interface PokerGameProps {
  coins: number;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
}

type Suit = '♠' | '♥' | '♦' | '♣';
interface Card {
  suit: Suit;
  rank: number; // 2..14 (14 = A)
}

type Street = 'MENU' | 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN';

const BET_OPTIONS = [10, 50, 100] as const;
const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];

function rankLabel(rank: number): string {
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

function createShuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank += 1) {
      deck.push({ suit, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

interface HandEval {
  category: number; // 9 Royal Flush .. 0 High Card
  name: string;
  tiebreakers: number[];
}

function scoreFiveCards(cards: Card[]): HandEval {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  const uniqueRanks = Array.from(new Set(ranks));
  let straightHigh = 0;
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0] - uniqueRanks[4] === 4) {
      straightHigh = uniqueRanks[0];
    } else if (
      uniqueRanks[0] === 14 &&
      uniqueRanks[1] === 5 &&
      uniqueRanks[2] === 4 &&
      uniqueRanks[3] === 3 &&
      uniqueRanks[4] === 2
    ) {
      straightHigh = 5; // Wheel A-2-3-4-5
    }
  }

  const freq = new Map<number, number>();
  for (const r of ranks) freq.set(r, (freq.get(r) || 0) + 1);
  const groups = Array.from(freq.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  if (isFlush && straightHigh === 14) {
    return { category: 9, name: 'Royal Fləş', tiebreakers: [14] };
  }
  if (isFlush && straightHigh > 0) {
    return { category: 8, name: 'Strit Fləş', tiebreakers: [straightHigh] };
  }
  if (groups[0][1] === 4) {
    return { category: 7, name: 'Kare (Dördlü)', tiebreakers: [groups[0][0], groups[1][0]] };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { category: 6, name: 'Full Haus', tiebreakers: [groups[0][0], groups[1][0]] };
  }
  if (isFlush) {
    return { category: 5, name: 'Fləş', tiebreakers: ranks };
  }
  if (straightHigh > 0) {
    return { category: 4, name: 'Strit (Ardıcıllıq)', tiebreakers: [straightHigh] };
  }
  if (groups[0][1] === 3) {
    return {
      category: 3,
      name: 'Set (Üçlü)',
      tiebreakers: [groups[0][0], ...groups.slice(1).map((g) => g[0])],
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return { category: 2, name: 'İki Cüt', tiebreakers: [groups[0][0], groups[1][0], groups[2][0]] };
  }
  if (groups[0][1] === 2) {
    return {
      category: 1,
      name: 'Bir Cüt',
      tiebreakers: [groups[0][0], ...groups.slice(1).map((g) => g[0])],
    };
  }
  return { category: 0, name: 'Yüksək Kart', tiebreakers: ranks };
}

function compareEval(a: HandEval, b: HandEval): number {
  if (a.category !== b.category) return a.category - b.category;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (a.tiebreakers[i] || 0) - (b.tiebreakers[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateBestHand(allCards: Card[]): HandEval {
  if (allCards.length < 5) {
    const ranks = [...allCards].map((c) => c.rank).sort((a, b) => b - a);
    if (allCards.length >= 2 && allCards[0].rank === allCards[1].rank) {
      return { category: 1, name: 'Cib Cütü', tiebreakers: ranks };
    }
    return { category: 0, name: 'Yüksək Kart', tiebreakers: ranks };
  }

  let best: HandEval | null = null;
  const n = allCards.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      for (let k = j + 1; k < n; k += 1) {
        for (let l = k + 1; l < n; l += 1) {
          for (let m = l + 1; m < n; m += 1) {
            const ev = scoreFiveCards([
              allCards[i],
              allCards[j],
              allCards[k],
              allCards[l],
              allCards[m],
            ]);
            if (!best || compareEval(ev, best) > 0) {
              best = ev;
            }
          }
        }
      }
    }
  }
  return best || { category: 0, name: 'Yüksək Kart', tiebreakers: [0] };
}

const CardVisual: React.FC<{ card?: Card; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden || !card) {
    return (
      <div className="w-12 h-17 sm:w-16 sm:h-24 rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 border-2 border-amber-400/40 shadow-md flex items-center justify-center">
        <div className="w-8 h-12 sm:w-11 sm:h-16 rounded-lg border border-amber-400/25 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.22),transparent)]" />
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-12 h-17 sm:w-16 sm:h-24 rounded-xl bg-white border border-slate-300 shadow-lg p-1.5 flex flex-col justify-between select-none">
      <span
        className={`font-mono-num text-xs sm:text-sm font-black leading-none ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {rankLabel(card.rank)}
      </span>
      <span
        className={`text-xl sm:text-2xl text-center leading-none ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {card.suit}
      </span>
      <span
        className={`font-mono-num text-xs sm:text-sm font-black leading-none self-end rotate-180 ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {rankLabel(card.rank)}
      </span>
    </div>
  );
};

export const PokerGame: React.FC<PokerGameProps> = ({
  coins,
  onPlaceBet,
  onSettleWin,
}) => {
  const [anteBet, setAnteBet] = useState<number>(10);
  const [street, setStreet] = useState<Street>('MENU');
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerCards, setPlayerCards] = useState<Card[]>([]);
  const [botCards, setBotCards] = useState<Card[]>([]);
  const [communityCards, setCommunityCards] = useState<Card[]>([]);
  const [potCoins, setPotCoins] = useState<number>(0);
  const [raisesDone, setRaisesDone] = useState(0);
  const [statusMessage, setStatusMessage] = useState('Mərc seçib Texas Holdem masasına əyləşin.');
  const [outcome, setOutcome] = useState<{
    status: 'win' | 'loss' | 'draw' | 'fold';
    netPayout: number;
    siteFee: number;
    playerHandName: string;
    botHandName: string;
  } | null>(null);

  const playerCurrentHand = useMemo(
    () => (playerCards.length === 2 ? evaluateBestHand([...playerCards, ...communityCards]) : null),
    [playerCards, communityCards]
  );

  const startPokerHand = () => {
    const check = onPlaceBet(anteBet, 'Texas Holdem Poker');
    if (!check.ok) {
      soundFX.playError();
      setStatusMessage(check.message || 'Balansınızda kifayət qədər sikkə yoxdur.');
      return;
    }
    const fresh = createShuffledDeck();
    setPlayerCards([fresh[0], fresh[1]]);
    setBotCards([fresh[2], fresh[3]]);
    setCommunityCards([]);
    setDeck(fresh.slice(4));
    setPotCoins(anteBet * 2);
    setRaisesDone(0);
    setOutcome(null);
    setStreet('PREFLOP');
    setStatusMessage('Pre-Flop: Əl kartlarınız paylandı. Yoxla, Artır və ya Pas seçin.');
    soundFX.playTick();
  };

  const resolveShowdown = (finalCommunity: Card[], currentPot: number) => {
    const pEval = evaluateBestHand([...playerCards, ...finalCommunity]);
    const bEval = evaluateBestHand([...botCards, ...finalCommunity]);
    const cmp = compareEval(pEval, bEval);

    if (cmp > 0) {
      soundFX.playWin();
      const settled = onSettleWin(currentPot, 'Texas Holdem Poker');
      setOutcome({
        status: 'win',
        netPayout: settled.netPayout,
        siteFee: settled.siteFee,
        playerHandName: pEval.name,
        botHandName: bEval.name,
      });
      setStatusMessage(`Qazandınız (${pEval.name})!`);
    } else if (cmp < 0) {
      soundFX.playError();
      setOutcome({
        status: 'loss',
        netPayout: 0,
        siteFee: 0,
        playerHandName: pEval.name,
        botHandName: bEval.name,
      });
      setStatusMessage(`PulTok Bot qazandı (${bEval.name}).`);
    } else {
      const half = Math.floor(currentPot / 2);
      onSettleWin(half, 'Texas Holdem (Heç-heçə)');
      setOutcome({
        status: 'draw',
        netPayout: half,
        siteFee: 0,
        playerHandName: pEval.name,
        botHandName: bEval.name,
      });
      setStatusMessage(`Heç-heçə (${pEval.name})! Mərciniz qaytarıldı.`);
    }
    setStreet('SHOWDOWN');
  };

  const advanceStreet = (currentPot: number) => {
    soundFX.playTick();
    if (street === 'PREFLOP') {
      const flop = deck.slice(0, 3);
      setCommunityCards(flop);
      setDeck((d) => d.slice(3));
      setStreet('FLOP');
      setStatusMessage('Flop: Masaya 3 ortaq kart açıldı.');
    } else if (street === 'FLOP') {
      const turnCard = deck[0];
      setCommunityCards((c) => [...c, turnCard]);
      setDeck((d) => d.slice(1));
      setStreet('TURN');
      setStatusMessage('Turn: 4-cü ortaq kart açıldı.');
    } else if (street === 'TURN') {
      const riverCard = deck[0];
      setCommunityCards((c) => [...c, riverCard]);
      setDeck((d) => d.slice(1));
      setStreet('RIVER');
      setStatusMessage('River: Son ortaq kart açıldı. Son qərarınızı verin!');
    } else if (street === 'RIVER') {
      resolveShowdown(communityCards, currentPot);
    }
  };

  const handleCheckOrCall = () => {
    if (street === 'MENU' || street === 'SHOWDOWN') return;
    advanceStreet(potCoins);
  };

  const handleRaise = () => {
    if (street === 'MENU' || street === 'SHOWDOWN' || raisesDone >= 3) return;
    const raiseAmount = anteBet;
    const check = onPlaceBet(raiseAmount, 'Texas Holdem Artım (Raise)');
    if (!check.ok) {
      soundFX.playError();
      setStatusMessage(check.message || 'Artım üçün kifayət qədər sikkə yoxdur.');
      return;
    }

    const botEval = evaluateBestHand([...botCards, ...communityCards]);
    // Bot folds occasionally on weak hands after flop when raised
    const botShouldFold =
      street !== 'PREFLOP' && botEval.category === 0 && Math.random() < 0.25;

    if (botShouldFold) {
      const updatedPot = potCoins + raiseAmount;
      soundFX.playWin();
      const settled = onSettleWin(updatedPot, 'Texas Holdem (Rəqib Pas Keçdi)');
      setPotCoins(updatedPot);
      setOutcome({
        status: 'win',
        netPayout: settled.netPayout,
        siteFee: settled.siteFee,
        playerHandName: playerCurrentHand?.name || 'Yüksək Təzyiq',
        botHandName: 'Pas Keçdi (Fold)',
      });
      setStreet('SHOWDOWN');
      setStatusMessage('Artımınızdan sonra PulTok Bot pas keçdi — Pot sizin oldu!');
      return;
    }

    const updatedPot = potCoins + raiseAmount * 2;
    setPotCoins(updatedPot);
    setRaisesDone((r) => r + 1);
    soundFX.playCoin();
    advanceStreet(updatedPot);
  };

  const handleFold = () => {
    if (street === 'MENU' || street === 'SHOWDOWN') return;
    soundFX.playError();
    setOutcome({
      status: 'fold',
      netPayout: 0,
      siteFee: 0,
      playerHandName: 'Pas (Fold)',
      botHandName: 'Potu Qazandı',
    });
    setStreet('SHOWDOWN');
    setStatusMessage('Pas keçdiniz. Rəqib masadakı potu götürdü.');
  };

  if (street === 'MENU') {
    return (
      <div className="max-w-2xl mx-auto py-4 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-medium text-emerald-400">
            52 Kart · Texas Hold&apos;em · 10% Sayt Komissiyası
          </p>
          <h3 className="font-display text-2xl font-bold text-white">Online Poker</h3>
          <p className="text-sm text-slate-400">
            2 cib kartı və 5 ortaq kartla ən güclü kombinasiyanı yığın. Pre-flopdan Riverə qədər
            mərcinizi idarə edin.
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">Masa Giriş Mərci (Balans: {coins} Sikkə)</p>
          <div className="grid grid-cols-3 gap-3">
            {BET_OPTIONS.map((bet) => {
              const pot = bet * 2;
              const payout = pot - Math.max(1, Math.round(pot * 0.1));
              return (
                <button
                  key={bet}
                  type="button"
                  onClick={() => setAnteBet(bet)}
                  className={`p-3.5 rounded-xl border text-center transition-colors cursor-pointer ${
                    anteBet === bet
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <p className="font-mono-num text-base font-bold text-amber-400">{bet} Sikkə</p>
                  <p className="font-mono-num text-[11px] text-slate-400 mt-0.5">
                    Baza Qazanc: {payout} Sikkə
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={startPokerHand}
            disabled={coins < anteBet}
            className="px-8 py-3.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Kartları Payla ({anteBet} Sikkə)</span>
          </button>
          {coins < anteBet && (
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
      {/* Top Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-3 font-mono-num">
          <span className="text-amber-400 font-bold">Masadakı Pot: {potCoins} Sikkə</span>
          <span className="text-slate-500">·</span>
          <span className="text-emerald-400">Mərhələ: {street}</span>
        </div>
        {playerCurrentHand && (
          <span className="text-xs font-semibold text-sky-400 inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" />
            <span>Əliniz: {playerCurrentHand.name}</span>
          </span>
        )}
      </div>

      {/* Felt Casino Table */}
      <div className="rounded-3xl border-4 border-[#3E2723] bg-[radial-gradient(circle_at_center,#146c43_0%,#0b3b24_100%)] p-5 sm:p-7 space-y-6 shadow-xl">
        {/* Opponent Hand */}
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs font-medium text-emerald-100/80">
            PulTok Bot {outcome ? `· ${outcome.botHandName}` : ''}
          </p>
          <div className="flex items-center gap-2">
            {botCards.map((c, idx) => (
              <CardVisual key={idx} card={c} hidden={street !== 'SHOWDOWN' || outcome?.status === 'fold'} />
            ))}
          </div>
        </div>

        {/* Community Cards */}
        <div className="flex flex-col items-center gap-2 py-2">
          <p className="text-[11px] font-medium text-amber-200/90 font-mono-num">
            Ortaq Kartlar ({communityCards.length}/5)
          </p>
          <div className="flex items-center justify-center flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, idx) => {
              const card = communityCards[idx];
              return card ? (
                <CardVisual key={idx} card={card} />
              ) : (
                <div
                  key={idx}
                  className="w-12 h-17 sm:w-16 sm:h-24 rounded-xl border border-dashed border-emerald-200/30 bg-black/15"
                />
              );
            })}
          </div>
        </div>

        {/* Player Hand */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2.5">
            {playerCards.map((c, idx) => (
              <CardVisual key={idx} card={c} />
            ))}
          </div>
          <p className="text-xs font-semibold text-white">
            Sizin Kartlarınız · {playerCurrentHand?.name || 'Yüksək Kart'}
          </p>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-center text-slate-300">{statusMessage}</p>

      {/* Action Buttons */}
      {street !== 'SHOWDOWN' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={handleFold}
            className="py-3.5 px-4 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-sm font-semibold hover:bg-rose-500/20 transition-colors cursor-pointer min-h-[46px]"
          >
            Pas (Fold)
          </button>

          <button
            type="button"
            onClick={handleCheckOrCall}
            className="py-3.5 px-4 rounded-xl bg-emerald-500 text-slate-950 text-sm font-bold hover:bg-emerald-400 transition-colors cursor-pointer min-h-[46px]"
          >
            {street === 'RIVER' ? 'Kartları Aç (Showdown)' : 'Yoxla / Növbəti Kart'}
          </button>

          <button
            type="button"
            onClick={handleRaise}
            disabled={raisesDone >= 3 || coins < anteBet}
            className="py-3.5 px-4 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[46px]"
          >
            Mərci Artır (+{anteBet} Sikkə)
          </button>
        </div>
      ) : (
        outcome && (
          <div className="rounded-2xl border border-white/15 bg-[#0B0F19] p-6 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400">
              {outcome.status === 'win' ? <Trophy className="w-6 h-6" /> : <Coins className="w-6 h-6" />}
            </div>
            <div>
              <h4 className="font-display text-xl font-bold text-white">
                {outcome.status === 'win'
                  ? `Təbriklər! +${outcome.netPayout} Sikkə Qazandınız`
                  : outcome.status === 'draw'
                    ? `Heç-heçə! +${outcome.netPayout} Sikkə Geri Qaytarıldı`
                    : 'Bu Əldə Məğlub Oldunuz'}
              </h4>
              <p className="text-sm text-slate-400 mt-1">
                Sizin əl: <span className="text-white font-semibold">{outcome.playerHandName}</span> ·
                Rəqib: <span className="text-white font-semibold">{outcome.botHandName}</span>
              </p>
              {outcome.status === 'win' && (
                <p className="font-mono-num text-xs text-emerald-400 mt-1">
                  Pot: {potCoins} Sikkə · 10% Sayt Komissiyası: {outcome.siteFee} Sikkə · Net Qazanc:{' '}
                  {outcome.netPayout} Sikkə
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setStreet('MENU')}
              className="px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Yeni Əl Oyna</span>
            </button>
          </div>
        )
      )}
    </div>
  );
};
