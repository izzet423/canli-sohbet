import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  Coins,
  Copy,
  Crown,
  ExternalLink,
  Gift,
  Grid,
  Heart,
  Image as ImageIcon,
  Link2,
  Play,
  Radio,
  Sparkles,
  Swords,
  UserCheck,
  UserPlus,
  Users,
  Video,
  Youtube,
  Globe,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { sanitizeSafeUrl } from '../lib/security';
import type {
  FeedPost,
  GiftLogEntry,
  LiveStreamRoom,
  ProfileSocialLinks,
  StoryItem,
  UserProfile,
} from '../types/pultok';

export type ProfileShowcaseTab = 'posts' | 'liked' | 'bookmarks' | 'gifts';

export function formatCompactStat(num: number): string {
  const safe = Number.isFinite(num) ? Math.max(0, num) : 0;
  if (safe >= 1000000) return `${(safe / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (safe >= 1000) return `${(safe / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(safe);
}

export function computeVipLevel(user: UserProfile): {
  level: number;
  tierLabel: string;
} {
  const score =
    (user.diamonds || 0) +
    (user.likesCount || 0) * 2 +
    (user.isVip ? 500 : 0) +
    Math.floor((user.coins || 0) / 5);
  const level = Math.min(99, Math.max(1, 1 + Math.floor(score / 450)));
  const tierLabel =
    level >= 20
      ? 'Kral VIP'
      : level >= 10
      ? 'Elit VIP'
      : level >= 4
      ? 'Gold VIP'
      : 'VIP';
  return { level, tierLabel };
}

export function computePostViews(post: FeedPost): number {
  const base =
    (post.likesCount || 0) * 14 +
    (post.commentsCount || 0) * 22 +
    (post.bookmarksCount || 0) * 11 +
    (post.sharesCount || 0) * 28;
  return Math.max(base, post.mediaType === 'video' ? 120 : 64);
}

export interface ReceivedGiftSummary {
  key: string;
  emoji: string;
  name: string;
  count: number;
  totalCoins: number;
  lastSender: string;
}

export function buildReceivedGiftShowcase(
  user: UserProfile,
  giftLogs: GiftLogEntry[],
  giftNotifications: Array<{
    id: string;
    senderName: string;
    title: string;
    body: string;
    createdAt: string;
  }> = []
): ReceivedGiftSummary[] {
  const grouped = new Map<string, ReceivedGiftSummary>();
  const targetNameLower = (user.fullName || '').trim().toLowerCase();

  for (const log of Array.isArray(giftLogs) ? giftLogs : []) {
    if (!log) continue;
    const recLower = (log.recipientName || '').trim().toLowerCase();
    if (!recLower || recLower !== targetNameLower) continue;
    const key = `${log.giftEmoji || '🎁'}_${log.giftName || 'Hədiyyə'}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      existing.totalCoins += log.cost || 0;
    } else {
      grouped.set(key, {
        key,
        emoji: log.giftEmoji || '🎁',
        name: log.giftName || 'Hədiyyə',
        count: 1,
        totalCoins: log.cost || 0,
        lastSender: log.senderName || 'VIP Dəstəkçi',
      });
    }
  }

  for (const n of Array.isArray(giftNotifications) ? giftNotifications : []) {
    if (!n?.body) continue;
    // Expected notification body format: "🌹 Qızıl Gül (50 Sikkə) · ..."
    const match = n.body.match(/^(\S+)\s+(.+?)\s*\((\d+)\s*Sikkə/i);
    const emoji = match?.[1] || '🎁';
    const name = (match?.[2] || 'Hədiyyə').trim();
    const cost = Number(match?.[3] || 0);
    const key = `${emoji}_${name}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        key,
        emoji,
        name,
        count: 1,
        totalCoins: cost,
        lastSender: n.senderName || 'VIP İstifadəçi',
      });
    }
  }

  return Array.from(grouped.values()).sort(
    (a, b) => b.totalCoins - a.totalCoins || b.count - a.count
  );
}

