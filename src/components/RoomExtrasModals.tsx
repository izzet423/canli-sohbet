import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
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
  currentUserAvatarUrl?: string;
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

interface GamePlayer {
  id: string;
  name: string;
  flag: string;
  avatar: string;
  color: LudoColor;
}

type GameId = 'ludo' | 'uno' | 'domino';
type LudoColor = 'red' | 'green' | 'blue' | 'yellow';
type UnoColor = 'red' | 'blue' | 'yellow' | 'green';

interface UnoCard {
  id: string;
  color: UnoColor | 'wild';
  value: string;
}

interface DominoTile {
  id: string;
  left: number;
  right: number;
}

interface LudoTokensState {
  red: number[];
  green: number[];
  blue: number[];
  yellow: number[];
}

interface PulTokGameOnlineApi {
  generateRoomCode?: () => string;
  shuffleArray?: <T>(arr: T[]) => T[];
  getLudoCoord?: (
    color: LudoColor,
    steps: number,
    tokenIdx: number
  ) => { r: number; c: number; finished: boolean; yard: boolean };
  createUnoDeck?: () => UnoCard[];
  canPlayUnoCard?: (card: UnoCard, topCard: UnoCard, activeColor: UnoColor) => boolean;
  createDominoSet?: () => DominoTile[];
  canPlaceDominoTile?: (
    tile: DominoTile,
    leftEnd: number | null,
    rightEnd: number | null
  ) => { left: boolean; right: boolean };
  orientDominoTile?: (
    tile: DominoTile,
    side: 'left' | 'right',
    leftEnd: number | null,
    rightEnd: number | null
  ) => DominoTile;
}

interface LiveGameSnapshot {
  session: RoomGameSession;
  players: GamePlayer[];
  turnSeat: number;
  turnDeadline: number;
  ludoTokens?: LudoTokensState;
  ludoDice?: number;
  ludoRolled?: boolean;
  unoTopCard?: UnoCard;
  unoActiveColor?: UnoColor;
  unoDirection?: 1 | -1;
  unoDeckCount?: number;
  unoHandCounts?: Record<string, number>;
  unoDeck?: UnoCard[];
  dominoChain?: DominoTile[];
  dominoBoneyard?: DominoTile[];
  dominoHandCounts?: Record<string, number>;
}

const FALLBACK_GAMES = [
  {
    id: 'ludo' as const,
    name: 'Ludo Kral',
    emoji: '🎲',
    color: 'from-rose-500 via-amber-400 to-emerald-500',
    themeClass: 'gt-table-wood',
    description: '3D taxta 15x15 lövhə, parlaq şüşə fiqurlar və kubik zər yarışı!',
    playersLabel: '2–4 Oyunçu',
    points: 50,
  },
  {
    id: 'uno' as const,
    name: 'UNO Party',
    emoji: '🃏',
    color: 'from-sky-500 via-violet-500 to-rose-500',
    themeClass: 'gt-table-royal',
    description: 'Qatlı kartlar, neon rəng halqası, rəng çarxı və 3D çevrilmə!',
    playersLabel: '2–4 Oyunçu',
    points: 45,
  },
  {
    id: 'domino' as const,
    name: 'Domino 101',
    emoji: '🀄',
    color: 'from-amber-400 via-emerald-400 to-teal-600',
    themeClass: 'gt-table-emerald',
    description: 'Yaşıl məxmər masa, bürünc pinli 3D fil sümüyü daşlar!',
    playersLabel: '2–4 Oyunçu',
    points: 40,
  },
];

const TURN_DURATION_SEC = 20;
const LUDO_COLORS: LudoColor[] = ['red', 'green', 'blue', 'yellow'];
const LUDO_SAFE_STARS = new Set([
  '6,1',
  '2,6',
  '1,8',
  '6,12',
  '8,13',
  '12,8',
  '13,6',
  '8,2',
]);
const LUDO_COLOR_LABELS: Record<LudoColor, string> = {
  red: 'Qırmızı',
  green: 'Yaşıl',
  blue: 'Mavi',
  yellow: 'Sarı',
};
const UNO_COLOR_LABELS: Record<UnoColor, string> = {
  red: 'Qırmızı',
  blue: 'Mavi',
  yellow: 'Sarı',
  green: 'Yaşıl',
};

const DICE_PIPS_MAP: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DICE_FACE_ROTATION: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(-90deg) rotateY(0deg)',
  4: 'rotateX(90deg) rotateY(0deg)',
  5: 'rotateX(0deg) rotateY(90deg)',
  6: 'rotateX(0deg) rotateY(180deg)',
};

const LUDO_FALLBACK_PATH: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

function getLudoCoordSafe(
  color: LudoColor,
  steps: number,
  tokenIdx: number
): { r: number; c: number; finished: boolean; yard: boolean } {
  const api = (window as unknown as { PulTokGameOnline?: PulTokGameOnlineApi }).PulTokGameOnline;
  if (api?.getLudoCoord) return api.getLudoCoord(color, steps, tokenIdx);
  const yards: Record<LudoColor, [number, number][]> = {
    red: [[2, 2], [2, 3], [3, 2], [3, 3]],
    green: [[2, 11], [2, 12], [3, 11], [3, 12]],
    yellow: [[11, 2], [11, 3], [12, 2], [12, 3]],
    blue: [[11, 11], [11, 12], [12, 11], [12, 12]],
  };
  if (steps <= 0) {
    const slot = yards[color][tokenIdx % 4];
    return { r: slot[0], c: slot[1], finished: false, yard: true };
  }
  if (steps >= 58) return { r: 7, c: 7, finished: true, yard: false };
  if (steps <= 52) {
    const starts: Record<LudoColor, number> = { red: 0, green: 13, blue: 26, yellow: 39 };
    const idx = (starts[color] + steps - 1) % LUDO_FALLBACK_PATH.length;
    return { r: LUDO_FALLBACK_PATH[idx][0], c: LUDO_FALLBACK_PATH[idx][1], finished: false, yard: false };
  }
  const stretch: Record<LudoColor, [number, number][]> = {
    red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
    green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
    blue: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
    yellow: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
  };
  const s = stretch[color][Math.min(5, Math.max(0, steps - 53))];
  return { r: s[0], c: s[1], finished: false, yard: false };
}

function createUnoDeckSafe(): UnoCard[] {
  const api = (window as unknown as { PulTokGameOnline?: PulTokGameOnlineApi }).PulTokGameOnline;
  if (api?.createUnoDeck) return api.createUnoDeck();
  const colors: UnoColor[] = ['red', 'blue', 'yellow', 'green'];
  const values = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '+2', 'Skip', 'Reverse'];
  const deck: UnoCard[] = [];
  for (const c of colors) {
    for (const v of values) {
      deck.push({ id: `${c}_${v}_${Math.random().toString(36).slice(2, 6)}`, color: c, value: v });
    }
  }
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `wild_${i}_${Math.random().toString(36).slice(2, 5)}`, color: 'wild', value: 'Wild' });
    deck.push({ id: `w4_${i}_${Math.random().toString(36).slice(2, 5)}`, color: 'wild', value: '+4' });
  }
  return deck.sort(() => Math.random() - 0.5);
}

function canPlayUnoSafe(card: UnoCard, topCard: UnoCard, activeColor: UnoColor): boolean {
  const api = (window as unknown as { PulTokGameOnline?: PulTokGameOnlineApi }).PulTokGameOnline;
  if (api?.canPlayUnoCard) return api.canPlayUnoCard(card, topCard, activeColor);
  if (card.color === 'wild') return true;
  return card.color === activeColor || card.value === topCard.value;
}

function createDominoSetSafe(): DominoTile[] {
  const api = (window as unknown as { PulTokGameOnline?: PulTokGameOnlineApi }).PulTokGameOnline;
  if (api?.createDominoSet) return api.createDominoSet();
  const set: DominoTile[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      set.push({ id: `${a}_${b}`, left: a, right: b });
    }
  }
  return set.sort(() => Math.random() - 0.5);
}

