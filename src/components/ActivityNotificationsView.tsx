import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  CheckCheck,
  Gift,
  Heart,
  MessageCircle,
  Radio,
  Share2,
  UserPlus,
} from 'lucide-react';
import type { InboxNotification } from '../types/pultok';

interface ActivityNotificationsViewProps {
  notifications: InboxNotification[];
  onMarkAllRead: () => void;
  onOpenPost?: (postId: string) => void;
  onOpenLiveStream?: (streamId: string) => void;
  onOpenUserChat?: (userId: string) => void;
  onOpenPublicProfile?: (userId: string) => void;
  onOpenInbox?: () => void;
}

type FilterKey = 'all' | 'live' | 'like' | 'comment' | 'bookmark' | 'share' | 'follow' | 'gift';

export const ActivityNotificationsView: React.FC<ActivityNotificationsViewProps> = ({
  notifications,
  onMarkAllRead,
  onOpenPost,
  onOpenLiveStream,
  onOpenUserChat,
  onOpenPublicProfile,
  onOpenInbox,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const safeNotifications = Array.isArray(notifications) ? notifications : [];

  const unreadCount = useMemo(
    () => safeNotifications.filter((n) => n.unread).length,
    [safeNotifications]
  );

  const visibleNotifications = useMemo(() => {
    if (filter === 'all') return safeNotifications;
    if (filter === 'live') {
      return safeNotifications.filter(
        (n) => n.type === 'live' || Boolean(n.postId?.startsWith('live:'))
      );
    }
    return safeNotifications.filter((n) => n.type === filter);
  }, [safeNotifications, filter]);

  const handleItemClick = (notif: InboxNotification) => {
    if (notif.unread) {
      onMarkAllRead();
    }
    if (notif.postId?.startsWith('live:') && onOpenLiveStream) {
      onOpenLiveStream(notif.postId.slice(5));
      return;
    }
    if (notif.postId && onOpenPost) {
      onOpenPost(notif.postId);
      return;
    }
    if (notif.actorId && onOpenPublicProfile) {
      onOpenPublicProfile(notif.actorId);
      return;
    }
    if (notif.actorId && onOpenUserChat) {
      onOpenUserChat(notif.actorId);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-white pb-24 md:pb-8">
      <header className="sticky top-0 z-20 bg-[#0B0F19]/92 backdrop-blur-lg border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {onOpenInbox && (
                <button
                  type="button"
                  onClick={onOpenInbox}
                  aria-label="Mesajlara keç"
                  className="md:hidden min-w-[38px] min-h-[38px] rounded-xl bg-white/8 hover:bg-white/12 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="font-display text-xl font-extrabold text-white flex items-center gap-2">
                <span>Bildirişlər</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </h1>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[36px] px-3 rounded-xl bg-white/8 text-xs font-semibold text-amber-300 hover:bg-white/12 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Hamısını oxunmuş et</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { key: 'all', label: 'Hamısı' },
                { key: 'live', label: 'Canlı' },
                { key: 'like', label: 'Bəyənmə' },
                { key: 'comment', label: 'Şərh' },
                { key: 'bookmark', label: 'Yaddaş' },
                { key: 'share', label: 'Paylaşım' },
                { key: 'follow', label: 'İzləyici' },
                { key: 'gift', label: 'Hədiyyə' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  filter === item.key
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/8 text-slate-300 hover:bg-white/12'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-4">
        {visibleNotifications.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#121728] px-6 py-14 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white/8 text-amber-300 flex items-center justify-center mx-auto mb-2">
              <Bell className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-white">
              Hələ bildirişiniz yoxdur
            </p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
              Paylaşımlarınız bəyəniləndə, şərh yazıldıqda, yeni izləyici qoşulduqda və ya hədiyyə göndərildikdə burada canlı görünəcək.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#121728] divide-y divide-white/8 overflow-hidden">
            {visibleNotifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => handleItemClick(notif)}
                className={`w-full px-3.5 py-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  notif.unread ? 'bg-amber-400/5 hover:bg-amber-400/10' : 'hover:bg-white/5'
                }`}
              >
                {notif.actorAvatarUrl ? (
                  <div className="relative shrink-0">
                    <img
                      src={notif.actorAvatarUrl}
                      alt={notif.actorName || notif.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover border border-white/15"
                    />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-[#121728] flex items-center justify-center ${
                        notif.type === 'live' || notif.postId?.startsWith('live:')
                          ? 'bg-rose-600 text-white animate-pulse'
                          : notif.type === 'like'
                          ? 'bg-rose-500 text-white'
                          : notif.type === 'comment'
                          ? 'bg-emerald-500 text-white'
                          : notif.type === 'bookmark'
                          ? 'bg-amber-500 text-slate-950'
                          : notif.type === 'share'
                          ? 'bg-cyan-500 text-slate-950'
                          : notif.type === 'follow'
                          ? 'bg-sky-500 text-white'
                          : notif.type === 'gift'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-violet-500 text-white'
                      }`}
                    >
                      {notif.type === 'live' || notif.postId?.startsWith('live:') ? (
                        <Radio className="w-2.5 h-2.5" />
                      ) : notif.type === 'like' ? (
                        <Heart className="w-2.5 h-2.5 fill-current" />
                      ) : notif.type === 'comment' ? (
                        <MessageCircle className="w-2.5 h-2.5" />
                      ) : notif.type === 'bookmark' ? (
                        <Bookmark className="w-2.5 h-2.5 fill-current" />
                      ) : notif.type === 'share' ? (
                        <Share2 className="w-2.5 h-2.5" />
                      ) : notif.type === 'follow' ? (
                        <UserPlus className="w-2.5 h-2.5" />
                      ) : notif.type === 'gift' ? (
                        <Gift className="w-2.5 h-2.5" />
                      ) : (
                        <Bell className="w-2.5 h-2.5" />
                      )}
                    </span>
                  </div>
                ) : (
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                      notif.type === 'live' || notif.postId?.startsWith('live:')
                        ? 'bg-rose-600/25 text-rose-400 animate-pulse'
                        : notif.type === 'like'
                        ? 'bg-rose-500/20 text-rose-400'
                        : notif.type === 'comment'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : notif.type === 'bookmark'
                        ? 'bg-amber-500/20 text-amber-300'
                        : notif.type === 'share'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : notif.type === 'follow'
                        ? 'bg-sky-500/20 text-sky-400'
                        : notif.type === 'gift'
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-violet-500/20 text-violet-300'
                    }`}
                  >
                    {notif.type === 'live' || notif.postId?.startsWith('live:') ? (
                      <Radio className="w-5 h-5" />
                    ) : notif.type === 'like' ? (
                      <Heart className="w-5 h-5" />
                    ) : notif.type === 'comment' ? (
                      <MessageCircle className="w-5 h-5" />
                    ) : notif.type === 'bookmark' ? (
                      <Bookmark className="w-5 h-5" />
                    ) : notif.type === 'share' ? (
                      <Share2 className="w-5 h-5" />
                    ) : notif.type === 'follow' ? (
                      <UserPlus className="w-5 h-5" />
                    ) : notif.type === 'gift' ? (
                      <Gift className="w-5 h-5" />
                    ) : (
                      <Bell className="w-5 h-5" />
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm font-bold text-white truncate">
                      {notif.title}
                    </p>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {notif.timeLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 truncate mt-0.5">
                    {notif.body}
                  </p>
                </div>

                {notif.unread && (
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