function buildSocialHref(
  platform: keyof ProfileSocialLinks,
  rawValue: string
): string {
  const val = rawValue.trim();
  if (!val) return '';
  if (/^https?:\/\//i.test(val)) {
    return sanitizeSafeUrl(val);
  }
  const cleanHandle = val.replace(/^@/, '');
  if (!cleanHandle) return '';
  if (platform === 'instagram') return `https://instagram.com/${cleanHandle}`;
  if (platform === 'tiktok') return `https://tiktok.com/@${cleanHandle}`;
  if (platform === 'youtube') return `https://youtube.com/@${cleanHandle}`;
  return sanitizeSafeUrl(`https://${cleanHandle}`);
}

interface VipProfileBannerAndIdentityProps {
  user: UserProfile;
  isSelf: boolean;
  onlineUserIds?: Set<string>;
  activeStory?: StoryItem | null;
  activeLiveStream?: LiveStreamRoom | null;
  copiedUsername: boolean;
  onCopyUsername: () => void;
  onOpenAvatarOrCoverMenu?: () => void;
  onOpenStoryPreview?: (story: StoryItem) => void;
  onJoinLiveStream?: (streamId: string) => void;
  onOpenEditBioLinks?: () => void;
}

export const VipProfileBannerAndIdentity: React.FC<
  VipProfileBannerAndIdentityProps
