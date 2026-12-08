import React, { useMemo } from 'react';
import {
  Crown,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Play,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { CALL_RATES } from '../data/mockData';
import type {
  CallType,
  CoverThemeId,
  PostItem,
  UserProfile,
} from '../types/pultok';

interface PublicProfileModalProps {
  targetUser: UserProfile | null;
  currentUser: UserProfile;
  posts: PostItem[];
  isFollowing: boolean;
  onClose: () => void;
  onToggleFollow: (userId: string) => void;
  onSendMessage: (userId: string) => void;
  onStartCall: (peer: UserProfile, callType: CallType) => void;
}

const COVER_THEME_GRADIENTS: Record<CoverThemeId, string> = {
  baku: 'from-amber-500/40 via-rose-500/25 to-[#0B0F19]',
  indigo: 'from-indigo-500/45 via-sky-500/25 to-[#0B0F19]',
  amber: 'from-amber-400/45 via-orange-500/25 to-[#0B0F19]',
  emerald: 'from-emerald-500/40 via-teal-500/25 to-[#0B0F19]',
  crimson: 'from-rose-600/45 via-pink-500/25 to-[#0B0F19]',
};

export const PublicProfileModal: React.FC<PublicProfileModalProps> = ({
  targetUser,
  currentUser,
  posts,
  isFollowing,
  onClose,
  onToggleFollow,
  onSendMessage,
  onStartCall,
}) => {
  const userPosts = useMemo(() => {
    if (!targetUser) return [];
    const targetUsername = targetUser.username.trim().toLowerCase();
    return posts.filter(
      (p) =>
        p.authorId === targetUser.id ||
        (Boolean(p.authorUsername) &&
          p.authorUsername!.trim().toLowerCase() === targetUsername)
    );
  }, [posts, targetUser]);

  if (!targetUser) {
    return null;
  }

  const isOwnProfile = targetUser.id === currentUser.id;
  const coverGradient =
    COVER_THEME_GRADIENTS[targetUser.coverTheme] || COVER_THEME_GRADIENTS.baku;
  const postCount = Math.max(targetUser.stats?.posts || 0, userPosts.length);
  const followerCount = Math.max(
    0,
    (targetUser.stats?.followers || 0) + (isFollowing && !isOwnProfile ? 1 : 0)
  );
  const followingCount = targetUser.stats?.following || 0;

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${targetUser.fullName} profili`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-[#0E1525] shadow-2xl overflow-hidden my-auto max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Cover Header */}
        <div className={`relative h-28 sm:h-32 bg-gradient-to-br ${coverGradient} shrink-0`}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Profili bağla"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-slate-200 hover:text-white hover:bg-black/75 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="px-4 sm:px-6 pb-6 overflow-y-auto space-y-5">
          {/* Avatar + Identity Row */}
          <div className="relative -mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex items-end gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={targetUser.avatarUrl}
                  alt={targetUser.fullName}
                  referrerPolicy="no-referrer"
                  className={`w-22 h-22 sm:w-24 sm:h-24 rounded-full object-cover bg-[#0B0F19] ${
                    targetUser.isVip
                      ? 'border-[3px] border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                      : 'border-[3px] border-[#0E1525] ring-2 ring-white/15'
                  }`}
                />
                {targetUser.isVip && (
                  <span
                    title="VIP Üzv"
                    className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-200 text-slate-950 flex items-center justify-center border-2 border-[#0E1525] shadow"
                  >
                    <Crown className="w-3.5 h-3.5" />
                  </span>
                )}
                <span
                  title={targetUser.isOnline ? 'Onlayn' : 'Oflayn'}
                  className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-[#0E1525] ${
                    targetUser.isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                />
              </div>

              <div className="min-w-0 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                    {targetUser.fullName}
                  </h2>
                  {targetUser.isVip && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[10px] font-extrabold">
                      <Crown className="w-3 h-3" />
                      <span>VIP</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                  <span className="text-slate-300 font-medium">@{targetUser.username}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    <span>{targetUser.city || 'Bakı, Azərbaycan'}</span>
                  </span>
                  <span>·</span>
                  <span
                    className={`font-semibold ${
                      targetUser.isOnline ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    {targetUser.isOnline ? 'Onlayn' : 'Oflayn'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-mono-num font-semibold text-amber-300">
                Lv.{targetUser.level || 1}
              </span>
            </div>
          </div>

          {/* Bio */}
          {targetUser.bio && (
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-[#131C30] border border-white/10 rounded-2xl px-4 py-3">
              {targetUser.bio}
            </p>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-[#131C30] p-3 text-center">
              <p className="font-mono-num text-base sm:text-lg font-bold text-white">
                {postCount}
              </p>
              <p className="text-[11px] text-slate-400">Paylaşım</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#131C30] p-3 text-center">
              <p className="font-mono-num text-base sm:text-lg font-bold text-white">
                {followerCount.toLocaleString('az-AZ')}
              </p>
              <p className="text-[11px] text-slate-400">İzləyici</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#131C30] p-3 text-center">
              <p className="font-mono-num text-base sm:text-lg font-bold text-white">
                {followingCount.toLocaleString('az-AZ')}
              </p>
              <p className="text-[11px] text-slate-400">İzlənilən</p>
            </div>
          </div>

          {/* Action Buttons */}
          {!isOwnProfile && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => onToggleFollow(targetUser.id)}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  isFollowing
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                    : 'border-amber-400/45 bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck className="w-4 h-4" />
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
                  onSendMessage(targetUser.id);
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-sky-400/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Mesaj Göndər</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartCall(targetUser, 'voice');
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Səsli ({CALL_RATES.voice})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartCall(targetUser, 'video');
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-rose-400/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Video className="w-4 h-4" />
                <span>Görüntülü ({CALL_RATES.video})</span>
              </button>
            </div>
          )}

          {/* User's Public Posts */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Paylaşımları ({userPosts.length})</span>
              </h3>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>Açıq Profil</span>
              </span>
            </div>

            {userPosts.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#131C30] p-6 text-center text-xs text-slate-400">
                Bu istifadəçi hələ ictimai paylaşım etməyib.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {userPosts.slice(0, 8).map((post) => {
                  const previewImage = post.imageUrl || post.carouselImages?.[0];
                  return (
                    <article
                      key={post.id}
                      className="rounded-2xl border border-white/10 bg-[#131C30] overflow-hidden flex flex-col"
                    >
                      {post.videoUrl ? (
                        <div className="relative aspect-video bg-black flex items-center justify-center">
                          <video
                            src={post.videoUrl}
                            poster={previewImage}
                            muted
                            playsInline
                            className="w-full h-full object-cover opacity-85"
                          />
                          <span className="absolute inset-0 flex items-center justify-center">
                            <span className="w-9 h-9 rounded-full bg-black/65 border border-white/25 text-white flex items-center justify-center">
                              <Play className="w-4 h-4 fill-white" />
                            </span>
                          </span>
                        </div>
                      ) : previewImage ? (
                        <div className="aspect-video bg-black overflow-hidden">
                          <img
                            src={previewImage}
                            alt={post.title || targetUser.fullName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : null}

                      <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                        <div>
                          {post.title && (
                            <p className="text-xs font-bold text-white line-clamp-1">
                              {post.title}
                            </p>
                          )}
                          <p className="text-xs text-slate-300 line-clamp-2 mt-0.5">
                            {post.caption || 'Paylaşım'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-white/5">
                          <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                            <Heart className="w-3 h-3 fill-rose-400" />
                            <span>{post.likes}</span>
                          </span>
                          <span>{post.createdAt}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