function canPlaceDominoSafe(
  tile: DominoTile,
  leftEnd: number | null,
  rightEnd: number | null
): { left: boolean; right: boolean } {
  const api = (window as unknown as { PulTokGameOnline?: PulTokGameOnlineApi }).PulTokGameOnline;
  if (api?.canPlaceDominoTile) return api.canPlaceDominoTile(tile, leftEnd, rightEnd);
  if (leftEnd === null || rightEnd === null) return { left: true, right: true };
  return {
    left: tile.left === leftEnd || tile.right === leftEnd,
    right: tile.left === rightEnd || tile.right === rightEnd,
  };
}

function orientDominoSafe(
  tile: DominoTile,
  side: 'left' | 'right',
  leftEnd: number | null,
  rightEnd: number | null
): DominoTile {
  const api = (window as unknown as { PulTokGameOnline?: PulTokGameOnlineApi }).PulTokGameOnline;
  if (api?.orientDominoTile) return api.orientDominoTile(tile, side, leftEnd, rightEnd);
  if (side === 'left' && leftEnd !== null) {
    return tile.right === leftEnd ? tile : { id: tile.id, left: tile.right, right: tile.left };
  }
  if (side === 'right' && rightEnd !== null) {
    return tile.left === rightEnd ? tile : { id: tile.id, left: tile.right, right: tile.left };
  }
  return tile;
}

function saveGameWinnerSafely(payload: {
  userId: string;
  userName: string;
  gameId: GameId;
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

const DominoPips: React.FC<{ value: number }> = ({ value }) => {
  const active = DICE_PIPS_MAP[value] || [];
  return (
    <div className="grid grid-cols-3 grid-rows-3 w-5 h-5 gap-[1px] p-[1px]">
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={active.includes(idx) ? 'domino-pip-inset' : 'w-[5px] h-[5px]'}
        />
      ))}
    </div>
  );
};

const DominoTileView: React.FC<{ tile: DominoTile; className?: string }> = ({
  tile,
  className = '',
}) => (
  <div className={`domino-tile-3d px-1.5 py-1 flex items-center shrink-0 ${className}`}>
    <DominoPips value={tile.left} />
    <span className="domino-divider h-5">
      <span className="domino-pin" />
    </span>
    <DominoPips value={tile.right} />
  </div>
);

