import React, { useEffect, useState } from 'react';
import {
  Ban,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Gift,
  Megaphone,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { ASSETS, OWNER_EMAIL } from '../data/seedData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AffiliateProductItem,
  CoinPackage,
  FeedPost,
  GiftCategory,
  GiftDefinition,
  GiftLogEntry,
  LiveStreamRoom,
  PaymentReceiptRequest,
  PaymentSettingsConfig,
  PlatformIntegrationsConfig,
  PostReportItem,
  SiteSettings,
  SupportMessageItem,
  UserProfile,
  UserReportItem,
  VoiceRoom,
  WithdrawalRequest,
  YouTubeTaskItem,
} from '../types/pultok';

interface AdminPanelModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  users: UserProfile[];
  voiceRooms: VoiceRoom[];
  liveStreams: LiveStreamRoom[];
  posts: FeedPost[];
  giftCatalog: GiftDefinition[];
  coinPackages: CoinPackage[];
  siteSettings: SiteSettings;
  paymentSettings: PaymentSettingsConfig;
  paymentRequests: PaymentReceiptRequest[];
  withdrawalRequests: WithdrawalRequest[];
  giftLogs: GiftLogEntry[];
  postReports: PostReportItem[];
  userReports?: UserReportItem[];
  supportMessages: SupportMessageItem[];
  youtubeTasks: YouTubeTaskItem[];
  affiliateProducts: AffiliateProductItem[];
  integrationsConfig: PlatformIntegrationsConfig;
  totalGiftCoinsVolume: number;
  totalGiftsSentCount: number;
  onClose: () => void;
  onGiveCoins: (userId: string, amount: number) => void;
  onUpdateUser: (
    userId: string,
    updates: { fullName: string; bio: string; coins: number }
  ) => void;
  onToggleBan: (userId: string) => void;
  onToggleAdminRole: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
  onApprovePaymentOrder: (orderId: string) => void;
  onRejectPaymentOrder: (orderId: string) => void;
  onUpdateWithdrawalStatus: (
    withdrawalId: string,
    status: 'Ödənildi' | 'Rədd edildi'
  ) => void;
  onUpdatePaymentSettings: (updates: PaymentSettingsConfig) => void;
  onUpdateVoiceRoom: (
    roomId: string,
    updates: { title: string; category: string }
  ) => void;
  onCloseVoiceRoom: (roomId: string) => void;
  onUpdateLiveStream: (streamId: string, updates: { title: string }) => void;
  onCloseLiveStream: (streamId: string) => void;
  onCreatePost: (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    audioTitle: string;
  }) => void;
  onUpdatePost: (postId: string, updates: { caption: string }) => void;
  onDeletePost: (postId: string) => void;
  onResolvePostReport: (reportId: string) => void;
  onBanReportedUser?: (userId: string, reportId: string) => void;
  onResolveUserReport?: (reportId: string) => void;
  onReplySupportMessage: (msgId: string) => void;
  onAddYouTubeTask: (payload: {
    title: string;
    url: string;
    channelHandle?: string;
    rewardCoins: number;
  }) => void;
  onDeleteYouTubeTask: (taskId: string) => void;
  onAddAffiliateProduct: (payload: {
    title: string;
    url: string;
    commissionLabel: string;
  }) => void;
  onDeleteAffiliateProduct: (id: string) => void;
  onUpdateIntegrationsConfig: (updates: PlatformIntegrationsConfig) => void;
  onSendAnnouncement: (message: string) => void;
  onUpdateGift: (
    giftId: string,
    updates: { name: string; emoji: string; cost: number }
  ) => void;
  onAddGift: (payload: {
    name: string;
    emoji: string;
    cost: number;
    category: GiftCategory;
  }) => void;
  onUpdateCoinPackage: (
    packageId: string,
    updates: { coins: number; aznPrice: number }
  ) => void;
  onUpdateSiteSettings: (updates: SiteSettings) => void;
}

