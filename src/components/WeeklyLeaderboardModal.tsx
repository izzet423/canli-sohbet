import React, { useEffect, useMemo, useState } from 'react';
import { Award, Crown, Flame, Gamepad2, Trophy, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { GiftLogEntry, UserProfile } from '../types/pultok';

interface WeeklyLeaderboardModalProps {
  isOpen: boolean;
  users: UserProfile[];
  giftLogs?: GiftLogEntry[];
  currentUserId?: string;
  onClose: () => void;
  onOpenPublicProfile?: (userId: string, name?: string) => void;
}

interface RankRow {
  id: string;
  name: string;
  username?: string;
  avatarUrl?: string;
  countryFlag: string;
  score: number;
  subtitle: string;
  isVip?: boolean;
}

export const WeeklyLeaderboardModal: React.FC<WeeklyLeaderboardModalProps> = ({
  isOpen,
  users,
  giftLogs = [],
  currentUserId,
  onClose,
  onOpenPublicProfile,
}) => {
  const [board, setBoard] = useState<'weekly' | 'games' | 'quiz'>('weekly');
  const [weeklyTab, setWeeklyTab] = useState<'creators' | 'senders' | 'rooms'>('creators');
  const [gameRows, setGameRows] = useState<RankRow[]>([]);
  const [quizRows, setQuizRows] = useState<RankRow[]>([]);
  const [roomRows, setRoomRows] = useState<RankRow[]>([]);

  const safeUsers = Array.isArray(users) ? users : [];
  const safeLogs = Array.isArray(giftLogs) ? giftLogs : [];

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const loadBoards = async () => {
      try {
        // 1. Game Winners (Supabase game_results)
        const gMap = new Map<string, { name: string; flag: string; wins: number; pts: number }>();
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase
            .from('game_results')
            .select('user_id,user_name,country_flag,points,won')
            .order('created_at', { ascending: false })
            .limit(150);
          if (Array.isArray(data)) {
            for (const row of data) {
              const id = String(row.user_id || row.user_name || '');
              if (!id) continue;
              const cur = gMap.get(id) || {
                name: String(row.user_name || 'Oyunçu'),
                flag: String(row.country_flag || '🇦🇿'),
                wins: 0,
                pts: 0,
              };
              cur.wins += row.won === false ? 0 : 1;
              cur.pts += Number(row.points || 0);
              gMap.set(id, cur);
            }
          }
        }
        if (gMap.size === 0) {
          try {
            const raw = window.localStorage.getItem('pultok_game_results_v1');
            const parsed: Array<Record<string, unknown>> = raw ? JSON.parse(raw) : [];
            for (const row of parsed) {
              const id = String(row.user_id || row.user_name || '');
              if (!id) continue;
              const cur = gMap.get(id) || {
                name: String(row.user_name || 'Oyunçu'),
                flag: String(row.country_flag || '🇦🇿'),
                wins: 0,
                pts: 0,
              };
              cur.wins += 1;
              cur.pts += Number(row.points || 0);
              gMap.set(id, cur);
            }
          } catch {
            // ignore
          }
        }

        // 2. Quiz Leaders (Supabase quiz_results)
        const qMap = new Map<string, { name: string; flag: string; correct: number; pts: number }>();
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase
            .from('quiz_results')
            .select('user_id,user_name,country_flag,correct_answers,points')
            .order('created_at', { ascending: false })
            .limit(150);
          if (Array.isArray(data)) {
            for (const row of data) {
              const id = String(row.user_id || row.user_name || '');
              if (!id) continue;
              const cur = qMap.get(id) || {
                name: String(row.user_name || 'İştirakçı'),
                flag: String(row.country_flag || '🇦🇿'),
                correct: 0,
                pts: 0,
              };
              cur.correct += Number(row.correct_answers || 1);
              cur.pts += Number(row.points || 10);
              qMap.set(id, cur);
            }
          }
        }

        // 3. Rooms (Supabase live_rooms)
        const rList: RankRow[] = [];
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase
            .from('live_rooms')
            .select('id,title,owner_name,owner_avatar_url,country_flag,total_diamonds')
            .order('total_diamonds', { ascending: false })
            .limit(15);
          if (Array.isArray(data)) {
            for (const row of data) {
              rList.push({
                id: String(row.id || ''),
                name: String(row.title || 'Səsli Otaq'),
                subtitle: String(row.owner_name || ''),
                avatarUrl: row.owner_avatar_url ? String(row.owner_avatar_url) : undefined,
                countryFlag: String(row.country_flag || '🇦🇿'),
                score: Number(row.total_diamonds || 0),
              });
            }
          }
        }

        if (active) {
          setGameRows(
            Array.from(gMap.entries())
              .map(([id, v]) => ({
                id,
                name: v.name,
                countryFlag: v.flag,
                score: v.pts,
                subtitle: `${v.wins} qələbə`,
              }))
              .sort((a, b) => b.score - a.score)
              .slice(0, 15)
          );
          setQuizRows(
            Array.from(qMap.entries())
              .map(([id, v]) => ({
                id,
                name: v.name,
                countryFlag: v.flag,
                score: v.pts,
                subtitle: `${v.correct} düzgün cavab`,
              }))
              .sort((a, b) => b.score - a.score)
              .slice(0, 15)
          );
          setRoomRows(rList.filter((r) => r.score > 0));
        }
      } catch {
        // leave empty cleanly
      }
    };
    void loadBoards();
    return () => {
      active = false;
    };
  }, [isOpen]);

  const weeklyCreatorRows = useMemo<RankRow[]>(() => {
    return [...safeUsers]
      .map((u) => ({
        id: u.id,
        name: u.fullName,
        username: u.username,
        avatarUrl: u.avatarUrl,
        countryFlag: u.countryFlag || '🇦🇿',
        score: (u.diamonds || 0) + (u.likesCount || 0),
        subtitle: `@${u.username}`,
        isVip: u.isVip,
      }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);
  }, [safeUsers]);

  const weeklySenderRows = useMemo<RankRow[]>(() => {
    const scoreByName = new Map<string, number>();
    for (const log of safeLogs) {
      if (!log?.senderName) continue;
      scoreByName.set(
        log.senderName,
        (scoreByName.get(log.senderName) || 0) + (Number(log.cost) || 0)
      );
    }
    return [...safeUsers]
      .map((u) => ({
        id: u.id,
        name: u.fullName,
        username: u.username,
        avatarUrl: u.avatarUrl,
        countryFlag: u.countryFlag || '🇦🇿',
        score: scoreByName.get(u.fullName) || 0,
        subtitle: `@${u.username}`,
        isVip: u.isVip,
      }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);
  }, [safeUsers, safeLogs]);

  if (!isOpen) return null;

  const activeRows =
    board === 'games'
      ? gameRows
      : board === 'quiz'
      ? quizRows
      : weeklyTab === 'creators'
      ? weeklyCreatorRows
      : weeklyTab === 'senders'
      ? weeklySenderRows
      : roomRows;

  const podiumItems = activeRows.slice(0, 3);
  const restItems = activeRows.slice(3);

  const renderPodiumCard = (item: RankRow | undefined, rank: 1 | 2 | 3) => {
    if (!item) {
      return (
        <div
          key={`empty_${rank}`}
          className="rounded-2xl border border-white/10 bg-white/5 p-2.5 text-center text-[10px] text-slate-500"
        >
          #{rank}
        </div>
      );
    }
    const cls = rank === 1 ? 'palace-podium-1 py-3.5' : rank === 2 ? 'palace-podium-2 py-2.5' : 'palace-podium-3 py-2';
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          if (board !== 'weekly' || weeklyTab !== 'rooms') {
            onClose();
            onOpenPublicProfile?.(item.id, item.name);
          }
        }}
        className={`rounded-2xl px-2 text-center flex flex-col items-center gap-1.5 cursor-pointer ${cls}`}
      >
        <div className="svip-frame-wings mt-1">
          {rank === 1 && <span className="svip-crown-badge">👑</span>}
          <div className={rank === 1 ? 'w-12 h-12 svip-frame-royal' : 'w-10 h-10 svip-frame-gold'}>
            {item.avatarUrl ? (
              <img
                src={item.avatarUrl}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover border border-[#120822]"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-purple-900 flex items-center justify-center text-sm font-black text-amber-200">
                {item.name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
        </div>
        <p className="text-[11px] font-extrabold text-white truncate max-w-full">
          {item.countryFlag} {item.name}
        </p>
        <span className="text-[10px] font-bold text-amber-200 tabular-nums">
          {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'} {item.score}
        </span>
      </button>
    );
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/78 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl palace-glass-panel border border-amber-400/35 bg-[#120822]/95 p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-3.5 shadow-2xl max-h-[88dvh] flex flex-col overflow-hidden animate-sheet-up"
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-purple-500 text-slate-950 flex items-center justify-center shadow-lg">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold text-white">
                Liderlər Cədvəli
              </h3>
              <p className="text-[11px] text-amber-200/80">
                Həftəlik · Oyun Qalibləri · Viktorina
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-white/8 hover:bg-white/15 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Separate Leaderboard Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-black/45 border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setBoard('weekly')}
            className={`min-h-[36px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
              board === 'weekly' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Həftəlik</span>
          </button>
          <button
            type="button"
            onClick={() => setBoard('games')}
            className={`min-h-[36px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
              board === 'games' ? 'bg-purple-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Oyunlar</span>
          </button>
          <button
            type="button"
            onClick={() => setBoard('quiz')}
            className={`min-h-[36px] rounded-xl text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer ${
              board === 'quiz' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Viktorina</span>
          </button>
        </div>

        {board === 'weekly' && (
          <div className="grid grid-cols-3 gap-1 shrink-0">
            {[
              { id: 'creators' as const, label: 'Yayıncı' },
              { id: 'senders' as const, label: 'Dəstəkçi' },
              { id: 'rooms' as const, label: 'Otaq' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setWeeklyTab(t.id)}
                className={`min-h-[30px] rounded-lg text-[11px] font-bold cursor-pointer border ${
                  weeklyTab === t.id
                    ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 pr-0.5">
          {activeRows.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Trophy className="w-8 h-8 text-amber-300/40 mx-auto" />
              <p className="text-sm font-bold text-slate-300">Hələ nəticə yoxdur</p>
              <p className="text-[11px] text-slate-500">
                Real məlumatlar Supabase-də qeydə alındıqca burada sıralanacaq.
              </p>
            </div>
          ) : (
            <>
              {/* 1st / 2nd / 3rd Podium with winged SVIP frames */}
              <div className="grid grid-cols-3 gap-2 items-end pt-3">
                {renderPodiumCard(podiumItems[1], 2)}
                {renderPodiumCard(podiumItems[0], 1)}
                {renderPodiumCard(podiumItems[2], 3)}
              </div>

              <div className="space-y-1.5">
                {restItems.map((item, idx) => {
                  const rank = idx + 4;
                  const isSelf = item.id === currentUserId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (board !== 'weekly' || weeklyTab !== 'rooms') {
                          onClose();
                          onOpenPublicProfile?.(item.id, item.name);
                        }
                      }}
                      className="w-full flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border bg-white/5 hover:bg-white/10 border-white/10 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-xl bg-white/10 text-slate-300 text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                          {rank}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {item.countryFlag} {item.name} {isSelf ? '(Sən)' : ''}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-[11px] font-extrabold text-amber-300 tabular-nums shrink-0">
                        <Flame className="w-3 h-3 text-amber-400" />
                        {item.score}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