const LudoDiceCube3D: React.FC<{ value: number; spinning: boolean }> = ({
  value,
  spinning,
}) => {
  const faces = [1, 2, 3, 4, 5, 6];
  return (
    <div className="ludo-dice-scene" aria-label={`Zər: ${value}`}>
      <div
        className={`ludo-dice-cube ${spinning ? 'ludo-dice-spinning' : ''}`}
        style={{
          transform: spinning ? undefined : DICE_FACE_ROTATION[value] || DICE_FACE_ROTATION[1],
        }}
      >
        {faces.map((face) => {
          const pips = DICE_PIPS_MAP[face] || [];
          return (
            <div key={face} className={`ludo-dice-face ludo-face-${face}`}>
              {Array.from({ length: 9 }).map((_, idx) => (
                <span
                  key={idx}
                  className={
                    pips.includes(idx)
                      ? `ludo-dice-pip ${face === 1 ? 'ludo-dice-pip-red' : ''}`
                      : ''
                  }
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const UnoCardFace: React.FC<{ card: UnoCard; size?: 'sm' | 'lg' }> = ({
  card,
  size = 'sm',
}) => {
  const colorClass =
    card.color === 'red'
      ? 'uno-card-red'
      : card.color === 'blue'
      ? 'uno-card-blue'
      : card.color === 'yellow'
      ? 'uno-card-yellow'
      : card.color === 'green'
      ? 'uno-card-green'
      : 'uno-card-wild';

  const displayLabel =
    card.value === 'Skip'
      ? '⊘'
      : card.value === 'Reverse'
      ? '⇄'
      : card.value === 'Wild'
      ? '★'
      : card.value;

  return (
    <div
      className={`uno-card ${colorClass} ${
        size === 'lg' ? 'w-[70px] h-[102px] text-xl' : 'w-[54px] h-[80px] text-sm'
      } flex items-center justify-center select-none`}
    >
      <span className="uno-card-corner top-1 left-1.5">{displayLabel}</span>
      <span className="uno-card-value-center">{displayLabel}</span>
      <span className="uno-card-corner bottom-1 right-1.5 rotate-180">{displayLabel}</span>
    </div>
  );
};

export const GameHubModal: React.FC<GameHubModalProps> = ({
  isOpen,
  roomId,
  currentUserName,
  currentUserId = 'guest',
  currentUserFlag = '🇦🇿',
  currentUserAvatarUrl = '',
  onClose,
  onSyncRoomMessage,
}) => {
  const [selectedLobbyGame, setSelectedLobbyGame] = useState<GameId>('ludo');
  const [session, setSession] = useState<RoomGameSession | null>(null);
  const [players, setPlayers] = useState<GamePlayer[]>([]);
  const [turnSeat, setTurnSeat] = useState(0);
  const [turnDeadline, setTurnDeadline] = useState<number>(Date.now() + TURN_DURATION_SEC * 1000);
  const [turnSecondsLeft, setTurnSecondsLeft] = useState<number>(TURN_DURATION_SEC);
  const [topWinners, setTopWinners] = useState<GameLeaderRow[]>([]);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [realtimeStatus, setRealtimeStatus] = useState<string>('');
  const [isHostOfSession, setIsHostOfSession] = useState(true);

  // Matchmaking queue state
  const [matchmakingActive, setMatchmakingActive] = useState(false);
  const [matchQueuePlayers, setMatchQueuePlayers] = useState<GamePlayer[]>([]);
  const matchChannelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const savedWinnerKeyRef = useRef<string>('');

  // Ludo state (4 tokens per color on real 15x15 board)
  const [ludoDice, setLudoDice] = useState(1);
  const [ludoSpinning, setLudoSpinning] = useState(false);
  const [ludoRolled, setLudoRolled] = useState(false);
  const [ludoTokens, setLudoTokens] = useState<LudoTokensState>({
    red: [0, 0, 0, 0],
    green: [0, 0, 0, 0],
    blue: [0, 0, 0, 0],
    yellow: [0, 0, 0, 0],
  });
  const [ludoHopKey, setLudoHopKey] = useState<string>('');

  // UNO state
  const [unoDeck, setUnoDeck] = useState<UnoCard[]>([]);
  const [unoHand, setUnoHand] = useState<UnoCard[]>([]);
  const [unoTopCard, setUnoTopCard] = useState<UnoCard>({ id: 'top_0', color: 'red', value: '7' });
  const [unoActiveColor, setUnoActiveColor] = useState<UnoColor>('red');
  const [unoDirection, setUnoDirection] = useState<1 | -1>(1);
  const [unoFlipKey, setUnoFlipKey] = useState(0);
  const [unoHandCounts, setUnoHandCounts] = useState<Record<string, number>>({});
  const [unoCalled, setUnoCalled] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [liftedCardId, setLiftedCardId] = useState<string | null>(null);

  // Domino state
  const [dominoHand, setDominoHand] = useState<DominoTile[]>([]);
  const [dominoChain, setDominoChain] = useState<DominoTile[]>([]);
  const [dominoBoneyard, setDominoBoneyard] = useState<DominoTile[]>([]);
  const [dominoHandCounts, setDominoHandCounts] = useState<Record<string, number>>({});
  const [selectedDominoId, setSelectedDominoId] = useState<string | null>(null);
  const [lastDominoPlacedId, setLastDominoPlacedId] = useState<string>('');

  const selfId = currentUserId || currentUserName;

  const selfPlayer: GamePlayer = useMemo(
    () => ({
      id: selfId,
      name: currentUserName,
      flag: currentUserFlag || '🇦🇿',
      avatar: currentUserAvatarUrl || '',
      color: 'red',
    }),
    [selfId, currentUserName, currentUserFlag, currentUserAvatarUrl]
  );

  const snapshotRef = useRef<LiveGameSnapshot | null>(null);
  useEffect(() => {
    if (!session) {
      snapshotRef.current = null;
      return;
    }
    snapshotRef.current = {
      session,
      players,
      turnSeat,
      turnDeadline,
      ludoTokens,
      ludoDice,
      ludoRolled,
      unoTopCard,
      unoActiveColor,
      unoDirection,
      unoDeckCount: unoDeck.length,
      unoHandCounts,
      unoDeck,
      dominoChain,
      dominoBoneyard,
      dominoHandCounts,
    };
  }, [
    session,
    players,
    turnSeat,
    turnDeadline,
    ludoTokens,
    ludoDice,
    ludoRolled,
    unoTopCard,
    unoActiveColor,
    unoDirection,
    unoDeck,
    unoHandCounts,
    dominoChain,
    dominoBoneyard,
    dominoHandCounts,
  ]);

  const stopMatchmaking = useCallback(() => {
    setMatchmakingActive(false);
    setMatchQueuePlayers([]);
    if (matchChannelRef.current) {
      try {
        void supabase?.removeChannel(matchChannelRef.current);
      } catch {
        // ignore cleanup
      }
      matchChannelRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopMatchmaking();
    }
  }, [isOpen, stopMatchmaking]);

  // Load real top-3 game winners from Supabase (fallback localStorage)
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

  const applyRemoteSnapshot = useCallback((p: Partial<LiveGameSnapshot>) => {
    if (p.session) setSession(p.session);
    if (Array.isArray(p.players) && p.players.length > 0) setPlayers(p.players);
    if (typeof p.turnSeat === 'number') setTurnSeat(p.turnSeat);
    if (typeof p.turnDeadline === 'number') setTurnDeadline(p.turnDeadline);
    if (p.ludoTokens) setLudoTokens(p.ludoTokens);
    if (typeof p.ludoDice === 'number') setLudoDice(p.ludoDice);
    if (typeof p.ludoRolled === 'boolean') setLudoRolled(p.ludoRolled);
    if (p.unoTopCard) {
      setUnoTopCard(p.unoTopCard);
      setUnoFlipKey((k) => k + 1);
    }
    if (p.unoActiveColor) setUnoActiveColor(p.unoActiveColor);
    if (p.unoDirection === 1 || p.unoDirection === -1) setUnoDirection(p.unoDirection);
    if (Array.isArray(p.unoDeck)) setUnoDeck(p.unoDeck);
    if (p.unoHandCounts) setUnoHandCounts(p.unoHandCounts);
    if (Array.isArray(p.dominoChain)) setDominoChain(p.dominoChain);
    if (Array.isArray(p.dominoBoneyard)) setDominoBoneyard(p.dominoBoneyard);
    if (p.dominoHandCounts) setDominoHandCounts(p.dominoHandCounts);
  }, []);

  const broadcastState = useCallback((payload: Partial<LiveGameSnapshot>) => {
    try {
      if (channelRef.current) {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'game_state',
          payload,
        });
      }
    } catch {
      // ignore broadcast errors
    }
  }, []);

  const initializeLocalHands = useCallback((gameId: GameId, initialPlayers: GamePlayer[]) => {
    const counts: Record<string, number> = {};
    if (gameId === 'ludo') {
      setLudoTokens({
        red: [0, 0, 0, 0],
        green: [0, 0, 0, 0],
        blue: [0, 0, 0, 0],
        yellow: [0, 0, 0, 0],
      });
      setLudoDice(1);
      setLudoRolled(false);
    } else if (gameId === 'uno') {
      const fullDeck = createUnoDeckSafe();
      const myHand = fullDeck.slice(0, 7);
      const rest = fullDeck.slice(7);
      const startIdx = Math.max(
        0,
        rest.findIndex((c) => c.color !== 'wild')
      );
      const starter = rest.splice(startIdx, 1)[0] || {
        id: `t_${Date.now()}`,
        color: 'red' as UnoColor,
        value: '5',
      };
      initialPlayers.forEach((p) => {
        counts[p.id] = 7;
      });
      setUnoHand(myHand);
      setUnoDeck(rest);
      setUnoTopCard(starter);
      setUnoActiveColor(starter.color === 'wild' ? 'red' : starter.color);
      setUnoDirection(1);
      setUnoCalled(false);
      setPendingWildCard(null);
      setUnoHandCounts(counts);
      return { starter, rest, counts };
    } else {
      const fullSet = createDominoSetSafe();
      const myHand = fullSet.slice(0, 7);
      const starter = fullSet[7] || { id: '3_5', left: 3, right: 5 };
      const boneyard = fullSet.slice(8);
      initialPlayers.forEach((p) => {
        counts[p.id] = 7;
      });
      setDominoHand(myHand);
      setDominoChain([starter]);
      setDominoBoneyard(boneyard);
      setSelectedDominoId(null);
      setDominoHandCounts(counts);
      return { starter, boneyard, counts };
    }
    return null;
  }, []);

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

  const startGame = useCallback(
    (
      gameId: GameId,
      forcedCode?: string,
      modeLabel?: string,
      presetPlayers?: GamePlayer[],
      asHost = true
    ) => {
      try {
        stopMatchmaking();
        const code = (forcedCode || Math.random().toString(36).slice(2, 8)).toUpperCase();
        const assignedPlayers: GamePlayer[] = (presetPlayers && presetPlayers.length > 0
          ? presetPlayers
          : [selfPlayer]
        )
          .slice(0, 4)
          .map((p, idx) => ({ ...p, color: LUDO_COLORS[idx % 4] }));

        savedWinnerKeyRef.current = '';
        setIsHostOfSession(asHost);
        setPlayers(assignedPlayers);
        setTurnSeat(0);
        const deadline = Date.now() + TURN_DURATION_SEC * 1000;
        setTurnDeadline(deadline);
        setTurnSecondsLeft(TURN_DURATION_SEC);

        const initInfo = initializeLocalHands(gameId, assignedPlayers);
        const created: RoomGameSession = {
          id: `gm_${Date.now()}`,
          gameId,
          roomCode: code,
          turnIndex: 0,
          turnPlayer: assignedPlayers[0]?.name || currentUserName,
          lastMove: modeLabel || `Otaq #${code} yaradıldı!`,
          winner: null,
          round: 1,
        };
        setSession(created);
        setRealtimeStatus(`Canlı otaq: #${code}`);
        win.PulTokRoomBridge?.emitRoomEvent?.(roomId, 'game_session', created);

        if (asHost) {
          const gm = games.find((g) => g.id === gameId);
          onSyncRoomMessage?.(
            `${gm?.emoji || '🎮'} ${currentUserFlag} ${currentUserName} "${gm?.name || gameId}" oyununu başlatdı! (Kod: #${code})`
          );
          if (initInfo && gameId === 'uno' && 'starter' in initInfo) {
            broadcastState({
              session: created,
              players: assignedPlayers,
              turnSeat: 0,
              turnDeadline: deadline,
              unoTopCard: initInfo.starter as UnoCard,
              unoActiveColor: ((initInfo.starter as UnoCard).color === 'wild'
                ? 'red'
                : (initInfo.starter as UnoCard).color) as UnoColor,
              unoDeck: initInfo.rest as UnoCard[],
              unoHandCounts: initInfo.counts,
            });
          } else if (initInfo && gameId === 'domino' && 'boneyard' in initInfo) {
            broadcastState({
              session: created,
              players: assignedPlayers,
              turnSeat: 0,
              turnDeadline: deadline,
              dominoChain: [initInfo.starter as DominoTile],
              dominoBoneyard: initInfo.boneyard as DominoTile[],
              dominoHandCounts: initInfo.counts,
            });
          }
        }
      } catch {
        // ignore start error
      }
    },
    [
      broadcastState,
      currentUserFlag,
      currentUserName,
      games,
      initializeLocalHands,
      onSyncRoomMessage,
      roomId,
      selfPlayer,
      stopMatchmaking,
      win.PulTokRoomBridge,
    ]
  );

  // Supabase Realtime room channel (broadcast + presence + late-join state sync)
  useEffect(() => {
    if (!isOpen || !session?.roomCode || !isSupabaseConfigured || !supabase) return;
    try {
      const ch = supabase.channel(`pultok_game_${session.roomCode}`, {
        config: { presence: { key: selfId } },
      });

      ch.on('presence', { event: 'sync' }, () => {
        try {
          const state = ch.presenceState();
          const list: GamePlayer[] = [];
          Object.values(state).forEach((arr) => {
            (arr as Array<Partial<GamePlayer>>).forEach((entry) => {
              if (entry?.id && !list.some((x) => x.id === entry.id)) {
                list.push({
                  id: String(entry.id),
                  name: String(entry.name || 'Oyunçu'),
                  flag: String(entry.flag || '🇦🇿'),
                  avatar: String(entry.avatar || ''),
                  color: LUDO_COLORS[list.length % 4],
                });
              }
            });
          });
          if (list.length > 0) {
            setPlayers((prev) => {
              const merged = [...list].sort((a, b) => a.id.localeCompare(b.id));
              return merged.slice(0, 4).map((p, idx) => ({
                ...p,
                color: prev.find((old) => old.id === p.id)?.color || LUDO_COLORS[idx % 4],
              }));
            });
          }
        } catch {
          // ignore presence parse errors
        }
      });

      ch.on('broadcast', { event: 'game_state' }, ({ payload }) => {
        try {
          if (payload && typeof payload === 'object') {
            applyRemoteSnapshot(payload as Partial<LiveGameSnapshot>);
          }
        } catch {
          // ignore broadcast parse error
        }
      });

      ch.on('broadcast', { event: 'request_state' }, () => {
        if (isHostOfSession && snapshotRef.current) {
          void ch.send({
            type: 'broadcast',
            event: 'game_state',
            payload: snapshotRef.current,
          });
        }
      });

      ch.on('broadcast', { event: 'uno_shout' }, ({ payload }) => {
        const who = (payload as { name?: string })?.name;
        if (who) {
          setSession((prev) => (prev ? { ...prev, lastMove: `🚨 ${who}: UNO!` } : prev));
        }
      });

      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus(`Canlı · #${session.roomCode}`);
          void ch.track({
            id: selfPlayer.id,
            name: selfPlayer.name,
            flag: selfPlayer.flag,
            avatar: selfPlayer.avatar,
          });
          if (!isHostOfSession) {
            void ch.send({ type: 'broadcast', event: 'request_state', payload: { from: selfId } });
          }
        }
      });

      channelRef.current = ch;
      return () => {
        try {
          void supabase?.removeChannel(ch);
        } catch {
          // ignore cleanup
        }
        channelRef.current = null;
      };
    } catch {
      return;
    }
  }, [
    applyRemoteSnapshot,
    isHostOfSession,
    isOpen,
    selfId,
    selfPlayer.avatar,
    selfPlayer.flag,
    selfPlayer.id,
    selfPlayer.name,
    session?.roomCode,
  ]);

  // Quick Matchmaking via shared Supabase Realtime channel (auto-starts at 2-4 real players!)
  const handleStartMatchmaking = () => {
    stopMatchmaking();
    if (!isSupabaseConfigured || !supabase) {
      startGame(selectedLobbyGame, 'FAST' + Math.floor(Math.random() * 900 + 100), 'Oyun başladı (lokal rejim)');
      return;
    }
    setMatchmakingActive(true);
    setRealtimeStatus(`${games.find((g) => g.id === selectedLobbyGame)?.name}: rəqib axtarılır...`);

    const ch = supabase.channel(`pultok_matchmake_${selectedLobbyGame}`, {
      config: { presence: { key: selfId } },
    });

    ch.on('presence', { event: 'sync' }, () => {
      try {
        const state = ch.presenceState();
        const queue: Array<GamePlayer & { joinedAt: number }> = [];
        Object.values(state).forEach((arr) => {
          (arr as Array<Partial<GamePlayer> & { joinedAt?: number }>).forEach((entry) => {
            if (entry?.id && !queue.some((q) => q.id === entry.id)) {
              queue.push({
                id: String(entry.id),
                name: String(entry.name || 'Oyunçu'),
                flag: String(entry.flag || '🇦🇿'),
                avatar: String(entry.avatar || ''),
                color: LUDO_COLORS[queue.length % 4],
                joinedAt: Number(entry.joinedAt || Date.now()),
              });
            }
          });
        });
        queue.sort((a, b) => a.joinedAt - b.joinedAt || a.id.localeCompare(b.id));
        const top4 = queue.slice(0, 4);
        setMatchQueuePlayers(top4);

        // Auto-start when 2 to 4 real players are matched
        if (top4.length >= 2 && top4[0].id === selfId) {
          const matchCode = `M${selectedLobbyGame[0].toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          void ch.send({
            type: 'broadcast',
            event: 'match_found',
            payload: {
              gameId: selectedLobbyGame,
              roomCode: matchCode,
              players: top4,
            },
          });
          startGame(
            selectedLobbyGame,
            matchCode,
            `⚡ ${top4.length} oyunçu tapıldı — oyun başladı!`,
            top4,
            true
          );
        }
      } catch {
        // ignore queue error
      }
    });

    ch.on('broadcast', { event: 'match_found' }, ({ payload }) => {
      try {
        const p = payload as { gameId?: GameId; roomCode?: string; players?: GamePlayer[] };
        if (p?.roomCode && Array.isArray(p.players) && p.players.some((pl) => pl.id === selfId)) {
          startGame(
            p.gameId || selectedLobbyGame,
            p.roomCode,
            `⚡ Canlı rəqib tapıldı! (${p.players.length} oyunçu)`,
            p.players,
            p.players[0]?.id === selfId
          );
        }
      } catch {
        // ignore match error
      }
    });

    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void ch.track({
          id: selfId,
          name: currentUserName,
          flag: currentUserFlag || '🇦🇿',
          avatar: currentUserAvatarUrl || '',
          joinedAt: Date.now(),
        });
      }
    });
    matchChannelRef.current = ch;
  };

  // 20-second Circular Turn Timer
  useEffect(() => {
    if (!isOpen || !session || session.winner) return;
    const interval = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((turnDeadline - Date.now()) / 1000));
      setTurnSecondsLeft(left);
      if (left <= 0 && players.length > 0) {
        const currentSeatPlayer = players[turnSeat % players.length];
        if (currentSeatPlayer?.id === selfId) {
          const nextSeat = (turnSeat + 1) % players.length;
          const nextDeadline = Date.now() + TURN_DURATION_SEC * 1000;
          setTurnSeat(nextSeat);
          setTurnDeadline(nextDeadline);
          setLudoRolled(false);
          const nextSession: RoomGameSession = {
            ...session,
            turnIndex: session.turnIndex + 1,
            turnPlayer: players[nextSeat]?.name || currentUserName,
            lastMove: `⏱ ${currentSeatPlayer.name} vaxtı bitdi — növbə keçdi`,
          };
          setSession(nextSession);
          broadcastState({ session: nextSession, turnSeat: nextSeat, turnDeadline: nextDeadline, ludoRolled: false });
        }
      }
    }, 300);
    return () => window.clearInterval(interval);
  }, [broadcastState, currentUserName, isOpen, players, selfId, session, turnDeadline, turnSeat]);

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

  const activePlayer = players[turnSeat % Math.max(1, players.length)] || selfPlayer;
  const isMyTurn = players.length <= 1 || activePlayer.id === selfId;
  const activeColor: LudoColor = activePlayer.color || 'red';
  const tableThemeClass =
    session?.gameId === 'ludo'
      ? 'gt-table-wood'
      : session?.gameId === 'uno'
      ? 'gt-table-royal'
      : 'gt-table-emerald';

  const recordWinnerOnce = (winnerPlayer: GamePlayer, points: number, gameId: GameId) => {
    const key = `${session?.id || ''}_${winnerPlayer.id}`;
    if (savedWinnerKeyRef.current === key) return;
    savedWinnerKeyRef.current = key;
    saveGameWinnerSafely({
      userId: winnerPlayer.id,
      userName: winnerPlayer.name,
      gameId,
      countryFlag: winnerPlayer.flag,
      points,
    });
    onSyncRoomMessage?.(`🏆 ${winnerPlayer.flag} ${winnerPlayer.name} qalib oldu! (+${points} xal)`);
  };

  /* -------------------- LUDO ACTIONS -------------------- */
  const canMoveLudoPawn = (color: LudoColor, tokenIdx: number, dice: number) => {
    const pos = ludoTokens[color][tokenIdx];
    if (pos >= 58) return false;
    if (pos === 0) return dice === 6;
    return pos + dice <= 58;
  };

  const executeLudoMove = (color: LudoColor, tokenIdx: number, dice: number) => {
    if (!session || session.winner) return;
    const prevPos = ludoTokens[color][tokenIdx];
    const nextPos = prevPos === 0 ? 1 : prevPos + dice;
    if (nextPos > 58) return;

    const updated: LudoTokensState = {
      red: [...ludoTokens.red],
      green: [...ludoTokens.green],
      blue: [...ludoTokens.blue],
      yellow: [...ludoTokens.yellow],
    };
    updated[color][tokenIdx] = nextPos;
    setLudoHopKey(`${color}_${tokenIdx}_${Date.now()}`);

    // Capture check on outer perimeter (non-star safe cells)
    let capturedMsg = '';
    if (nextPos >= 1 && nextPos <= 52) {
      const landed = getLudoCoordSafe(color, nextPos, tokenIdx);
      const cellKey = `${landed.r},${landed.c}`;
      if (!LUDO_SAFE_STARS.has(cellKey)) {
        for (const other of LUDO_COLORS) {
          if (other === color) continue;
          for (let i = 0; i < 4; i++) {
            const oPos = updated[other][i];
            if (oPos >= 1 && oPos <= 52) {
              const oc = getLudoCoordSafe(other, oPos, i);
              if (oc.r === landed.r && oc.c === landed.c) {
                updated[other][i] = 0;
                capturedMsg = ` · ${LUDO_COLOR_LABELS[other]} fiquru evə qayıtdı!`;
              }
            }
          }
        }
      }
    }

    const won = updated[color].every((p) => p >= 58);
    const keepTurn = dice === 6 && !won;
    const nextSeat = keepTurn ? turnSeat : (turnSeat + 1) % Math.max(1, players.length);
    const nextDeadline = Date.now() + TURN_DURATION_SEC * 1000;
    const nextPlayer = players[nextSeat % Math.max(1, players.length)] || selfPlayer;

    setLudoTokens(updated);
    setLudoRolled(false);
    setTurnSeat(nextSeat);
    setTurnDeadline(nextDeadline);

    const nextSession: RoomGameSession = {
      ...session,
      round: session.round + 1,
      turnIndex: session.turnIndex + 1,
      turnPlayer: nextPlayer.name,
      lastMove: `${activePlayer.flag} ${activePlayer.name} (${LUDO_COLOR_LABELS[color]}) zər ${dice} ilə fiqurunu irəlilətdi${capturedMsg}${keepTurn ? ' · Təkrar zər!' : ''}`,
      winner: won ? activePlayer.name : null,
    };
    setSession(nextSession);
    broadcastState({
      session: nextSession,
      ludoTokens: updated,
      ludoDice: dice,
      ludoRolled: false,
      turnSeat: nextSeat,
      turnDeadline: nextDeadline,
    });
    if (won) recordWinnerOnce(activePlayer, 50, 'ludo');
  };

  const handleRollLudoDice = () => {
    if (!session || session.winner || ludoSpinning || ludoRolled || !isMyTurn) return;
    setLudoSpinning(true);
    const rolled = Math.floor(Math.random() * 6) + 1;

    window.setTimeout(() => {
      setLudoSpinning(false);
      setLudoDice(rolled);
      const movable = [0, 1, 2, 3].filter((i) => canMoveLudoPawn(activeColor, i, rolled));
      const deadline = Date.now() + TURN_DURATION_SEC * 1000;

      if (movable.length === 0) {
        const nextSeat = (turnSeat + 1) % Math.max(1, players.length);
        const nextPlayer = players[nextSeat % Math.max(1, players.length)] || selfPlayer;
        const nextSession: RoomGameSession = {
          ...session,
          round: session.round + 1,
          turnIndex: session.turnIndex + 1,
          turnPlayer: nextPlayer.name,
          lastMove: `🎲 ${activePlayer.flag} ${activePlayer.name}: ${rolled} düşdü — gediş yoxdur`,
        };
        setLudoRolled(false);
        setTurnSeat(nextSeat);
        setTurnDeadline(deadline);
        setSession(nextSession);
        broadcastState({
          session: nextSession,
          ludoDice: rolled,
          ludoRolled: false,
          turnSeat: nextSeat,
          turnDeadline: deadline,
        });
      } else if (movable.length === 1) {
        executeLudoMove(activeColor, movable[0], rolled);
      } else {
        setLudoRolled(true);
        setTurnDeadline(deadline);
        const nextSession: RoomGameSession = {
          ...session,
          lastMove: `🎲 ${activePlayer.flag} ${activePlayer.name}: ${rolled} düşdü — parlayan fiqurunu seç!`,
        };
        setSession(nextSession);
        broadcastState({
          session: nextSession,
          ludoDice: rolled,
          ludoRolled: true,
          turnDeadline: deadline,
        });
      }
    }, 520);
  };

  /* -------------------- UNO ACTIONS -------------------- */
  const finishUnoPlay = (card: UnoCard, chosenColor: UnoColor) => {
    if (!session || session.winner) return;
    const remaining = unoHand.filter((c) => c.id !== card.id);
    const nextDir: 1 | -1 = card.value === 'Reverse' ? (unoDirection === 1 ? -1 : 1) : unoDirection;
    const skipStep = card.value === 'Skip' || card.value === '+2' || card.value === '+4' ? 2 : 1;
    const countPlayers = Math.max(1, players.length);
    const nextSeat = ((turnSeat + nextDir * skipStep) % countPlayers + countPlayers) % countPlayers;
    const nextPlayer = players[nextSeat] || selfPlayer;
    const nextCounts = { ...unoHandCounts, [selfId]: remaining.length };
    const won = remaining.length === 0;
    const nextDeadline = Date.now() + TURN_DURATION_SEC * 1000;

    setUnoHand(remaining);
    setUnoTopCard(card);
    setUnoActiveColor(chosenColor);
    setUnoDirection(nextDir);
    setUnoFlipKey((k) => k + 1);
    setUnoHandCounts(nextCounts);
    setPendingWildCard(null);
    setLiftedCardId(null);
    setTurnSeat(nextSeat);
    setTurnDeadline(nextDeadline);

    const nextSession: RoomGameSession = {
      ...session,
      round: session.round + 1,
      turnIndex: session.turnIndex + 1,
      turnPlayer: nextPlayer.name,
      lastMove: `${selfPlayer.flag} ${selfPlayer.name} → ${UNO_COLOR_LABELS[chosenColor]} ${card.value}${remaining.length === 1 && unoCalled ? ' · UNO!' : ''}`,
      winner: won ? selfPlayer.name : null,
    };
    setSession(nextSession);
    broadcastState({
      session: nextSession,
      unoTopCard: card,
      unoActiveColor: chosenColor,
      unoDirection: nextDir,
      unoHandCounts: nextCounts,
      turnSeat: nextSeat,
      turnDeadline: nextDeadline,
    });
    if (won) recordWinnerOnce(selfPlayer, 45, 'uno');
  };

  const handleUnoCardTap = (card: UnoCard) => {
    if (!session || session.winner || !isMyTurn) return;
    if (!canPlayUnoSafe(card, unoTopCard, unoActiveColor)) return;
    if (card.color === 'wild') {
      setPendingWildCard(card);
      return;
    }
    if (liftedCardId !== card.id) {
      setLiftedCardId(card.id);
      window.setTimeout(() => {
        finishUnoPlay(card, card.color as UnoColor);
      }, 150);
      return;
    }
    finishUnoPlay(card, card.color);
  };

  const handleDrawUnoCard = () => {
    if (!session || session.winner || !isMyTurn) return;
    const pool = unoDeck.length > 0 ? unoDeck : createUnoDeckSafe();
    const drawn = pool[0];
    const rest = pool.slice(1);
    const nextHand = [...unoHand, drawn];
    const nextCounts = { ...unoHandCounts, [selfId]: nextHand.length };
    const nextSeat = (turnSeat + unoDirection + Math.max(1, players.length)) % Math.max(1, players.length);
    const nextDeadline = Date.now() + TURN_DURATION_SEC * 1000;

    setUnoDeck(rest);
    setUnoHand(nextHand);
    setUnoHandCounts(nextCounts);
    setTurnSeat(nextSeat);
    setTurnDeadline(nextDeadline);
    const nextSession: RoomGameSession = {
      ...session,
      turnIndex: session.turnIndex + 1,
      turnPlayer: players[nextSeat]?.name || selfPlayer.name,
      lastMove: `${selfPlayer.flag} ${selfPlayer.name} dəstədən 1 kart çəkdi`,
    };
    setSession(nextSession);
    broadcastState({
      session: nextSession,
      unoDeck: rest,
      unoHandCounts: nextCounts,
      turnSeat: nextSeat,
      turnDeadline: nextDeadline,
    });
  };

  /* -------------------- DOMINO ACTIONS -------------------- */
  const leftEnd = dominoChain.length > 0 ? dominoChain[0].left : null;
  const rightEnd = dominoChain.length > 0 ? dominoChain[dominoChain.length - 1].right : null;
  const selectedDomino = dominoHand.find((t) => t.id === selectedDominoId) || null;
  const selectedMatch = selectedDomino
    ? canPlaceDominoSafe(selectedDomino, leftEnd, rightEnd)
    : { left: false, right: false };

  const handlePlaceDominoTile = (tile: DominoTile, side: 'left' | 'right') => {
    if (!session || session.winner || !isMyTurn) return;
    const match = canPlaceDominoSafe(tile, leftEnd, rightEnd);
    if (!match[side]) return;

    const oriented = orientDominoSafe(tile, side, leftEnd, rightEnd);
    const remaining = dominoHand.filter((t) => t.id !== tile.id);
    const nextChain = side === 'left' ? [oriented, ...dominoChain] : [...dominoChain, oriented];
    const nextCounts = { ...dominoHandCounts, [selfId]: remaining.length };
    const nextSeat = (turnSeat + 1) % Math.max(1, players.length);
    const nextDeadline = Date.now() + TURN_DURATION_SEC * 1000;
    const won = remaining.length === 0;

    setDominoHand(remaining);
    setDominoChain(nextChain);
    setDominoHandCounts(nextCounts);
    setSelectedDominoId(null);
    setLastDominoPlacedId(oriented.id);
    setTurnSeat(nextSeat);
    setTurnDeadline(nextDeadline);

    const nextSession: RoomGameSession = {
      ...session,
      round: session.round + 1,
      turnIndex: session.turnIndex + 1,
      turnPlayer: players[nextSeat]?.name || selfPlayer.name,
      lastMove: `${selfPlayer.flag} ${selfPlayer.name} ${side === 'left' ? 'sol' : 'sağ'} uca [${oriented.left}|${oriented.right}] qoydu`,
      winner: won ? selfPlayer.name : null,
    };
    setSession(nextSession);
    broadcastState({
      session: nextSession,
      dominoChain: nextChain,
      dominoHandCounts: nextCounts,
      turnSeat: nextSeat,
      turnDeadline: nextDeadline,
    });
    if (won) recordWinnerOnce(selfPlayer, 40, 'domino');
  };

  const handleDrawDomino = () => {
    if (!session || session.winner || !isMyTurn) return;
    if (dominoBoneyard.length === 0) {
      const nextSeat = (turnSeat + 1) % Math.max(1, players.length);
      const nextDeadline = Date.now() + TURN_DURATION_SEC * 1000;
      setTurnSeat(nextSeat);
      setTurnDeadline(nextDeadline);
      const nextSession: RoomGameSession = {
        ...session,
        turnIndex: session.turnIndex + 1,
        turnPlayer: players[nextSeat]?.name || selfPlayer.name,
        lastMove: `${selfPlayer.flag} ${selfPlayer.name} pas verdi (daş yoxdur)`,
      };
      setSession(nextSession);
      broadcastState({ session: nextSession, turnSeat: nextSeat, turnDeadline: nextDeadline });
      return;
    }
    const [drawn, ...rest] = dominoBoneyard;
    const nextHand = [...dominoHand, drawn];
    const nextCounts = { ...dominoHandCounts, [selfId]: nextHand.length };
    setDominoHand(nextHand);
    setDominoBoneyard(rest);
    setDominoHandCounts(nextCounts);
    broadcastState({ dominoBoneyard: rest, dominoHandCounts: nextCounts });
  };

  const getPlayerRemainingLabel = (p: GamePlayer) => {
    if (!session) return '';
    if (session.gameId === 'ludo') {
      const done = (ludoTokens[p.color] || []).filter((s) => s >= 58).length;
      return `${done}/4 evdə`;
    }
    if (session.gameId === 'uno') {
      const cnt = p.id === selfId ? unoHand.length : unoHandCounts[p.id] ?? 7;
      return `${cnt} kart`;
    }
    const cnt = p.id === selfId ? dominoHand.length : dominoHandCounts[p.id] ?? 7;
    return `${cnt} daş`;
  };

  const myLevel = Math.max(
    1,
    Math.min(
      99,
      1 + Math.floor((topWinners.find((w) => w.user_id === selfId)?.points || 0) / 100)
    )
  );

  // Build map of Ludo pawns per board cell
  const ludoPawnsByCell = new Map<string, Array<{ color: LudoColor; idx: number; selectable: boolean; pos: number }>>();
  if (session?.gameId === 'ludo') {
    for (const color of LUDO_COLORS) {
      const arr = ludoTokens[color] || [0, 0, 0, 0];
      arr.forEach((steps, idx) => {
        if (steps >= 58) return;
        const coord = getLudoCoordSafe(color, steps, idx);
        const key = `${coord.r},${coord.c}`;
        const list = ludoPawnsByCell.get(key) || [];
        list.push({
          color,
          idx,
          pos: steps,
          selectable:
            !session.winner &&
            isMyTurn &&
            ludoRolled &&
            color === activeColor &&
            canMoveLudoPawn(color, idx, ludoDice),
        });
        ludoPawnsByCell.set(key, list);
      });
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/84 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Mərkəzi"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl border border-amber-400/45 bg-gradient-to-b from-[#171128] to-[#080912] text-white p-3.5 sm:p-5 space-y-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] max-h-[94dvh] overflow-y-auto overscroll-contain"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-emerald-500 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-extrabold truncate">Oyun Mərkəzi</h3>
              <p className="text-[11px] text-amber-200/85 truncate">
                {realtimeStatus || 'Ludo Kral · UNO Party · Domino 101'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopMatchmaking();
              onClose();
            }}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!session ? (
          <div className="space-y-3.5">
            {/* Top-3 Podium */}
            <div className="rounded-2xl gt-table-surface gt-table-royal p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span className="text-xs font-extrabold text-amber-200">
                    Top-3 Oyun Qalibləri
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-black/45 border border-amber-300/40 text-[10px] font-extrabold text-amber-200">
                  Səviyyə {myLevel} · {currentUserFlag} {currentUserName}
                </span>
              </div>
              {topWinners.length === 0 ? (
                <p className="text-[11px] text-slate-300/80 text-center py-1.5">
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
                          className="rounded-xl bg-white/5 border border-white/10 p-2 text-center text-[10px] text-slate-400"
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
                            ? 'palace-podium-1 py-2.5'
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

            {/* Game Selector Cards */}
            <div className="grid grid-cols-1 gap-2">
              {games.map((g) => {
                const isSelected = selectedLobbyGame === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedLobbyGame(g.id)}
                    className={`game-hub-card w-full p-3 text-left flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected ? '!border-amber-300 ring-1 ring-amber-300/60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-11 h-11 rounded-full bg-gradient-to-br ${
                          (g as { color?: string }).color || 'from-amber-400 to-purple-500'
                        } flex items-center justify-center text-2xl shrink-0 shadow-lg border border-white/30`}
                      >
                        {g.emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-white truncate">{g.name}</p>
                        <p className="text-[11px] text-slate-300 line-clamp-1">{g.description}</p>
                      </div>
                    </div>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        startGame(g.id);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 text-[11px] font-extrabold shrink-0 shadow"
                    >
                      Oyna
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Live Multiplayer Matchmaking & Room Code Bar */}
            <div className="rounded-2xl gt-table-surface gt-table-emerald p-3 space-y-2.5">
              {matchmakingActive ? (
                <div className="space-y-2 text-center">
                  <div className="flex items-center justify-center gap-2 text-xs font-extrabold text-amber-200">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                    <span>
                      Rəqib axtarılır ({matchQueuePlayers.length || 1}/4 oyunçu)...
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {matchQueuePlayers.map((p) => (
                      <span
                        key={p.id}
                        className="px-2 py-0.5 rounded-full bg-black/50 border border-amber-300/40 text-[10px] font-bold"
                      >
                        {p.flag} {p.name}
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startGame(selectedLobbyGame, undefined, 'Masa dərhal başladı!')}
                      className="flex-1 min-h-[36px] rounded-xl bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                    >
                      İndi başla
                    </button>
                    <button
                      type="button"
                      onClick={stopMatchmaking}
                      className="px-4 min-h-[36px] rounded-xl bg-black/55 border border-white/20 text-[11px] font-bold cursor-pointer"
                    >
                      Ləğv et
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleStartMatchmaking}
                      className="min-h-[40px] rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 text-[11px] font-extrabold cursor-pointer shadow-lg"
                    >
                      ⚡ Sürətli rəqib tap
                    </button>
                    <button
                      type="button"
                      onClick={() => startGame(selectedLobbyGame, undefined, 'Yeni canlı otaq yaradıldı!')}
                      className="min-h-[40px] rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 text-[11px] font-extrabold cursor-pointer shadow-lg"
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
                      className="flex-1 min-h-[38px] rounded-xl bg-black/45 border border-amber-300/25 px-3 text-xs text-white focus:outline-none focus:border-amber-300"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = joinCodeInput.trim().toUpperCase();
                        if (!clean) return;
                        startGame(selectedLobbyGame, clean, `#${clean} otağına qoşuldunuz`, [selfPlayer], false);
                      }}
                      className="px-4 min-h-[38px] rounded-xl bg-purple-600 hover:bg-purple-500 border border-purple-300/40 text-xs font-extrabold cursor-pointer"
                    >
                      Qoşul
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          /* ACTIVE VELVET TABLETOP */
          <div className={`gt-table-surface ${tableThemeClass} p-3 sm:p-4 space-y-3`}>
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-amber-200 truncate">
                  {games.find((g) => g.id === session.gameId)?.emoji}{' '}
                  {games.find((g) => g.id === session.gameId)?.name} · #{session.roomCode}
                </p>
                <p className="text-[10px] text-amber-100/80 flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  <span>{players.length} oyunçu masada · Növbə: {turnSecondsLeft}s</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  setPendingWildCard(null);
                  setSelectedDominoId(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-black/50 hover:bg-black/70 border border-white/15 text-[11px] font-bold cursor-pointer shrink-0"
              >
                Geri
              </button>
            </div>

            {/* Player Seats Around Table with 20s Circular Countdown Ring */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {players.map((p, idx) => {
                const isTurn = idx === turnSeat % Math.max(1, players.length) && !session.winner;
                const pct = isTurn ? Math.max(0, Math.min(100, (turnSecondsLeft / TURN_DURATION_SEC) * 100)) : 0;
                const ringStyle = isTurn
                  ? {
                      background: `conic-gradient(${
                        turnSecondsLeft <= 5 ? '#f43f5e' : '#fbbf24'
                      } ${pct * 3.6}deg, rgba(255,255,255,0.16) 0deg)`,
                    }
                  : { background: 'rgba(255,255,255,0.18)' };
                return (
                  <div key={p.id} className={`gt-seat ${isTurn ? 'gt-seat-active' : ''}`}>
                    <div className="gt-seat-timer-ring" style={ringStyle}>
                      <div className="gt-seat-avatar">
                        {p.avatar ? (
                          <img src={p.avatar} alt={p.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          <span>{(p.name || 'O').slice(0, 1).toUpperCase()}</span>
                        )}
                      </div>
                      {isTurn && (
                        <span className="absolute -bottom-1.5 px-1 rounded-full bg-amber-300 text-slate-950 text-[8px] font-black leading-tight">
                          {turnSecondsLeft}s
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-extrabold text-white truncate">
                        {p.flag} {p.id === selfId ? 'Sən' : p.name}
                      </p>
                      <p className="text-[9px] text-amber-200/90 font-bold truncate">
                        {getPlayerRemainingLabel(p)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Move Ticker */}
            <div className="rounded-xl bg-black/45 border border-amber-300/25 px-3 py-1.5 text-[11px] text-amber-100 text-center">
              {session.lastMove}
            </div>

            {/* ============ LUDO KRAL 3D ============ */}
            {session.gameId === 'ludo' && (
              <div className="flex flex-col items-center gap-3">
                <div className="ludo-board-frame">
                  <div className="ludo-board-grid">
                    {ludoBoardCells.map(({ r, c, key }) => {
                      let bg = 'bg-[#fdf8ee]';
                      if (r < 6 && c < 6) bg = 'ludo-home-glow-red border-0';
                      else if (r < 6 && c > 8) bg = 'ludo-home-glow-green border-0';
                      else if (r > 8 && c < 6) bg = 'ludo-home-glow-yellow border-0';
                      else if (r > 8 && c > 8) bg = 'ludo-home-glow-blue border-0';
                      else if (r >= 6 && r <= 8 && c >= 6 && c <= 8)
                        bg = 'bg-gradient-to-br from-amber-300 via-rose-400 to-sky-500 border-0';
                      else if (r === 7 && c >= 1 && c <= 5) bg = 'bg-rose-300/90';
                      else if (c === 7 && r >= 1 && r <= 5) bg = 'bg-emerald-300/90';
                      else if (r === 7 && c >= 9 && c <= 13) bg = 'bg-sky-300/90';
                      else if (c === 7 && r >= 9 && r <= 13) bg = 'bg-amber-300/90';

                      const isStar = LUDO_SAFE_STARS.has(key);
                      const isCenterCrown = r === 7 && c === 7;
                      const pawnsHere = ludoPawnsByCell.get(key) || [];
                      const isYardSlot =
                        ((r === 2 || r === 3) && (c === 2 || c === 3)) ||
                        ((r === 2 || r === 3) && (c === 11 || c === 12)) ||
                        ((r === 11 || r === 12) && (c === 2 || c === 3)) ||
                        ((r === 11 || r === 12) && (c === 11 || c === 12));

                      return (
                        <div key={key} className={`ludo-cell ${bg}`}>
                          {isYardSlot && pawnsHere.length === 0 && (
                            <span className="w-[70%] h-[70%] rounded-full bg-white/85 border border-black/15 shadow-inner" />
                          )}
                          {isCenterCrown && (
                            <span className="text-[11px] drop-shadow">👑</span>
                          )}
                          {!isCenterCrown && pawnsHere.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                const pick = pawnsHere.find((p) => p.selectable);
                                if (pick) executeLudoMove(pick.color, pick.idx, ludoDice);
                              }}
                              aria-label={`${pawnsHere[0].color} fiquru`}
                              className={`ludo-pawn ludo-pawn-${pawnsHere[0].color} ${
                                pawnsHere.some((p) => p.selectable) ? 'ludo-pawn-selectable' : ''
                              } ${
                                ludoHopKey.startsWith(`${pawnsHere[0].color}_${pawnsHere[0].idx}_`)
                                  ? 'ludo-pawn-hop'
                                  : ''
                              }`}
                            />
                          ) : isStar ? (
                            <span className="text-[9px] text-amber-600 font-black">★</span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3D Cube Dice + Roll Control */}
                <div className="w-full gt-table-inner-rail rounded-2xl bg-black/45 p-3 flex items-center justify-between gap-3">
                  <LudoDiceCube3D value={ludoDice} spinning={ludoSpinning} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-extrabold text-amber-200 truncate">
                      {LUDO_COLOR_LABELS[activeColor]} · {activePlayer.name}
                    </p>
                    <p className="text-[10px] text-slate-300">
                      {ludoRolled
                        ? 'Parlayan fiqurunu toxunub irəlilət!'
                        : isMyTurn
                        ? '6 düşsə yeni fiqur çıxar + təkrar zər!'
                        : 'Rəqibin gedişi gözlənilir...'}
                    </p>
                  </div>
                  {!session.winner && (
                    <button
                      type="button"
                      disabled={!isMyTurn || ludoSpinning || ludoRolled}
                      onClick={handleRollLudoDice}
                      className="px-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 disabled:opacity-45 text-slate-950 text-xs font-black shadow-lg cursor-pointer shrink-0"
                    >
                      {ludoSpinning ? 'Atılır...' : 'Zər At'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ============ UNO PARTY ============ */}
            {session.gameId === 'uno' && (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-5 py-2">
                  {/* Draw Pile */}
                  <button
                    type="button"
                    disabled={!isMyTurn || Boolean(session.winner)}
                    onClick={handleDrawUnoCard}
                    className="uno-card uno-card-back w-[64px] h-[94px] flex items-center justify-center cursor-pointer disabled:opacity-50"
                    title="Dəstədən kart çək"
                  >
                    <span className="uno-card-value-center text-[11px] font-black text-amber-200 -rotate-12">
                      UNO
                    </span>
                  </button>

                  {/* Center Active Discard Pile with Neon Color Ring & 3D Flip */}
                  <div className={`uno-color-ring uno-color-ring-${unoActiveColor}`}>
                    <div key={unoFlipKey} className="uno-card-flip">
                      <UnoCardFace card={unoTopCard} size="lg" />
                    </div>
                  </div>

                  {/* UNO Shout */}
                  <button
                    type="button"
                    onClick={() => {
                      setUnoCalled(true);
                      onSyncRoomMessage?.(`🚨 ${selfPlayer.flag} ${selfPlayer.name}: UNO!`);
                      void channelRef.current?.send({
                        type: 'broadcast',
                        event: 'uno_shout',
                        payload: { name: selfPlayer.name },
                      });
                    }}
                    className={`w-14 h-14 rounded-full font-black text-xs border-2 cursor-pointer shadow-lg ${
                      unoCalled
                        ? 'bg-emerald-500 border-emerald-200 text-slate-950'
                        : 'bg-gradient-to-br from-rose-500 to-red-700 border-amber-300 text-white animate-pulse'
                    }`}
                  >
                    UNO!
                  </button>
                </div>

                {/* Color Picker Wheel for Wild / +4 */}
                {pendingWildCard && (
                  <div className="flex flex-col items-center gap-2 py-1">
                    <p className="text-[11px] font-extrabold text-amber-200">
                      Aktiv rəngi seç ({pendingWildCard.value}):
                    </p>
                    <div className="uno-color-wheel">
                      <button
                        type="button"
                        onClick={() => finishUnoPlay(pendingWildCard, 'red')}
                        className="uno-wheel-quad bg-rose-600"
                      >
                        Qırmızı
                      </button>
                      <button
                        type="button"
                        onClick={() => finishUnoPlay(pendingWildCard, 'blue')}
                        className="uno-wheel-quad bg-sky-600"
                      >
                        Mavi
                      </button>
                      <button
                        type="button"
                        onClick={() => finishUnoPlay(pendingWildCard, 'yellow')}
                        className="uno-wheel-quad bg-amber-400 !text-slate-950"
                      >
                        Sarı
                      </button>
                      <button
                        type="button"
                        onClick={() => finishUnoPlay(pendingWildCard, 'green')}
                        className="uno-wheel-quad bg-emerald-600"
                      >
                        Yaşıl
                      </button>
                    </div>
                  </div>
                )}

                {/* Arched Fan Hand */}
                <div className="uno-fan-hand">
                  {unoHand.map((card, i) => {
                    const playable = isMyTurn && canPlayUnoSafe(card, unoTopCard, unoActiveColor);
                    const angle = (i - (unoHand.length - 1) / 2) * 7;
                    const archY = Math.abs(i - (unoHand.length - 1) / 2) * 3;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        disabled={!playable || Boolean(session.winner)}
                        onClick={() => handleUnoCardTap(card)}
                        style={{
                          transform: `translateY(${archY}px) rotate(${angle}deg)`,
                          marginLeft: i === 0 ? 0 : '-16px',
                        }}
                        className={`shrink-0 transition-transform ${
                          playable
                            ? 'cursor-pointer uno-card-playable'
                            : 'cursor-not-allowed uno-card-dimmed'
                        } ${liftedCardId === card.id ? 'uno-card-lifted' : ''}`}
                      >
                        <UnoCardFace card={card} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ============ DOMINO 101 ============ */}
            {session.gameId === 'domino' && (
              <div className="space-y-3">
                <div className="domino-velvet-table p-3 flex items-center gap-1.5 overflow-x-auto min-h-[78px]">
                  <button
                    type="button"
                    disabled={!selectedDomino || !selectedMatch.left}
                    onClick={() => selectedDomino && handlePlaceDominoTile(selectedDomino, 'left')}
                    className={`domino-drop-zone ${
                      selectedDomino && selectedMatch.left ? 'domino-drop-zone-active cursor-pointer' : ''
                    }`}
                  >
                    {leftEnd ?? '?'}
                  </button>

                  {dominoChain.map((tile) => (
                    <DominoTileView
                      key={tile.id}
                      tile={tile}
                      className={lastDominoPlacedId === tile.id ? 'domino-tile-snap' : ''}
                    />
                  ))}

                  <button
                    type="button"
                    disabled={!selectedDomino || !selectedMatch.right}
                    onClick={() => selectedDomino && handlePlaceDominoTile(selectedDomino, 'right')}
                    className={`domino-drop-zone ${
                      selectedDomino && selectedMatch.right ? 'domino-drop-zone-active cursor-pointer' : ''
                    }`}
                  >
                    {rightEnd ?? '?'}
                  </button>
                </div>

                {/* Domino Hand */}
                <div className="flex flex-wrap gap-2 justify-center">
                  {dominoHand.map((tile) => {
                    const match = canPlaceDominoSafe(tile, leftEnd, rightEnd);
                    const canPlay = isMyTurn && (match.left || match.right);
                    const isSelected = selectedDominoId === tile.id;
                    return (
                      <div key={tile.id} className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          disabled={!canPlay || Boolean(session.winner)}
                          onClick={() => {
                            if (match.left && !match.right) {
                              handlePlaceDominoTile(tile, 'left');
                            } else if (match.right && !match.left) {
                              handlePlaceDominoTile(tile, 'right');
                            } else {
                              setSelectedDominoId(isSelected ? null : tile.id);
                            }
                          }}
                          className={`rounded-xl transition-transform ${
                            isSelected
                              ? 'ring-2 ring-amber-300 -translate-y-1.5 scale-105'
                              : canPlay
                              ? 'cursor-pointer hover:-translate-y-1'
                              : 'opacity-50 cursor-not-allowed'
                          }`}
                        >
                          <DominoTileView tile={tile} />
                        </button>
                        {isSelected && match.left && match.right && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => handlePlaceDominoTile(tile, 'left')}
                              className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[9px] font-black cursor-pointer"
                            >
                              ← Sol
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePlaceDominoTile(tile, 'right')}
                              className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[9px] font-black cursor-pointer"
                            >
                              Sağ →
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!session.winner && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={!isMyTurn}
                      onClick={handleDrawDomino}
                      className="px-4 min-h-[36px] rounded-xl bg-black/50 hover:bg-black/70 border border-amber-300/40 text-[11px] font-extrabold text-amber-200 disabled:opacity-45 cursor-pointer"
                    >
                      {dominoBoneyard.length > 0
                        ? `Ehtiyatdan daş çək (${dominoBoneyard.length})`
                        : 'Pas ver'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Winner Banner */}
            {session.winner && (
              <div className="rounded-2xl bg-emerald-500/20 border border-amber-300/60 px-3 py-3 text-center space-y-2">
                <p className="text-sm font-extrabold text-amber-200 flex items-center justify-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>Qalib: {session.winner}!</span>
                </p>
                <button
                  type="button"
                  onClick={() => startGame(session.gameId, session.roomCode, 'Yeni raund başladı!', players, isHostOfSession)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 text-xs font-black cursor-pointer shadow"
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
