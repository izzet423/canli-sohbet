import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  Flame,
  Flag,
  Gift,
  Heart,
  Layers,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Radio,
  Search,
  Send,
  Share2,
  Sparkles,
  Swords,
  UserCheck,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AdSenseConfig,
  AffiliateProduct,
  ApkConfig,
  GiftDefinition,
  GiftType,
  LiveRoom,
  NativeSponsorConfig,
  PostItem,
  StoryItem,
  StudioFilterId,
  UserProfile,
} from '../types/pultok';
import { getStudioFilterCss } from '../lib/studioPresets';
import { getRoomTheme } from '../lib/roomThemes';
import { AdSenseBanner } from './AdSenseBanner';
import { ApkDownloadCard } from './ApkDownloadCard';
import { GiftPickerModal } from './GiftPickerModal';
import { NativeSponsorSection } from './NativeSponsorSection';

interface DiscoverViewProps {
  profile: UserProfile;
  users?: UserProfile[];
  posts: PostItem[];
  stories: StoryItem[];
  liveRooms?: LiveRoom[];
  followingIds: string[];
  adSenseConfig: AdSenseConfig;
  apkConfig?: ApkConfig;
  nativeSponsorConfig: NativeSponsorConfig;
  affiliateProducts: AffiliateProduct[];
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
  onOpenCreatePost: () => void;
  onOpenCreateStory: () => void;
  onOpenRooms: () => void;
  onEnterRoom?: (roomId: string) => void;
  onStartLiveBroadcast?: () => void;
  onOpenRecommendations: () => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => boolean | void;
  onRecordView: (postId: string) => void;
  onSendGift: (postId: string, giftId: GiftType) => { ok: boolean; message: string };
  onPreviewGift: (gift: GiftDefinition, creatorName: string) => void;
  onToggleFollowCreator: (userId: string) => void;
  onOpenMessages: (userId?: string) => void;
  onOpenUserProfile?: (userOrPartial: Partial<UserProfile> & { id?: string; username?: string; fullName?: string; avatarUrl?: string }) => void;
  onReportPost: (postId: string, reason: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const FeedVideoPlayer: React.FC<{
  src: string;
  poster?: string;
  filterId?: StudioFilterId;
  isVerticalReel?: boolean;
  onPlayFirst?: () => void;
}> = ({ src, poster, filterId, isVerticalReel = false, onPlayFirst }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const recordedRef = useRef(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.play()
              .then(() => {
                setIsPlaying(true);
                if (!recordedRef.current) {
                  recordedRef.current = true;
                  onPlayFirst?.();
                }
              })
              .catch(() => {
                setIsPlaying(false);
              });
          } else {
            el.pause();
            setIsPlaying(false);
          }
        });
      },
      { threshold: 0.6 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [onPlayFirst]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  };

  return (
    <div
      onClick={togglePlay}
      className={`relative rounded-xl overflow-hidden bg-black border border-white/10 flex items-center justify-center cursor-pointer group ${
        isVerticalReel
          ? 'aspect-[9/16] max-h-[500px] max-w-[330px] mx-auto w-full'
          : 'aspect-video sm:max-h-[440px] w-full'
      }`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted={isMuted}
        loop
        playsInline
        preload="metadata"
        style={{ filter: getStudioFilterCss(filterId) }}
        className={`w-full h-full bg-black ${isVerticalReel ? 'object-cover' : 'object-contain'}`}
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {!isPlaying && (
          <span className="w-14 h-14 rounded-full bg-black/65 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm">
            <Play className="w-6 h-6 fill-current ml-0.5" />
          </span>
        )}
      </div>
      <div className="absolute bottom-3 right-3 flex items-center gap-2 z-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          aria-label={isPlaying ? 'Videonu saxla' : 'Videonu oynat'}
          className="w-9 h-9 rounded-full bg-black/65 border border-white/20 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'Səsi aç' : 'Səsi bağla'}
          className="w-9 h-9 rounded-full bg-black/65 border border-white/20 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profile,
  users = [],
  posts,
  stories,
  liveRooms = [],
  followingIds,
  adSenseConfig,
  apkConfig,
  nativeSponsorConfig,
  affiliateProducts,
  giftSoundEnabled,
  onToggleGiftSound,
  onOpenCreatePost,
  onOpenCreateStory,
  onOpenRooms,
  onEnterRoom,
  onStartLiveBroadcast,
  onOpenRecommendations,
  onToggleLike,
  onAddComment,
  onRecordView,
  onSendGift,
  onPreviewGift,
  onToggleFollowCreator,
  onOpenMessages,
  onOpenUserProfile,
  onReportPost,
  onNotify,
}) => {
  const isAuthorVip = (post: PostItem) =>
    Boolean(post.authorIsVip) ||
    (post.authorId === profile.id && Boolean(profile.isVip)) ||
    users.some((u) => u.id === post.authorId && Boolean(u.isVip));

  // Public real-user feed only, prioritizing VIP members at the top
  const rawPublicPosts = posts.filter((p) => !p.isSeed);
  const publicPosts = [
    ...rawPublicPosts.filter(isAuthorVip),
    ...rawPublicPosts.filter((p) => !isAuthorVip(p)),
  ];
  const activeRoomsList = liveRooms.filter((r) => r.isActive !== false);

  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [feedViewMode, setFeedViewMode] = useState<'tiktok' | 'classic'>('tiktok');
  const [tiktokFilter, setTiktokFilter] = useState<'all' | 'live' | 'posts'>('all');
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [giftPickerPostId, setGiftPickerPostId] = useState<string | null>(null);
  const [openReportPostId, setOpenReportPostId] = useState<string | null>(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [slideIdxByPostId, setSlideIdxByPostId] = useState<Record<string, number>>({});

  const giftTargetPost = publicPosts.find((p) => p.id === giftPickerPostId) || null;
  const activeStory =
    activeStoryIndex !== null && stories[activeStoryIndex] ? stories[activeStoryIndex] : null;

  const handleSharePost = async (post: PostItem) => {
    const shareUrl = `https://pultok.com/?post=${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title || 'PulTok Paylaşımı',
          text: post.caption,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        onNotify('Paylaşım linki kopyalandı!', 'success');
      }
    } catch {
      onNotify(`Link: ${shareUrl}`, 'success');
    }
  };

  const handleCommentSubmit = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    const ok = onAddComment(postId, text);
    if (ok !== false) {
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Stories (Canlı Statuslar / Hekayələr) Strip */}
      <section
        aria-label="Statuslar və Hekayələr"
        className="rounded-2xl border border-white/10 bg-[#131A2A] p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
            <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
              Statuslar / Hekayələr
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onStartLiveBroadcast && (
              <button
                type="button"
                onClick={onStartLiveBroadcast}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-500 text-white hover:brightness-110 text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-rose-500/20 shrink-0"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Canlı Yayım Aç</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenRooms}
              className="px-3 py-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Canlı Otaqlar</span>
            </button>
          </div>
        </div>

        <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-1 max-w-full">
          {/* + Status Paylaş button */}
          <button
            type="button"
            onClick={onOpenCreateStory}
            className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
          >
            <div className="relative w-16 h-16 rounded-full p-[2px] border-2 border-dashed border-cyan-400/70 group-hover:border-amber-400 transition-colors">
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="w-full h-full rounded-full object-cover opacity-80 group-hover:opacity-100"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-gradient-to-tr from-cyan-400 to-amber-400 text-slate-950 flex items-center justify-center border-2 border-[#131A2A] shadow">
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </div>
            <span className="text-[11px] font-medium text-cyan-300 group-hover:text-amber-300 whitespace-nowrap">
              + Status Paylaş
            </span>
          </button>

          {stories.length === 0 ? (
            <div className="flex items-center h-16 px-3 text-xs text-slate-400">
              İlk foto, video və ya yazılı statusu sən paylaş — bütün istifadəçilər görsün.
            </div>
          ) : (
            stories.map((story, idx) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setActiveStoryIndex(idx)}
                className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer max-w-[74px]"
              >
                <div className="w-16 h-16 rounded-full p-[2.5px] bg-gradient-to-tr from-cyan-400 via-amber-400 to-rose-500 group-hover:scale-105 transition-transform">
                  <img
                    src={story.authorAvatarUrl || profile.avatarUrl}
                    alt={story.authorName}
                    className="w-full h-full rounded-full object-cover border-2 border-[#131A2A]"
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-200 truncate w-full text-center">
                  {story.authorName}
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      {apkConfig && (
        <ApkDownloadCard
          apkConfig={apkConfig}
          onNotify={onNotify}
          variant="banner"
        />
      )}

      {/* User Search Bar for Public Profiles */}
      {users.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-3.5 sm:p-4 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              placeholder="İstifadəçi axtar (ad və ya @username)..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] pl-10 pr-9 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
            />
            {userSearchQuery && (
              <button
                type="button"
                onClick={() => setUserSearchQuery('')}
                aria-label="Axtarışı təmizlə"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {userSearchQuery.trim() && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1 max-h-56 overflow-y-auto">
              {users
                .filter((u) => {
                  const q = userSearchQuery.trim().toLowerCase().replace(/^@+/, '');
                  return (
                    u.id !== 'guest' &&
                    !u.isSuspended &&
                    (u.fullName.toLowerCase().includes(q) ||
                      u.username.toLowerCase().includes(q) ||
                      (u.city || '').toLowerCase().includes(q))
                  );
                })
                .slice(0, 9)
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onOpenUserProfile?.(u)}
                    className="flex items-center gap-2.5 p-2 rounded-xl border border-white/10 bg-[#0B0F19] hover:border-amber-400/50 text-left cursor-pointer transition-colors"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={u.avatarUrl}
                        alt={u.fullName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-white/15"
                      />
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0B0F19] ${
                          u.isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">{u.fullName}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        @{u.username} · {u.city}
                      </p>
                    </div>
                  </button>
                ))}
              {users.filter((u) => {
                const q = userSearchQuery.trim().toLowerCase().replace(/^@+/, '');
                return (
                  u.id !== 'guest' &&
                  !u.isSuspended &&
                  (u.fullName.toLowerCase().includes(q) ||
                    u.username.toLowerCase().includes(q) ||
                    (u.city || '').toLowerCase().includes(q))
                );
              }).length === 0 && (
                <p className="col-span-full text-xs text-slate-400 py-2 text-center">
                  Axtarışa uyğun istifadəçi tapılmadı.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* TikTok / Hina VIP Discovery Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-500/25 bg-gradient-to-r from-[#130b29] via-[#171230] to-[#12192B] p-4 shadow-[0_10px_32px_rgba(88,28,135,0.22)]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
              Kəşf Et · VIP TikTok &amp; Canlı Axın
            </h2>
          </div>
          <p className="text-xs text-slate-300">
            Aktiv Canlı Otaqlar, PK Taç Savaşları və qısa paylaşımlar tək dikey axında
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#0B0F19] p-1">
            <button
              type="button"
              onClick={() => setFeedViewMode('tiktok')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                feedViewMode === 'tiktok'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>TikTok Axını</span>
            </button>
            <button
              type="button"
              onClick={() => setFeedViewMode('classic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                feedViewMode === 'classic'
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Klassik</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreatePost}
            className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Paylaş</span>
          </button>
        </div>
      </div>

      {/* TikTok-Style Vertical Discovery Showcase */}
      {feedViewMode === 'tiktok' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: `Hamısı (${activeRoomsList.length + publicPosts.length})` },
                  { id: 'live', label: `Canlı & PK (${activeRoomsList.length})` },
                  { id: 'posts', label: `Videolar & Postlar (${publicPosts.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTiktokFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                    tiktokFilter === tab.id
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                      : 'border-white/10 bg-[#131A2A] text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400">
              Aşağı sürüşdürün · 1 kliklə canlı otağa daxil olun
            </span>
          </div>

          {activeRoomsList.length === 0 && publicPosts.length === 0 ? (
            <section className="rounded-3xl border border-purple-500/25 bg-gradient-to-b from-[#170c30] to-[#0B0F19] p-8 sm:p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-tr from-purple-500/25 via-amber-400/25 to-rose-500/25 border border-amber-400/35 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-amber-400" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-lg font-bold text-white">
                  İlk Canlı Otağı və ya Video Paylaşımını Sən Başlat!
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  Canlı yayım açın, PK Taç Savaşına başlayın və ya qısa video paylaşın — bütün PulTok üzvləri dikey axında görəcək.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {onStartLiveBroadcast && (
                  <button
                    type="button"
                    onClick={onStartLiveBroadcast}
                    className="px-5 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white text-sm font-bold hover:brightness-110 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                    <span>Canlı Yayım Aç</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenCreatePost}
                  className="px-5 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>+ Paylaşım Et</span>
                </button>
              </div>
            </section>
          ) : (
            <div className="max-w-lg mx-auto h-[72vh] min-h-[540px] max-h-[760px] overflow-y-auto snap-y snap-mandatory space-y-4 pr-0.5 no-scrollbar rounded-3xl">
              {/* Active Live Rooms & PK Battles inside TikTok Vertical Snap Feed */}
              {(tiktokFilter === 'all' || tiktokFilter === 'live') &&
                activeRoomsList.map((room) => {
                  const theme = getRoomTheme(room);
                  const isPkLive = Boolean(
                    room.pkBattle?.isActive && room.pkBattle.endsAt > Date.now()
                  );
                  const blueScore = room.pkBattle?.blueScore ?? 0;
                  const pinkScore = room.pkBattle?.pinkScore ?? 0;
                  const totalPk = blueScore + pinkScore;
                  const bluePct = totalPk > 0 ? Math.round((blueScore / totalPk) * 100) : 50;
                  const seatedOccupants = room.seats.filter((s) => Boolean(s.occupantId));

                  return (
                    <article
                      key={`snap-room-${room.id}`}
                      className="snap-start relative h-[70vh] min-h-[520px] max-h-[740px] w-full rounded-3xl overflow-hidden border border-purple-400/35 bg-[#120726] shadow-[0_20px_50px_rgba(88,28,135,0.35)] flex flex-col justify-between"
                    >
                      <img
                        src={theme.imageUrl}
                        alt={room.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-45 scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-b from-[#130728]/85 via-[#180a33]/55 to-[#080513]/95" />

                      {/* Top Live + Viewer Count Badges */}
                      <div className="relative z-10 p-4 flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-extrabold shadow-[0_0_14px_rgba(225,29,72,0.75)]">
                            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                            <span>CANLI</span>
                          </span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-xs font-mono-num font-bold text-white backdrop-blur-md">
                            <Eye className="w-3.5 h-3.5 text-cyan-300" />
                            <span>{room.participantCount}</span>
                          </span>
                          {isPkLive && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 text-[11px] font-extrabold shadow">
                              <Swords className="w-3.5 h-3.5" />
                              <span>PK TAÇ SAVAŞI</span>
                            </span>
                          )}
                        </div>

                        <span className="px-2.5 py-1 rounded-lg bg-purple-950/80 border border-amber-400/30 text-[11px] font-bold text-amber-300">
                          {room.seatCount || room.seats.length} VIP Yer
                        </span>
                      </div>

                      {/* Center Stage Host Throne + Mini VIP Mic Orbit Preview */}
                      <div className="relative z-10 px-5 flex flex-col items-center text-center space-y-4 my-auto">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenUserProfile?.({
                              id: room.ownerId,
                              fullName: room.ownerName,
                              username: room.ownerUsername,
                              avatarUrl: room.ownerAvatarUrl,
                              isVip: true,
                            })
                          }
                          className="relative group cursor-pointer"
                        >
                          <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-amber-400/40 via-purple-500/30 to-pink-500/40 blur-md animate-pulse" />
                          <Crown className="w-7 h-7 text-amber-300 mx-auto mb-1 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]" />
                          <img
                            src={room.ownerAvatarUrl || profile.avatarUrl}
                            alt={room.ownerName}
                            referrerPolicy="no-referrer"
                            className="relative w-24 h-24 rounded-full object-cover border-3 border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.55)] group-hover:scale-105 transition-transform"
                          />
                        </button>

                        <div className="space-y-1 max-w-xs">
                          <h3 className="font-display text-xl font-extrabold text-white drop-shadow">
                            {room.title}
                          </h3>
                          <p className="text-xs text-amber-200/90 font-semibold">
                            {room.ownerName} · @{room.ownerUsername} · {room.category}
                          </p>
                        </div>

                        {/* Live PK Battle Bar Preview */}
                        {isPkLive && (
                          <div className="w-full max-w-xs rounded-2xl border border-amber-400/35 bg-black/55 backdrop-blur-md p-3 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold font-mono-num">
                              <span className="text-sky-300">Mavi: {blueScore} 🪙</span>
                              <span className="text-amber-300">TAÇ SAVAŞI</span>
                              <span className="text-pink-300">{pinkScore} 🪙 :Çəhrayı</span>
                            </div>
                            <div className="h-2.5 w-full rounded-full overflow-hidden bg-pink-500/70 flex">
                              <div
                                style={{ width: `${bluePct}%` }}
                                className="h-full bg-gradient-to-r from-sky-400 to-blue-500 transition-all duration-300"
                              />
                            </div>
                          </div>
                        )}

                        {/* Seated Speakers Preview */}
                        {seatedOccupants.length > 0 && (
                          <div className="flex items-center justify-center -space-x-2">
                            {seatedOccupants.slice(0, 5).map((seat) => (
                              <img
                                key={seat.seatNumber}
                                src={seat.occupantAvatarUrl || profile.avatarUrl}
                                alt={seat.occupantName || 'Spiker'}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover border-2 border-purple-900 bg-slate-900"
                              />
                            ))}
                            {seatedOccupants.length > 5 && (
                              <span className="w-8 h-8 rounded-full bg-purple-900 border-2 border-purple-700 text-[10px] font-bold text-amber-300 flex items-center justify-center">
                                +{seatedOccupants.length - 5}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Bottom CTA & Right-Side Info */}
                      <div className="relative z-10 p-4 pt-2 flex items-end justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2 text-xs text-slate-300 font-mono-num">
                            <span>🪙 {room.totalGiftsCoins || 0} Hədiyyə</span>
                            <span>·</span>
                            <span>
                              {room.entryPrice && room.entryPrice > 0
                                ? `Giriş: ${room.entryPrice} Sikkə`
                                : 'Pulsuz Giriş'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => (onEnterRoom ? onEnterRoom(room.id) : onOpenRooms())}
                            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-extrabold text-sm shadow-[0_8px_24px_rgba(251,191,36,0.45)] hover:brightness-105 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Radio className="w-4 h-4" />
                            <span>Canlı Otağa Qoşul</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}

              {/* Vertical TikTok-style Post Cards */}
              {(tiktokFilter === 'all' || tiktokFilter === 'posts') &&
                publicPosts.map((post) => {
                  const authorId = post.authorId || profile.id;
                  const authorVip = isAuthorVip(post);
                  const isOwnPost = authorId === profile.id;
                  const isFollowing = followingIds.includes(authorId);
                  const isCommentsOpen = openCommentsPostId === post.id;
                  const coverSlide =
                    post.carouselImages && post.carouselImages.length > 0
                      ? post.carouselImages[0]
                      : post.imageUrl;

                  return (
                    <article
                      key={`snap-post-${post.id}`}
                      className="snap-start relative h-[70vh] min-h-[520px] max-h-[740px] w-full rounded-3xl overflow-hidden border border-white/15 bg-[#090D16] shadow-2xl flex flex-col justify-end"
                    >
                      {/* Full-Bleed Media Backdrop */}
                      <div className="absolute inset-0">
                        {post.videoUrl ? (
                          <FeedVideoPlayer
                            src={post.videoUrl}
                            poster={post.imageUrl}
                            filterId={post.filterId}
                            isVerticalReel
                            onPlayFirst={() => onRecordView(post.id)}
                          />
                        ) : coverSlide ? (
                          <img
                            src={coverSlide}
                            alt={post.title || 'Paylaşım'}
                            style={{ filter: getStudioFilterCss(post.filterId) }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#1d0b3a] via-[#131A2A] to-[#0b2338] flex items-center justify-center p-8 text-center">
                            <p className="font-display text-xl sm:text-2xl font-bold text-white leading-snug max-w-sm">
                              {post.caption || post.title}
                            </p>
                          </div>
                        )}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/45" />
                      </div>

                      {/* Top View Counter & Category */}
                      <div className="relative z-10 mb-auto p-4 flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-black/55 border border-white/15 backdrop-blur-md text-[11px] font-bold text-white inline-flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-amber-300" />
                          <span className="font-mono-num">{post.viewCount ?? 1}</span>
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-black/55 border border-white/15 backdrop-blur-md text-[11px] font-semibold text-slate-200">
                          {post.category}
                        </span>
                      </div>

                      {/* Bottom Left Creator Meta + Right TikTok Action Rail */}
                      <div className="relative z-10 p-4 flex items-end justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5 pb-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenUserProfile?.({
                                  id: authorId,
                                  fullName: post.authorName || profile.fullName,
                                  username: post.authorUsername || profile.username,
                                  avatarUrl: post.authorAvatarUrl || profile.avatarUrl,
                                  isVip: authorVip,
                                })
                              }
                              className="text-sm font-extrabold text-white hover:text-amber-300 truncate cursor-pointer"
                            >
                              @{post.authorUsername || profile.username}
                            </button>
                            {authorVip && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                                <Crown className="w-2.5 h-2.5" />
                                <span>VIP</span>
                              </span>
                            )}
                            {!isOwnPost && (
                              <button
                                type="button"
                                onClick={() => onToggleFollowCreator(authorId)}
                                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                  isFollowing
                                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                                    : 'bg-rose-500 text-white'
                                }`}
                              >
                                {isFollowing ? 'İzlənilir' : '+ İzlə'}
                              </button>
                            )}
                          </div>
                          {post.title && (
                            <p className="text-sm font-bold text-white line-clamp-1">{post.title}</p>
                          )}
                          {post.caption && (
                            <p className="text-xs text-slate-200 line-clamp-2">{post.caption}</p>
                          )}
                          {post.audioTrack && (
                            <p className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
                              <Music2 className="w-3 h-3" />
                              <span className="truncate">{post.audioTrack}</span>
                            </p>
                          )}
                        </div>

                        {/* Right Vertical Action Rail */}
                        <div className="flex flex-col items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenUserProfile?.({
                                id: authorId,
                                fullName: post.authorName || profile.fullName,
                                username: post.authorUsername || profile.username,
                                avatarUrl: post.authorAvatarUrl || profile.avatarUrl,
                                isVip: authorVip,
                              })
                            }
                            className="relative cursor-pointer"
                            aria-label="Profilə bax"
                          >
                            <img
                              src={post.authorAvatarUrl || profile.avatarUrl}
                              alt={post.authorName || 'İstifadəçi'}
                              className="w-11 h-11 rounded-full object-cover border-2 border-amber-400 shadow-lg"
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleLike(post.id)}
                            className="flex flex-col items-center gap-0.5 cursor-pointer group"
                          >
                            <span
                              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md border transition-transform group-active:scale-90 ${
                                post.isLiked
                                  ? 'bg-rose-500/90 border-rose-300 text-white'
                                  : 'bg-black/55 border-white/20 text-white'
                              }`}
                            >
                              <Heart className={`w-5 h-5 ${post.isLiked ? 'fill-current' : ''}`} />
                            </span>
                            <span className="text-[11px] font-mono-num font-bold text-white drop-shadow">
                              {post.likes}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenCommentsPostId((prev) => (prev === post.id ? null : post.id))
                            }
                            className="flex flex-col items-center gap-0.5 cursor-pointer"
                          >
                            <span className="w-11 h-11 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center backdrop-blur-md">
                              <MessageCircle className="w-5 h-5 text-sky-300" />
                            </span>
                            <span className="text-[11px] font-mono-num font-bold text-white drop-shadow">
                              {post.comments}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGiftPickerPostId(post.id)}
                            className="flex flex-col items-center gap-0.5 cursor-pointer"
                          >
                            <span className="w-11 h-11 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.65)]">
                              <Gift className="w-5 h-5" />
                            </span>
                            <span className="text-[11px] font-mono-num font-bold text-amber-300 drop-shadow">
                              {post.giftsReceivedCoins ?? 0}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSharePost(post)}
                            className="w-10 h-10 rounded-full bg-black/55 border border-white/20 text-white flex items-center justify-center backdrop-blur-md cursor-pointer"
                            aria-label="Paylaş"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Quick Inline Comment Drawer on TikTok Card */}
                      {isCommentsOpen && (
                        <div className="relative z-20 bg-[#0B0F19]/95 border-t border-white/15 p-3 space-y-2 backdrop-blur-md">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">Şərhlər ({post.comments})</span>
                            <button
                              type="button"
                              onClick={() => setOpenCommentsPostId(null)}
                              className="text-slate-400 hover:text-white cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="max-h-28 overflow-y-auto space-y-1.5">
                            {(post.commentsList || []).length === 0 ? (
                              <p className="text-[11px] text-slate-400">Hələ şərh yoxdur.</p>
                            ) : (
                              (post.commentsList || []).map((c) => (
                                <p key={c.id} className="text-[11px] text-slate-200">
                                  <span className="font-bold text-amber-300">{c.authorName}: </span>
                                  {c.text}
                                </p>
                              ))
                            )}
                          </div>
                          <form
                            onSubmit={(e) => handleCommentSubmit(e, post.id)}
                            className="flex items-center gap-2"
                          >
                            <input
                              type="text"
                              value={commentDrafts[post.id] || ''}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                              }
                              placeholder="Şərh yazın..."
                              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                            >
                              Yaz
                            </button>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
            </div>
          )}
        </section>
      )}

      {/* Classic Detailed Feed Content */}
      {feedViewMode === 'classic' && publicPosts.length === 0 ? (
        <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-tr from-cyan-400/20 via-amber-400/20 to-rose-500/20 border border-white/15 flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-amber-400" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="font-display text-lg font-bold text-white">
              Hələ paylaşım yoxdur — ilk video və ya statusu sən paylaş!
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Video, şəkil və ya yazılı status paylaşdıqda bütün PulTok üzvləri dərhal bəyənə,
              şərh yaza və səsli hədiyyələr göndərə biləcək.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenCreatePost}
              className="px-5 py-3 rounded-xl bg-amber-400 text-slate-950 text-sm font-bold hover:bg-amber-300 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>+ Paylaşım Et</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreateStory}
              className="px-5 py-3 rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>+ Status Paylaş</span>
            </button>
          </div>
        </section>
      ) : feedViewMode === 'classic' ? (
        <div className="space-y-6">
          {publicPosts.map((post, index) => {
            const authorId = post.authorId || profile.id;
            const authorVip = isAuthorVip(post);
            const isOwnPost = authorId === profile.id;
            const isFollowing = followingIds.includes(authorId);
            const isCommentsOpen = openCommentsPostId === post.id;
            const isReportOpen = openReportPostId === post.id;

            return (
              <React.Fragment key={post.id}>
                <article
                  className={`rounded-2xl border bg-[#131A2A] overflow-hidden ${
                    authorVip
                      ? 'border-amber-400/35 shadow-[0_0_24px_rgba(251,191,36,0.08)]'
                      : 'border-white/10'
                  }`}
                >
                  {/* Card Header */}
                  <div className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/5">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenUserProfile?.({
                            id: authorId,
                            fullName: post.authorName || profile.fullName,
                            username: post.authorUsername || profile.username,
                            avatarUrl: post.authorAvatarUrl || profile.avatarUrl,
                            isVip: authorVip,
                          })
                        }
                        className="shrink-0 rounded-full cursor-pointer hover:opacity-90 transition-opacity"
                        aria-label={`${post.authorName || 'İstifadəçi'} profilinə bax`}
                      >
                        <img
                          src={post.authorAvatarUrl || profile.avatarUrl}
                          alt={post.authorName || 'İstifadəçi'}
                          className={`w-10 h-10 rounded-full object-cover ${
                            authorVip
                              ? 'border-2 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                              : 'border border-white/15'
                          }`}
                        />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenUserProfile?.({
                                id: authorId,
                                fullName: post.authorName || profile.fullName,
                                username: post.authorUsername || profile.username,
                                avatarUrl: post.authorAvatarUrl || profile.avatarUrl,
                                isVip: authorVip,
                              })
                            }
                            className="text-sm font-bold text-white hover:text-amber-300 truncate cursor-pointer transition-colors text-left"
                          >
                            {post.authorName || profile.fullName}
                          </button>
                          {authorVip && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-500 text-slate-950 text-[10px] font-extrabold shadow-[0_0_12px_rgba(251,191,36,0.6)] shrink-0">
                              <Crown className="w-3 h-3" />
                              <span>VIP</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onOpenUserProfile?.({
                                id: authorId,
                                fullName: post.authorName || profile.fullName,
                                username: post.authorUsername || profile.username,
                                avatarUrl: post.authorAvatarUrl || profile.avatarUrl,
                                isVip: authorVip,
                              })
                            }
                            className="text-[11px] text-slate-400 hover:text-amber-300 truncate cursor-pointer transition-colors"
                          >
                            @{post.authorUsername || profile.username}
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {post.createdAt} · {post.category}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isOwnPost && (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleFollowCreator(authorId)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              isFollowing
                                ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                                : 'border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20'
                            }`}
                          >
                            {isFollowing ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>İzlənilir</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>İzlə</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenMessages(authorId)}
                            className="p-2 rounded-lg border border-white/10 bg-[#0B0F19] text-slate-300 hover:text-white cursor-pointer"
                            title="Mesaj göndər"
                            aria-label="Mesaj göndər"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setOpenReportPostId((prev) => (prev === post.id ? null : post.id))
                        }
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                        title="Şikayət et"
                        aria-label="Şikayət et"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isReportOpen && (
                    <div className="px-5 py-3 bg-rose-950/30 border-b border-rose-400/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-rose-200 font-medium">Şikayət səbəbi seçin:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Müəllif hüququ pozuntusu',
                          'Qadağan olunmuş məzmun',
                          'Spam / Uyğunsuz',
                        ].map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => {
                              onReportPost(post.id, reason);
                              setOpenReportPostId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/30 text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                          >
                            {reason}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Body */}
                  <div className="p-4 sm:p-5 space-y-3">
                    {post.title && (
                      <h3 className="font-display text-base sm:text-lg font-bold text-white">
                        {post.title}
                      </h3>
                    )}

                    {(() => {
                      const slides =
                        post.carouselImages && post.carouselImages.length > 0
                          ? post.carouselImages
                          : post.imageUrl
                            ? [post.imageUrl]
                            : [];
                      const activeSlideIdx = Math.min(
                        slideIdxByPostId[post.id] ?? 0,
                        Math.max(0, slides.length - 1)
                      );
                      const overlayPosClass =
                        post.textOverlayPos === 'top'
                          ? 'top-3.5'
                          : post.textOverlayPos === 'bottom'
                            ? 'bottom-12'
                            : 'top-1/2 -translate-y-1/2';

                      if (post.videoUrl) {
                        return (
                          <div className="relative">
                            <FeedVideoPlayer
                              src={post.videoUrl}
                              poster={post.imageUrl}
                              filterId={post.filterId}
                              isVerticalReel={post.type === 'short'}
                              onPlayFirst={() => onRecordView(post.id)}
                            />
                            {post.textOverlay && (
                              <div
                                className={`pointer-events-none absolute inset-x-4 flex justify-center ${overlayPosClass}`}
                              >
                                <span className="px-3.5 py-1.5 rounded-xl bg-black/70 border border-white/15 backdrop-blur-md text-xs sm:text-sm font-bold text-white text-center shadow-lg">
                                  {post.textOverlay}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }

                      if (slides.length > 0) {
                        return (
                          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0B0F19] max-h-[460px]">
                            <img
                              src={slides[activeSlideIdx]}
                              alt={post.title || 'Paylaşım'}
                              style={{ filter: getStudioFilterCss(post.filterId) }}
                              className="w-full h-full max-h-[460px] object-cover"
                            />
                            {post.textOverlay && (
                              <div
                                className={`pointer-events-none absolute inset-x-4 flex justify-center ${overlayPosClass}`}
                              >
                                <span className="px-3.5 py-1.5 rounded-xl bg-black/70 border border-white/15 backdrop-blur-md text-xs sm:text-sm font-bold text-white text-center shadow-lg">
                                  {post.textOverlay}
                                </span>
                              </div>
                            )}
                            {slides.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSlideIdxByPostId((prev) => ({
                                      ...prev,
                                      [post.id]:
                                        activeSlideIdx === 0
                                          ? slides.length - 1
                                          : activeSlideIdx - 1,
                                    }))
                                  }
                                  aria-label="Əvvəlki şəkil"
                                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 border border-white/20 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSlideIdxByPostId((prev) => ({
                                      ...prev,
                                      [post.id]: (activeSlideIdx + 1) % slides.length,
                                    }))
                                  }
                                  aria-label="Növbəti şəkil"
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 border border-white/20 text-white flex items-center justify-center hover:bg-black/85 cursor-pointer"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                                <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5">
                                  {slides.map((_, sIdx) => (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      onClick={() =>
                                        setSlideIdxByPostId((prev) => ({
                                          ...prev,
                                          [post.id]: sIdx,
                                        }))
                                      }
                                      aria-label={`Şəkil ${sIdx + 1}`}
                                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                        sIdx === activeSlideIdx
                                          ? 'w-5 bg-emerald-400'
                                          : 'w-1.5 bg-white/45'
                                      }`}
                                    />
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      }

                      return null;
                    })()}

                    {post.caption && (
                      <p
                        className={
                          !post.videoUrl &&
                          !post.imageUrl &&
                          !(post.carouselImages && post.carouselImages.length > 0)
                            ? 'rounded-xl bg-gradient-to-br from-[#0B0F19] via-[#172036] to-[#1d1b38] border border-white/10 p-5 text-sm sm:text-base text-slate-100 leading-relaxed'
                            : 'text-xs sm:text-sm text-slate-300 leading-relaxed'
                        }
                      >
                        {post.caption}
                      </p>
                    )}

                    {(post.audioTrack || (post.hashtags && post.hashtags.length > 0)) && (
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-1 text-xs">
                        {post.audioTrack && (
                          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                            <Music2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{post.audioTrack}</span>
                          </span>
                        )}
                        {post.hashtags && post.hashtags.length > 0 && (
                          <span className="text-slate-400 font-medium">
                            {post.hashtags.join(' ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Interactive Footer Bar */}
                  <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-[#0B0F19]/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          post.isLiked
                            ? 'border-rose-400/45 bg-rose-500/15 text-rose-300'
                            : 'border-white/10 bg-[#131A2A] text-slate-300 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${post.isLiked ? 'fill-current' : ''}`} />
                        <span className="font-mono-num">{post.likes}</span>
                        <span>Bəyən</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsPostId((prev) => (prev === post.id ? null : post.id))
                        }
                        className="px-3 py-1.5 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-sky-400" />
                        <span className="font-mono-num">{post.comments}</span>
                        <span>Şərh Yaz</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSharePost(post)}
                        className="px-3 py-1.5 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Paylaş</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setGiftPickerPostId(post.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Hədiyyə Göndər</span>
                      {(post.giftsReceivedCoins ?? 0) > 0 && (
                        <span className="font-mono-num text-[11px] bg-black/15 px-1.5 py-0.5 rounded">
                          {post.giftsReceivedCoins}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Inline Comments Section */}
                  {isCommentsOpen && (
                    <div className="px-4 sm:px-5 py-4 border-t border-white/10 bg-[#0B0F19] space-y-3">
                      <div className="space-y-2 max-h-52 overflow-y-auto">
                        {(post.commentsList || []).length === 0 ? (
                          <p className="text-xs text-slate-500">
                            Hələ şərh yoxdur. İlk şərhi siz yazın!
                          </p>
                        ) : (
                          (post.commentsList || []).map((c) => (
                            <div
                              key={c.id}
                              className="rounded-xl border border-white/5 bg-[#131A2A] px-3 py-2 text-xs space-y-0.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenUserProfile?.({
                                      fullName: c.authorName,
                                      username: c.authorUsername,
                                    })
                                  }
                                  className="font-semibold text-white hover:text-amber-300 cursor-pointer text-left transition-colors"
                                >
                                  {c.authorName}{' '}
                                  <span className="text-slate-400 font-normal">
                                    @{c.authorUsername}
                                  </span>
                                </button>
                                <span className="text-[10px] text-slate-500">{c.createdAt}</span>
                              </div>
                              <p className="text-slate-300">{c.text}</p>
                            </div>
                          ))
                        )}
                      </div>

                      <form
                        onSubmit={(e) => handleCommentSubmit(e, post.id)}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Şərhinizi yazın..."
                          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!(commentDrafts[post.id] || '').trim()}
                          className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-45 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Yaz</span>
                        </button>
                      </form>
                    </div>
                  )}
                </article>

                {/* AdSense compliant feed break every 5 posts */}
                {(index + 1) % 5 === 0 && (
                  <AdSenseBanner config={adSenseConfig} variant="feed" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : null}

      <NativeSponsorSection
        config={nativeSponsorConfig}
        affiliateProducts={affiliateProducts}
        onOpenRecommendations={onOpenRecommendations}
      />

      {/* Story Lightbox Modal */}
      {activeStory && activeStoryIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Status Görüntüləyici"
        >
          <div className="relative w-full max-w-md rounded-3xl overflow-hidden border border-white/15 bg-[#0B0F19] shadow-2xl">
            <div className="px-4 py-3 bg-black/60 flex items-center justify-between gap-3 border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  setActiveStoryIndex(null);
                  onOpenUserProfile?.({
                    id: activeStory.authorId,
                    fullName: activeStory.authorName,
                    username: activeStory.authorUsername,
                    avatarUrl: activeStory.authorAvatarUrl,
                  });
                }}
                className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
              >
                <img
                  src={activeStory.authorAvatarUrl || profile.avatarUrl}
                  alt={activeStory.authorName}
                  className="w-9 h-9 rounded-full object-cover border border-amber-400/50 group-hover:scale-105 transition-transform"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white group-hover:text-amber-300 truncate transition-colors">
                    {activeStory.authorName}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    @{activeStory.authorUsername} · {activeStory.createdAt}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setActiveStoryIndex(null)}
                aria-label="Bağla"
                className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative min-h-[380px] max-h-[70vh] flex items-center justify-center bg-black">
              {activeStory.mediaType === 'video' && activeStory.mediaUrl ? (
                <video
                  src={activeStory.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[70vh] object-contain"
                />
              ) : activeStory.mediaType === 'image' && activeStory.mediaUrl ? (
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.authorName}
                  className="w-full max-h-[70vh] object-contain"
                />
              ) : (
                <div
                  className={`w-full min-h-[380px] p-8 flex items-center justify-center text-center bg-gradient-to-br ${
                    activeStory.bgGradient || 'from-amber-600 via-rose-600 to-indigo-900'
                  }`}
                >
                  <p className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                    {activeStory.text}
                  </p>
                </div>
              )}

              {activeStory.text && activeStory.mediaType !== 'text' && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent p-4">
                  <p className="text-sm text-white text-center">{activeStory.text}</p>
                </div>
              )}

              {activeStoryIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveStoryIndex(activeStoryIndex - 1)}
                  aria-label="Əvvəlki status"
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {activeStoryIndex < stories.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveStoryIndex(activeStoryIndex + 1)}
                  aria-label="Növbəti status"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 45-Gift Modal for Discover Posts */}
      <GiftPickerModal
        isOpen={Boolean(giftTargetPost)}
        targetCreatorName={giftTargetPost?.authorName || profile.fullName}
        targetPostTitle={giftTargetPost?.title || giftTargetPost?.caption}
        userCoins={profile.coins}
        soundEnabled={giftSoundEnabled}
        onToggleSound={onToggleGiftSound}
        onSelectGift={(giftId) => {
          if (!giftTargetPost) return;
          const res = onSendGift(giftTargetPost.id, giftId);
          if (res.ok) setGiftPickerPostId(null);
        }}
        onPreviewGift={(gift) => {
          onPreviewGift(gift, giftTargetPost?.authorName || profile.fullName);
        }}
        onClose={() => setGiftPickerPostId(null)}
      />
    </div>
  );
};
