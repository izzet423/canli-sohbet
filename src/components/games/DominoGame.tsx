import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Hand, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { soundFX } from '../../lib/sound';

export interface DominoTile {
  id: string;
  a: number;
  b: number;
}

interface BoardTile {
  tile: DominoTile;
  leftVal: number;
  rightVal: number;
  isDouble: boolean;
}

interface DominoGameProps {
  coins: number;
  onPlaceBet: (amount: number, gameLabel: string) => { ok: boolean; message?: string };
  onSettleWin: (grossPotCoins: number, gameLabel: string) => { netPayout: number; siteFee: number };
}

type MatchMode = 'single' | '101';
type GamePhase = 'MENU' | 'PLAYING' | 'ROUND_END' | 'MATCH_END';

const BET_OPTIONS = [10, 50, 100] as const;

function createDominoSet(): DominoTile[] {
  const deck: DominoTile[] = [];
  for (let a = 0; a <= 6; a += 1) {
    for (let b = a; b <= 6; b += 1) {
      deck.push({ id: `${a}-${b}`, a, b });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function tilePipSum(t: DominoTile): number {
  return t.a + t.b;
}

function handPipSum(hand: DominoTile[]): number {
  return hand.reduce((sum, t) => sum + tilePipSum(t), 0);
}

function getPlayableEnds(
  tile: DominoTile,
  leftEnd: number | null,
  rightEnd: number | null
): { canLeft: boolean; canRight: boolean } {
  if (leftEnd === null || rightEnd === null) {
    return { canLeft: true, canRight: false };
  }
  const canLeft = tile.a === leftEnd || tile.b === leftEnd;
  const canRight = tile.a === rightEnd || tile.b === rightEnd;
  return { canLeft, canRight };
}

const PIP_POSITIONS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const PipFace: React.FC<{ value: number; compact?: boolean }> = ({ value, compact }) => {
  const active = PIP_POSITIONS[value] || [];
  return (
    <div
      className={`grid grid-cols-3 grid-rows-3 place-items-center ${
        compact ? 'w-5 h-5 gap-0.5 p-0.5' : 'w-7 h-7 gap-0.5 p-1'
      }`}
    >
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`rounded-full ${
            compact ? 'w-1 h-1' : 'w-1.5 h-1.5'
          } ${active.includes(idx) ? 'bg-slate-900' : 'bg-transparent'}`}
        />
      ))}
    </div>
  );
};

