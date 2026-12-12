import React from 'react';
import {
  Check,
  Crown,
  Grid,
  Heart,
  MessageCircle,
  UserPlus,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import type { FeedPost, UserProfile } from '../types/pultok';

interface PublicProfileModalProps {
  user: UserProfile | null;
  posts: FeedPost[];
  isSelf: boolean;
  isFollowing: boolean;
  onClose: () => void;
  onToggleFollow: (userId: string, fullName: string) => void;
  onSendMessage: (userId: string) => void;
  onSelectPost: (postId: string) => void;
}

function formatStat(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export const PublicProfileModal: React.FC<PublicProfileModalProps> = ({
  user,
  posts,
  isSelf,
  isFollowing,
  onClose,
  onToggleFollow,
  onSendMessage,
  onSelectPost,
}) => {
  if (!user) return null;

  const userPosts = (Array.isArray(posts) ? posts : []).filter(
    (p) => p.authorId === user.id
  );

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${user.fullName} profili`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-lg max-h-[88dvh] rounded-t-3xl md:rounded-3xl bg-[#111626] border-t md:border border-white/15 flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
      >
        <header className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm sm:text-base font-extrabold text-white truncate">
              @{user.username}
            </span>
            {user.isVip && (
              <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-extrabold inline-flex items-center gap-1">
                <Crown className="w-3 h-3" />
                VIP
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 pb-[max(20px,env(safe-area-inset-bottom))] space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative">
              <div className="w-22 h-22 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500 shadow-lg">
                <img
                  src={user.avatarUrl || ASSETS.vipAvatar}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full rounded-full object-cover border-2 border-[#111626]"
                />
              </div>
              {user.isOnline && (
                <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#111626]" />
              )}
            </div>

            <div>
              <h3 className="font-display text-lg font-extrabold text-white">
                {user.fullName}
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-xs leading-relaxed">
                {user.bio || 'PulTok yaradıcısı ✨'}
              </p>
            </div>

            <div className="w-full max-w-xs grid grid-cols-3 divide-x divide-white/10 py-1.5">
              <div>
                <p className="font-mono-num text-base font-extrabold text-white">
                  {formatStat(user.followingCount)}
                </p>
                <p className="text-[11px] text-slate-400">İzləmə</p>
              </div>
              <div>
                <p className="font-mono-num text-base font-extrabold text-white">
                  {formatStat(user.followersCount)}
                </p>
                <p className="text-[11px] text-slate-400">İzləyici</p>
              </div>
              <div>
                <p className="font-mono-num text-base font-extrabold text-white">
                  {formatStat(user.likesCount)}
                </p>
                <p className="text-[11px] text-slate-400">Bəyənmə</p>
              </div>
            </div>

            {!isSelf && (
              <div className="w-full max-w-xs grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onToggleFollow(user.id, user.fullName)}
                  className={`min-h-[44px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isFollowing
                      ? 'bg-white/10 border border-white/15 text-white hover:bg-white/15'
                      : 'bg-gradient-to-r from-rose-500 to-amber-400 text-slate-950 shadow-lg'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>İzlənilir</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>İzlə</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSendMessage(user.id);
                  }}
                  className="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-amber-300" />
                  <span>Mesaj Yaz</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 border-b border-white/10 pb-2">
              <Grid className="w-4 h-4 text-amber-300" />
              <span>Paylaşımlar ({userPosts.length})</span>
            </div>

            {userPosts.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-8">
                Bu istifadəçinin hələ paylaşımı yoxdur.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {userPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectPost(post.id);
                    }}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#0A0F1D] cursor-pointer group"
                  >
                    {post.mediaType === 'video' ? (
                      <video
                        src={post.mediaUrl}
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-1 text-[11px] font-bold text-white tabular-nums">
                      <Heart className="w-3 h-3 fill-white" />
                      <span>{formatStat(post.likesCount)}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
