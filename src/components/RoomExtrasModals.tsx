import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Dices,
  Gamepad2,
  Loader2,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { syncClaimQuizRewardRpc } from '../lib/supabaseSync';

export interface RoomGameSession {
  id: string;
  gameId: 'ludo' | 'uno' | 'domino';
  roomCode?: string;
  turnIndex: number;
  turnPlayer: string;
  lastMove: string;
  winner: string | null;
  round: number;
}

interface GameHubModalProps {
  isOpen: boolean;
  roomId: string;
  currentUserName: string;
  currentUserId?: string;
  currentUserFlag?: string;
  onClose: () => void;
  onSyncRoomMessage?: (text: string) => void;
}

interface GameLeaderRow {
  user_id: string;
  user_name: string;
  country_flag?: string;
  wins: number;
  points: number;
}

interface UnoCard {
  id: string;
  color: 'red' | 'blue' | 'yellow' | 'green' | 'wild';
  value: string;
}

interface DominoTile {
  id: string;
  left: number;
  right: number;
}

const FALLBACK_GAMES = [
  {
    id: 'ludo' as const,
    name: 'Ludo Kral',
    emoji: '🎲',
    color: 'from-rose-500 via-amber-400 to-emerald-500',
    description: '4 rəngli 15x15 lövhə, ulduzlu xanalar və zər yarışı!',
    playersLabel: '2–4 Oyunçu',
  },
  {
    id: 'uno' as const,
    name: 'UNO Party',
    emoji: '🃏',
    color: 'from-sky-500 via-violet-500 to-rose-500',
    description: '+2, +4, Skip, Reverse, Wild kartlar və UNO! düyməsi!',
    playersLabel: '2–6 Oyunçu',
  },
  {
    id: 'domino' as const,
    name: 'Domino 101',
    emoji: '🀄',
    color: 'from-amber-400 via-yellow-300 to-orange-500',
    description: 'Fil sümüyü daşları sol və sağ uca düz, qalib gəl!',
    playersLabel: '2–4 Oyunçu',
  },
];

const LUDO_SAFE_STARS = new Set([
  '2,6', '6,1', '8,2', '12,6', '12,8', '8,13', '6,12', '2,8',
]);

function saveGameWinnerSafely(payload: {
  userId: string;
  userName: string;
  gameId: 'ludo' | 'uno' | 'domino';
  countryFlag?: string;
  points: number;
}) {
  try {
    const key = 'pultok_game_results_v1';
    const raw = window.localStorage.getItem(key);
    const list: Array<Record<string, unknown>> = raw ? JSON.parse(raw) : [];
    list.unshift({
      user_id: payload.userId,
      user_name: payload.userName,
      game_id: payload.gameId,
      country_flag: payload.countryFlag || '🇦🇿',
      points: payload.points,
      won: true,
      created_at: new Date().toISOString(),
    });
    window.localStorage.setItem(key, JSON.stringify(list.slice(0, 60)));
  } catch {
    // ignore storage errors
  }

  try {
    if (isSupabaseConfigured && supabase) {
      void supabase
        .from('game_results')
        .insert({
          user_id: payload.userId,
          user_name: payload.userName,
          game_id: payload.gameId,
          country_flag: payload.countryFlag || '🇦🇿',
          points: payload.points,
          won: true,
        })
        .then(
          () => {},
          () => {}
        );
    }
  } catch {
    // ignore if table not yet created
  }
}

function makeUnoHand(): UnoCard[] {
  const colors: UnoCard['color'][] = ['red', 'blue', 'yellow', 'green'];
  const values = ['2', '5', '7', '9', '+2', 'Skip', 'Reverse'];
  const hand: UnoCard[] = [];
  for (let i = 0; i < 6; i++) {
    const isWild = i === 5;
    const color = isWild ? 'wild' : colors[Math.floor(Math.random() * colors.length)];
    const value = isWild
      ? Math.random() > 0.5
        ? '+4'
        : 'Wild'
      : values[Math.floor(Math.random() * values.length)];
    hand.push({ id: `u_${Date.now()}_${i}`, color, value });
  }
  return hand;
}

