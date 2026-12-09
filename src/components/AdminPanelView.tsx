import React, { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  BellRing,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  Flag,
  Gift,
  Inbox,
  Lock,
  Megaphone,
  Mic,
  Pencil,
  Plus,
  Power,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import { COINS_PER_AZN } from '../data/mockData';
import { ROOM_CREATE_CATEGORIES, ROOM_THEME_LIST } from '../lib/roomThemes';
import { isOfficialPultokDomain } from './AdSenseBanner';
import { OFFICIAL_SIGNED_APK_URL } from '../lib/environment';
import { sanitizeSearchQuery } from '../lib/securityShield';
import { isOwnerUser } from '../lib/supabase';
import { isZegoCloudConfigured } from '../lib/zegocloud';
import type {
  AdSenseConfig,
  AffiliatePlatform,
  AffiliateProduct,
  ApkConfig,
  AppTab,
  CommissionLogItem,
  GiftLogItem,
  LiveRoom,
  NativeSponsorConfig,
  PaymentReceiptRequest,
  PaymentSettingsConfig,
  PostReport,
  RoomThemeId,
  RoomType,
  SupportMessage,
  UserProfile,
  WithdrawalRequest,
  YouTubeTask,
  YouTubeTaskType,
  ZegoCloudConfig,
} from '../types/pultok';

interface AdminPanelViewProps {
  isAdmin: boolean;
  isOwner: boolean;
  platformCommissionCoins: number;
  commissionLogs: CommissionLogItem[];
  paymentSettings: PaymentSettingsConfig;
  paymentRequests: PaymentReceiptRequest[];
  withdrawalRequests: WithdrawalRequest[];
  giftLogs: GiftLogItem[];
  postReports: PostReport[];
  users: UserProfile[];
  youtubeTasks: YouTubeTask[];
  rooms: LiveRoom[];
  adSenseConfig: AdSenseConfig;
  apkConfig: ApkConfig;
  affiliateProducts: AffiliateProduct[];
  nativeSponsorConfig: NativeSponsorConfig;
  oneSignalAppId: string;
  zegoConfig: ZegoCloudConfig;
  supportMessages: SupportMessage[];
  onSavePaymentSettings: (settings: PaymentSettingsConfig) => void;
  onApprovePaymentReceipt: (receiptId: string) => void;
  onRejectPaymentReceipt: (receiptId: string) => void;
  onApproveWithdrawal: (withdrawalId: string) => void;
  onRejectWithdrawal: (withdrawalId: string) => void;
  onCreateRoom: (payload: {
    title: string;
    category: string;
    themeId?: RoomThemeId;
    roomType: RoomType;
    entryPrice: number;
    maxParticipants: number;
    seatsLocked?: boolean;
  }) => void;
  onToggleRoomActive: (roomId: string) => void;
  onRenameRoom: (roomId: string, newTitle: string) => void;
  onDeleteRoom: (roomId: string) => void;
  onDeleteReportedPost: (reportId: string, postId: string) => void;
  onDismissReport: (reportId: string) => void;
  onMarkSupportMessageRead: (messageId: string) => void;
  onDeleteSupportMessage: (messageId: string) => void;
  onBonusUser: (userId: string, coins: number) => void;
  onToggleUserVip: (userId: string) => void;
  onToggleUserAdmin: (userId: string) => void;
  onAddYouTubeTask: (payload: {
    title: string;
    channelName: string;
    youtubeUrl: string;
    type: YouTubeTaskType;
    rewardCoins: number;
  }) => void;
  onDeleteYouTubeTask: (taskId: string) => void;
  onSaveAdSenseConfig: (config: AdSenseConfig) => void;
  onSaveApkConfig: (config: ApkConfig) => void;
  onAddAffiliateProduct: (payload: {
    title: string;
    price: string;
    imageUrl: string;
    affiliateUrl: string;
    platform: AffiliatePlatform;
  }) => void;
  onDeleteAffiliateProduct: (productId: string) => void;
  onSaveNativeSponsorConfig: (config: NativeSponsorConfig) => void;
  onSendAnnouncement: (payload: {
    title: string;
    body: string;
    targetTab: Exclude<AppTab, 'admin'>;
  }) => void;
  delegatedAdminEmails?: string[];
  onAddAdminByEmail: (email: string) => Promise<void> | void;
  onRemoveAdminByEmail?: (email: string) => Promise<void> | void;
  onRefreshUsers?: () => Promise<void> | void;
  onSaveOneSignalAppId: (appId: string) => void;
  onSaveZegoConfig: (config: ZegoCloudConfig) => void;
  onExitAdmin?: () => void;
}

const ADMIN_ROOM_CATEGORIES = ROOM_CREATE_CATEGORIES;

const ADMIN_SECTIONS = [
  { id: 'admin-revenue', label: '60% Qazanc' },
  { id: 'admin-payments', label: 'Ödəniş Təsdiqləri' },
  { id: 'admin-withdrawals', label: 'Çıxarışlar' },
  { id: 'admin-rooms', label: 'Otaqlar' },
  { id: 'admin-zegocloud', label: 'ZEGOCLOUD' },
  { id: 'admin-support', label: 'Dəstək' },
  { id: 'admin-reports', label: 'Şikayətlər' },
  { id: 'admin-tasks', label: 'Tapşırıqlar' },
  { id: 'admin-adsense', label: 'AdSense' },
  { id: 'admin-apk', label: 'APK' },
  { id: 'admin-affiliate', label: 'Affiliate' },
  { id: 'admin-native', label: 'Sponsor' },
  { id: 'admin-announce', label: 'Elan' },
  { id: 'admin-gifts', label: 'Hədiyyələr' },
  { id: 'admin-online', label: 'Canlı Onlayn' },
  { id: 'admin-users', label: 'İstifadəçilər' },
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  isAdmin,
  isOwner,
  platformCommissionCoins,
  commissionLogs,
  paymentSettings,
  paymentRequests,
  withdrawalRequests,
  giftLogs,
  postReports,
  users,
  youtubeTasks,
  rooms,
  adSenseConfig,
  apkConfig,
  affiliateProducts,
  nativeSponsorConfig,
  oneSignalAppId,
  zegoConfig,
  supportMessages,
  onSavePaymentSettings,
  onApprovePaymentReceipt,
  onRejectPaymentReceipt,
  onApproveWithdrawal,
  onRejectWithdrawal,
  onCreateRoom,
  onToggleRoomActive,
  onRenameRoom,
  onDeleteRoom,
  onDeleteReportedPost,
  onDismissReport,
  onMarkSupportMessageRead,
  onDeleteSupportMessage,
  onBonusUser,
  onToggleUserVip,
  onToggleUserAdmin,
  onAddYouTubeTask,
  onDeleteYouTubeTask,
  onSaveAdSenseConfig,
  onSaveApkConfig,
  onAddAffiliateProduct,
  onDeleteAffiliateProduct,
  onSaveNativeSponsorConfig,
  onSendAnnouncement,
  delegatedAdminEmails = [],
  onAddAdminByEmail,
  onRemoveAdminByEmail,
  onRefreshUsers,
  onSaveOneSignalAppId,
  onSaveZegoConfig,
  onExitAdmin,
}) => {
  const [userSearch, setUserSearch] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminEmailError, setNewAdminEmailError] = useState('');
  const [isAddingAdminByEmail, setIsAddingAdminByEmail] = useState(false);
  const [isRefreshingUsers, setIsRefreshingUsers] = useState(false);

  // Room management state
  const [roomTitle, setRoomTitle] = useState('');
  const [roomCategory, setRoomCategory] = useState<string>(ROOM_CREATE_CATEGORIES[1]);
  const [roomThemeId, setRoomThemeId] = useState<RoomThemeId>('royal_palace');
  const [roomType, setRoomType] = useState<RoomType>('voice');
  const [roomEntryMode, setRoomEntryMode] = useState<'free' | 'coins'>('free');
  const [roomEntryCoins, setRoomEntryCoins] = useState<number>(20);
  const [roomMaxParticipants, setRoomMaxParticipants] = useState<number>(80);
  const [roomSeatsLocked, setRoomSeatsLocked] = useState<boolean>(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editingRoomTitle, setEditingRoomTitle] = useState('');

  // New YouTube task state
  const [ytTitle, setYtTitle] = useState('');
  const [ytChannel, setYtChannel] = useState('Zenflux AI');
  const [ytUrl, setYtUrl] = useState('');
  const [ytType, setYtType] = useState<YouTubeTaskType>('watch');
  const [ytReward, setYtReward] = useState(10);

  // AdSense settings state
  const [pubId, setPubId] = useState(adSenseConfig.publisherId);
  const [feedSlot, setFeedSlot] = useState(adSenseConfig.feedSlotId);
  const [sidebarSlot, setSidebarSlot] = useState(adSenseConfig.sidebarSlotId);
  const [adEnabled, setAdEnabled] = useState(adSenseConfig.enabled);
  const officialDomain = isOfficialPultokDomain();

  // Android APK settings state
  const [apkUrl, setApkUrl] = useState(apkConfig.apkUrl);
  const [apkVersion, setApkVersion] = useState(apkConfig.version);
  const [apkSizeLabel, setApkSizeLabel] = useState(apkConfig.sizeLabel);

  // Affiliate product form state
  const [affTitle, setAffTitle] = useState('');
  const [affPlatform, setAffPlatform] = useState<AffiliatePlatform>('Temu');
  const [affImageUrl, setAffImageUrl] = useState('');
  const [affPrice, setAffPrice] = useState('');
  const [affLink, setAffLink] = useState('');

  // Native Ad & Direct Sponsor state
  const [nativeEnabled, setNativeEnabled] = useState(nativeSponsorConfig.nativeEnabled);
  const [nativeNetworkName, setNativeNetworkName] = useState(
    nativeSponsorConfig.nativeNetworkName
  );
  const [nativeAdCode, setNativeAdCode] = useState(nativeSponsorConfig.nativeAdCode);
  const [sponsorEnabled, setSponsorEnabled] = useState(nativeSponsorConfig.sponsorEnabled);
  const [sponsorTitle, setSponsorTitle] = useState(nativeSponsorConfig.sponsorTitle);
  const [sponsorSubtitle, setSponsorSubtitle] = useState(nativeSponsorConfig.sponsorSubtitle);
  const [sponsorImageUrl, setSponsorImageUrl] = useState(nativeSponsorConfig.sponsorImageUrl);
  const [sponsorLinkUrl, setSponsorLinkUrl] = useState(nativeSponsorConfig.sponsorLinkUrl);

  // Admin Announcements & OneSignal state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annTargetTab, setAnnTargetTab] = useState<Exclude<AppTab, 'admin'>>('discover');
  const [osAppId, setOsAppId] = useState(oneSignalAppId);

  // ZEGOCLOUD live server state
  const [zegoAppId, setZegoAppId] = useState(zegoConfig.appId);
  const [zegoServerSecret, setZegoServerSecret] = useState(zegoConfig.serverSecret);
  const [zegoEnabled, setZegoEnabled] = useState(zegoConfig.enabled);
  const [showZegoSecret, setShowZegoSecret] = useState(false);
  const [zegoError, setZegoError] = useState('');

  // Payment settings (Kartdan-Karta, M10 & Binance Pay ID / USDT wallet)
  const [m10NumberInput, setM10NumberInput] = useState(paymentSettings.m10Number);
  const [cardNumberInput, setCardNumberInput] = useState(
    paymentSettings.cardNumber || '4169 7388 0045 8912'
  );
  const [cardHolderInput, setCardHolderInput] = useState(
    paymentSettings.cardHolderName || 'PulTok Rəsmi Kart'
  );
  const [binancePayIdInput, setBinancePayIdInput] = useState(
    paymentSettings.binancePayId || '543306504'
  );
  const [binanceAddressInput, setBinanceAddressInput] = useState(paymentSettings.binanceAddress);
  const [binanceNetworkInput, setBinanceNetworkInput] = useState(paymentSettings.binanceNetwork);

  useEffect(() => {
    setM10NumberInput(paymentSettings.m10Number);
    setCardNumberInput(paymentSettings.cardNumber || '4169 7388 0045 8912');
    setCardHolderInput(paymentSettings.cardHolderName || 'PulTok Rəsmi Kart');
    setBinancePayIdInput(paymentSettings.binancePayId || '543306504');
    setBinanceAddressInput(paymentSettings.binanceAddress);
    setBinanceNetworkInput(paymentSettings.binanceNetwork);
  }, [paymentSettings]);

  useEffect(() => {
    setPubId(adSenseConfig.publisherId);
    setFeedSlot(adSenseConfig.feedSlotId);
    setSidebarSlot(adSenseConfig.sidebarSlotId);
    setAdEnabled(adSenseConfig.enabled);
  }, [adSenseConfig]);

  useEffect(() => {
    setApkUrl(apkConfig.apkUrl);
    setApkVersion(apkConfig.version);
    setApkSizeLabel(apkConfig.sizeLabel);
  }, [apkConfig]);

  useEffect(() => {
    setNativeEnabled(nativeSponsorConfig.nativeEnabled);
    setNativeNetworkName(nativeSponsorConfig.nativeNetworkName);
    setNativeAdCode(nativeSponsorConfig.nativeAdCode);
    setSponsorEnabled(nativeSponsorConfig.sponsorEnabled);
    setSponsorTitle(nativeSponsorConfig.sponsorTitle);
    setSponsorSubtitle(nativeSponsorConfig.sponsorSubtitle);
    setSponsorImageUrl(nativeSponsorConfig.sponsorImageUrl);
    setSponsorLinkUrl(nativeSponsorConfig.sponsorLinkUrl);
  }, [nativeSponsorConfig]);

  useEffect(() => {
    setOsAppId(oneSignalAppId);
  }, [oneSignalAppId]);

  useEffect(() => {
    setZegoAppId(zegoConfig.appId);
    setZegoServerSecret(zegoConfig.serverSecret);
    setZegoEnabled(zegoConfig.enabled);
  }, [zegoConfig]);

  if (!isAdmin) {
    return null;
  }

  const pendingReportsCount = postReports.filter((r) => r.status === 'Gözləmədə').length;
  const unreadSupportCount = supportMessages.filter((m) => m.status === 'Yeni').length;
  const pendingPayments = paymentRequests.filter((p) => p.status === 'Gözləmədə');
  const pendingPaymentsCount = pendingPayments.length;
  const pendingWithdrawalsCount = withdrawalRequests.filter(
    (w) => w.status === 'Gözləmədə'
  ).length;
  const nowMs = Date.now();
  const isLiveOnlineUser = (u: UserProfile): boolean => {
    if (u.isOnline) return true;
    if (!u.lastSeen) return false;
    const parsed = Date.parse(u.lastSeen);
    return Number.isFinite(parsed) && nowMs - parsed <= 120_000;
  };
  const formatOnlineFreshness = (u: UserProfile): string => {
    if (!u.lastSeen) return u.isOnline ? 'İndi onlayn' : 'Oflayn';
    const parsed = Date.parse(u.lastSeen);
    if (!Number.isFinite(parsed)) return u.isOnline ? 'İndi onlayn' : 'Oflayn';
    const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
    if (diffSec <= 45) return 'İndi onlayn';
    if (diffSec < 60) return `${diffSec} san əvvəl`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin <= 2) return `${diffMin} dəq əvvəl`;
    return u.isOnline ? 'İndi onlayn' : 'Oflayn';
  };
  const onlineUsers = users.filter((u) => u.id !== 'guest' && isLiveOnlineUser(u));
  const onlineUsersCount = onlineUsers.length;
  const commissionAzn = (platformCommissionCoins / COINS_PER_AZN).toFixed(2);

  const filteredUsers = users.filter((u) => {
    const q = sanitizeSearchQuery(userSearch).trim().toLowerCase().replace(/^@+/, '');
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  const activeRoomsCount = rooms.filter((r) => r.isActive !== false).length;

  const handleCreateRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomTitle.trim()) return;
    const entryPrice =
      roomEntryMode === 'coins' ? Math.max(1, Number(roomEntryCoins) || 20) : 0;
    const maxParticipants = Math.min(500, Math.max(2, Number(roomMaxParticipants) || 80));
    onCreateRoom({
      title: roomTitle.trim(),
      category: roomCategory,
      themeId: roomThemeId,
      roomType,
      entryPrice,
      maxParticipants,
      seatsLocked: roomSeatsLocked,
    });
    setRoomTitle('');
    setRoomCategory(ROOM_CREATE_CATEGORIES[1]);
    setRoomThemeId('royal_palace');
    setRoomType('voice');
    setRoomEntryMode('free');
    setRoomEntryCoins(20);
    setRoomMaxParticipants(80);
    setRoomSeatsLocked(false);
  };

  const handleSaveRoomRename = (roomId: string) => {
    const clean = editingRoomTitle.trim();
    if (!clean) return;
    onRenameRoom(roomId, clean);
    setEditingRoomId(null);
    setEditingRoomTitle('');
  };

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ytTitle.trim() || !ytUrl.trim()) return;
    onAddYouTubeTask({
      title: ytTitle.trim(),
      channelName: ytChannel.trim() || 'Zenflux AI',
      youtubeUrl: ytUrl.trim(),
      type: ytType,
      rewardCoins: Math.max(5, Number(ytReward) || 10),
    });
    setYtTitle('');
    setYtChannel('Zenflux AI');
    setYtUrl('');
    setYtReward(10);
  };

  const handleAdSenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAdSenseConfig({
      publisherId: pubId.trim() || 'ca-pub-7306555788309091',
      feedSlotId: feedSlot.trim(),
      sidebarSlotId: sidebarSlot.trim(),
      enabled: adEnabled,
    });
  };

  const handleApkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApkConfig({
      apkUrl: apkUrl.trim() || OFFICIAL_SIGNED_APK_URL,
      version: apkVersion.trim() || 'v2.0',
      sizeLabel: apkSizeLabel.trim() || '14.2 MB',
    });
  };

  const handleAddAffiliateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!affTitle.trim() || !affPrice.trim() || !affLink.trim()) return;
    onAddAffiliateProduct({
      title: affTitle.trim(),
      platform: affPlatform,
      imageUrl: affImageUrl.trim(),
      price: affPrice.trim(),
      affiliateUrl: affLink.trim(),
    });
    setAffTitle('');
    setAffImageUrl('');
    setAffPrice('');
    setAffLink('');
  };

  const handleNativeSponsorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveNativeSponsorConfig({
      nativeEnabled,
      nativeNetworkName: nativeNetworkName.trim() || 'MGID / Adskeeper',
      nativeAdCode: nativeAdCode.trim(),
      sponsorEnabled,
      sponsorTitle: sponsorTitle.trim() || 'Zenflux AI · Rəsmi Texnologiya Kanalı',
      sponsorSubtitle: sponsorSubtitle.trim(),
      sponsorImageUrl: sponsorImageUrl.trim(),
      sponsorLinkUrl: sponsorLinkUrl.trim() || 'https://www.youtube.com/@ZenfluxAI',
    });
  };

  const handleAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    onSendAnnouncement({
      title: annTitle.trim(),
      body: annBody.trim(),
      targetTab: annTargetTab,
    });
    setAnnTitle('');
    setAnnBody('');
  };

  const handleOneSignalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveOneSignalAppId(osAppId.trim());
  };

  const handleZegoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setZegoError('');
    const cleanAppId = zegoAppId.trim();
    const cleanSecret = zegoServerSecret.trim();

    if (zegoEnabled && (cleanAppId || cleanSecret)) {
      const numericId = Number(cleanAppId);
      if (!Number.isInteger(numericId) || numericId <= 0) {
        setZegoError('ZEGOCLOUD AppID düzgün rəqəmlərdən ibarət olmalıdır.');
        return;
      }
      if (cleanSecret.length !== 32) {
        setZegoError('ZEGOCLOUD ServerSecret 32 simvoldan ibarət olmalıdır.');
        return;
      }
    }

    onSaveZegoConfig({
      appId: cleanAppId,
      serverSecret: cleanSecret,
      enabled: zegoEnabled,
    });
  };

  const handlePaymentSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePaymentSettings({
      m10Number: m10NumberInput.trim() || '+994773771896',
      cardNumber: cardNumberInput.trim() || '4169 7388 0045 8912',
      cardHolderName: cardHolderInput.trim() || 'PulTok Rəsmi Kart',
      binancePayId: binancePayIdInput.trim() || '543306504',
      binanceAddress: binanceAddressInput.trim(),
      binanceNetwork: binanceNetworkInput.trim() || 'USDT (TRC20 / BEP20)',
    });
  };

  const jumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20 min-w-0">
      {/* Secret Admin Header */}
      <section className="rounded-2xl border border-sky-400/30 bg-[#131A2A] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-sky-400/15 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-sky-400 truncate">
                {isOwner ? 'Baş Admin (Owner)' : 'Admin'} · Məxfi İdarəetmə Paneli
              </p>
              <h1 className="font-display text-lg sm:text-2xl font-bold text-white truncate">
                PulTok Admin Paneli
              </h1>
            </div>
          </div>

          {onExitAdmin && (
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-white/10 bg-[#0B0F19] text-slate-200 hover:text-white hover:border-white/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Sayta Qayıt</span>
            </button>
          )}
        </div>

        {/* 5 Responsive KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
          <div className="rounded-xl border border-amber-400/35 bg-[#0B0F19] p-3">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">Sayt Komissiyası (60%)</p>
            <p className="font-mono-num text-sm sm:text-base font-bold text-amber-400 mt-0.5 truncate">
              {platformCommissionCoins} Sikkə ({commissionAzn} AZN)
            </p>
          </div>
          <div
            onClick={() => jumpToSection('admin-online')}
            className="rounded-xl border border-emerald-400/25 bg-[#0B0F19] p-3 cursor-pointer hover:border-emerald-400/50 transition-colors"
          >
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">İstifadəçi Statistikası</p>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            </div>
            <p className="font-mono-num text-sm sm:text-base font-bold text-white mt-0.5 truncate">
              {users.length} üzv · <span className="text-emerald-400">{onlineUsersCount} onlayn</span>
            </p>
          </div>
          <div
            onClick={() => jumpToSection('admin-payments')}
            className={`rounded-xl border p-3 cursor-pointer transition-colors ${
              pendingPaymentsCount > 0
                ? 'border-rose-500/60 bg-rose-950/35 hover:border-rose-400'
                : 'border-white/10 bg-[#0B0F19]'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">Gözləyən Ödənişlər</p>
              {pendingPaymentsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold animate-pulse">
                  YENİ
                </span>
              )}
            </div>
            <p
              className={`font-mono-num text-sm sm:text-base font-bold mt-0.5 ${
                pendingPaymentsCount > 0 ? 'text-rose-300' : 'text-emerald-400'
              }`}
            >
              {pendingPaymentsCount} qəbz
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">Çıxarış Sorğuları</p>
            <p className="font-mono-num text-sm sm:text-base font-bold text-sky-400 mt-0.5">
              {pendingWithdrawalsCount} sorğu
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3 col-span-2 sm:col-span-1">
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">Dəstək / Şikayət</p>
            <p className="font-mono-num text-sm sm:text-base font-bold text-rose-400 mt-0.5 truncate">
              {unreadSupportCount} mesaj · {pendingReportsCount} şikayət
            </p>
          </div>
        </div>

        {/* Mobile & Desktop Quick Section Jump Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {ADMIN_SECTIONS.map((sec) => {
            const isPaymentsTab = sec.id === 'admin-payments' && pendingPaymentsCount > 0;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => jumpToSection(sec.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isPaymentsTab
                    ? 'border-rose-500/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                    : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:text-white hover:border-sky-400/40'
                }`}
              >
                <span>{sec.label}</span>
                {isPaymentsTab && (
                  <span className="font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                    {pendingPaymentsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Red Alert Banner for Pending M10 / Binance Payment Receipts */}
      {pendingPaymentsCount > 0 && (
        <section
          aria-live="polite"
          className="rounded-2xl border-2 border-rose-500/65 bg-gradient-to-r from-rose-950/65 via-[#1a1020] to-rose-950/55 p-4 sm:p-5 shadow-[0_0_28px_rgba(225,29,72,0.22)] space-y-3 min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-rose-600/35">
                <BellRing className="w-5 h-5 animate-bounce" />
                <span className="font-mono-num absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-white text-rose-700 text-[10px] font-extrabold flex items-center justify-center shadow">
                  {pendingPaymentsCount}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                    {pendingPaymentsCount} Yeni Ödəniş Qəbzi Təsdiq Gözləyir!
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold uppercase tracking-wide">
                    Təcili Yoxlama
                  </span>
                </div>
                <p className="text-xs text-rose-200/85 mt-0.5">
                  M10 (+994773771896) və ya Binance USD ödənişini yoxlayıb 1 kliklə sikkələri yükləyin.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => jumpToSection('admin-payments')}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
            >
              Ödəniş Təsdiqlərinə Keç ({pendingPaymentsCount})
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {pendingPayments.slice(0, 3).map((req) => {
              const usdAmount =
                typeof req.amountUsd === 'number'
                  ? req.amountUsd
                  : Number((req.amountAzn * 0.6).toFixed(2));
              return (
                <div
                  key={`alert-${req.id}`}
                  className="rounded-xl border border-rose-400/35 bg-[#0B0F19]/90 p-3 flex flex-col justify-between gap-2.5 min-w-0"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white truncate">
                        {req.userName}{' '}
                        <span className="text-slate-400 font-normal">@{req.userUsername}</span>
                      </p>
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold shrink-0">
                        {req.method === 'm10' ? 'M10' : req.method === 'bank_card' ? 'Kart' : 'USD'}
                      </span>
                    </div>
                    <p className="font-mono-num text-xs font-extrabold text-amber-300">
                      +{req.packageCoins} Sikkə ·{' '}
                      {req.method === 'm10' || req.method === 'bank_card'
                        ? `${req.amountAzn} AZN`
                        : `$${usdAmount.toFixed(2)} USD`}
                    </p>
                    <p className="text-[11px] text-slate-300 truncate">
                      Kart / Kod: <code className="text-cyan-300 font-mono-num">{req.transactionId}</code>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApprovePaymentReceipt(req.id)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>1 Kliklə Təsdiqlə</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectPaymentReceipt(req.id)}
                      className="py-1.5 px-2 rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 text-[11px] font-semibold cursor-pointer"
                    >
                      Rədd et
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 60% Commission Earnings & M10/Binance Wallet Settings */}
      <section
        id="admin-revenue"
        className="scroll-mt-20 rounded-2xl border border-amber-400/30 bg-[#131A2A] p-4 sm:p-6 space-y-5 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <TrendingUp className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                60% Sayt Komissiya Balansı & Ödəniş Cüzdanları
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Hər hədiyyə və sikkəli görüntülü/səsli zəngdən avtomatik 60% sayta, 40% yaradıcıya
                köçürülür (100 sikkə = 1.00 AZN).
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-400/35 bg-[#0B0F19] px-3.5 py-2 shrink-0">
            <span className="text-[11px] text-slate-400 block">Ümumi Komissiya Qazancı</span>
            <span className="font-mono-num text-sm sm:text-base font-extrabold text-amber-400">
              {platformCommissionCoins} Sikkə · {commissionAzn} AZN
            </span>
          </div>
        </div>

        {/* M10 & Binance Wallet Config Form */}
        <form
          onSubmit={handlePaymentSettingsSubmit}
          className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 sm:p-4 space-y-3 min-w-0"
        >
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-sm font-bold text-white">
              M10 və Binance USD (USDT) Qəbul Ayarları (VÖEN-siz)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Admin 16-Rəqəmli Bank Kartı (Kartdan-Karta Köçürmə)
              </label>
              <input
                type="text"
                value={cardNumberInput}
                onChange={(e) => setCardNumberInput(e.target.value)}
                placeholder="4169 7388 0045 8912"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kart Sahibinin Adı / Bank Qeydi
              </label>
              <input
                type="text"
                value={cardHolderInput}
                onChange={(e) => setCardHolderInput(e.target.value)}
                placeholder="PulTok Rəsmi Kart"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                M10 Mobil Pul Kisəsi Nömrəsi (AZN)
              </label>
              <input
                type="text"
                value={m10NumberInput}
                onChange={(e) => setM10NumberInput(e.target.value)}
                placeholder="+994773771896"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Binance Pay ID (Komissiyasız USD)
              </label>
              <input
                type="text"
                value={binancePayIdInput}
                onChange={(e) => setBinancePayIdInput(e.target.value)}
                placeholder="543306504"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kripto USDT Cüzdan Ünvanı (TRC20 / BEP20)
              </label>
              <input
                type="text"
                value={binanceAddressInput}
                onChange={(e) => setBinanceAddressInput(e.target.value)}
                placeholder="TRC20 və ya BEP20 cüzdan ünvanı"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kripto Şəbəkəsi
              </label>
              <input
                type="text"
                value={binanceNetworkInput}
                onChange={(e) => setBinanceNetworkInput(e.target.value)}
                placeholder="USDT (TRC20 / BEP20)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-emerald-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Ödəniş Cüzdanlarını Yadda Saxla</span>
          </button>
        </form>

        {/* Recent Commission Split Logs (60/40 + 10% Game) */}
        <div className="space-y-2">
          <h3 className="text-xs sm:text-sm font-bold text-slate-200">
            Son Avtomatik Komissiya Əməliyyatları ({commissionLogs.length})
          </h3>
          {commissionLogs.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400 rounded-xl border border-dashed border-white/10">
              Hələ ki hədiyyə, sikkəli zəng və ya oyundan komissiya qeydə alınmayıb.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {commissionLogs.slice(0, 15).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">
                      {item.sourceLabel} · {item.senderName} → {item.recipientName}
                    </p>
                    <p className="text-[11px] text-slate-400">{item.createdAt}</p>
                  </div>
                  <div className="flex items-center gap-2 font-mono-num shrink-0">
                    <span className="px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 font-bold">
                      Sayt: +{item.siteShareCoins}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">
                      {item.sourceType === 'game_commission' ? 'Qalib' : 'Yaradıcı'}: +
                      {item.creatorShareCoins}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Payment Receipt Approvals (Ödəniş Təsdiqləri) */}
      <section
        id="admin-payments"
        className="scroll-mt-20 rounded-2xl border border-emerald-400/30 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <CreditCard className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                Ödəniş Təsdiqləri (M10 / Binance Qəbzləri)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                İstifadəçilərin göndərdiyi qəbz / Transaction ID sorğularını 1 kliklə təsdiqləyib
                sikkə yükləyin. Eyni qəbz kodunun təkrar istifadəsi avtomatik bloklanır.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {pendingPaymentsCount > 0 && (
              <span className="font-mono-num px-2.5 py-1 rounded-full bg-rose-600 text-white text-xs font-extrabold shadow-md shadow-rose-600/30">
                {pendingPaymentsCount} Gözləyən
              </span>
            )}
            <span className="font-mono-num text-xs font-semibold text-emerald-300">
              Cəmi: {paymentRequests.length}
            </span>
          </div>
        </div>

        {paymentRequests.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400 rounded-xl border border-dashed border-white/10">
            Hələ ki daxil olan M10 və ya Binance ödəniş qəbzi yoxdur.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {paymentRequests.map((req) => {
              const usdAmount =
                typeof req.amountUsd === 'number'
                  ? req.amountUsd
                  : Number((req.amountAzn * 0.6).toFixed(2));
              const methodLabel =
                req.method === 'm10'
                  ? 'm10 ilə Ödəniş (AZN)'
                  : req.method === 'bank_card' || req.paymentChannel === 'card_to_card'
                  ? 'Kartdan-Karta Köçürmə (AZN)'
                  : req.paymentChannel === 'usdt_crypto'
                  ? 'Kripto USDT (TRC20 / BEP20)'
                  : 'Binance Pay ID (543306504 · USD)';
              return (
              <div
                key={req.id}
                className="rounded-xl border border-white/10 bg-[#0B0F19] p-4 space-y-2.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {req.userName}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        (@{req.userUsername})
                      </span>
                    </p>
                    <p className="text-xs text-amber-300 font-mono-num font-bold mt-0.5">
                      +{req.packageCoins} Sikkə ·{' '}
                      {req.method === 'm10' || req.method === 'bank_card'
                        ? `${req.amountAzn}.00 AZN`
                        : `$${usdAmount.toFixed(2)} USD (${req.amountAzn} AZN)`}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                      req.status === 'Təsdiqləndi'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : req.status === 'Rədd edildi'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-amber-400/15 text-amber-300'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#131A2A] px-3 py-2 text-xs space-y-1">
                  <p className="text-slate-300">
                    Üsul: <strong className="text-white">{methodLabel}</strong>
                  </p>
                  <p className="text-slate-300 break-all">
                    Qəbz / TxID:{' '}
                    <code className="font-mono-num text-cyan-300 font-bold">
                      {req.transactionId}
                    </code>
                  </p>
                  {req.senderNote && (
                    <p className="text-[11px] text-slate-400">Qeyd: {req.senderNote}</p>
                  )}
                  <p className="text-[11px] text-slate-500">{req.createdAt}</p>
                </div>

                {req.status === 'Gözləmədə' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onApprovePaymentReceipt(req.id)}
                      className="flex-1 py-2 px-3 rounded-lg bg-emerald-400 text-slate-950 hover:bg-emerald-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Təsdiqlə və Sikkə Yüklə</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectPaymentReceipt(req.id)}
                      className="py-2 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold cursor-pointer"
                    >
                      Rədd et
                    </button>
                  </div>
                )}
              </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Creator Withdrawals (Pul Çıxarış Sorğuları) */}
      <section
        id="admin-withdrawals"
        className="scroll-mt-20 rounded-2xl border border-sky-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <ArrowDownToLine className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                Pul Çıxarış Sorğuları (Min 5 AZN = 500 Sikkə)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Yaradıcıların 40%-lik paydan qazandıqları sikkələr üzrə AZN / USDT çıxarış
                sorğuları.
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-semibold text-sky-300 shrink-0">
            Gözləyən: {pendingWithdrawalsCount} · Cəmi: {withdrawalRequests.length}
          </span>
        </div>

        {withdrawalRequests.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400 rounded-xl border border-dashed border-white/10">
            Hazırda gözləyən pul çıxarış sorğusu yoxdur.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {withdrawalRequests.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-white/10 bg-[#0B0F19] p-4 space-y-2.5 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {w.userName}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        (@{w.userUsername})
                      </span>
                    </p>
                    <p className="text-xs text-emerald-300 font-mono-num font-bold mt-0.5">
                      {w.amountCoins} Sikkə = {w.amountAzn.toFixed(2)} AZN
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                      w.status === 'Ödənildi'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : w.status === 'Rədd edildi'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-amber-400/15 text-amber-300'
                    }`}
                  >
                    {w.status}
                  </span>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#131A2A] px-3 py-2 text-xs space-y-1">
                  <p className="text-slate-300">
                    Üsul:{' '}
                    <strong className="text-white">
                      {w.method === 'm10' ? 'M10' : 'Binance USDT'}
                    </strong>
                  </p>
                  <p className="text-slate-300 break-all">
                    Hesab / Ünvan:{' '}
                    <code className="font-mono-num text-amber-300 font-bold">{w.destination}</code>
                  </p>
                  <p className="text-[11px] text-slate-500">{w.createdAt}</p>
                </div>

                {w.status === 'Gözləmədə' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onApproveWithdrawal(w.id)}
                      className="flex-1 py-2 px-3 rounded-lg bg-sky-400 text-slate-950 hover:bg-sky-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Ödənişi Təsdiqlə</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectWithdrawal(w.id)}
                      className="py-2 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold cursor-pointer"
                    >
                      Rədd et
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Room Management (Otaq İdarəetməsi) */}
      <section
        id="admin-rooms"
        className="scroll-mt-20 rounded-2xl border border-rose-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-5 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <Radio className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                Otaq İdarəetməsi
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Yeni Səsli və ya Görüntülü Canlı Otaqlar yaradın — dərhal &quot;Canlı Otaqlar&quot;
                səhifəsində yayımlanır.
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-semibold text-rose-300 shrink-0">
            Aktiv: {activeRoomsCount} · Cəmi: {rooms.length}
          </span>
        </div>

        {/* Create New Room Form */}
        <form
          onSubmit={handleCreateRoomSubmit}
          className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 sm:p-4 space-y-4 min-w-0"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm font-bold text-white">Yeni Otaq Yarat</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2 lg:col-span-1 min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Otağın Adı
              </label>
              <input
                type="text"
                required
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Məs: VIP Gecə Söhbəti"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Kateqoriya
              </label>
              <select
                value={roomCategory}
                onChange={(e) => setRoomCategory(e.target.value)}
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {ADMIN_ROOM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Maksimum İştirakçı Sayı
              </label>
              <input
                type="number"
                min={2}
                max={500}
                value={roomMaxParticipants}
                onChange={(e) => setRoomMaxParticipants(Number(e.target.value))}
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Room Type */}
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Otaq Növü
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRoomType('voice')}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    roomType === 'voice'
                      ? 'border-sky-400 bg-sky-400/15 text-sky-300'
                      : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Səsli Otaq</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoomType('video')}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    roomType === 'video'
                      ? 'border-rose-400 bg-rose-400/15 text-rose-300'
                      : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Video className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Görüntülü Canlı</span>
                </button>
              </div>
            </div>

            {/* Entry Price */}
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Giriş Qiyməti
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRoomEntryMode('free')}
                  className={`flex-1 min-w-[90px] px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    roomEntryMode === 'free'
                      ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300'
                      : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-white/25'
                  }`}
                >
                  Pulsuz
                </button>
                <button
                  type="button"
                  onClick={() => setRoomEntryMode('coins')}
                  className={`flex-1 min-w-[90px] px-3 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    roomEntryMode === 'coins'
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Coins className="w-3.5 h-3.5 shrink-0" />
                  <span>Sikkə ilə</span>
                </button>

                {roomEntryMode === 'coins' && (
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={roomEntryCoins}
                    onChange={(e) => setRoomEntryCoins(Number(e.target.value))}
                    aria-label="Giriş Sikkə Sayı"
                    placeholder="Sikkə"
                    className="w-24 rounded-xl border border-amber-400/40 bg-[#131A2A] px-3 py-2.5 text-xs sm:text-sm text-amber-300 font-mono-num focus:border-amber-400 focus:outline-none"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Luxury Room Theme Backdrop */}
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Lüks Otaq Fonu
              </label>
              <select
                value={roomThemeId}
                onChange={(e) => setRoomThemeId(e.target.value as RoomThemeId)}
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {ROOM_THEME_LIST.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.label} — {theme.subtitle}
                  </option>
                ))}
              </select>
            </div>

            {/* Seat Lock Mode */}
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Mikrofon Oturacaqları (8 Yer)
              </label>
              <button
                type="button"
                onClick={() => setRoomSeatsLocked((prev) => !prev)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  roomSeatsLocked
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                    : 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                }`}
              >
                {roomSeatsLocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Kilidli (Yalnız Dəvətlilər Üçün)</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 shrink-0" />
                    <span>Hamı Üçün Açıq Oturacaqlar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Radio className="w-4 h-4" />
            <span>Otağı Yarat və Yayımla</span>
          </button>
        </form>

        {/* Created Rooms List */}
        <div className="space-y-3 min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-slate-200">
            Mövcud Otaqlar ({rooms.length})
          </h3>

          {rooms.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 rounded-xl border border-dashed border-white/10">
              Hələ ki yaradılmış otaq yoxdur.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
              {rooms.map((room) => {
                const isRoomActive = room.isActive !== false;
                const isEditing = editingRoomId === room.id;
                const entryCoins = room.entryPrice || 0;

                return (
                  <div
                    key={room.id}
                    className={`rounded-xl border bg-[#0B0F19] p-3.5 sm:p-4 space-y-3 min-w-0 ${
                      isRoomActive ? 'border-white/10' : 'border-rose-500/30 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 min-w-0">
                            <input
                              type="text"
                              value={editingRoomTitle}
                              onChange={(e) => setEditingRoomTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveRoomRename(room.id);
                                } else if (e.key === 'Escape') {
                                  setEditingRoomId(null);
                                  setEditingRoomTitle('');
                                }
                              }}
                              autoFocus
                              className="w-full min-w-0 rounded-lg border border-amber-400/50 bg-[#131A2A] px-2.5 py-1.5 text-xs sm:text-sm text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveRoomRename(room.id)}
                              className="p-1.5 rounded-lg bg-emerald-400/20 text-emerald-300 hover:bg-emerald-400/30 cursor-pointer shrink-0"
                              title="Yadda Saxla"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRoomId(null);
                                setEditingRoomTitle('');
                              }}
                              className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:text-white cursor-pointer shrink-0"
                              title="Ləğv et"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <p className="text-sm font-bold text-white truncate">{room.title}</p>
                        )}
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          Sahibi: {room.ownerName} · {room.createdAt}
                        </p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${
                          isRoomActive
                            ? 'bg-emerald-500/15 border border-emerald-400/30 text-emerald-300'
                            : 'bg-rose-500/15 border border-rose-400/30 text-rose-300'
                        }`}
                      >
                        {isRoomActive ? 'Aktiv' : 'Bağlı'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-[#131A2A] border border-white/10 text-rose-300 font-medium">
                        {room.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#131A2A] border border-white/10 text-sky-300 font-medium inline-flex items-center gap-1">
                        {room.roomType === 'video' ? (
                          <>
                            <Video className="w-3 h-3" />
                            <span>Görüntülü</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-3 h-3" />
                            <span>Səsli</span>
                          </>
                        )}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#131A2A] border border-white/10 text-amber-300 font-mono-num font-semibold">
                        {entryCoins > 0 ? `${entryCoins} Sikkə` : 'Pulsuz'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#131A2A] border border-white/10 text-slate-300 font-mono-num">
                        {room.participantCount}
                        {room.maxParticipants ? `/${room.maxParticipants}` : ''} nəfər
                      </span>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoomId(room.id);
                          setEditingRoomTitle(room.title);
                        }}
                        className="flex-1 min-w-[95px] py-2 px-2.5 rounded-lg border border-white/10 bg-[#131A2A] text-slate-200 hover:text-amber-300 hover:border-amber-400/40 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                        <span>Adını Dəyiş</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleRoomActive(room.id)}
                        className={`flex-1 min-w-[95px] py-2 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                          isRoomActive
                            ? 'border-amber-400/30 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20'
                            : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5 shrink-0" />
                        <span>{isRoomActive ? 'Bağla' : 'Aktivləşdir'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteRoom(room.id)}
                        className="py-2 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ZEGOCLOUD Live Broadcast Server Configuration */}
      <section
        id="admin-zegocloud"
        className="scroll-mt-20 rounded-2xl border border-cyan-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <Video className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                ZEGOCLOUD Canlı Yayım Serveri
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                ZEGOCLOUD AppID və ServerSecret açarlarını daxil etdikdə canlı yayımlar avtomatik
                olaraq real çoxnəfərlik yayıma çevrilir və bütün istifadəçilər izləyə bilir.
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 self-start sm:self-center ${
              isZegoCloudConfigured({
                appId: zegoAppId,
                serverSecret: zegoServerSecret,
                enabled: zegoEnabled,
              })
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            {isZegoCloudConfigured({
              appId: zegoAppId,
              serverSecret: zegoServerSecret,
              enabled: zegoEnabled,
            })
              ? 'Real Yayım Aktivdir'
              : 'Yerli Kamera Modu'}
          </span>
        </div>

        <form
          onSubmit={handleZegoSubmit}
          className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 sm:p-4 space-y-4 min-w-0"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                ZEGOCLOUD AppID
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={zegoAppId}
                onChange={(e) => {
                  setZegoAppId(e.target.value);
                  setZegoError('');
                }}
                placeholder="Məs: 1609394970"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                ZEGOCLOUD ServerSecret (32 simvol)
              </label>
              <div className="relative">
                <input
                  type={showZegoSecret ? 'text' : 'password'}
                  value={zegoServerSecret}
                  onChange={(e) => {
                    setZegoServerSecret(e.target.value);
                    setZegoError('');
                  }}
                  placeholder="32 simvolluq ServerSecret açarını daxil edin"
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] pl-3.5 pr-10 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowZegoSecret((v) => !v)}
                  aria-label={showZegoSecret ? 'Açarı gizlət' : 'Açarı göstər'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showZegoSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={zegoEnabled}
                onChange={(e) => setZegoEnabled(e.target.checked)}
                className="accent-cyan-400 w-4 h-4"
              />
              <span>Çoxnəfərlik ZEGOCLOUD Real Yayımı Aktiv Et</span>
            </label>

            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-cyan-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              <span>ZEGOCLOUD Açarlarını Yadda Saxla</span>
            </button>
          </div>

          {zegoError && (
            <p className="text-xs font-medium text-rose-400 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2">
              {zegoError}
            </p>
          )}
        </form>
      </section>

      {/* Support Messages Inbox */}
      <section
        id="admin-support"
        className="scroll-mt-20 rounded-2xl border border-emerald-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5">
            <Inbox className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                Dəstək Mesajları
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Saytdakı &quot;Bizimlə Əlaqə / Dəstək Formu&quot;ndan gələn müraciətlər yalnız
                burada görünür.
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-semibold text-emerald-300 shrink-0">
            Yeni: {unreadSupportCount} · Cəmi: {supportMessages.length}
          </span>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {supportMessages.map((msg) => (
            <div
              key={msg.id}
              className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{msg.senderName}</p>
                  <p className="text-xs text-slate-400 truncate">@{msg.senderUsername}</p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{msg.createdAt}</span>
              </div>

              <div>
                <p className="text-xs font-semibold text-amber-300">{msg.subject}</p>
                <p className="text-xs text-slate-300 mt-1 whitespace-pre-line break-words leading-relaxed">
                  {msg.message}
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                {msg.status === 'Yeni' ? (
                  <button
                    type="button"
                    onClick={() => onMarkSupportMessageRead(msg.id)}
                    className="flex-1 py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Oxundu Et</span>
                  </button>
                ) : (
                  <span className="text-xs text-slate-400 font-medium">Oxundu</span>
                )}
                <button
                  type="button"
                  onClick={() => onDeleteSupportMessage(msg.id)}
                  className="py-2 px-3 rounded-lg border border-white/10 text-slate-300 hover:text-rose-400 hover:border-rose-400/40 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Sil</span>
                </button>
              </div>
            </div>
          ))}
          {supportMessages.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">
              Hələ ki dəstək formundan mesaj daxil olmayıb.
            </p>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-3 font-medium">Göndərən</th>
                <th className="pb-3 font-medium">Mövzu / Mesaj</th>
                <th className="pb-3 font-medium text-right">Tarix</th>
                <th className="pb-3 font-medium text-right">Status / Əməliyyat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {supportMessages.map((msg) => (
                <tr key={msg.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-3 align-top whitespace-nowrap">
                    <p className="font-semibold text-white">{msg.senderName}</p>
                    <p className="text-xs text-slate-400">@{msg.senderUsername}</p>
                  </td>
                  <td className="py-3.5 pr-3 align-top max-w-md">
                    <p className="font-semibold text-amber-300">{msg.subject}</p>
                    <p className="text-xs text-slate-300 mt-0.5 whitespace-pre-line">
                      {msg.message}
                    </p>
                  </td>
                  <td className="py-3.5 text-right text-xs text-slate-400 whitespace-nowrap align-top">
                    {msg.createdAt}
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap align-top">
                    <div className="inline-flex items-center gap-1.5">
                      {msg.status === 'Yeni' ? (
                        <button
                          type="button"
                          onClick={() => onMarkSupportMessageRead(msg.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Oxundu</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 mr-1">Oxundu</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSupportMessage(msg.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 cursor-pointer"
                        title="Mesajı sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {supportMessages.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    Hələ ki dəstək formundan mesaj daxil olmayıb.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reported Posts Moderation */}
      <section
        id="admin-reports"
        className="scroll-mt-20 rounded-2xl border border-rose-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start sm:items-center gap-2.5">
            <Flag className="w-5 h-5 text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                Şikayət Edilən Paylaşımlar (Moderasiya)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Qaydaları pozan və ya müəllif hüququ şikayəti alan paylaşımları 1 kliklə silin.
              </p>
            </div>
          </div>
          <span className="font-mono-num text-xs font-semibold text-rose-300 shrink-0">
            Gözləyən şikayət: {pendingReportsCount}
          </span>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {postReports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white break-words">{rep.postTitle}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {rep.postAuthorName} (@{rep.postAuthorUsername})
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{rep.createdAt}</span>
              </div>

              <div className="rounded-lg border border-rose-400/20 bg-rose-500/5 px-3 py-2 text-xs">
                <p className="font-medium text-rose-300">{rep.reason}</p>
                <p className="text-slate-400 mt-0.5">Şikayətçi: {rep.reporterName}</p>
              </div>

              <div className="pt-1 flex items-center gap-2">
                {rep.status === 'Gözləmədə' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onDeleteReportedPost(rep.id, rep.postId)}
                      className="flex-1 py-2 px-3 rounded-lg bg-rose-500/20 border border-rose-400/45 text-rose-300 hover:bg-rose-500/30 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Postu Sil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissReport(rep.id)}
                      className="py-2 px-3 rounded-lg border border-white/10 bg-[#131A2A] text-slate-300 hover:text-white text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Bağla</span>
                    </button>
                  </>
                ) : (
                  <span
                    className={`text-xs font-semibold ${
                      rep.status === 'Silindi' ? 'text-rose-400' : 'text-slate-400'
                    }`}
                  >
                    Status: {rep.status}
                  </span>
                )}
              </div>
            </div>
          ))}
          {postReports.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">
              Hazırda şikayət edilən paylaşım yoxdur.
            </p>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-3 font-medium">Paylaşım</th>
                <th className="pb-3 font-medium">Şikayətçi / Səbəb</th>
                <th className="pb-3 font-medium text-right">Tarix</th>
                <th className="pb-3 font-medium text-right">Status / Əməliyyat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {postReports.map((rep) => (
                <tr key={rep.id} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 pr-3">
                    <p className="font-semibold text-white">{rep.postTitle}</p>
                    <p className="text-xs text-slate-400">
                      {rep.postAuthorName} (@{rep.postAuthorUsername})
                    </p>
                  </td>
                  <td className="py-3.5 pr-3">
                    <p className="font-medium text-rose-300">{rep.reason}</p>
                    <p className="text-xs text-slate-400">Şikayətçi: {rep.reporterName}</p>
                  </td>
                  <td className="py-3.5 text-right text-xs text-slate-400 whitespace-nowrap">
                    {rep.createdAt}
                  </td>
                  <td className="py-3.5 text-right">
                    {rep.status === 'Gözləmədə' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onDeleteReportedPost(rep.id, rep.postId)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/45 text-rose-300 hover:bg-rose-500/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Postu Sil</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDismissReport(rep.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#0B0F19] text-slate-300 hover:text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Bağla</span>
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          rep.status === 'Silindi' ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {rep.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {postReports.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    Hazırda şikayət edilən paylaşım yoxdur.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* YouTube Tasks Manager + AdSense & Android APK Manager */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* YouTube Tasks Admin */}
        <section
          id="admin-tasks"
          className="scroll-mt-20 lg:col-span-7 rounded-2xl border border-white/10 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
        >
          <div className="flex items-center gap-2.5">
            <Youtube className="w-5 h-5 text-red-400 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Zenflux AI və YouTube Tapşırıqları
            </h2>
          </div>

          <form onSubmit={handleAddTaskSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={ytTitle}
                onChange={(e) => setYtTitle(e.target.value)}
                required
                placeholder="Tapşırıq başlığı (məs: Zenflux AI Yeni Video)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={ytChannel}
                onChange={(e) => setYtChannel(e.target.value)}
                placeholder="Kanal adı (məs: Zenflux AI)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="url"
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                required
                placeholder="YouTube Video və ya Kanal Linki (https://youtube.com/...)"
                className="w-full min-w-0 sm:col-span-6 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              <select
                value={ytType}
                onChange={(e) => setYtType(e.target.value as YouTubeTaskType)}
                className="w-full min-w-0 sm:col-span-3 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="watch">Video İzlə (30s)</option>
                <option value="subscribe">Kanal Abunəliyi</option>
              </select>
              <input
                type="number"
                min={5}
                max={100}
                value={ytReward}
                onChange={(e) => setYtReward(Number(e.target.value))}
                className="w-full min-w-0 sm:col-span-3 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
                title="Reytinq Xalı (Sikkə)"
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>YouTube Tapşırığı Əlavə Et</span>
            </button>
          </form>

          <div className="pt-2 border-t border-white/10 space-y-2 max-h-60 overflow-y-auto">
            {youtubeTasks.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-white/5 bg-[#0B0F19] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{t.title}</p>
                  <p className="text-slate-400 truncate">
                    {t.type === 'watch' ? '30 san izlə' : 'Abunəlik'} · +{t.rewardCoins} PulTok
                    Sikkəsi · {t.youtubeUrl}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteYouTubeTask(t.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 shrink-0 cursor-pointer"
                  title="Tapşırığı sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Right 5 Cols: Google AdSense + Android APK Config */}
        <div className="lg:col-span-5 space-y-5 min-w-0">
          <section
            id="admin-adsense"
            className="scroll-mt-20 rounded-2xl border border-white/10 bg-[#131A2A] p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Megaphone className="w-5 h-5 text-amber-400 shrink-0" />
                <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
                  Google AdSense
                </h2>
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={adEnabled}
                  onChange={(e) => setAdEnabled(e.target.checked)}
                  className="accent-amber-400 w-4 h-4"
                />
                <span>{adEnabled ? 'Aktivdir' : 'Deaktiv'}</span>
              </label>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Publisher ID (<strong className="text-slate-200">ca-pub-7306555788309091</strong>) və
              Slot ID kodları <strong className="text-slate-200">pultok.com</strong> domenində
              avtomatik aktivləşir. Önizləmədə Zenflux AI YouTube tanıtım kartı göstərilir.
            </p>
            <p
              className={`text-xs font-medium ${
                officialDomain ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {officialDomain
                ? 'Cari domen: pultok.com (Real AdSense aktivdir)'
                : 'Cari mühit: Önizləmə (Zenflux AI kartı göstərilir)'}
            </p>

            <form onSubmit={handleAdSenseSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  AdSense Publisher ID
                </label>
                <input
                  type="text"
                  value={pubId}
                  onChange={(e) => setPubId(e.target.value)}
                  placeholder="ca-pub-7306555788309091"
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Slot ID (Ana Lent)
                  </label>
                  <input
                    type="text"
                    value={feedSlot}
                    onChange={(e) => setFeedSlot(e.target.value)}
                    placeholder="Real Slot ID"
                    className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-xs text-white font-mono-num focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Slot ID (Yan Panel)
                  </label>
                  <input
                    type="text"
                    value={sidebarSlot}
                    onChange={(e) => setSidebarSlot(e.target.value)}
                    placeholder="Real Slot ID"
                    className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-xs text-white font-mono-num focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-sky-400/15 border border-sky-400/35 text-sky-300 text-xs font-semibold hover:bg-sky-400/25 transition-colors cursor-pointer"
              >
                AdSense Ayarlarını Yadda Saxla
              </button>
            </form>
          </section>

          {/* Android APK Download Link Config */}
          <section
            id="admin-apk"
            className="scroll-mt-20 rounded-2xl border border-emerald-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-3.5"
          >
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Android .APK Ayarları
              </h2>
            </div>

            <form onSubmit={handleApkSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  .APK Yükləmə Linki
                </label>
                <input
                  type="url"
                  value={apkUrl}
                  onChange={(e) => setApkUrl(e.target.value)}
                  placeholder={OFFICIAL_SIGNED_APK_URL}
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-xs text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Quraşdırılmış Android/iOS PWA tətbiqi birbaşa https://pultok.com və Supabase ilə
                  avtomatik sinxron yenilənir.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Versiya</label>
                  <input
                    type="text"
                    value={apkVersion}
                    onChange={(e) => setApkVersion(e.target.value)}
                    placeholder="v2.0"
                    className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-xs text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Ölçü</label>
                  <input
                    type="text"
                    value={apkSizeLabel}
                    onChange={(e) => setApkSizeLabel(e.target.value)}
                    placeholder="14.2 MB"
                    className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-xs text-white font-mono-num focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-400/15 border border-emerald-400/35 text-emerald-300 text-xs font-semibold hover:bg-emerald-400/25 transition-colors cursor-pointer"
              >
                .APK Ayarlarını Yadda Saxla
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Affiliate Products + Native Ad (MGID / Adskeeper) & Direct Sponsor Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Affiliate Products Manager */}
        <section
          id="admin-affiliate"
          className="scroll-mt-20 lg:col-span-6 rounded-2xl border border-amber-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  + Yeni Affiliate Məhsul Əlavə Et
                </h2>
                <p className="text-xs text-slate-400">
                  &quot;Tövsiyələr&quot; bölməsi üçün Temu, AliExpress və texnologiya məhsulları.
                </p>
              </div>
            </div>
            <span className="font-mono-num text-xs text-amber-400 font-semibold shrink-0">
              {affiliateProducts.length} məhsul
            </span>
          </div>

          <form onSubmit={handleAddAffiliateSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={affTitle}
                onChange={(e) => setAffTitle(e.target.value)}
                required
                placeholder="Məhsul adı"
                className="w-full min-w-0 sm:col-span-2 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              <select
                value={affPlatform}
                onChange={(e) => setAffPlatform(e.target.value as AffiliatePlatform)}
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="Temu">Temu</option>
                <option value="AliExpress">AliExpress</option>
                <option value="Texnologiya">Texnologiya</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="url"
                value={affImageUrl}
                onChange={(e) => setAffImageUrl(e.target.value)}
                placeholder="Şəkil linki (https://...)"
                className="w-full min-w-0 sm:col-span-2 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              <input
                type="text"
                value={affPrice}
                onChange={(e) => setAffPrice(e.target.value)}
                required
                placeholder="Qiymət (məs: $19.90)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-amber-400 focus:outline-none"
              />
            </div>

            <input
              type="url"
              value={affLink}
              onChange={(e) => setAffLink(e.target.value)}
              required
              placeholder="Affiliate link (https://...)"
              className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
            />

            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Affiliate Məhsul Əlavə Et</span>
            </button>
          </form>

          <div className="pt-2 border-t border-white/10 space-y-2 max-h-60 overflow-y-auto">
            {affiliateProducts.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/5 bg-[#0B0F19] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{item.title}</p>
                  <p className="text-slate-400 truncate">
                    {item.platform} ·{' '}
                    <span className="font-mono-num text-amber-400">{item.price}</span> ·{' '}
                    {item.affiliateUrl}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAffiliateProduct(item.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/5 shrink-0 cursor-pointer"
                  title="Məhsulu sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {affiliateProducts.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">
                Hələ affiliate məhsul əlavə edilməyib.
              </p>
            )}
          </div>
        </section>

        {/* Native Ad (MGID / Adskeeper) & Direct Sponsor Banner Manager */}
        <section
          id="admin-native"
          className="scroll-mt-20 lg:col-span-6 rounded-2xl border border-sky-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Native Reklam və Sponsor Banneri
              </h2>
              <p className="text-xs text-slate-400">
                Ana səhifənin aşağısındakı MGID/Adskeeper kodu və birbaşa sponsor banneri.
              </p>
            </div>
          </div>

          <form onSubmit={handleNativeSponsorSubmit} className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Native Reklam (&quot;Sizin üçün maraqlı ola bilər&quot;)
                </span>
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={nativeEnabled}
                    onChange={(e) => setNativeEnabled(e.target.checked)}
                    className="accent-sky-400 w-4 h-4"
                  />
                  <span>{nativeEnabled ? 'Aktivdir' : 'Deaktiv'}</span>
                </label>
              </div>

              <input
                type="text"
                value={nativeNetworkName}
                onChange={(e) => setNativeNetworkName(e.target.value)}
                placeholder="Şəbəkə adı (məs: MGID / Adskeeper)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
              />

              <textarea
                rows={3}
                value={nativeAdCode}
                onChange={(e) => setNativeAdCode(e.target.value)}
                placeholder="MGID / Adskeeper HTML widget kodu və ya https://... script linkini daxil edin..."
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-2 text-xs text-white font-mono-num focus:border-sky-400 focus:outline-none resize-none"
              />
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">Birbaşa Sponsor Banneri</span>
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={sponsorEnabled}
                    onChange={(e) => setSponsorEnabled(e.target.checked)}
                    className="accent-amber-400 w-4 h-4"
                  />
                  <span>{sponsorEnabled ? 'Aktivdir' : 'Deaktiv'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={sponsorTitle}
                  onChange={(e) => setSponsorTitle(e.target.value)}
                  placeholder="Sponsor başlığı"
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={sponsorSubtitle}
                  onChange={(e) => setSponsorSubtitle(e.target.value)}
                  placeholder="Qısa təsvir (istəyə bağlı)"
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <input
                type="url"
                value={sponsorImageUrl}
                onChange={(e) => setSponsorImageUrl(e.target.value)}
                placeholder="Sponsor banner şəkil linki (https://...)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />

              <input
                type="url"
                value={sponsorLinkUrl}
                onChange={(e) => setSponsorLinkUrl(e.target.value)}
                placeholder="Sponsor keçid linki (https://...)"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#131A2A] px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-sky-400/15 border border-sky-400/35 text-sky-300 text-xs font-semibold hover:bg-sky-400/25 transition-colors cursor-pointer"
            >
              Native və Sponsor Ayarlarını Yadda Saxla
            </button>
          </form>
        </section>
      </div>

      {/* Admin Announcements Broadcast + OneSignal Push Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section
          id="admin-announce"
          className="scroll-mt-20 lg:col-span-7 rounded-2xl border border-amber-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <BellRing className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Ümumi Elan və Bildiriş Göndər (Bütün İstifadəçilərə)
              </h2>
              <p className="text-xs text-slate-400">
                Göndərdiyiniz elan həm saytdaxili zəng ikonunda, həm də telefon/brauzer push
                bildirişində görünəcək.
              </p>
            </div>
          </div>

          <form onSubmit={handleAnnouncementSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                required
                placeholder="Elan başlığı (məs: Yeni Yarış Başladı!)"
                className="w-full min-w-0 sm:col-span-2 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
              <select
                value={annTargetTab}
                onChange={(e) => setAnnTargetTab(e.target.value as Exclude<AppTab, 'admin'>)}
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="discover">Yönləndir: Kəşf et</option>
                <option value="rooms">Yönləndir: Canlı Otaqlar</option>
                <option value="profile">Yönləndir: Profilim</option>
                <option value="tasks">Yönləndir: Tapşırıqlar</option>
                <option value="games">Yönləndir: Oyun Zalı</option>
                <option value="leaderboard">Yönləndir: Liderlər</option>
                <option value="recommendations">Yönləndir: Tövsiyələr</option>
              </select>
            </div>

            <textarea
              rows={2}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              required
              placeholder="Bütün istifadəçilərə göndəriləcək elan mətni..."
              className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none resize-none"
            />

            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Bütün İstifadəçilərə Bildiriş Göndər</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#131A2A] p-4 sm:p-6 space-y-4 min-w-0">
          <div className="flex items-start sm:items-center gap-2.5">
            <BellRing className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                OneSignal Push İnteqrasiyası
              </h2>
              <p className="text-xs text-slate-400">
                Notification API avtomatik işləyir; pultok.com üçün OneSignal App ID əlavə edə
                bilərsiniz.
              </p>
            </div>
          </div>

          <form onSubmit={handleOneSignalSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                OneSignal App ID (İstəyə bağlı)
              </label>
              <input
                type="text"
                value={osAppId}
                onChange={(e) => setOsAppId(e.target.value)}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2.5 text-xs sm:text-sm text-white font-mono-num focus:border-sky-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-sky-400/15 border border-sky-400/35 text-sky-300 text-xs font-semibold hover:bg-sky-400/25 transition-colors cursor-pointer"
            >
              OneSignal Ayarını Yadda Saxla
            </button>
          </form>
        </section>
      </div>

      {/* Virtual Gifts Activity Log */}
      <section
        id="admin-gifts"
        className="scroll-mt-20 rounded-2xl border border-amber-400/25 bg-[#131A2A] p-4 sm:p-6 space-y-4"
      >
        <div className="flex items-start sm:items-center gap-2.5">
          <Gift className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <h2 className="font-display text-base sm:text-xl font-bold text-white">
              Virtual Hədiyyə Aktivliyi
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              İstifadəçilərin bir-birinə göndərdiyi 45 növ virtual hədiyyə (Gündəlik, Lüks,
              Əfsanəvi) reytinq balansına köçürülür.
            </p>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-2.5">
          {giftLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-white truncate">
                  {log.senderName} → <span className="text-slate-300">{log.creatorName}</span>
                </p>
                <span className="font-mono-num text-xs font-bold text-amber-400 shrink-0">
                  {log.coins} Sikkə
                </span>
              </div>
              <p className="text-xs font-semibold text-amber-300">{log.giftName}</p>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="truncate">{log.postTitle}</span>
                <span className="shrink-0">{log.createdAt}</span>
              </div>
            </div>
          ))}
          {giftLogs.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">
              Hələ ki virtual hədiyyə əməliyyatı qeydə alınmayıb.
            </p>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-3 font-medium">Göndərən</th>
                <th className="pb-3 font-medium">Yaradıcı / Paylaşım</th>
                <th className="pb-3 font-medium">Hədiyyə</th>
                <th className="pb-3 font-medium text-right">PulTok Sikkəsi</th>
                <th className="pb-3 font-medium text-right">Tarix</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {giftLogs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3 font-semibold text-white whitespace-nowrap">
                    {log.senderName}
                  </td>
                  <td className="py-3 pr-3 min-w-0">
                    <p className="font-medium text-slate-200 truncate">{log.creatorName}</p>
                    <p className="text-xs text-slate-400 truncate max-w-xs">{log.postTitle}</p>
                  </td>
                  <td className="py-3 pr-3 font-semibold text-amber-300 whitespace-nowrap">
                    {log.giftName}
                  </td>
                  <td className="py-3 text-right font-mono-num font-bold text-amber-400 whitespace-nowrap">
                    {log.coins} Sikkə
                  </td>
                  <td className="py-3 text-right text-xs text-slate-400 whitespace-nowrap">
                    {log.createdAt}
                  </td>
                </tr>
              ))}
              {giftLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Hələ ki virtual hədiyyə əməliyyatı qeydə alınmayıb.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* User Management & Role Delegation */}
      {/* Live Online Users Tracking (Supabase Presence + last_seen <= 2 min) */}
      <section
        id="admin-online"
        className="scroll-mt-20 rounded-2xl border border-emerald-400/30 bg-[#131A2A] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                Canlı Onlayn İstifadəçilər ({onlineUsersCount})
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Son 2 dəqiqə ərzində aktiv olan və ya canlı Presence bağlantısındakı istifadəçilər
            </p>
          </div>

          {onRefreshUsers && (
            <button
              type="button"
              disabled={isRefreshingUsers}
              onClick={async () => {
                setIsRefreshingUsers(true);
                try {
                  await onRefreshUsers();
                } finally {
                  setIsRefreshingUsers(false);
                }
              }}
              className="px-3 py-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingUsers ? 'animate-spin' : ''}`} />
              <span>{isRefreshingUsers ? 'Yenilənir...' : 'Canlı Yenilə'}</span>
            </button>
          )}
        </div>

        {onlineUsers.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-5 text-center text-xs text-slate-400">
            Hazırda aktiv onlayn istifadəçi tapılmadı.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {onlineUsers.map((u) => {
              const rowIsOwner = isOwnerUser(u.email, u.username) || u.role === 'owner';
              return (
                <div
                  key={`online-${u.id}`}
                  className="rounded-xl border border-emerald-400/25 bg-[#0B0F19] p-3 flex items-center gap-3 min-w-0"
                >
                  <div className="relative shrink-0">
                    <img
                      src={u.avatarUrl}
                      alt={u.fullName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-emerald-400/50"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#0B0F19]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">
                        {u.fullName}
                      </p>
                      {u.isVip && (
                        <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      @{u.username} · {rowIsOwner ? 'Baş Admin' : u.city}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-300 shrink-0">
                    {formatOnlineFreshness(u)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section
        id="admin-users"
        className="scroll-mt-20 rounded-2xl border border-white/10 bg-[#131A2A] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-sky-400 shrink-0" />
              <h2 className="font-display text-base sm:text-xl font-bold text-white">
                İstifadəçilər və Rol İdarəetməsi ({filteredUsers.length})
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Supabase (public.profiles) qeydiyyatlı istifadəçilər siyahısı. E-poçt və ya
              @username ilə axtarış edin, istənilən istifadəçiyə Admin səlahiyyəti verin.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            {onRefreshUsers && (
              <button
                type="button"
                disabled={isRefreshingUsers}
                onClick={async () => {
                  setIsRefreshingUsers(true);
                  try {
                    await onRefreshUsers();
                  } finally {
                    setIsRefreshingUsers(false);
                  }
                }}
                className="px-3 py-2 rounded-xl border border-white/10 bg-[#0B0F19] text-xs font-semibold text-slate-200 hover:border-sky-400/40 hover:text-sky-300 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingUsers ? 'animate-spin' : ''}`} />
                <span>{isRefreshingUsers ? 'Yenilənir...' : 'Bazadan Yenilə'}</span>
              </button>
            )}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Ad, @username və ya e-poçt axtar..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] pl-9 pr-3.5 py-2 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Add New Admin by Email (Chief Admin only) */}
        {isOwner && (
          <div className="rounded-xl border border-sky-400/25 bg-[#0B0F19] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-sky-400 shrink-0" />
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  Yeni Admin Əlavə Et
                </h3>
                <p className="text-[11px] text-slate-400">
                  E-poçt ünvanını yazın — həmin istifadəçi sayta daxil olan kimi avtomatik Admin
                  Panelini aça biləcək.
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const clean = newAdminEmail.trim().toLowerCase();
                if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
                  setNewAdminEmailError('Zəhmət olmasa düzgün e-poçt ünvanı daxil edin.');
                  return;
                }
                if (isOwnerUser(clean)) {
                  setNewAdminEmailError('Baş Admin artıq toxunulmaz admin statusundadır.');
                  return;
                }
                setNewAdminEmailError('');
                setIsAddingAdminByEmail(true);
                try {
                  await onAddAdminByEmail(clean);
                  setNewAdminEmail('');
                } finally {
                  setIsAddingAdminByEmail(false);
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => {
                  setNewAdminEmail(e.target.value);
                  if (newAdminEmailError) setNewAdminEmailError('');
                }}
                placeholder="yeni.admin@gmail.com"
                className="flex-1 rounded-xl border border-white/10 bg-[#131A2A] px-3.5 py-2.5 text-xs sm:text-sm text-white focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAddingAdminByEmail}
                className="px-4 py-2.5 rounded-xl bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm hover:bg-sky-300 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isAddingAdminByEmail ? 'Əlavə edilir...' : 'Admin Et'}</span>
              </button>
            </form>

            {newAdminEmailError && (
              <p className="text-xs text-rose-400 font-medium">{newAdminEmailError}</p>
            )}

            {delegatedAdminEmails.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-400">
                  Admin Səlahiyyəti Verilən E-poçtlar ({delegatedAdminEmails.length}):
                </p>
                <div className="flex flex-wrap gap-2">
                  {delegatedAdminEmails.map((adminEmail) => (
                    <div
                      key={adminEmail}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-xs text-sky-200"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>{adminEmail}</span>
                      {onRemoveAdminByEmail && !isOwnerUser(adminEmail) && (
                        <button
                          type="button"
                          onClick={() => onRemoveAdminByEmail(adminEmail)}
                          className="ml-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                          title="Adminlikdən Al"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {filteredUsers.map((u) => {
            const rowIsOwner = isOwnerUser(u.email, u.username) || u.role === 'owner';
            const rowIsAdmin = !rowIsOwner && u.role === 'admin';

            return (
              <div
                key={u.id}
                className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-white truncate">{u.fullName}</p>
                      {u.isVip && (
                        <span className="text-[11px] font-semibold text-amber-400">· VIP</span>
                      )}
                      {rowIsOwner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                          <Lock className="w-3 h-3" />
                          <span>Baş Admin · Toxunulmaz</span>
                        </span>
                      )}
                      {rowIsAdmin && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Admin</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      @{u.username} · {rowIsOwner ? 'Məxfi Hesab' : u.email}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${
                      isLiveOnlineUser(u) ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isLiveOnlineUser(u) ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                      }`}
                    />
                    <span>{isLiveOnlineUser(u) ? 'Onlayn' : 'Oflayn'}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="truncate">
                    {u.city} · <span className="font-mono-num">Lv.{u.level}</span>
                  </span>
                  <span className="font-mono-num font-bold text-amber-400 shrink-0">
                    {u.coins} Sikkə
                  </span>
                </div>

                <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2">
                  {isOwner && !rowIsOwner && (
                    <button
                      type="button"
                      onClick={() => onToggleUserAdmin(u.id)}
                      className={`w-full py-2 px-3 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        rowIsAdmin
                          ? 'border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                          : 'border-sky-400/40 bg-sky-400/15 text-sky-300 hover:bg-sky-400/25'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{rowIsAdmin ? 'Adminlikdən Al' : 'Adminlik Ver'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onBonusUser(u.id, 100)}
                    className="flex-1 min-w-[85px] py-2 px-2.5 rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>+100</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleUserVip(u.id)}
                    className="flex-1 min-w-[75px] py-2 px-2.5 rounded-lg border border-white/10 bg-[#131A2A] text-slate-300 hover:text-amber-300 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>VIP</span>
                  </button>
                </div>
              </div>
            );
          })}
          {filteredUsers.length === 0 && (
            <p className="py-6 text-center text-xs text-slate-400">
              Axtarışa uyğun istifadəçi tapılmadı.
            </p>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="pb-3 font-medium">İstifadəçi</th>
                <th className="pb-3 font-medium">Şəhər · Səviyyə</th>
                <th className="pb-3 font-medium text-right">Reytinq Xalı</th>
                <th className="pb-3 font-medium text-right">Rol / Status</th>
                <th className="pb-3 font-medium text-right">İdarə</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.map((u) => {
                const rowIsOwner = isOwnerUser(u.email, u.username) || u.role === 'owner';
                const rowIsAdmin = !rowIsOwner && u.role === 'admin';

                return (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="font-semibold text-white">
                          {u.fullName}
                          {u.isVip && <span className="text-amber-400 text-xs ml-1.5">· VIP</span>}
                        </p>

                        {rowIsOwner && (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300"
                            title="Baş Admin (Toxunulmaz)"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Baş Admin · Toxunulmaz</span>
                          </span>
                        )}

                        {rowIsAdmin && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-400/15 text-sky-300 text-xs font-semibold">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Admin</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        @{u.username} · {rowIsOwner ? 'Məxfi Hesab' : u.email}
                      </p>
                    </td>
                    <td className="py-3.5 pr-3 text-slate-300 whitespace-nowrap">
                      {u.city} · <span className="font-mono-num">Lv.{u.level}</span>
                    </td>
                    <td className="py-3.5 text-right font-mono-num whitespace-nowrap">
                      <p className="font-semibold text-amber-400">{u.coins} Sikkə</p>
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex flex-col items-end gap-0.5">
                        <span
                          className={`text-xs font-semibold ${
                            rowIsOwner
                              ? 'text-amber-300'
                              : rowIsAdmin
                              ? 'text-sky-400'
                              : 'text-slate-200'
                          }`}
                        >
                          {rowIsOwner ? 'Baş Admin' : rowIsAdmin ? 'Admin' : 'İstifadəçi'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            isLiveOnlineUser(u) ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isLiveOnlineUser(u) ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                            }`}
                          />
                          <span>{isLiveOnlineUser(u) ? formatOnlineFreshness(u) : 'Oflayn'}</span>
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {isOwner && !rowIsOwner && (
                          <button
                            type="button"
                            onClick={() => onToggleUserAdmin(u.id)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              rowIsAdmin
                                ? 'border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                                : 'border-sky-400/40 bg-sky-400/15 text-sky-300 hover:bg-sky-400/25'
                            }`}
                            title={
                              rowIsAdmin
                                ? 'Admin səlahiyyətini geri al'
                                : 'İstifadəçiyə Admin səlahiyyəti ver'
                            }
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{rowIsAdmin ? 'Adminlikdən Al' : 'Adminlik Ver'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onBonusUser(u.id, 100)}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="100 PulTok Sikkəsi bonus göndər"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          <span>+100</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleUserVip(u.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-white/10 bg-[#0B0F19] text-slate-300 hover:text-amber-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          title="VIP statusunu dəyiş"
                        >
                          <Crown className="w-3.5 h-3.5" />
                          <span>VIP</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Axtarışa uyğun istifadəçi tapılmadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
