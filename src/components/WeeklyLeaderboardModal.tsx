import React, { useMemo, useState } from 'react';
import { Crown, Flame, Gift, Trophy, X } from 'lucide-react';
import type { GiftLogEntry, UserProfile } from '../types/pultok';

interface WeeklyLeaderboardModalProps {
  isOpen: boolean;
  users: UserProfile[];
  giftLogs?: GiftLogEntry[];
  currentUserId?: string;
  onClose: () => void;
  onOpenPublicProfile?: (userId: string, name?: string) => void;
}

export const WeeklyLeaderboardModal: React.FC<WeeklyLeaderboardModalProps> = ({
  isOpen,
  users,
  giftLogs = [],
  currentUserId,
  onClose,
  onOpenPublicProfile,
}) => {
  const [tab, setTab] = useState<'creators' | 'senders'>('creators');

  const safeUsers = Array.isArray(users) ? users : [];
  const safeLogs = Array.isArray(giftLogs) ? giftLogs : [];

  const creatorRankings = useMemo(() => {
    return [...safeUsers]
      .sort(
        (a, b) =>
          (b.diamonds || 0) + (b.likesCount || 0) - ((a.diamonds || 0) + (a.likesCount || 0))
      )
      .slice(0, 15);
  }, [safeUsers]);

  const senderRankings = useMemo(() => {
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
        user: u,
        weeklySent: scoreByName.get(u.fullName) || 0,
      }))
      .sort((a, b) => b.weeklySent + (b.user.coins || 0) - (a.weeklySent + (a.user.coins || 0)))
      .slice(0, 15);
  }, [safeUsers, safeLogs]);

  if (!isOpen) return null;

  const getSvipFrameClass = (u: UserProfile) => {
    const win = window as unknown as {
      PulTokSvip?: { getFrameClass?: (score: number, isVip?: boolean) => string };
    };
    const score = (u.diamonds || 0) + (u.coins || 0);
    if (win.PulTokSvip?.getFrameClass) {
      return win.PulTokSvip.getFrameClass(score, u.isVip);
    }
    if (score >= 10000) return 'svip-frame-royal';
    if (u.isVip || score >= 2500) return 'svip-frame-gold';
    if (score >= 500) return 'svip-frame-emerald';
    return '';
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl palace-glass-panel border border-amber-400/35 bg-[#120822]/95 p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 shadow-2xl max-h-[86dvh] flex flex-col overflow-hidden animate-sheet-up"
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-purple-500 text-slate-950 flex items-center justify-center shadow-lg">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-extrabold text-white">
                Həftəlik Liderlər Cədvəli
              </h3>
              <p className="text-[11px] text-amber-200/80">
                Top Yaradıcılar & SVIP Dəstəkçilər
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

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setTab('creators')}
            className={`min-h-[38px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              tab === 'creators'
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Top Yaradıcılar</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('senders')}
            className={`min-h-[38px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              tab === 'senders'
                ? 'bg-gradient-to-r from-purple-500 to-rose-500 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Top Dəstəkçilər</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2 pr-0.5">
          {tab === 'creators' ? (
            creatorRankings.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-8">
                Həftəlik liderlər tezliklə burada görünəcək.
              </p>
            ) : (
              creatorRankings.map((u, idx) => {
                const rank = idx + 1;
                const frameClass = getSvipFrameClass(u);
                const isSelf = u.id === currentUserId;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPublicProfile?.(u.id, u.fullName);
                    }}
                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      rank === 1
                        ? 'bg-gradient-to-r from-amber-500/20 via-purple-600/15 to-transparent border-amber-400/45'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center shrink-0 tabular-nums ${
                          rank === 1
                            ? 'bg-amber-400 text-slate-950'
                            : rank === 2
                            ? 'bg-slate-200 text-slate-950'
                            : rank === 3
                            ? 'bg-amber-700 text-amber-100'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {rank}
                      </span>
                      <div className={`w-10 h-10 shrink-0 ${frameClass}`}>
                        <img
                          src={u.avatarUrl}
                          alt={u.fullName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-full object-cover border border-[#120822]"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {u.fullName} {isSelf ? '(Sən)' : ''}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          @{u.username}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-[11px] font-extrabold text-amber-300 tabular-nums">
                        <Flame className="w-3 h-3 text-amber-400" />
                        {(u.diamonds || 0) + (u.likesCount || 0)}
                      </span>
                    </div>
                  </button>
                );
              })
            )
          ) : (
            senderRankings.map(({ user: u, weeklySent }, idx) => {
              const rank = idx + 1;
              const frameClass = getSvipFrameClass(u);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPublicProfile?.(u.id, u.fullName);
                  }}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl border bg-white/5 hover:bg-white/10 border-white/10 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-xl bg-purple-500/25 border border-purple-400/35 text-purple-200 text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
                      {rank}
                    </span>
                    <div className={`w-10 h-10 shrink-0 ${frameClass}`}>
                      <img
                        src={u.avatarUrl}
                        alt={u.fullName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border border-[#120822]"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {u.fullName}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        @{u.username}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-purple-500/20 border border-purple-400/35 text-[11px] font-extrabold text-amber-200 tabular-nums shrink-0">
                    🎁 {weeklySent > 0 ? weeklySent : u.coins}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
