import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  Coins,
  Disc3,
  Heart,
  Megaphone,
  MessageCircle,
  Music2,
  Play,
  Plus,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { FeedPost } from '../types/pultok';
import { ApkDownloadButton } from './ApkDownloadButton';

interface HomeFeedViewProps {
  posts: FeedPost[];
  followingIds: string[];
  coins: number;
  unreadNotificationsCount?: number;
  announcementBanner?: string;
  apkDownloadUrl?: string;
  hideAds?: boolean;
  initialPostId?: string | null;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onSharePost: (postId: string) => void;
  onToggleFollow: (authorId: string, authorName: string) => void;
  onOpenWallet: () => void;
  onOpenNotifications?: () => void;
  onOpenCreatorChat: (authorId: string) => void;
}

function formatCompactCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export const HomeFeedView: React.FC<HomeFeedViewProps> = ({
  posts,
  followingIds,
  coins,
  unreadNotificationsCount = 0,
  announcementBanner,
  apkDownloadUrl,
  hideAds = false,
  initialPostId = null,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onSharePost,
  onToggleFollow,
  onOpenWallet,
  onOpenNotifications,
  onOpenCreatorChat,
}) => {
  const [feedFilter, setFeedFilter] = useState<'for_you' | 'following'>('for_you');
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [pausedPostIds, setPausedPostIds] = useState<Record<string, boolean>>({});
  const [isMuted, setIsMuted] = useState(true);
  const [heartBurstPostId, setHeartBurstPostId] = useState<string | null>(null);
  const [expandedCaptionIds, setExpandedCaptionIds] = useState<Record<string, boolean>>({});
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });

  const safePosts = Array.isArray(posts) ? posts : [];
  const safeFollowingIds = Array.isArray(followingIds) ? followingIds : [];

  const visiblePosts =
    feedFilter === 'following'
      ? safePosts.filter((p) => safeFollowingIds.includes(p.authorId))
      : safePosts;

  useEffect(() => {
    if (!initialPostId || !containerRef.current) return;
    const target = containerRef.current.querySelector(
      `[data-post-id="${initialPostId}"]`
    ) as HTMLElement | null;
    if (target) {
      target.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    }
  }, [initialPostId]);

  const activeCommentPost =
    safePosts.find((p) => p.id === activeCommentPostId) || null;

  const handleMediaTap = (post: FeedPost) => {
    const now = Date.now();
    if (lastTapRef.current.id === post.id && now - lastTapRef.current.time < 280) {
      if (!post.isLiked) {
        onToggleLike(post.id);
      }
      setHeartBurstPostId(post.id);
      window.setTimeout(() => {
        setHeartBurstPostId((prev) => (prev === post.id ? null : prev));
      }, 750);
      lastTapRef.current = { id: '', time: 0 };
      return;
    }

    lastTapRef.current = { id: post.id, time: now };
    if (post.mediaType === 'video') {
      setPausedPostIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }));
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentPost || !commentText.trim()) return;
    onAddComment(activeCommentPost.id, commentText.trim());
    setCommentText('');
  };

  return (
    <div className="relative w-full h-[100dvh] bg-black overflow-hidden flex flex-col items-center">
      {/* Top Floating Feed Switcher + APK + Wallet Pill */}
      <div className="absolute top-0 left-0 right-0 z-20 pt-[max(12px,env(safe-area-inset-top))] px-3 sm:px-4 pb-3 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 via-black/30 to-transparent pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Bildirişlər"
              className="md:hidden relative min-w-[36px] min-h-[36px] rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4 text-amber-300" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          )}
          {!hideAds && (
            <ApkDownloadButton compact={true} apkDownloadUrl={apkDownloadUrl} />
          )}
        </div>

        <div className="flex items-center gap-4 sm:gap-5 pointer-events-auto mx-auto md:mx-0">
          <button
            type="button"
            onClick={() => setFeedFilter('following')}
            className={`relative py-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              feedFilter === 'following' ? 'text-white' : 'text-white/60 hover:text-white/85'
            }`}
          >
            <span>İzlədiklərim</span>
            {feedFilter === 'following' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setFeedFilter('for_you')}
            className={`relative py-1.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              feedFilter === 'for_you' ? 'text-white' : 'text-white/60 hover:text-white/85'
            }`}
          >
            <span>Sənin Üçün</span>
            {feedFilter === 'for_you' && (
              <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenWallet}
          className="pointer-events-auto min-h-[36px] px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-amber-400/40 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/75 transition-colors tabular-nums shrink-0"
        >
          <Coins className="w-3.5 h-3.5 text-amber-400" />
          <span>{coins}</span>
        </button>
      </div>

      {/* Slim Admin Announcement Strip (Hidden inside APK/standalone mode) */}
      {!hideAds && announcementBanner?.trim() && !bannerDismissed && (
        <div className="absolute top-[calc(58px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 w-[min(92vw,420px)] rounded-xl bg-black/65 backdrop-blur-md border border-amber-400/35 px-3 py-1.5 flex items-center gap-2 text-[11px] text-amber-100 shadow-lg">
          <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate flex-1">{announcementBanner}</span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Elanı gizlət"
            className="text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Vertical Snap Scrolling Feed */}
      {visiblePosts.length === 0 ? (
        <div className="flex-1 w-full flex flex-col items-center justify-center p-6 text-center text-slate-200">
          {feedFilter === 'following' ? (
            <>
              <p className="font-display text-lg font-bold text-white">
                Hələ izlədiyiniz yaradıcı yoxdur
              </p>
              <p className="text-xs text-slate-400 mt-1.5 max-w-xs">
                "Sənin Üçün" bölməsində yaradıcıların profilindəki + işarəsinə toxunaraq onları izləyin.
              </p>
              <button
                type="button"
                onClick={() => setFeedFilter('for_you')}
                className="mt-4 min-h-[44px] px-5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Sənin Üçün Bölməsinə Qayıt
              </button>
            </>
          ) : (
            <>
              <p className="font-display text-lg font-bold text-white">
                Hələ paylaşım yoxdur
              </p>
              <p className="text-xs text-slate-400 mt-1.5 max-w-xs">
                Aşağıdakı "+" düyməsinə toxunaraq ilk foto və ya videonu paylaşın!
              </p>
            </>
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="w-full h-[100dvh] overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        >
          {visiblePosts.map((post) => {
            const isFollowing = safeFollowingIds.includes(post.authorId);
            const isPaused = Boolean(pausedPostIds[post.id]);
            const isExpanded = Boolean(expandedCaptionIds[post.id]);
            const postComments = Array.isArray(post.comments) ? post.comments : [];

            return (
              <article
                key={post.id}
                data-post-id={post.id}
                className="relative w-full h-[100dvh] snap-start snap-always flex items-center justify-center bg-[#060911] overflow-hidden"
              >
                {/* Theatre container: full-screen on mobile, crisp 9:16 theatre frame on desktop */}
                <div
                  onClick={() => handleMediaTap(post)}
                  className="relative w-full h-full md:max-w-[460px] md:h-[calc(100dvh-24px)] md:rounded-3xl overflow-hidden bg-[#0D1322] cursor-pointer select-none shadow-2xl"
                >
                  {post.mediaType === 'video' ? (
                    <VideoSlide
                      src={post.mediaUrl}
                      isPaused={isPaused}
                      isMuted={isMuted}
                    />
                  ) : (
                    <img
                      src={post.mediaUrl}
                      alt={post.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Contrast Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35 pointer-events-none" />

                  {/* Play/Pause Center Indicator for Video */}
                  {post.mediaType === 'video' && isPaused && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white">
                        <Play className="w-8 h-8 fill-white ml-1" />
                      </div>
                    </div>
                  )}

                  {/* Double-tap Heart Burst */}
                  {heartBurstPostId === post.id && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                      <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping" />
                    </div>
                  )}

                  {/* Mute Toggle for Video */}
                  {post.mediaType === 'video' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMuted((prev) => !prev);
                      }}
                      aria-label={isMuted ? 'Səsi aç' : 'Səsi bağla'}
                      className="absolute top-16 right-3 z-20 w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
                    >
                      {isMuted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  {/* Right Vertical Action Bar */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-3 bottom-[calc(88px+env(safe-area-inset-bottom))] md:bottom-8 z-20 flex flex-col items-center gap-4"
                  >
                    {/* Creator Avatar + Follow (+) */}
                    <div className="relative mb-1">
                      <button
                        type="button"
                        onClick={() => onOpenCreatorChat(post.authorId)}
                        className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-rose-500 cursor-pointer block"
                        aria-label={`${post.authorName} profilinə bax`}
                      >
                        <img
                          src={post.authorAvatarUrl}
                          alt={post.authorName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-full object-cover border-2 border-black"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFollow(post.authorId, post.authorName)}
                        aria-label={isFollowing ? 'İzlənilir' : 'İzlə'}
                        className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center border-2 border-black shadow cursor-pointer transition-colors ${
                          isFollowing
                            ? 'bg-emerald-500 text-white'
                            : 'bg-rose-500 text-white hover:bg-rose-400'
                        }`}
                      >
                        {isFollowing ? (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        )}
                      </button>
                    </div>

                    {/* Bəyən (Heart) */}
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-90 transition-transform"
                    >
                      <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                        <Heart
                          className={`w-7 h-7 transition-colors ${
                            post.isLiked
                              ? 'text-rose-500 fill-rose-500'
                              : 'text-white'
                          }`}
                        />
                      </span>
                      <span className="text-[11px] font-bold text-white tabular-nums drop-shadow">
                        {formatCompactCount(post.likesCount)}
                      </span>
                    </button>

                    {/* Şərh (Comment) */}
                    <button
                      type="button"
                      onClick={() => setActiveCommentPostId(post.id)}
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-90 transition-transform"
                    >
                      <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                        <MessageCircle className="w-7 h-7 text-white" />
                      </span>
                      <span className="text-[11px] font-bold text-white tabular-nums drop-shadow">
                        {formatCompactCount(postComments.length)}
                      </span>
                    </button>

                    {/* Əlfəcin (Bookmark) */}
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(post.id)}
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-90 transition-transform"
                    >
                      <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                        <Bookmark
                          className={`w-7 h-7 transition-colors ${
                            post.isBookmarked
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-white'
                          }`}
                        />
                      </span>
                      <span className="text-[11px] font-bold text-white tabular-nums drop-shadow">
                        {formatCompactCount(post.bookmarksCount)}
                      </span>
                    </button>

                    {/* Paylaş (Share) */}
                    <button
                      type="button"
                      onClick={() => onSharePost(post.id)}
                      className="min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-90 transition-transform"
                    >
                      <span className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-sm flex items-center justify-center">
                        <Share2 className="w-6 h-6 text-white" />
                      </span>
                      <span className="text-[11px] font-bold text-white tabular-nums drop-shadow">
                        {formatCompactCount(post.sharesCount)}
                      </span>
                    </button>

                    {/* Spinning Music Disc Icon */}
                    <div className="mt-1 w-11 h-11 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-900 border-2 border-white/25 flex items-center justify-center shadow-lg animate-[spin_5s_linear_infinite]">
                      <Disc3 className="w-6 h-6 text-amber-300" />
                    </div>
                  </div>

                  {/* Bottom Left Author, Caption & Audio Info */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute left-3.5 right-20 bottom-[calc(82px+env(safe-area-inset-bottom))] md:bottom-6 z-20 space-y-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCreatorChat(post.authorId)}
                        className="font-display text-[15px] font-extrabold text-white drop-shadow hover:underline cursor-pointer"
                      >
                        @{post.authorUsername}
                      </button>
                      <span className="text-xs text-white/75">· {post.authorName}</span>
                    </div>

                    <p
                      onClick={() =>
                        setExpandedCaptionIds((prev) => ({
                          ...prev,
                          [post.id]: !prev[post.id],
                        }))
                      }
                      className={`text-[13px] leading-snug text-white/95 drop-shadow cursor-pointer ${
                        isExpanded ? '' : 'line-clamp-2'
                      }`}
                    >
                      {post.caption}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-white/90 pt-0.5">
                      <Music2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="truncate font-medium">{post.audioTitle}</span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Comments Bottom Sheet Drawer */}
      {activeCommentPost && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end md:items-center justify-center"
          onClick={() => setActiveCommentPostId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md h-[68dvh] md:h-[540px] rounded-t-3xl md:rounded-3xl bg-[#111625] border-t md:border border-white/15 flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
          >
            <div className="pt-2.5 pb-3 px-4 border-b border-white/10 flex items-center justify-between">
              <div className="w-8" />
              <div className="text-center">
                <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-2 md:hidden" />
                <h3 className="text-sm font-bold text-white tabular-nums">
                  {(Array.isArray(activeCommentPost.comments)
                    ? activeCommentPost.comments
                    : []
                  ).length}{' '}
                  Şərh
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCommentPostId(null)}
                aria-label="Bağla"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {(Array.isArray(activeCommentPost.comments)
                ? activeCommentPost.comments
                : []
              ).length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                  <MessageCircle className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-xs">Hələ şərh yoxdur. İlk şərhi sən yaz!</p>
                </div>
              ) : (
                (Array.isArray(activeCommentPost.comments)
                  ? activeCommentPost.comments
                  : []
                ).map((c) => (
                  <div key={c.id} className="flex items-start gap-3">
                    <img
                      src={c.authorAvatarUrl}
                      alt={c.authorName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-white">{c.authorName}</span>
                        <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200 mt-0.5 leading-relaxed">
                        {c.text}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="p-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0B0F19] flex items-center gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Şərh əlavə et..."
                className="flex-1 min-h-[44px] rounded-full bg-white/8 border border-white/10 px-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                aria-label="Şərh göndər"
                className="min-w-[44px] min-h-[44px] rounded-full bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const VideoSlide: React.FC<{
  src: string;
  isPaused: boolean;
  isMuted: boolean;
}> = ({ src, isPaused, isMuted }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  }, [isPaused]);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay
      loop
      playsInline
      muted={isMuted}
      className="w-full h-full object-cover"
    />
  );
};
