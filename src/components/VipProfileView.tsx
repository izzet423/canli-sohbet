import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Crown,
  Edit3,
  ExternalLink,
  Eye,
  Film,
  Flag,
  Gamepad2,
  Gift,
  Heart,
  ImagePlus,
  Instagram,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Play,
  Plus,
  Radio,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trophy,
  User as UserIcon,
  UserCheck,
  UserPlus,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import {
  COINS_PER_AZN,
  GIFT_CATALOG,
  MIN_WITHDRAWAL_COINS,
  VIP_MEMBERSHIP_COST,
  VIP_MEMBERSHIP_DAYS,
} from '../data/mockData';
import { isApkWebView } from '../lib/environment';
import type {
  AdSenseConfig,
  AffiliateProduct,
  ApkConfig,
  GiftDefinition,
  GiftType,
  NativeSponsorConfig,
  PaymentMethod,
  PostItem,
  ProfileContentTab,
  UserProfile,
  WithdrawalRequest,
} from '../types/pultok';
import { AdSenseBanner } from './AdSenseBanner';
import { ApkDownloadCard } from './ApkDownloadCard';
import { GiftPickerModal } from './GiftPickerModal';
import { NativeSponsorSection } from './NativeSponsorSection';

interface VipProfileViewProps {
  profile: UserProfile;
  posts: PostItem[];
  adSenseConfig: AdSenseConfig;
  apkConfig: ApkConfig;
  nativeSponsorConfig: NativeSponsorConfig;
  affiliateProducts: AffiliateProduct[];
  leaderboardRank: number;
  followingIds: string[];
  focusedPostId?: string | null;
  onClearFocusedPost?: () => void;
  onOpenEdit: () => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => boolean | void;
  onAddPost: (payload: {
    title: string;
    caption: string;
    category: string;
    mediaType: 'post' | 'short';
    imageUrl?: string;
  }) => boolean | void;
  onRecordView: (postId: string) => void;
  onSendGift: (postId: string, giftId: GiftType) => { ok: boolean; message: string };
  onPreviewGift: (gift: GiftDefinition, creatorName: string) => void;
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
  onToggleFollowCreator: (userId: string) => void;
  onOpenMessages: (userId?: string) => void;
  onOpenUserProfile?: (userOrPartial: Partial<UserProfile> & { id?: string; username?: string; fullName?: string; avatarUrl?: string }) => void;
  onGoToGames: () => void;
  onGoToLeaderboard: () => void;
  onGoToRecommendations?: () => void;
  onOpenWallet: (tab?: 'buy' | 'withdraw') => void;
  withdrawalRequests?: WithdrawalRequest[];
  onSubmitWithdrawal?: (payload: {
    amountCoins: number;
    method: PaymentMethod;
    destination: string;
  }) => { ok: boolean; error?: string };
  canAccessSecretAdmin?: boolean;
  pendingPaymentsCount?: number;
  onOpenSecretAdmin?: () => void;
  onPurchaseVip?: () => void;
  onReportPost: (postId: string, reason: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const VipProfileView: React.FC<VipProfileViewProps> = ({
  profile,
  posts,
  adSenseConfig,
  apkConfig,
  nativeSponsorConfig,
  affiliateProducts,
  leaderboardRank,
  followingIds,
  focusedPostId,
  onClearFocusedPost,
  onOpenEdit,
  onToggleLike,
  onAddComment,
  onAddPost,
  onRecordView,
  onSendGift,
  onPreviewGift,
  giftSoundEnabled,
  onToggleGiftSound,
  onToggleFollowCreator,
  onOpenMessages,
  onOpenUserProfile,
  onGoToGames,
  onGoToLeaderboard,
  onGoToRecommendations,
  onOpenWallet,
  withdrawalRequests = [],
  onSubmitWithdrawal,
  canAccessSecretAdmin = false,
  pendingPaymentsCount = 0,
  onOpenSecretAdmin,
  onPurchaseVip,
  onReportPost,
  onNotify,
}) => {
  const [contentTab, setContentTab] = useState<ProfileContentTab>('posts');
  const [showNewPost, setShowNewPost] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [newCategory, setNewCategory] = useState('Oyun');
  const [newMediaType, setNewMediaType] = useState<'post' | 'short'>('post');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [selectedMediaId, setSelectedMediaId] = useState<string | null>(null);
  const [giftPickerPostId, setGiftPickerPostId] = useState<string | null>(null);
  const [openReportPostId, setOpenReportPostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [imgErrorIds, setImgErrorIds] = useState<Record<string, boolean>>({});

  // Diamond Cash-out / Withdraw State & Calculations
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawCardNumber, setWithdrawCardNumber] = useState('');
  const [withdrawAmountDiamonds, setWithdrawAmountDiamonds] = useState(500);
  const [withdrawMethodPick, setWithdrawMethodPick] = useState<PaymentMethod>('bank_card');
  const [withdrawFormError, setWithdrawFormError] = useState('');

  const myWithdrawals = withdrawalRequests.filter((w) => w.userId === profile.id);
  const diamondsCount = Number(profile.diamonds ?? profile.withdrawableCoins ?? 0);
  const diamondsAzn = (diamondsCount / COINS_PER_AZN).toFixed(2);

  const handleProfileWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawFormError('');

    if (profile.id === 'guest') {
      setWithdrawFormError('Pul çıxarmaq üçün əvvəlcə hesabınıza daxil olun.');
      return;
    }

    const cleanCard = withdrawCardNumber.replace(/\s+/g, '');
    if (withdrawMethodPick === 'bank_card' && cleanCard.length !== 16) {
      setWithdrawFormError('16 rəqəmli bank kartı nömrənizi tam daxil edin.');
      return;
    }
    if (!cleanCard) {
      setWithdrawFormError('Hesab ünvanını və ya kart nömrəsini daxil edin.');
      return;
    }

    if (withdrawAmountDiamonds < MIN_WITHDRAWAL_COINS) {
      setWithdrawFormError(`Minimum çıxarış məbləği ${MIN_WITHDRAWAL_COINS} Almazdır (5.00 AZN).`);
      return;
    }

    if (withdrawAmountDiamonds > diamondsCount) {
      setWithdrawFormError(
        `Almaz balansınız kifayət deyil (${diamondsCount} Almaz = ${diamondsAzn} AZN).`
      );
      return;
    }

    if (onSubmitWithdrawal) {
      const res = onSubmitWithdrawal({
        amountCoins: withdrawAmountDiamonds,
        method: withdrawMethodPick,
        destination: cleanCard,
      });
      if (res && !res.ok) {
        setWithdrawFormError(res.error || 'Çıxarış sorğusu göndərilə bilmədi.');
        return;
      }
    } else {
      onOpenWallet('withdraw');
    }

    onNotify('Çıxarış sorğunuz Baş Adminə göndərildi və "Gözləmədə" statusu aldı!', 'success');
    setIsWithdrawModalOpen(false);
    setWithdrawCardNumber('');
  };

  useEffect(() => {
    if (!focusedPostId) return;
    const target = posts.find((p) => p.id === focusedPostId);
    if (target) {
      if (target.type === 'short') setContentTab('shorts');
      else if (target.type === 'live') setContentTab('live');
      else setContentTab('posts');
      setSelectedMediaId(target.id);
    }
    onClearFocusedPost?.();
  }, [focusedPostId, onClearFocusedPost, posts]);

  const reportReasons = [
    'Müəllif hüququ pozuntusu',
    'Qadağan olunmuş məzmun',
    'Saxta hesab / Spam',
  ] as const;

  const inApk = isApkWebView();
  const visibleBadges = canAccessSecretAdmin
    ? profile.badges
    : profile.badges.filter((b) => !/(admin|inzibatçı|qurucu|owner)/i.test(b));
  const referralUrl = `https://pultok.com/?ref=${profile.username}`;
  const selectedMedia = posts.find((p) => p.id === selectedMediaId) || null;
  const giftPickerPost = posts.find((p) => p.id === giftPickerPostId) || null;
  const featuredLiveGifts = GIFT_CATALOG.filter((g) =>
    ['flower', 'gold_heart', 'crown', 'flame_rocket'].includes(g.id)
  );

  const openMediaModal = (postId: string) => {
    setSelectedMediaId(postId);
    onRecordView(postId);
  };

  const filteredPosts = posts.filter((p) => {
    if (contentTab === 'posts') return p.type === 'post';
    if (contentTab === 'shorts') return p.type === 'short';
    if (contentTab === 'live') return p.type === 'live';
    return false;
  });

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify('Şəkil ölçüsü 2MB-dan kiçik olmalıdır.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newTitle.trim();
    const cleanCaption = newCaption.trim();
    const hasMedia = Boolean(newImageUrl.trim());

    if (!cleanTitle && !cleanCaption && !hasMedia) {
      onNotify(
        'Boş paylaşım etmək olmaz! Zəhmət olmasa başlıq, təsvir və ya foto/video əlavə edin.',
        'error'
      );
      return;
    }

    const allowed = onAddPost({
      title: cleanTitle,
      caption: cleanCaption,
      category: newCategory,
      mediaType: newMediaType,
      imageUrl: newImageUrl.trim() || undefined,
    });
    if (allowed !== false) {
      setNewTitle('');
      setNewCaption('');
      setNewImageUrl('');
      setShowNewPost(false);
      setContentTab(newMediaType === 'short' ? 'shorts' : 'posts');
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMedia || !commentText.trim()) return;
    const allowed = onAddComment(selectedMedia.id, commentText.trim());
    if (allowed !== false) {
      setCommentText('');
    }
  };

  const handleCopyReferral = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      onNotify(
        'Dəvət linkiniz kopyalandı! Hər dost dəvətinə +20 PulTok Sikkəsi qazanın.',
        'success'
      );
    } catch {
      onNotify(`Dəvət linkiniz: ${referralUrl}`, 'success');
    }
  };

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      onNotify(`Profil və dəvət linkiniz kopyalandı: ${referralUrl}`, 'success');
    } catch {
      onNotify(`PulTok-da @${profile.username} VIP profilini izləyin!`, 'success');
    }
  };

  const formatNumber = (n: number) => {
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return n.toString();
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Clean TikTok / Instagram Style Dark Profile Header (#0B0F19) */}
      <section className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 sm:p-7 shadow-[0_12px_40px_rgba(0,0,0,0.45)] space-y-6 min-w-0">
        {/* Top Row: Avatar + Identity + Top Actions */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 min-w-0">
            {/* Neon Ring Avatar + Online Status Dot */}
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0">
              <div className="w-full h-full rounded-full p-[3px] bg-gradient-to-tr from-sky-400 via-amber-400 to-rose-500 shadow-[0_0_24px_rgba(56,189,248,0.28)]">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0B0F19] border-2 border-[#0B0F19]">
                  {!imgErrorIds['avatar'] ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      referrerPolicy="no-referrer"
                      onError={() => setImgErrorIds((prev) => ({ ...prev, avatar: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#131A2A] text-amber-400 font-display text-3xl font-bold">
                      {profile.fullName.charAt(0)}
                    </div>
                  )}
                </div>
              </div>
              <span
                title={profile.isOnline ? 'Onlayn' : 'Oflayn'}
                className={`absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full border-2 border-[#0B0F19] ${
                  profile.isOnline ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-slate-500'
                }`}
              />
            </div>

            {/* Name, Username & Metadata */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight truncate">
                  {profile.fullName}
                </h1>
                {profile.isVip && (
                  <span
                    title="VIP Üzv · Paylaşımlar lentdə ön sıradadır"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-500 text-slate-950 text-xs font-extrabold shadow-[0_0_16px_rgba(251,191,36,0.65)] shrink-0"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>VIP</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-400">
                <span className="text-slate-200 font-semibold">@{profile.username}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{profile.city}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-medium font-mono-num">
                  Səviyyə {profile.level}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">
                  {profile.isOnline ? 'İndi onlayndır' : 'Oflayn'}
                </span>
              </div>

              {visibleBadges.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs text-slate-300">
                  {visibleBadges.map((badge, idx) => (
                    <span key={badge} className="inline-flex items-center gap-1">
                      {idx === 0 && <Award className="w-3.5 h-3.5 text-amber-400" />}
                      <span>{badge}</span>
                      {idx < visibleBadges.length - 1 && (
                        <span className="text-slate-600 ml-2" aria-hidden="true">
                          /
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Profile Primary Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {profile.isVip ? (
              <span className="px-3.5 py-2 rounded-xl border border-amber-400/45 bg-amber-400/15 text-xs font-extrabold text-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.22)] inline-flex items-center gap-1.5 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>VIP Üzv ({VIP_MEMBERSHIP_DAYS} gün aktiv)</span>
              </span>
            ) : (
              onPurchaseVip && (
                <button
                  type="button"
                  onClick={onPurchaseVip}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-500 text-slate-950 text-xs font-extrabold hover:brightness-105 shadow-[0_0_18px_rgba(251,191,36,0.4)] transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    VIP Üzv Ol ({VIP_MEMBERSHIP_COST} Sikkə / {VIP_MEMBERSHIP_DAYS} gün)
                  </span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={handleShareProfile}
              className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-medium text-slate-200 hover:text-white hover:border-white/25 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Paylaş</span>
            </button>
            <button
              type="button"
              onClick={onOpenEdit}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Profili Düzəlt</span>
            </button>
            {canAccessSecretAdmin && onOpenSecretAdmin && (
              <button
                type="button"
                onClick={onOpenSecretAdmin}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold hover:from-amber-300 hover:to-yellow-200 shadow-[0_0_16px_rgba(251,191,36,0.3)] transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Paneli Aç</span>
                {pendingPaymentsCount > 0 && (
                  <span className="font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                    {pendingPaymentsCount > 99 ? '99+' : pendingPaymentsCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Bio, Interest Tags & Quick Links */}
        <div className="pt-5 border-t border-white/10 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {profile.bio}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-amber-300/90 shrink-0">
              {profile.interests.map((tag) => (
                <span key={tag} className="hover:text-amber-300 transition-colors">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!inApk && profile.socialLinks.instagram && (
              <a
                href={profile.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-medium text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Instagram className="w-3.5 h-3.5 text-rose-400" />
                <span>Instagram</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            )}
            {!inApk && profile.socialLinks.tiktok && (
              <a
                href={profile.socialLinks.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-medium text-slate-200 hover:border-sky-400/50 hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Film className="w-3.5 h-3.5 text-sky-400" />
                <span>TikTok</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            )}
            {!inApk && profile.socialLinks.youtube && (
              <a
                href={profile.socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-medium text-slate-200 hover:border-red-400/50 hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Youtube className="w-3.5 h-3.5 text-red-400" />
                <span>YouTube</span>
                <ExternalLink className="w-3 h-3 text-slate-500" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onOpenMessages()}
              className="px-4 py-2 rounded-xl border border-white/10 bg-[#131A2A] text-xs font-semibold text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Mesajlar</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenWallet('buy')}
              className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Sikkə Al / Balans Artır</span>
            </button>
            <button
              type="button"
              onClick={() => setIsWithdrawModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-400/40 text-xs font-bold text-emerald-300 hover:brightness-110 transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md shadow-emerald-500/10"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Pul Çıxar (Almaz)</span>
            </button>
            <button
              type="button"
              onClick={onGoToGames}
              className="px-4 py-2 rounded-xl bg-sky-400/10 border border-sky-400/30 text-xs font-semibold text-sky-300 hover:bg-sky-400/20 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Oyunla Qazan</span>
            </button>
          </div>
        </div>

        {/* Clean TikTok/Instagram Style Statistics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
          <div className="rounded-xl border border-white/10 bg-[#131A2A]/75 p-3.5 sm:p-4 text-center sm:text-left">
            <p className="text-xs text-slate-400">Paylaşımlar</p>
            <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-1">
              {profile.stats.posts}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#131A2A]/75 p-3.5 sm:p-4 text-center sm:text-left">
            <p className="text-xs text-slate-400">İzləyicilər</p>
            <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-1">
              {formatNumber(profile.stats.followers)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/35 bg-gradient-to-b from-[#131A2A] to-emerald-950/20 p-3.5 sm:p-4 text-center sm:text-left">
            <p className="text-xs text-emerald-300 font-bold flex items-center justify-center sm:justify-start gap-1">
              <span>💎 Ev Sahibi Qazancı (Almaz)</span>
            </p>
            <div className="flex flex-wrap items-baseline justify-center sm:justify-between gap-1 mt-1">
              <p className="font-mono-num text-xl sm:text-2xl font-black text-emerald-400">
                {diamondsCount} 💎
              </p>
              <span className="font-mono-num text-xs text-emerald-300 font-extrabold">
                {diamondsAzn} AZN (100 💎 = 1 AZN)
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-amber-400/25 bg-[#131A2A]/75 p-3.5 sm:p-4 text-center sm:text-left">
            <p className="text-xs text-amber-300/90">PulTok Sikkəsi</p>
            <div className="flex flex-wrap items-baseline justify-center sm:justify-between gap-2 mt-1">
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-amber-400">
                {profile.coins}
              </p>
              <span className="font-mono-num text-xs text-slate-300">
                #{leaderboardRank} Reytinq
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Feed (8 cols) + Side Menu with Referral & AdSense Banner (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main 8 cols: 4-Section Content Grid */}
        <section className="lg:col-span-8 space-y-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div className="flex items-center gap-1 bg-[#131A2A] p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar max-w-full">
              {(
                [
                  { id: 'posts', label: 'Paylaşımlar', icon: <LayoutGrid className="w-4 h-4" /> },
                  { id: 'shorts', label: 'Qısa Videolar', icon: <Film className="w-4 h-4" /> },
                  { id: 'live', label: 'Canlı Yayımlar', icon: <Radio className="w-4 h-4" /> },
                  { id: 'about', label: 'Haqqında', icon: <UserIcon className="w-4 h-4" /> },
                ] as const
              ).map((tab) => {
                const active = contentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setContentTab(tab.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowNewPost((v) => !v)}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Paylaşım</span>
            </button>
          </div>

          {/* Inline New Post Composer (Unlimited, Monetized via 1,000 Views & Gifts) */}
          {showNewPost && (
            <form
              onSubmit={handleCreatePost}
              className="rounded-2xl border border-amber-400/30 bg-[#131A2A] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-white">
                  Yeni Foto və ya Video Paylaşımı
                </h3>
                <span className="font-mono-num text-xs font-medium text-emerald-400">
                  Limitsiz paylaşım · Hər paylaşıma +5 PulTok Sikkəsi
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setNewMediaType('post')}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    newMediaType === 'post'
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-[#0B0F19] text-slate-400 hover:text-white'
                  }`}
                >
                  Foto Paylaşım
                </button>
                <button
                  type="button"
                  onClick={() => setNewMediaType('short')}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    newMediaType === 'short'
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-[#0B0F19] text-slate-400 hover:text-white'
                  }`}
                >
                  Qısa Video
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Paylaşım başlığı..."
                  className="w-full min-w-0 sm:col-span-2 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="Oyun">Oyun</option>
                  <option value="Musiqi">Musiqi</option>
                  <option value="CanlıYayım">CanlıYayım</option>
                  <option value="Bakı">Bakı</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder="Qısa təsvir və ya fikir yazın..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none resize-none"
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/10 bg-[#0B0F19] text-xs font-medium text-slate-300 hover:border-white/25 cursor-pointer w-fit">
                  <ImagePlus className="w-4 h-4 text-amber-400" />
                  <span>{newImageUrl ? 'Şəkil seçildi' : 'Cihazdan şəkil seç (istəyə bağlı)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowNewPost(false)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                  >
                    Bağla
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 cursor-pointer"
                  >
                    Dərc Et
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Content Grid Tabs */}
          {contentTab === 'about' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-white/10 bg-[#131A2A] p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-white">
                  Profil Məlumatları
                </h3>
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between py-2 border-b border-white/10">
                    <dt className="text-slate-400">Üzvlük tarixi</dt>
                    <dd className="text-white font-medium">{profile.joinedAt}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/10">
                    <dt className="text-slate-400">Şəhər</dt>
                    <dd className="text-white font-medium">{profile.city}</dd>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/10">
                    <dt className="text-slate-400">VIP Səviyyə</dt>
                    <dd className="font-mono-num text-amber-400 font-semibold">
                      Səviyyə {profile.level} ({profile.xp}% XP)
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-slate-400">Toplam Reytinq Xalı</dt>
                    <dd className="font-mono-num text-emerald-400 font-semibold">
                      {profile.stats.coinsEarned} PulTok Sikkəsi
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#131A2A] p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-white">
                  Maraq Dairələri və Nişanlar
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-slate-400 mb-1.5">Aktiv mövzular</p>
                    <p className="text-sm text-slate-200">{profile.interests.join(' · ')}</p>
                  </div>
                  <div className="pt-3 border-t border-white/10">
                    <p className="text-xs text-slate-400 mb-2">Qazanılmış nişanlar</p>
                    <ul className="space-y-2 text-sm text-slate-200">
                      {visibleBadges.map((b) => (
                        <li key={b} className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-3 border-t border-white/10">
                    <p className="text-xs text-slate-400 mb-2">Növbəti səviyyəyə irəliləyiş</p>
                    <div className="h-2 rounded-full bg-[#0B0F19] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-amber-400 rounded-full transition-all"
                        style={{ width: `${profile.xp}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredPosts.map((item, idx) => {
                const reportOpen = openReportPostId === item.id;
                return (
                  <React.Fragment key={item.id}>
                    <article className="group rounded-2xl border border-white/10 bg-[#131A2A] overflow-hidden flex flex-col justify-between transition-colors hover:border-white/20">
                      <div>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => openMediaModal(item.id)}
                            className="relative block w-full aspect-[4/3] bg-[#0B0F19] overflow-hidden cursor-pointer text-left"
                          >
                            {item.videoUrl ? (
                              <video
                                src={item.videoUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                            ) : item.imageUrl && !imgErrorIds[item.id] ? (
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setImgErrorIds((prev) => ({ ...prev, [item.id]: true }))
                                }
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex flex-col items-center justify-center p-4 text-center">
                                <Coins className="w-8 h-8 text-amber-400 mb-2" />
                                <span className="text-xs font-medium text-slate-300">
                                  {item.category}
                                </span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-slate-200">
                              <span className="font-medium">
                                {item.isLiveNow ? 'Canlı Yayım' : item.duration || item.category}
                              </span>
                              <span className="font-mono-num inline-flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5 text-slate-300" />
                                {item.views}
                              </span>
                            </div>

                            {(item.type === 'short' || item.type === 'live') && (
                              <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">
                                <Play className="w-3.5 h-3.5 fill-current" />
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenReportPostId(reportOpen ? null : item.id);
                            }}
                            title="Paylaşımdan şikayət et"
                            className={`absolute top-3 left-3 px-2.5 py-1.5 rounded-lg backdrop-blur-md border text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                              reportOpen
                                ? 'border-rose-400/60 bg-rose-500/80 text-white'
                                : 'border-white/15 bg-black/60 text-slate-200 hover:text-rose-300 hover:border-rose-400/40'
                            }`}
                          >
                            <Flag className="w-3 h-3" />
                            <span>Şikayət et</span>
                          </button>
                        </div>

                        {reportOpen && (
                          <div className="px-4 py-3 border-b border-rose-400/20 bg-rose-500/5 space-y-2">
                            <p className="text-[11px] font-semibold text-rose-300">
                              Şikayət səbəbini seçin:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {reportReasons.map((reason) => (
                                <button
                                  key={reason}
                                  type="button"
                                  onClick={() => {
                                    onReportPost(item.id, reason);
                                    setOpenReportPostId(null);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#0B0F19] hover:border-rose-400/50 text-[11px] text-slate-200 hover:text-white transition-colors cursor-pointer"
                                >
                                  {reason}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                            <div className="flex items-center gap-2 min-w-0 truncate">
                              <span className="text-amber-400 font-medium">#{item.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-300 truncate">
                                @{item.authorUsername || profile.username}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.authorId && item.authorId !== profile.id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onToggleFollowCreator(item.authorId!)}
                                    className={`text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1 ${
                                      followingIds.includes(item.authorId)
                                        ? 'text-emerald-400'
                                        : 'text-sky-400 hover:text-sky-300'
                                    }`}
                                  >
                                    {followingIds.includes(item.authorId) ? (
                                      <>
                                        <UserCheck className="w-3 h-3" />
                                        <span>İzlənilir</span>
                                      </>
                                    ) : (
                                      <>
                                        <UserPlus className="w-3 h-3" />
                                        <span>İzlə</span>
                                      </>
                                    )}
                                  </button>
                                  <span aria-hidden="true">·</span>
                                  <button
                                    type="button"
                                    onClick={() => onOpenMessages(item.authorId)}
                                    className="text-[11px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                                  >
                                    Mesaj
                                  </button>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              <span>{item.createdAt}</span>
                            </div>
                          </div>
                          <h3 className="font-display text-base font-semibold text-white leading-snug">
                            {item.title}
                          </h3>
                          <p className="text-sm text-slate-400 line-clamp-2">{item.caption}</p>
                        </div>
                      </div>

                      <div className="border-t border-white/10">
                        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={() => onToggleLike(item.id)}
                              className={`inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${
                                item.isLiked ? 'text-rose-400' : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${item.isLiked ? 'fill-current' : ''}`} />
                              <span className="font-mono-num">{item.likes}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openMediaModal(item.id)}
                              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span className="font-mono-num">{item.comments} şərh</span>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setGiftPickerPostId(item.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-400/35 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>Hədiyyə Göndər</span>
                            {(item.giftsReceivedCoins || 0) > 0 && (
                              <span className="font-mono-num text-[11px] text-amber-200">
                                · {item.giftsReceivedCoins}
                              </span>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>

                    {/* Non-intrusive Google AdSense block every 5 posts */}
                    {(idx + 1) % 5 === 0 && (
                      <AdSenseBanner config={adSenseConfig} variant="feed" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 4 cols: Side Menu (Leaderboard Rank + Android APK + Referral Link + AdSense Banner) */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          {/* Social Ranking & Leaderboard Card */}
          <div className="rounded-2xl border border-white/10 bg-[#131A2A] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-base font-bold text-white">Reytinq və Liderlər</h2>
              </div>
              <span className="font-mono-num text-xs font-semibold text-amber-400">
                #{leaderboardRank} Yer
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Limitsiz foto/video paylaşın (+5 Sikkə), Bilik Viktorinası oynayın və Zenflux AI
              YouTube tapşırıqlarını tamamlayaraq <strong className="text-slate-200">PulTok Sikkəsi</strong>{' '}
              toplayın.
            </p>

            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3 flex items-center justify-between text-xs">
              <span className="text-slate-400">Cari Reytinq Xalınız</span>
              <span className="font-mono-num font-bold text-amber-400">
                {profile.coins} PulTok Sikkəsi
              </span>
            </div>

            <button
              type="button"
              onClick={onGoToLeaderboard}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-semibold hover:bg-amber-400/25 transition-colors cursor-pointer"
            >
              Liderlər Cədvəlinə (Top Yaradıcılar) Bax
            </button>
          </div>

          {/* Android .APK Download Card (hidden inside APK WebView) */}
          <ApkDownloadCard apkConfig={apkConfig} onNotify={onNotify} />

          {/* Referral System Card */}
          <div className="rounded-2xl border border-amber-400/25 bg-[#131A2A] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-base font-bold text-white">Dost Dəvəti</h2>
              </div>
              <span className="font-mono-num text-xs font-semibold text-emerald-400">
                +20 Sikkə
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Unikal dəvət linkinizi paylaşın və qoşulan hər dostunuza görə dərhal +20 PulTok
              Sikkəsi qazanın.
            </p>

            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-2.5 flex items-center justify-between gap-2 min-w-0">
              <code className="font-mono-num text-[11px] text-slate-200 truncate min-w-0">
                {referralUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyReferral}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-semibold hover:bg-amber-300 inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Linki Kopyala</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-400">
                Dəvət edilən:{' '}
                <strong className="text-white font-mono-num">{profile.referralCount}</strong>
              </span>
              <span className="font-mono-num font-semibold text-amber-300">
                +{profile.referralCoinsEarned} Sikkə qazanc
              </span>
            </div>
          </div>

          {/* Side Menu Bottom AdSense Banner */}
          <AdSenseBanner config={adSenseConfig} variant="sidebar" />
        </aside>
      </div>

      {/* Native Reklam (MGID / Adskeeper) & Birbaşa Sponsor Banneri */}
      <NativeSponsorSection
        config={nativeSponsorConfig}
        affiliateProducts={affiliateProducts}
        onOpenRecommendations={onGoToRecommendations || (() => {})}
      />

      {/* Media Detail & Interactive Comments Modal */}
      {selectedMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#131A2A] overflow-hidden my-8">
            <div className="relative aspect-video bg-[#0B0F19]">
              {selectedMedia.videoUrl ? (
                <video
                  src={selectedMedia.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              ) : selectedMedia.imageUrl && !imgErrorIds[selectedMedia.id] ? (
                <img
                  src={selectedMedia.imageUrl}
                  alt={selectedMedia.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-900">
                  <Film className="w-10 h-10 text-amber-400" />
                </div>
              )}
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  @{selectedMedia.authorUsername || profile.username} · #{selectedMedia.category} ·{' '}
                  {selectedMedia.createdAt}
                </span>
                <span className="font-mono-num inline-flex items-center gap-1 text-slate-200">
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  {(selectedMedia.viewCount ?? 0).toLocaleString('az-AZ')} baxış
                </span>
              </div>

              <div>
                <h3 className="font-display text-lg font-bold text-white">{selectedMedia.title}</h3>
                <p className="text-sm text-slate-300 mt-1">{selectedMedia.caption}</p>
              </div>

              {/* Virtual Gift Bar inside Video / Live Stream Modal */}
              <div className="rounded-xl border border-amber-400/25 bg-[#0B0F19] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white inline-flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-amber-400" />
                    Canlı Hədiyyə Göndər (Səsli Tam Ekran Animasiya)
                  </span>
                  <span className="font-mono-num text-amber-300">
                    Cəmi: {selectedMedia.giftsReceivedCoins || 0} Sikkə
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {featuredLiveGifts.map((gift) => (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => onSendGift(selectedMedia.id, gift.id)}
                      className="rounded-lg border border-white/10 bg-[#131A2A] hover:border-amber-400/60 py-2 px-2.5 text-center transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-white">
                        <span>{gift.emoji}</span>
                        <span className="truncate">{gift.name}</span>
                      </div>
                      <p className="font-mono-num text-[11px] text-amber-400 mt-0.5">
                        {gift.cost} Sikkə
                      </p>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setGiftPickerPostId(selectedMedia.id)}
                  className="w-full py-2 px-3 rounded-lg border border-amber-400/35 bg-amber-400/10 hover:bg-amber-400/20 text-xs font-semibold text-amber-300 transition-colors cursor-pointer"
                >
                  45 Hədiyyə Kataloqunu Aç (Gündəlik, Lüks, Əfsanəvi)
                </button>
              </div>

              {/* Comments List */}
              <div className="pt-3 border-t border-white/10 space-y-3">
                <p className="text-xs font-semibold text-slate-300">
                  Şərhlər ({selectedMedia.comments})
                </p>

                <div className="max-h-44 overflow-y-auto space-y-2.5 pr-1">
                  {(selectedMedia.commentsList || []).length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Hələ şərh yoxdur. İlk şərhi siz yazın!
                    </p>
                  ) : (
                    (selectedMedia.commentsList || []).map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-white/5 bg-[#0B0F19] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs">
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
                            <span className="text-slate-500 font-normal">@{c.authorUsername}</span>
                          </button>
                          <span className="text-slate-500">{c.createdAt}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-300">{c.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Şərh yazın..."
                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim()}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Göndər</span>
                  </button>
                </form>
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleLike(selectedMedia.id)}
                    className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-medium text-white hover:bg-white/5 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        selectedMedia.isLiked ? 'text-rose-400 fill-current' : ''
                      }`}
                    />
                    <span>Bəyən ({selectedMedia.likes})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onReportPost(selectedMedia.id, 'Müəllif hüququ və ya qayda pozuntusu')}
                    className="px-3 py-2 rounded-xl border border-rose-400/25 text-xs font-medium text-rose-300 hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Şikayət et</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMediaId(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
                >
                  Bağla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EV SAHİBİ QAZANCI — PUL ÇIXAR / ALMAZLARIN NAĞDLAŞDIRILMASI MODALI */}
      {isWithdrawModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Almazların Nağdlaşdırılması"
        >
          <div className="w-full max-w-lg rounded-2xl border border-emerald-400/35 bg-[#101726] overflow-hidden shadow-2xl flex flex-col max-h-[90dvh]">
            <div className="px-5 py-4 border-b border-white/10 bg-[#0B0F19] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <ArrowDownToLine className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-white truncate">
                    Pul Çıxar (Ev Sahibi Qazancı)
                  </h3>
                  <p className="text-[11px] text-emerald-300 truncate">
                    💎 100 Almaz = 1.00 AZN · Bank Kartına Köçürmə
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawModalOpen(false)}
                aria-label="Bağla"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] text-emerald-200">Mövcud Almaz Balansınız</p>
                  <p className="font-mono-num text-xl font-black text-white mt-0.5">
                    {diamondsCount} 💎
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-emerald-200">AZN Dəyəri</p>
                  <p className="font-mono-num text-xl font-black text-emerald-400 mt-0.5">
                    {diamondsAzn} AZN
                  </p>
                </div>
              </div>

              <form onSubmit={handleProfileWithdrawSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    Çıxarış Üsulu
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWithdrawMethodPick('bank_card')}
                      className={`p-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        withdrawMethodPick === 'bank_card'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/10 bg-[#0B0F19] text-slate-300'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Bank Kartı</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithdrawMethodPick('m10')}
                      className={`p-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        withdrawMethodPick === 'm10'
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/10 bg-[#0B0F19] text-slate-300'
                      }`}
                    >
                      <span>M10 Cüzdan</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1">
                    {withdrawMethodPick === 'bank_card'
                      ? '16 Rəqəmli Bank Kartı Nömrəsi *'
                      : 'M10 Mobil Nömrəniz *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={19}
                    value={withdrawCardNumber}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (withdrawMethodPick === 'bank_card') {
                        const digits = val.replace(/\D/g, '').slice(0, 16);
                        setWithdrawCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
                      } else {
                        setWithdrawCardNumber(val);
                      }
                      setWithdrawFormError('');
                    }}
                    placeholder={
                      withdrawMethodPick === 'bank_card'
                        ? '4169 7388 1234 5678'
                        : '+994XXXXXXXXX'
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num tracking-wider focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label className="font-semibold text-slate-200">
                      Çıxarılacaq Almaz Sayı *
                    </label>
                    <span className="text-emerald-300 font-mono-num font-bold">
                      = {(withdrawAmountDiamonds / 100).toFixed(2)} AZN
                    </span>
                  </div>
                  <input
                    type="number"
                    min={MIN_WITHDRAWAL_COINS}
                    step={100}
                    value={withdrawAmountDiamonds}
                    onChange={(e) => {
                      setWithdrawAmountDiamonds(Number(e.target.value));
                      setWithdrawFormError('');
                    }}
                    className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Minimum çıxarış: {MIN_WITHDRAWAL_COINS} Almaz (5.00 AZN)
                  </p>
                </div>

                {withdrawFormError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{withdrawFormError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-extrabold text-xs sm:text-sm hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span>
                    Çıxarış Sorğusu Göndər ({(withdrawAmountDiamonds / 100).toFixed(2)} AZN)
                  </span>
                </button>
              </form>

              {/* Çıxarış Tarixçəsi (Pending / Gözləmədə statusu ilə) */}
              {myWithdrawals.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <h4 className="text-xs font-bold text-slate-300">
                    Çıxarış Tarixçəniz ({myWithdrawals.length})
                  </h4>
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {myWithdrawals.map((w) => (
                      <div
                        key={w.id}
                        className="rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate">
                            {w.amountAzn.toFixed(2)} AZN ({w.amountCoins} Almaz)
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {w.method === 'bank_card' ? 'Bank Kartı' : w.method} · {w.destination} · {w.createdAt}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 ${
                            w.status === 'Ödənildi'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : w.status === 'Rədd edildi'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                              : 'bg-amber-400/20 text-amber-300 border border-amber-400/40 animate-pulse'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          <span>{w.status}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <GiftPickerModal
        isOpen={Boolean(giftPickerPost)}
        targetCreatorName={giftPickerPost?.authorName || profile.fullName}
        targetPostTitle={giftPickerPost?.title}
        userCoins={profile.coins}
        soundEnabled={giftSoundEnabled}
        onToggleSound={onToggleGiftSound}
        onSelectGift={(giftId) => {
          if (!giftPickerPost) return;
          const res = onSendGift(giftPickerPost.id, giftId);
          if (res.ok) {
            setGiftPickerPostId(null);
          }
        }}
        onPreviewGift={(gift) => {
          const targetName = giftPickerPost?.authorName || profile.fullName;
          setGiftPickerPostId(null);
          onPreviewGift(gift, targetName);
        }}
        onClose={() => setGiftPickerPostId(null)}
      />
    </div>
  );
};