type AdminTab = 'users' | 'orders' | 'content' | 'reports' | 'pricing' | 'settings';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  currentUser,
  users: rawUsers,
  voiceRooms: rawVoiceRooms,
  liveStreams: rawLiveStreams,
  posts: rawPosts,
  giftCatalog: rawGiftCatalog,
  coinPackages: rawCoinPackages,
  siteSettings,
  paymentSettings,
  paymentRequests: rawPaymentRequests,
  withdrawalRequests: rawWithdrawalRequests,
  giftLogs: rawGiftLogs,
  postReports: rawPostReports,
  userReports: rawUserReports = [],
  supportMessages: rawSupportMessages,
  youtubeTasks: rawYoutubeTasks,
  affiliateProducts: rawAffiliateProducts,
  integrationsConfig,
  totalGiftCoinsVolume,
  totalGiftsSentCount,
  onClose,
  onGiveCoins,
  onUpdateUser,
  onToggleBan,
  onToggleAdminRole,
  onDeleteUser,
  onApprovePaymentOrder,
  onRejectPaymentOrder,
  onUpdateWithdrawalStatus,
  onUpdatePaymentSettings,
  onUpdateVoiceRoom,
  onCloseVoiceRoom,
  onUpdateLiveStream,
  onCloseLiveStream,
  onCreatePost,
  onUpdatePost,
  onDeletePost,
  onResolvePostReport,
  onBanReportedUser,
  onResolveUserReport,
  onReplySupportMessage,
  onAddYouTubeTask,
  onDeleteYouTubeTask,
  onAddAffiliateProduct,
  onDeleteAffiliateProduct,
  onUpdateIntegrationsConfig,
  onSendAnnouncement,
  onUpdateGift,
  onAddGift,
  onUpdateCoinPackage,
  onUpdateSiteSettings,
}) => {
  const users = Array.isArray(rawUsers) ? rawUsers : [];
  const voiceRooms = Array.isArray(rawVoiceRooms) ? rawVoiceRooms : [];
  const liveStreams = Array.isArray(rawLiveStreams) ? rawLiveStreams : [];
  const posts = Array.isArray(rawPosts) ? rawPosts : [];
  const giftCatalog = Array.isArray(rawGiftCatalog) ? rawGiftCatalog : [];
  const coinPackages = Array.isArray(rawCoinPackages) ? rawCoinPackages : [];
  const paymentRequests = Array.isArray(rawPaymentRequests)
    ? rawPaymentRequests
    : [];
  const withdrawalRequests = Array.isArray(rawWithdrawalRequests)
    ? rawWithdrawalRequests
    : [];
  const giftLogs = Array.isArray(rawGiftLogs) ? rawGiftLogs : [];
  const postReports = Array.isArray(rawPostReports) ? rawPostReports : [];
  const userReports = Array.isArray(rawUserReports) ? rawUserReports : [];
  const supportMessages = Array.isArray(rawSupportMessages)
    ? rawSupportMessages
    : [];
  const youtubeTasks = Array.isArray(rawYoutubeTasks) ? rawYoutubeTasks : [];
  const affiliateProducts = Array.isArray(rawAffiliateProducts)
    ? rawAffiliateProducts
    : [];

  const [tab, setTab] = useState<AdminTab>('users');
  const [coinGrantAmount, setCoinGrantAmount] = useState<number>(500);

  // User inline edit state
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userDraft, setUserDraft] = useState<{
    fullName: string;
    bio: string;
    coins: string;
  }>({ fullName: '', bio: '', coins: '0' });

  // Payment settings draft
  const [payDraft, setPayDraft] = useState<PaymentSettingsConfig>(paymentSettings);
  const [showBotToken, setShowBotToken] = useState(false);
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(null);

  // Content (Rooms & Posts) edit/create states
  const [newPostCaption, setNewPostCaption] = useState('');
  const [newPostImage, setNewPostImage] = useState(ASSETS.coverBaku);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [roomDraft, setRoomDraft] = useState<{ title: string; category: string }>({
    title: '',
    category: '',
  });
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null);
  const [streamTitleDraft, setStreamTitleDraft] = useState('');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postCaptionDraft, setPostCaptionDraft] = useState('');

  // Gifts & Coin Packages edit/add states
  const [editingGiftId, setEditingGiftId] = useState<string | null>(null);
  const [giftDraft, setGiftDraft] = useState<{
    emoji: string;
    name: string;
    cost: string;
  }>({ emoji: '🎁', name: '', cost: '100' });
  const [newGiftEmoji, setNewGiftEmoji] = useState('💎');
  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftCost, setNewGiftCost] = useState('300');
  const [newGiftCategory, setNewGiftCategory] = useState<GiftCategory>('luxury');

  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pkgDraft, setPkgDraft] = useState<{ coins: string; aznPrice: string }>({
    coins: '100',
    aznPrice: '2',
  });

  // Site Settings, Announcement, Tasks & Integrations drafts
  const [siteDraft, setSiteDraft] = useState<SiteSettings>(siteSettings);
  const [announcementText, setAnnouncementText] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [ytUrl, setYtUrl] = useState('https://www.youtube.com/@zenfluxai');
  const [ytChannel, setYtChannel] = useState('@zenfluxai');
  const [ytCoins, setYtCoins] = useState('100');
  const [affTitle, setAffTitle] = useState('');
  const [affUrl, setAffUrl] = useState('https://');
  const [affCommission, setAffCommission] = useState('10% Komissiya');
  const [intDraft, setIntDraft] =
    useState<PlatformIntegrationsConfig>(integrationsConfig);
  const [rpcStats, setRpcStats] = useState<{
    totalUsers: number | null;
    pendingReceipts: number | null;
    openReports: number | null;
  }>({ totalUsers: null, pendingReceipts: null, openReports: null });
  const [statsLoading, setStatsLoading] = useState(false);
  const [rpcStatusNote, setRpcStatusNote] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  const hasAdminRole =
    currentUser.role === 'owner' ||
    currentUser.role === 'admin' ||
    currentUser.role === 'superadmin' ||
    currentUser.email?.toLowerCase() === OWNER_EMAIL;

  const refreshAdminCounters = async () => {
    if (!isSupabaseConfigured || !supabase || !hasAdminRole) return;
    setStatsLoading(true);
    try {
      const [usersRes, receiptsRes, reportsRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }).limit(20),
        supabase
          .from('payment_receipts')
          .select('id,status', { count: 'exact' })
          .eq('status', 'pending')
          .limit(20),
        supabase
          .from('user_reports')
          .select('id,status', { count: 'exact' })
          .eq('status', 'open')
          .limit(20),
      ]);
      setRpcStats({
        totalUsers:
          !usersRes.error && typeof usersRes.count === 'number'
            ? usersRes.count
            : !usersRes.error && Array.isArray(usersRes.data)
            ? usersRes.data.length
            : null,
        pendingReceipts:
          !receiptsRes.error && typeof receiptsRes.count === 'number'
            ? receiptsRes.count
            : !receiptsRes.error && Array.isArray(receiptsRes.data)
            ? receiptsRes.data.length
            : null,
        openReports:
          !reportsRes.error && typeof reportsRes.count === 'number'
            ? reportsRes.count
            : !reportsRes.error && Array.isArray(reportsRes.data)
            ? reportsRes.data.length
            : null,
      });
    } catch {
      // Səssiz fallback: props sayğacları göstərilir
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSiteDraft(siteSettings);
      setPayDraft(paymentSettings);
      setIntDraft(integrationsConfig);
    }
  }, [isOpen, siteSettings, paymentSettings, integrationsConfig]);

  useEffect(() => {
    if (isOpen && hasAdminRole) {
      void refreshAdminCounters();
    }
  }, [isOpen, hasAdminRole]);

  const handleRejectReceiptRpc = async (receiptId: string) => {
    setBusyActionId(receiptId);
    setRpcStatusNote(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('reject_payment_receipt', {
          p_receipt_id: receiptId,
          p_reason: 'Admin tərəfindən rədd edildi',
        });
        if (!error) {
          setRpcStatusNote('Çek rədd edildi.');
        }
      }
    } catch {
      // RPC əlçatmaz olduqda lokal callback yeniləyir
    } finally {
      setBusyActionId(null);
      onRejectPaymentOrder(receiptId);
      void refreshAdminCounters();
    }
  };

  const handleResolveReportRpc = async (reportId: string) => {
    setBusyActionId(reportId);
    setRpcStatusNote(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('resolve_report', {
          p_report_id: reportId,
          p_status: 'resolved',
        });
        if (!error) {
          setRpcStatusNote('Şikayət həll edildi.');
        }
      }
    } catch {
      // RPC xətasında səssiz fallback
    } finally {
      setBusyActionId(null);
      onResolveUserReport?.(reportId);
      void refreshAdminCounters();
    }
  };

  const handleToggleBanRpc = async (
    targetUserId: string,
    reportId: string,
    isCurrentlyBanned: boolean
  ) => {
    setBusyActionId(`ban_${reportId}`);
    setRpcStatusNote(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('toggle_user_ban', {
          p_user_id: targetUserId,
        });
        if (!error) {
          setRpcStatusNote(isCurrentlyBanned ? 'İstifadəçinin banı açıldı.' : 'İstifadəçi banlandı.');
        }
      }
    } catch {
      // RPC xətasında səssiz fallback
    } finally {
      setBusyActionId(null);
      if (!isCurrentlyBanned && onBanReportedUser) {
        onBanReportedUser(targetUserId, reportId);
      } else {
        onToggleBan(targetUserId);
      }
      void refreshAdminCounters();
    }
  };

  if (!isOpen || !hasAdminRole) return null;

  const totalWalletCoins = users.reduce((sum, u) => sum + (u.coins || 0), 0);
  const totalDiamonds = users.reduce((sum, u) => sum + (u.diamonds || 0), 0);
  const pendingOrdersCount = paymentRequests.filter(
    (r) => r.status === 'Gözləmədə'
  ).length;
  const openReportsCount =
    userReports.filter((r) => r.status === 'Açıq').length +
    postReports.filter((r) => r.status === 'Açıq').length;

  const handleCreateAdminPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostCaption.trim()) return;
    onCreatePost({
      caption: newPostCaption.trim(),
      mediaType: 'image',
      mediaUrl: newPostImage.trim() || ASSETS.coverBaku,
      audioTitle: `${siteSettings.siteName || 'PulTok'} Rəsmi Elan`,
    });
    setNewPostCaption('');
  };

  const handleAddNewGift = (e: React.FormEvent) => {
    e.preventDefault();
    const costNum = Math.max(1, Math.floor(Number(newGiftCost) || 0));
    if (!newGiftName.trim() || costNum <= 0) return;
    onAddGift({
      emoji: newGiftEmoji.trim() || '🎁',
      name: newGiftName.trim(),
      cost: costNum,
      category: newGiftCategory,
    });
    setNewGiftName('');
    setNewGiftCost('300');
  };

  const roleBadgeLabel =
    currentUser.role === 'owner'
      ? 'Owner'
      : currentUser.role === 'superadmin'
      ? 'Superadmin'
      : currentUser.role === 'admin'
      ? 'Admin'
      : 'Preview Test';

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-3xl h-[92dvh] md:h-[88dvh] rounded-t-3xl md:rounded-3xl border border-amber-400/25 bg-[#101626] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/10 bg-[#0B0F19] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                Admin Paneli
              </h2>
              <p className="text-[11px] text-amber-300 font-semibold truncate">
                Rol: {roleBadgeLabel} · @{currentUser.username}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshAdminCounters()}
              disabled={statsLoading}
              className="min-h-[38px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${statsLoading ? 'animate-spin' : ''}`} />
              <span>Yenilə</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="min-w-[42px] min-h-[42px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Compact Summary Counter Cards */}
        <div className="px-3 sm:px-4 pt-2.5 pb-1 bg-[#0D1322] shrink-0">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-[#090D18] px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400 truncate">İstifadəçi</p>
              <p className="text-base font-extrabold text-white font-mono-num">
                {rpcStats.totalUsers ?? users.length}
              </p>
            </div>
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/8 px-3 py-2">
              <p className="text-[10px] font-bold text-amber-300 truncate">Gözləyən çek</p>
              <p className="text-base font-extrabold text-amber-200 font-mono-num">
                {rpcStats.pendingReceipts ?? pendingOrdersCount}
              </p>
            </div>
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/8 px-3 py-2">
              <p className="text-[10px] font-bold text-rose-300 truncate">Açıq şikayət</p>
              <p className="text-base font-extrabold text-rose-200 font-mono-num">
                {rpcStats.openReports ?? openReportsCount}
              </p>
            </div>
          </div>
          {rpcStatusNote && (
            <p className="mt-1.5 text-[11px] font-bold text-emerald-300 px-1">
              {rpcStatusNote}
            </p>
          )}
        </div>

        {/* 6 Admin Tabs */}
        <div className="px-3 sm:px-4 pt-3 pb-2.5 border-b border-white/10 bg-[#0D1322] shrink-0 overflow-x-auto no-scrollbar">
          <div className="grid grid-cols-6 min-w-[540px] sm:min-w-0 gap-1 p-1 rounded-2xl bg-[#090D18] border border-white/10">
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                tab === 'users'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">İstifadəçilər</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`relative min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                tab === 'orders'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Sifarişlər</span>
              {pendingOrdersCount > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {pendingOrdersCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('content')}
              className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                tab === 'content'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Otaq &amp; Post</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`relative min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                tab === 'reports'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Flag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Şikayətlər</span>
              {openReportsCount > 0 && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {openReportsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('pricing')}
              className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                tab === 'pricing'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Qiymətlər</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`min-h-[40px] px-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                tab === 'settings'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Sistem</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 pb-[max(24px,env(safe-area-inset-bottom))] space-y-4">
          {/* TAB 1: İstifadəçilər */}
          {tab === 'users' && (
            <div className="space-y-3">
              <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  Sürətli pulsuz Coin göndərişi:
                </span>
                <div className="flex items-center gap-1.5">
                  {[100, 500, 1000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCoinGrantAmount(amt)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-bold cursor-pointer ${
                        coinGrantAmount === amt
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/8 text-slate-300'
                      }`}
                    >
                      +{amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {users.map((u) => {
                  const isProtectedOwner =
                    u.role === 'owner' ||
                    u.role === 'superadmin' ||
                    u.email?.toLowerCase() === OWNER_EMAIL;
                  const isAdmin = u.role === 'admin';
                  const isEditing = editingUserId === u.id;

                  return (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={u.avatarUrl}
                            alt={u.fullName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-white/15 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-sm font-bold text-white truncate">
                                {u.fullName}
                              </p>
                              {isProtectedOwner && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold">
                                  OWNER
                                </span>
                              )}
                              {isAdmin && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300 text-[9px] font-extrabold">
                                  ADMIN
                                </span>
                              )}
                              {u.isBanned && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[9px] font-extrabold">
                                  BANLI
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                              @{u.username} · {u.email} ·{' '}
                              <span className="text-amber-300 font-mono-num font-bold">
                                🪙 {u.coins} Qızıl
                              </span>{' '}
                              ·{' '}
                              <span className="text-cyan-300 font-mono-num font-bold">
                                🥈 {u.silverCoins ?? 0} Gümüş
                              </span>
                            </p>
                            {u.bio && (
                              <p className="text-[11px] text-slate-500 truncate max-w-md mt-0.5">
                                {u.bio}
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingUserId(null);
                            } else {
                              setEditingUserId(u.id);
                              setUserDraft({
                                fullName: u.fullName,
                                bio: u.bio || '',
                                coins: String(u.coins),
                              });
                            }
                          }}
                          className="min-h-[34px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                          <span>{isEditing ? 'Ləğv et' : 'Redaktə'}</span>
                        </button>
                      </div>

                      {isEditing && (
                        <div className="rounded-xl border border-amber-400/25 bg-[#121829] p-3 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">
                                Ad Soyad
                              </label>
                              <input
                                type="text"
                                value={userDraft.fullName}
                                onChange={(e) =>
                                  setUserDraft((p) => ({ ...p, fullName: e.target.value }))
                                }
                                className="w-full min-h-[38px] rounded-lg bg-[#090D18] border border-white/15 px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-400 mb-1">
                                Sikkə Balansı
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={userDraft.coins}
                                onChange={(e) =>
                                  setUserDraft((p) => ({ ...p, coins: e.target.value }))
                                }
                                className="w-full min-h-[38px] rounded-lg bg-[#090D18] border border-white/15 px-3 text-xs text-white font-mono-num focus:border-amber-400 focus:outline-none"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Bio
                            </label>
                            <input
                              type="text"
                              value={userDraft.bio}
                              onChange={(e) =>
                                setUserDraft((p) => ({ ...p, bio: e.target.value }))
                              }
                              className="w-full min-h-[38px] rounded-lg bg-[#090D18] border border-white/15 px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateUser(u.id, {
                                fullName: userDraft.fullName.trim() || u.fullName,
                                bio: userDraft.bio.trim(),
                                coins: Math.max(0, Math.floor(Number(userDraft.coins) || 0)),
                              });
                              setEditingUserId(null);
                            }}
                            className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Dəyişiklikləri Saxla</span>
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onGiveCoins(u.id, coinGrantAmount)}
                          className="min-h-[36px] px-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+{coinGrantAmount} Coin Bonus</span>
                        </button>

                        {isProtectedOwner ? (
                          <span className="min-h-[36px] px-3 rounded-xl bg-white/5 border border-white/10 text-[11px] font-semibold text-amber-200 inline-flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                            <span>Owner toxunulmazdır</span>
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onToggleAdminRole(u.id)}
                              className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                isAdmin
                                  ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
                                  : 'bg-white/8 border-white/15 text-slate-200 hover:bg-white/12'
                              }`}
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                              <span>
                                {isAdmin ? 'Adminlikdən Çıxar' : 'Adminlik Ver'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleBan(u.id)}
                              className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                u.isBanned
                                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-300'
                                  : 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>{u.isBanned ? 'Banı Aç' : 'Ban Et'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onDeleteUser(u.id)}
                              className="min-h-[36px] px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/45 text-rose-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Sil</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: Coin Sifarişləri (Ödəniş Təsdiqi) & Ödəniş Kartı Ayarı */}
          {tab === 'orders' && (
            <div className="space-y-5">
              {/* Coin Sifarişləri (Ödəniş Təsdiqi) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-4 h-4" />
                  <span>Coin Sifarişləri — Ödəniş Təsdiqi ({paymentRequests.length})</span>
                </h3>
                {paymentRequests.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-5 text-center text-xs text-slate-400">
                    Hələ Cüzdandan göndərilmiş sikkə sifarişi yoxdur. İstifadəçi Cüzdandan ödəniş göndərdikdə burada görünəcək.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {paymentRequests.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-3 min-w-0">
                            {order.receiptUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewReceiptUrl(order.receiptUrl || null)}
                                className="shrink-0 rounded-xl overflow-hidden border border-amber-400/40 hover:border-amber-300 transition-colors cursor-pointer group relative"
                                title="Ödəniş çekinə böyük bax"
                              >
                                <img
                                  src={order.receiptUrl}
                                  alt="Ödəniş çeki"
                                  className="w-16 h-16 object-cover"
                                />
                                <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-bold text-white">
                                  Bax
                                </span>
                              </button>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-white truncate">
                                {order.userName} (@{order.userUsername})
                              </p>
                              <p className="text-xs text-amber-300 font-mono-num font-bold mt-0.5">
                                +{order.packageCoins} Sikkə · {order.amountAzn} AZN ·{' '}
                                {order.method === 'm10' ? 'm10' : 'Kartdan-Karta'}
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono-num mt-0.5 break-all">
                                Qəbz / Kart: {order.transactionId} · {order.createdAt}
                              </p>
                              {order.receiptUrl && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewReceiptUrl(order.receiptUrl || null)}
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:text-sky-200 underline cursor-pointer"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Çek Şəklini Aç</span>
                                </button>
                              )}
                              {order.senderNote && (
                                <p className="text-[11px] text-slate-300 mt-0.5">
                                  Qeyd: {order.senderNote}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                              order.status === 'Təsdiqləndi'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : order.status === 'Rədd edildi'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-400/20 text-amber-300'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>

                        {order.status === 'Gözləmədə' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onApprovePaymentOrder(order.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Təsdiqlə (Coin Yüklə)</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyActionId === order.id}
                              onClick={() => void handleRejectReceiptRpc(order.id)}
                              className="min-h-[38px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-50 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Rədd et</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Çıxarış Sorğuları */}
              <div className="space-y-2.5">
                <h3 className="text-xs sm:text-sm font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <Coins className="w-4 h-4" />
                  <span>Çıxarış Sorğuları ({withdrawalRequests.length})</span>
                </h3>
                {withdrawalRequests.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 text-center text-xs text-slate-400">
                    Hələ istifadəçilərdən çıxarış sorğusu daxil olmayıb.
                  </div>
                ) : (
                  withdrawalRequests.map((w) => (
                    <div
                      key={w.id}
                      className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">
                            {w.userName} (@{w.userUsername}) · {w.amountAzn.toFixed(2)} AZN ({w.amountCoins} sikkə)
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono-num break-all">
                            {w.method === 'm10' ? 'm10' : w.method === 'bank_card' ? 'Bank Kartı' : 'Binance'} · {w.destination} · {w.createdAt}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                            w.status === 'Ödənildi'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : w.status === 'Rədd edildi'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-400/20 text-amber-300'
                          }`}
                        >
                          {w.status}
                        </span>
                      </div>
                      {w.status === 'Gözləmədə' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateWithdrawalStatus(w.id, 'Ödənildi')}
                            className="min-h-[36px] px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Ödənildi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateWithdrawalStatus(w.id, 'Rədd edildi')}
                            className="min-h-[36px] px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
                          >
                            Rədd et
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Sayt, Ödəniş Kartı & Telegram Ayarları (app_settings) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdatePaymentSettings(payDraft);
                }}
                className="rounded-2xl border border-amber-400/30 bg-[#0B0F19] p-4 space-y-3"
              >
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4" />
                  <span>Sayt, Ödəniş &amp; Telegram Ayarları (app_settings)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Admin Bank Kartı Nömrəsi
                    </label>
                    <input
                      type="text"
                      value={payDraft.cardNumber || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, cardNumber: e.target.value }))
                      }
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Kart Sahibi Adı
                    </label>
                    <input
                      type="text"
                      value={payDraft.cardHolderName || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, cardHolderName: e.target.value }))
                      }
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      m10 Mobil Nömrəsi
                    </label>
                    <input
                      type="text"
                      value={payDraft.m10Number}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, m10Number: e.target.value }))
                      }
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      WhatsApp Sürətli Alış Nömrəsi
                    </label>
                    <input
                      type="text"
                      value={payDraft.whatsappNumber || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, whatsappNumber: e.target.value }))
                      }
                      placeholder="+994773771896"
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Telegram Admin İstifadəçi Adı
                    </label>
                    <input
                      type="text"
                      value={payDraft.telegramUsername || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, telegramUsername: e.target.value }))
                      }
                      placeholder="PulTok_Admin"
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Telegram Rəsmi Kanalı
                    </label>
                    <input
                      type="text"
                      value={payDraft.telegramChannel || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, telegramChannel: e.target.value }))
                      }
                      placeholder="pultok_official"
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Telegram Bot Token
                    </label>
                    <div className="relative flex items-center">
                      <input
                        type={showBotToken ? 'text' : 'password'}
                        value={payDraft.telegramBotToken || ''}
                        onChange={(e) =>
                          setPayDraft((p) => ({
                            ...p,
                            telegramBotToken: e.target.value,
                          }))
                        }
                        placeholder="Bot token..."
                        className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 pl-3 pr-9 text-xs text-white font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={() => setShowBotToken((s) => !s)}
                        aria-label={showBotToken ? 'Gizlət' : 'Göstər'}
                        className="absolute right-2 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showBotToken ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Telegram Admin Chat ID
                    </label>
                    <input
                      type="text"
                      value={payDraft.telegramAdminChatId || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({
                          ...p,
                          telegramAdminChatId: e.target.value,
                        }))
                      }
                      placeholder="Chat ID"
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Binance Pay ID
                    </label>
                    <input
                      type="text"
                      value={payDraft.binancePayId || ''}
                      onChange={(e) =>
                        setPayDraft((p) => ({ ...p, binancePayId: e.target.value }))
                      }
                      className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white font-mono-num"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Ödəniş və Telegram Ayarlarını Saxla</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: Otaqlar, Postlar və Şikayətlər */}
          {tab === 'content' && (
            <div className="space-y-5">
              {/* Create New Announcement / Post */}
              <form
                onSubmit={handleCreateAdminPost}
                className="rounded-2xl border border-amber-400/30 bg-[#0B0F19] p-3.5 space-y-3"
              >
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Yeni Elan / Post Yarat</span>
                </h3>
                <textarea
                  rows={2}
                  value={newPostCaption}
                  onChange={(e) => setNewPostCaption(e.target.value)}
                  placeholder="Ana səhifə üçün rəsmi elan və ya post mətni yazın..."
                  className="w-full rounded-xl bg-[#121829] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newPostImage}
                    onChange={(e) => setNewPostImage(e.target.value)}
                    className="flex-1 min-w-[160px] min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value={ASSETS.coverBaku}>Bakı Gecəsi Fon</option>
                    <option value={ASSETS.feedMusicStage}>Musiqi Səhnəsi</option>
                    <option value={ASSETS.roomRoyalPalace}>VIP Saray</option>
                    <option value={ASSETS.roomNeonParty}>Neon Parti</option>
                  </select>
                  <button
                    type="submit"
                    disabled={!newPostCaption.trim()}
                    className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Paylaş</span>
                  </button>
                </div>
              </form>

              {/* Active Voice Rooms */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-400">
                  Səsli Otaqlar ({voiceRooms.length})
                </h3>
                {voiceRooms.map((r) => {
                  const isEd = editingRoomId === r.id;
                  return (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={r.coverUrl}
                            alt={r.title}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {r.countryFlag} {r.title}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {r.ownerName} · {r.category} · {r.participantCount} nəfər
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEd) {
                                setEditingRoomId(null);
                              } else {
                                setEditingRoomId(r.id);
                                setRoomDraft({ title: r.title, category: r.category });
                              }
                            }}
                            className="min-h-[34px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCloseVoiceRoom(r.id)}
                            className="min-h-[34px] px-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Bağla</span>
                          </button>
                        </div>
                      </div>

                      {isEd && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={roomDraft.title}
                            onChange={(e) =>
                              setRoomDraft((p) => ({ ...p, title: e.target.value }))
                            }
                            className="flex-1 min-w-[160px] min-h-[36px] rounded-lg bg-[#121829] border border-white/15 px-3 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={roomDraft.category}
                            onChange={(e) =>
                              setRoomDraft((p) => ({ ...p, category: e.target.value }))
                            }
                            className="w-28 min-h-[36px] rounded-lg bg-[#121829] border border-white/15 px-3 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateVoiceRoom(r.id, {
                                title: roomDraft.title.trim() || r.title,
                                category: roomDraft.category.trim() || r.category,
                              });
                              setEditingRoomId(null);
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                          >
                            Saxla
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Active Live Streams */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-400">
                  Canlı Yayımlar ({liveStreams.length})
                </h3>
                {liveStreams.map((s) => {
                  const isEd = editingStreamId === s.id;
                  return (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={s.coverUrl}
                            alt={s.title}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {s.title}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {s.hostName} · {s.viewerCount} izləyici
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEd) {
                                setEditingStreamId(null);
                              } else {
                                setEditingStreamId(s.id);
                                setStreamTitleDraft(s.title);
                              }
                            }}
                            className="min-h-[34px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onCloseLiveStream(s.id)}
                            className="min-h-[34px] px-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Bağla</span>
                          </button>
                        </div>
                      </div>

                      {isEd && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={streamTitleDraft}
                            onChange={(e) => setStreamTitleDraft(e.target.value)}
                            className="flex-1 min-h-[36px] rounded-lg bg-[#121829] border border-white/15 px-3 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateLiveStream(s.id, {
                                title: streamTitleDraft.trim() || s.title,
                              });
                              setEditingStreamId(null);
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                          >
                            Saxla
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Feed Posts */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-400">
                  Ana Səhifə Postları ({posts.length})
                </h3>
                {posts.map((p) => {
                  const isEd = editingPostId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={p.mediaUrl}
                            alt={p.authorName}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              @{p.authorUsername} · {p.authorName}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {p.caption}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEd) {
                                setEditingPostId(null);
                              } else {
                                setEditingPostId(p.id);
                                setPostCaptionDraft(p.caption);
                              }
                            }}
                            className="min-h-[34px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePost(p.id)}
                            className="min-h-[34px] px-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Sil</span>
                          </button>
                        </div>
                      </div>

                      {isEd && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={postCaptionDraft}
                            onChange={(e) => setPostCaptionDraft(e.target.value)}
                            className="flex-1 min-h-[36px] rounded-lg bg-[#121829] border border-white/15 px-3 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdatePost(p.id, {
                                caption: postCaptionDraft.trim() || p.caption,
                              });
                              setEditingPostId(null);
                            }}
                            className="min-h-[36px] px-3 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                          >
                            Saxla
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* TAB 4: Şikayətlər (İstifadəçi və Post Şikayətləri) */}
          {tab === 'reports' && (
            <div className="space-y-5">
              {/* İstifadəçi Şikayətləri (user_reports) */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
                  <Flag className="w-4 h-4" />
                  <span>İstifadəçi Şikayətləri ({userReports.length})</span>
                </h3>
                {userReports.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-5 text-center text-xs text-slate-400">
                    Hələ istifadəçilər barədə şikayət daxil olmayıb.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {userReports.map((rep) => {
                      const targetUser = users.find((u) => u.id === rep.reportedUserId);
                      const isProtectedTarget =
                        targetUser?.role === 'owner' ||
                        targetUser?.role === 'superadmin' ||
                        targetUser?.email?.toLowerCase() === OWNER_EMAIL;

                      return (
                        <div
                          key={rep.id}
                          className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={targetUser?.avatarUrl || ASSETS.vipAvatar}
                                alt={rep.reportedUserName}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-full object-cover border border-rose-400/35 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="font-bold text-white truncate">
                                    {targetUser?.fullName || rep.reportedUserName}
                                  </p>
                                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-extrabold">
                                    {rep.reason}
                                  </span>
                                  {targetUser?.isBanned && (
                                    <span className="px-1.5 py-0.5 rounded bg-red-600/30 text-red-200 text-[10px] font-extrabold">
                                      BANLI
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-400 truncate">
                                  @
                                  {targetUser?.username ||
                                    rep.reportedUserUsername ||
                                    rep.reportedUserId.slice(0, 8)}{' '}
                                  · Şikayətçi: {rep.reporterName} · {rep.createdAt}
                                </p>
                                {rep.details && (
                                  <p className="text-[11px] text-slate-300 mt-1">
                                    Qeyd: {rep.details}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                                rep.status === 'Həll edildi'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-amber-400/20 text-amber-300'
                              }`}
                            >
                              {rep.status}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!isProtectedTarget && (
                              <button
                                type="button"
                                disabled={busyActionId === `ban_${rep.id}`}
                                onClick={() =>
                                  void handleToggleBanRpc(
                                    rep.reportedUserId,
                                    rep.id,
                                    Boolean(targetUser?.isBanned)
                                  )
                                }
                                className={`min-h-[36px] px-3.5 rounded-xl disabled:opacity-45 border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                                  targetUser?.isBanned
                                    ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/45 text-emerald-200'
                                    : 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-500/45 text-rose-200'
                                }`}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                <span>
                                  {targetUser?.isBanned ? 'Unban et' : 'Ban et'}
                                </span>
                              </button>
                            )}

                            {rep.status === 'Açıq' && (
                              <button
                                type="button"
                                disabled={busyActionId === rep.id}
                                onClick={() => void handleResolveReportRpc(rep.id)}
                                className="min-h-[36px] px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Həll edildi</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Post Şikayətləri */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-amber-300">
                  Post Şikayətləri ({postReports.length})
                </h3>
                {postReports.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 text-center text-xs text-slate-400">
                    Post şikayəti yoxdur.
                  </div>
                ) : (
                  postReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">
                          {rep.reason} · {rep.postCaption}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Şikayətçi: {rep.reporterName} · {rep.createdAt}
                        </p>
                      </div>
                      {rep.status === 'Açıq' ? (
                        <button
                          type="button"
                          onClick={() => onResolvePostReport(rep.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-extrabold cursor-pointer shrink-0"
                        >
                          Həll edildi
                        </button>
                      ) : (
                        <span className="text-emerald-400 font-bold shrink-0">Həll edildi</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Hədiyyə və Qiymətlər */}
          {tab === 'pricing' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddNewGift}
                className="rounded-2xl border border-amber-400/30 bg-[#0B0F19] p-3.5 space-y-3"
              >
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Gift className="w-4 h-4" />
                  <span>Yeni Hədiyyə Əlavə Et</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={newGiftEmoji}
                    onChange={(e) => setNewGiftEmoji(e.target.value)}
                    placeholder="Emoji (💎)"
                    className="min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={newGiftName}
                    onChange={(e) => setNewGiftName(e.target.value)}
                    placeholder="Hədiyyə adı"
                    className="min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newGiftCost}
                    onChange={(e) => setNewGiftCost(e.target.value)}
                    placeholder="Sikkə qiyməti"
                    className="min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white font-mono-num"
                  />
                  <select
                    value={newGiftCategory}
                    onChange={(e) => setNewGiftCategory(e.target.value as GiftCategory)}
                    className="min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-2.5 text-xs text-white"
                  >
                    <option value="daily">Gündəlik</option>
                    <option value="luxury">Lüks</option>
                    <option value="legendary">Əfsanəvi</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={!newGiftName.trim()}
                  className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Hədiyyə Əlavə Et</span>
                </button>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-400">
                  Hədiyyələr Kataloqu ({giftCatalog.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {giftCatalog.map((g) => {
                    const isEd = editingGiftId === g.id;
                    return (
                      <div
                        key={g.id}
                        className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-2xl leading-none">{g.emoji}</span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {g.name}
                              </p>
                              <p className="text-[11px] text-amber-300 font-mono-num font-bold">
                                {g.cost} Sikkə · {g.categoryLabel}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEd) {
                                setEditingGiftId(null);
                              } else {
                                setEditingGiftId(g.id);
                                setGiftDraft({
                                  emoji: g.emoji,
                                  name: g.name,
                                  cost: String(g.cost),
                                });
                              }
                            }}
                            className="min-h-[32px] px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs text-slate-200 cursor-pointer shrink-0"
                          >
                            {isEd ? 'Bağla' : 'Dəyiş'}
                          </button>
                        </div>

                        {isEd && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <input
                              type="text"
                              value={giftDraft.emoji}
                              onChange={(e) =>
                                setGiftDraft((p) => ({ ...p, emoji: e.target.value }))
                              }
                              className="w-12 min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2 text-center text-xs text-white"
                            />
                            <input
                              type="text"
                              value={giftDraft.name}
                              onChange={(e) =>
                                setGiftDraft((p) => ({ ...p, name: e.target.value }))
                              }
                              className="flex-1 min-w-[90px] min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white"
                            />
                            <input
                              type="number"
                              min={1}
                              value={giftDraft.cost}
                              onChange={(e) =>
                                setGiftDraft((p) => ({ ...p, cost: e.target.value }))
                              }
                              className="w-20 min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2 text-xs text-white font-mono-num"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateGift(g.id, {
                                  emoji: giftDraft.emoji.trim() || g.emoji,
                                  name: giftDraft.name.trim() || g.name,
                                  cost: Math.max(1, Math.floor(Number(giftDraft.cost) || g.cost)),
                                });
                                setEditingGiftId(null);
                              }}
                              className="min-h-[34px] px-3 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                            >
                              Saxla
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-400">
                  Sikkə Paketləri (Mağaza Qiymətləri)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {coinPackages.map((pkg) => {
                    const isEd = editingPkgId === pkg.id;
                    return (
                      <div
                        key={pkg.id}
                        className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white font-mono-num">
                              {pkg.coins} Sikkə
                            </p>
                            <p className="text-[11px] text-emerald-300 font-mono-num font-bold">
                              {pkg.aznPrice}.00 AZN
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEd) {
                                setEditingPkgId(null);
                              } else {
                                setEditingPkgId(pkg.id);
                                setPkgDraft({
                                  coins: String(pkg.coins),
                                  aznPrice: String(pkg.aznPrice),
                                });
                              }
                            }}
                            className="min-h-[32px] px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-xs text-slate-200 cursor-pointer"
                          >
                            {isEd ? 'Bağla' : 'Qiyməti Dəyiş'}
                          </button>
                        </div>

                        {isEd && (
                          <div className="flex items-center gap-1.5 pt-1">
                            <input
                              type="number"
                              min={10}
                              value={pkgDraft.coins}
                              onChange={(e) =>
                                setPkgDraft((p) => ({ ...p, coins: e.target.value }))
                              }
                              className="flex-1 min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white font-mono-num"
                            />
                            <input
                              type="number"
                              min={1}
                              value={pkgDraft.aznPrice}
                              onChange={(e) =>
                                setPkgDraft((p) => ({ ...p, aznPrice: e.target.value }))
                              }
                              className="w-20 min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white font-mono-num"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateCoinPackage(pkg.id, {
                                  coins: Math.max(10, Math.floor(Number(pkgDraft.coins) || pkg.coins)),
                                  aznPrice: Math.max(
                                    1,
                                    Math.floor(Number(pkgDraft.aznPrice) || pkg.aznPrice)
                                  ),
                                });
                                setEditingPkgId(null);
                              }}
                              className="min-h-[34px] px-3 rounded-lg bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                            >
                              Saxla
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Sistem, Statistika, Loglar, Tapşırıqlar & İnteqrasiyalar */}
          {tab === 'settings' && (
            <div className="space-y-5">
              {/* Statistics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl border border-amber-400/25 bg-[#0B0F19] p-3">
                  <p className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Ümumi Sikkə</span>
                  </p>
                  <p className="font-mono-num text-lg font-extrabold text-white mt-0.5">
                    {totalWalletCoins}
                  </p>
                </div>
                <div className="rounded-2xl border border-rose-400/25 bg-[#0B0F19] p-3">
                  <p className="text-[11px] text-rose-300 font-semibold">
                    Hədiyyə Dövriyyəsi
                  </p>
                  <p className="font-mono-num text-lg font-extrabold text-white mt-0.5">
                    {totalGiftCoinsVolume} ({totalGiftsSentCount})
                  </p>
                </div>
                <div className="rounded-2xl border border-cyan-400/25 bg-[#0B0F19] p-3">
                  <p className="text-[11px] text-cyan-300 font-semibold">Toplam Almaz</p>
                  <p className="font-mono-num text-lg font-extrabold text-white mt-0.5">
                    {totalDiamonds}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-400/25 bg-[#0B0F19] p-3">
                  <p className="text-[11px] text-emerald-300 font-semibold">
                    Otaqlar &amp; Postlar
                  </p>
                  <p className="font-mono-num text-lg font-extrabold text-white mt-0.5">
                    {voiceRooms.length + liveStreams.length} / {posts.length}
                  </p>
                </div>
              </div>

              {/* Quick Announcement Broadcast (onSendAnnouncement) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!announcementText.trim()) return;
                  onSendAnnouncement(announcementText.trim());
                  setAnnouncementText('');
                }}
                className="rounded-2xl border border-amber-400/25 bg-[#0B0F19] p-3.5 space-y-2.5"
              >
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4" />
                  <span>Bütün İstifadəçilərə Təcili Bildiriş / Elan Göndər</span>
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="Elan mətni yazın..."
                    className="flex-1 min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={!announcementText.trim()}
                    className="min-h-[38px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-40"
                  >
                    Göndər
                  </button>
                </div>
              </form>

              {/* Site Settings */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateSiteSettings({
                    siteName: siteDraft.siteName.trim() || 'PulTok',
                    announcementBanner: siteDraft.announcementBanner.trim(),
                    siteRules: siteDraft.siteRules.trim(),
                  });
                }}
                className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 space-y-3"
              >
                <h3 className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-300" />
                  <span>Sayt Ayarları (Ad, Banner &amp; Qaydalar)</span>
                </h3>
                <input
                  type="text"
                  value={siteDraft.siteName}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, siteName: e.target.value }))
                  }
                  placeholder="Tətbiq adı"
                  className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                />
                <input
                  type="text"
                  value={siteDraft.announcementBanner}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, announcementBanner: e.target.value }))
                  }
                  placeholder="Elan banneri"
                  className="w-full min-h-[38px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                />
                <textarea
                  rows={3}
                  value={siteDraft.siteRules}
                  onChange={(e) =>
                    setSiteDraft((p) => ({ ...p, siteRules: e.target.value }))
                  }
                  placeholder="Platforma qaydaları"
                  className="w-full rounded-xl bg-[#121829] border border-white/15 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Sayt Ayarlarını Saxla</span>
                </button>
              </form>

              {/* Hədiyyə Tarixçəsi (giftLogs) */}
              <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2">
                <h3 className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <Gift className="w-4 h-4" />
                  <span>Hədiyyə Tarixçəsi ({giftLogs.length})</span>
                </h3>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {giftLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl bg-[#121829] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-slate-200">
                        {log.giftEmoji} <strong>{log.senderName}</strong> →{' '}
                        {log.recipientName} ({log.location})
                      </span>
                      <span className="font-mono-num text-amber-300 font-bold shrink-0">
                        {log.cost} Sikkə
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dəstək Mesajları (supportMessages) */}
              <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2">
                <h3 className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" />
                  <span>Dəstək Mesajları ({supportMessages.length})</span>
                </h3>
                {supportMessages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#121829] p-3 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white">
                        {m.userName} · {m.subject}
                      </p>
                      <p className="text-slate-300 mt-0.5">{m.message}</p>
                    </div>
                    {m.status === 'Yeni' ? (
                      <button
                        type="button"
                        onClick={() => onReplySupportMessage(m.id)}
                        className="px-2.5 py-1 rounded-lg bg-sky-400 text-slate-950 font-extrabold cursor-pointer shrink-0"
                      >
                        Cavablandı
                      </button>
                    ) : (
                      <span className="text-emerald-400 font-bold shrink-0">Cavablandı</span>
                    )}
                  </div>
                ))}
              </div>

              {/* YouTube Tasks & Affiliate Products */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
                  <h3 className="text-xs font-bold text-rose-300">
                    YouTube Kanal / Video ({youtubeTasks.length})
                  </h3>
                  {youtubeTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl bg-[#121829] px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-white font-semibold">
                          {t.title} (+{t.rewardCoins})
                        </p>
                        <p className="truncate text-[10px] text-rose-300/80">
                          {t.channelHandle || t.url}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteYouTubeTask(t.id)}
                        className="text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={ytTitle}
                      onChange={(e) => setYtTitle(e.target.value)}
                      placeholder="Başlıq (məs. Zenflux AI rəsmi kanalı)"
                      className="w-full min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={ytChannel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setYtChannel(val);
                        if (val.trim().startsWith('@')) {
                          setYtUrl(`https://www.youtube.com/${val.trim()}`);
                        }
                      }}
                      placeholder="Kanal (@zenfluxai) və ya YouTube URL"
                      className="w-full min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white"
                    />
                    <input
                      type="url"
                      value={ytUrl}
                      onChange={(e) => setYtUrl(e.target.value)}
                      placeholder="https://www.youtube.com/@zenfluxai"
                      className="w-full min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        value={ytCoins}
                        onChange={(e) => setYtCoins(e.target.value)}
                        className="w-20 min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2 text-xs text-white font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const handleTrim = ytChannel.trim();
                          const resolvedUrl =
                            ytUrl.trim() ||
                            (handleTrim.startsWith('@')
                              ? `https://www.youtube.com/${handleTrim}`
                              : 'https://www.youtube.com/@zenfluxai');
                          const resolvedTitle =
                            ytTitle.trim() ||
                            (handleTrim ? `${handleTrim} Rəsmi Kanal` : 'YouTube Abunə');
                          onAddYouTubeTask({
                            title: resolvedTitle,
                            url: resolvedUrl,
                            channelHandle: handleTrim || undefined,
                            rewardCoins: Math.max(10, Number(ytCoins) || 50),
                          });
                          setYtTitle('');
                        }}
                        className="flex-1 min-h-[34px] rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
                      >
                        + Əlavə Et
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
                  <h3 className="text-xs font-bold text-emerald-300">
                    Affiliate Məhsullar ({affiliateProducts.length})
                  </h3>
                  {affiliateProducts.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl bg-[#121829] px-2.5 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate text-white">
                        {p.title} ({p.commissionLabel})
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteAffiliateProduct(p.id)}
                        className="text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={affTitle}
                      onChange={(e) => setAffTitle(e.target.value)}
                      placeholder="Məhsul adı"
                      className="w-full min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2.5 text-xs text-white"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={affCommission}
                        onChange={(e) => setAffCommission(e.target.value)}
                        className="flex-1 min-h-[34px] rounded-lg bg-[#121829] border border-white/15 px-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!affTitle.trim()) return;
                          onAddAffiliateProduct({
                            title: affTitle.trim(),
                            url: affUrl,
                            commissionLabel: affCommission,
                          });
                          setAffTitle('');
                        }}
                        className="px-3 min-h-[34px] rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        + Əlavə
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* AdSense, APK, Native Sponsor, OneSignal App ID */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateIntegrationsConfig(intDraft);
                }}
                className="rounded-2xl border border-white/10 bg-[#0B0F19] p-4 space-y-2.5"
              >
                <h3 className="text-xs font-extrabold text-slate-200 flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-amber-300" />
                  <span>AdSense, APK, Native Sponsor &amp; OneSignal Ayarları</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={intDraft.adSenseClientId}
                    onChange={(e) =>
                      setIntDraft((p) => ({ ...p, adSenseClientId: e.target.value }))
                    }
                    placeholder="AdSense Client ID (ca-pub-...)"
                    className="min-h-[36px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={intDraft.oneSignalAppId}
                    onChange={(e) =>
                      setIntDraft((p) => ({ ...p, oneSignalAppId: e.target.value }))
                    }
                    placeholder="OneSignal App ID"
                    className="min-h-[36px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={intDraft.apkDownloadUrl}
                    onChange={(e) =>
                      setIntDraft((p) => ({ ...p, apkDownloadUrl: e.target.value }))
                    }
                    placeholder="APK Yükləmə Linki"
                    className="min-h-[36px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={intDraft.nativeSponsorTitle}
                    onChange={(e) =>
                      setIntDraft((p) => ({ ...p, nativeSponsorTitle: e.target.value }))
                    }
                    placeholder="Native Sponsor Başlığı"
                    className="min-h-[36px] rounded-xl bg-[#121829] border border-white/15 px-3 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>İnteqrasiya Ayarlarını Saxla</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {previewReceiptUrl && (
        <div
          className="fixed inset-0 z-[95] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewReceiptUrl(null)}
        >
          <div
            className="relative max-w-lg w-full rounded-2xl border border-white/15 bg-[#0B0F19] p-3 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Ödəniş Çeki Şəkli</span>
              <button
                type="button"
                onClick={() => setPreviewReceiptUrl(null)}
                className="min-w-[36px] min-h-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewReceiptUrl}
              alt="Ödəniş çeki böyük önizləmə"
              className="w-full max-h-[75dvh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