export const DominoGame: React.FC<DominoGameProps> = ({
  coins,
  onPlaceBet,
  onSettleWin,
}) => {
  const [selectedBet, setSelectedBet] = useState<number>(10);
  const [matchMode, setMatchMode] = useState<MatchMode>('single');
  const [phase, setPhase] = useState<GamePhase>('MENU');

  const [board, setBoard] = useState<BoardTile[]>([]);
  const [playerHand, setPlayerHand] = useState<DominoTile[]>([]);
  const [botHand, setBotHand] = useState<DominoTile[]>([]);
  const [bazar, setBazar] = useState<DominoTile[]>([]);
  const [turn, setTurn] = useState<'player' | 'bot'>('player');
  const [pendingTile, setPendingTile] = useState<DominoTile | null>(null);
  const [consecutivePasses, setConsecutivePasses] = useState(0);

  const [playerScore, setPlayerScore] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [statusNote, setStatusNote] = useState('Mərc seçib oyuna başlayın.');
  const [matchResult, setMatchResult] = useState<{
    won: boolean;
    draw?: boolean;
    netPayout: number;
    siteFee: number;
    reason: string;
  } | null>(null);

  const botTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
  }, []);

  const leftEnd = board.length > 0 ? board[0].leftVal : null;
  const rightEnd = board.length > 0 ? board[board.length - 1].rightVal : null;

  const dealRound = (nextRoundNum: number) => {
    const deck = createDominoSet();
    const pHand = deck.slice(0, 7);
    const bHand = deck.slice(7, 14);
    const stock = deck.slice(14);
    setBoard([]);
    setPlayerHand(pHand);
    setBotHand(bHand);
    setBazar(stock);
    setPendingTile(null);
    setConsecutivePasses(0);
    setRoundNumber(nextRoundNum);
    setTurn('player');
    setPhase('PLAYING');
    setStatusNote(`Tur ${nextRoundNum}: Sizin gedişinizdir. İstədiyiniz daşı masaya qoyun.`);
  };

  const handleStartMatch = () => {
    const check = onPlaceBet(selectedBet, `Domino (${matchMode === '101' ? '101 Xal' : 'Klassik'})`);
    if (!check.ok) {
      soundFX.playError();
      setStatusNote(check.message || 'Balansınızda kifayət qədər sikkə yoxdur.');
      return;
    }
    soundFX.playTick();
    setPlayerScore(0);
    setBotScore(0);
    setMatchResult(null);
    dealRound(1);
  };

  const finishRound = (
    roundWinner: 'player' | 'bot' | 'draw',
    nextPHand: DominoTile[],
    nextBHand: DominoTile[],
    reason: string
  ) => {
    const pLeft = handPipSum(nextPHand);
    const bLeft = handPipSum(nextBHand);

    let newPlayerScore = playerScore;
    let newBotScore = botScore;
    if (roundWinner === 'player') {
      newPlayerScore += bLeft;
    } else if (roundWinner === 'bot') {
      newBotScore += pLeft;
    }
    setPlayerScore(newPlayerScore);
    setBotScore(newBotScore);

    const pot = selectedBet * 2;

    const endMatchImmediately =
      matchMode === 'single' || newPlayerScore >= 101 || newBotScore >= 101;

    if (endMatchImmediately) {
      const playerWon =
        matchMode === 'single' ? roundWinner === 'player' : newBotScore >= 101 ? false : newPlayerScore >= 101 ? true : roundWinner === 'player';
      const isDraw = matchMode === 'single' && roundWinner === 'draw';

      if (isDraw) {
        onSettleWin(selectedBet, 'Domino (Heç-heçə)');
        setMatchResult({
          won: false,
          draw: true,
          netPayout: selectedBet,
          siteFee: 0,
          reason,
        });
      } else if (playerWon) {
        soundFX.playWin();
        const settled = onSettleWin(pot, `Domino (${matchMode === '101' ? '101 Xal' : 'Klassik'})`);
        setMatchResult({
          won: true,
          netPayout: settled.netPayout,
          siteFee: settled.siteFee,
          reason,
        });
      } else {
        soundFX.playError();
        setMatchResult({
          won: false,
          netPayout: 0,
          siteFee: 0,
          reason,
        });
      }
      setPhase('MATCH_END');
      setStatusNote(reason);
      return;
    }

    setStatusNote(`${reason} · Xallar — Siz: ${newPlayerScore}, Bot: ${newBotScore}`);
    setPhase('ROUND_END');
  };

  const placeTileOnBoard = (
    tile: DominoTile,
    side: 'left' | 'right',
    actor: 'player' | 'bot',
    currentBoard: BoardTile[],
    currentPlayerHand: DominoTile[],
    currentBotHand: DominoTile[]
  ) => {
    let nextBoard = [...currentBoard];
    if (nextBoard.length === 0) {
      nextBoard = [
        {
          tile,
          leftVal: tile.a,
          rightVal: tile.b,
          isDouble: tile.a === tile.b,
        },
      ];
    } else if (side === 'left') {
      const target = nextBoard[0].leftVal;
      const newLeft = tile.a === target ? tile.b : tile.a;
      nextBoard = [
        {
          tile,
          leftVal: newLeft,
          rightVal: target,
          isDouble: tile.a === tile.b,
        },
        ...nextBoard,
      ];
    } else {
      const target = nextBoard[nextBoard.length - 1].rightVal;
      const newRight = tile.a === target ? tile.b : tile.a;
      nextBoard = [
        ...nextBoard,
        {
          tile,
          leftVal: target,
          rightVal: newRight,
          isDouble: tile.a === tile.b,
        },
      ];
    }

    const nextPHand =
      actor === 'player' ? currentPlayerHand.filter((t) => t.id !== tile.id) : currentPlayerHand;
    const nextBHand =
      actor === 'bot' ? currentBotHand.filter((t) => t.id !== tile.id) : currentBotHand;

    setBoard(nextBoard);
    setPlayerHand(nextPHand);
    setBotHand(nextBHand);
    setPendingTile(null);
    setConsecutivePasses(0);
    soundFX.playTick();

    if (actor === 'player' && nextPHand.length === 0) {
      finishRound('player', nextPHand, nextBHand, 'Əlinizdəki bütün daşları bitirdiniz!');
      return;
    }
    if (actor === 'bot' && nextBHand.length === 0) {
      finishRound('bot', nextPHand, nextBHand, 'PulTok Bot əlindəki bütün daşları bitirdi.');
      return;
    }

    if (actor === 'player') {
      setTurn('bot');
      setStatusNote('PulTok Bot gedişini edir...');
    } else {
      setTurn('player');
      setStatusNote(`Bot [${tile.a}:${tile.b}] qoydu. Sizin gedişinizdir.`);
    }
  };

  const handlePlayerTileClick = (tile: DominoTile) => {
    if (phase !== 'PLAYING' || turn !== 'player') return;
    const { canLeft, canRight } = getPlayableEnds(tile, leftEnd, rightEnd);
    if (!canLeft && !canRight) {
      soundFX.playError();
      return;
    }

    if (board.length === 0) {
      placeTileOnBoard(tile, 'left', 'player', board, playerHand, botHand);
      return;
    }

    if (canLeft && canRight && leftEnd !== rightEnd) {
      setPendingTile(tile);
      return;
    }

    placeTileOnBoard(tile, canLeft ? 'left' : 'right', 'player', board, playerHand, botHand);
  };

  const playerHasPlayable = useMemo(() => {
    if (board.length === 0) return playerHand.length > 0;
    return playerHand.some((t) => {
      const { canLeft, canRight } = getPlayableEnds(t, leftEnd, rightEnd);
      return canLeft || canRight;
    });
  }, [board.length, playerHand, leftEnd, rightEnd]);

  const handleDrawFromBazar = () => {
    if (phase !== 'PLAYING' || turn !== 'player' || bazar.length === 0) return;
    const drawn = bazar[0];
    const nextBazar = bazar.slice(1);
    const nextHand = [...playerHand, drawn];
    setBazar(nextBazar);
    setPlayerHand(nextHand);
    soundFX.playTick();
    setStatusNote(`Bazardan [${drawn.a}:${drawn.b}] daşını çəkdiniz.`);
  };

  const handlePlayerPass = () => {
    if (phase !== 'PLAYING' || turn !== 'player' || playerHasPlayable || bazar.length > 0) return;
    const nextPasses = consecutivePasses + 1;
    setConsecutivePasses(nextPasses);
    if (nextPasses >= 2) {
      const pSum = handPipSum(playerHand);
      const bSum = handPipSum(botHand);
      if (pSum < bSum) {
        finishRound('player', playerHand, botHand, `Oyun bağlandı (Balıq)! Xalınız azdır (${pSum} vs ${bSum}).`);
      } else if (bSum < pSum) {
        finishRound('bot', playerHand, botHand, `Oyun bağlandı (Balıq)! Botun xalı azdır (${bSum} vs ${pSum}).`);
      } else {
        finishRound('draw', playerHand, botHand, `Oyun bağlandı! Hər iki tərəfdə bərabər xal (${pSum}).`);
      }
      return;
    }
    setTurn('bot');
    setStatusNote('Gedişiniz olmadığı üçün pas keçdiniz. Bot oynayır...');
  };

  // Bot turn automation
  useEffect(() => {
    if (phase !== 'PLAYING' || turn !== 'bot') return;

    botTimerRef.current = window.setTimeout(() => {
      let currentBHand = [...botHand];
      let currentBazar = [...bazar];

      const findMove = (hand: DominoTile[]) => {
        // Greedy highest pip sum playable tile
        const candidates: { tile: DominoTile; side: 'left' | 'right'; pips: number }[] = [];
        for (const t of hand) {
          const { canLeft, canRight } = getPlayableEnds(t, leftEnd, rightEnd);
          if (canLeft) candidates.push({ tile: t, side: 'left', pips: tilePipSum(t) });
          else if (canRight) candidates.push({ tile: t, side: 'right', pips: tilePipSum(t) });
        }
        candidates.sort((a, b) => b.pips - a.pips);
        return candidates[0] || null;
      };

      let move = findMove(currentBHand);
      while (!move && currentBazar.length > 0) {
        const drawn = currentBazar[0];
        currentBazar = currentBazar.slice(1);
        currentBHand = [...currentBHand, drawn];
        move = findMove(currentBHand);
      }

      setBazar(currentBazar);

      if (move) {
        setBotHand(currentBHand);
        placeTileOnBoard(move.tile, move.side, 'bot', board, playerHand, currentBHand);
      } else {
        setBotHand(currentBHand);
        const nextPasses = consecutivePasses + 1;
        setConsecutivePasses(nextPasses);
        if (nextPasses >= 2) {
          const pSum = handPipSum(playerHand);
          const bSum = handPipSum(currentBHand);
          if (pSum < bSum) {
            finishRound('player', playerHand, currentBHand, `Oyun bağlandı (Balıq)! Xalınız azdır (${pSum} vs ${bSum}).`);
          } else if (bSum < pSum) {
            finishRound('bot', playerHand, currentBHand, `Oyun bağlandı (Balıq)! Botun xalı azdır (${bSum} vs ${pSum}).`);
          } else {
            finishRound('draw', playerHand, currentBHand, `Oyun bağlandı! Bərabər xal (${pSum}).`);
          }
        } else {
          setTurn('player');
          setStatusNote('PulTok Bot pas keçdi. Sizin gedişinizdir.');
        }
      }
    }, 650);

    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turn]);

  if (phase === 'MENU') {
    return (
      <div className="max-w-2xl mx-auto py-4 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-medium text-emerald-400">
            28 Daş · Sikkəli Rəqabət · 10% Sayt Komissiyası
          </p>
          <h3 className="font-display text-2xl font-bold text-white">
            Domino (Klassik & 101 Xal)
          </h3>
          <p className="text-sm text-slate-400">
            Mərcinizi seçin və PulTok Bot rəqibinə qarşı oynayın. Qalib gəldikdə potun 90%-i
            real balansınıza köçürülür.
          </p>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMatchMode('single')}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              matchMode === 'single'
                ? 'border-amber-400 bg-amber-400/10 text-white'
                : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
            }`}
          >
            <p className="text-sm font-semibold">Sürətli 1 Tur</p>
            <p className="text-xs text-slate-400 mt-1">İlk daşını bitirən oyunu dərhal qazanır.</p>
          </button>
          <button
            type="button"
            onClick={() => setMatchMode('101')}
            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
              matchMode === '101'
                ? 'border-amber-400 bg-amber-400/10 text-white'
                : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
            }`}
          >
            <p className="text-sm font-semibold">101 Xal Rejimi</p>
            <p className="text-xs text-slate-400 mt-1">Rəqib 101 xala çatanda tam qələbə qazanılır.</p>
          </button>
        </div>

        {/* Bet Tiers */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">Mərc Məbləği (Balans: {coins} Sikkə)</p>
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
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <p className="font-mono-num text-base font-bold text-amber-400">{bet} Sikkə</p>
                  <p className="font-mono-num text-[11px] text-slate-400 mt-0.5">
                    Qazanc: {payout} Sikkə
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 pt-2">
          <button
            type="button"
            onClick={handleStartMatch}
            disabled={coins < selectedBet}
            className="px-8 py-3.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Oyuna Başla ({selectedBet} Sikkə)</span>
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
    <div className="space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-3 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono-num font-semibold text-white">
            Tur {roundNumber} · Pot: {selectedBet * 2} Sikkə
          </span>
          <span className="text-slate-500">·</span>
          <span className="font-mono-num text-emerald-400">
            Sizin Xal: {playerScore}
          </span>
          <span className="text-slate-500">·</span>
          <span className="font-mono-num text-amber-400">
            Bot ({botHand.length} daş): {botScore}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-slate-300">Bazar: {bazar.length}</span>
          <span
            className={`font-semibold ${
              turn === 'player' ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {turn === 'player' ? 'Sizin Növbəniz' : 'Bot Oynayır...'}
          </span>
        </div>
      </div>

      {/* Status Notice */}
      <p className="text-xs sm:text-sm text-slate-300 text-center min-h-[20px]">{statusNote}</p>

      {/* Felt Domino Table */}
      <div className="rounded-2xl border border-emerald-500/20 bg-[#0F5132]/40 p-4 sm:p-6 min-h-[200px] flex flex-col justify-between gap-4">
        {/* Bot Hidden Tiles */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {botHand.map((t) => (
            <div
              key={t.id}
              className="w-6 h-10 rounded-md bg-slate-800 border border-white/15 shadow-sm flex items-center justify-center"
              title="Rəqibin daşı"
            >
              <span className="w-2 h-2 rounded-full bg-slate-600" />
            </div>
          ))}
        </div>

        {/* Center Board Chain */}
        <div className="flex items-center justify-center flex-wrap gap-1.5 py-4">
          {board.length === 0 ? (
            <p className="text-xs text-emerald-200/70">
              Masa boşdur · İlk daşı aşağıdakı əlinizdən seçin
            </p>
          ) : (
            board.map((item, idx) => (
              <div
                key={`${item.tile.id}-${idx}`}
                className={`rounded-lg bg-white text-slate-900 border border-slate-300 shadow-md flex ${
                  item.isDouble ? 'flex-col py-1 px-0.5' : 'flex-row px-1 py-0.5'
                } items-center`}
              >
                <PipFace value={item.leftVal} compact />
                <div
                  className={
                    item.isDouble
                      ? 'w-5 h-[1px] bg-slate-300 my-0.5'
                      : 'h-5 w-[1px] bg-slate-300 mx-0.5'
                  }
                />
                <PipFace value={item.rightVal} compact />
              </div>
            ))
          )}
        </div>

        {/* Active Board Ends Info */}
        {board.length > 0 && (
          <div className="flex items-center justify-center gap-4 text-xs text-emerald-200 font-mono-num">
            <span>Sol uc: {leftEnd}</span>
            <span>·</span>
            <span>Sağ uc: {rightEnd}</span>
          </div>
        )}
      </div>

      {/* Choose Side Modal Strip if tile matches both ends */}
      {pendingTile && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm text-amber-200 font-medium">
            [{pendingTile.a}:{pendingTile.b}] daşı hər iki uca uyğundur. Hansı tərəfə qoyulsun?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                placeTileOnBoard(pendingTile, 'left', 'player', board, playerHand, botHand)
              }
              className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 cursor-pointer"
            >
              Sol uca ({leftEnd})
            </button>
            <button
              type="button"
              onClick={() =>
                placeTileOnBoard(pendingTile, 'right', 'player', board, playerHand, botHand)
              }
              className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 cursor-pointer"
            >
              Sağ uca ({rightEnd})
            </button>
            <button
              type="button"
              onClick={() => setPendingTile(null)}
              className="px-3 py-2 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Ləğv et
            </button>
          </div>
        </div>
      )}

      {/* Player Hand & Actions */}
      {phase === 'PLAYING' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-400">
              Sizin Daşlarınız ({playerHand.length})
            </span>

            <div className="flex items-center gap-2">
              {turn === 'player' && !playerHasPlayable && bazar.length > 0 && (
                <button
                  type="button"
                  onClick={handleDrawFromBazar}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition-colors cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Bazardan Çək ({bazar.length})</span>
                </button>
              )}

              {turn === 'player' && !playerHasPlayable && bazar.length === 0 && (
                <button
                  type="button"
                  onClick={handlePlayerPass}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-semibold hover:bg-rose-500/30 transition-colors cursor-pointer inline-flex items-center gap-1.5 min-h-[44px]"
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span>Pas Keç</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {playerHand.map((tile) => {
              const { canLeft, canRight } = getPlayableEnds(tile, leftEnd, rightEnd);
              const playable = turn === 'player' && (board.length === 0 || canLeft || canRight);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={!playable}
                  onClick={() => handlePlayerTileClick(tile)}
                  className={`rounded-xl bg-white text-slate-900 border-2 p-1.5 flex flex-col items-center transition-transform cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed min-w-[46px] min-h-[72px] ${
                    playable
                      ? 'border-emerald-400 shadow-lg hover:-translate-y-1 ring-2 ring-emerald-400/30'
                      : 'border-slate-300'
                  }`}
                >
                  <PipFace value={tile.a} />
                  <div className="w-6 h-[1.5px] bg-slate-300 my-1" />
                  <PipFace value={tile.b} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Round End Panel (for 101 mode) */}
      {phase === 'ROUND_END' && (
        <div className="rounded-2xl border border-amber-400/30 bg-[#0B0F19] p-5 text-center space-y-3">
          <p className="text-sm font-semibold text-white">{statusNote}</p>
          <button
            type="button"
            onClick={() => dealRound(roundNumber + 1)}
            className="px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 transition-colors cursor-pointer"
          >
            Növbəti Tura Keç (Tur {roundNumber + 1})
          </button>
        </div>
      )}

      {/* Match Result Summary */}
      {phase === 'MATCH_END' && matchResult && (
        <div className="rounded-2xl border border-white/15 bg-[#0B0F19] p-6 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-400">
            {matchResult.won ? <Trophy className="w-6 h-6" /> : <Coins className="w-6 h-6" />}
          </div>
          <div>
            <h4 className="font-display text-xl font-bold text-white">
              {matchResult.draw
                ? 'Heç-heçə! Mərciniz geri qaytarıldı'
                : matchResult.won
                  ? `Təbriklər! +${matchResult.netPayout} Sikkə Qazandınız`
                  : 'Bu dəfə PulTok Bot qalib gəldi'}
            </h4>
            <p className="text-sm text-slate-400 mt-1">{matchResult.reason}</p>
            {matchResult.won && (
              <p className="font-mono-num text-xs text-emerald-400 mt-1">
                Ümumi Pot: {selectedBet * 2} Sikkə · 10% Sayt Komissiyası: {matchResult.siteFee}{' '}
                Sikkə · Balansa köçürüldü: {matchResult.netPayout} Sikkə
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setPhase('MENU')}
              className="px-6 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Yeni Oyun</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
