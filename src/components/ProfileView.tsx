import React, { useState } from 'react';
import {
  Bookmark,
  Coins,
  Edit3,
  FileText,
  Gem,
  Grid,
  Heart,
  Megaphone,
  Plus,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import type { FeedPost, SiteSettings, UserProfile } from '../types/pultok';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  profile: UserProfile;
  posts: FeedPost[];
  siteSettings?: SiteSettings;
  canAccessAdmin?: boolean;
  hideAds?: boolean;
  onOpenWallet: () => void;
  onAddTestCoins: () => void;
  onOpenAuthModal: () => void;
  onSelectPost: (postId: string) => void;
  onOpenAdminPanel?: () => void;
}

function formatStat(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  posts,
  siteSettings,
  canAccessAdmin,
  hideAds = false,
  onOpenWallet,
  onAddTestCoins,
  onOpenAuthModal,
  onSelectPost,
  onOpenAdminPanel,
}) => {
  const [contentTab, setContentTab] = useState<'mine' | 'bookmarked' | 'liked'>('mine');
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const isAdminRole =
    canAccessAdmin ??
    (profile.role === 'owner' ||
      profile.role === 'superadmin' ||
      profile.role === 'admin' ||
      profile.email?.toLowerCase() === 'izzetnovruzov898@gmail.com');

  const safePosts = Array.isArray(posts) ? posts : [];
  const myPosts = safePosts.filter((p) => p.authorId === profile.id);
  const bookmarkedPosts = safePosts.filter((p) => p.isBookmarked);
  const likedPosts = safePosts.filter((p) => p.isLiked);

  const visiblePosts =
    contentTab === 'mine'
      ? myPosts
      : contentTab === 'bookmarked'
      ? bookmarkedPosts
      : likedPosts;

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-white pb-24 md:pb-8">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-[#0B0F19]/92 backdrop-blur-lg border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <h1 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
            @{profile.username}
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            {isAdminRole && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="min-h-[40px] px-3 rounded-xl bg-gradient-to-r from-amber-400/25 to-yellow-400/20 border border-amber-400/55 hover:brightness-110 text-xs font-extrabold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[40px] px-3 rounded-xl bg-white/8 border border-white/10 hover:bg-white/12 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-4 h-4 text-amber-300" />
              <span>Profil &amp; Hesab</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        {/* Identity + Followers Stats */}
        <section className="flex flex-col items-center text-center space-y-3">
          <div className="relative">
            <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500 shadow-lg shadow-amber-500/15">
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
              />
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-extrabold text-white">
              {profile.fullName}
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
              {profile.bio}
            </p>
          </div>

          {/* Stats Strip */}
          <div className="w-full max-w-sm grid grid-cols-3 divide-x divide-white/10 py-2">
            <div className="px-2">
              <p className="font-mono-num text-lg font-extrabold text-white">
                {formatStat(profile.followingCount)}
              </p>
              <p className="text-[11px] text-slate-400">İzləmə</p>
            </div>
            <div className="px-2">
              <p className="font-mono-num text-lg font-extrabold text-white">
                {formatStat(profile.followersCount)}
              </p>
              <p className="text-[11px] text-slate-400">İzləyici</p>
            </div>
            <div className="px-2">
              <p className="font-mono-num text-lg font-extrabold text-white">
                {formatStat(profile.likesCount)}
              </p>
              <p className="text-[11px] text-slate-400">Bəyənmə</p>
            </div>
          </div>
        </section>

        {/* Wallet / Coin Store Card */}
        <section className="rounded-3xl border border-amber-400/25 bg-gradient-to-br from-[#161D31] via-[#121728] to-[#1A132B] p-4 sm:p-5 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div>
                <p className="text-[11px] text-slate-400">Sikkə Balansı</p>
                <p className="font-mono-num text-xl font-extrabold text-amber-300 flex items-center gap-1.5 mt-0.5">
                  <Coins className="w-5 h-5 text-amber-400" />
                  <span>{profile.coins}</span>
                </p>
              </div>

              <div className="h-8 w-px bg-white/10" />

              <div>
                <p className="text-[11px] text-slate-400">Almaz</p>
                <p className="font-mono-num text-xl font-extrabold text-cyan-300 flex items-center gap-1.5 mt-0.5">
                  <Gem className="w-5 h-5 text-cyan-400" />
                  <span>{profile.diamonds}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onAddTestCoins}
              className="min-h-[38px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+500 Test</span>
            </button>
          </div>

          <div className={`grid gap-2.5 ${isAdminRole ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={onOpenWallet}
              className="w-full min-h-[48px] px-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>Cüzdan / Coin Al</span>
            </button>

            {isAdminRole && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="w-full min-h-[48px] px-3 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-500/25 via-yellow-400/20 to-amber-400/30 text-amber-200 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>
        </section>

        {/* PWA Install & Background Notifications Card */}
        <PWAInstallButton />

        {/* Site Announcement & Rules Strip */}
        {((!hideAds && siteSettings?.announcementBanner?.trim()) ||
          siteSettings?.siteRules?.trim()) && (
          <section className="rounded-2xl border border-white/10 bg-[#121728] p-3.5 space-y-2.5">
            {!hideAds && siteSettings?.announcementBanner?.trim() && (
              <div className="flex items-start gap-2 text-xs text-amber-200">
                <Megaphone className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{siteSettings.announcementBanner}</p>
              </div>
            )}
            {siteSettings?.siteRules?.trim() && (
              <button
                type="button"
                onClick={() => setIsRulesOpen(true)}
                className="w-full min-h-[38px] px-3 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center justify-between cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-300" />
                  <span>{siteSettings.siteName || 'PulTok'} Qaydaları</span>
                </span>
                <span className="text-[11px] text-amber-300">Oxu</span>
              </button>
            )}
          </section>
        )}

        {/* Content Tabs: Paylaşımlarım / Əlfəcinlər / Bəyəndiklərim */}
        <section className="space-y-3">
          <div className="grid grid-cols-3 border-b border-white/10">
            <button
              type="button"
              onClick={() => setContentTab('mine')}
              className={`min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                contentTab === 'mine'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>Paylaşımlarım</span>
            </button>

            <button
              type="button"
              onClick={() => setContentTab('bookmarked')}
              className={`min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                contentTab === 'bookmarked'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              <span>Əlfəcinlər</span>
            </button>

            <button
              type="button"
              onClick={() => setContentTab('liked')}
              className={`min-h-[46px] flex items-center justify-center gap-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                contentTab === 'liked'
                  ? 'border-amber-400 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Heart className="w-4 h-4" />
              <span>Bəyəndiklərim</span>
            </button>
          </div>

          {visiblePosts.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-1.5">
              <p className="text-sm font-semibold text-slate-300">
                Bu bölmədə hələ paylaşım yoxdur
              </p>
              <p className="text-xs text-slate-500">
                Ana səhifədə paylaşımları bəyənin, yadda saxlayın və ya "+" düyməsi ilə yenisini yaradın.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {visiblePosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onSelectPost(post.id)}
                  className="relative aspect-[3/4] rounded-xl overflow-hidden bg-[#131A2A] cursor-pointer group"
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
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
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
        </section>
      </div>

      {/* Platform Rules Modal */}
      {isRulesOpen && siteSettings?.siteRules && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsRulesOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121728] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-300" />
                <span>{siteSettings.siteName || 'PulTok'} Qaydaları</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsRulesOpen(false)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 whitespace-pre-line leading-relaxed">
              {siteSettings.siteRules}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
