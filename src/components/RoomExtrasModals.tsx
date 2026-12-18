import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Dices, Gamepad2, Loader2, Sparkles, Trophy, X } from 'lucide-react';
import { syncClaimQuizRewardRpc } from '../lib/supabaseSync';

export interface RoomGameSession {
  id: string;
  gameId: 'ludo' | 'uno' | 'domino';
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
  onClose: () => void;
  onSyncRoomMessage?: (text: string) => void;
}

const FALLBACK_GAMES = [
  {
    id: 'ludo' as const,
    name: 'Ludo Kral',
    emoji: '🎲',
    description: 'Zər at, fiqurları irəlilət və rəqibləri keç!',
    playersLabel: '2–4 Oyunçu',
  },
  {
    id: 'uno' as const,
    name: 'UNO Party',
    emoji: '🃏',
    description: 'Rəng və ya rəqəm uyğunlaşdır, kartları ilk bitir!',
    playersLabel: '2–6 Oyunçu',
  },
  {
    id: 'domino' as const,
    name: 'Domino 101',
    emoji: '🀄',
    description: 'Daşları düzgün qoş, xal topla və qalib gəl!',
    playersLabel: '2–4 Oyunçu',
  },
];

export const GameHubModal: React.FC<GameHubModalProps> = ({
  isOpen,
  roomId,
  currentUserName,
  onClose,
  onSyncRoomMessage,
}) => {
  const [session, setSession] = useState<RoomGameSession | null>(null);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, roomId]);

  if (!isOpen) return null;

  const win = window as unknown as {
    PulTokGameHub?: {
      games?: typeof FALLBACK_GAMES;
      createSession?: (gameId: string, hostName: string) => RoomGameSession;
    };
    PulTokGameOnline?: {
      playTurn?: (
        session: RoomGameSession,
        playerName: string,
        gameId: string
      ) => RoomGameSession;
    };
    PulTokRoomBridge?: {
      emitRoomEvent?: (roomId: string, name: string, payload: unknown) => void;
    };
  };

  const games = win.PulTokGameHub?.games || FALLBACK_GAMES;

  const handleStartGame = (gameId: 'ludo' | 'uno' | 'domino') => {
    const created: RoomGameSession = win.PulTokGameHub?.createSession
      ? win.PulTokGameHub.createSession(gameId, currentUserName)
      : {
          id: `gm_${Date.now()}`,
          gameId,
          turnIndex: 0,
          turnPlayer: currentUserName,
          lastMove: 'Oyun başladı!',
          winner: null,
          round: 1,
        };
    setSession(created);
    win.PulTokRoomBridge?.emitRoomEvent?.(roomId, 'game_session', created);
    const gameMeta = games.find((g) => g.id === gameId);
    onSyncRoomMessage?.(
      `${gameMeta?.emoji || '🎮'} ${currentUserName} "${gameMeta?.name || gameId}" oyununu başlatdı!`
    );
  };

  const handlePlayTurn = () => {
    if (!session || session.winner) return;
    const next: RoomGameSession = win.PulTokGameOnline?.playTurn
      ? win.PulTokGameOnline.playTurn(session, currentUserName, session.gameId)
      : {
          ...session,
          turnIndex: session.turnIndex + 1,
          turnPlayer: currentUserName,
          lastMove: `${currentUserName} gediş etdi!`,
          round: session.round + 1,
          winner: session.round >= 6 ? currentUserName : null,
        };
    setSession(next);
    win.PulTokRoomBridge?.emitRoomEvent?.(roomId, 'game_session', next);
    onSyncRoomMessage?.(
      next.winner
        ? `🏆 ${next.winner} oyunun qalibi oldu! (${next.lastMove})`
        : `🎮 ${next.lastMove}`
    );
  };

  const activeGameMeta = session ? games.find((g) => g.id === session.gameId) : null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Mərkəzi"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#1A1030] to-[#0D0B18] text-white p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold">Oyun Mərkəzi</h3>
              <p className="text-[11px] text-amber-200/80">
                Ludo, UNO və Domino · Otaq sinxronizasiyası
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
          <div className="grid grid-cols-1 gap-2.5">
            {games.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => handleStartGame(g.id)}
                className="game-hub-card w-full p-3.5 text-left flex items-center justify-between gap-3 cursor-pointer hover:border-amber-400/60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl shrink-0">{g.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-white truncate">{g.name}</p>
                    <p className="text-[11px] text-slate-300 line-clamp-1">
                      {g.description}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-extrabold shrink-0">
                  Başla
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-black/35 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{activeGameMeta?.emoji || '🎮'}</span>
                <div>
                  <p className="text-sm font-extrabold text-amber-200">
                    {activeGameMeta?.name || session.gameId.toUpperCase()}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Raund #{session.round} · Növbə: {session.turnPlayer}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSession(null)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                Dəyiş
              </button>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-xs text-slate-100">
              {session.lastMove}
            </div>

            {session.winner ? (
              <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/45 px-3 py-3 text-center space-y-2">
                <p className="text-sm font-extrabold text-emerald-300 flex items-center justify-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>Qalib: {session.winner}!</span>
                </p>
                <button
                  type="button"
                  onClick={() => handleStartGame(session.gameId)}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Yenidən Oyna
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handlePlayTurn}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Dices className="w-4 h-4" />
                <span>Gediş Et</span>
              </button>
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
  onClose: () => void;
  onRewardClaimed?: (newCoins?: number, added?: number) => void;
  onNotify?: (msg: string, type?: 'success' | 'info') => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  isOpen,
  userId,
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
      const res = await syncClaimQuizRewardRpc(userId, 10, currentQ.rewardCoins);
      if (res.ok) {
        setFeedback(`Təbriklər! +${res.added ?? currentQ.rewardCoins} Sikkə əlavə olundu.`);
        onRewardClaimed?.(res.coins, res.added);
        onNotify?.(`Bilik Viktorinası: +${res.added ?? currentQ.rewardCoins} Sikkə qazandınız!`, 'success');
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
