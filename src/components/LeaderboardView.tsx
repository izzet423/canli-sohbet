import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Coins,
  Crown,
  Gamepad2,
  Gift,
  MessageCircle,
  Phone,
  Trophy,
  UserCheck,
  UserPlus,
  Video,
  Wallet,
} from 'lucide-react';
import { CALL_RATES } from '../data/mockData';
import type {
  AdSenseConfig,
  ApkConfig,
  CallType,
  CoinTransaction,
  GiftDefinition,
  GiftType,
  UserProfile,
} from '../types/pultok';
import { AdSenseBanner } from './AdSenseBanner';
import { ApkDownloadCard } from './ApkDownloadCard';
import { GiftPickerModal } from './GiftPickerModal';

interface LeaderboardViewProps {
  profile: UserProfile;
  users: UserProfile[];
  transactions: CoinTransaction[];
  adSenseConfig: AdSenseConfig;
  apkConfig: ApkConfig;
  followingIds: string[];
  highlightedUserId?: string | null;
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
  onToggleFollowCreator: (userId: string) => void;
  onOpenMessages: (userId?: string) => void;
  onOpenUserProfile?: (user: UserProfile) => void;
  onSendGiftToCreator: (creatorId: string, giftId: GiftType) => { ok: boolean; message: string };
  onPreviewGift: (gift: GiftDefinition, creatorName: string) => void;
  onStartCall?: (peer: UserProfile, callType: CallType) => void;
  onOpenWallet?: () => void;
  onGoToGames: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type SortCriterion = 'coins' | 'posts' | 'followers';

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  profile,
  users,
  transactions,
  adSenseConfig,
  apkConfig,
  followingIds,
  highlightedUserId,
  giftSoundEnabled,
  onToggleGiftSound,
  onToggleFollowCreator,
  onOpenMessages,
  onOpenUserProfile,
  onSendGiftToCreator,
  onPreviewGift,
  onStartCall,
  onOpenWallet,
  onGoToGames,
  onNotify,
}) => {
  const [sortBy, setSortBy] = useState<SortCriterion>('coins');
  const [giftTargetUserId, setGiftTargetUserId] = useState<string | null>(null);

  const mergedUsersMap = new Map<string, UserProfile>();
  for (const u of users) {
    if (!u.isSuspended) {
      mergedUsersMap.set(u.id, u.id === profile.id ? { ...u, ...profile } : u);
    }
  }
  if (profile.id && profile.id !== 'guest-visitor' && !profile.isSuspended && !mergedUsersMap.has(profile.id)) {
    mergedUsersMap.set(profile.id, profile);
  }
  const activeUsers = Array.from(mergedUsersMap.values());
  const giftTargetCreator = activeUsers.find((u) => u.id === giftTargetUserId) || null;

  const sortedByCoins = [...activeUsers].sort((a, b) => b.coins - a.coins);
  const myCoinRank = Math.max(
    1,
    sortedByCoins.findIndex((u) => u.id === profile.id) + 1
  );
  const userAbove = myCoinRank > 1 ? sortedByCoins[myCoinRank - 2] : null;
  const coinsToPassAbove = userAbove ? Math.max(1, userAbove.coins - profile.coins + 1) : 0;

  const rankedUsers = [...activeUsers].sort((a, b) => {
    if (sortBy === 'posts') return b.stats.posts - a.stats.posts;
    if (sortBy === 'followers') return b.stats.followers - a.stats.followers;
    return b.coins - a.coins;
  });

  const topThree = rankedUsers.slice(0, 3);
  const userTransactions = transactions.filter((tx) => tx.userId === profile.id);

  const isRecentlyOnline = (user: UserProfile) => {
    if (!user.lastSeen) return false;
    const ts = Date.parse(user.lastSeen);
    return Number.isFinite(ts) && Date.now() - ts < 120_000;
  };

  const formatMetric = (u: UserProfile) => {
    if (sortBy === 'posts') return `${u.stats.posts} paylaşım`;
    if (sortBy === 'followers') return `${u.stats.followers.toLocaleString('az-AZ')} izləyici`;
    return `${u.coins} Sikkə`;
  };

  return (
    <div className="space-y-6 pb-16">
      {/* User Standing & Free Entertainment Ranking Banner */}
      <section className="rounded-2xl border border-amber-400/25 bg-[#131A2A] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-amber-400">
            100% Pulsuz Sosial Reytinq · PulTok Sikkəsi (Reytinq Xalı)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Liderlər Cədvəli (Top Yaradıcılar)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Limitsiz paylaşım edin, Bilik Viktorinası oynayın, Zenflux AI YouTube tapşırıqlarını
            tamamlayın və virtual hədiyyələrlə reytinq zirvəsinə qalxın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-xl border border-white/10 bg-[#0B0F19] px-4 py-2.5">
            <p className="text-[11px] text-slate-400">Reytinq Yerin</p>
            <p className="font-mono-num text-xl font-bold text-white">#{myCoinRank}</p>
          </div>
          <div className="rounded-xl border border-amber-400/30 bg-[#0B0F19] px-4 py-2.5">
            <p className="text-[11px] text-slate-400">PulTok Sikkən</p>
            <p className="font-mono-num text-xl font-bold text-amber-400 flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              <span>{profile.coins}</span>
            </p>
          </div>
          {onOpenWallet && (
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-4 py-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Wallet className="w-4 h-4" />
              <span>Sikkə Al</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoToGames}
            className="px-4 py-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Xal Topla</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main 8 Cols: Top 3 Podium + Ranked Table + Coin Activity */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* Top 3 VIP Staggered Podium (Hina / Sugo Style) */}
          <section className="rounded-3xl border border-amber-400/25 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.14),transparent_58%),linear-gradient(180deg,#1B0E36_0%,#110824_100%)] p-4 sm:p-6 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
                  <Crown className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-white">
                    VIP Zirvə Podiumu
                  </h2>
                  <p className="text-[11px] text-purple-200/75">
                    Real PulTok Sikkəsi reytinqi üzrə Top 3 lider
                  </p>
                </div>
              </div>
              <span className="font-mono-num text-[11px] font-semibold text-amber-300 px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-400/25">
                TOP 3
              </span>
            </div>

            {topThree.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">
                Hələ reytinqdə istifadəçi yoxdur.
              </p>
            ) : (
              <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 pt-3">
                {[1, 0, 2].map((podiumIdx) => {
                  const creator = topThree[podiumIdx];
                  if (!creator) {
                    return (
                      <div
                        key={`empty-podium-${podiumIdx}`}
                        className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-3 text-center text-xs text-slate-500 min-h-[140px] flex items-center justify-center"
                      >
                        #{podiumIdx + 1} Boş
                      </div>
                    );
                  }
                  const rank = podiumIdx + 1;
                  const isFirst = rank === 1;
                  const isSecond = rank === 2;
                  const isMe = creator.id === profile.id;
                  const online = isRecentlyOnline(creator);

                  const cardBorder = isFirst
                    ? 'border-amber-400/70 bg-gradient-to-b from-amber-500/25 via-purple-950/60 to-[#130826] shadow-[0_0_28px_rgba(251,191,36,0.2)]'
                    : isSecond
                    ? 'border-slate-300/45 bg-gradient-to-b from-slate-300/15 via-purple-950/50 to-[#110822]'
                    : 'border-orange-400/45 bg-gradient-to-b from-orange-500/15 via-purple-950/50 to-[#110822]';

                  const avatarRing = isFirst
                    ? 'ring-3 ring-amber-400 border-amber-200'
                    : isSecond
                    ? 'ring-2 ring-slate-300 border-slate-200'
                    : 'ring-2 ring-orange-400 border-orange-200';

                  const rankBadgeClass = isFirst
                    ? 'bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950'
                    : isSecond
                    ? 'bg-gradient-to-r from-slate-200 to-slate-400 text-slate-950'
                    : 'bg-gradient-to-r from-orange-300 to-amber-600 text-slate-950';

                  return (
                    <article
                      key={creator.id}
                      className={`relative rounded-2xl border px-2 py-3 sm:p-4 flex flex-col items-center text-center transition-transform ${cardBorder} ${
                        isFirst ? 'min-h-[218px] sm:min-h-[248px] pb-4' : 'min-h-[178px] sm:min-h-[205px]'
                      }`}
                    >
                      {isFirst && (
                        <div className="mb-1 inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-300 animate-bounce">
                          <Crown className="w-4 h-4 sm:w-5 sm:h-5 fill-amber-400/40" />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenUserProfile?.(creator)}
                        className="relative group cursor-pointer flex flex-col items-center w-full min-w-0"
                      >
                        <div className="relative">
                          <img
                            src={creator.avatarUrl}
                            alt={creator.fullName}
                            referrerPolicy="no-referrer"
                            className={`rounded-full object-cover border-2 transition-transform group-hover:scale-105 ${avatarRing} ${
                              isFirst ? 'w-14 h-14 sm:w-20 sm:h-20' : 'w-11 h-11 sm:w-15 sm:h-15'
                            }`}
                          />
                          {online && (
                            <span
                              className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#160A2D]"
                              title="Onlayn"
                            />
                          )}
                          <span
                            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full font-mono-num text-[10px] sm:text-xs font-black shadow ${rankBadgeClass}`}
                          >
                            #{rank}
                          </span>
                        </div>

                        <h3 className="mt-3.5 font-display text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 truncate max-w-full">
                          {creator.fullName}
                        </h3>
                        <p className="text-[10px] sm:text-xs text-purple-200/70 truncate max-w-full">
                          @{creator.username}
                          {isMe ? ' · Siz' : ''}
                        </p>
                      </button>

                      <div className="mt-auto pt-2.5 w-full">
                        <div className="rounded-xl bg-black/35 border border-white/10 px-2 py-1.5 flex items-center justify-center gap-1">
                          <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
                          <span className="font-mono-num text-[11px] sm:text-sm font-extrabold text-amber-300 truncate">
                            {formatMetric(creator)}
                          </span>
                        </div>

                        {!isMe && (
                          <div className="hidden sm:flex items-center justify-center gap-1.5 mt-2">
                            <button
                              type="button"
                              onClick={() => onOpenMessages(creator.id)}
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-sky-500/25 text-sky-300 transition-colors cursor-pointer"
                              title="Mesaj yaz"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setGiftTargetUserId(creator.id)}
                              className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/35 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Gift className="w-3 h-3" />
                              <span>Hədiyyə</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Full Ranked Creators Table */}
          <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Top Yaradıcılar Reytinqi
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {userAbove
                    ? `Növbəti pilləyə (#${myCoinRank - 1} · ${userAbove.fullName}) çatmaq üçün +${coinsToPassAbove} Sikkə lazımdır.`
                    : 'Təbriklər! Hazırda PulTok Sikkəsi üzrə 1-ci yerdəsiniz.'}
                </p>
              </div>

              {/* Segmented Sort Control */}
              <div className="flex items-center gap-1 bg-[#0B0F19] p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar max-w-full">
                {(
                  [
                    { id: 'coins', label: 'PulTok Sikkəsi' },
                    { id: 'posts', label: 'Paylaşımlar' },
                    { id: 'followers', label: 'İzləyicilər' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSortBy(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      sortBy === tab.id
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Cards View (Zero Horizontal Scroll) */}
            <div className="md:hidden space-y-3">
              {rankedUsers.map((creator, idx) => {
                const isMe = creator.id === profile.id;
                const isFollowing = followingIds.includes(creator.id);
                const isHighlighted = highlightedUserId === creator.id;
                return (
                  <div
                    key={creator.id}
                    className={`rounded-xl border p-3.5 space-y-3 ${
                      isHighlighted
                        ? 'border-emerald-400/45 bg-emerald-400/[0.08]'
                        : isMe
                        ? 'border-amber-400/40 bg-amber-400/[0.06]'
                        : 'border-white/10 bg-[#0B0F19]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenUserProfile?.(creator)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                      >
                        <span className="font-mono-num text-sm font-bold text-amber-400 shrink-0">
                          #{idx + 1}
                        </span>
                        <img
                          src={creator.avatarUrl}
                          alt={creator.fullName}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-white/15 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-white group-hover:text-amber-300 truncate transition-colors">
                              {creator.fullName}
                              {isMe && (
                                <span className="text-amber-400 text-xs ml-1">(Siz)</span>
                              )}
                            </p>
                            {creator.isVip && (
                              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            @{creator.username} · Lv.{creator.level}
                          </p>
                        </div>
                      </button>
                      <span className="font-mono-num text-xs font-bold text-amber-400 shrink-0">
                        {creator.coins} Sikkə
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] rounded-lg border border-white/5 bg-[#131A2A] px-3 py-2">
                      <div>
                        <span className="text-slate-400">Paylaşım: </span>
                        <span className="font-mono-num font-semibold text-white">
                          {creator.stats.posts}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-400">İzləyici: </span>
                        <span className="font-mono-num font-semibold text-white">
                          {creator.stats.followers.toLocaleString('az-AZ')}
                        </span>
                      </div>
                    </div>

                    {!isMe && (
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onToggleFollowCreator(creator.id)}
                          className={`flex-1 min-w-[90px] py-2 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                            isFollowing
                              ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                              : 'border-white/10 bg-[#131A2A] text-slate-300 hover:text-white'
                          }`}
                        >
                          {isFollowing ? (
                            <UserCheck className="w-3.5 h-3.5" />
                          ) : (
                            <UserPlus className="w-3.5 h-3.5" />
                          )}
                          <span>{isFollowing ? 'İzlənilir' : 'İzlə'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenMessages(creator.id)}
                          className="p-2 rounded-lg border border-white/10 bg-[#131A2A] text-sky-300 hover:border-sky-400/40 transition-colors cursor-pointer"
                          title="Şəxsi mesaj yaz"
                          aria-label="Şəxsi mesaj yaz"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        {onStartCall && (
                          <>
                            <button
                              type="button"
                              onClick={() => onStartCall(creator, 'voice')}
                              className="p-2 rounded-lg border border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                              title={`Səsli Zəng (${CALL_RATES.voice} Sikkə/dəq)`}
                              aria-label="Səsli Zəng"
                            >
                              <Phone className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onStartCall(creator, 'video')}
                              className="p-2 rounded-lg border border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                              title={`Görüntülü Zəng (${CALL_RATES.video} Sikkə/dəq)`}
                              aria-label="Görüntülü Zəng"
                            >
                              <Video className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setGiftTargetUserId(creator.id)}
                          className="flex-1 min-w-[95px] py-2 px-2.5 rounded-lg border border-amber-400/35 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>Hədiyyə</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="pb-3 font-medium w-12">Yer</th>
                    <th className="pb-3 font-medium">Yaradıcı</th>
                    <th className="pb-3 font-medium text-right">Paylaşım</th>
                    <th className="pb-3 font-medium text-right">İzləyici</th>
                    <th className="pb-3 font-medium text-right">PulTok Sikkəsi</th>
                    <th className="pb-3 font-medium text-right">Dəstək</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {rankedUsers.map((creator, idx) => {
                    const isMe = creator.id === profile.id;
                    const isFollowing = followingIds.includes(creator.id);
                    const isHighlighted = highlightedUserId === creator.id;
                    return (
                      <tr
                        key={creator.id}
                        className={
                          isHighlighted
                            ? 'bg-emerald-400/[0.08]'
                            : isMe
                            ? 'bg-amber-400/[0.06]'
                            : 'hover:bg-white/[0.02]'
                        }
                      >
                        <td className="py-3.5 pr-2 font-mono-num font-bold text-slate-200">
                          #{idx + 1}
                        </td>
                        <td className="py-3.5 pr-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenUserProfile?.(creator)}
                            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                          >
                            <img
                              src={creator.avatarUrl}
                              alt={creator.fullName}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover border border-white/15 shrink-0 group-hover:border-amber-400 transition-colors"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-white group-hover:text-amber-300 truncate transition-colors">
                                  {creator.fullName}
                                  {isMe && (
                                    <span className="text-amber-400 text-xs ml-1.5">(Siz)</span>
                                  )}
                                </p>
                                {creator.isVip && (
                                  <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-slate-400 truncate">
                                @{creator.username} · {creator.city} · Lv.{creator.level}
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="py-3.5 text-right font-mono-num text-slate-300">
                          {creator.stats.posts}
                        </td>
                        <td className="py-3.5 text-right font-mono-num text-slate-300">
                          {creator.stats.followers.toLocaleString('az-AZ')}
                        </td>
                        <td className="py-3.5 text-right font-mono-num font-bold text-amber-400 whitespace-nowrap">
                          {creator.coins} Sikkə
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          {!isMe ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleFollowCreator(creator.id)}
                                className={`px-2 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  isFollowing
                                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                                    : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:text-white'
                                }`}
                                title={isFollowing ? 'İzləməni dayandır' : 'İzlə'}
                              >
                                {isFollowing ? (
                                  <UserCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <UserPlus className="w-3.5 h-3.5" />
                                )}
                                <span>{isFollowing ? 'İzlənilir' : 'İzlə'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenMessages(creator.id)}
                                className="p-1.5 rounded-lg border border-white/10 bg-[#0B0F19] text-sky-300 hover:border-sky-400/40 transition-colors cursor-pointer"
                                title="Şəxsi mesaj yaz"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                              {onStartCall && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onStartCall(creator, 'voice')}
                                    className="p-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                                    title={`Səsli Zəng (${CALL_RATES.voice} Sikkə/dəq)`}
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onStartCall(creator, 'video')}
                                    className="p-1.5 rounded-lg border border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                                    title={`Görüntülü Zəng (${CALL_RATES.video} Sikkə/dəq)`}
                                  >
                                    <Video className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setGiftTargetUserId(creator.id)}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Gift className="w-3.5 h-3.5" />
                                <span>Hədiyyə</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* User Coin & Gift Activity Ledger */}
          <section className="rounded-2xl border border-white/10 bg-[#131A2A] p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-white">
              Son PulTok Sikkəsi Əməliyyatları
            </h3>
            {userTransactions.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center border border-dashed border-white/10 rounded-xl">
                Hələ ki sikkə əməliyyatı qeydə alınmayıb. Paylaşım edin və ya Bilik Viktorinası
                oynayın.
              </p>
            ) : (
              <div className="divide-y divide-white/5">
                {userTransactions.slice(0, 8).map((tx) => {
                  const isPositive = tx.amount >= 0;
                  return (
                    <div
                      key={tx.id}
                      className="py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            isPositive
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : 'bg-rose-500/10 text-rose-400'
                          }`}
                        >
                          {isPositive ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-white truncate">{tx.source}</p>
                          <p className="text-xs text-slate-400">{tx.createdAt}</p>
                        </div>
                      </div>
                      <span
                        className={`font-mono-num font-semibold shrink-0 ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount} Sikkə
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Side Menu 4 Cols: Android APK Download + Zenflux AI / AdSense */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          <ApkDownloadCard apkConfig={apkConfig} onNotify={onNotify} />
          <AdSenseBanner config={adSenseConfig} variant="sidebar" />
        </aside>
      </div>
      <GiftPickerModal
        isOpen={Boolean(giftTargetCreator)}
        targetCreatorName={giftTargetCreator?.fullName || ''}
        userCoins={profile.coins}
        soundEnabled={giftSoundEnabled}
        onToggleSound={onToggleGiftSound}
        onSelectGift={(giftId) => {
          if (!giftTargetCreator) return;
          const res = onSendGiftToCreator(giftTargetCreator.id, giftId);
          if (res.ok) {
            setGiftTargetUserId(null);
          }
        }}
        onPreviewGift={(gift) => {
          if (!giftTargetCreator) return;
          const creatorName = giftTargetCreator.fullName;
          setGiftTargetUserId(null);
          onPreviewGift(gift, creatorName);
        }}
        onClose={() => setGiftTargetUserId(null)}
      />
    </div>
  );
};