> = ({
  user,
  isSelf,
  onlineUserIds,
  activeStory,
  activeLiveStream,
  copiedUsername,
  onCopyUsername,
  onOpenAvatarOrCoverMenu,
  onOpenStoryPreview,
  onJoinLiveStream,
  onOpenEditBioLinks,
}) => {
  const isUserOnline = onlineUserIds
    ? onlineUserIds.has(user.id)
    : Boolean(user.isOnline);
  const { level } = computeVipLevel(user);
  const links = user.socialLinks || {};
  const socialEntries: Array<{
    key: keyof ProfileSocialLinks;
    label: string;
    href: string;
    icon: React.ReactNode;
    accentClass: string;
  }> = [
    links.instagram
      ? {
          key: 'instagram',
          label: links.instagram.startsWith('http')
            ? 'Sosial Profil'
            : `@${links.instagram.replace(/^@/, '')}`,
          href: buildSocialHref('instagram', links.instagram),
          icon: <Link2 className="w-3.5 h-3.5" />,
          accentClass: 'text-pink-300 border-pink-400/35 bg-pink-500/12',
        }
      : null,
    links.tiktok
      ? {
          key: 'tiktok',
          label: links.tiktok.startsWith('http')
            ? 'Video Kanal'
            : `@${links.tiktok.replace(/^@/, '')}`,
          href: buildSocialHref('tiktok', links.tiktok),
          icon: <Video className="w-3.5 h-3.5" />,
          accentClass: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/12',
        }
      : null,
    links.youtube
      ? {
          key: 'youtube',
          label: links.youtube.startsWith('http')
            ? 'YouTube'
            : links.youtube.replace(/^@/, ''),
          href: buildSocialHref('youtube', links.youtube),
          icon: <Youtube className="w-3.5 h-3.5" />,
          accentClass: 'text-rose-300 border-rose-400/35 bg-rose-500/12',
        }
      : null,
    links.website
      ? {
          key: 'website',
          label: links.website.replace(/^https?:\/\//i, '').split('/')[0],
          href: buildSocialHref('website', links.website),
          icon: <Globe className="w-3.5 h-3.5" />,
          accentClass: 'text-amber-200 border-amber-400/35 bg-amber-500/12',
        }
      : null,
  ].filter(Boolean) as Array<{
    key: keyof ProfileSocialLinks;
    label: string;
    href: string;
    icon: React.ReactNode;
    accentClass: string;
  }>;

  const isLivePk = Boolean(activeLiveStream?.pkState?.active);

  const handleAvatarClick = () => {
    if (!isSelf && activeLiveStream && onJoinLiveStream) {
      onJoinLiveStream(activeLiveStream.id);
    } else if (isSelf) {
      onOpenAvatarOrCoverMenu?.();
    } else if (activeStory && onOpenStoryPreview) {
      onOpenStoryPreview(activeStory);
    }
  };

  return (
    <section className="relative">
      {/* Luxury Deep Gold-Purple Aurora Cover Banner */}
      <div
        onClick={isSelf ? onOpenAvatarOrCoverMenu : undefined}
        className={`relative h-40 sm:h-52 w-full rounded-3xl overflow-hidden border border-amber-400/25 shadow-[0_18px_50px_rgba(17,10,36,0.65)] ${
          isSelf ? 'cursor-pointer group' : ''
        }`}
      >
        {user.coverUrl ? (
          <img
            src={user.coverUrl}
            alt={`${user.fullName} örtük`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#2B124C] via-[#150E2A] to-[#0B0F19]" />
        )}

        {/* Animated Gold-Purple Aurora Waves */}
        <div
          aria-hidden="true"
          className="absolute -top-16 -left-16 w-80 h-56 rounded-full bg-gradient-to-br from-amber-400/35 via-fuchsia-500/25 to-transparent blur-2xl animate-aurora-a pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-16 -right-12 w-80 h-56 rounded-full bg-gradient-to-tl from-purple-500/35 via-amber-300/20 to-transparent blur-2xl animate-aurora-b pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/25 to-transparent pointer-events-none"
        />

        {/* Cover Top-Right Action Hint (Self Only) */}
        {isSelf && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAvatarOrCoverMenu?.();
            }}
            className="absolute top-3 right-3 min-h-[36px] px-3 rounded-xl bg-black/55 hover:bg-black/75 border border-amber-300/35 backdrop-blur-md text-[11px] font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
            <span>Örtük &amp; Status</span>
          </button>
        )}
      </div>

      {/* Centered Neon-Ringed Avatar Overlapping Cover */}
      <div className="relative -mt-14 sm:-mt-16 flex flex-col items-center text-center px-2">
        <button
          type="button"
          onClick={handleAvatarClick}
          aria-label={
            isSelf
              ? 'Profil şəkli, örtük və ya status paylaş'
              : activeStory
              ? `${user.fullName} statusuna bax`
              : user.fullName
          }
          className={`relative group focus:outline-none ${
            isSelf || activeStory || activeLiveStream ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          {/* Outer Luminous Halo */}
          <span
            aria-hidden="true"
            className={`absolute -inset-2 rounded-full blur-md transition-opacity ${
              activeLiveStream
                ? 'bg-gradient-to-tr from-rose-500/80 via-amber-400/75 to-fuchsia-500/80 opacity-100 animate-pulse'
                : 'bg-gradient-to-tr from-amber-400/50 via-fuchsia-500/45 to-purple-500/50 opacity-80 group-hover:opacity-100'
            }`}
          />

          <div
            className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-[3px] shadow-2xl ${
              activeLiveStream
                ? 'bg-gradient-to-tr from-rose-500 via-amber-400 to-rose-600'
                : activeStory
                ? 'bg-gradient-to-tr from-amber-300 via-rose-500 to-fuchsia-500'
                : 'bg-gradient-to-tr from-amber-300 via-yellow-400 to-purple-500'
            }`}
          >
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover border-[3px] border-[#0B0F19]"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-gradient-to-br from-amber-500/40 to-purple-800/80 border-[3px] border-[#0B0F19] flex items-center justify-center font-display text-2xl font-extrabold text-white">
                {(user.fullName || 'P').slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>

          {activeLiveStream ? (
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 text-white text-[9px] font-black border border-white/40 whitespace-nowrap shadow-[0_0_14px_rgba(244,63,94,0.8)] inline-flex items-center gap-1 animate-pulse">
              {isLivePk ? <Swords className="w-2.5 h-2.5" /> : <Radio className="w-2.5 h-2.5" />}
              <span>{isLivePk ? 'CANLI PK' : 'CANLI'}</span>
            </span>
          ) : isSelf ? (
            <span className="absolute bottom-0.5 right-0.5 w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 border-2 border-[#0B0F19] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <Camera className="w-4 h-4" />
            </span>
          ) : activeStory ? (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-400 text-slate-950 text-[9px] font-black border border-[#0B0F19] whitespace-nowrap shadow">
              STATUS
            </span>
          ) : (
            <span
              className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-[#0B0F19] ${
                isUserOnline ? 'bg-emerald-500' : 'bg-slate-500'
              }`}
            />
          )}
        </button>

        {/* Full Name + Country Flag + VIP Level Lv.1+ Badge */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight inline-flex items-center gap-1.5">
            <span>{user.fullName}</span>
            <span className="text-lg sm:text-xl leading-none" title={user.countryCode || 'AZ'}>
              {user.countryFlag || '🇦🇿'}
            </span>
          </h2>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400/25 via-yellow-400/20 to-purple-500/25 border border-amber-300/60 text-amber-200 text-[11px] font-extrabold shadow-[0_0_16px_rgba(251,191,36,0.22)] whitespace-nowrap">
            <Crown className="w-3 h-3 text-amber-300" />
            <span className="font-mono-num">Lv.{level}</span>
            {user.isVip && <span className="text-amber-300">VIP</span>}
          </span>
        </div>

        {/* One-Click Copyable @username + Real Online/Offline Status */}
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onCopyUsername}
            className="min-h-[32px] px-2.5 py-1 rounded-lg hover:bg-white/8 text-xs font-mono-num text-slate-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            title="@istifadəçi adını kopyala"
          >
            <span>@{user.username}</span>
            {copiedUsername ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-300 font-sans font-bold text-[11px]">
                  Kopyalandı
                </span>
              </>
            ) : (
              <Copy className="w-3 h-3 text-slate-400" />
            )}
          </button>

          <span
            className={`min-h-[26px] px-2.5 py-0.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 ${
              isUserOnline
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                : 'bg-slate-500/15 border-slate-500/30 text-slate-400'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isUserOnline ? 'bg-emerald-500' : 'bg-slate-500'
              }`}
            />
            <span>{isUserOnline ? 'Onlayn' : 'Oflayn'}</span>
          </span>

          {isSelf && onOpenEditBioLinks && (
            <button
              type="button"
              onClick={onOpenEditBioLinks}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-[11px] font-bold text-amber-200 cursor-pointer transition-colors"
            >
              Bio &amp; Linklər
            </button>
          )}
        </div>

        {/* Clickable Live / PK Join Pill when User is Actively Broadcasting or in PK */}
        {activeLiveStream && onJoinLiveStream && (
          <button
            type="button"
            onClick={() => onJoinLiveStream(activeLiveStream.id)}
            className="mt-2.5 min-h-[38px] px-4 rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 hover:brightness-110 border border-rose-200/60 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-[0_0_22px_rgba(244,63,94,0.55)] cursor-pointer transition-all active:scale-95"
          >
            {isLivePk ? (
              <Swords className="w-4 h-4 animate-pulse shrink-0" />
            ) : (
              <Radio className="w-4 h-4 animate-pulse shrink-0" />
            )}
            <span>
              {isLivePk ? '⚔️ Canlı PK Yayıma Qoşul' : '🔴 Canlı Yayıma Qoşul'}
            </span>
          </button>
        )}

        {/* Colorful Styled Bio */}
        <p className="mt-2 max-w-md text-xs sm:text-sm font-medium leading-relaxed bg-gradient-to-r from-amber-100 via-rose-100 to-purple-200 bg-clip-text text-transparent">
          {user.bio?.trim() || 'PulTok VIP Yaradıcısı · Canlı Səs və Video Arena ✨'}
        </p>

        {/* Social Links Strip */}
        {socialEntries.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
            {socialEntries.map((item) => (
              <a
                key={item.key}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all ${item.accentClass}`}
              >
                {item.icon}
                <span className="truncate max-w-[130px]">{item.label}</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

interface VipProfileStatsRowProps {
  followingCount: number;
  followersCount: number;
  likesCount: number;
  onOpenFollowList: (tab: 'following' | 'followers') => void;
}

export const VipProfileStatsRow: React.FC<VipProfileStatsRowProps> = ({
  followingCount,
  followersCount,
  likesCount,
  onOpenFollowList,
}) => {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      <button
        type="button"
        onClick={() => onOpenFollowList('following')}
        className="min-h-[72px] rounded-2xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.11] backdrop-blur-xl px-3 py-2.5 text-center transition-all cursor-pointer active:scale-[0.98]"
      >
        <p className="font-mono-num text-lg sm:text-xl font-extrabold text-white">
          {formatCompactStat(followingCount)}
        </p>
        <p className="text-[11px] font-semibold text-slate-300 mt-0.5">
          İzlədikləri
        </p>
      </button>

      <button
        type="button"
        onClick={() => onOpenFollowList('followers')}
        className="min-h-[72px] rounded-2xl border border-amber-300/25 bg-white/[0.06] hover:bg-white/[0.11] backdrop-blur-xl px-3 py-2.5 text-center transition-all cursor-pointer active:scale-[0.98]"
      >
        <p className="font-mono-num text-lg sm:text-xl font-extrabold text-amber-200">
          {formatCompactStat(followersCount)}
        </p>
        <p className="text-[11px] font-semibold text-slate-300 mt-0.5">
          İzləyicilər
        </p>
      </button>

      <div className="min-h-[72px] rounded-2xl border border-white/15 bg-white/[0.06] backdrop-blur-xl px-3 py-2.5 text-center flex flex-col justify-center">
        <p className="font-mono-num text-lg sm:text-xl font-extrabold text-rose-300">
          {formatCompactStat(likesCount)}
        </p>
        <p className="text-[11px] font-semibold text-slate-300 mt-0.5">
          Bəyənmə
        </p>
      </div>
    </div>
  );
};

interface Profile4TabShowcaseProps {
  activeTab: ProfileShowcaseTab;
  onChangeTab: (tab: ProfileShowcaseTab) => void;
  authoredPosts: FeedPost[];
  likedPosts: FeedPost[];
  bookmarkedPosts: FeedPost[];
  receivedGifts: ReceivedGiftSummary[];
  isSelf: boolean;
  onSelectPost: (postId: string) => void;
  onSendGiftClick?: () => void;
}

export const Profile4TabShowcase: React.FC<Profile4TabShowcaseProps> = ({
  activeTab,
  onChangeTab,
  authoredPosts,
  likedPosts,
  bookmarkedPosts,
  receivedGifts,
  isSelf,
  onSelectPost,
  onSendGiftClick,
}) => {
  const activePostList =
    activeTab === 'posts'
      ? authoredPosts
      : activeTab === 'liked'
      ? likedPosts
      : bookmarkedPosts;

  const tabs: Array<{
    id: ProfileShowcaseTab;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'posts',
      label: 'Paylaşımlar',
      count: authoredPosts.length,
      icon: <Grid className="w-3.5 h-3.5" />,
    },
    {
      id: 'liked',
      label: 'Bəyəndiklərim',
      count: likedPosts.length,
      icon: <Heart className="w-3.5 h-3.5" />,
    },
    {
      id: 'bookmarks',
      label: 'Əlfəcinlər',
      count: bookmarkedPosts.length,
      icon: <Bookmark className="w-3.5 h-3.5" />,
    },
    {
      id: 'gifts',
      label: 'Hədiyyələr',
      count: receivedGifts.reduce((s, g) => s + g.count, 0),
      icon: <Gift className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <section className="space-y-3">
      {/* 4-Tab Segmented Showcase Navigation */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl border border-white/12 bg-white/[0.04] backdrop-blur-xl">
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`min-h-[44px] px-1.5 py-2 rounded-xl text-[11px] font-bold flex flex-col sm:flex-row items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-amber-400/25 via-fuchsia-500/20 to-purple-500/25 border border-amber-300/45 text-white shadow'
                  : 'border border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className={isActive ? 'text-amber-300' : ''}>{t.icon}</span>
              <span className="truncate max-w-full">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'gifts' ? (
        receivedGifts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] py-12 px-4 text-center space-y-2.5">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center">
              <Gift className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-200">
              Hələ hədiyyə vitrini boşdur
            </p>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              {isSelf
                ? 'Canlı otaqlarda və paylaşımlarda qazandığınız VIP hədiyyələr burada toplanacaq.'
                : 'Bu yaradıcıya ilk lüks hədiyyəni göndərərək vitrini bəzəyin!'}
            </p>
            {!isSelf && onSendGiftClick && (
              <button
                type="button"
                onClick={onSendGiftClick}
                className="mt-1 min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Gift className="w-4 h-4" />
                <span>Hədiyyə Göndər</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {receivedGifts.map((g) => (
              <div
                key={g.key}
                className="rounded-2xl border border-amber-400/25 bg-gradient-to-b from-amber-500/12 via-[#131A2D]/90 to-[#0C1120] p-3 text-center space-y-1.5 shadow-lg"
              >
                <div className="text-3xl sm:text-4xl leading-none py-1">
                  {g.emoji}
                </div>
                <p className="text-xs font-extrabold text-white truncate">
                  {g.name}
                </p>
                <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono-num">
                  <span className="text-amber-300 font-bold">x{g.count}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-cyan-300 font-bold inline-flex items-center gap-0.5">
                    <Coins className="w-2.5 h-2.5 text-amber-400" />
                    {formatCompactStat(g.totalCoins)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  {g.lastSender}
                </p>
              </div>
            ))}
          </div>
        )
      ) : activePostList.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] py-12 px-4 text-center space-y-1.5">
          <p className="text-sm font-bold text-slate-200">
            Bu bölmədə hələ paylaşım yoxdur
          </p>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            {activeTab === 'bookmarks'
              ? 'Yadda saxladığınız paylaşımlar burada saxlanılır.'
              : activeTab === 'liked'
              ? 'Bəyənilən videolar və fotolar burada görünəcək.'
              : 'Paylaşılan videolar və fotolar burada 3 sütunlu vitrində göstərilir.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {activePostList.map((post) => {
            const viewCount = computePostViews(post);
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => onSelectPost(post.id)}
                className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#131A2A] border border-white/8 cursor-pointer group"
              >
                {post.mediaType === 'video' ? (
                  <video
                    src={post.mediaUrl}
                    muted
                    playsInline
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt={post.caption}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}

                {/* Top-right video indicator */}
                {post.mediaType === 'video' && (
                  <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white">
                    <Play className="w-3 h-3 fill-white ml-0.5" />
                  </span>
                )}

                {/* Bottom PulTok Views (▶) + Likes Scrim */}
                <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-bold text-white tabular-nums">
                  <span className="inline-flex items-center gap-0.5">
                    <Play className="w-3 h-3 fill-white" />
                    <span>{formatCompactStat(viewCount)}</span>
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-rose-200">
                    <Heart className="w-2.5 h-2.5 fill-rose-400 text-rose-400" />
                    <span>{formatCompactStat(post.likesCount)}</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

interface FollowListModalProps {
  isOpen: boolean;
  initialTab: 'following' | 'followers';
  targetName: string;
  followingIds: string[];
  followerIds: string[];
  allUsers: UserProfile[];
  onlineUserIds?: Set<string>;
  myFollowingIds: string[];
  currentUserId: string;
  loading?: boolean;
  onClose: () => void;
  onSelectUser: (userId: string, fallbackName?: string) => void;
  onToggleFollow: (userId: string, fullName: string) => void;
}

export const FollowListModal: React.FC<FollowListModalProps> = ({
  isOpen,
  initialTab,
  targetName,
  followingIds,
  followerIds,
  allUsers,
  onlineUserIds,
  myFollowingIds,
  currentUserId,
  loading = false,
  onClose,
  onSelectUser,
  onToggleFollow,
}) => {
  const [tab, setTab] = useState<'following' | 'followers'>(initialTab);

  React.useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [isOpen, initialTab]);

  const userMap = useMemo(() => {
    const m = new Map<string, UserProfile>();
    for (const u of Array.isArray(allUsers) ? allUsers : []) {
      if (u?.id) m.set(u.id, u);
    }
    return m;
  }, [allUsers]);

  if (!isOpen) return null;

  const activeIds = tab === 'following' ? followingIds : followerIds;
  const rows = activeIds.map((uid) => {
    const found = userMap.get(uid);
    return (
      found || {
        id: uid,
        email: '',
        fullName: `PulTok İstifadəçisi`,
        username: uid.slice(0, 8),
        bio: '',
        avatarUrl: ASSETS.vipAvatar,
        coins: 0,
        silverCoins: 0,
        withdrawableCoins: 0,
        diamonds: 0,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        isVip: false,
        isOnline: false,
      }
    );
  });

  return (
    <div
      className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md max-h-[80dvh] rounded-t-3xl md:rounded-3xl border border-white/15 bg-[#121728] flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
      >
        <header className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-amber-300 shrink-0" />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
              {targetName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="grid grid-cols-2 gap-1.5 p-2 border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => setTab('following')}
            className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              tab === 'following'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/6 text-slate-300 hover:bg-white/10'
            }`}
          >
            İzlədikləri ({followingIds.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('followers')}
            className={`min-h-[40px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              tab === 'followers'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/6 text-slate-300 hover:bg-white/10'
            }`}
          >
            İzləyicilər ({followerIds.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 pb-[max(16px,env(safe-area-inset-bottom))]">
          {loading ? (
            <p className="text-center text-xs text-slate-400 py-8">
              Siyahı yüklənir...
            </p>
          ) : rows.length === 0 ? (
            <div className="text-center py-10 space-y-1.5">
              <Sparkles className="w-6 h-6 text-amber-300/70 mx-auto" />
              <p className="text-xs font-semibold text-slate-300">
                {tab === 'following'
                  ? 'Hələ heç kimi izləmir'
                  : 'Hələ izləyici yoxdur'}
              </p>
            </div>
          ) : (
            rows.map((u) => {
              const isSelfRow = u.id === currentUserId;
              const isFollowedByMe = myFollowingIds.includes(u.id);
              const rowOnline = onlineUserIds
                ? onlineUserIds.has(u.id)
                : Boolean(u.isOnline);
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.04] border border-white/8"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectUser(u.id, u.fullName);
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <img
                        src={u.avatarUrl || ASSETS.vipAvatar}
                        alt={u.fullName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-amber-300/40"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#121728] ${
                          rowOnline ? 'bg-emerald-500' : 'bg-slate-500'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {u.fullName}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                        <span>@{u.username}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            rowOnline ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              rowOnline ? 'bg-emerald-500' : 'bg-slate-500'
                            }`}
                          />
                          <span>{rowOnline ? 'Onlayn' : 'Oflayn'}</span>
                        </span>
                      </p>
                    </div>
                  </button>

                  {!isSelfRow && (
                    <button
                      type="button"
                      onClick={() => onToggleFollow(u.id, u.fullName)}
                      className={`min-h-[36px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                        isFollowedByMe
                          ? 'bg-white/10 border border-white/15 text-white'
                          : 'bg-gradient-to-r from-rose-500 to-amber-400 text-slate-950'
                      }`}
                    >
                      {isFollowedByMe ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>İzlənilir</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>İzlə</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
