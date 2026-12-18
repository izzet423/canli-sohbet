import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Ban,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Flag,
  History,
  LayoutDashboard,
  Lock,
  Radio,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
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

type AdminTab = 'overview' | 'receipts' | 'reports' | 'users' | 'audit';
type ReceiptFilter = 'pending' | 'approved' | 'rejected';
type ReportFilter = 'open' | 'resolved';

interface RemoteReceiptRow {
  id: string;
  userId: string;
  userName: string;
  userUsername: string;
  packageCoins: number;
  amountAzn: number;
  method: string;
  transactionId: string;
  receiptUrl: string;
  status: ReceiptFilter;
  reason: string;
  createdAt: string;
}

interface RemoteReportRow {
  id: string;
  reportedUserId: string;
  reportedUserName: string;
  reportedUserUsername: string;
  reporterName: string;
  reason: string;
  details: string;
  status: ReportFilter;
  rawStatus: string;
  createdAt: string;
}

interface RemoteUserRow {
  id: string;
  fullName: string;
  username: string;
  avatarUrl: string;
  countryFlag: string;
  coins: number;
  silverCoins: number;
  diamonds: number;
  isBanned: boolean;
  role: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  targetId: string;
  note: string;
  createdAt: string;
}

function formatDateShort(raw: unknown): string {
  try {
    if (!raw) return '—';
    const d = new Date(String(raw));
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleString('az-AZ', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function normalizeReceiptStatus(raw: unknown): ReceiptFilter {
  const s = String(raw || '').toLowerCase();
  if (s === 'approved' || s === 'təsdiqləndi' || s === 'tesdiqlendi') return 'approved';
  if (s === 'rejected' || s === 'rədd edildi' || s === 'redd edildi') return 'rejected';
  return 'pending';
}

function normalizeReportStatus(raw: unknown): ReportFilter {
  const s = String(raw || '').toLowerCase();
  if (s === 'resolved' || s === 'dismissed' || s === 'həll edildi' || s === 'hell edildi') {
    return 'resolved';
  }
  return 'open';
}

export function parseIsAdminRpcResult(data: unknown): boolean {
  if (data === true || data === 'true' || data === 1) return true;
  if (Array.isArray(data)) {
    return data.length > 0 && parseIsAdminRpcResult(data[0]);
  }
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if ('is_admin' in obj) return parseIsAdminRpcResult(obj.is_admin);
    if ('isAdmin' in obj) return parseIsAdminRpcResult(obj.isAdmin);
    if ('allowed' in obj) return parseIsAdminRpcResult(obj.allowed);
    if ('result' in obj) return parseIsAdminRpcResult(obj.result);
    if ('data' in obj) return parseIsAdminRpcResult(obj.data);
    if ('ok' in obj) return parseIsAdminRpcResult(obj.ok);
  }
  return false;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  currentUser,
  users: rawUsers,
  voiceRooms: rawVoiceRooms,
  liveStreams: rawLiveStreams,
  paymentRequests: rawPaymentRequests,
  userReports: rawUserReports = [],
  totalGiftCoinsVolume,
  totalGiftsSentCount,
  onClose,
  onToggleBan,
  onApprovePaymentOrder,
  onRejectPaymentOrder,
  onBanReportedUser,
  onResolveUserReport,
}) => {
  const users = Array.isArray(rawUsers) ? rawUsers : [];
  const voiceRooms = Array.isArray(rawVoiceRooms) ? rawVoiceRooms : [];
  const liveStreams = Array.isArray(rawLiveStreams) ? rawLiveStreams : [];
  const paymentRequests = Array.isArray(rawPaymentRequests) ? rawPaymentRequests : [];
  const userReports = Array.isArray(rawUserReports) ? rawUserReports : [];

  const [tab, setTab] = useState<AdminTab>('overview');
  const [isAdminVerified, setIsAdminVerified] = useState<boolean | null>(null);
  const [adminVerifyError, setAdminVerifyError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: 'ok' | 'err';
  } | null>(null);

  // Overview KPI stats
  const [kpi, setKpi] = useState<{
    totalUsers: number | null;
    pendingReceipts: number | null;
    openReports: number | null;
    activeRooms: number | null;
  }>({
    totalUsers: null,
    pendingReceipts: null,
    openReports: null,
    activeRooms: null,
  });

  // Receipts state
  const [receiptFilter, setReceiptFilter] = useState<ReceiptFilter>('pending');
  const [remoteReceipts, setRemoteReceipts] = useState<RemoteReceiptRow[]>([]);
  const [receiptsLoaded, setReceiptsLoaded] = useState(false);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Reports state
  const [reportFilter, setReportFilter] = useState<ReportFilter>('open');
  const [remoteReports, setRemoteReports] = useState<RemoteReportRow[]>([]);
  const [reportsLoaded, setReportsLoaded] = useState(false);

  // Users search state (only queries on explicit "Axtar" button click)
  const [userSearchInput, setUserSearchInput] = useState('');
  const [searchedUsers, setSearchedUsers] = useState<RemoteUserRow[]>([]);
  const [usersSearchExecuted, setUsersSearchExecuted] = useState(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [auditLoaded, setAuditLoaded] = useState(false);

  const showNote = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setStatusMessage({ text, tone });
  }, []);

  // Verify admin strictly via public.is_admin() RPC (no hardcoded passwords, emails, or UIDs)
  useEffect(() => {
    if (!isOpen) {
      setIsAdminVerified(null);
      setAdminVerifyError(null);
      setStatusMessage(null);
      setLightboxUrl(null);
      return;
    }
    let cancelled = false;
    setIsAdminVerified(null);
    setAdminVerifyError(null);
    const verify = async () => {
      try {
        if (!isSupabaseConfigured || !supabase) {
          if (!cancelled) {
            setIsAdminVerified(false);
            setAdminVerifyError('Admin yoxlaması: baza bağlantısı aktiv deyil.');
          }
          return;
        }
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (cancelled) return;
        if (sessionError || !sessionData?.session) {
          const reason = sessionError
            ? `Admin yoxlaması: RPC xətası - sessiya (${sessionError.message})`
            : 'Admin yoxlaması: sessiya yoxdur';
          setIsAdminVerified(false);
          setAdminVerifyError(reason);
          try {
            window.alert(reason);
          } catch {
            // alert fallback UI shown below
          }
          return;
        }
        const { data, error } = await supabase.rpc('is_admin');
        if (cancelled) return;
        if (error) {
          const reason = `Admin yoxlaması: RPC xətası - ${error.message || 'naməlum xəta'}`;
          setIsAdminVerified(false);
          setAdminVerifyError(reason);
          try {
            window.alert(reason);
          } catch {
            // alert fallback UI shown below
          }
          return;
        }
        if (data === true) {
          setIsAdminVerified(true);
          setAdminVerifyError(null);
        } else {
          const reason = `Admin yoxlaması: ${
            data === false ? 'false' : `false (${String(data)})`
          }`;
          setIsAdminVerified(false);
          setAdminVerifyError(reason);
          try {
            window.alert(reason);
          } catch {
            // alert fallback UI shown below
          }
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'naməlum xəta';
          const reason = `Admin yoxlaması: RPC xətası - ${msg}`;
          setIsAdminVerified(false);
          setAdminVerifyError(reason);
          try {
            window.alert(reason);
          } catch {
            // alert fallback UI shown below
          }
        }
      }
    };
    void verify();
    return () => {
      cancelled = true;
    };
  }, [isOpen, currentUser?.id]);

  const fetchOverview = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    try {
      const [uRes, rRes, repRes, roomsRes] = await Promise.all([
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
        supabase
          .from('live_rooms')
          .select('id', { count: 'exact' })
          .limit(20),
      ]);

      setKpi({
        totalUsers:
          !uRes.error && typeof uRes.count === 'number'
            ? uRes.count
            : !uRes.error && Array.isArray(uRes.data)
            ? uRes.data.length
            : null,
        pendingReceipts:
          !rRes.error && typeof rRes.count === 'number'
            ? rRes.count
            : !rRes.error && Array.isArray(rRes.data)
            ? rRes.data.length
            : null,
        openReports:
          !repRes.error && typeof repRes.count === 'number'
            ? repRes.count
            : !repRes.error && Array.isArray(repRes.data)
            ? repRes.data.length
            : null,
        activeRooms:
          !roomsRes.error && typeof roomsRes.count === 'number'
            ? roomsRes.count
            : !roomsRes.error && Array.isArray(roomsRes.data)
            ? roomsRes.data.length
            : null,
      });
    } catch {
      showNote('İcmal məlumatları yüklənərkən xəta oldu.', 'err');
    } finally {
      setLoading(false);
    }
  }, [showNote]);

  const fetchReceipts = useCallback(
    async (status: ReceiptFilter) => {
      if (!isSupabaseConfigured || !supabase) {
        setReceiptsLoaded(true);
        return;
      }
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('payment_receipts')
          .select('*')
          .eq('status', status)
          .order('created_at', { ascending: false })
          .limit(20);

        if (error) {
          setRemoteReceipts([]);
        } else if (Array.isArray(data)) {
          setRemoteReceipts(
            data.map((row: Record<string, unknown>) => ({
              id: String(row.id || ''),
              userId: String(row.user_id || ''),
              userName: String(row.user_name || row.full_name || 'İstifadəçi'),
              userUsername: String(row.user_username || row.username || ''),
              packageCoins: Number(row.package_coins || row.coins || 0),
              amountAzn: Number(row.amount_azn || row.amount || 0),
              method: String(row.method || 'Kartdan-Karta'),
              transactionId: String(row.transaction_id || row.reference || '—'),
              receiptUrl: String(row.receipt_url || row.image_url || ''),
              status: normalizeReceiptStatus(row.status),
              reason: String(row.reject_reason || row.reason || row.sender_note || ''),
              createdAt: formatDateShort(row.created_at),
            }))
          );
        }
        setReceiptsLoaded(true);
      } catch {
        setRemoteReceipts([]);
        setReceiptsLoaded(true);
        showNote('Çeklər yüklənərkən xəta oldu.', 'err');
      } finally {
        setLoading(false);
      }
    },
    [showNote]
  );

  const fetchReports = useCallback(
    async (status: ReportFilter) => {
      if (!isSupabaseConfigured || !supabase) {
        setReportsLoaded(true);
        return;
      }
      setLoading(true);
      try {
        let query = supabase
          .from('user_reports')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20);

        if (status === 'open') {
          query = query.eq('status', 'open');
        } else {
          query = query.in('status', ['resolved', 'dismissed']);
        }

        const { data, error } = await query;
        if (error) {
          setRemoteReports([]);
        } else if (Array.isArray(data)) {
          setRemoteReports(
            data.map((row: Record<string, unknown>) => ({
              id: String(row.id || ''),
              reportedUserId: String(row.reported_user_id || ''),
              reportedUserName: String(row.reported_user_name || 'İstifadəçi'),
              reportedUserUsername: String(row.reported_user_username || ''),
              reporterName: String(row.reporter_name || 'İstifadəçi'),
              reason: String(row.reason || 'Digər'),
              details: String(row.details || ''),
              status: normalizeReportStatus(row.status),
              rawStatus: String(row.status || status),
              createdAt: formatDateShort(row.created_at),
            }))
          );
        }
        setReportsLoaded(true);
      } catch {
        setRemoteReports([]);
        setReportsLoaded(true);
        showNote('Şikayətlər yüklənərkən xəta oldu.', 'err');
      } finally {
        setLoading(false);
      }
    },
    [showNote]
  );

  const handleSearchUsers = useCallback(async () => {
    const q = userSearchInput.trim();
    if (!q) {
      setSearchedUsers([]);
      setUsersSearchExecuted(true);
      return;
    }
    setLoading(true);
    setUsersSearchExecuted(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const clean = q.replace(/[%_,()]/g, '');
        const { data, error } = await supabase
          .from('profiles')
          .select('id,full_name,username,avatar_url,country_flag,coins,silver_coins,diamonds,is_banned,role')
          .or(`full_name.ilike.%${clean}%,username.ilike.%${clean}%,id.eq.${clean}`)
          .limit(20);

        if (!error && Array.isArray(data)) {
          setSearchedUsers(
            data.map((row: Record<string, unknown>) => ({
              id: String(row.id || ''),
              fullName: String(row.full_name || 'İstifadəçi'),
              username: String(row.username || ''),
              avatarUrl: String(row.avatar_url || ASSETS.vipAvatar),
              countryFlag: String(row.country_flag || '🇦🇿'),
              coins: Number(row.coins || 0),
              silverCoins: Number(row.silver_coins || 0),
              diamonds: Number(row.diamonds || 0),
              isBanned: Boolean(row.is_banned),
              role: String(row.role || 'user'),
            }))
          );
          return;
        }
      }

      const lower = q.toLowerCase();
      setSearchedUsers(
        users
          .filter(
            (u) =>
              u.id.toLowerCase().includes(lower) ||
              u.fullName.toLowerCase().includes(lower) ||
              u.username.toLowerCase().includes(lower)
          )
          .slice(0, 20)
          .map((u) => ({
            id: u.id,
            fullName: u.fullName,
            username: u.username,
            avatarUrl: u.avatarUrl || ASSETS.vipAvatar,
            countryFlag: u.countryFlag || '🇦🇿',
            coins: u.coins || 0,
            silverCoins: u.silverCoins || 0,
            diamonds: u.diamonds || 0,
            isBanned: Boolean(u.isBanned),
            role: u.role || 'user',
          }))
      );
    } catch {
      setSearchedUsers([]);
      showNote('İstifadəçi axtarışında xəta oldu.', 'err');
    } finally {
      setLoading(false);
    }
  }, [userSearchInput, users, showNote]);

  const fetchAuditLogs = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setAuditLoaded(true);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) {
        setAuditLogs([]);
      } else if (Array.isArray(data)) {
        setAuditLogs(
          data.map((row: Record<string, unknown>) => ({
            id: String(row.id || ''),
            action: String(row.action || row.event_type || 'Əməliyyat'),
            targetId: String(row.target_id || row.entity_id || '—'),
            note: String(row.note || row.reason || row.details || ''),
            createdAt: formatDateShort(row.created_at),
          }))
        );
      }
      setAuditLoaded(true);
    } catch {
      setAuditLogs([]);
      setAuditLoaded(true);
      showNote('Tarixçə yüklənərkən xəta oldu.', 'err');
    } finally {
      setLoading(false);
    }
  }, [showNote]);

  // Fetch strictly when panel is verified open and tab/filter changes (NO setInterval!)
  useEffect(() => {
    if (!isOpen || isAdminVerified !== true) return;
    if (tab === 'overview') {
      void fetchOverview();
    } else if (tab === 'receipts') {
      void fetchReceipts(receiptFilter);
    } else if (tab === 'reports') {
      void fetchReports(reportFilter);
    } else if (tab === 'audit') {
      void fetchAuditLogs();
    }
  }, [
    isOpen,
    isAdminVerified,
    tab,
    receiptFilter,
    reportFilter,
    fetchOverview,
    fetchReceipts,
    fetchReports,
    fetchAuditLogs,
  ]);

  const handleManualRefresh = () => {
    setStatusMessage(null);
    if (tab === 'overview') {
      void fetchOverview();
    } else if (tab === 'receipts') {
      void fetchReceipts(receiptFilter);
    } else if (tab === 'reports') {
      void fetchReports(reportFilter);
    } else if (tab === 'users') {
      if (userSearchInput.trim()) void handleSearchUsers();
    } else if (tab === 'audit') {
      void fetchAuditLogs();
    }
  };

  const handleApproveReceipt = async (receiptId: string) => {
    setBusyId(`approve_${receiptId}`);
    setStatusMessage(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('approve_payment_receipt', {
          p_receipt_id: receiptId,
        });
        if (error) {
          showNote(error.message || 'Çek təsdiqlənmədi.', 'err');
        } else {
          showNote('Çek təsdiqləndi və sikkələr yükləndi.');
        }
      }
      onApprovePaymentOrder(receiptId);
      void fetchReceipts(receiptFilter);
      void fetchOverview();
    } catch {
      showNote('Çek təsdiqlənərkən xəta oldu.', 'err');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectReceipt = async (receiptId: string) => {
    const reason = (rejectReasons[receiptId] || '').trim() || 'Admin tərəfindən rədd edildi';
    setBusyId(`reject_${receiptId}`);
    setStatusMessage(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('reject_payment_receipt', {
          p_receipt_id: receiptId,
          p_reason: reason,
        });
        if (error) {
          showNote(error.message || 'Çek rədd edilmədi.', 'err');
        } else {
          showNote('Çek rədd edildi.');
        }
      }
      onRejectPaymentOrder(receiptId);
      setRejectReasons((prev) => {
        const next = { ...prev };
        delete next[receiptId];
        return next;
      });
      void fetchReceipts(receiptFilter);
      void fetchOverview();
    } catch {
      showNote('Çek rədd edilərkən xəta oldu.', 'err');
    } finally {
      setBusyId(null);
    }
  };

  const handleResolveReport = async (
    reportId: string,
    nextStatus: 'resolved' | 'dismissed'
  ) => {
    setBusyId(`rep_${reportId}`);
    setStatusMessage(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('resolve_report', {
          p_report_id: reportId,
          p_status: nextStatus,
        });
        if (error) {
          showNote(error.message || 'Şikayət yenilənmədi.', 'err');
        } else {
          showNote(
            nextStatus === 'resolved'
              ? 'Şikayət həll edildi.'
              : 'Şikayət əsassız kimi bağlandı.'
          );
        }
      }
      onResolveUserReport?.(reportId);
      void fetchReports(reportFilter);
      void fetchOverview();
    } catch {
      showNote('Şikayət yenilənərkən xəta oldu.', 'err');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBanUser = async (
    targetUserId: string,
    currentlyBanned: boolean,
    reportId?: string
  ) => {
    setBusyId(`ban_${targetUserId}`);
    setStatusMessage(null);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.rpc('toggle_user_ban', {
          p_user_id: targetUserId,
        });
        if (error) {
          showNote(error.message || 'Ban əməliyyatı alınmadı.', 'err');
        } else {
          showNote(currentlyBanned ? 'İstifadəçinin banı açıldı.' : 'İstifadəçi banlandı.');
        }
      }
      setSearchedUsers((prev) =>
        prev.map((u) => (u.id === targetUserId ? { ...u, isBanned: !currentlyBanned } : u))
      );
      if (!currentlyBanned && reportId && onBanReportedUser) {
        onBanReportedUser(targetUserId, reportId);
      } else {
        onToggleBan(targetUserId);
      }
    } catch {
      showNote('Ban əməliyyatı zamanı xəta oldu.', 'err');
    } finally {
      setBusyId(null);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  // Strictly block admin panel content unless public.is_admin() returned true
  if (isAdminVerified === null) {
    return createPortal(
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 2147483647, overflowY: 'auto' }}
        className="bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xs rounded-2xl border border-amber-400/35 bg-[#160D2B]/95 p-5 text-center space-y-2 shadow-2xl"
        >
          <RefreshCw className="w-6 h-6 text-amber-300 animate-spin mx-auto" />
          <p className="text-sm font-bold text-white">Admin icazəsi yoxlanılır...</p>
        </div>
      </div>,
      document.body
    );
  }

  if (isAdminVerified === false) {
    return createPortal(
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 2147483647, overflowY: 'auto' }}
        className="bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          role="alert"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-2xl border border-rose-400/45 bg-[#1A0D2B]/95 p-5 space-y-3 shadow-2xl"
        >
          <div className="flex items-start gap-2.5">
            <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <h3 className="text-sm font-extrabold text-white">Admin paneli açılmadı</h3>
              <p className="text-xs text-rose-200 break-words">
                {adminVerifyError || 'Admin yoxlaması: false'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[38px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-extrabold text-white cursor-pointer"
          >
            Bağla
          </button>
        </div>
      </div>,
      document.body
    );
  }

  const fallbackReceipts: RemoteReceiptRow[] = paymentRequests
    .map((o) => ({
      id: o.id,
      userId: o.userId || '',
      userName: o.userName || 'İstifadəçi',
      userUsername: o.userUsername || '',
      packageCoins: o.packageCoins || 0,
      amountAzn: o.amountAzn || 0,
      method: o.method === 'm10' ? 'm10' : 'Kartdan-Karta',
      transactionId: o.transactionId || '—',
      receiptUrl: o.receiptUrl || '',
      status: normalizeReceiptStatus(o.status),
      reason: o.senderNote || '',
      createdAt: o.createdAt || '—',
    }))
    .filter((r) => r.status === receiptFilter)
    .slice(0, 20);

  const visibleReceipts = receiptsLoaded
    ? remoteReceipts.length > 0
      ? remoteReceipts
      : fallbackReceipts
    : fallbackReceipts;

  const fallbackReports: RemoteReportRow[] = userReports
    .map((r) => ({
      id: r.id,
      reportedUserId: r.reportedUserId,
      reportedUserName: r.reportedUserName,
      reportedUserUsername: r.reportedUserUsername || '',
      reporterName: r.reporterName,
      reason: r.reason,
      details: r.details || '',
      status: normalizeReportStatus(r.status),
      rawStatus: r.status,
      createdAt: r.createdAt,
    }))
    .filter((r) => r.status === reportFilter)
    .slice(0, 20);

  const visibleReports = reportsLoaded
    ? remoteReports.length > 0
      ? remoteReports
      : fallbackReports
    : fallbackReports;

  const totalUsersDisplay = kpi.totalUsers ?? users.length;
  const pendingReceiptsDisplay =
    kpi.pendingReceipts ?? paymentRequests.filter((r) => r.status === 'Gözləmədə').length;
  const openReportsDisplay =
    kpi.openReports ?? userReports.filter((r) => r.status === 'Açıq').length;
  const activeRoomsDisplay = kpi.activeRooms ?? voiceRooms.length + liveStreams.length;

  const platformShareCoins = Math.round((totalGiftCoinsVolume || 0) * 0.6);
  const creatorShareCoins = Math.max(0, (totalGiftCoinsVolume || 0) - platformShareCoins);

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'İcmal', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    {
      id: 'receipts',
      label: 'Çeklər',
      icon: <Receipt className="w-3.5 h-3.5" />,
      badge: pendingReceiptsDisplay > 0 ? pendingReceiptsDisplay : undefined,
    },
    {
      id: 'reports',
      label: 'Şikayətlər',
      icon: <Flag className="w-3.5 h-3.5" />,
      badge: openReportsDisplay > 0 ? openReportsDisplay : undefined,
    },
    { id: 'users', label: 'İstifadəçilər', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'audit', label: 'Tarixçə', icon: <History className="w-3.5 h-3.5" /> },
  ];

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 2147483647, overflowY: 'auto' }}
      className="bg-black/80 backdrop-blur-md flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-3xl h-[92dvh] md:h-[88dvh] rounded-t-3xl md:rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#1A0F33]/96 via-[#100A22]/96 to-[#090612]/98 backdrop-blur-xl flex flex-col overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.75)]"
      >
        {/* Header */}
        <header className="px-4 py-3.5 border-b border-amber-400/20 bg-white/[0.03] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-400 to-purple-600 text-slate-950 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                  PulTok İdarəetmə Mərkəzi
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-[10px] font-extrabold shrink-0">
                  <Lock className="w-2.5 h-2.5" />
                  <span>Gizli Admin</span>
                </span>
              </div>
              <p className="text-[11px] text-purple-200/75 font-semibold truncate">
                <ShieldCheck className="w-3 h-3 inline mr-1 text-emerald-400" />
                public.is_admin() təsdiqləndi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loading}
              className="min-h-[38px] px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-amber-400/30 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Yenilə</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="min-w-[38px] min-h-[38px] rounded-xl text-purple-200/70 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable 5-Tab Bar */}
        <nav className="px-3 sm:px-4 py-2.5 border-b border-white/10 bg-black/25 shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 min-w-max sm:grid sm:grid-cols-5 sm:min-w-0">
            {tabs.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setStatusMessage(null);
                    setTab(item.id);
                  }}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-lg shadow-amber-500/20'
                      : 'bg-white/[0.05] text-purple-100/80 hover:bg-white/[0.1] border border-white/10'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center tabular-nums ${
                        active ? 'bg-slate-950 text-amber-300' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Inline Status Banner */}
        {statusMessage && (
          <div
            role="status"
            className={`mx-4 mt-3 px-3.5 py-2 rounded-xl border text-xs font-bold shrink-0 ${
              statusMessage.tone === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 pb-[max(24px,env(safe-area-inset-bottom))] space-y-4">
          {/* TAB 1: İcmal */}
          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl border border-purple-300/20 bg-white/[0.05] backdrop-blur-md p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-purple-200/75 text-[11px] font-bold">
                    <span>İstifadəçilər</span>
                    <Users className="w-4 h-4 text-purple-300" />
                  </div>
                  <p className="text-2xl font-black text-white font-mono-num">
                    {totalUsersDisplay}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-400/30 bg-amber-400/[0.08] backdrop-blur-md p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-amber-200 text-[11px] font-bold">
                    <span>Gözləyən çeklər</span>
                    <Receipt className="w-4 h-4 text-amber-300" />
                  </div>
                  <p className="text-2xl font-black text-amber-200 font-mono-num">
                    {pendingReceiptsDisplay}
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-400/30 bg-rose-500/[0.08] backdrop-blur-md p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-rose-200 text-[11px] font-bold">
                    <span>Açıq şikayətlər</span>
                    <Flag className="w-4 h-4 text-rose-300" />
                  </div>
                  <p className="text-2xl font-black text-rose-200 font-mono-num">
                    {openReportsDisplay}
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.08] backdrop-blur-md p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-emerald-200 text-[11px] font-bold">
                    <span>Aktiv otaqlar</span>
                    <Radio className="w-4 h-4 text-emerald-300" />
                  </div>
                  <p className="text-2xl font-black text-emerald-200 font-mono-num">
                    {activeRoomsDisplay}
                  </p>
                </div>
              </div>

              {/* 60% / 40% Revenue Split Summary */}
              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-purple-900/40 via-[#140D2A]/80 to-amber-950/30 backdrop-blur-md p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs sm:text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-300" />
                    <span>60% Platforma / 40% Yaradıcı Bölgüsü</span>
                  </h3>
                  <span className="text-[11px] font-bold text-purple-200/80 font-mono-num">
                    {totalGiftsSentCount} hədiyyə · {totalGiftCoinsVolume} sikkə
                  </span>
                </div>

                <div className="h-3.5 w-full rounded-full overflow-hidden bg-black/50 border border-white/10 flex">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-300"
                    style={{ width: '60%' }}
                  />
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400"
                    style={{ width: '40%' }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-amber-400/25 bg-black/30 p-3">
                    <p className="text-[11px] font-bold text-amber-300">Platforma payı (60%)</p>
                    <p className="text-lg font-black text-white font-mono-num mt-0.5">
                      {platformShareCoins} <span className="text-xs text-amber-300">sikkə</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-purple-400/25 bg-black/30 p-3">
                    <p className="text-[11px] font-bold text-purple-300">Yaradıcı payı (40%)</p>
                    <p className="text-lg font-black text-white font-mono-num mt-0.5">
                      {creatorShareCoins} <span className="text-xs text-purple-300">sikkə</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Çeklər */}
          {tab === 'receipts' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['pending', 'approved', 'rejected'] as ReceiptFilter[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReceiptFilter(st)}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer border transition ${
                      receiptFilter === st
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-white/[0.05] text-purple-100/80 border-white/10 hover:bg-white/[0.1]'
                    }`}
                  >
                    {st === 'pending'
                      ? 'Gözləyən (pending)'
                      : st === 'approved'
                      ? 'Təsdiqlənmiş (approved)'
                      : 'Rədd edilmiş (rejected)'}
                  </button>
                ))}
              </div>

              {visibleReceipts.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center space-y-1.5">
                  <Receipt className="w-7 h-7 text-amber-300/60 mx-auto" />
                  <p className="text-sm font-bold text-white">Bu filtrdə çek yoxdur</p>
                  <p className="text-xs text-purple-200/65">
                    Başqa status seçin və ya yuxarıdan «Yenilə» düyməsini basın.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleReceipts.map((order) => (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-3.5 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        {order.receiptUrl && (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(order.receiptUrl)}
                            className="shrink-0 rounded-xl overflow-hidden border border-amber-400/40 hover:border-amber-300 cursor-pointer"
                            title="Tam ekran böyüt"
                          >
                            <img
                              src={order.receiptUrl}
                              alt="Ödəniş çeki"
                              className="w-16 h-16 object-cover"
                            />
                          </button>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {order.userName}
                              {order.userUsername ? ` (@${order.userUsername})` : ''}
                            </p>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                                order.status === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : order.status === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-amber-400/20 text-amber-200'
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>
                          <p className="text-xs text-amber-300 font-bold font-mono-num">
                            +{order.packageCoins} Sikkə · {order.amountAzn} AZN · {order.method}
                          </p>
                          <p className="text-[11px] text-purple-200/70 font-mono-num break-all">
                            Ref: {order.transactionId} · {order.createdAt}
                          </p>
                          {order.reason && (
                            <p className="text-[11px] text-purple-100/80 pt-0.5">
                              Qeyd: {order.reason}
                            </p>
                          )}
                        </div>
                      </div>

                      {order.status === 'pending' && (
                        <div className="space-y-2 pt-1 border-t border-white/10">
                          <input
                            type="text"
                            value={rejectReasons[order.id] || ''}
                            onChange={(e) =>
                              setRejectReasons((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            placeholder="Rədd etmə səbəbi (istəyə bağlı)..."
                            className="w-full min-h-[36px] rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-white placeholder:text-purple-200/45 focus:border-amber-400 focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === `approve_${order.id}`}
                              onClick={() => void handleApproveReceipt(order.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Təsdiqlə</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `reject_${order.id}`}
                              onClick={() => void handleRejectReceipt(order.id)}
                              className="min-h-[38px] px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 disabled:opacity-50 border border-rose-400/45 text-rose-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Rədd et</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Şikayətlər */}
          {tab === 'reports' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['open', 'resolved'] as ReportFilter[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReportFilter(st)}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer border transition ${
                      reportFilter === st
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-white/[0.05] text-purple-100/80 border-white/10 hover:bg-white/[0.1]'
                    }`}
                  >
                    {st === 'open' ? 'Açıq (open)' : 'Bağlanmış (resolved)'}
                  </button>
                ))}
              </div>

              {visibleReports.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center space-y-1.5">
                  <Flag className="w-7 h-7 text-rose-300/60 mx-auto" />
                  <p className="text-sm font-bold text-white">Bu filtrdə şikayət yoxdur</p>
                  <p className="text-xs text-purple-200/65">
                    Hazırda baxılmalı qeyd tapılmadı.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleReports.map((rep) => {
                    const matched = users.find((u) => u.id === rep.reportedUserId);
                    const isBanned = Boolean(matched?.isBanned);
                    return (
                      <div
                        key={rep.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-3.5 space-y-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-white">
                                {matched?.fullName || rep.reportedUserName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[10px] font-extrabold">
                                {rep.reason}
                              </span>
                              {isBanned && (
                                <span className="px-1.5 py-0.5 rounded bg-red-600/35 text-red-100 text-[10px] font-extrabold">
                                  BANLI
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-purple-200/70">
                              ID: {rep.reportedUserId} · Şikayətçi: {rep.reporterName} ·{' '}
                              {rep.createdAt}
                            </p>
                            {rep.details && (
                              <p className="text-[11px] text-purple-100/85">{rep.details}</p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                              rep.status === 'resolved'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-400/20 text-amber-200'
                            }`}
                          >
                            {rep.rawStatus}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                          {rep.status === 'open' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === `rep_${rep.id}`}
                                onClick={() => void handleResolveReport(rep.id, 'resolved')}
                                className="min-h-[36px] px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Həll edildi</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === `rep_${rep.id}`}
                                onClick={() => void handleResolveReport(rep.id, 'dismissed')}
                                className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-50 border border-white/15 text-purple-100 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Əsassız</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            disabled={busyId === `ban_${rep.reportedUserId}`}
                            onClick={() =>
                              void handleToggleBanUser(rep.reportedUserId, isBanned, rep.id)
                            }
                            className={`min-h-[36px] px-3 rounded-xl disabled:opacity-50 border text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                              isBanned
                                ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/40 text-emerald-200'
                                : 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-400/45 text-rose-200'
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>{isBanned ? 'Unban' : 'Ban'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: İstifadəçilər (queries strictly on "Axtar" button click with .limit(20)) */}
          {tab === 'users' && (
            <div className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSearchUsers();
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-purple-300/60 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearchInput}
                    onChange={(e) => setUserSearchInput(e.target.value)}
                    placeholder="Ad, username və ya ID yazın..."
                    className="w-full min-h-[42px] rounded-xl border border-white/15 bg-black/40 pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-purple-200/45 focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black cursor-pointer shrink-0 disabled:opacity-60"
                >
                  Axtar
                </button>
              </form>

              {!usersSearchExecuted ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center space-y-1.5">
                  <Search className="w-7 h-7 text-amber-300/60 mx-auto" />
                  <p className="text-sm font-bold text-white">İstifadəçi axtarışı</p>
                  <p className="text-xs text-purple-200/65">
                    Egress qoruması üçün sorğu yalnız «Axtar» düyməsinə basanda (.limit(20)) göndərilir.
                  </p>
                </div>
              ) : searchedUsers.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center space-y-1.5">
                  <Users className="w-7 h-7 text-purple-300/60 mx-auto" />
                  <p className="text-sm font-bold text-white">İstifadəçi tapılmadı</p>
                  <p className="text-xs text-purple-200/65">
                    Ad və ya ID-ni dəqiqləşdirib yenidən axtarın.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {searchedUsers.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={u.avatarUrl || ASSETS.vipAvatar}
                          alt={u.fullName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-amber-400/35 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm">{u.countryFlag}</span>
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {u.fullName}
                            </p>
                            {u.isBanned && (
                              <span className="px-1.5 py-0.5 rounded bg-red-600/35 text-red-100 text-[10px] font-extrabold">
                                BANLI
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-purple-200/70 truncate font-mono-num">
                            @{u.username || u.id.slice(0, 8)} · 🪙 {u.coins} · 🥈 {u.silverCoins} · 💎{' '}
                            {u.diamonds}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === `ban_${u.id}`}
                        onClick={() => void handleToggleBanUser(u.id, u.isBanned)}
                        className={`min-h-[36px] px-3 rounded-xl disabled:opacity-50 border text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                          u.isBanned
                            ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400/40 text-emerald-200'
                            : 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-400/45 text-rose-200'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>{u.isBanned ? 'Unban' : 'Ban'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Tarixçə (admin_audit_logs, last 20 entries) */}
          {tab === 'audit' && (
            <div className="space-y-2.5">
              {auditLoaded && auditLogs.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center space-y-1.5">
                  <History className="w-7 h-7 text-amber-300/60 mx-auto" />
                  <p className="text-sm font-bold text-white">Hələ tarixçə qeydi yoxdur</p>
                  <p className="text-xs text-purple-200/65">
                    Admin əməliyyatları burada (son 20 qeyd) göstəriləcək.
                  </p>
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-md p-3.5 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-amber-300 truncate">{log.action}</span>
                      <span className="text-[11px] text-purple-200/65 font-mono-num shrink-0">
                        {log.createdAt}
                      </span>
                    </div>
                    <p className="text-[11px] text-purple-100/80 font-mono-num break-all">
                      Hədəf ID: {log.targetId}
                    </p>
                    {log.note && <p className="text-[11px] text-slate-300">{log.note}</p>}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Receipt Lightbox */}
      {lightboxUrl && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 2147483647 }}
          className="bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Bağla"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Ödəniş çeki böyük görüntü"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88dvh] rounded-2xl object-contain border border-amber-400/40 shadow-2xl"
          />
        </div>
      )}
    </div>,
    document.body
  );
};