function makeDominoHand(): DominoTile[] {
  const tiles: DominoTile[] = [];
  for (let i = 0; i < 6; i++) {
    tiles.push({
      id: `d_${Date.now()}_${i}`,
      left: Math.floor(Math.random() * 7),
      right: Math.floor(Math.random() * 7),
    });
  }
  return tiles;
}

const DominoPips: React.FC<{ value: number }> = ({ value }) => {
  const map: Record<number, number[]> = {
    0: [],
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = map[value] || [];
  return (
    <div className="grid grid-cols-3 grid-rows-3 w-5 h-5 gap-[1px] p-[1px]">
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`rounded-full ${active.includes(idx) ? 'bg-slate-900' : 'bg-transparent'}`}
        />
      ))}
    </div>
  );
};

export const GameHubModal: React.FC<GameHubModalProps> = ({
  isOpen,
  roomId,
  currentUserName,
  currentUserId = 'guest',
  currentUserFlag = '🇦🇿',
  onClose,
  onSyncRoomMessage,
}) => {
  const [session, setSession] = useState<RoomGameSession | null>(null);
  const [topWinners, setTopWinners] = useState<GameLeaderRow[]>([]);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [onlinePlayers, setOnlinePlayers] = useState<string[]>([currentUserName]);
  const [realtimeStatus, setRealtimeStatus] = useState<string>('');
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);

  // Ludo state
  const [ludoDice, setLudoDice] = useState(1);
  const [ludoSpinning, setLudoSpinning] = useState(false);
  const [ludoTokens, setLudoTokens] = useState({ red: 0, green: 0, yellow: 0, blue: 0 });
  const [ludoTurn, setLudoTurn] = useState<'red' | 'green' | 'yellow' | 'blue'>('red');

  // UNO state
  const [unoHand, setUnoHand] = useState<UnoCard[]>(() => makeUnoHand());
  const [unoTopCard, setUnoTopCard] = useState<UnoCard>({
    id: 'top_0',
    color: 'red',
    value: '7',
  });
  const [unoCalled, setUnoCalled] = useState(false);

  // Domino state
  const [dominoHand, setDominoHand] = useState<DominoTile[]>(() => makeDominoHand());
  const [dominoChain, setDominoChain] = useState<DominoTile[]>([
    { id: 'd_start', left: 3, right: 5 },
  ]);

  // Load real top-3 game winners from Supabase (empty if none)
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadTop = async () => {
      try {
        const grouped = new Map<string, GameLeaderRow>();
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase
            .from('game_results')
            .select('user_id,user_name,country_flag,points,won')
            .order('created_at', { ascending: false })
            .limit(100);
          if (!error && Array.isArray(data)) {
            for (const row of data) {
              const id = String(row.user_id || row.user_name || '');
              if (!id) continue;
              const prev = grouped.get(id) || {
                user_id: id,
                user_name: String(row.user_name || 'Oyunçu'),
                country_flag: String(row.country_flag || '🇦🇿'),
                wins: 0,
                points: 0,
              };
              prev.wins += row.won === false ? 0 : 1;
              prev.points += Number(row.points || 0);
              grouped.set(id, prev);
            }
          }
        }
        if (grouped.size === 0) {
          const raw = window.localStorage.getItem('pultok_game_results_v1');
          const parsed: Array<Record<string, unknown>> = raw ? JSON.parse(raw) : [];
          for (const row of parsed) {
            const id = String(row.user_id || row.user_name || '');
            if (!id) continue;
            const prev = grouped.get(id) || {
              user_id: id,
              user_name: String(row.user_name || 'Oyunçu'),
              country_flag: String(row.country_flag || '🇦🇿'),
              wins: 0,
              points: 0,
            };
            prev.wins += 1;
            prev.points += Number(row.points || 0);
            grouped.set(id, prev);
          }
        }
        if (active) {
          setTopWinners(
            Array.from(grouped.values())
              .sort((a, b) => b.wins - a.wins || b.points - a.points)
              .slice(0, 3)
          );
        }
      } catch {
        if (active) setTopWinners([]);
      }
    };
    void loadTop();
    return () => {
      active = false;
    };
  }, [isOpen, session?.winner]);

  // Supabase Realtime channel (broadcast + presence)
  useEffect(() => {
    if (!isOpen || !session?.roomCode || !isSupabaseConfigured || !supabase) return;
    try {
      const ch = supabase.channel(`pultok_game_${session.roomCode}`, {
        config: { presence: { key: currentUserId || currentUserName } },
      });
      ch.on('presence', { event: 'sync' }, () => {
        try {
          const state = ch.presenceState();
          const names: string[] = [];
          Object.values(state).forEach((arr) => {
            (arr as Array<{ name?: string }>).forEach((entry) => {
              if (entry?.name && !names.includes(entry.name)) names.push(entry.name);
            });
          });
          setOnlinePlayers(names.length > 0 ? names : [currentUserName]);
        } catch {
          // ignore presence parse error
        }
      });
      ch.on('broadcast', { event: 'game_state' }, ({ payload }) => {
        try {
          if (payload && typeof payload === 'object') {
            const p = payload as Record<string, unknown>;
            if (p.session) setSession(p.session as RoomGameSession);
            if (p.ludoTokens) setLudoTokens(p.ludoTokens as typeof ludoTokens);
            if (typeof p.ludoDice === 'number') setLudoDice(p.ludoDice);
            if (p.unoTopCard) setUnoTopCard(p.unoTopCard as UnoCard);
            if (Array.isArray(p.dominoChain)) setDominoChain(p.dominoChain as DominoTile[]);
          }
        } catch {
          // ignore broadcast parse error
        }
      });
      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus(`Canlı otaq: #${session.roomCode}`);
          void ch.track({ name: currentUserName, flag: currentUserFlag });
        }
      });
      channelRef.current = ch;
      return () => {
        try {
          void supabase?.removeChannel(ch);
        } catch {
          // ignore cleanup error
        }
        channelRef.current = null;
      };
    } catch {
      return;
    }
  }, [isOpen, session?.roomCode, currentUserId, currentUserName, currentUserFlag]);

  // Also keep PulTokRoomBridge sync working
  useEffect(() => {
    if (!isOpen) return;
    try {
      const bridge = (
        window as unknown as {
          PulTokRoomBridge?: {
            subscribeRoom?: (
              id: string,
              cb: (ev: { name: string; payload?: unknown }) => void
            ) => () => void;
          };
        }
      ).PulTokRoomBridge;
      if (!bridge?.subscribeRoom || !roomId) return;
      return bridge.subscribeRoom(roomId, (ev) => {
        if (ev?.name === 'game_session' && ev.payload && typeof ev.payload === 'object') {
          setSession(ev.payload as RoomGameSession);
        }
      });
    } catch {
      return;
    }
  }, [isOpen, roomId]);

  const ludoBoardCells = useMemo(() => {
    const cells: Array<{ r: number; c: number; key: string }> = [];
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        cells.push({ r, c, key: `${r},${c}` });
      }
    }
    return cells;
  }, []);

  if (!isOpen) return null;

  const win = window as unknown as {
    PulTokGameHub?: {
      games?: typeof FALLBACK_GAMES;
      createSession?: (gameId: string, hostName: string) => RoomGameSession;
    };
    PulTokRoomBridge?: {
      emitRoomEvent?: (roomId: string, name: string, payload: unknown) => void;
    };
  };

  const games = win.PulTokGameHub?.games || FALLBACK_GAMES;

  const broadcastState = (extra: Record<string, unknown>) => {
    try {
      if (channelRef.current) {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'game_state',
          payload: extra,
        });
      }
    } catch {
      // ignore broadcast errors
    }
  };

  const startGame = (
    gameId: 'ludo' | 'uno' | 'domino',
    forcedCode?: string,
    modeLabel?: string
  ) => {
    try {
      const code = (forcedCode || Math.random().toString(36).slice(2, 8)).toUpperCase();
      const created: RoomGameSession = {
        id: `gm_${Date.now()}`,
        gameId,
        roomCode: code,
        turnIndex: 0,
        turnPlayer: currentUserName,
        lastMove: modeLabel || `Otaq #${code} yaradıldı!`,
        winner: null,
        round: 1,
      };
      setLudoTokens({ red: 0, green: 0, yellow: 0, blue: 0 });
      setLudoTurn('red');
      setLudoDice(1);
      setUnoHand(makeUnoHand());
      setUnoTopCard({ id: `t_${Date.now()}`, color: 'red', value: '5' });
      setUnoCalled(false);
      setDominoHand(makeDominoHand());
      setDominoChain([{ id: `ds_${Date.now()}`, left: 3, right: 5 }]);
      setSession(created);
      setRealtimeStatus(`Otaq kodu: #${code}`);
      win.PulTokRoomBridge?.emitRoomEvent?.(roomId, 'game_session', created);
      const gm = games.find((g) => g.id === gameId);
      onSyncRoomMessage?.(
        `${gm?.emoji || '🎮'} ${currentUserFlag} ${currentUserName} "${gm?.name || gameId}" oyununu başlatdı! (Kod: #${code})`
      );
    } catch {
      // ignore start error
    }
  };

  const finishWithWinner = (nextSession: RoomGameSession, points: number) => {
    setSession(nextSession);
    win.PulTokRoomBridge?.emitRoomEvent?.(roomId, 'game_session', nextSession);
    broadcastState({ session: nextSession });
    if (nextSession.winner) {
      saveGameWinnerSafely({
        userId: currentUserId || currentUserName,
        userName: nextSession.winner,
        gameId: nextSession.gameId,
        countryFlag: currentUserFlag,
        points,
      });
      onSyncRoomMessage?.(`🏆 ${currentUserFlag} ${nextSession.winner} qalib oldu! (+${points} xal)`);
    }
  };

  const handleRollLudo = () => {
    if (!session || session.winner || ludoSpinning) return;
    setLudoSpinning(true);
    const rolled = Math.floor(Math.random() * 6) + 1;
    window.setTimeout(() => {
      try {
        setLudoSpinning(false);
        setLudoDice(rolled);
        const nextTokens = {
          ...ludoTokens,
          [ludoTurn]: Math.min(20, ludoTokens[ludoTurn] + rolled),
        };
        setLudoTokens(nextTokens);
        const order: Array<'red' | 'green' | 'yellow' | 'blue'> = ['red', 'green', 'yellow', 'blue'];
        const nextColor = order[(order.indexOf(ludoTurn) + 1) % 4];
        const won = nextTokens[ludoTurn] >= 20;
        setLudoTurn(nextColor);
        const nextSession: RoomGameSession = {
          ...session,
          round: session.round + 1,
          turnIndex: session.turnIndex + 1,
          turnPlayer: currentUserName,
          lastMove: `${currentUserFlag} ${currentUserName} (${ludoTurn.toUpperCase()}) zər atdı: ${rolled} → Xana ${nextTokens[ludoTurn]}/20`,
          winner: won ? currentUserName : null,
        };
        broadcastState({ session: nextSession, ludoTokens: nextTokens, ludoDice: rolled });
        if (won) {
          finishWithWinner(nextSession, 50);
        } else {
          setSession(nextSession);
        }
      } catch {
        setLudoSpinning(false);
      }
    }, 450);
  };

  const handlePlayUnoCard = (card: UnoCard) => {
    if (!session || session.winner) return;
    try {
      const remaining = unoHand.filter((c) => c.id !== card.id);
      setUnoHand(remaining);
      setUnoTopCard(card);
      const isEffect = card.value === '+2' || card.value === '+4' || card.value === 'Skip' || card.value === 'Reverse';
      const won = remaining.length === 0;
      const nextSession: RoomGameSession = {
        ...session,
        round: session.round + 1,
        turnIndex: session.turnIndex + 1,
        lastMove: `${currentUserFlag} ${currentUserName} kart atdı: ${card.color.toUpperCase()} ${card.value}${isEffect ? ' ⚡' : ''}${remaining.length === 1 && unoCalled ? ' — UNO!' : ''}`,
        winner: won ? currentUserName : null,
      };
      broadcastState({ session: nextSession, unoTopCard: card });
      if (won) {
        finishWithWinner(nextSession, 45);
      } else {
        setSession(nextSession);
      }
    } catch {
      // ignore
    }
  };

  const handlePlaceDomino = (tile: DominoTile, side: 'left' | 'right') => {
    if (!session || session.winner) return;
    try {
      const remaining = dominoHand.filter((t) => t.id !== tile.id);
      setDominoHand(remaining);
      const nextChain = side === 'left' ? [tile, ...dominoChain] : [...dominoChain, tile];
      setDominoChain(nextChain.slice(-8));
      const won = remaining.length === 0;
      const nextSession: RoomGameSession = {
        ...session,
        round: session.round + 1,
        turnIndex: session.turnIndex + 1,
        lastMove: `${currentUserFlag} ${currentUserName} ${side === 'left' ? 'sol' : 'sağ'} uca [${tile.left}|${tile.right}] daşını qoydu`,
        winner: won ? currentUserName : null,
      };
      broadcastState({ session: nextSession, dominoChain: nextChain });
      if (won) {
        finishWithWinner(nextSession, 40);
      } else {
        setSession(nextSession);
      }
    } catch {
      // ignore
    }
  };

  const myLevel = Math.max(1, Math.min(99, 1 + Math.floor((topWinners.find((w) => w.user_id === currentUserId)?.points || 0) / 100)));

  const getUnoBg = (color: UnoCard['color']) => {
    if (color === 'red') return 'bg-gradient-to-br from-rose-500 to-red-700';
    if (color === 'blue') return 'bg-gradient-to-br from-sky-500 to-blue-700';
    if (color === 'yellow') return 'bg-gradient-to-br from-amber-300 to-yellow-500 text-slate-950';
    if (color === 'green') return 'bg-gradient-to-br from-emerald-500 to-green-700';
    return 'bg-gradient-to-br from-purple-600 via-rose-500 to-amber-400';
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/82 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Mərkəzi"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#1A1030] to-[#0D0B18] text-white p-4 sm:p-5 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto overscroll-contain"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-purple-600 text-slate-950 flex items-center justify-center shadow-lg">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold">Oyun Mərkəzi</h3>
              <p className="text-[11px] text-amber-200/80">
                {realtimeStatus || 'Ludo, UNO və Domino · Canlı Multiplayer'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!session ? (
          <div className="space-y-4">
            {/* Top-3 Podium + Level Card */}
            <div className="rounded-2xl palace-glass-panel p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span className="text-xs font-extrabold text-amber-200">
                    Top-3 Oyun Qalibləri
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/30 border border-purple-400/40 text-[10px] font-extrabold text-amber-200">
                  Səviyyə {myLevel} · {currentUserFlag} {currentUserName}
                </span>
              </div>
              {topWinners.length === 0 ? (
                <p className="text-[11px] text-slate-400 text-center py-2">
                  Hələ nəticə yoxdur — ilk qalib sən ol!
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 items-end">
                  {[topWinners[1], topWinners[0], topWinners[2]].map((w, i) => {
                    const rank = i === 0 ? 2 : i === 1 ? 1 : 3;
                    if (!w) {
                      return (
                        <div
                          key={`empty_${rank}`}
                          className="rounded-xl bg-white/5 border border-white/10 p-2 text-center text-[10px] text-slate-500"
                        >
                          #{rank}
                        </div>
                      );
                    }
                    return (
                      <div
                        key={w.user_id}
                        className={`rounded-xl p-2 text-center ${
                          rank === 1
                            ? 'palace-podium-1 py-3'
                            : rank === 2
                            ? 'palace-podium-2'
                            : 'palace-podium-3'
                        }`}
                      >
                        <div className="text-sm">{rank === 1 ? '👑' : rank === 2 ? '🥈' : '🥉'}</div>
                        <p className="text-[11px] font-extrabold text-white truncate">
                          {w.country_flag || '🇦🇿'} {w.user_name}
                        </p>
                        <p className="text-[10px] text-amber-200 font-bold">
                          {w.wins} qələbə · {w.points}x
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Multiplayer Quick / Room Code Controls */}
            <div className="rounded-2xl bg-black/35 border border-white/10 p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startGame('ludo', 'FAST' + Math.floor(Math.random() * 90 + 10), 'Sürətli rəqib axtarılır...')}
                  className="min-h-[38px] rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                >
                  ⚡ Sürətli rəqib tap
                </button>
                <button
                  type="button"
                  onClick={() => startGame('uno', undefined, 'Yeni otaq yaradıldı!')}
                  className="min-h-[38px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                >
                  ➕ Otaq yarat (kodla)
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Otaq kodu (məs. A1B2C3)"
                  className="flex-1 min-h-[36px] rounded-xl bg-white/8 border border-white/15 px-3 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = joinCodeInput.trim();
                    if (!clean) return;
                    startGame('ludo', clean, `#${clean} otağına qoşuldunuz`);
                  }}
                  className="px-3 min-h-[36px] rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-extrabold cursor-pointer"
                >
                  Qoşul
                </button>
              </div>
            </div>

            {/* Colorful Round Icon Game Cards */}
            <div className="grid grid-cols-1 gap-2.5">
              {games.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => startGame(g.id)}
                  className="game-hub-card w-full p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:border-amber-400/70"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-12 h-12 rounded-full bg-gradient-to-br ${
                        (g as { color?: string }).color || 'from-amber-400 to-purple-500'
                      } flex items-center justify-center text-2xl shrink-0 shadow-lg`}
                    >
                      {g.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-white truncate">{g.name}</p>
                      <p className="text-[11px] text-slate-300 line-clamp-1">{g.description}</p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-extrabold shrink-0">
                    Oyna
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-black/40 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-amber-200 truncate">
                  {games.find((g) => g.id === session.gameId)?.emoji}{' '}
                  {games.find((g) => g.id === session.gameId)?.name} · #{session.roomCode}
                </p>
                <p className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  <span>Aktiv: {onlinePlayers.join(', ')}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSession(null)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer shrink-0"
              >
                Geri
              </button>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-[11px] text-amber-100">
              {session.lastMove}
            </div>

            {/* LUDO 15x15 Board */}
            {session.gameId === 'ludo' && (
              <div className="flex flex-col items-center gap-3">
                <div className="ludo-board-grid">
                  {ludoBoardCells.map(({ r, c, key }) => {
                    let bg = 'bg-slate-100 border-[0.5px] border-slate-300/60';
                    if (r < 6 && c < 6) bg = 'bg-rose-500';
                    else if (r < 6 && c > 8) bg = 'bg-emerald-500';
                    else if (r > 8 && c < 6) bg = 'bg-amber-400';
                    else if (r > 8 && c > 8) bg = 'bg-sky-500';
                    else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) bg = 'bg-gradient-to-br from-amber-300 via-rose-400 to-purple-500';
                    else if (r === 7 && c >= 1 && c <= 5) bg = 'bg-rose-200';
                    else if (c === 7 && r >= 1 && r <= 5) bg = 'bg-emerald-200';
                    else if (c === 7 && r >= 9 && r <= 13) bg = 'bg-amber-200';
                    else if (r === 7 && c >= 9 && c <= 13) bg = 'bg-sky-200';

                    const isStar = LUDO_SAFE_STARS.has(key);
                    const hasToken =
                      (r === 7 && c === Math.min(5, Math.max(1, Math.floor(ludoTokens.red / 4) + 1)) && ludoTokens.red > 0) ||
                      (c === 7 && r === Math.min(5, Math.max(1, Math.floor(ludoTokens.green / 4) + 1)) && ludoTokens.green > 0);

                    return (
                      <div key={key} className={`flex items-center justify-center text-[8px] ${bg}`}>
                        {hasToken ? (
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-950 border border-white shadow" />
                        ) : isStar ? (
                          <span className="text-amber-600 font-black">★</span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <div className="w-full grid grid-cols-4 gap-1 text-[10px] font-bold text-center">
                  <div className="rounded-lg bg-rose-500/25 border border-rose-400/40 py-1">🔴 {ludoTokens.red}/20</div>
                  <div className="rounded-lg bg-emerald-500/25 border border-emerald-400/40 py-1">🟢 {ludoTokens.green}/20</div>
                  <div className="rounded-lg bg-amber-400/25 border border-amber-300/40 py-1">🟡 {ludoTokens.yellow}/20</div>
                  <div className="rounded-lg bg-sky-500/25 border border-sky-400/40 py-1">🔵 {ludoTokens.blue}/20</div>
                </div>
                {!session.winner && (
                  <button
                    type="button"
                    onClick={handleRollLudo}
                    disabled={ludoSpinning}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Dices className={`w-5 h-5 ${ludoSpinning ? 'ludo-dice-spinning' : ''}`} />
                    <span>Zər At (Son: {ludoDice} · Növbə: {ludoTurn.toUpperCase()})</span>
                  </button>
                )}
              </div>
            )}

            {/* UNO Visual Fanned Hand */}
            {session.gameId === 'uno' && (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-4">
                  <div className={`w-16 h-24 rounded-xl flex items-center justify-center font-black text-lg text-white uno-card ${getUnoBg(unoTopCard.color)}`}>
                    {unoTopCard.value}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUnoCalled(true);
                      onSyncRoomMessage?.(`🚨 ${currentUserFlag} ${currentUserName}: UNO!`);
                    }}
                    className={`px-4 py-2 rounded-full font-black text-xs border-2 cursor-pointer ${
                      unoCalled
                        ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                        : 'bg-rose-600 border-amber-300 text-white animate-pulse'
                    }`}
                  >
                    UNO!
                  </button>
                </div>
                <div className="flex items-end justify-center pt-2 pb-1 overflow-x-auto">
                  {unoHand.map((card, i) => {
                    const angle = (i - (unoHand.length - 1) / 2) * 8;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => handlePlayUnoCard(card)}
                        style={{ transform: `rotate(${angle}deg)`, marginLeft: i === 0 ? 0 : '-14px' }}
                        className={`uno-card w-14 h-20 text-xs font-black flex items-center justify-center text-white cursor-pointer shrink-0 ${getUnoBg(card.color)}`}
                      >
                        {card.value}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Domino Visual Ivory Tiles */}
            {session.gameId === 'domino' && (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/30 p-3 flex items-center justify-center gap-1.5 overflow-x-auto">
                  {dominoChain.map((tile) => (
                    <div key={tile.id} className="domino-tile px-1.5 py-1 flex items-center gap-1 shrink-0">
                      <DominoPips value={tile.left} />
                      <span className="w-px h-5 bg-slate-500/60" />
                      <DominoPips value={tile.right} />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 justify-center">
                  {dominoHand.map((tile) => (
                    <div key={tile.id} className="flex flex-col items-center gap-1">
                      <div className="domino-tile px-1.5 py-1 flex items-center gap-1">
                        <DominoPips value={tile.left} />
                        <span className="w-px h-5 bg-slate-500/60" />
                        <DominoPips value={tile.right} />
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => handlePlaceDomino(tile, 'left')}
                          className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-[9px] font-bold cursor-pointer"
                        >
                          ← Sol
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlaceDomino(tile, 'right')}
                          className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-[9px] font-bold cursor-pointer"
                        >
                          Sağ →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {session.winner && (
              <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/45 px-3 py-3 text-center space-y-2">
                <p className="text-sm font-extrabold text-emerald-300 flex items-center justify-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>Qalib: {currentUserFlag} {session.winner}!</span>
                </p>
                <button
                  type="button"
                  onClick={() => startGame(session.gameId)}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Yenidən Oyna
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  rewardCoins: number;
}

const FALLBACK_QUIZ: QuizQuestionItem[] = [
  {
    id: 'q1',
    question: 'Azərbaycanın paytaxtı hansı şəhərdir?',
    options: ['Bakı', 'Gəncə', 'Şəki', 'Naxçıvan'],
    correctIndex: 0,
    rewardCoins: 10,
  },
  {
    id: 'q2',
    question: 'Su molekulunun kimyəvi formulu hansıdır?',
    options: ['CO2', 'O2', 'H2O', 'NaCl'],
    correctIndex: 2,
    rewardCoins: 10,
  },
];

interface QuizModalProps {
  isOpen: boolean;
  userId: string;
  userName?: string;
  countryFlag?: string;
  onClose: () => void;
  onRewardClaimed?: (newCoins?: number, added?: number) => void;
  onNotify?: (msg: string, type?: 'success' | 'info') => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  isOpen,
  userId,
  userName = 'İstifadəçi',
  countryFlag = '🇦🇿',
  onClose,
  onRewardClaimed,
  onNotify,
}) => {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const liveTools = (
    window as unknown as {
      PulTokLiveTools?: { quizQuestions?: QuizQuestionItem[] };
    }
  ).PulTokLiveTools;
  const questions =
    Array.isArray(liveTools?.quizQuestions) && liveTools.quizQuestions.length > 0
      ? liveTools.quizQuestions
      : FALLBACK_QUIZ;
  const currentQ = questions[questionIndex % questions.length];

  const handleSelectOption = async (idx: number) => {
    if (selectedIndex !== null || submitting) return;
    setSelectedIndex(idx);
    if (idx !== currentQ.correctIndex) {
      setFeedback(`Yanlış cavab! Doğru cavab: ${currentQ.options[currentQ.correctIndex]}`);
      return;
    }

    setSubmitting(true);
    try {
      // Balance update strictly via Supabase RPC (claim_quiz_reward)
      const res = await syncClaimQuizRewardRpc(userId, 10, currentQ.rewardCoins);
      if (res.ok) {
        setFeedback(`Təbriklər! +${res.added ?? currentQ.rewardCoins} Sikkə əlavə olundu.`);
        onRewardClaimed?.(res.coins, res.added);
        onNotify?.(`Bilik Viktorinası: +${res.added ?? currentQ.rewardCoins} Sikkə qazandınız!`, 'success');
        try {
          if (isSupabaseConfigured && supabase) {
            void supabase
              .from('quiz_results')
              .insert({
                user_id: userId,
                user_name: userName,
                country_flag: countryFlag,
                correct_answers: 1,
                points: 10,
              })
              .then(
                () => {},
                () => {}
              );
          }
        } catch {
          // ignore if optional table missing
        }
      } else {
        setFeedback('Doğru cavab! (Mükafat yoxlanışı server tərəfindən tamamlanmadı)');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    setSelectedIndex(null);
    setFeedback(null);
    setQuestionIndex((prev) => (prev + 1) % questions.length);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bilik Viktorinası"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#1B1233] to-[#0D0A18] text-white p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-violet-500/20 border border-violet-400/40 text-amber-300 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold">Bilik Viktorinası</h3>
              <p className="text-[11px] text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Doğru cavab: +{currentQ.rewardCoins} Sikkə (Server RPC)</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-3">
          <p className="text-sm font-bold text-white leading-snug">{currentQ.question}</p>
          <div className="grid grid-cols-1 gap-2">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedIndex === idx;
              const isCorrect = idx === currentQ.correctIndex;
              const showOutcome = selectedIndex !== null;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitting || selectedIndex !== null}
                  onClick={() => void handleSelectOption(idx)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    showOutcome && isCorrect
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : showOutcome && isSelected && !isCorrect
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                      : 'bg-white/5 border-white/10 hover:border-amber-400/50 text-slate-100'
                  }`}
                >
                  <span>{opt}</span>
                  {showOutcome && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {submitting && (
          <div className="flex items-center justify-center gap-2 text-xs text-amber-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Mükafat təsdiqlənir...</span>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl bg-white/8 border border-white/15 px-3 py-2.5 text-xs text-amber-100 flex items-center justify-between gap-2">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={handleNext}
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-[11px] shrink-0 cursor-pointer"
            >
              Növbəti
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
