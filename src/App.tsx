import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthModal } from './components/AuthModal';
import { CallModal } from './components/CallModal';
import { CreatorStudioModal, type CreatorStudioTab } from './components/CreatorStudioModal';
import { DiscoverView } from './components/DiscoverView';
import { EditProfileModal } from './components/EditProfileModal';
import { GameHallView } from './components/GameHallView';
import { GiftCelebrationOverlay } from './components/GiftCelebrationOverlay';
import { IncomingCallOverlay } from './components/IncomingCallOverlay';
import { LeaderboardView } from './components/LeaderboardView';
import { LegalModal } from './components/LegalModal';
import { MessagesModal } from './components/MessagesModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PublicProfileModal } from './components/PublicProfileModal';
import { PushPermissionBanner } from './components/PushPermissionBanner';
import { RecommendationsView } from './components/RecommendationsView';
import { RoomsView } from './components/RoomsView';
import { TasksView } from './components/TasksView';
import { TopNav } from './components/TopNav';
import { VipProfileView } from './components/VipProfileView';
import { WalletModal } from './components/WalletModal';
import {
  CALL_RATES,
  COINS_PER_AZN,
  GIFT_CATALOG,
  GUEST_PROFILE,
  IMAGES,
  INITIAL_ADSENSE_CONFIG,
  INITIAL_AFFILIATE_PRODUCTS,
  INITIAL_APK_CONFIG,
  INITIAL_DIRECT_MESSAGES,
  INITIAL_FOLLOWER_IDS,
  INITIAL_FOLLOWING_IDS,
  INITIAL_GIFT_LOGS,
  INITIAL_LIVE_ROOMS,
  INITIAL_NATIVE_SPONSOR_CONFIG,
  INITIAL_NOTIFICATIONS,
  INITIAL_NOTIFICATION_PREFS,
  INITIAL_PAYMENT_SETTINGS,
  INITIAL_PLATFORM_USERS,
  INITIAL_POSTS,
  INITIAL_POST_REPORTS,
  INITIAL_PUBLIC_STORIES,
  INITIAL_SUPPORT_MESSAGES,
  INITIAL_TRANSACTIONS,
  INITIAL_YOUTUBE_TASKS,
  INITIAL_ZEGOCLOUD_CONFIG,
  LOCKED_MESSAGE_MEDIA_COST,
  MIN_WITHDRAWAL_COINS,
  SITE_COMMISSION_RATE,
  VIP_MEMBERSHIP_COST,
  VIP_MEMBERSHIP_DAYS,
} from './data/mockData';
import { isApkWebView } from './lib/environment';
import {
  hasBlockedContentInFields,
  MODERATION_BLOCKED_NOTICE,
} from './lib/contentModeration';
import {
  ADMINS_SEAL_STORAGE_KEY,
  attemptFrameBust,
  checkSecurityRateLimit,
  enableAntiInspectGuard,
  hasMaliciousCodeInFields,
  isUnauthorizedIframe,
  PROFILE_SEAL_STORAGE_KEY,
  sanitizeUserText,
  SECURITY_TAMPER_NOTICE,
  SECURITY_XSS_SQL_NOTICE,
  verifyAdminListSeal,
  verifyProfileSeal,
  writeAdminListSeal,
  writeProfileSeal,
} from './lib/securityShield';
import { playGiftSound, playSoundToggleFeedback } from './lib/giftAudio';
import { soundFX } from './lib/sound';
import {
  createOrGetPushSubscription,
  dispatchDevicePushNotification,
  getBrowserNotificationPermission,
  initOneSignal,
  registerPushServiceWorker,
  showWhatsAppStyleSwNotification,
  type PushPermissionState,
} from './lib/notifications';
import {
  ADMIN_EMAIL,
  ADMIN_USERNAME,
  creditOwnerCoinsInSupabase,
  creditUserCoinsInSupabase,
  deletePostFromSupabase,
  deleteRoomFromSupabase,
  fetchActiveRoomsWithStatusFromSupabase,
  fetchAllProfilesFromSupabase,
  fetchDirectMessagesFromSupabase,
  fetchFreshBalanceAndRoleFromSupabase,
  fetchNotificationsFromSupabase,
  fetchPaymentsFromSupabase,
  fetchPostsFromSupabase,
  fetchProfileByEmailFromSupabase,
  fetchProfileFromSupabase,
  getCurrentSession,
  insertCallToSupabase,
  insertTransactionToSupabase,
  isAdminUser,
  isOwnerUser,
  isOwnerUsername,
  mapSupabaseRowToDirectMessage,
  markMessagesReadInSupabase,
  markNotificationsReadInSupabase,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  supabase,
  syncProfileToSupabase,
  triggerSupabasePushNotification,
  updateCallStatusInSupabase,
  updatePaymentStatusInSupabase,
  updateUserLastSeenInSupabase,
  updateUserRoleByEmailInSupabase,
  updateUserRoleInSupabase,
  updateUserVipInSupabase,
  upsertDirectMessageToSupabase,
  upsertNotificationToSupabase,
  upsertPaymentToSupabase,
  upsertPostToSupabase,
  upsertPushSubscriptionToSupabase,
  upsertRoomToSupabase,
} from './lib/supabase';
import type {
  ActiveCallSession,
  AdSenseConfig,
  AffiliatePlatform,
  AffiliateProduct,
  ApkConfig,
  AppNotification,
  AppTab,
  CallType,
  CoinPackage,
  CoinTransaction,
  CommissionLogItem,
  DirectMessage,
  GiftCelebrationEvent,
  GiftDefinition,
  GiftLogItem,
  GiftType,
  GroupChat,
  IncomingCallInvite,
  LegalModalTopic,
  LiveRoom,
  NativeSponsorConfig,
  NotificationPreferences,
  NotificationType,
  PaymentChannel,
  PaymentMethod,
  PaymentReceiptRequest,
  PaymentRegion,
  PaymentSettingsConfig,
  PkBattleState,
  PostComment,
  PostItem,
  PostReport,
  RoomSeat,
  RoomThemeId,
  RoomType,
  SocialLinks,
  StoryItem,
  StudioFilterId,
  SupportMessage,
  TransactionType,
  UserProfile,
  WithdrawalRequest,
  YouTubeTask,
  YouTubeTaskType,
  ZegoCloudConfig,
} from './types/pultok';

const STORAGE_KEYS = {
  profile: 'pultok_profile_v2',
  posts: 'pultok_posts_v2',
  postReports: 'pultok_post_reports_v1',
  transactions: 'pultok_transactions_v2',
  users: 'pultok_users_v2',
  tasks: 'pultok_tasks_v1',
  completedTasks: 'pultok_completed_tasks_v1',
  adsense: 'pultok_adsense_v1',
  apkConfig: 'pultok_apk_config_v1',
  affiliateProducts: 'pultok_affiliate_products_v1',
  nativeSponsor: 'pultok_native_sponsor_v1',
  notifications: 'pultok_notifications_v1',
  notificationPrefs: 'pultok_notification_prefs_v1',
  directMessages: 'pultok_direct_messages_v1',
  followingIds: 'pultok_following_ids_v1',
  followerIds: 'pultok_follower_ids_v1',
  groupChats: 'pultok_group_chats_v1',
  supportMessages: 'pultok_support_messages_v1',
  giftLogs: 'pultok_gift_logs_v1',
  giftSoundEnabled: 'pultok_gift_sound_enabled_v1',
  stories: 'pultok_public_stories_v1',
  liveRooms: 'pultok_live_rooms_v1',
  readMessageIds: 'pultok_read_message_ids_v1',
  zegoConfig: 'pultok_zego_config_v1',
  platformCommissionCoins: 'pultok_platform_commission_coins_v1',
  commissionLogs: 'pultok_commission_logs_v1',
  paymentSettings: 'pultok_payment_settings_v1',
  paymentRequests: 'pultok_payment_requests_v1',
  usedTransactionIds: 'pultok_used_transaction_ids_v1',
  withdrawalRequests: 'pultok_withdrawal_requests_v1',
  delegatedAdminEmails: 'pultok_delegated_admin_emails_v1',
};

const AUTH_MODE_KEY = 'pultok_auth_mode_v1';
const LOCAL_AUTH_ACCOUNTS_KEY = 'pultok_auth_accounts_v1';
const ADMIN_EXITED_SESSION_KEY = 'pultok_admin_exited_v1';
const POST_REWARD_COINS = 5;
const REFERRAL_REWARD_COINS = 20;

interface LocalAuthRecord {
  userId: string;
  email: string;
  username: string;
  passwordHash: string;
}

async function hashPassword(password: string): Promise<string> {
  try {
    if (window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(password);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  return btoa(unescape(encodeURIComponent(password)));
}

function formatViewsLabel(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return count.toString();
}

function isAdminPath(): boolean {
  try {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    return pathname === '/admin' || window.location.hash === '#/admin';
  } catch {
    return false;
  }
}

function sanitizePublicProfile(u: UserProfile): UserProfile {
  const isChief = isOwnerUser(u.email, u.username);
  if (isChief) {
    const baseBadges = (u.badges || []).filter(Boolean);
    const hasChiefBadge = baseBadges.some((b) => b === 'Baş Admin');
    return {
      ...u,
      role: 'admin',
      badges: hasChiefBadge ? baseBadges : ['Baş Admin', ...baseBadges],
      isSuspended: false,
    };
  }
  const cleanBadges = (u.badges || []).filter(
    (b) => !/(inzibatçı|qurucu|owner|baş admin)/i.test(b)
  );
  const safeBadges =
    cleanBadges.length > 0 ? cleanBadges : ['PulTok Üzvü'];
  const hasAdminBio = /(inzibatçı|təsisçisi|owner)/i.test(u.bio || '');
  return {
    ...u,
    username: u.username === 'izzet_admin' ? 'izzet_baku' : u.username,
    bio: hasAdminBio ? GUEST_PROFILE.bio : u.bio,
    badges: safeBadges,
    isSuspended: false,
  };
}

const LEGACY_MOCK_USER_IDS = new Set([
  'user-tural',
  'user-nigar',
  'user-rashad',
  'user-ayla',
]);
const LEGACY_MOCK_POST_IDS = new Set([
  'post-1',
  'post-2',
  'post-3',
  'post-4',
  'post-5',
  'short-1',
  'short-2',
  'short-3',
  'live-1',
  'live-2',
]);
const LEGACY_MOCK_ROOM_IDS = new Set([
  'room-baku-night',
  'room-royal-palace',
  'room-neon-karaoke',
  'room-romantic-coast',
  'room-quiz-arena',
]);

const ONLINE_WINDOW_MS = 120_000;

function isUserRecentlyOnline(lastSeenIso?: string, nowMs = Date.now()): boolean {
  if (!lastSeenIso) return false;
  const parsed = Date.parse(lastSeenIso);
  if (!Number.isFinite(parsed)) return false;
  return nowMs - parsed <= ONLINE_WINDOW_MS;
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function isSafeMediaUrl(url?: string): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (/^(?:https?:\/\/|\/)/i.test(trimmed)) {
    return !/^(?:javascript|vbscript|data):/i.test(trimmed);
  }
  return /^data:(?:image\/(?:png|jpe?g|webp|gif)|video\/(?:mp4|webm|ogg|quicktime));base64,[a-z0-9+/=\s]+$/i.test(
    trimmed
  );
}

export default function App() {
  const isApkMode = isApkWebView();
  const [isClickjacked] = useState<boolean>(() => isUnauthorizedIframe());
  const tamperDetectedOnBootRef = useRef<boolean>(false);
  const lastCoinMutationAtRef = useRef<number>(0);
  const recentLocalRoomCreatedAtRef = useRef<Record<string, number>>({});
  const explicitlyClosedRoomIdsRef = useRef<Set<string>>(new Set());
  const syncedRemoteRoomIdsRef = useRef<Set<string>>(new Set());
  const lastFollowMutationAtRef = useRef<number>(0);
  const adminRoleMutationUntilRef = useRef<number>(0);
  const togglingAdminIdsRef = useRef<Set<string>>(new Set());

  const mergeRemoteActiveRooms = useCallback(
    (prev: LiveRoom[], remoteRooms: LiveRoom[]): LiveRoom[] => {
      const now = Date.now();
      const map = new Map<string, LiveRoom>();
      for (const r of remoteRooms) {
        if (LEGACY_MOCK_ROOM_IDS.has(r.id) || explicitlyClosedRoomIdsRef.current.has(r.id)) continue;
        syncedRemoteRoomIdsRef.current.add(r.id);
        const localExisting = prev.find((p) => p.id === r.id);
        map.set(r.id, {
          ...r,
          musicUrl: r.musicUrl ?? localExisting?.musicUrl,
          musicTitle: r.musicTitle ?? localExisting?.musicTitle,
          isMusicPlaying:
            r.musicUrl !== undefined ? r.isMusicPlaying : localExisting?.isMusicPlaying,
        });
      }
      for (const l of prev) {
        if (
          LEGACY_MOCK_ROOM_IDS.has(l.id) ||
          explicitlyClosedRoomIdsRef.current.has(l.id) ||
          map.has(l.id)
        ) {
          continue;
        }
        const createdAtMs = recentLocalRoomCreatedAtRef.current[l.id] || 0;
        const wasPreviouslyInDb = syncedRemoteRoomIdsRef.current.has(l.id);
        const isOwnedLocally =
          l.ownerId === profileIdRef.current && profileIdRef.current !== 'guest';
        if (!wasPreviouslyInDb || isOwnedLocally || now - createdAtMs < 20000) {
          map.set(l.id, l);
          if (isOwnedLocally && !wasPreviouslyInDb) {
            void upsertRoomToSupabase(l);
          }
        }
      }
      return Array.from(map.values());
    },
    []
  );

  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('pultok_active_tab');
      if (saved) return saved as AppTab;
    }
    return 'discover';
  });

  useEffect(() => {
    if (activeTab) {
      sessionStorage.setItem('pultok_active_tab', activeTab);
    }
  }, [activeTab]);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authSessionChecked, setAuthSessionChecked] = useState(false);
  const [authMode, setAuthMode] = useState<'guest' | 'authenticated'>(() => {
    const saved = readStorage<string>(AUTH_MODE_KEY, 'guest');
    return saved === 'authenticated' || saved === 'google' ? 'authenticated' : 'guest';
  });

  const [delegatedAdminEmails, setDelegatedAdminEmails] = useState<string[]>(() => {
    const rawList = readStorage<string[]>(STORAGE_KEYS.delegatedAdminEmails, []).map((e) =>
      String(e || '').trim().toLowerCase()
    );
    if (!verifyAdminListSeal(rawList)) {
      tamperDetectedOnBootRef.current = true;
      return [];
    }
    return rawList;
  });

  const [profile, setProfile] = useState<UserProfile>(() => {
    const savedAuthMode = readStorage<string>(AUTH_MODE_KEY, 'guest');
    const isSavedAuthed = savedAuthMode === 'authenticated' || savedAuthMode === 'google';
    const stored = sanitizePublicProfile(readStorage(STORAGE_KEYS.profile, GUEST_PROFILE));
    if (!isSavedAuthed || stored.id === 'demo-user-01' || !stored.email) {
      return GUEST_PROFILE;
    }
    const isChief = isOwnerUser(stored.email, stored.username);
    const sealValid = verifyProfileSeal({
      id: stored.id,
      email: stored.email,
      role: stored.role || 'user',
      coins: stored.coins,
      withdrawableCoins: stored.withdrawableCoins,
    });
    if (!sealValid) {
      tamperDetectedOnBootRef.current = true;
    }
    const storedDelegatedAdmins = readStorage<string[]>(STORAGE_KEYS.delegatedAdminEmails, []).map(
      (e) => String(e || '').trim().toLowerCase()
    );
    const savedDelegated = verifyAdminListSeal(storedDelegatedAdmins) ? storedDelegatedAdmins : [];
    const isDelegated =
      !isChief &&
      sealValid &&
      (stored.role === 'admin' || savedDelegated.includes(stored.email.toLowerCase()));
    return {
      ...stored,
      coins: Number(stored.coins || 0),
      withdrawableCoins: Number(stored.withdrawableCoins || 0),
      diamonds: Number(stored.diamonds ?? stored.withdrawableCoins ?? 0),
      totalCoinsSpent: Number(stored.totalCoinsSpent || 0),
      role: isChief || isDelegated ? 'admin' : 'user',
      badges: isChief
        ? ['Baş Admin', ...stored.badges.filter((b) => b !== 'Baş Admin')]
        : isDelegated
        ? ['Admin', ...stored.badges.filter((b) => b !== 'Admin')]
        : stored.badges.filter((b) => b !== 'Admin' && b !== 'Baş Admin'),
    };
  });
  const [postReports, setPostReports] = useState<PostReport[]>(() =>
    readStorage<PostReport[]>(STORAGE_KEYS.postReports, INITIAL_POST_REPORTS)
  );
  const [posts, setPosts] = useState<PostItem[]>(() => {
    const saved = readStorage<PostItem[]>(STORAGE_KEYS.posts, INITIAL_POSTS);
    return saved
      .filter((p) => !p.isSeed && !LEGACY_MOCK_POST_IDS.has(p.id))
      .map((p) => ({
        ...p,
        isSeed: false,
        authorId: p.authorId || undefined,
        authorName: p.authorName || 'PulTok İstifadəçisi',
        authorUsername: p.authorUsername || 'pultok_user',
        viewCount: typeof p.viewCount === 'number' ? p.viewCount : 1,
        giftsReceivedCoins:
          typeof p.giftsReceivedCoins === 'number' ? p.giftsReceivedCoins : 0,
      }));
  });
  const [giftLogs, setGiftLogs] = useState<GiftLogItem[]>(() =>
    readStorage<GiftLogItem[]>(STORAGE_KEYS.giftLogs, INITIAL_GIFT_LOGS).filter(
      (g) => !LEGACY_MOCK_POST_IDS.has(g.postId) && !LEGACY_MOCK_ROOM_IDS.has(g.postId)
    )
  );
  const [transactions, setTransactions] = useState<CoinTransaction[]>(() => {
    const saved = readStorage<CoinTransaction[]>(STORAGE_KEYS.transactions, INITIAL_TRANSACTIONS);
    return saved.filter(
      (tx) => !['deposit', 'refund', 'spin_cost', 'spin_reward', 'view_reward'].includes(tx.type)
    );
  });
  const [platformUsers, setPlatformUsers] = useState<UserProfile[]>(() => {
    const savedUsers = readStorage<UserProfile[]>(STORAGE_KEYS.users, INITIAL_PLATFORM_USERS);
    const savedDelegated = readStorage<string[]>(STORAGE_KEYS.delegatedAdminEmails, []).map((e) =>
      e.toLowerCase()
    );
    return savedUsers
      .filter(
        (u) => !isOwnerUser(u.email, u.username) && !LEGACY_MOCK_USER_IDS.has(u.id)
      )
      .map((rawUser) => {
        const isDelegated =
          rawUser.role === 'admin' || savedDelegated.includes(rawUser.email.toLowerCase());
        const sanitized = sanitizePublicProfile(rawUser);
        return {
          ...sanitized,
          role: isDelegated ? ('admin' as const) : ('user' as const),
          badges: isDelegated
            ? ['Admin', ...sanitized.badges.filter((b) => b !== 'Admin')]
            : sanitized.badges.filter((b) => b !== 'Admin'),
        };
      });
  });
  const [youtubeTasks, setYoutubeTasks] = useState<YouTubeTask[]>(() =>
    readStorage(STORAGE_KEYS.tasks, INITIAL_YOUTUBE_TASKS)
  );
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.completedTasks, [])
  );
  const [adSenseConfig, setAdSenseConfig] = useState<AdSenseConfig>(() => {
    const saved = readStorage<AdSenseConfig>(STORAGE_KEYS.adsense, INITIAL_ADSENSE_CONFIG);
    if (!saved.publisherId || saved.publisherId === 'ca-pub-0000000000000000') {
      return { ...saved, publisherId: INITIAL_ADSENSE_CONFIG.publisherId };
    }
    return saved;
  });
  const [apkConfig, setApkConfig] = useState<ApkConfig>(() => {
    const stored = readStorage<ApkConfig>(STORAGE_KEYS.apkConfig, INITIAL_APK_CONFIG);
    const legacyUrls = new Set([
      '',
      'https://pultok.com/PulTok.apk',
      'https://pultok.com/PulTok-v2.0.apk',
    ]);
    const migratedUrl = legacyUrls.has((stored.apkUrl || '').trim())
      ? INITIAL_APK_CONFIG.apkUrl
      : stored.apkUrl;
    return {
      ...stored,
      version: stored.version === 'v1.0' ? 'v2.0' : stored.version,
      apkUrl: migratedUrl,
    };
  });
  const [affiliateProducts, setAffiliateProducts] = useState<AffiliateProduct[]>(() =>
    readStorage<AffiliateProduct[]>(STORAGE_KEYS.affiliateProducts, INITIAL_AFFILIATE_PRODUCTS)
  );
  const [nativeSponsorConfig, setNativeSponsorConfig] = useState<NativeSponsorConfig>(() =>
    readStorage<NativeSponsorConfig>(STORAGE_KEYS.nativeSponsor, INITIAL_NATIVE_SPONSOR_CONFIG)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    readStorage<AppNotification[]>(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS).filter(
      (n) => n.id !== 'notif-welcome' && !LEGACY_MOCK_USER_IDS.has(n.actorId)
    )
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() =>
    readStorage<NotificationPreferences>(
      STORAGE_KEYS.notificationPrefs,
      INITIAL_NOTIFICATION_PREFS
    )
  );
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>(() =>
    readStorage<DirectMessage[]>(STORAGE_KEYS.directMessages, INITIAL_DIRECT_MESSAGES).filter(
      (m) =>
        !LEGACY_MOCK_USER_IDS.has(m.senderId) &&
        !LEGACY_MOCK_USER_IDS.has(m.receiverId)
    )
  );
  const [followingIds, setFollowingIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.followingIds, INITIAL_FOLLOWING_IDS).filter(
      (id) => !LEGACY_MOCK_USER_IDS.has(id)
    )
  );
  const [followerIds, setFollowerIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.followerIds, INITIAL_FOLLOWER_IDS).filter(
      (id) => !LEGACY_MOCK_USER_IDS.has(id)
    )
  );
  const [groupChats, setGroupChats] = useState<GroupChat[]>(() =>
    readStorage<GroupChat[]>(STORAGE_KEYS.groupChats, [])
  );
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>(() =>
    readStorage<SupportMessage[]>(STORAGE_KEYS.supportMessages, INITIAL_SUPPORT_MESSAGES)
  );
  const [giftSoundEnabled, setGiftSoundEnabled] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.giftSoundEnabled, true)
  );
  const [stories, setStories] = useState<StoryItem[]>(() =>
    readStorage<StoryItem[]>(STORAGE_KEYS.stories, INITIAL_PUBLIC_STORIES).filter(
      (s) => !LEGACY_MOCK_USER_IDS.has(s.authorId)
    )
  );
  const [liveRooms, setLiveRooms] = useState<LiveRoom[]>(() =>
    readStorage<LiveRoom[]>(STORAGE_KEYS.liveRooms, INITIAL_LIVE_ROOMS).filter(
      (r) => !LEGACY_MOCK_ROOM_IDS.has(r.id) && !LEGACY_MOCK_USER_IDS.has(r.ownerId)
    )
  );
  const [zegoConfig, setZegoConfig] = useState<ZegoCloudConfig>(() => {
    const saved = readStorage<ZegoCloudConfig>(STORAGE_KEYS.zegoConfig, INITIAL_ZEGOCLOUD_CONFIG);
    return {
      appId: saved.appId?.trim() || INITIAL_ZEGOCLOUD_CONFIG.appId,
      serverSecret: saved.serverSecret?.trim() || INITIAL_ZEGOCLOUD_CONFIG.serverSecret,
      enabled: typeof saved.enabled === 'boolean' ? saved.enabled : true,
    };
  });
  const [platformCommissionCoins, setPlatformCommissionCoins] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.platformCommissionCoins, 0)
  );
  const [commissionLogs, setCommissionLogs] = useState<CommissionLogItem[]>(() =>
    readStorage<CommissionLogItem[]>(STORAGE_KEYS.commissionLogs, [])
  );
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettingsConfig>(() =>
    readStorage<PaymentSettingsConfig>(STORAGE_KEYS.paymentSettings, INITIAL_PAYMENT_SETTINGS)
  );
  const [paymentRequests, setPaymentRequests] = useState<PaymentReceiptRequest[]>(() =>
    readStorage<PaymentReceiptRequest[]>(STORAGE_KEYS.paymentRequests, [])
  );
  const [usedTransactionIds, setUsedTransactionIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.usedTransactionIds, [])
  );
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>(() =>
    readStorage<WithdrawalRequest[]>(STORAGE_KEYS.withdrawalRequests, [])
  );

  const [walletModalState, setWalletModalState] = useState<{
    isOpen: boolean;
    tab: 'buy' | 'withdraw';
  }>({ isOpen: false, tab: 'buy' });
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallInvite | null>(null);
  const [selectedPublicProfileUser, setSelectedPublicProfileUser] =
    useState<UserProfile | null>(null);
  const [presenceOnlineIds, setPresenceOnlineIds] = useState<string[]>([]);

  const [pendingLiveRoomId, setPendingLiveRoomId] = useState<string | null>(null);
  const globalSyncChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lastHeartbeatTimeRef = useRef<number>(0);
  const fetchedRef = useRef(false);
  const broadcastTabSyncRef = useRef<BroadcastChannel | null>(null);
  const clientInstanceIdRef = useRef<string>(
    `tab-${Math.random().toString(36).slice(2, 9)}`
  );
  const coinsRef = useRef<number>(profile.coins);
  const profileIdRef = useRef<string>(profile.id);
  const profileEmailRef = useRef<string>(profile.email);
  const activeCallRef = useRef<ActiveCallSession | null>(activeCall);
  const incomingCallRef = useRef<IncomingCallInvite | null>(incomingCall);
  const presenceOnlineIdsRef = useRef<string[]>(presenceOnlineIds);
  const isAdminRef = useRef<boolean>(false);
  const trustedProfileSnapshotRef = useRef<UserProfile>(profile);
  const trustedDelegatedAdminsRef = useRef<string[]>(delegatedAdminEmails);
  const pushAppNotificationRef = useRef<
    ((payload: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void) | null
  >(null);
  const callAutoAnswerTimerRef = useRef<number | null>(null);
  const remoteRingAckRef = useRef<boolean>(false);
  const footerClickTimestampsRef = useRef<number[]>([]);
  const hasExitedAdminRef = useRef<boolean>(
    (() => {
      try {
        return window.sessionStorage.getItem(ADMIN_EXITED_SESSION_KEY) === '1';
      } catch {
        return false;
      }
    })()
  );

  const platformUsersRef = useRef<UserProfile[]>(platformUsers);
  const refreshProfilesRef = useRef<((notify?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    presenceOnlineIdsRef.current = presenceOnlineIds;
  }, [presenceOnlineIds]);

  useEffect(() => {
    coinsRef.current = profile.coins;
    profileIdRef.current = profile.id;
    profileEmailRef.current = profile.email;
    trustedProfileSnapshotRef.current = profile;
  }, [profile]);

  useEffect(() => {
    platformUsersRef.current = platformUsers;
  }, [platformUsers]);

  useEffect(() => {
    trustedDelegatedAdminsRef.current = delegatedAdminEmails;
  }, [delegatedAdminEmails]);

  const [paidRoomIds, setPaidRoomIds] = useState<string[]>([]);
  const [readMessageIds, setReadMessageIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.readMessageIds, [])
  );
  const [pushPermission, setPushPermission] = useState<PushPermissionState>(() =>
    getBrowserNotificationPermission()
  );
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);
  const [pushBannerDismissed, setPushBannerDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('pultok_push_prompt_dismissed_v1') === '1';
    } catch {
      return false;
    }
  });
  const handledPushDeepLinkRef = useRef(false);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(() => {
    try {
      const savedAuth = window.localStorage.getItem(AUTH_MODE_KEY);
      const isAuthed = savedAuth === 'authenticated' || savedAuth === 'google';
      return !isAuthed;
    } catch {
      return true;
    }
  });
  const [guestLockNotice, setGuestLockNotice] = useState<string | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [createModalState, setCreateModalState] = useState<{
    isOpen: boolean;
    tab: CreatorStudioTab;
    publishAsStory?: boolean;
  }>({ isOpen: false, tab: 'reels', publishAsStory: false });
  const [activeChatUserId, setActiveChatUserId] = useState<string | null>(null);
  const [focusedPostId, setFocusedPostId] = useState<string | null>(null);
  const [highlightedUserId, setHighlightedUserId] = useState<string | null>(null);
  const [legalTopic, setLegalTopic] = useState<LegalModalTopic | null>(null);
  const [activeGiftCelebration, setActiveGiftCelebration] =
    useState<GiftCelebrationEvent | null>(null);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3800);
  }, []);

  const GUEST_LOCK_WARNING =
    'Davam etmək üçün zəhmət olmasa Google (Gmail) və ya E-poçt ilə qeydiyyatdan keçin';

  const isGuestUser =
    authMode !== 'authenticated' || profile.id === 'guest' || !profile.email;

  const triggerGuestLock = useCallback(() => {
    showToast(GUEST_LOCK_WARNING, 'error');
    setGuestLockNotice(GUEST_LOCK_WARNING);
    setIsAuthModalOpen(true);
  }, [showToast]);

  const requireAuthenticatedUser = useCallback((): boolean => {
    if (
      authMode === 'authenticated' &&
      profile.id !== 'guest' &&
      Boolean(profile.email)
    ) {
      return true;
    }
    triggerGuestLock();
    return false;
  }, [authMode, profile.email, profile.id, triggerGuestLock]);

  // Enforce strict Guest Lock at UI & capture level: only APK download & Auth modal are usable for guests
  useEffect(() => {
    if (!isGuestUser) {
      setGuestLockNotice(null);
      return;
    }

    if (activeTab !== 'discover') {
      setActiveTab('discover');
    }
    setIsMessagesOpen(false);
    setIsEditProfileOpen(false);
    setCreateModalState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    setWalletModalState((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    setLegalTopic(null);
    setActiveCall(null);
    setIncomingCall(null);

    const handleGuestClickCapture = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-guest-allowed="true"]')) return;

      const blockedTarget = target.closest(
        'button, a, [role="button"], [role="tab"], [role="menuitem"], input, select, textarea, label, form, article, video, [data-notif-trigger="true"], .cursor-pointer'
      );
      if (blockedTarget) {
        e.preventDefault();
        e.stopPropagation();
        triggerGuestLock();
      }
    };

    const handleGuestSubmitCapture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('[data-guest-allowed="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      triggerGuestLock();
    };

    const handleGuestKeydownCapture = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('[data-guest-allowed="true"]')) return;
      const blockedTarget = target.closest(
        'button, a, [role="button"], [role="tab"], [role="menuitem"], input, select, textarea, article'
      );
      if (blockedTarget) {
        e.preventDefault();
        e.stopPropagation();
        triggerGuestLock();
      }
    };

    document.addEventListener('click', handleGuestClickCapture, true);
    document.addEventListener('submit', handleGuestSubmitCapture, true);
    document.addEventListener('keydown', handleGuestKeydownCapture, true);
    return () => {
      document.removeEventListener('click', handleGuestClickCapture, true);
      document.removeEventListener('submit', handleGuestSubmitCapture, true);
      document.removeEventListener('keydown', handleGuestKeydownCapture, true);
    };
  }, [isGuestUser, activeTab, triggerGuestLock]);

  // Persist local state + cryptographic integrity seals (coins stay strictly authoritative in Supabase)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
      writeProfileSeal({
        id: profile.id,
        email: profile.email,
        role: profile.role || 'user',
        coins: profile.coins,
        withdrawableCoins: profile.withdrawableCoins ?? 0,
      });
      window.localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(posts));
      window.localStorage.setItem(STORAGE_KEYS.postReports, JSON.stringify(postReports));
      window.localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
      window.localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(platformUsers));
      window.localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(youtubeTasks));
      window.localStorage.setItem(STORAGE_KEYS.completedTasks, JSON.stringify(completedTaskIds));
      window.localStorage.setItem(STORAGE_KEYS.adsense, JSON.stringify(adSenseConfig));
      window.localStorage.setItem(STORAGE_KEYS.apkConfig, JSON.stringify(apkConfig));
      window.localStorage.setItem(
        STORAGE_KEYS.affiliateProducts,
        JSON.stringify(affiliateProducts)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.nativeSponsor,
        JSON.stringify(nativeSponsorConfig)
      );
      window.localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
      window.localStorage.setItem(
        STORAGE_KEYS.notificationPrefs,
        JSON.stringify(notificationPrefs)
      );
      window.localStorage.setItem(STORAGE_KEYS.directMessages, JSON.stringify(directMessages));
      window.localStorage.setItem(STORAGE_KEYS.followingIds, JSON.stringify(followingIds));
      window.localStorage.setItem(STORAGE_KEYS.followerIds, JSON.stringify(followerIds));
      window.localStorage.setItem(STORAGE_KEYS.groupChats, JSON.stringify(groupChats));
      window.localStorage.setItem(
        STORAGE_KEYS.supportMessages,
        JSON.stringify(supportMessages)
      );
      window.localStorage.setItem(STORAGE_KEYS.giftLogs, JSON.stringify(giftLogs));
      window.localStorage.setItem(
        STORAGE_KEYS.giftSoundEnabled,
        JSON.stringify(giftSoundEnabled)
      );
      window.localStorage.setItem(STORAGE_KEYS.stories, JSON.stringify(stories));
      window.localStorage.setItem(STORAGE_KEYS.liveRooms, JSON.stringify(liveRooms));
      window.localStorage.setItem(STORAGE_KEYS.zegoConfig, JSON.stringify(zegoConfig));
      window.localStorage.setItem(
        STORAGE_KEYS.platformCommissionCoins,
        JSON.stringify(platformCommissionCoins)
      );
      window.localStorage.setItem(STORAGE_KEYS.commissionLogs, JSON.stringify(commissionLogs));
      window.localStorage.setItem(STORAGE_KEYS.paymentSettings, JSON.stringify(paymentSettings));
      window.localStorage.setItem(STORAGE_KEYS.paymentRequests, JSON.stringify(paymentRequests));
      window.localStorage.setItem(
        STORAGE_KEYS.usedTransactionIds,
        JSON.stringify(usedTransactionIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.withdrawalRequests,
        JSON.stringify(withdrawalRequests)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.readMessageIds,
        JSON.stringify(readMessageIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.delegatedAdminEmails,
        JSON.stringify(delegatedAdminEmails)
      );
      writeAdminListSeal(delegatedAdminEmails);
      window.localStorage.setItem(AUTH_MODE_KEY, JSON.stringify(authMode));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    profile,
    posts,
    postReports,
    transactions,
    platformUsers,
    youtubeTasks,
    completedTaskIds,
    adSenseConfig,
    apkConfig,
    affiliateProducts,
    nativeSponsorConfig,
    notifications,
    notificationPrefs,
    directMessages,
    followingIds,
    followerIds,
    groupChats,
    supportMessages,
    giftLogs,
    giftSoundEnabled,
    stories,
    liveRooms,
    zegoConfig,
    platformCommissionCoins,
    commissionLogs,
    paymentSettings,
    paymentRequests,
    usedTransactionIds,
    withdrawalRequests,
    readMessageIds,
    delegatedAdminEmails,
    authMode,
  ]);

  const emitGlobalLiveSync = useCallback(
    (
      event:
        | 'room_upsert'
        | 'room_remove'
        | 'room_gift_celebration'
        | 'zego_config_update'
        | 'payment_settings_update'
        | 'payment_receipt_upsert'
        | 'withdrawal_upsert'
        | 'commission_update'
        | 'user_wallet_credit'
        | 'user_role_update'
        | 'call_invite'
        | 'call_ringing_ack'
        | 'call_accept'
        | 'call_reject'
        | 'call_end'
        | 'group_chat_upsert'
        | 'direct_message_upsert'
        | 'dm_read'
        | 'follow_sync'
        | 'live_room_push_alert',
      payload: Record<string, unknown>
    ) => {
      const envelope = {
        ...payload,
        senderInstanceId: clientInstanceIdRef.current,
      };
      try {
        broadcastTabSyncRef.current?.postMessage({ event, payload: envelope });
      } catch {
        // Ignore BroadcastChannel issues
      }
      if (globalSyncChannelRef.current) {
        globalSyncChannelRef.current
          .send({
            type: 'broadcast',
            event,
            payload: envelope,
          })
          .catch(() => {
            // Ignore transient broadcast failures
          });
      }
    },
    []
  );

  // Real-time sync for Live Rooms, ZEGOCLOUD Config, Payments, Commission & Calls across browser tabs and online viewers
  useEffect(() => {
    const applyRoomUpsert = (incoming: LiveRoom) => {
      explicitlyClosedRoomIdsRef.current.delete(incoming.id);
      setLiveRooms((prev) => {
        const exists = prev.some((r) => r.id === incoming.id);
        if (exists) {
          return prev.map((r) => (r.id === incoming.id ? { ...r, ...incoming } : r));
        }
        return [incoming, ...prev];
      });
    };

    const applyRoomRemove = (roomId: string) => {
      explicitlyClosedRoomIdsRef.current.add(roomId);
      syncedRemoteRoomIdsRef.current.delete(roomId);
      setLiveRooms((prev) => prev.filter((r) => r.id !== roomId));
    };

    const applyZegoUpdate = (nextConfig: ZegoCloudConfig) => {
      setZegoConfig(nextConfig);
    };

    const applyPaymentReceiptUpsert = (
      receipt: PaymentReceiptRequest,
      normalizedTxId?: string
    ) => {
      setPaymentRequests((prev) => {
        const exists = prev.some((r) => r.id === receipt.id);
        return exists
          ? prev.map((r) => (r.id === receipt.id ? receipt : r))
          : [receipt, ...prev];
      });
      if (normalizedTxId) {
        setUsedTransactionIds((prev) =>
          prev.includes(normalizedTxId) ? prev : [normalizedTxId, ...prev]
        );
      }
    };

    const applyWithdrawalUpsert = (withdrawal: WithdrawalRequest) => {
      setWithdrawalRequests((prev) => {
        const exists = prev.some((w) => w.id === withdrawal.id);
        return exists
          ? prev.map((w) => (w.id === withdrawal.id ? withdrawal : w))
          : [withdrawal, ...prev];
      });
    };

    const applyCommissionUpdate = (logItem?: CommissionLogItem, siteShare?: number) => {
      if (typeof siteShare === 'number' && siteShare > 0) {
        setPlatformCommissionCoins((prev) => prev + siteShare);
      }
      if (logItem) {
        setCommissionLogs((prev) =>
          prev.some((l) => l.id === logItem.id) ? prev : [logItem, ...prev]
        );
      }
    };

    const applyWalletCredit = (payload: Record<string, unknown>) => {
      const targetUserId = typeof payload.userId === 'string' ? payload.userId : '';
      const targetEmail =
        typeof payload.targetEmail === 'string'
          ? payload.targetEmail.trim().toLowerCase()
          : '';
      const addCoins = Number(payload.addCoins || 0);
      const addWithdrawable = Number(payload.addWithdrawableCoins || 0);
      const addEarned = Number(payload.addEarnedCoins || 0);
      if (!targetUserId && !targetEmail) return;

      const matchesCurrentProfile =
        (Boolean(targetUserId) && targetUserId === profileIdRef.current) ||
        (Boolean(targetEmail) &&
          profileEmailRef.current.trim().toLowerCase() === targetEmail);

      if (matchesCurrentProfile) {
        setProfile((prev) => {
          const nextCoins = Math.max(0, prev.coins + addCoins);
          coinsRef.current = nextCoins;
          return {
            ...prev,
            coins: nextCoins,
            withdrawableCoins: Math.max(0, (prev.withdrawableCoins ?? 0) + addWithdrawable),
            stats: {
              ...prev.stats,
              coinsEarned: prev.stats.coinsEarned + Math.max(0, addEarned),
            },
          };
        });
      }

      setPlatformUsers((prev) =>
        prev.map((u) => {
          const matchesUser =
            (Boolean(targetUserId) && u.id === targetUserId) ||
            (Boolean(targetEmail) && u.email.trim().toLowerCase() === targetEmail);
          return matchesUser
            ? {
                ...u,
                coins: Math.max(0, u.coins + addCoins),
                withdrawableCoins: Math.max(
                  0,
                  (u.withdrawableCoins ?? 0) + addWithdrawable
                ),
                stats: {
                  ...u.stats,
                  coinsEarned: u.stats.coinsEarned + Math.max(0, addEarned),
                },
              }
            : u;
        })
      );
    };

    const handleIncomingSyncEvent = (event: string, payload: Record<string, unknown>) => {
      if (payload.senderInstanceId === clientInstanceIdRef.current) return;
      if (event === 'room_upsert' && payload.room) {
        applyRoomUpsert(payload.room as LiveRoom);
      } else if (event === 'room_remove' && typeof payload.roomId === 'string') {
        applyRoomRemove(payload.roomId);
      } else if (event === 'room_gift_celebration' && payload.event) {
        setActiveGiftCelebration(payload.event as GiftCelebrationEvent);
      } else if (event === 'zego_config_update' && payload.config) {
        applyZegoUpdate(payload.config as ZegoCloudConfig);
      } else if (event === 'payment_settings_update' && payload.settings) {
        setPaymentSettings(payload.settings as PaymentSettingsConfig);
      } else if (event === 'payment_receipt_upsert' && payload.receipt) {
        const incomingReceipt = payload.receipt as PaymentReceiptRequest;
        applyPaymentReceiptUpsert(
          incomingReceipt,
          typeof payload.normalizedTxId === 'string' ? payload.normalizedTxId : undefined
        );
        if (incomingReceipt.status === 'Gözləmədə' && isAdminRef.current) {
          showToast(
            `Yeni ödəniş qəbzi: ${incomingReceipt.userName} (+${incomingReceipt.packageCoins} Sikkə)`,
            'success'
          );
        }
      } else if (event === 'withdrawal_upsert' && payload.withdrawal) {
        applyWithdrawalUpsert(payload.withdrawal as WithdrawalRequest);
      } else if (event === 'commission_update') {
        applyCommissionUpdate(
          payload.logItem as CommissionLogItem | undefined,
          typeof payload.siteShare === 'number' ? payload.siteShare : undefined
        );
      } else if (event === 'user_wallet_credit') {
        applyWalletCredit(payload);
      } else if (event === 'user_role_update') {
        const targetId = typeof payload.userId === 'string' ? payload.userId : '';
        const targetEmail =
          typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
        const nextRole = payload.role === 'admin' ? 'admin' : 'user';
        if (!targetEmail || isOwnerUser(targetEmail)) return;
        setDelegatedAdminEmails((prev) =>
          nextRole === 'admin'
            ? prev.includes(targetEmail)
              ? prev
              : [...prev, targetEmail]
            : prev.filter((e) => e !== targetEmail)
        );
        setPlatformUsers((prev) =>
          prev.map((u) => {
            if (u.id !== targetId && u.email.toLowerCase() !== targetEmail) return u;
            return {
              ...u,
              role: nextRole,
              badges:
                nextRole === 'admin'
                  ? ['Admin', ...u.badges.filter((b) => b !== 'Admin')]
                  : u.badges.filter((b) => b !== 'Admin'),
            };
          })
        );
        if (
          (profileIdRef.current === targetId ||
            profileEmailRef.current.toLowerCase() === targetEmail) &&
          !isOwnerUser(profileEmailRef.current)
        ) {
          setProfile((prev) => ({
            ...prev,
            role: nextRole,
            badges:
              nextRole === 'admin'
                ? ['Admin', ...prev.badges.filter((b) => b !== 'Admin')]
                : prev.badges.filter((b) => b !== 'Admin'),
          }));
        }
      } else if (event === 'call_invite' && payload.invite) {
        const invite = payload.invite as IncomingCallInvite;
        if (invite.calleeId === profileIdRef.current) {
          setIncomingCall(invite);
          emitGlobalLiveSync('call_ringing_ack', { callId: invite.callId });
          const callTitle =
            invite.callType === 'video'
              ? `📞 Gələn Görüntülü Zəng: ${invite.callerName} sizə zəng edir!`
              : `📞 Gələn Səsli Zəng: ${invite.callerName} sizə zəng edir!`;
          const callBody = `${invite.callerName} sizi ${
            invite.callType === 'video' ? 'görüntülü' : 'səsli'
          } zəngə dəvət edir. Cavab vermək üçün toxunun.`;

          void showWhatsAppStyleSwNotification({
            type: 'incoming_call',
            title: callTitle,
            body: callBody,
            tag: `pultok-call-${invite.callId}`,
            callId: invite.callId,
            callType: invite.callType,
            callerId: invite.callerId,
            callerName: invite.callerName,
            callerUsername: invite.callerUsername,
            callerEmail: invite.callerEmail,
            callerAvatarUrl: invite.callerAvatarUrl,
            ratePerMinute: invite.ratePerMinute,
          });

          pushAppNotificationRef.current?.({
            recipientId: profileIdRef.current,
            actorId: invite.callerId,
            actorName: invite.callerName,
            actorUsername: invite.callerUsername,
            type: 'call',
            title: callTitle,
            body: callBody,
            targetType: 'profile',
            targetId: invite.callerId,
          });
        }
      } else if (event === 'live_room_push_alert') {
        const hostId = typeof payload.hostId === 'string' ? payload.hostId : '';
        const hostName =
          typeof payload.hostName === 'string' && payload.hostName
            ? payload.hostName
            : 'PulTok Yaradıcısı';
        const roomId = typeof payload.roomId === 'string' ? payload.roomId : '';
        const roomTitle =
          typeof payload.roomTitle === 'string' && payload.roomTitle
            ? payload.roomTitle
            : 'Canlı Otaq';
        if (roomId && hostId !== profileIdRef.current && profileIdRef.current !== 'guest') {
          const roomTitleMsg = `🔴 Canlı Yayım Başladı: ${hostName} yeni canlı otaq açdı! Qoşulmaq üçün toxunun.`;
          void showWhatsAppStyleSwNotification({
            type: 'live_room',
            title: roomTitleMsg,
            body: `${roomTitle} · Qoşulmaq üçün toxunun`,
            tag: `pultok-room-${roomId}`,
            roomId,
            hostName,
          });
          pushAppNotificationRef.current?.({
            recipientId: 'all',
            actorId: hostId,
            actorName: hostName,
            actorUsername: '',
            type: 'announcement',
            title: roomTitleMsg,
            body: roomTitle,
            targetType: 'tab',
            targetId: roomId,
            targetTab: 'rooms',
          });
        }
      } else if (event === 'call_ringing_ack' && typeof payload.callId === 'string') {
        remoteRingAckRef.current = true;
      } else if (event === 'call_accept' && typeof payload.callId === 'string') {
        if (callAutoAnswerTimerRef.current) {
          window.clearTimeout(callAutoAnswerTimerRef.current);
          callAutoAnswerTimerRef.current = null;
        }
        setActiveCall((prev) =>
          prev && prev.callId === payload.callId && prev.status === 'ringing'
            ? { ...prev, status: 'connected' }
            : prev
        );
      } else if (event === 'call_reject' && typeof payload.callId === 'string') {
        setIncomingCall((prev) => (prev?.callId === payload.callId ? null : prev));
        setActiveCall((prev) => {
          if (!prev || prev.callId !== payload.callId) return prev;
          if (callAutoAnswerTimerRef.current) {
            window.clearTimeout(callAutoAnswerTimerRef.current);
            callAutoAnswerTimerRef.current = null;
          }
          return {
            ...prev,
            status: 'ended',
            endedReason: `${prev.peerName} zəngi rədd etdi.`,
          };
        });
      } else if (event === 'call_end' && typeof payload.callId === 'string') {
        setIncomingCall((prev) => (prev?.callId === payload.callId ? null : prev));
        setActiveCall((prev) => {
          if (!prev || prev.callId !== payload.callId) return prev;
          if (callAutoAnswerTimerRef.current) {
            window.clearTimeout(callAutoAnswerTimerRef.current);
            callAutoAnswerTimerRef.current = null;
          }
          return {
            ...prev,
            status: 'ended',
            endedReason:
              typeof payload.reason === 'string' && payload.reason
                ? payload.reason
                : `${prev.peerName} zəngi bitirdi.`,
          };
        });
      } else if (event === 'group_chat_upsert' && payload.group) {
        const incomingGroup = payload.group as GroupChat;
        setGroupChats((prev) => {
          const exists = prev.some((g) => g.id === incomingGroup.id);
          return exists
            ? prev.map((g) => (g.id === incomingGroup.id ? incomingGroup : g))
            : [incomingGroup, ...prev];
        });
      } else if (event === 'direct_message_upsert' && payload.message) {
        const incomingMsg = payload.message as DirectMessage;
        setDirectMessages((prev) => {
          const exists = prev.some((m) => m.id === incomingMsg.id);
          return exists
            ? prev.map((m) => (m.id === incomingMsg.id ? incomingMsg : m))
            : [...prev, incomingMsg];
        });
        const isUnlockUpdate = Boolean(payload.isUnlockUpdate);
        const isForMe =
          incomingMsg.receiverId === profileIdRef.current ||
          (Boolean(incomingMsg.groupId) && incomingMsg.senderId !== profileIdRef.current);
        if (!isUnlockUpdate && isForMe) {
          pushAppNotificationRef.current?.({
            recipientId: profileIdRef.current,
            actorId: incomingMsg.senderId,
            actorName: incomingMsg.senderName,
            actorUsername: incomingMsg.senderUsername,
            type: 'message',
            title: incomingMsg.groupId ? 'Yeni qrup mesajı' : 'Yeni mesajınız var',
            body: `${incomingMsg.senderName}: "${incomingMsg.text}"`,
            targetType: 'message',
            targetId: incomingMsg.senderId,
          });
        }
      } else if (event === 'dm_read' && Array.isArray(payload.messageIds)) {
        const readIds = new Set(
          (payload.messageIds as unknown[]).filter(
            (id): id is string => typeof id === 'string' && id.length > 0
          )
        );
        if (readIds.size > 0) {
          setDirectMessages((prev) =>
            prev.map((m) => (readIds.has(m.id) ? { ...m, isRead: true } : m))
          );
        }
      } else if (event === 'follow_sync') {
        const targetUserId = typeof payload.targetUserId === 'string' ? payload.targetUserId : '';
        const actorId = typeof payload.actorId === 'string' ? payload.actorId : '';
        const following = Boolean(payload.following);
        if (targetUserId === profileIdRef.current && actorId) {
          setFollowerIds((prev) =>
            following
              ? prev.includes(actorId)
                ? prev
                : [...prev, actorId]
              : prev.filter((id) => id !== actorId)
          );
        }
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('pultok_live_sync');
        broadcastTabSyncRef.current = bc;
        bc.onmessage = (ev) => {
          const msg = ev.data as {
            event?: string;
            payload?: Record<string, unknown>;
          } | null;
          if (!msg?.event || !msg?.payload) return;
          handleIncomingSyncEvent(msg.event, msg.payload);
        };
      }
    } catch {
      // Ignore BroadcastChannel unavailability
    }

    const onStorageSync = (e: StorageEvent) => {
      try {
        if (
          e.key === STORAGE_KEYS.profile ||
          e.key === PROFILE_SEAL_STORAGE_KEY
        ) {
          const rawProfile = window.localStorage.getItem(STORAGE_KEYS.profile);
          if (rawProfile) {
            const parsed = JSON.parse(rawProfile) as UserProfile;
            const valid = verifyProfileSeal({
              id: parsed.id,
              email: parsed.email,
              role: parsed.role || 'user',
              coins: parsed.coins,
              withdrawableCoins: parsed.withdrawableCoins,
            });
            if (!valid) {
              const safe = trustedProfileSnapshotRef.current;
              window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(safe));
              writeProfileSeal({
                id: safe.id,
                email: safe.email,
                role: safe.role || 'user',
                coins: safe.coins,
                withdrawableCoins: safe.withdrawableCoins,
              });
              window.dispatchEvent(new CustomEvent('pultok_security_tamper'));
              return;
            }
          }
        }

        if (
          e.key === STORAGE_KEYS.delegatedAdminEmails ||
          e.key === ADMINS_SEAL_STORAGE_KEY
        ) {
          const rawAdmins = window.localStorage.getItem(STORAGE_KEYS.delegatedAdminEmails);
          if (rawAdmins) {
            const parsedAdmins = (JSON.parse(rawAdmins) as string[]).map((em) =>
              String(em || '').trim().toLowerCase()
            );
            if (!verifyAdminListSeal(parsedAdmins)) {
              const safeAdmins = trustedDelegatedAdminsRef.current;
              window.localStorage.setItem(
                STORAGE_KEYS.delegatedAdminEmails,
                JSON.stringify(safeAdmins)
              );
              writeAdminListSeal(safeAdmins);
              window.dispatchEvent(new CustomEvent('pultok_security_tamper'));
              return;
            }
            setDelegatedAdminEmails(parsedAdmins);
          }
          return;
        }

        if (!e.newValue) return;
        if (e.key === STORAGE_KEYS.liveRooms) {
          setLiveRooms(JSON.parse(e.newValue) as LiveRoom[]);
        } else if (e.key === STORAGE_KEYS.zegoConfig) {
          setZegoConfig(JSON.parse(e.newValue) as ZegoCloudConfig);
        } else if (e.key === STORAGE_KEYS.paymentSettings) {
          setPaymentSettings(JSON.parse(e.newValue) as PaymentSettingsConfig);
        } else if (e.key === STORAGE_KEYS.paymentRequests) {
          setPaymentRequests(JSON.parse(e.newValue) as PaymentReceiptRequest[]);
        } else if (e.key === STORAGE_KEYS.usedTransactionIds) {
          setUsedTransactionIds(JSON.parse(e.newValue) as string[]);
        } else if (e.key === STORAGE_KEYS.withdrawalRequests) {
          setWithdrawalRequests(JSON.parse(e.newValue) as WithdrawalRequest[]);
        } else if (e.key === STORAGE_KEYS.platformCommissionCoins) {
          setPlatformCommissionCoins(JSON.parse(e.newValue) as number);
        } else if (e.key === STORAGE_KEYS.commissionLogs) {
          setCommissionLogs(JSON.parse(e.newValue) as CommissionLogItem[]);
        } else if (e.key === STORAGE_KEYS.users) {
          const updatedUsers = JSON.parse(e.newValue) as UserProfile[];
          setPlatformUsers(updatedUsers.filter((u) => !isOwnerUser(u.email, u.username)));
        }
      } catch {
        // Ignore malformed JSON
      }
    };
    window.addEventListener('storage', onStorageSync);

    const channel = supabase
      .channel('pultok_global_live')
      .on('broadcast', { event: 'room_upsert' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('room_upsert', payload);
      })
      .on('broadcast', { event: 'room_remove' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('room_remove', payload);
      })
      .on('broadcast', { event: 'room_gift_celebration' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('room_gift_celebration', payload);
      })
      .on('broadcast', { event: 'zego_config_update' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('zego_config_update', payload);
      })
      .on('broadcast', { event: 'payment_settings_update' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('payment_settings_update', payload);
      })
      .on('broadcast', { event: 'payment_receipt_upsert' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('payment_receipt_upsert', payload);
      })
      .on('broadcast', { event: 'withdrawal_upsert' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('withdrawal_upsert', payload);
      })
      .on('broadcast', { event: 'commission_update' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('commission_update', payload);
      })
      .on('broadcast', { event: 'user_wallet_credit' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('user_wallet_credit', payload);
      })
      .on('broadcast', { event: 'user_role_update' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('user_role_update', payload);
      })
      .on('broadcast', { event: 'call_invite' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('call_invite', payload);
      })
      .on('broadcast', { event: 'call_ringing_ack' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('call_ringing_ack', payload);
      })
      .on('broadcast', { event: 'call_accept' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('call_accept', payload);
      })
      .on('broadcast', { event: 'call_reject' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('call_reject', payload);
      })
      .on('broadcast', { event: 'call_end' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('call_end', payload);
      })
      .on('broadcast', { event: 'group_chat_upsert' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('group_chat_upsert', payload);
      })
      .on('broadcast', { event: 'direct_message_upsert' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('direct_message_upsert', payload);
      })
      .on('broadcast', { event: 'dm_read' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('dm_read', payload);
      })
      .on('broadcast', { event: 'follow_sync' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('follow_sync', payload);
      })
      .on('broadcast', { event: 'live_room_push_alert' }, ({ payload }) => {
        if (payload) handleIncomingSyncEvent('live_room_push_alert', payload);
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (change) => {
          const rawRow = change.new as Record<string, unknown> | undefined;
          if (!rawRow || typeof rawRow.id !== 'string') return;
          const mapped = mapSupabaseRowToDirectMessage(rawRow);
          const currentUid = profileIdRef.current;
          if (!currentUid || currentUid === 'guest') return;
          const isParticipant =
            mapped.senderId === currentUid ||
            mapped.receiverId === currentUid ||
            Boolean(mapped.groupId);
          if (!isParticipant) return;
          setDirectMessages((prev) => {
            const exists = prev.some((m) => m.id === mapped.id);
            if (exists) {
              return prev.map((m) => (m.id === mapped.id ? mapped : m));
            }
            return [...prev, mapped];
          });
          if (
            change.eventType === 'INSERT' &&
            mapped.senderId !== currentUid &&
            (mapped.receiverId === currentUid || Boolean(mapped.groupId))
          ) {
            soundFX.playTick();
            pushAppNotificationRef.current?.({
              recipientId: currentUid,
              actorId: mapped.senderId,
              actorName: mapped.senderName,
              actorUsername: mapped.senderUsername,
              type: 'message',
              title: mapped.groupId ? 'Yeni qrup mesajı' : 'Yeni mesajınız var',
              body: `${mapped.senderName}: "${mapped.text}"`,
              targetType: 'message',
              targetId: mapped.senderId,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'direct_messages' },
        (change) => {
          const rawRow = change.new as Record<string, unknown> | undefined;
          if (!rawRow || typeof rawRow.id !== 'string') return;
          const mapped = mapSupabaseRowToDirectMessage(rawRow);
          const currentUid = profileIdRef.current;
          if (!currentUid || currentUid === 'guest') return;
          const isParticipant =
            mapped.senderId === currentUid ||
            mapped.receiverId === currentUid ||
            Boolean(mapped.groupId);
          if (!isParticipant) return;
          setDirectMessages((prev) => {
            const exists = prev.some((m) => m.id === mapped.id);
            if (exists) {
              return prev.map((m) => (m.id === mapped.id ? mapped : m));
            }
            return [...prev, mapped];
          });
          if (
            change.eventType === 'INSERT' &&
            mapped.senderId !== currentUid &&
            (mapped.receiverId === currentUid || Boolean(mapped.groupId))
          ) {
            soundFX.playTick();
            pushAppNotificationRef.current?.({
              recipientId: currentUid,
              actorId: mapped.senderId,
              actorName: mapped.senderName,
              actorUsername: mapped.senderUsername,
              type: 'message',
              title: mapped.groupId ? 'Yeni qrup mesajı' : 'Yeni mesajınız var',
              body: `${mapped.senderName}: "${mapped.text}"`,
              targetType: 'message',
              targetId: mapped.senderId,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          void refreshProfilesRef.current?.(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms' },
        () => {
          void fetchActiveRoomsWithStatusFromSupabase().then((res) => {
            if (res.ok) {
              setLiveRooms((prev) => mergeRemoteActiveRooms(prev, res.rooms));
            }
          });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        () => {
          void fetchPostsFromSupabase().then((remotePosts) => {
            if (remotePosts.length > 0) {
              setPosts((prev) => {
                const map = new Map<string, PostItem>();
                for (const p of remotePosts) {
                  if (!LEGACY_MOCK_POST_IDS.has(p.id)) map.set(p.id, p);
                }
                for (const l of prev) {
                  if (!map.has(l.id) && !LEGACY_MOCK_POST_IDS.has(l.id)) {
                    map.set(l.id, l);
                  }
                }
                return Array.from(map.values());
              });
            }
          });
        }
      )
      .subscribe();

    globalSyncChannelRef.current = channel;

    return () => {
      window.removeEventListener('storage', onStorageSync);
      if (bc) {
        bc.close();
        broadcastTabSyncRef.current = null;
      }
      globalSyncChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [emitGlobalLiveSync, mergeRemoteActiveRooms, showToast]);

  // Real-time Supabase `calls` channel for WhatsApp-style incoming call ringing & status sync
  useEffect(() => {
    const callsChannel = supabase
      .channel('calls')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'calls' },
        (change) => {
          const row = change.new as Record<string, unknown> | undefined;
          if (!row || typeof row.id !== 'string') return;
          const callId = row.id;
          const status = typeof row.status === 'string' ? row.status : '';
          const callerId = typeof row.caller_id === 'string' ? row.caller_id : '';
          const receiverId = typeof row.receiver_id === 'string' ? row.receiver_id : '';
          const receiverEmail =
            typeof row.receiver_email === 'string' ? row.receiver_email.toLowerCase() : '';
          const myId = profileIdRef.current;
          const myEmail = profileEmailRef.current.trim().toLowerCase();

          const isForMe =
            Boolean(myId && myId !== 'guest') &&
            (receiverId === myId || (Boolean(receiverEmail) && receiverEmail === myEmail));

          if (status === 'ringing' && isForMe && callerId !== myId) {
            if (
              incomingCallRef.current?.callId === callId ||
              activeCallRef.current?.callId === callId
            ) {
              return;
            }
            const callerUser = platformUsersRef.current.find((u) => u.id === callerId);
            const invite: IncomingCallInvite = {
              callId,
              callType: row.call_type === 'video' ? 'video' : 'voice',
              callerId,
              callerEmail:
                (typeof row.caller_email === 'string' && row.caller_email) ||
                callerUser?.email ||
                '',
              callerName:
                (typeof row.caller_name === 'string' && row.caller_name) ||
                callerUser?.fullName ||
                'PulTok İstifadəçisi',
              callerUsername:
                (typeof row.caller_username === 'string' && row.caller_username) ||
                callerUser?.username ||
                'pultok',
              callerAvatarUrl:
                (typeof row.caller_avatar_url === 'string' && row.caller_avatar_url) ||
                callerUser?.avatarUrl ||
                IMAGES.avatar,
              calleeId: receiverId || myId,
              calleeEmail: receiverEmail || myEmail,
              ratePerMinute: Number(row.rate_per_minute || CALL_RATES[row.call_type === 'video' ? 'video' : 'voice']),
              createdAt: Date.now(),
            };
            setIncomingCall(invite);
            emitGlobalLiveSync('call_ringing_ack', { callId });

            const callTitle =
              invite.callType === 'video'
                ? `📞 Gələn Görüntülü Zəng: ${invite.callerName} sizə zəng edir!`
                : `📞 Gələn Səsli Zəng: ${invite.callerName} sizə zəng edir!`;
            const callBody = `${invite.callerName} sizi ${
              invite.callType === 'video' ? 'görüntülü' : 'səsli'
            } zəngə dəvət edir. Cavab vermək üçün toxunun.`;

            void showWhatsAppStyleSwNotification({
              type: 'incoming_call',
              title: callTitle,
              body: callBody,
              tag: `pultok-call-${callId}`,
              callId,
              callType: invite.callType,
              callerId: invite.callerId,
              callerName: invite.callerName,
              callerUsername: invite.callerUsername,
              callerEmail: invite.callerEmail,
              callerAvatarUrl: invite.callerAvatarUrl,
              ratePerMinute: invite.ratePerMinute,
            });
          } else if (status === 'connected') {
            if (callAutoAnswerTimerRef.current) {
              window.clearTimeout(callAutoAnswerTimerRef.current);
              callAutoAnswerTimerRef.current = null;
            }
            setIncomingCall((prev) => (prev?.callId === callId ? null : prev));
            setActiveCall((prev) =>
              prev && prev.callId === callId && prev.status === 'ringing'
                ? { ...prev, status: 'connected' }
                : prev
            );
          } else if (status === 'rejected' || status === 'declined') {
            setIncomingCall((prev) => (prev?.callId === callId ? null : prev));
            setActiveCall((prev) => {
              if (!prev || prev.callId !== callId) return prev;
              if (callAutoAnswerTimerRef.current) {
                window.clearTimeout(callAutoAnswerTimerRef.current);
                callAutoAnswerTimerRef.current = null;
              }
              return {
                ...prev,
                status: 'ended',
                endedReason: `${prev.peerName} zəngi rədd etdi.`,
              };
            });
          } else if (status === 'ended') {
            setIncomingCall((prev) => (prev?.callId === callId ? null : prev));
            setActiveCall((prev) => {
              if (!prev || prev.callId !== callId) return prev;
              if (callAutoAnswerTimerRef.current) {
                window.clearTimeout(callAutoAnswerTimerRef.current);
                callAutoAnswerTimerRef.current = null;
              }
              return {
                ...prev,
                status: 'ended',
                endedReason: `${prev.peerName} zəngi bitirdi.`,
              };
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(callsChannel);
    };
  }, [emitGlobalLiveSync]);

  // Real-Time Online Presence & 30s Supabase last_seen heartbeat
  useEffect(() => {
    const uid = profile.id;
    if (!uid || uid === 'guest') {
      setPresenceOnlineIds([]);
      return;
    }

    const sendHeartbeat = (force = false) => {
      const now = Date.now();
      const THREE_MINUTES = 3 * 60 * 1000;
      if (!force && now - lastHeartbeatTimeRef.current < THREE_MINUTES) {
        return;
      }
      lastHeartbeatTimeRef.current = now;
      const nowIso = new Date().toISOString();
      void updateUserLastSeenInSupabase(uid);
      setPlatformUsers((prev) =>
        prev.map((u) => (u.id === uid ? { ...u, isOnline: true, lastSeen: nowIso } : u))
      );
    };
    sendHeartbeat(true);

    const heartbeatTimer = window.setInterval(() => sendHeartbeat(false), 60_000);
    const freshnessTimer = window.setInterval(() => {
      const now = Date.now();
      const onlineSet = new Set(presenceOnlineIdsRef.current);
      setPlatformUsers((prev) =>
        prev.map((u) => {
          const online =
            u.id === profileIdRef.current ||
            onlineSet.has(u.id) ||
            isUserRecentlyOnline(u.lastSeen, now);
          return u.isOnline === online ? u : { ...u, isOnline: online };
        })
      );
    }, 20_000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        sendHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const presenceChannel = supabase.channel('pultok_online_presence', {
      config: { presence: { key: uid } },
    });

    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const activeIds = Object.keys(state).filter(Boolean);
        setPresenceOnlineIds(activeIds);
        const onlineSet = new Set(activeIds);
        const now = Date.now();
        setPlatformUsers((prev) =>
          prev.map((u) => {
            const online =
              u.id === profileIdRef.current ||
              onlineSet.has(u.id) ||
              isUserRecentlyOnline(u.lastSeen, now);
            return u.isOnline === online ? u : { ...u, isOnline: online };
          })
        );
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void presenceChannel.track({
            user_id: uid,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      window.clearInterval(heartbeatTimer);
      window.clearInterval(freshnessTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      supabase.removeChannel(presenceChannel);
    };
  }, [profile.id]);

  useEffect(() => {
    if (notificationPrefs.oneSignalAppId.trim()) {
      initOneSignal(notificationPrefs.oneSignalAppId, profile.id);
    }
  }, [notificationPrefs.oneSignalAppId, profile.id]);

  // Detect ?ref=username referral parameter on arrival
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refUser = params.get('ref');
      if (refUser) {
        window.localStorage.setItem('pultok_referred_by', refUser);
        showToast(`@${refUser} dəvəti ilə PulTok-a xoş gəldiniz!`, 'success');
      }
    } catch {
      // Ignore
    }
  }, [showToast]);

  // Listen to Supabase Auth (Google / Facebook / Email on pultok.com)
  useEffect(() => {
    const applySupabaseUser = async (user: User | null, isExplicitSignIn = false) => {
      setAuthUser(user);
      if (user) {
        setAuthMode('authenticated');
        const meta = user.user_metadata || {};
        const email = (user.email || 'istifadeci@pultok.az').trim().toLowerCase();
        const fallbackName =
          (meta.full_name as string) ||
          (meta.name as string) ||
          email.split('@')[0] ||
          'PulTok İstifadəçisi';
        const fallbackUsername = (
          (meta.username as string) ||
          email.split('@')[0] ||
          'pultok_user'
        )
          .toLowerCase()
          .replace(/[^a-z0-9_.]/g, '_');

        const dbRow =
          (await fetchProfileFromSupabase(user.id)) ||
          (await fetchProfileByEmailFromSupabase(email));

        const prevStored = readStorage<UserProfile>(STORAGE_KEYS.profile, GUEST_PROFILE);
        const isSameUser =
          prevStored.id === user.id ||
          prevStored.email.toLowerCase() === email;
        const resolvedUsername =
          dbRow?.username || (isSameUser && prevStored.username ? prevStored.username : fallbackUsername);
        const isOwnerAccount = isOwnerUser(email, resolvedUsername);
        const storedDelegatedAdmins = readStorage<string[]>(
          STORAGE_KEYS.delegatedAdminEmails,
          []
        ).map((e) => e.toLowerCase());
        const storedUsersList = readStorage<UserProfile[]>(STORAGE_KEYS.users, []);
        const matchedStoredUser = storedUsersList.find(
          (u) => u.id === user.id || u.email.toLowerCase() === email
        );
        const isDelegatedAdminAccount =
          !isOwnerAccount &&
          (dbRow?.role === 'admin' ||
            storedDelegatedAdmins.includes(email) ||
            matchedStoredUser?.role === 'admin');
        const role: 'admin' | 'user' =
          isOwnerAccount || isDelegatedAdminAccount ? 'admin' : 'user';

        if (isDelegatedAdminAccount) {
          setDelegatedAdminEmails((prev) =>
            prev.includes(email) ? prev : [...prev, email]
          );
        }

        const nextProfile: UserProfile = {
          ...(isSameUser ? prevStored : GUEST_PROFILE),
          id: user.id,
          email,
          role,
          fullName: dbRow?.full_name || (isSameUser && prevStored.fullName ? prevStored.fullName : fallbackName),
          username: resolvedUsername,
          birthDate:
            dbRow?.birth_date ||
            (meta.birth_date as string) ||
            (isSameUser ? prevStored.birthDate : undefined),
          bio:
            dbRow?.bio ||
            (isSameUser
              ? prevStored.bio
              : 'PulTok sosial şəbəkəsi istifadəçisi.'),
          city: dbRow?.city || 'Bakı, Azərbaycan',
          coins: typeof dbRow?.coins === 'number' ? dbRow.coins : 50,
          withdrawableCoins: 0,
          isVip:
            typeof dbRow?.is_vip === 'boolean'
              ? dbRow.is_vip
              : isSameUser
              ? Boolean(prevStored.isVip)
              : isOwnerAccount,
          coverTheme: (dbRow?.cover_theme as UserProfile['coverTheme']) || 'baku',
          socialLinks: {
            instagram: dbRow?.social_links?.instagram ?? '',
            tiktok: dbRow?.social_links?.tiktok ?? '',
            youtube: dbRow?.social_links?.youtube ?? '',
          },
          avatarUrl:
            dbRow?.avatar_url ||
            (meta.avatar_url as string) ||
            (isSameUser && prevStored.avatarUrl ? prevStored.avatarUrl : IMAGES.avatar),
          badges: isOwnerAccount
            ? ['Baş Admin', 'Təsdiqlənmiş Üzv']
            : isDelegatedAdminAccount
            ? ['Admin', 'Təsdiqlənmiş Üzv']
            : ['Təsdiqlənmiş Üzv'],
          isOnline: true,
        };

        setProfile(nextProfile);

        // Always sync/upsert user profile (id, email, username, full_name, role, coins) to Supabase public.profiles
        void syncProfileToSupabase(user, {
          full_name: nextProfile.fullName,
          username: nextProfile.username,
          bio: nextProfile.bio,
          city: nextProfile.city,
          coins: nextProfile.coins,
          cover_theme: nextProfile.coverTheme,
          social_links: { ...nextProfile.socialLinks },
          role: nextProfile.role,
          is_vip: nextProfile.isVip,
          avatar_url: nextProfile.avatarUrl,
          birth_date: nextProfile.birthDate,
        });

        // Apply pending ?ref=username referral reward cleanly once on real sign-in
        if (!dbRow && isExplicitSignIn) {
          try {
            const pendingRef = (window.localStorage.getItem('pultok_referred_by') || '')
              .trim()
              .toLowerCase()
              .replace(/^@+/, '');
            if (pendingRef && pendingRef !== nextProfile.username.toLowerCase()) {
              window.localStorage.removeItem('pultok_referred_by');
              void fetchAllProfilesFromSupabase().then((allRows) => {
                const referrer = allRows.find(
                  (r) =>
                    r.username?.toLowerCase() === pendingRef &&
                    r.id !== nextProfile.id
                );
                if (referrer) {
                  void creditUserCoinsInSupabase(referrer.id, REFERRAL_REWARD_COINS);
                  emitGlobalLiveSync('user_wallet_credit', {
                    userId: referrer.id,
                    addCoins: REFERRAL_REWARD_COINS,
                    addWithdrawableCoins: 0,
                    addEarnedCoins: REFERRAL_REWARD_COINS,
                  });
                }
              });
            }
          } catch {
            // Ignore storage access errors
          }
        }

        // Hydrate user notifications & direct messages from Supabase
        void fetchNotificationsFromSupabase(user.id).then((remoteNotifs) => {
          if (remoteNotifs.length > 0) {
            setNotifications((prev) => {
              const map = new Map<string, AppNotification>();
              for (const n of remoteNotifs) map.set(n.id, n);
              for (const l of prev) {
                if (!map.has(l.id) && l.id !== 'notif-welcome') map.set(l.id, l);
              }
              return Array.from(map.values());
            });
          }
        });
        void fetchDirectMessagesFromSupabase(user.id).then((remoteMsgs) => {
          if (remoteMsgs.length > 0) {
            setDirectMessages((prev) => {
              const map = new Map<string, DirectMessage>();
              for (const m of remoteMsgs) map.set(m.id, m);
              for (const l of prev) {
                if (!map.has(l.id)) map.set(l.id, l);
              }
              return Array.from(map.values());
            });
          }
        });

        if (!isOwnerAccount) {
          setPlatformUsers((prevUsers) => {
            const exists = prevUsers.some(
              (u) => u.id === nextProfile.id || u.email.toLowerCase() === email
            );
            if (exists) {
              return prevUsers.map((u) =>
                u.id === nextProfile.id || u.email.toLowerCase() === email
                  ? {
                      ...u,
                      id: nextProfile.id,
                      email,
                      fullName: nextProfile.fullName,
                      username: nextProfile.username,
                      coins: nextProfile.coins,
                      isVip: nextProfile.isVip,
                      role: nextProfile.role,
                      badges:
                        nextProfile.role === 'admin'
                          ? ['Admin', ...u.badges.filter((b) => b !== 'Admin')]
                          : u.badges.filter((b) => b !== 'Admin'),
                      isOnline: true,
                    }
                  : u
              );
            }
            return [nextProfile, ...prevUsers];
          });
        }

        // Auto-open AdminPanelView only on explicit sign-in or first entry for Chief Admin
        if (isOwnerAccount) {
          if (isExplicitSignIn) {
            hasExitedAdminRef.current = false;
            try {
              window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
            } catch {
              // Ignore sessionStorage restrictions
            }
          }
          if (isExplicitSignIn || !hasExitedAdminRef.current) {
            setIsAuthModalOpen(false);
            try {
              window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
              window.history.pushState({ pultokTab: 'admin' }, '', '/admin');
            } catch {
              // Ignore history API restrictions
            }
            setActiveTab('admin');
          }
        } else if (isExplicitSignIn) {
          try {
            window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
            window.history.pushState({ pultokTab: 'discover' }, '', '/');
          } catch {
            // Ignore history API restrictions
          }
        }
      }
    };

    getCurrentSession()
      .then((session) => {
        if (session?.user) {
          applySupabaseUser(session.user, false);
        }
      })
      .finally(() => {
        setAuthSessionChecked(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        applySupabaseUser(session.user, event === 'SIGNED_IN');
        if (event === 'SIGNED_IN') {
          showToast(
            isOwnerUser(session.user.email)
              ? 'Xoş gəldiniz, Baş Admin! İdarəetmə paneli avtomatik açıldı.'
              : 'Hesabınıza uğurla daxil oldunuz!',
            'success'
          );
        }
      } else if (event === 'SIGNED_OUT') {
        setAuthUser(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [showToast]);

  // Chief Admin (izzetnovruzov898@gmail.com / @izzetnovruzov898) is untouchable; delegated admins get AdminPanelView access
  const verifiedAuthEmail =
    authUser?.email ||
    (authMode === 'authenticated' && profile.id !== 'guest' ? profile.email : null);
  const verifiedAuthUsername =
    (authUser?.user_metadata?.username as string | undefined) ||
    (authMode === 'authenticated' && profile.id !== 'guest' ? profile.username : null);
  const isOwner = Boolean(
    (verifiedAuthEmail || verifiedAuthUsername) &&
      isOwnerUser(verifiedAuthEmail, verifiedAuthUsername)
  );
  const isDelegatedAdmin = Boolean(
    authMode === 'authenticated' &&
      profile.id !== 'guest' &&
      !isOwner &&
      (profile.role === 'admin' ||
        (verifiedAuthEmail &&
          delegatedAdminEmails.includes(verifiedAuthEmail.toLowerCase())))
  );
  const isAdmin =
    isOwner ||
    isDelegatedAdmin ||
    Boolean(isOwner && isAdminUser(verifiedAuthEmail, verifiedAuthUsername));
  const isModerationExempt =
    isOwner || isAdmin || isOwnerUser(profile.email, profile.username);
  isAdminRef.current = isAdmin;

  // Direct Supabase verification for coin balance and admin role (Zero localStorage coin reliance)
  const reconcileBalanceAndRoleFromSupabase = useCallback(
    async (forceCoinsSync = false) => {
      const targetEmail = (authUser?.email || profileEmailRef.current || '')
        .trim()
        .toLowerCase();
      const targetId = authUser?.id || profileIdRef.current;
      if (!targetEmail && (!targetId || targetId === 'guest')) return;

      const dbRow = await fetchFreshBalanceAndRoleFromSupabase(targetEmail, targetId);
      if (!dbRow) return;

      const isChief = isOwnerUser(dbRow.email || targetEmail, dbRow.username);
      const isRoleLocked = Date.now() < adminRoleMutationUntilRef.current;
      const dbRole: 'admin' | 'user' =
        isChief || dbRow.role === 'admin' ? 'admin' : 'user';
      const recentLocalMutation = Date.now() - lastCoinMutationAtRef.current < 1200;
      const shouldSyncCoins =
        typeof dbRow.coins === 'number' &&
        (forceCoinsSync || !recentLocalMutation);

      setProfile((prev) => {
        if (prev.id === 'guest') return prev;
        const resolvedCoins = shouldSyncCoins ? dbRow.coins : prev.coins;
        const nextRole: 'admin' | 'user' = isChief
          ? 'admin'
          : isRoleLocked
          ? prev.role === 'admin'
            ? 'admin'
            : 'user'
          : dbRole;
        const nextVip =
          typeof dbRow.is_vip === 'boolean' ? dbRow.is_vip : prev.isVip;
        const roleChanged = prev.role !== nextRole;
        const coinsChanged = prev.coins !== resolvedCoins;
        const vipChanged = prev.isVip !== nextVip;
        if (!roleChanged && !coinsChanged && !vipChanged) return prev;

        coinsRef.current = resolvedCoins;
        return {
          ...prev,
          coins: resolvedCoins,
          role: nextRole,
          isVip: nextVip,
          badges: isChief
            ? ['Baş Admin', ...prev.badges.filter((b) => b !== 'Baş Admin')]
            : nextRole === 'admin'
            ? ['Admin', ...prev.badges.filter((b) => b !== 'Admin')]
            : prev.badges.filter((b) => b !== 'Admin' && b !== 'Baş Admin'),
        };
      });

      if (!isChief && targetEmail && !isRoleLocked) {
        setDelegatedAdminEmails((prev) => {
          const has = prev.includes(targetEmail);
          if (dbRole === 'admin' && !has) return [...prev, targetEmail];
          if (dbRole !== 'admin' && has) return prev.filter((e) => e !== targetEmail);
          return prev;
        });
      }
    },
    [authUser?.email, authUser?.id]
  );

  // Boot & runtime tamper warning + Anti-Clickjacking frame-busting + Anti-Inspect Guard
  useEffect(() => {
    if (isClickjacked) {
      attemptFrameBust();
    }
  }, [isClickjacked]);

  // Reconcile balance and role from Supabase on mount for authenticated user
  useEffect(() => {
    if (authMode !== 'authenticated' || profile.id === 'guest') return;
    void reconcileBalanceAndRoleFromSupabase(true);
  }, [authMode, profile.id, reconcileBalanceAndRoleFromSupabase]);

  useEffect(() => {
    if (tamperDetectedOnBootRef.current) {
      tamperDetectedOnBootRef.current = false;
      showToast(SECURITY_TAMPER_NOTICE, 'error');
      void reconcileBalanceAndRoleFromSupabase(true);
    }

    const onTamperDetected = () => {
      showToast(SECURITY_TAMPER_NOTICE, 'error');
      void reconcileBalanceAndRoleFromSupabase(true);
    };

    const onWindowFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void reconcileBalanceAndRoleFromSupabase(false);
      }
    };

    window.addEventListener('pultok_security_tamper', onTamperDetected);
    window.addEventListener('focus', onWindowFocusOrVisible);
    document.addEventListener('visibilitychange', onWindowFocusOrVisible);

    return () => {
      window.removeEventListener('pultok_security_tamper', onTamperDetected);
      window.removeEventListener('focus', onWindowFocusOrVisible);
      document.removeEventListener('visibilitychange', onWindowFocusOrVisible);
    };
  }, [reconcileBalanceAndRoleFromSupabase, showToast]);

  // Anti-Inspect & Anti-Copy Shield (Chief Admin izzetnovruzov898@gmail.com is completely exempt)
  useEffect(() => {
    return enableAntiInspectGuard(isOwner, (notice) => {
      showToast(notice, 'error');
    });
  }, [isOwner, showToast]);

  // Fetch real registered users from Supabase public.profiles
  const refreshSupabaseProfiles = useCallback(
    async (notify = false) => {
      const rows = await fetchAllProfilesFromSupabase();
      if (rows.length === 0) {
        if (notify) {
          showToast('Supabase "profiles" cədvəlində qeydiyyatlı istifadəçi tapılmadı.', 'error');
        }
        return;
      }

      const newlyDiscoveredAdminEmails: string[] = [];
      const currentDelegated = delegatedAdminEmails.map((e) => e.toLowerCase());
      const myId = profileIdRef.current;
      const myEmail = profileEmailRef.current.trim().toLowerCase();
      const dbDerivedFollowers: string[] = [];
      let dbMyFollowing: string[] | null = null;
      const followingCountMap = new Map<string, number>();
      const followersCountMap = new Map<string, number>();

      for (const row of rows) {
        const rowEmail = (row.email || '').trim().toLowerCase();
        const rowFollowingRaw =
          row.social_links && typeof row.social_links.__following_ids === 'string'
            ? row.social_links.__following_ids
            : null;
        const rowFollowingList = rowFollowingRaw !== null
          ? rowFollowingRaw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : null;

        if (rowFollowingList !== null) {
          followingCountMap.set(row.id, rowFollowingList.length);
          for (const targetId of rowFollowingList) {
            followersCountMap.set(targetId, (followersCountMap.get(targetId) || 0) + 1);
          }
        }

        if (myId && myId !== 'guest') {
          if (row.id === myId || (myEmail && rowEmail === myEmail)) {
            if (rowFollowingList !== null) {
              dbMyFollowing = rowFollowingList;
            }
          } else if (rowFollowingList && rowFollowingList.includes(myId)) {
            dbDerivedFollowers.push(row.id);
          }
        }

        if (rowEmail && !isOwnerUser(rowEmail, row.username) && row.role === 'admin') {
          newlyDiscoveredAdminEmails.push(rowEmail);
        }
      }

      const isRoleLocked = Date.now() < adminRoleMutationUntilRef.current;
      setPlatformUsers((prev) => {
        // Authoritatively build registered users directly from Supabase public.profiles (no stale localStorage-only accounts)
        const prevById = new Map<string, UserProfile>();
        for (const p of prev) {
          if (!LEGACY_MOCK_USER_IDS.has(p.id)) {
            prevById.set(p.id, p);
            if (p.email) prevById.set(p.email.toLowerCase(), p);
          }
        }
        const next: UserProfile[] = [];
        for (const row of rows) {
          const rowEmail = (row.email || '').trim().toLowerCase();
          if (!rowEmail || isOwnerUser(rowEmail, row.username)) continue;

          const prevMatch = prevById.get(row.id) || prevById.get(rowEmail);
          const resolvedRole: UserProfile['role'] =
            row.role === 'admin' || currentDelegated.includes(rowEmail)
              ? 'admin'
              : 'user';
          const effectiveRole = isRoleLocked && prevMatch ? prevMatch.role : resolvedRole;

          const rowLastSeen =
            row.last_seen ||
            (row.social_links && typeof row.social_links.__last_seen === 'string'
              ? row.social_links.__last_seen
              : prevMatch?.lastSeen);
          const rowOnline =
            row.id === myId ||
            presenceOnlineIdsRef.current.includes(row.id) ||
            isUserRecentlyOnline(rowLastSeen);
          const dbFollowers = followersCountMap.get(row.id);
          const dbFollowing = followingCountMap.get(row.id);

          next.push({
            ...GUEST_PROFILE,
            ...(prevMatch || {}),
            id: row.id,
            email: rowEmail,
            fullName: row.full_name || prevMatch?.fullName || rowEmail.split('@')[0],
            username: row.username || prevMatch?.username || rowEmail.split('@')[0],
            bio: row.bio || prevMatch?.bio || 'PulTok sosial şəbəkəsi istifadəçisi.',
            city: row.city || prevMatch?.city || 'Bakı, Azərbaycan',
            avatarUrl: row.avatar_url || prevMatch?.avatarUrl || IMAGES.avatar,
            coins: typeof row.coins === 'number' ? row.coins : (prevMatch?.coins ?? 50),
            isVip: typeof row.is_vip === 'boolean' ? row.is_vip : Boolean(prevMatch?.isVip),
            lastSeen: rowLastSeen,
            isOnline: rowOnline,
            joinedAt: prevMatch?.joinedAt || 'Supabase Üzvü',
            stats: {
              ...GUEST_PROFILE.stats,
              ...(prevMatch?.stats || {}),
              followers:
                typeof dbFollowers === 'number'
                  ? Math.max(prevMatch?.stats?.followers ?? 0, dbFollowers)
                  : (prevMatch?.stats?.followers ?? 0),
              following:
                typeof dbFollowing === 'number'
                  ? dbFollowing
                  : (prevMatch?.stats?.following ?? 0),
            },
            role: effectiveRole,
            badges:
              effectiveRole === 'admin'
                ? ['Admin', ...((prevMatch?.badges || ['Təsdiqlənmiş Üzv']).filter((b) => b !== 'Admin'))]
                : (prevMatch?.badges || ['Təsdiqlənmiş Üzv']).filter((b) => b !== 'Admin'),
          });
        }
        return next;
      });

      const recentFollowChange = Date.now() - lastFollowMutationAtRef.current < 4000;
      if (!recentFollowChange && dbMyFollowing !== null) {
        const resolvedFollowing: string[] = dbMyFollowing;
        setFollowingIds((prev) => {
          const same =
            prev.length === resolvedFollowing.length &&
            resolvedFollowing.every((id) => prev.includes(id));
          return same ? prev : resolvedFollowing;
        });
      }
      if (myId && myId !== 'guest' && dbDerivedFollowers.length > 0) {
        setFollowerIds((prev) => {
          const merged = Array.from(new Set([...prev, ...dbDerivedFollowers]));
          return merged.length === prev.length ? prev : merged;
        });
      }

      if (!isRoleLocked && newlyDiscoveredAdminEmails.length > 0) {
        setDelegatedAdminEmails((prev) => {
          const merged = new Set([...prev.map((e) => e.toLowerCase()), ...newlyDiscoveredAdminEmails]);
          return Array.from(merged);
        });
      }

      if (notify) {
        showToast(
          `Supabase-dən ${rows.length} qeydiyyatlı istifadəçi sinxronlaşdırıldı.`,
          'success'
        );
      }
    },
    [delegatedAdminEmails, showToast]
  );

  useEffect(() => {
    refreshProfilesRef.current = refreshSupabaseProfiles;
  }, [refreshSupabaseProfiles]);

  // Hydrate real posts, active live rooms, and registered profiles from Supabase on boot (strictly once on load)
  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    const syncPublicDataFromSupabase = () => {
      void refreshSupabaseProfiles(false);
      void fetchPostsFromSupabase().then((remotePosts) => {
        if (remotePosts.length > 0) {
          setPosts((prev) => {
            const map = new Map<string, PostItem>();
            for (const p of remotePosts) {
              if (!LEGACY_MOCK_POST_IDS.has(p.id)) map.set(p.id, p);
            }
            for (const l of prev) {
              if (!map.has(l.id) && !LEGACY_MOCK_POST_IDS.has(l.id)) {
                map.set(l.id, l);
              }
            }
            return Array.from(map.values());
          });
        }
      });
      void fetchActiveRoomsWithStatusFromSupabase().then((res) => {
        if (res.ok) {
          setLiveRooms((prev) => mergeRemoteActiveRooms(prev, res.rooms));
        }
      });
    };

    syncPublicDataFromSupabase();
  }, [mergeRemoteActiveRooms, refreshSupabaseProfiles]);

  // Sync payment receipts into AdminPanelView when an admin is active
  useEffect(() => {
    if (!isAdmin) return;
    void refreshSupabaseProfiles(false);
    void fetchPaymentsFromSupabase().then((remotePayments) => {
      if (remotePayments.length === 0) return;
      setPaymentRequests((prev) => {
        const mergedMap = new Map<string, PaymentReceiptRequest>();
        for (const item of remotePayments) {
          mergedMap.set(item.id, item);
        }
        for (const localItem of prev) {
          if (!mergedMap.has(localItem.id)) {
            mergedMap.set(localItem.id, localItem);
          }
        }
        return Array.from(mergedMap.values());
      });
      setUsedTransactionIds((prev) => {
        const merged = new Set(prev);
        for (const item of remotePayments) {
          if (item.normalizedTxId) {
            merged.add(item.normalizedTxId);
          }
        }
        return Array.from(merged);
      });
    });
  }, [isAdmin, activeTab, refreshSupabaseProfiles]);

  const leaderboardRank = Math.max(
    1,
    [...platformUsers]
      .sort((a, b) => b.coins - a.coins)
      .findIndex((u) => u.id === profile.id) + 1
  );

  // /admin URL, 5-click footer & mobile Back (popstate) SPA History API handler
  useEffect(() => {
    if (!authSessionChecked) return;

    const validTabs = new Set<AppTab>([
      'discover',
      'rooms',
      'profile',
      'tasks',
      'games',
      'leaderboard',
      'recommendations',
      'admin',
    ]);

    const syncAdminRoute = (fromBrowserNavigation = false) => {
      if (isAdminPath()) {
        if (isAdmin) {
          setActiveTab('admin');
        } else {
          window.history.replaceState({ pultokTab: 'discover' }, '', '/');
          setActiveTab('discover');
        }
        return;
      }

      if (fromBrowserNavigation) {
        const histState = window.history.state as {
          pultokTab?: AppTab;
          pultokRoot?: boolean;
        } | null;
        const candidateTab =
          histState?.pultokTab && validTabs.has(histState.pultokTab)
            ? histState.pultokTab
            : 'discover';
        const resolvedTab: AppTab =
          candidateTab === 'admin' && !isAdmin ? 'discover' : candidateTab;

        if (resolvedTab !== 'admin') {
          hasExitedAdminRef.current = true;
          try {
            window.sessionStorage.setItem(ADMIN_EXITED_SESSION_KEY, '1');
          } catch {
            // Ignore sessionStorage restrictions
          }
        }
        setActiveTab(resolvedTab);
        // Keep one in-app root history guard so mobile Back never jumps back to OAuth login
        if (histState?.pultokRoot) {
          try {
            window.history.pushState({ pultokTab: resolvedTab }, '', '/');
          } catch {
            // Ignore history API restrictions
          }
        }
        return;
      }

      if (activeTab === 'admin' && !isAdmin) {
        setActiveTab('discover');
      } else if (isOwner && !hasExitedAdminRef.current && activeTab !== 'admin') {
        setActiveTab('admin');
      }
    };

    syncAdminRoute(false);
    const onBrowserNav = () => syncAdminRoute(true);
    window.addEventListener('popstate', onBrowserNav);
    window.addEventListener('hashchange', onBrowserNav);
    return () => {
      window.removeEventListener('popstate', onBrowserNav);
      window.removeEventListener('hashchange', onBrowserNav);
    };
  }, [authSessionChecked, isAdmin, isOwner, activeTab]);

  const handleSelectTab = (tab: AppTab) => {
    if (tab !== 'discover' && !requireAuthenticatedUser()) {
      return;
    }
    if (tab !== 'admin') {
      hasExitedAdminRef.current = true;
      try {
        window.sessionStorage.setItem(ADMIN_EXITED_SESSION_KEY, '1');
      } catch {
        // Ignore sessionStorage restrictions
      }
    } else {
      hasExitedAdminRef.current = false;
      try {
        window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
    if (tab !== activeTab) {
      try {
        const targetUrl = tab === 'admin' ? '/admin' : '/';
        window.history.pushState({ pultokTab: tab }, '', targetUrl);
      } catch {
        // Ignore history API restrictions
      }
    }
    setActiveTab(tab);
  };

  const handleOpenSecretAdmin = () => {
    if (!isAdmin) return;
    void reconcileBalanceAndRoleFromSupabase(true);
    hasExitedAdminRef.current = false;
    try {
      window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
      if (!isAdminPath()) {
        window.history.pushState({ pultokTab: 'admin' }, '', '/admin');
      }
    } catch {
      // Ignore storage/history restrictions
    }
    setActiveTab('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitAdmin = () => {
    hasExitedAdminRef.current = true;
    try {
      window.sessionStorage.setItem(ADMIN_EXITED_SESSION_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
    handleSelectTab('discover');
  };

  const handleFooterCopyrightTap = () => {
    if (!isAdmin || !isOwner) return;
    const now = Date.now();
    const recent = footerClickTimestampsRef.current.filter((ts) => now - ts <= 3000);
    recent.push(now);
    if (recent.length >= 5) {
      footerClickTimestampsRef.current = [];
      handleOpenSecretAdmin();
      return;
    }
    footerClickTimestampsRef.current = recent;
  };

  const handleRequestPushPermission = useCallback(async () => {
    setIsSubscribingPush(true);
    try {
      const subResult = await createOrGetPushSubscription({
        requestIfDefault: true,
        oneSignalAppId: notificationPrefs.oneSignalAppId,
        userId: profile.id,
      });
      setPushPermission(subResult.permission);
      if (subResult.permission === 'granted') {
        setPushBannerDismissed(true);
        try {
          window.localStorage.setItem('pultok_push_prompt_dismissed_v1', '1');
        } catch {
          // Ignore storage error
        }
        if (profile.id !== 'guest') {
          void upsertPushSubscriptionToSupabase({
            userId: profile.id,
            userEmail: profile.email,
            endpoint: subResult.endpoint,
            p256dh: subResult.p256dh,
            auth: subResult.auth,
            subscription: subResult.subscription,
            deviceLabel:
              typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'web',
          });
        }
        showToast('Telefon və brauzer bildirişləri aktivləşdirildi!', 'success');
      } else if (subResult.permission === 'denied') {
        setPushBannerDismissed(true);
        showToast(
          'Bildiriş icazəsi brauzer ayarlarından bloklanıb. Zəhmət olmasa brauzer parametrlərindən açın.',
          'error'
        );
      }
    } finally {
      setIsSubscribingPush(false);
    }
  }, [notificationPrefs.oneSignalAppId, profile.email, profile.id, showToast]);

  const handleDismissPushBanner = useCallback(() => {
    setPushBannerDismissed(true);
    try {
      window.localStorage.setItem('pultok_push_prompt_dismissed_v1', '1');
    } catch {
      // Ignore
    }
  }, []);

  // Register Push Service Worker on load and sync PushSubscription for logged-in users
  useEffect(() => {
    void registerPushServiceWorker();
    if (isGuestUser || profile.id === 'guest' || pushPermission !== 'granted') return;

    void createOrGetPushSubscription({
      requestIfDefault: false,
      oneSignalAppId: notificationPrefs.oneSignalAppId,
      userId: profile.id,
    }).then((subResult) => {
      if (subResult.permission === 'granted') {
        void upsertPushSubscriptionToSupabase({
          userId: profile.id,
          userEmail: profile.email,
          endpoint: subResult.endpoint,
          p256dh: subResult.p256dh,
          auth: subResult.auth,
          subscription: subResult.subscription,
          deviceLabel:
            typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'web',
        });
      }
    });
  }, [
    isGuestUser,
    notificationPrefs.oneSignalAppId,
    profile.email,
    profile.id,
    pushPermission,
  ]);

  // Play looping incoming ringtone & vibration while an incoming call dialog is open
  useEffect(() => {
    if (!incomingCall) {
      soundFX.stopIncomingRingtone();
      return;
    }
    soundFX.startIncomingRingtone();
    return () => {
      soundFX.stopIncomingRingtone();
    };
  }, [incomingCall]);

  // Handle Service Worker notification actions (Answer / Decline / Join Live Room)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const onSwMessage = (event: MessageEvent) => {
      const msg = event.data as
        | {
            type?: string;
            action?: string;
            payload?: Record<string, unknown>;
          }
        | undefined;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'PULTOK_NOTIFICATION_ACTION' && msg.payload) {
        const payload = msg.payload;
        const action = msg.action || 'open';
        const actionType = String(payload.actionType || payload.type || '');
        if (actionType === 'incoming_call' && typeof payload.callId === 'string') {
          const callId = payload.callId;
          if (action === 'decline') {
            emitGlobalLiveSync('call_reject', { callId });
            void updateCallStatusInSupabase(callId, 'rejected');
            setIncomingCall((prev) => (prev?.callId === callId ? null : prev));
            return;
          }
          const callerId = String(payload.callerId || '');
          const callerUser = platformUsersRef.current.find((u) => u.id === callerId);
          setIncomingCall(null);
          setActiveCall({
            callId,
            callType: payload.callType === 'video' ? 'video' : 'voice',
            role: 'callee',
            status: 'connected',
            peerId: callerId || 'caller',
            peerEmail: String(payload.callerEmail || callerUser?.email || ''),
            peerName: String(
              payload.callerName || callerUser?.fullName || 'PulTok İstifadəçisi'
            ),
            peerUsername: String(
              payload.callerUsername || callerUser?.username || 'pultok'
            ),
            peerAvatarUrl: String(
              payload.callerAvatarUrl || callerUser?.avatarUrl || IMAGES.avatar
            ),
            ratePerMinute: Number(payload.ratePerMinute || 10),
          });
          emitGlobalLiveSync('call_accept', { callId });
          void updateCallStatusInSupabase(callId, 'connected');
        } else if (actionType === 'live_room' && typeof payload.roomId === 'string') {
          setPendingLiveRoomId(payload.roomId);
          setActiveTab('rooms');
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, [emitGlobalLiveSync]);

  // Deep-link entry when app opens cold from a background push notification tap
  useEffect(() => {
    if (isGuestUser || profile.id === 'guest' || handledPushDeepLinkRef.current) return;
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('pultokAction');
    if (!action) return;

    handledPushDeepLinkRef.current = true;
    if (action === 'join_room') {
      const roomId = params.get('roomId');
      if (roomId) {
        setPendingLiveRoomId(roomId);
        setActiveTab('rooms');
      }
    } else if (action === 'answer_call') {
      const callId = params.get('callId');
      if (callId) {
        const callerId = params.get('callerId') || 'caller';
        const callerUser = platformUsersRef.current.find((u) => u.id === callerId);
        setIncomingCall(null);
        setActiveCall({
          callId,
          callType: params.get('callType') === 'video' ? 'video' : 'voice',
          role: 'callee',
          status: 'connected',
          peerId: callerId,
          peerEmail: params.get('callerEmail') || callerUser?.email || '',
          peerName: params.get('callerName') || callerUser?.fullName || 'PulTok İstifadəçisi',
          peerUsername: params.get('callerUsername') || callerUser?.username || 'pultok',
          peerAvatarUrl:
            params.get('callerAvatarUrl') || callerUser?.avatarUrl || IMAGES.avatar,
          ratePerMinute: Number(params.get('ratePerMinute') || 10),
        });
        emitGlobalLiveSync('call_accept', { callId });
        void updateCallStatusInSupabase(callId, 'connected');
      }
    }

    try {
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState(null, '', cleanUrl || '/');
    } catch {
      // Ignore history error
    }
  }, [emitGlobalLiveSync, isGuestUser, profile.id]);

  const handleNotificationClick = useCallback((notif: AppNotification) => {
    if (!requireAuthenticatedUser()) return;
    setNotifications((prev) =>
      prev.map((item) => (item.id === notif.id ? { ...item, isRead: true } : item))
    );

    if (notif.targetType === 'message') {
      setActiveChatUserId(notif.targetId);
      setIsMessagesOpen(true);
      return;
    }

    if (notif.targetType === 'post') {
      const targetPost = posts.find((p) => p.id === notif.targetId);
      setActiveTab(targetPost && !targetPost.isSeed ? 'discover' : 'profile');
      if (isAdminPath()) {
        window.history.pushState(null, '', '/');
      }
      setFocusedPostId(notif.targetId);
      return;
    }

    if (notif.targetType === 'profile') {
      setHighlightedUserId(notif.targetId);
      setActiveTab('leaderboard');
      if (isAdminPath()) {
        window.history.pushState(null, '', '/');
      }
      return;
    }

    if (notif.targetType === 'tab' && notif.targetTab) {
      setActiveTab(notif.targetTab);
      if (isAdminPath()) {
        window.history.pushState(null, '', '/');
      }
    }
  }, [posts, requireAuthenticatedUser]);

  const isCategoryEnabled = useCallback(
    (type: NotificationType) => {
      if (type === 'message' || type === 'call') return notificationPrefs.messages;
      if (type === 'post') return notificationPrefs.posts;
      if (type === 'like' || type === 'comment' || type === 'gift') {
        return notificationPrefs.likesAndComments;
      }
      if (type === 'follow') return notificationPrefs.follows;
      return notificationPrefs.announcements;
    },
    [notificationPrefs]
  );

  const pushAppNotification = useCallback(
    (payload: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => {
      const nowLabel = new Date().toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const created: AppNotification = {
        ...payload,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isRead: false,
        createdAt: `Bu gün, ${nowLabel}`,
      };

      setNotifications((prev) => [created, ...prev]);
      void upsertNotificationToSupabase(created);

      const appliesToViewer =
        created.recipientId === 'all' || created.recipientId === profile.id;
      if (
        appliesToViewer &&
        notificationPrefs.pushEnabled &&
        isCategoryEnabled(created.type)
      ) {
        dispatchDevicePushNotification({
          title: created.title,
          body: created.body,
          tag: created.id,
          onClick: () => handleNotificationClick(created),
        });
      }
    },
    [handleNotificationClick, isCategoryEnabled, notificationPrefs.pushEnabled, profile.id]
  );

  useEffect(() => {
    pushAppNotificationRef.current = pushAppNotification;
  }, [pushAppNotification]);

  const handleMarkAllNotificationsRead = () => {
    if (!requireAuthenticatedUser()) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.recipientId === 'all' || n.recipientId === profile.id ? { ...n, isRead: true } : n
      )
    );
    void markNotificationsReadInSupabase(profile.id);
  };

  const visibleNotifications = notifications.filter((n) => {
    if (n.recipientId !== 'all' && n.recipientId !== profile.id) return false;
    return isCategoryEnabled(n.type);
  });

  const handleEmailPasswordLogin = async (payload: {
    identifier: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (hasMaliciousCodeInFields([payload.identifier, payload.password])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return { ok: false, error: SECURITY_XSS_SQL_NOTICE };
    }
    const cleanId = sanitizeUserText(payload.identifier).trim().toLowerCase().replace(/^@+/, '');
    const localAccounts = readStorage<LocalAuthRecord[]>(LOCAL_AUTH_ACCOUNTS_KEY, []);
    const matchedLocal = localAccounts.find(
      (acc) => acc.email.toLowerCase() === cleanId || acc.username.toLowerCase() === cleanId
    );

    const resolvedEmail =
      matchedLocal?.email ||
      (cleanId.includes('@') ? cleanId : isOwnerUsername(cleanId) ? ADMIN_EMAIL : '');

    let supabaseError: string | null = null;
    if (resolvedEmail) {
      const sbRes = await signInWithEmailPassword(resolvedEmail, payload.password);
      if (sbRes.user) {
        setAuthUser(sbRes.user);
        setAuthMode('authenticated');
        const sbUsername = sbRes.user.user_metadata?.username as string | undefined;
        if (isOwnerUser(sbRes.user.email, sbUsername)) {
          hasExitedAdminRef.current = false;
          try {
            window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
            window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
            window.history.pushState({ pultokTab: 'admin' }, '', '/admin');
          } catch {
            // Ignore restrictions
          }
          setIsAuthModalOpen(false);
          setActiveTab('admin');
        } else {
          try {
            window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
            window.history.pushState({ pultokTab: 'discover' }, '', '/');
          } catch {
            // Ignore restrictions
          }
        }
        return { ok: true };
      }
      supabaseError = sbRes.error;
    }

    if (matchedLocal) {
      const incomingHash = await hashPassword(payload.password);
      if (incomingHash === matchedLocal.passwordHash) {
        const isChiefLocal = isOwnerUser(matchedLocal.email, matchedLocal.username);
        const existingProfile = platformUsers.find(
          (u) =>
            u.id === matchedLocal.userId ||
            u.email.toLowerCase() === matchedLocal.email.toLowerCase()
        );
        if (isChiefLocal) {
          const chiefProfile: UserProfile = {
            ...(existingProfile || GUEST_PROFILE),
            id: existingProfile?.id || matchedLocal.userId || 'owner-izzet',
            email: matchedLocal.email,
            username: matchedLocal.username || ADMIN_USERNAME,
            fullName: existingProfile?.fullName || 'İzzet Novruzov',
            role: 'admin',
            badges: ['Baş Admin', 'Təsdiqlənmiş Üzv'],
            isVip: true,
            isOnline: true,
          };
          void syncProfileToSupabase(
            { id: chiefProfile.id, email: chiefProfile.email },
            {
              full_name: chiefProfile.fullName,
              username: chiefProfile.username,
              bio: chiefProfile.bio,
              city: chiefProfile.city,
              coins: chiefProfile.coins,
              cover_theme: chiefProfile.coverTheme,
              social_links: { ...chiefProfile.socialLinks },
              role: 'admin',
              is_vip: chiefProfile.isVip,
              avatar_url: chiefProfile.avatarUrl,
              last_seen: new Date().toISOString(),
            }
          ).then(() => void refreshSupabaseProfiles(false));
          hasExitedAdminRef.current = false;
          try {
            window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
            window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
            window.history.pushState({ pultokTab: 'admin' }, '', '/admin');
          } catch {
            // Ignore restrictions
          }
          setAuthMode('authenticated');
          setProfile(chiefProfile);
          setIsAuthModalOpen(false);
          setActiveTab('admin');
          showToast('Xoş gəldiniz, Baş Admin! İdarəetmə paneli avtomatik açıldı.', 'success');
          return { ok: true };
        }
        if (existingProfile) {
          const isDelegated =
            existingProfile.role === 'admin' ||
            delegatedAdminEmails.includes(existingProfile.email.toLowerCase());
          const syncedUser: UserProfile = {
            ...existingProfile,
            role: isDelegated ? 'admin' : 'user',
            badges: isDelegated
              ? ['Admin', ...existingProfile.badges.filter((b) => b !== 'Admin')]
              : existingProfile.badges.filter((b) => b !== 'Admin'),
            isOnline: true,
            lastSeen: new Date().toISOString(),
          };
          void syncProfileToSupabase(
            { id: syncedUser.id, email: syncedUser.email },
            {
              full_name: syncedUser.fullName,
              username: syncedUser.username,
              bio: syncedUser.bio,
              city: syncedUser.city,
              coins: syncedUser.coins,
              cover_theme: syncedUser.coverTheme,
              social_links: { ...syncedUser.socialLinks },
              role: syncedUser.role,
              is_vip: syncedUser.isVip,
              avatar_url: syncedUser.avatarUrl,
              last_seen: syncedUser.lastSeen,
            }
          ).then(() => void refreshSupabaseProfiles(false));
          try {
            window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
            window.history.pushState({ pultokTab: 'discover' }, '', '/');
          } catch {
            // Ignore restrictions
          }
          setAuthMode('authenticated');
          setProfile(syncedUser);
          showToast(`Xoş gəldiniz, ${existingProfile.fullName}!`, 'success');
          return { ok: true };
        }
      }
    }

    if (supabaseError && /email not confirmed/i.test(supabaseError)) {
      return {
        ok: false,
        error: 'Giriş etmək üçün e-poçt ünvanınıza göndərilən təsdiq linkinə klikləyin.',
      };
    }

    return {
      ok: false,
      error: 'E-poçt / istifadəçi adı və ya şifrə yanlışdır.',
    };
  };

  const handleQuickGmailLogin = async (
    rawEmail: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (hasMaliciousCodeInFields([rawEmail])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return { ok: false, error: SECURITY_XSS_SQL_NOTICE };
    }
    const cleanEmail = sanitizeUserText(rawEmail).trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return {
        ok: false,
        error: 'Zəhmət olmasa düzgün Gmail ünvanı daxil edin.',
      };
    }

    const sbDbRow = await fetchFreshBalanceAndRoleFromSupabase(cleanEmail);

    if (isOwnerUser(cleanEmail)) {
      const ownerProfile: UserProfile = {
        ...GUEST_PROFILE,
        id: sbDbRow?.id || 'owner-izzet',
        email: cleanEmail,
        role: 'admin',
        fullName: sbDbRow?.full_name || 'İzzet Novruzov',
        username: sbDbRow?.username || ADMIN_USERNAME,
        city: sbDbRow?.city || 'Bakı, Azərbaycan',
        bio: sbDbRow?.bio || 'PulTok sosial şəbəkəsi istifadəçisi.',
        avatarUrl: sbDbRow?.avatar_url || IMAGES.avatar,
        badges: ['Baş Admin', 'Təsdiqlənmiş Üzv'],
        isOnline: true,
        isVip: typeof sbDbRow?.is_vip === 'boolean' ? sbDbRow.is_vip : true,
        coins: typeof sbDbRow?.coins === 'number' ? sbDbRow.coins : 500,
      };
      void syncProfileToSupabase(
        { id: ownerProfile.id, email: cleanEmail },
        {
          full_name: ownerProfile.fullName,
          username: ownerProfile.username,
          bio: ownerProfile.bio,
          city: ownerProfile.city,
          coins: ownerProfile.coins,
          cover_theme: ownerProfile.coverTheme,
          social_links: { ...ownerProfile.socialLinks },
          role: 'admin',
          is_vip: ownerProfile.isVip,
          avatar_url: ownerProfile.avatarUrl,
        }
      );
      hasExitedAdminRef.current = false;
      try {
        window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
        window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
        window.history.pushState({ pultokTab: 'admin' }, '', '/admin');
      } catch {
        // Ignore restrictions
      }
      setAuthMode('authenticated');
      setProfile(ownerProfile);
      setIsAuthModalOpen(false);
      setActiveTab('admin');
      showToast('Xoş gəldiniz, Baş Admin! İdarəetmə paneli avtomatik açıldı.', 'success');
      return { ok: true };
    }

    const existingUser = platformUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail
    );

    if (existingUser || sbDbRow) {
      const baseUser: UserProfile = existingUser || {
        ...GUEST_PROFILE,
        id: sbDbRow!.id,
        email: cleanEmail,
        fullName: sbDbRow!.full_name || cleanEmail.split('@')[0],
        username: sbDbRow!.username || cleanEmail.split('@')[0],
        bio: sbDbRow!.bio || 'PulTok sosial şəbəkəsi istifadəçisi.',
        city: sbDbRow!.city || 'Bakı, Azərbaycan',
        coins: typeof sbDbRow!.coins === 'number' ? sbDbRow!.coins : 50,
        role: sbDbRow!.role === 'admin' ? 'admin' : 'user',
        badges:
          sbDbRow!.role === 'admin'
            ? ['Admin', 'Təsdiqlənmiş Üzv']
            : ['Təsdiqlənmiş Üzv'],
        isOnline: true,
        joinedAt: 'Supabase Üzvü',
      };
      const isDelegated =
        sbDbRow?.role === 'admin' ||
        baseUser.role === 'admin' ||
        delegatedAdminEmails.includes(cleanEmail);
      const resolvedUser: UserProfile = {
        ...baseUser,
        id: sbDbRow?.id || baseUser.id,
        fullName: sbDbRow?.full_name || baseUser.fullName,
        username: sbDbRow?.username || baseUser.username,
        avatarUrl: sbDbRow?.avatar_url || baseUser.avatarUrl,
        coins: typeof sbDbRow?.coins === 'number' ? sbDbRow.coins : baseUser.coins,
        isVip: typeof sbDbRow?.is_vip === 'boolean' ? sbDbRow.is_vip : baseUser.isVip,
        role: isDelegated ? 'admin' : 'user',
        badges: isDelegated
          ? ['Admin', ...baseUser.badges.filter((b) => b !== 'Admin')]
          : baseUser.badges.filter((b) => b !== 'Admin'),
        isOnline: true,
        lastSeen: new Date().toISOString(),
      };
      void syncProfileToSupabase(
        { id: resolvedUser.id, email: cleanEmail },
        {
          full_name: resolvedUser.fullName,
          username: resolvedUser.username,
          bio: resolvedUser.bio,
          city: resolvedUser.city,
          coins: resolvedUser.coins,
          cover_theme: resolvedUser.coverTheme,
          social_links: { ...resolvedUser.socialLinks },
          role: resolvedUser.role,
          is_vip: resolvedUser.isVip,
          avatar_url: resolvedUser.avatarUrl,
          last_seen: resolvedUser.lastSeen,
        }
      ).then(() => void refreshSupabaseProfiles(false));
      if (isDelegated && !delegatedAdminEmails.includes(cleanEmail)) {
        setDelegatedAdminEmails((prev) =>
          prev.includes(cleanEmail) ? prev : [...prev, cleanEmail]
        );
      }
      if (!existingUser) {
        setPlatformUsers((prev) => [resolvedUser, ...prev]);
      }
      try {
        window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
        window.history.pushState({ pultokTab: 'discover' }, '', '/');
      } catch {
        // Ignore restrictions
      }
      setAuthMode('authenticated');
      setProfile(resolvedUser);
      setIsAuthModalOpen(false);
      showToast(`Xoş gəldiniz, ${resolvedUser.fullName}!`, 'success');
      return { ok: true };
    }

    const localPart = cleanEmail.split('@')[0] || 'pultok_user';
    const derivedName = localPart
      .replace(/[._-]+/g, ' ')
      .replace(/\d+/g, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ') || localPart;
    const derivedUsername =
      localPart.toLowerCase().replace(/[^a-z0-9_.]/g, '_') || `user_${Date.now()}`;

    const isPreAuthorizedAdmin = delegatedAdminEmails.includes(cleanEmail);
    const newGmailUser: UserProfile = {
      ...GUEST_PROFILE,
      id: `user-gmail-${Date.now()}`,
      email: cleanEmail,
      role: isPreAuthorizedAdmin ? 'admin' : 'user',
      fullName: derivedName,
      username: derivedUsername,
      city: 'Bakı, Azərbaycan',
      bio: 'PulTok sosial şəbəkəsi istifadəçisi.',
      level: 1,
      xp: 0,
      coins: 50,
      withdrawableCoins: 0,
      isOnline: true,
      isVip: false,
      badges: isPreAuthorizedAdmin
        ? ['Admin', 'Təsdiqlənmiş Üzv']
        : ['Təsdiqlənmiş Üzv'],
      stats: { posts: 0, followers: 1, following: 0, coinsEarned: 50 },
      referralCount: 0,
      referralCoinsEarned: 0,
      joinedAt: 'Bu gün',
    };

    void syncProfileToSupabase(
      { id: newGmailUser.id, email: cleanEmail },
      {
        full_name: newGmailUser.fullName,
        username: newGmailUser.username,
        bio: newGmailUser.bio,
        city: newGmailUser.city,
        coins: newGmailUser.coins,
        cover_theme: newGmailUser.coverTheme,
        social_links: { ...newGmailUser.socialLinks },
        role: newGmailUser.role,
        is_vip: newGmailUser.isVip,
        avatar_url: newGmailUser.avatarUrl,
      }
    );
    try {
      window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
      window.history.pushState({ pultokTab: 'discover' }, '', '/');
    } catch {
      // Ignore restrictions
    }
    setPlatformUsers((prev) => [newGmailUser, ...prev]);
    setAuthMode('authenticated');
    setProfile(newGmailUser);
    setIsAuthModalOpen(false);
    showToast(`Xoş gəldiniz, ${newGmailUser.fullName}! Gmail ilə giriş tamamlandı.`, 'success');
    return { ok: true };
  };

  const handleRegisterUser = async (payload: {
    fullName: string;
    username: string;
    birthDate: string;
    email: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (
      hasMaliciousCodeInFields([
        payload.fullName,
        payload.username,
        payload.email,
        payload.password,
      ])
    ) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return { ok: false, error: SECURITY_XSS_SQL_NOTICE };
    }
    const safeFullName = sanitizeUserText(payload.fullName);
    const cleanEmail = sanitizeUserText(payload.email).trim().toLowerCase();
    const cleanUsername = (
      sanitizeUserText(payload.username) ||
      cleanEmail.split('@')[0] ||
      'pultok_user'
    )
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9_.]/g, '_');

    if (isOwnerUser(cleanEmail, cleanUsername)) {
      return {
        ok: false,
        error: 'Bu e-poçt və ya istifadəçi adı ilə birbaşa qeydiyyat mümkün deyil. Google ilə davam edin.',
      };
    }

    const localAccounts = readStorage<LocalAuthRecord[]>(LOCAL_AUTH_ACCOUNTS_KEY, []);
    if (localAccounts.some((acc) => acc.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Bu e-poçt ünvanı ilə artıq hesab mövcuddur.' };
    }
    if (localAccounts.some((acc) => acc.username.toLowerCase() === cleanUsername)) {
      return { ok: false, error: 'Bu istifadəçi adı artıq tutulub. Başqasını seçin.' };
    }

    const sbSignUp = await signUpWithEmailPassword({
      email: cleanEmail,
      password: payload.password,
      fullName: safeFullName || cleanUsername,
      username: cleanUsername,
      birthDate: payload.birthDate,
    });

    if (sbSignUp.error) {
      if (/already registered|already exists/i.test(sbSignUp.error)) {
        return {
          ok: false,
          error: 'Bu e-poçt ünvanı ilə artıq hesab qeydiyyatdan keçib. Daxil ol bölməsindən giriş edin.',
        };
      }
      if (/password/i.test(sbSignUp.error)) {
        return {
          ok: false,
          error: 'Şifrə ən azı 6 simvoldan ibarət olmalıdır.',
        };
      }
      if (/invalid.*email|unable to validate email/i.test(sbSignUp.error)) {
        return {
          ok: false,
          error: 'Zəhmət olmasa düzgün e-poçt ünvanı daxil edin.',
        };
      }
    }

    const userId = sbSignUp.user?.id || `user-${Date.now()}`;
    const passwordHash = await hashPassword(payload.password);

    try {
      window.localStorage.setItem(
        LOCAL_AUTH_ACCOUNTS_KEY,
        JSON.stringify([
          { userId, email: cleanEmail, username: cleanUsername, passwordHash },
          ...localAccounts,
        ])
      );
    } catch {
      // Ignore storage error
    }

    const isPreAuthorizedAdmin = delegatedAdminEmails.includes(cleanEmail);
    const newUser: UserProfile = {
      ...GUEST_PROFILE,
      id: userId,
      email: cleanEmail,
      fullName: safeFullName || cleanUsername,
      username: cleanUsername,
      birthDate: payload.birthDate,
      city: 'Bakı, Azərbaycan',
      bio: 'PulTok yeni üzvü. Paylaşım edir, Bilik Viktorinası oynayır və reytinq toplayıram.',
      level: 1,
      xp: 0,
      coins: 50,
      withdrawableCoins: 0,
      isOnline: true,
      isVip: false,
      role: isPreAuthorizedAdmin ? 'admin' : 'user',
      badges: isPreAuthorizedAdmin ? ['Admin', 'Yeni Üzv'] : ['Yeni Üzv'],
      stats: { posts: 0, followers: 1, following: 0, coinsEarned: 50 },
      referralCount: 0,
      referralCoinsEarned: 0,
      joinedAt: 'Bu gün',
    };

    if (sbSignUp.user && sbSignUp.hasSession) {
      setAuthUser(sbSignUp.user);
    }
    void syncProfileToSupabase(
      sbSignUp.user || { id: newUser.id, email: cleanEmail },
      {
        full_name: newUser.fullName,
        username: newUser.username,
        bio: newUser.bio,
        city: newUser.city,
        coins: newUser.coins,
        cover_theme: newUser.coverTheme,
        social_links: { ...newUser.socialLinks },
        role: newUser.role,
        is_vip: newUser.isVip,
        avatar_url: newUser.avatarUrl,
        birth_date: newUser.birthDate,
        last_seen: new Date().toISOString(),
      }
    ).then(() => void refreshSupabaseProfiles(false));

    try {
      window.history.replaceState({ pultokTab: 'discover', pultokRoot: true }, '', '/');
      window.history.pushState({ pultokTab: 'discover' }, '', '/');
    } catch {
      // Ignore restrictions
    }
    setPlatformUsers((prev) => [newUser, ...prev]);
    setAuthMode('authenticated');
    setProfile(newUser);
    pushAppNotification({
      recipientId: newUser.id,
      actorId: 'pultok',
      actorName: 'PulTok',
      actorUsername: 'pultok',
      type: 'announcement',
      title: 'PulTok-a xoş gəldiniz!',
      body:
        sbSignUp.user && !sbSignUp.hasSession
          ? 'Qeydiyyatınız tamamlandı! E-poçtunuza təsdiq linki göndərildi və +50 Sikkə hədiyyə edildi.'
          : 'Qeydiyyatınız tamamlandı. +50 PulTok Sikkəsi hədiyyə edildi.',
      targetType: 'tab',
      targetId: 'profile',
      targetTab: 'profile',
    });
    showToast(
      sbSignUp.user && !sbSignUp.hasSession
        ? `Xoş gəldiniz, ${newUser.fullName}! +50 Sikkə hədiyyə edildi (təsdiq e-poçtu göndərildi).`
        : `Xoş gəldiniz, ${newUser.fullName}! +50 PulTok Sikkəsi hədiyyə edildi.`,
      'success'
    );
    return { ok: true };
  };

  const handleSignOut = () => {
    hasExitedAdminRef.current = false;
    try {
      window.sessionStorage.removeItem(ADMIN_EXITED_SESSION_KEY);
    } catch {
      // Ignore sessionStorage restrictions
    }
    setAuthUser(null);
    setAuthMode('guest');
    setProfile(GUEST_PROFILE);
    setIsMessagesOpen(false);
    setIsEditProfileOpen(false);
    setCreateModalState({ isOpen: false, tab: 'reels', publishAsStory: false });
    setWalletModalState({ isOpen: false, tab: 'buy' });
    setActiveTab('discover');
    if (isAdminPath()) {
      window.history.replaceState(null, '', '/');
    }
  };

  const creditCoins = useCallback(
    (delta: number, source: string, txType: TransactionType = 'game_reward', notifyMsg?: string) => {
      lastCoinMutationAtRef.current = Date.now();
      setProfile((prev) => {
        const nextCoins = Math.max(0, prev.coins + delta);
        coinsRef.current = nextCoins;
        const earnedAdd = delta > 0 ? delta : 0;
        const nextXp = (prev.xp + (delta > 0 ? 4 : 1)) % 100;
        const levelUp = prev.xp + (delta > 0 ? 4 : 1) >= 100 ? 1 : 0;
        const updated: UserProfile = {
          ...prev,
          coins: nextCoins,
          xp: nextXp,
          level: prev.level + levelUp,
          stats: {
            ...prev.stats,
            coinsEarned: prev.stats.coinsEarned + earnedAdd,
          },
        };
        syncProfileToSupabase(
          authUser || { id: updated.id, email: updated.email },
          {
            full_name: updated.fullName,
            username: updated.username,
            bio: updated.bio,
            city: updated.city,
            coins: updated.coins,
            cover_theme: updated.coverTheme,
            social_links: { ...updated.socialLinks },
            role: updated.role,
          }
        );
        return updated;
      });

      setPlatformUsers((prev) =>
        prev.map((u) =>
          u.id === profile.id
            ? {
                ...u,
                coins: Math.max(0, u.coins + delta),
                stats: {
                  ...u.stats,
                  coinsEarned: u.stats.coinsEarned + (delta > 0 ? delta : 0),
                },
              }
            : u
        )
      );

      const nowLabel = new Date().toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const newTx: CoinTransaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: profile.id,
        userName: profile.fullName,
        type: txType,
        source,
        amount: delta,
        createdAt: `Bu gün, ${nowLabel}`,
      };
      setTransactions((prev) => [newTx, ...prev]);

      if (authUser) {
        insertTransactionToSupabase({
          id: newTx.id,
          user_id: newTx.userId,
          user_name: newTx.userName,
          type: newTx.type,
          source: newTx.source,
          amount: newTx.amount,
        });
      }

      if (notifyMsg) {
        showToast(notifyMsg, 'success');
      } else if (delta > 0) {
        showToast(`+${delta} PulTok Sikkəsi qazandınız (${source})!`, 'success');
      }
    },
    [authUser, profile.fullName, profile.id, showToast]
  );

  const handleSaveProfile = (updated: Partial<UserProfile>): boolean => {
    if (!requireAuthenticatedUser()) return false;
    if (
      hasMaliciousCodeInFields([
        updated.bio,
        updated.fullName,
        updated.username,
        updated.city,
        updated.avatarUrl,
        updated.birthDate,
        updated.socialLinks?.instagram,
        updated.socialLinks?.tiktok,
        updated.socialLinks?.youtube,
      ]) ||
      !isSafeMediaUrl(updated.avatarUrl)
    ) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }
    if (
      hasBlockedContentInFields(
        [updated.bio, updated.fullName, updated.username, updated.city],
        isModerationExempt
      )
    ) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return false;
    }

    const sanitizedUpdate: Partial<UserProfile> = {
      ...updated,
      fullName:
        updated.fullName !== undefined ? sanitizeUserText(updated.fullName) : undefined,
      username:
        updated.username !== undefined
          ? sanitizeUserText(updated.username).replace(/[^a-zA-Z0-9_.]/g, '_')
          : undefined,
      bio: updated.bio !== undefined ? sanitizeUserText(updated.bio) : undefined,
      city: updated.city !== undefined ? sanitizeUserText(updated.city) : undefined,
      avatarUrl:
        updated.avatarUrl !== undefined && updated.avatarUrl.trim()
          ? updated.avatarUrl.trim()
          : undefined,
      birthDate:
        updated.birthDate !== undefined
          ? sanitizeUserText(updated.birthDate)
          : undefined,
      socialLinks: updated.socialLinks
        ? {
            instagram: sanitizeUserText(updated.socialLinks.instagram || ''),
            tiktok: sanitizeUserText(updated.socialLinks.tiktok || ''),
            youtube: sanitizeUserText(updated.socialLinks.youtube || ''),
          }
        : undefined,
    };

    setProfile((prev) => {
      const mergedSocialLinks: SocialLinks = sanitizedUpdate.socialLinks
        ? {
            ...sanitizedUpdate.socialLinks,
            ...(prev.socialLinks.__following_ids
              ? { __following_ids: prev.socialLinks.__following_ids }
              : {}),
          }
        : prev.socialLinks;
      const next = { ...prev, ...sanitizedUpdate, socialLinks: mergedSocialLinks };
      const socialLinksForDb: Record<string, string> = {
        instagram: mergedSocialLinks.instagram,
        tiktok: mergedSocialLinks.tiktok,
        youtube: mergedSocialLinks.youtube,
        ...(mergedSocialLinks.__following_ids
          ? { __following_ids: mergedSocialLinks.__following_ids }
          : {}),
      };
      syncProfileToSupabase(
        authUser || { id: next.id, email: next.email },
        {
          full_name: next.fullName,
          username: next.username,
          bio: next.bio,
          city: next.city,
          coins: next.coins,
          cover_theme: next.coverTheme,
          social_links: socialLinksForDb,
          role: next.role,
          is_vip: next.isVip,
          avatar_url: next.avatarUrl,
          birth_date: next.birthDate,
        }
      );
      return next;
    });
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === profile.id ? { ...u, ...sanitizedUpdate } : u))
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.authorId === profile.id
          ? {
              ...p,
              authorName: sanitizedUpdate.fullName ?? p.authorName,
              authorUsername: sanitizedUpdate.username ?? p.authorUsername,
              authorAvatarUrl: sanitizedUpdate.avatarUrl ?? p.authorAvatarUrl,
            }
          : p
      )
    );
    showToast('Profil məlumatlarınız yeniləndi.', 'success');
    return true;
  };

  const handleToggleLike = (postId: string) => {
    if (!requireAuthenticatedUser()) return;
    const targetPost = posts.find((p) => p.id === postId);
    const willLike = targetPost ? !targetPost.isLiked : false;

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const liked = !p.isLiked;
        const updatedPost: PostItem = {
          ...p,
          isLiked: liked,
          likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1),
        };
        void upsertPostToSupabase(updatedPost);
        return updatedPost;
      })
    );

    if (targetPost && willLike) {
      pushAppNotification({
        recipientId: targetPost.authorId || profile.id,
        actorId: profile.id,
        actorName: profile.fullName,
        actorUsername: profile.username,
        type: 'like',
        title: `${profile.fullName} paylaşımınızı bəyəndi`,
        body: `"${targetPost.title}" paylaşımınız bəyənildi.`,
        targetType: 'post',
        targetId: targetPost.id,
      });
    }
  };

  const handleAddComment = (postId: string, text: string): boolean => {
    if (!requireAuthenticatedUser()) return false;
    if (hasMaliciousCodeInFields([text])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }
    if (hasBlockedContentInFields([text], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return false;
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'comment', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return false;
    }
    const safeText = sanitizeUserText(text);
    if (!safeText) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }

    const targetPost = posts.find((p) => p.id === postId);
    const newComment: PostComment = {
      id: `c-${Date.now()}`,
      authorName: profile.fullName,
      authorUsername: profile.username,
      text: safeText,
      createdAt: 'İndi',
    };

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const list = [...(p.commentsList || []), newComment];
        const updatedPost: PostItem = {
          ...p,
          commentsList: list,
          comments: p.comments + 1,
        };
        void upsertPostToSupabase(updatedPost);
        return updatedPost;
      })
    );

    if (targetPost) {
      pushAppNotification({
        recipientId: targetPost.authorId || profile.id,
        actorId: profile.id,
        actorName: profile.fullName,
        actorUsername: profile.username,
        type: 'comment',
        title: `${profile.fullName} paylaşımınıza şərh yazdı`,
        body: `"${targetPost.title}": ${safeText}`,
        targetType: 'post',
        targetId: targetPost.id,
      });
    }
    showToast('Şərhiniz əlavə edildi.', 'success');
    return true;
  };

  const handleAddPost = (payload: {
    title: string;
    caption: string;
    category: string;
    mediaType: 'post' | 'short';
    mediaKind?: 'image' | 'video' | 'text';
    imageUrl?: string;
    carouselImages?: string[];
    videoUrl?: string;
    filterId?: StudioFilterId;
    textOverlay?: string;
    textOverlayPos?: 'top' | 'center' | 'bottom';
    audioTrack?: string;
    hashtags?: string[];
  }): boolean => {
    if (!requireAuthenticatedUser()) return false;
    const rawTitle = payload.title.trim();
    const rawCaption = payload.caption.trim();
    const rawTextOverlay = payload.textOverlay?.trim() || '';
    const rawAudioTrack = payload.audioTrack?.trim() || '';
    const rawHashtags = (payload.hashtags || []).map((t) => t.trim()).filter(Boolean);

    if (
      hasMaliciousCodeInFields([
        rawTitle,
        rawCaption,
        rawTextOverlay,
        rawAudioTrack,
        ...rawHashtags,
        payload.imageUrl,
        payload.videoUrl,
        ...(payload.carouselImages || []),
      ])
    ) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }

    if (
      hasBlockedContentInFields(
        [rawTitle, rawCaption, rawTextOverlay, ...rawHashtags],
        isModerationExempt
      )
    ) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return false;
    }

    const rateCheck = checkSecurityRateLimit(profile.id, 'post', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return false;
    }

    const isAllowedMediaSrc = (src: string) => {
      const s = src.trim();
      return (
        s.startsWith('https://') ||
        s.startsWith('http://') ||
        s.startsWith('data:image/') ||
        s.startsWith('data:video/') ||
        s.startsWith('blob:')
      );
    };

    const cleanTitle = sanitizeUserText(rawTitle);
    const cleanCaption = sanitizeUserText(rawCaption);
    const cleanOverlay = rawTextOverlay ? sanitizeUserText(rawTextOverlay) : undefined;
    const cleanAudioTrack = rawAudioTrack ? sanitizeUserText(rawAudioTrack) : undefined;
    const cleanHashtags = rawHashtags
      .map((tag) => sanitizeUserText(tag))
      .filter(Boolean)
      .slice(0, 8);

    const safeCarousel = (payload.carouselImages || [])
      .map((u) => u.trim())
      .filter((u) => u && isAllowedMediaSrc(u))
      .slice(0, 5);
    const safeImageUrl =
      payload.imageUrl && isAllowedMediaSrc(payload.imageUrl)
        ? payload.imageUrl.trim()
        : safeCarousel[0];
    const safeVideoUrl =
      payload.videoUrl && isAllowedMediaSrc(payload.videoUrl)
        ? payload.videoUrl.trim()
        : undefined;

    const hasImage = Boolean(safeImageUrl || safeCarousel.length > 0);
    const hasVideo = Boolean(safeVideoUrl);

    if (!cleanTitle && !cleanCaption && !hasImage && !hasVideo) {
      showToast(
        'Boş paylaşım etmək olmaz! Zəhmət olmasa başlıq, təsvir və ya foto/video əlavə edin.',
        'error'
      );
      return false;
    }

    const resolvedTitle =
      cleanTitle || (cleanCaption ? cleanCaption.slice(0, 60) : 'Yeni Paylaşım');

    const resolvedKind: 'image' | 'video' | 'text' =
      payload.mediaKind || (hasVideo ? 'video' : hasImage ? 'image' : 'text');

    const newPost: PostItem = {
      id: `post-${Date.now()}`,
      authorId: profile.id,
      authorName: profile.fullName,
      authorUsername: profile.username,
      authorAvatarUrl: profile.avatarUrl,
      authorIsVip: Boolean(profile.isVip),
      type: payload.mediaType,
      mediaKind: resolvedKind,
      title: resolvedTitle,
      caption: cleanCaption || '',
      imageUrl: safeImageUrl,
      carouselImages: safeCarousel.length > 1 ? safeCarousel : undefined,
      videoUrl: safeVideoUrl,
      filterId: payload.filterId,
      textOverlay: cleanOverlay,
      textOverlayPos: cleanOverlay ? payload.textOverlayPos || 'center' : undefined,
      audioTrack: cleanAudioTrack,
      hashtags: cleanHashtags.length > 0 ? cleanHashtags : undefined,
      category: payload.category,
      likes: 0,
      comments: 0,
      commentsList: [],
      views: '1',
      viewCount: 1,
      giftsReceivedCoins: 0,
      duration: payload.mediaType === 'short' ? '0:30' : undefined,
      isLiked: false,
      isSeed: false,
      createdAt: 'İndi',
    };

    setPosts((prev) => [newPost, ...prev]);
    void upsertPostToSupabase(newPost);
    setProfile((prev) => ({
      ...prev,
      stats: { ...prev.stats, posts: prev.stats.posts + 1 },
    }));
    setPlatformUsers((prev) =>
      prev.map((u) =>
        u.id === profile.id ? { ...u, stats: { ...u.stats, posts: u.stats.posts + 1 } } : u
      )
    );

    // Notify all followers about the creator's new post
    platformUsers
      .filter((u) => u.id !== profile.id)
      .forEach((follower) => {
        pushAppNotification({
          recipientId: follower.id,
          actorId: profile.id,
          actorName: profile.fullName,
          actorUsername: profile.username,
          type: 'post',
          title: `${profile.fullName} yeni paylaşım etdi`,
          body: resolvedTitle,
          targetType: 'post',
          targetId: newPost.id,
        });
      });

    creditCoins(
      POST_REWARD_COINS,
      `Paylaşım: ${resolvedTitle.slice(0, 28)}`,
      'post_reward',
      `Paylaşım dərc olundu! +${POST_REWARD_COINS} PulTok Sikkəsi (Reytinq Xalı) qazandınız.`
    );
    return true;
  };

  const handleToggleFollowCreator = (targetUserId: string) => {
    if (!requireAuthenticatedUser()) return;
    const targetUser = platformUsers.find((u) => u.id === targetUserId);
    if (!targetUser || targetUserId === profile.id) return;

    const alreadyFollowing = followingIds.includes(targetUserId);
    const nextFollowingIds = alreadyFollowing
      ? followingIds.filter((id) => id !== targetUserId)
      : [...followingIds, targetUserId];
    lastFollowMutationAtRef.current = Date.now();
    setFollowingIds(nextFollowingIds);

    setProfile((prev) => {
      const followingCsv = nextFollowingIds.join(',');
      const updatedSocialLinks: SocialLinks = {
        ...prev.socialLinks,
        __following_ids: followingCsv,
      };
      const socialLinksForDb: Record<string, string> = {
        instagram: updatedSocialLinks.instagram,
        tiktok: updatedSocialLinks.tiktok,
        youtube: updatedSocialLinks.youtube,
        __following_ids: followingCsv,
      };
      const updatedProfile = {
        ...prev,
        socialLinks: updatedSocialLinks,
        stats: {
          ...prev.stats,
          following: alreadyFollowing
            ? Math.max(0, prev.stats.following - 1)
            : prev.stats.following + 1,
        },
      };
      void syncProfileToSupabase(authUser, {
        full_name: updatedProfile.fullName,
        username: updatedProfile.username,
        bio: updatedProfile.bio,
        city: updatedProfile.city,
        coins: updatedProfile.coins,
        cover_theme: updatedProfile.coverTheme,
        social_links: socialLinksForDb,
        role: updatedProfile.role,
      });
      return updatedProfile;
    });

    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (u.id === targetUserId) {
          return {
            ...u,
            stats: {
              ...u.stats,
              followers: alreadyFollowing
                ? Math.max(0, u.stats.followers - 1)
                : u.stats.followers + 1,
            },
          };
        }
        return u;
      })
    );

    emitGlobalLiveSync('follow_sync', {
      actorId: profile.id,
      targetUserId,
      following: !alreadyFollowing,
    });

    if (!alreadyFollowing) {
      pushAppNotification({
        recipientId: targetUserId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorUsername: profile.username,
        type: 'follow',
        title: 'Yeni izləyici',
        body: `${profile.fullName} (@${profile.username}) sizi izləməyə başladı.`,
        targetType: 'profile',
        targetId: profile.id,
      });
      showToast(`${targetUser.fullName} izlənilir!`, 'success');
    } else {
      showToast(`${targetUser.fullName} izləmədən çıxarıldı.`, 'success');
    }
  };

  const handlePublishStory = (payload: {
    mediaType: 'image' | 'video' | 'text';
    mediaUrl?: string;
    text?: string;
    bgGradient?: string;
  }): boolean => {
    if (!requireAuthenticatedUser()) return false;
    if (hasMaliciousCodeInFields([payload.text, payload.mediaUrl])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }
    if (hasBlockedContentInFields([payload.text], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return false;
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'post', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return false;
    }
    const safeText = payload.text ? sanitizeUserText(payload.text) : undefined;

    const newStory: StoryItem = {
      id: `story-${Date.now()}`,
      authorId: profile.id,
      authorName: profile.fullName,
      authorUsername: profile.username,
      authorAvatarUrl: profile.avatarUrl,
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaUrl,
      text: safeText,
      bgGradient: payload.bgGradient,
      createdAt: 'İndi',
    };
    setStories((prev) => [newStory, ...prev]);
    showToast('Statusunuz / Hekayəniz hamı üçün paylaşıldı!', 'success');
    return true;
  };

  const handleCreateRoom = (payload: {
    title: string;
    category: string;
    themeId?: RoomThemeId;
    entryPrice?: number;
    seatsLocked?: boolean;
  }) => {
    if (!requireAuthenticatedUser()) return '';
    if (hasMaliciousCodeInFields([payload.title, payload.category])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return '';
    }
    if (hasBlockedContentInFields([payload.title], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return '';
    }
    const safeTitle = sanitizeUserText(payload.title) || 'Canlı Otaq';
    const entryPrice = Math.max(0, Math.floor(Number(payload.entryPrice) || 0));
    const seatsLocked = Boolean(payload.seatsLocked);

    const newRoomId = `room-${Date.now()}`;
    const newRoom: LiveRoom = {
      id: newRoomId,
      title: safeTitle,
      category: payload.category,
      themeId: payload.themeId || 'baku_night',
      roomType: 'voice',
      isVipRoom: Boolean(
        profile.isVip || payload.category.includes('VIP') || entryPrice > 0
      ),
      hostMuted: false,
      seatsLocked,
      entryPrice,
      maxParticipants: 80,
      totalGiftsCoins: 0,
      isActive: true,
      ownerId: profile.id,
      ownerName: profile.fullName,
      ownerUsername: profile.username,
      ownerAvatarUrl: profile.avatarUrl,
      participantCount: 1,
      createdAt: 'İndi yaradıldı',
      seats: Array.from({ length: 8 }, (_, i) => ({
        seatNumber: i + 1,
        isMuted: false,
        isLocked: seatsLocked,
      })),
      messages: [
        {
          id: `rm-${Date.now()}`,
          senderId: profile.id,
          senderName: profile.fullName,
          senderUsername: profile.username,
          text: `${profile.fullName} "${safeTitle}" VIP otağını açdı. Xoş gəlmisiniz!`,
          type: 'system',
          createdAt: 'İndi',
        },
      ],
    };
    explicitlyClosedRoomIdsRef.current.delete(newRoomId);
    recentLocalRoomCreatedAtRef.current[newRoomId] = Date.now();
    setLiveRooms((prev) => [newRoom, ...prev]);
    void upsertRoomToSupabase(newRoom).then((ok) => {
      if (!ok) {
        window.setTimeout(() => {
          void upsertRoomToSupabase(newRoom);
        }, 1500);
      }
    });
    emitGlobalLiveSync('room_upsert', { room: newRoom });
    emitGlobalLiveSync('live_room_push_alert', {
      roomId: newRoom.id,
      roomTitle: safeTitle,
      hostId: profile.id,
      hostName: profile.fullName,
    });
    void triggerSupabasePushNotification({
      broadcastAll: true,
      excludeUserId: profile.id,
      eventType: 'live_room',
      title: '🔴 Canlı Yayım Başladı!',
      body: `${profile.fullName} yeni canlı otaq açdı!`,
      url: 'https://pultok.com',
      data: {
        type: 'live_room',
        roomId: newRoom.id,
        hostId: profile.id,
        hostName: profile.fullName,
      },
    });
    showToast(`"${safeTitle}" canlı otağı açıldı!`, 'success');
    return newRoomId;
  };

  const handleStartLiveBroadcast = (
    customTitle?: string,
    customCategory?: string,
    studioOptions?: {
      filterId?: StudioFilterId;
      mirrored?: boolean;
      lightBoost?: boolean;
    }
  ): string => {
    if (!requireAuthenticatedUser()) return '';
    const rawTitle = (customTitle || `${profile.fullName} · Canlı Yayım`).trim();
    if (hasMaliciousCodeInFields([rawTitle])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return '';
    }
    if (hasBlockedContentInFields([rawTitle], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return '';
    }
    const resolvedTitle = sanitizeUserText(rawTitle) || `${profile.fullName} · Canlı Yayım`;

    const newRoomId = `live-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newLiveRoom: LiveRoom = {
      id: newRoomId,
      title: resolvedTitle,
      category: customCategory || '🔥 Populyar',
      themeId: 'neon_party',
      roomType: 'video',
      isLiveVideoBroadcast: true,
      isVipRoom: Boolean(profile.isVip),
      initialFilterId: studioOptions?.filterId,
      initialMirrored: studioOptions?.mirrored,
      initialLightBoost: studioOptions?.lightBoost,
      entryPrice: 0,
      maxParticipants: 500,
      totalGiftsCoins: 0,
      isActive: true,
      ownerId: profile.id,
      ownerName: profile.fullName,
      ownerUsername: profile.username,
      ownerAvatarUrl: profile.avatarUrl,
      participantCount: 1,
      createdAt: 'İndi canlıda',
      seats: Array.from({ length: 8 }, (_, i) => ({
        seatNumber: i + 1,
        isMuted: false,
      })),
      messages: [
        {
          id: `rm-live-${Date.now()}`,
          senderId: profile.id,
          senderName: profile.fullName,
          senderUsername: profile.username,
          text: `${profile.fullName} canlı video yayımı başlatdı!`,
          type: 'system',
          createdAt: 'İndi',
        },
      ],
    };

    explicitlyClosedRoomIdsRef.current.delete(newRoomId);
    recentLocalRoomCreatedAtRef.current[newRoomId] = Date.now();
    setLiveRooms((prev) => [newLiveRoom, ...prev]);
    void upsertRoomToSupabase(newLiveRoom).then((ok) => {
      if (!ok) {
        window.setTimeout(() => {
          void upsertRoomToSupabase(newLiveRoom);
        }, 1500);
      }
    });
    emitGlobalLiveSync('room_upsert', { room: newLiveRoom });
    emitGlobalLiveSync('live_room_push_alert', {
      roomId: newLiveRoom.id,
      roomTitle: resolvedTitle,
      hostId: profile.id,
      hostName: profile.fullName,
    });
    void triggerSupabasePushNotification({
      broadcastAll: true,
      excludeUserId: profile.id,
      eventType: 'live_room',
      title: '🔴 Canlı Yayım Başladı!',
      body: `${profile.fullName} yeni canlı otaq açdı!`,
      url: 'https://pultok.com',
      data: {
        type: 'live_room',
        roomId: newLiveRoom.id,
        hostId: profile.id,
        hostName: profile.fullName,
      },
    });
    showToast('Canlı yayımınız başladı!', 'success');
    return newRoomId;
  };

  const handleEndLiveBroadcast = (roomId: string) => {
    if (!requireAuthenticatedUser()) return;
    explicitlyClosedRoomIdsRef.current.add(roomId);
    syncedRemoteRoomIdsRef.current.delete(roomId);
    setLiveRooms((prev) => prev.filter((r) => r.id !== roomId));
    void deleteRoomFromSupabase(roomId);
    emitGlobalLiveSync('room_remove', { roomId });
    showToast('Otaq bağlandı.', 'success');
  };

  const handleEnterRoom = (roomId: string): boolean => {
    if (!requireAuthenticatedUser()) return false;
    const room = liveRooms.find((r) => r.id === roomId);
    if (!room) {
      showToast('Otaq tapılmadı.', 'error');
      return false;
    }
    if (room.isActive === false) {
      showToast('Bu otaq hazırda admin tərəfindən bağlanıb.', 'error');
      return false;
    }
    if (
      typeof room.maxParticipants === 'number' &&
      room.maxParticipants > 0 &&
      room.participantCount >= room.maxParticipants &&
      room.ownerId !== profile.id &&
      !paidRoomIds.includes(roomId)
    ) {
      showToast('Bu otaqda maksimum iştirakçı limiti dolub.', 'error');
      return false;
    }

    const entryPrice = room.entryPrice || 0;
    const isExempt = room.ownerId === profile.id || isAdmin || isOwner || paidRoomIds.includes(roomId);
    if (entryPrice > 0 && !isExempt) {
      if (profile.coins < entryPrice) {
        showToast(
          `Bu otağa giriş üçün ${entryPrice} PulTok Sikkəsi tələb olunur (balansınız: ${profile.coins}).`,
          'error'
        );
        return false;
      }
      creditCoins(
        -entryPrice,
        `Otaq Girişi: ${room.title}`,
        'room_entry',
        `"${room.title}" otağına qoşuldunuz (-${entryPrice} Sikkə).`
      );
      setPaidRoomIds((prev) => [...prev, roomId]);
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (profile.id !== 'guest') {
      const entryText = `👑 ${profile.fullName} qızıl avtomobillə otağa daxil oldu!`;
      const nextRoom: LiveRoom = {
        ...room,
        messages: [
          ...room.messages,
          {
            id: `rm-vip-${Date.now()}`,
            senderId: profile.id,
            senderName: profile.fullName,
            senderUsername: profile.username,
            senderIsVip: Boolean(profile.isVip || profile.level >= 5 || isAdmin || isOwner),
            text: entryText,
            type: 'vip_entry',
            createdAt: nowLabel,
          },
        ],
      };
      setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? nextRoom : r)));
      void upsertRoomToSupabase(nextRoom);
      emitGlobalLiveSync('room_upsert', { room: nextRoom });
    }

    return true;
  };

  const handleJoinLeaveSeat = (roomId: string, seatNumber: number) => {
    if (!requireAuthenticatedUser()) return;
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    const targetSeat = targetRoom.seats.find((s) => s.seatNumber === seatNumber);
    if (!targetSeat) return;

    const isHostOrAdmin = targetRoom.ownerId === profile.id || isAdmin || isOwner;
    const isLeavingThisSeat = targetSeat.occupantId === profile.id;

    if (targetSeat.occupantId && !isLeavingThisSeat) {
      return;
    }

    if ((targetSeat.isLocked || targetRoom.seatsLocked) && !isLeavingThisSeat && !isHostOrAdmin) {
      showToast('Bu mikrofon oturacağı kilidlidir (yalnız dəvətlilər üçün).', 'error');
      return;
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const updatedSeats = targetRoom.seats.map((s) => {
      if (s.occupantId === profile.id) {
        return { seatNumber: s.seatNumber, isMuted: false, isLocked: s.isLocked };
      }
      if (s.seatNumber === seatNumber && !isLeavingThisSeat) {
        return {
          seatNumber: s.seatNumber,
          occupantId: profile.id,
          occupantName: profile.fullName,
          occupantUsername: profile.username,
          occupantAvatarUrl: profile.avatarUrl,
          occupantIsVip: Boolean(profile.isVip || isAdmin || isOwner),
          isMuted: false,
          isHost: targetRoom.ownerId === profile.id,
          isLocked: false,
        };
      }
      return s;
    });

    const sysText = isLeavingThisSeat
      ? `${profile.fullName} #${seatNumber} mikrofon oturacağından ayrıldı.`
      : `${profile.fullName} #${seatNumber} mikrofon oturacağına əyləşdi.`;

    const updatedRoom: LiveRoom = {
      ...targetRoom,
      seats: updatedSeats,
      messages: [
        ...targetRoom.messages,
        {
          id: `rm-sys-${Date.now()}`,
          senderId: profile.id,
          senderName: profile.fullName,
          senderUsername: profile.username,
          text: sysText,
          type: 'system',
          createdAt: nowLabel,
        },
      ],
    };

    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
  };

  const handleToggleSeatMute = (roomId: string) => {
    if (!requireAuthenticatedUser()) return;
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    const mySeat = targetRoom.seats.find((s) => s.occupantId === profile.id);
    const updatedRoom: LiveRoom = mySeat
      ? {
          ...targetRoom,
          seats: targetRoom.seats.map((s) =>
            s.occupantId === profile.id ? { ...s, isMuted: !s.isMuted } : s
          ),
        }
      : targetRoom.ownerId === profile.id
      ? {
          ...targetRoom,
          hostMuted: !targetRoom.hostMuted,
        }
      : targetRoom;

    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
  };

  const handleToggleSeatLock = (roomId: string, seatNumber?: number) => {
    if (!requireAuthenticatedUser()) return;
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    if (targetRoom.ownerId !== profile.id && !isAdmin && !isOwner) {
      showToast('Oturacaqları yalnız otaq sahibi və ya admin kilidləyə bilər.', 'error');
      return;
    }

    const updatedRoom: LiveRoom =
      typeof seatNumber === 'number'
        ? {
            ...targetRoom,
            seats: targetRoom.seats.map((s) =>
              s.seatNumber === seatNumber ? { ...s, isLocked: !s.isLocked } : s
            ),
          }
        : (() => {
            const nextLocked = !targetRoom.seatsLocked;
            return {
              ...targetRoom,
              seatsLocked: nextLocked,
              seats: targetRoom.seats.map((s) =>
                s.occupantId ? s : { ...s, isLocked: nextLocked }
              ),
            };
          })();

    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    if (typeof seatNumber === 'number') {
      const targetSeat = updatedRoom.seats.find((s) => s.seatNumber === seatNumber);
      showToast(
        targetSeat?.isLocked
          ? `#${seatNumber} oturacağı kilidləndi (yalnız dəvətlilər).`
          : `#${seatNumber} oturacağının kilidi açıldı.`,
        'success'
      );
    } else {
      showToast(
        updatedRoom.seatsLocked
          ? 'Boş oturacaqlar kilidləndi (dəvətli rejimi).'
          : 'Bütün boş oturacaqlar hamı üçün açıldı.',
        'success'
      );
    }
  };

  const handleUpdateRoomEntryPrice = (roomId: string, nextPrice: number) => {
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    if (targetRoom.ownerId !== profile.id && !isAdmin && !isOwner) return;
    const cleanPrice = Math.max(0, Math.min(5000, Math.floor(Number(nextPrice) || 0)));
    const updatedRoom: LiveRoom = {
      ...targetRoom,
      entryPrice: cleanPrice,
      isVipRoom: targetRoom.isVipRoom || cleanPrice > 0,
    };
    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    showToast(
      cleanPrice > 0
        ? `Otağa giriş haqqı ${cleanPrice} Sikkə olaraq təyin edildi.`
        : 'Otaq girişi pulsuz edildi.',
      'success'
    );
  };

  const handleUpdateRoomTheme = (roomId: string, themeId: RoomThemeId) => {
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    if (targetRoom.ownerId !== profile.id && !isAdmin && !isOwner) return;
    const updatedRoom: LiveRoom = {
      ...targetRoom,
      themeId,
    };
    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    showToast('Otaq canlı səhnə teması yeniləndi.', 'success');
  };

  const handleUpdateRoomMusic = (
    roomId: string,
    music: { musicUrl: string; musicTitle: string; isMusicPlaying: boolean }
  ) => {
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    if (targetRoom.ownerId !== profile.id && !isAdmin && !isOwner) return;
    const updatedRoom: LiveRoom = {
      ...targetRoom,
      musicUrl: music.musicUrl,
      musicTitle: music.musicTitle,
      isMusicPlaying: music.isMusicPlaying,
    };
    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
  };

  const handleToggleRoomSeatCount = (roomId: string) => {
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    if (targetRoom.ownerId !== profile.id && !isAdmin && !isOwner) {
      showToast('Oturacaq sayını yalnız otaq sahibi və ya admin dəyişə bilər.', 'error');
      return;
    }
    const nextSeatCount: 8 | 12 = (targetRoom.seatCount || targetRoom.seats.length) >= 12 ? 8 : 12;
    const seatMap = new Map(targetRoom.seats.map((s) => [s.seatNumber, s]));
    const nextSeats: RoomSeat[] = Array.from({ length: nextSeatCount }, (_, idx) => {
      const num = idx + 1;
      return (
        seatMap.get(num) || {
          seatNumber: num,
          isMuted: false,
          isLocked: Boolean(targetRoom.seatsLocked),
          coinsEarned: 0,
        }
      );
    });
    const updatedRoom: LiveRoom = {
      ...targetRoom,
      seatCount: nextSeatCount,
      seats: nextSeats,
    };
    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    showToast(`VIP mikrofon səhnəsi ${nextSeatCount} oturacaq rejiminə keçirildi.`, 'success');
  };

  const handleToggleRoomPkBattle = (roomId: string, durationSeconds = 180) => {
    if (!requireAuthenticatedUser()) return;
    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return;
    if (targetRoom.ownerId !== profile.id && !isAdmin && !isOwner) {
      showToast('Taç Savaşı (PK) rejimini yalnız otaq sahibi və ya admin başlada bilər.', 'error');
      return;
    }
    const currentlyActive = Boolean(
      targetRoom.pkBattle?.isActive && targetRoom.pkBattle.endsAt > Date.now()
    );
    const now = Date.now();
    const nextPkBattle: PkBattleState = currentlyActive
      ? {
          ...(targetRoom.pkBattle as PkBattleState),
          isActive: false,
          winner:
            (targetRoom.pkBattle?.blueScore ?? 0) > (targetRoom.pkBattle?.pinkScore ?? 0)
              ? 'blue'
              : (targetRoom.pkBattle?.pinkScore ?? 0) > (targetRoom.pkBattle?.blueScore ?? 0)
              ? 'pink'
              : 'draw',
        }
      : {
          isActive: true,
          startedAt: now,
          endsAt: now + durationSeconds * 1000,
          durationSeconds,
          blueScore: 0,
          pinkScore: 0,
          blueTitle: 'Mavi Komanda',
          pinkTitle: 'Çəhrayı Komanda',
          winner: null,
        };

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const updatedRoom: LiveRoom = {
      ...targetRoom,
      pkBattle: nextPkBattle,
      messages: [
        ...targetRoom.messages,
        {
          id: `rm-pk-${now}`,
          senderId: profile.id,
          senderName: profile.fullName,
          senderUsername: profile.username,
          text: currentlyActive
            ? '🏆 Taç Savaşı (PK) tamamlandı!'
            : `⚔️ Taç Savaşı (PK) başladı! Hədiyyə göndərərək komandanızı dəstəkləyin!`,
          type: 'system',
          createdAt: nowLabel,
        },
      ],
    };
    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    showToast(
      currentlyActive ? 'Taç Savaşı dayandırıldı.' : '⚔️ Taç Savaşı (PK) başladı!',
      'success'
    );
  };

  const handleSendRoomMessage = (
    roomId: string,
    text: string,
    msgType: 'chat' | 'game' | 'sfx' = 'chat'
  ): boolean => {
    if (!requireAuthenticatedUser()) return false;
    if (hasMaliciousCodeInFields([text])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }
    if (hasBlockedContentInFields([text], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return false;
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'message', 10, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return false;
    }
    const safeText = sanitizeUserText(text);
    if (!safeText) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }

    const targetRoom = liveRooms.find((r) => r.id === roomId);
    if (!targetRoom) return false;

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const updatedRoom: LiveRoom = {
      ...targetRoom,
      messages: [
        ...targetRoom.messages,
        {
          id: `rm-${msgType}-${Date.now()}`,
          senderId: profile.id,
          senderName: profile.fullName,
          senderUsername: profile.username,
          senderIsVip: Boolean(profile.isVip || isAdmin || isOwner),
          text: safeText,
          type: msgType,
          createdAt: nowLabel,
        },
      ],
    };

    setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    return true;
  };

  const handleOpenMessages = (userId?: string) => {
    if (!requireAuthenticatedUser()) return;
    if (userId) {
      setActiveChatUserId(userId);
    }
    const incomingIds = directMessages
      .filter((m) => m.receiverId === profile.id)
      .map((m) => m.id);
    if (incomingIds.length > 0) {
      setReadMessageIds((prev) => Array.from(new Set([...prev, ...incomingIds])));
    }
    setIsMessagesOpen(true);
  };

  const handleMarkMessagesRead = useCallback(
    (messageIds: string[]) => {
      if (!messageIds.length) return;
      const cleanIds = messageIds.filter(Boolean);
      if (cleanIds.length === 0) return;
      const idSet = new Set(cleanIds);
      setReadMessageIds((prev) => Array.from(new Set([...prev, ...cleanIds])));
      setDirectMessages((prev) =>
        prev.map((m) => (idSet.has(m.id) && !m.isRead ? { ...m, isRead: true } : m))
      );
      void markMessagesReadInSupabase(cleanIds);
      emitGlobalLiveSync('dm_read', { messageIds: cleanIds });
    },
    [emitGlobalLiveSync]
  );

  const handleSendDirectMessage = (
    receiverId: string,
    text: string,
    options?: {
      groupId?: string;
      mediaType?: 'image' | 'video' | 'audio';
      mediaUrl?: string;
      unlockCostCoins?: number;
    }
  ): boolean => {
    if (!requireAuthenticatedUser()) return false;
    const hasMedia = Boolean(options?.mediaUrl && options?.mediaType);
    if (
      hasMaliciousCodeInFields([text, options?.mediaUrl]) ||
      (hasMedia && !isSafeMediaUrl(options?.mediaUrl))
    ) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }
    if (text.trim() && hasBlockedContentInFields([text], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return false;
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'message', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return false;
    }

    const safeText = sanitizeUserText(text);
    if (!safeText && !hasMedia) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }

    const resolvedText =
      safeText ||
      (options?.mediaType === 'video'
        ? 'Özəl video göndərdi'
        : options?.mediaType === 'audio'
        ? 'Səsli mesaj göndərdi'
        : 'Özəl foto göndərdi');

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (options?.groupId) {
      const targetGroup = groupChats.find((g) => g.id === options.groupId);
      if (!targetGroup) return false;

      const msg: DirectMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        senderId: profile.id,
        senderName: profile.fullName,
        senderUsername: profile.username,
        receiverId: targetGroup.id,
        receiverName: targetGroup.name,
        groupId: targetGroup.id,
        text: resolvedText,
        mediaType: hasMedia ? options?.mediaType : undefined,
        mediaUrl: hasMedia ? options?.mediaUrl : undefined,
        unlockCostCoins:
          hasMedia && options?.unlockCostCoins ? options.unlockCostCoins : undefined,
        unlockedByIds:
          hasMedia && options?.unlockCostCoins ? [profile.id] : undefined,
        createdAt: nowLabel,
      };
      setDirectMessages((prev) => [...prev, msg]);
      void upsertDirectMessageToSupabase(msg);
      emitGlobalLiveSync('direct_message_upsert', { message: msg });
      showToast(`${targetGroup.name} qrupuna mesaj göndərildi.`, 'success');
      return true;
    }

    const matchedReceiver =
      platformUsers.find((u) => u.id === receiverId) ||
      (selectedPublicProfileUser && selectedPublicProfileUser.id === receiverId
        ? selectedPublicProfileUser
        : null);
    const receiver: Pick<UserProfile, 'id' | 'fullName'> = matchedReceiver || {
      id: receiverId,
      fullName: 'PulTok İstifadəçisi',
    };

    const msg: DirectMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      senderId: profile.id,
      senderName: profile.fullName,
      senderUsername: profile.username,
      receiverId: receiver.id,
      receiverName: receiver.fullName,
      text: resolvedText,
      mediaType: hasMedia ? options?.mediaType : undefined,
      mediaUrl: hasMedia ? options?.mediaUrl : undefined,
      unlockCostCoins:
        hasMedia && options?.unlockCostCoins ? options.unlockCostCoins : undefined,
      unlockedByIds:
        hasMedia && options?.unlockCostCoins ? [profile.id] : undefined,
      createdAt: nowLabel,
    };
    setDirectMessages((prev) => [...prev, msg]);
    void upsertDirectMessageToSupabase(msg);
    emitGlobalLiveSync('direct_message_upsert', { message: msg });

    pushAppNotification({
      recipientId: receiver.id,
      actorId: profile.id,
      actorName: profile.fullName,
      actorUsername: profile.username,
      type: 'message',
      title:
        hasMedia && options?.unlockCostCoins
          ? `${profile.fullName} sizə özəl media göndərdi`
          : 'Yeni mesajınız var',
      body: `${profile.fullName}: "${resolvedText}"`,
      targetType: 'message',
      targetId: profile.id,
    });
    showToast(`${receiver.fullName} üçün mesaj göndərildi.`, 'success');
    return true;
  };

  const handleCreateGroupChat = (name: string, memberIds: string[]): string | null => {
    if (!requireAuthenticatedUser()) {
      return null;
    }
    if (hasMaliciousCodeInFields([name])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return null;
    }
    if (hasBlockedContentInFields([name], isModerationExempt)) {
      showToast(MODERATION_BLOCKED_NOTICE, 'error');
      return null;
    }
    const cleanName = sanitizeUserText(name).trim();
    if (!cleanName) {
      showToast('Zəhmət olmasa düzgün qrup adı daxil edin.', 'error');
      return null;
    }
    const uniqueMembers = Array.from(new Set([profile.id, ...memberIds.filter(Boolean)]));
    if (uniqueMembers.length < 2) {
      showToast('Qrup üçün ən azı 1 üzv seçin.', 'error');
      return null;
    }

    const newGroup: GroupChat = {
      id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      creatorId: profile.id,
      memberIds: uniqueMembers,
      createdAt: new Date().toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setGroupChats((prev) => [newGroup, ...prev]);
    emitGlobalLiveSync('group_chat_upsert', { group: newGroup });
    showToast(`"${cleanName}" qrupu yaradıldı.`, 'success');
    return newGroup.id;
  };

  const handleUnlockMessageMedia = (
    messageId: string
  ): { ok: boolean; message?: string } => {
    if (!requireAuthenticatedUser()) {
      return { ok: false, message: GUEST_LOCK_WARNING };
    }
    const targetMsg = directMessages.find((m) => m.id === messageId);
    if (!targetMsg) {
      return { ok: false, message: 'Mesaj tapılmadı.' };
    }
    const cost = targetMsg.unlockCostCoins || LOCKED_MESSAGE_MEDIA_COST;
    const alreadyUnlocked =
      targetMsg.senderId === profile.id ||
      (targetMsg.unlockedByIds || []).includes(profile.id);
    if (alreadyUnlocked) {
      return { ok: true };
    }

    if (coinsRef.current < cost) {
      const errMsg = `Bu özəl medianı açmaq üçün balansınızda ${cost} PulTok Sikkəsi olmalıdır.`;
      showToast(errMsg, 'error');
      setWalletModalState({ isOpen: true, tab: 'buy' });
      return { ok: false, message: errMsg };
    }

    const siteShare = Math.round(cost * SITE_COMMISSION_RATE);
    const creatorShare = cost - siteShare;
    const callerIsOwner = isOwnerUser(profileEmailRef.current, profile.username);
    const ownerSelfDelta = -cost + (callerIsOwner ? siteShare : 0);
    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    lastCoinMutationAtRef.current = Date.now();
    coinsRef.current = Math.max(0, coinsRef.current + ownerSelfDelta);

    setProfile((prev) => {
      const nextCoins = Math.max(0, prev.coins + ownerSelfDelta);
      const updated: UserProfile = {
        ...prev,
        coins: nextCoins,
        withdrawableCoins: callerIsOwner
          ? (prev.withdrawableCoins ?? 0) + siteShare
          : prev.withdrawableCoins,
        stats: callerIsOwner
          ? { ...prev.stats, coinsEarned: prev.stats.coinsEarned + siteShare }
          : prev.stats,
      };
      syncProfileToSupabase(
        authUser || { id: updated.id, email: updated.email },
        {
          full_name: updated.fullName,
          username: updated.username,
          bio: updated.bio,
          city: updated.city,
          coins: updated.coins,
          cover_theme: updated.coverTheme,
          social_links: { ...updated.socialLinks },
          role: updated.role,
          avatar_url: updated.avatarUrl,
          birth_date: updated.birthDate,
        }
      );
      return updated;
    });

    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (u.id === profile.id) {
          return {
            ...u,
            coins: Math.max(0, u.coins + ownerSelfDelta),
            withdrawableCoins: callerIsOwner
              ? (u.withdrawableCoins ?? 0) + siteShare
              : u.withdrawableCoins,
            stats: callerIsOwner
              ? { ...u.stats, coinsEarned: u.stats.coinsEarned + siteShare }
              : u.stats,
          };
        }
        if (u.id === targetMsg.senderId) {
          const senderIsOwner = isOwnerUser(u.email, u.username);
          const totalAdd = creatorShare + (senderIsOwner && !callerIsOwner ? siteShare : 0);
          return {
            ...u,
            coins: u.coins + totalAdd,
            withdrawableCoins: (u.withdrawableCoins ?? 0) + totalAdd,
            stats: { ...u.stats, coinsEarned: u.stats.coinsEarned + totalAdd },
          };
        }
        if (!callerIsOwner && isOwnerUser(u.email, u.username)) {
          return {
            ...u,
            coins: u.coins + siteShare,
            withdrawableCoins: (u.withdrawableCoins ?? 0) + siteShare,
            stats: { ...u.stats, coinsEarned: u.stats.coinsEarned + siteShare },
          };
        }
        return u;
      })
    );

    const commissionLog: CommissionLogItem = {
      id: `comm-media-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sourceType: 'media_unlock',
      sourceLabel: `Özəl Media Açılışı (${cost} Sikkə)`,
      senderName: profile.fullName,
      recipientName: targetMsg.senderName,
      grossCoins: cost,
      siteShareCoins: siteShare,
      creatorShareCoins: creatorShare,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setPlatformCommissionCoins((prev) => prev + siteShare);
    setCommissionLogs((prev) => [commissionLog, ...prev]);

    emitGlobalLiveSync('commission_update', {
      logItem: commissionLog,
      siteShare,
    });
    emitGlobalLiveSync('user_wallet_credit', {
      userId: targetMsg.senderId,
      addCoins: creatorShare,
      addWithdrawableCoins: creatorShare,
      addEarnedCoins: creatorShare,
    });
    creditOwnerBalanceIfNotSelf(siteShare);

    const updatedMsg: DirectMessage = {
      ...targetMsg,
      unlockedByIds: Array.from(new Set([...(targetMsg.unlockedByIds || []), profile.id])),
    };
    setDirectMessages((prev) =>
      prev.map((m) => (m.id === targetMsg.id ? updatedMsg : m))
    );
    void upsertDirectMessageToSupabase(updatedMsg);
    emitGlobalLiveSync('direct_message_upsert', {
      message: updatedMsg,
      isUnlockUpdate: true,
    });

    const spendTx: CoinTransaction = {
      id: `tx-mu-s-${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      type: 'media_unlock',
      source: `Özəl media açıldı (${targetMsg.senderName})`,
      amount: -cost,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    const earnTx: CoinTransaction = {
      id: `tx-mu-e-${Date.now() + 1}`,
      userId: targetMsg.senderId,
      userName: targetMsg.senderName,
      type: 'media_unlock',
      source: `Özəl media gəliri · ${profile.fullName}`,
      amount: creatorShare,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setTransactions((prev) => [spendTx, earnTx, ...prev]);

    showToast(
      `Özəl media açıldı! (-${cost} Sikkə · ${targetMsg.senderName}: +${creatorShare} Sikkə)`,
      'success'
    );
    return { ok: true };
  };

  const handleRecordPostView = (postId: string) => {
    if (isGuestUser) return;
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextViews = (p.viewCount ?? 0) + 1;
        return {
          ...p,
          viewCount: nextViews,
          views: formatViewsLabel(nextViews),
        };
      })
    );
  };

  const creditOwnerBalanceIfNotSelf = useCallback(
    (siteCoins: number) => {
      if (siteCoins <= 0) return;
      if (isOwnerUser(profileEmailRef.current, profile.username)) return;

      setPlatformUsers((prev) =>
        prev.map((u) =>
          isOwnerUser(u.email, u.username)
            ? {
                ...u,
                coins: u.coins + siteCoins,
                withdrawableCoins: (u.withdrawableCoins ?? 0) + siteCoins,
                stats: {
                  ...u.stats,
                  coinsEarned: u.stats.coinsEarned + siteCoins,
                },
              }
            : u
        )
      );

      emitGlobalLiveSync('user_wallet_credit', {
        targetEmail: ADMIN_EMAIL,
        addCoins: siteCoins,
        addWithdrawableCoins: siteCoins,
        addEarnedCoins: siteCoins,
      });

      void creditOwnerCoinsInSupabase(siteCoins);
    },
    [emitGlobalLiveSync, profile.username]
  );

  const handlePlaceGameBet = useCallback(
    (amountCoins: number, gameLabel: string): { ok: boolean; message?: string } => {
      if (!requireAuthenticatedUser()) {
        return { ok: false, message: GUEST_LOCK_WARNING };
      }
      if (amountCoins <= 0) return { ok: true };
      if (coinsRef.current < amountCoins) {
        const msg = `${gameLabel} üçün balansınızda ən azı ${amountCoins} PulTok Sikkəsi olmalıdır.`;
        showToast(msg, 'error');
        return { ok: false, message: msg };
      }
      creditCoins(
        -amountCoins,
        `Oyun Mərci: ${gameLabel}`,
        'game_bet'
      );
      return { ok: true };
    },
    [creditCoins, requireAuthenticatedUser, showToast]
  );

  const handleSettleGameWin = useCallback(
    (
      grossPotCoins: number,
      gameLabel: string
    ): { netPayout: number; siteFee: number } => {
      if (!requireAuthenticatedUser()) return { netPayout: 0, siteFee: 0 };
      if (grossPotCoins <= 0) return { netPayout: 0, siteFee: 0 };
      const isRefund = gameLabel.toLowerCase().includes('heç-heçə');
      // Exact 10% site commission on coin-wagered game wins
      const siteFee = isRefund ? 0 : Math.max(1, Math.round(grossPotCoins * 0.1));
      const netPayout = Math.max(0, grossPotCoins - siteFee);
      const nowLabel = new Date().toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      });

      creditCoins(
        netPayout,
        `Oyun Uduşu: ${gameLabel}`,
        'game_reward',
        isRefund
          ? `Heç-heçə: ${netPayout} Sikkə balansınıza qaytarıldı.`
          : `${gameLabel} qələbəsi: +${netPayout} Sikkə balansınıza köçürüldü!`
      );

      setProfile((prev) => ({
        ...prev,
        withdrawableCoins: (prev.withdrawableCoins ?? 0) + netPayout,
      }));

      if (siteFee > 0) {
        const callerIsOwner = isOwnerUser(profileEmailRef.current, profile.username);
        if (callerIsOwner) {
          lastCoinMutationAtRef.current = Date.now();
          coinsRef.current += siteFee;
          setProfile((prev) => {
            const updated: UserProfile = {
              ...prev,
              coins: prev.coins + siteFee,
              withdrawableCoins: (prev.withdrawableCoins ?? 0) + siteFee,
              stats: { ...prev.stats, coinsEarned: prev.stats.coinsEarned + siteFee },
            };
            syncProfileToSupabase(
              authUser || { id: updated.id, email: updated.email },
              {
                full_name: updated.fullName,
                username: updated.username,
                bio: updated.bio,
                city: updated.city,
                coins: updated.coins,
                cover_theme: updated.coverTheme,
                social_links: { ...updated.socialLinks },
                role: updated.role,
              }
            );
            return updated;
          });
        } else {
          creditOwnerBalanceIfNotSelf(siteFee);
        }

        const commissionLog: CommissionLogItem = {
          id: `comm-game-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          sourceType: 'game_commission',
          sourceLabel: `10% Oyun Komissiyası · ${gameLabel}`,
          senderName: `${gameLabel} Masası`,
          recipientName: profile.fullName,
          grossCoins: grossPotCoins,
          siteShareCoins: siteFee,
          creatorShareCoins: netPayout,
          createdAt: `Bu gün, ${nowLabel}`,
        };
        setPlatformCommissionCoins((prev) => prev + siteFee);
        setCommissionLogs((prev) => [commissionLog, ...prev]);
        emitGlobalLiveSync('commission_update', {
          logItem: commissionLog,
          siteShare: siteFee,
        });
      }

      return { netPayout, siteFee };
    },
    [authUser, creditCoins, creditOwnerBalanceIfNotSelf, emitGlobalLiveSync, profile.fullName, profile.username, requireAuthenticatedUser]
  );

  const transferVirtualGift = (
    creatorId: string,
    creatorName: string,
    giftId: GiftType,
    postId: string,
    postTitle: string
  ) => {
    const gift = GIFT_CATALOG.find((g) => g.id === giftId);
    if (!gift) {
      return { ok: false, message: 'Hədiyyə tapılmadı.' };
    }

    if (coinsRef.current < gift.cost) {
      const msg = `${gift.name} göndərmək üçün balansınızda ${gift.cost} PulTok Sikkəsi olmalıdır.`;
      showToast(msg, 'error');
      return { ok: false, message: msg };
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // Exact 60% site / Chief Admin commission / 40% creator revenue split
    const siteShare = Math.round(gift.cost * SITE_COMMISSION_RATE);
    const creatorShare = gift.cost - siteShare;
    const creatorAznLabel = (creatorShare / COINS_PER_AZN).toFixed(2);
    const isSelfGift = creatorId === profile.id;
    const callerIsOwner = isOwnerUser(profileEmailRef.current, profile.username);
    const ownerSelfDelta =
      -gift.cost + (isSelfGift ? creatorShare : 0) + (callerIsOwner ? siteShare : 0);

    lastCoinMutationAtRef.current = Date.now();
    coinsRef.current = Math.max(0, coinsRef.current + ownerSelfDelta);

    setProfile((prev) => {
      const nextCoins = Math.max(0, prev.coins + ownerSelfDelta);
      const earnedBack = (isSelfGift ? creatorShare : 0) + (callerIsOwner ? siteShare : 0);
      const updated: UserProfile = {
        ...prev,
        coins: nextCoins,
        withdrawableCoins: (prev.withdrawableCoins ?? 0) + earnedBack,
        stats:
          earnedBack > 0
            ? { ...prev.stats, coinsEarned: prev.stats.coinsEarned + earnedBack }
            : prev.stats,
      };
      syncProfileToSupabase(
        authUser || { id: updated.id, email: updated.email },
        {
          full_name: updated.fullName,
          username: updated.username,
          bio: updated.bio,
          city: updated.city,
          coins: updated.coins,
          cover_theme: updated.coverTheme,
          social_links: { ...updated.socialLinks },
          role: updated.role,
        }
      );
      return updated;
    });

    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (u.id === profile.id) {
          const earnedBack = (isSelfGift ? creatorShare : 0) + (callerIsOwner ? siteShare : 0);
          return {
            ...u,
            coins: Math.max(0, u.coins + ownerSelfDelta),
            withdrawableCoins: (u.withdrawableCoins ?? 0) + earnedBack,
            stats:
              earnedBack > 0
                ? { ...u.stats, coinsEarned: u.stats.coinsEarned + earnedBack }
                : u.stats,
          };
        }
        if (u.id === creatorId) {
          const recipientIsOwner = isOwnerUser(u.email, u.username);
          const totalAdd = creatorShare + (recipientIsOwner && !callerIsOwner ? siteShare : 0);
          return {
            ...u,
            coins: u.coins + totalAdd,
            withdrawableCoins: (u.withdrawableCoins ?? 0) + totalAdd,
            stats: { ...u.stats, coinsEarned: u.stats.coinsEarned + totalAdd },
          };
        }
        if (!callerIsOwner && isOwnerUser(u.email, u.username)) {
          return {
            ...u,
            coins: u.coins + siteShare,
            withdrawableCoins: (u.withdrawableCoins ?? 0) + siteShare,
            stats: { ...u.stats, coinsEarned: u.stats.coinsEarned + siteShare },
          };
        }
        return u;
      })
    );

    if (postId !== 'direct-leaderboard') {
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const updatedPost: PostItem = {
            ...p,
            giftsReceivedCoins: (p.giftsReceivedCoins || 0) + creatorShare,
          };
          void upsertPostToSupabase(updatedPost);
          return updatedPost;
        })
      );
    }

    const commissionLog: CommissionLogItem = {
      id: `comm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sourceType: 'gift',
      sourceLabel: `${gift.name} · ${postTitle}`,
      senderName: profile.fullName,
      recipientName: creatorName,
      grossCoins: gift.cost,
      siteShareCoins: siteShare,
      creatorShareCoins: creatorShare,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setPlatformCommissionCoins((prev) => prev + siteShare);
    setCommissionLogs((prev) => [commissionLog, ...prev]);

    emitGlobalLiveSync('commission_update', {
      logItem: commissionLog,
      siteShare,
    });

    if (!isSelfGift) {
      const targetUserObj = platformUsers.find((u) => u.id === creatorId);
      void creditUserCoinsInSupabase(creatorId, creatorShare, targetUserObj?.email);
      emitGlobalLiveSync('user_wallet_credit', {
        userId: creatorId,
        targetEmail: targetUserObj?.email,
        addCoins: creatorShare,
        addWithdrawableCoins: creatorShare,
        addEarnedCoins: creatorShare,
      });
    }

    if (!callerIsOwner) {
      emitGlobalLiveSync('user_wallet_credit', {
        targetEmail: ADMIN_EMAIL,
        addCoins: siteShare,
        addWithdrawableCoins: siteShare,
        addEarnedCoins: siteShare,
      });
      void creditOwnerCoinsInSupabase(siteShare);
    }

    const newGiftLog: GiftLogItem = {
      id: `gift-${Date.now()}`,
      postId,
      postTitle,
      senderId: profile.id,
      senderName: profile.fullName,
      creatorId,
      creatorName,
      giftId: gift.id,
      giftName: gift.name,
      coins: gift.cost,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setGiftLogs((prev) => [newGiftLog, ...prev]);

    const sentTx: CoinTransaction = {
      id: `tx-gs-${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      type: 'gift_sent',
      source: `Virtual hədiyyə: ${gift.name} → ${creatorName}`,
      amount: -gift.cost,
      createdAt: `Bu gün, ${nowLabel}`,
    };

    const receivedTx: CoinTransaction = {
      id: `tx-gr-${Date.now() + 1}`,
      userId: creatorId,
      userName: creatorName,
      type: 'gift_received',
      source: `Hədiyyə qazancı (${creatorAznLabel} AZN): ${gift.name} (${profile.fullName})`,
      amount: creatorShare,
      createdAt: `Bu gün, ${nowLabel}`,
    };

    setTransactions((prev) => [sentTx, receivedTx, ...prev]);

    playGiftSound(gift.category, giftSoundEnabled);
    setActiveGiftCelebration({
      id: `gc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderName: profile.fullName,
      creatorName,
      gift,
      isPreview: false,
    });

    if (!isSelfGift) {
      pushAppNotification({
        recipientId: creatorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorUsername: profile.username,
        type: 'gift',
        title: `${profile.fullName} sizə hədiyyə göndərdi!`,
        body: `${gift.name} (+${creatorShare} Sikkə qazandınız · ${postTitle})`,
        targetType: postId === 'direct-leaderboard' ? 'profile' : 'post',
        targetId: postId === 'direct-leaderboard' ? creatorId : postId,
      });
    }

    const msg = `${creatorName} üçün ${gift.name} göndərildi! (Yaradıcıya: +${creatorShare} Sikkə / ${creatorAznLabel} AZN)`;
    showToast(msg, 'success');
    return { ok: true, message: msg };
  };

  const handleToggleGiftSound = () => {
    if (!requireAuthenticatedUser()) return;
    setGiftSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playSoundToggleFeedback();
        showToast('Hədiyyə səs effektləri açıldı.', 'success');
      } else {
        showToast('Hədiyyə səs effektləri söndürüldü.', 'success');
      }
      return next;
    });
  };

  const handlePreviewGift = (gift: GiftDefinition, creatorName: string) => {
    if (!requireAuthenticatedUser()) return;
    playGiftSound(gift.category, giftSoundEnabled);
    setActiveGiftCelebration({
      id: `gc-preview-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderName: profile.fullName,
      creatorName,
      gift,
      isPreview: true,
    });
  };

  const handleClearGiftCelebration = useCallback(() => {
    setActiveGiftCelebration(null);
  }, []);

  const handleSendGift = (postId: string, giftId: GiftType) => {
    if (!requireAuthenticatedUser()) {
      return { ok: false, message: GUEST_LOCK_WARNING };
    }
    const targetPost = posts.find((p) => p.id === postId);
    if (!targetPost) {
      return { ok: false, message: 'Paylaşım tapılmadı.' };
    }
    const creatorId = targetPost.authorId || profile.id;
    const creator =
      platformUsers.find((u) => u.id === creatorId) ||
      ({ id: creatorId, fullName: targetPost.authorName || profile.fullName } as UserProfile);

    return transferVirtualGift(creator.id, creator.fullName, giftId, targetPost.id, targetPost.title);
  };

  const handleSendGiftToCreator = (creatorId: string, giftId: GiftType) => {
    if (!requireAuthenticatedUser()) {
      return { ok: false, message: GUEST_LOCK_WARNING };
    }
    const creator = platformUsers.find((u) => u.id === creatorId);
    if (!creator) {
      return { ok: false, message: 'Yaradıcı tapılmadı.' };
    }
    return transferVirtualGift(
      creator.id,
      creator.fullName,
      giftId,
      'direct-leaderboard',
      'Liderlər Cədvəli Dəstəyi'
    );
  };

  const handleSendRoomGift = (
    roomId: string,
    recipientId: string,
    recipientName: string,
    giftId: GiftType,
    pkTeam?: 'blue' | 'pink'
  ) => {
    if (!requireAuthenticatedUser()) {
      return { ok: false, message: GUEST_LOCK_WARNING };
    }
    const room = liveRooms.find((r) => r.id === roomId);
    const gift = GIFT_CATALOG.find((g) => g.id === giftId);
    const res = transferVirtualGift(
      recipientId,
      recipientName,
      giftId,
      roomId,
      room ? `Canlı Otaq: ${room.title}` : 'Canlı Otaq'
    );

    if (res.ok && gift) {
      const nowLabel = new Date().toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      });
      if (room) {
        const recipientSeat = room.seats.find((s) => s.occupantId === recipientId);
        const updatedSeats = room.seats.map((seat) =>
          seat.occupantId === recipientId
            ? { ...seat, coinsEarned: (seat.coinsEarned || 0) + gift.cost }
            : seat
        );
        const isHostRecipient = recipientId === room.ownerId;
        const resolvedTeam: 'blue' | 'pink' =
          pkTeam ||
          (isHostRecipient || !recipientSeat || recipientSeat.seatNumber % 2 === 1
            ? 'blue'
            : 'pink');
        const nextPkBattle =
          room.pkBattle?.isActive && room.pkBattle.endsAt > Date.now()
            ? {
                ...room.pkBattle,
                blueScore:
                  room.pkBattle.blueScore + (resolvedTeam === 'blue' ? gift.cost : 0),
                pinkScore:
                  room.pkBattle.pinkScore + (resolvedTeam === 'pink' ? gift.cost : 0),
              }
            : room.pkBattle;

        const updatedRoom: LiveRoom = {
          ...room,
          totalGiftsCoins: (room.totalGiftsCoins || 0) + gift.cost,
          hostCoinsEarned:
            (room.hostCoinsEarned || 0) + (isHostRecipient ? gift.cost : 0),
          seats: updatedSeats,
          pkBattle: nextPkBattle,
          messages: [
            ...room.messages,
            {
              id: `rm-gift-${Date.now()}`,
              senderId: profile.id,
              senderName: profile.fullName,
              senderUsername: profile.username,
              text: `${profile.fullName} → ${recipientName} üçün ${gift.name} (+${gift.cost} Sikkə) göndərdi!`,
              type: 'gift',
              giftEmoji: gift.emoji,
              createdAt: nowLabel,
            },
          ],
        };
        setLiveRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
        void upsertRoomToSupabase(updatedRoom);
        emitGlobalLiveSync('room_upsert', { room: updatedRoom });
      }
      emitGlobalLiveSync('room_gift_celebration', {
        event: {
          id: `gift-live-${Date.now()}`,
          senderName: profile.fullName,
          creatorName: recipientName,
          gift,
        },
      });
    }
    return res;
  };

  const handleReportPost = (postId: string, reason: string) => {
    if (!requireAuthenticatedUser()) return;
    const targetPost = posts.find((p) => p.id === postId);
    if (!targetPost) return;

    const alreadyPending = postReports.some(
      (r) => r.postId === postId && r.reporterId === profile.id && r.status === 'Gözləmədə'
    );
    if (alreadyPending) {
      showToast('Bu paylaşım üzrə şikayətiniz artıq yoxlamadadır.', 'error');
      return;
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newReport: PostReport = {
      id: `rep-${Date.now()}`,
      postId: targetPost.id,
      postTitle: targetPost.title,
      postAuthorName: targetPost.authorName || profile.fullName,
      postAuthorUsername: targetPost.authorUsername || profile.username,
      reporterId: profile.id,
      reporterName: profile.fullName,
      reason,
      status: 'Gözləmədə',
      createdAt: `Bu gün, ${nowLabel}`,
    };

    setPostReports((prev) => [newReport, ...prev]);
    showToast('Şikayətiniz administrasiyaya göndərildi.', 'success');
  };

  const handleDeleteReportedPost = (reportId: string, postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    void deletePostFromSupabase(postId);
    setPostReports((prev) =>
      prev.map((r) =>
        r.id === reportId || r.postId === postId ? { ...r, status: 'Silindi' } : r
      )
    );
    showToast('Şikayət edilən paylaşım 1 kliklə silindi.', 'success');
  };

  const handleDismissReport = (reportId: string) => {
    setPostReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Rədd edildi' } : r))
    );
    showToast('Şikayət bağlandı.', 'success');
  };

  const handleCompleteYouTubeTask = (task: YouTubeTask) => {
    if (!requireAuthenticatedUser()) return;
    if (completedTaskIds.includes(task.id)) return;
    setCompletedTaskIds((prev) => [...prev, task.id]);
    creditCoins(
      task.rewardCoins,
      `YouTube Tapşırıq: ${task.title}`,
      'task_reward',
      `Tapşırıq tamamlandı! +${task.rewardCoins} PulTok Sikkəsi qazandınız.`
    );
  };

  const handleAddYouTubeTask = (payload: {
    title: string;
    channelName: string;
    youtubeUrl: string;
    type: YouTubeTaskType;
    rewardCoins: number;
  }) => {
    const task: YouTubeTask = {
      id: `yt-${Date.now()}`,
      title: payload.title,
      channelName: payload.channelName,
      youtubeUrl: payload.youtubeUrl,
      type: payload.type,
      rewardCoins: payload.rewardCoins,
      durationSeconds: payload.type === 'watch' ? 30 : 5,
      createdAt: 'İndi',
    };
    setYoutubeTasks((prev) => [task, ...prev]);
    pushAppNotification({
      recipientId: 'all',
      actorId: profile.id,
      actorName: 'PulTok Yenilikləri',
      actorUsername: 'pultok',
      type: 'announcement',
      title: 'Yeni YouTube Tapşırığı Əlavə Edildi',
      body: `${task.title} (+${task.rewardCoins} PulTok Sikkəsi)`,
      targetType: 'tab',
      targetId: 'tasks',
      targetTab: 'tasks',
    });
    showToast('Yeni YouTube tapşırığı əlavə edildi və bütün istifadəçilərə bildiriş göndərildi.', 'success');
  };

  const handleDeleteYouTubeTask = (taskId: string) => {
    setYoutubeTasks((prev) => prev.filter((t) => t.id !== taskId));
    showToast('YouTube tapşırığı silindi.', 'success');
  };

  const handleAdminCreateRoom = (payload: {
    title: string;
    category: string;
    themeId?: RoomThemeId;
    roomType: RoomType;
    entryPrice: number;
    maxParticipants: number;
    seatsLocked?: boolean;
  }) => {
    if (!isAdmin && !isOwner) return;
    const newRoomId = `room-admin-${Date.now()}`;
    const roomTypeLabel =
      payload.roomType === 'video' ? 'Görüntülü Canlı Otaq' : 'Səsli VIP Otaq';
    const entryPrice = Math.max(0, payload.entryPrice);
    const seatsLocked = Boolean(payload.seatsLocked);
    const newRoom: LiveRoom = {
      id: newRoomId,
      title: payload.title,
      category: payload.category,
      themeId: payload.themeId || 'royal_palace',
      roomType: payload.roomType,
      isVipRoom: Boolean(entryPrice > 0 || payload.category.includes('VIP')),
      hostMuted: false,
      seatsLocked,
      entryPrice,
      maxParticipants: Math.max(2, payload.maxParticipants),
      totalGiftsCoins: 0,
      isActive: true,
      isAdminCreated: true,
      ownerId: profile.id,
      ownerName: profile.fullName,
      ownerUsername: profile.username,
      ownerAvatarUrl: profile.avatarUrl,
      participantCount: 1,
      createdAt: 'İndi yaradıldı',
      seats: Array.from({ length: 8 }, (_, i) => ({
        seatNumber: i + 1,
        isMuted: false,
        isLocked: seatsLocked,
      })),
      messages: [
        {
          id: `rm-${Date.now()}`,
          senderId: profile.id,
          senderName: profile.fullName,
          senderUsername: profile.username,
          text: `"${payload.title}" (${roomTypeLabel}) rəsmi olaraq yayımlandı!`,
          type: 'system',
          createdAt: 'İndi',
        },
      ],
    };

    explicitlyClosedRoomIdsRef.current.delete(newRoomId);
    recentLocalRoomCreatedAtRef.current[newRoomId] = Date.now();
    setLiveRooms((prev) => [newRoom, ...prev]);
    void upsertRoomToSupabase(newRoom).then((ok) => {
      if (!ok) {
        window.setTimeout(() => {
          void upsertRoomToSupabase(newRoom);
        }, 1500);
      }
    });
    emitGlobalLiveSync('room_upsert', { room: newRoom });
    pushAppNotification({
      recipientId: 'all',
      actorId: profile.id,
      actorName: 'PulTok Canlı Otaqlar',
      actorUsername: 'pultok',
      type: 'announcement',
      title: `Yeni ${roomTypeLabel} Açıldı`,
      body: `"${payload.title}" (${payload.category}) indi Canlı Otaqlar bölməsində aktivdir!`,
      targetType: 'tab',
      targetId: 'rooms',
      targetTab: 'rooms',
    });
    showToast(`"${payload.title}" yaradıldı və Canlı Otaqlar bölməsində yayımlandı!`, 'success');
  };

  const handleAdminToggleRoomActive = (roomId: string) => {
    if (!isAdmin && !isOwner) return;
    const target = liveRooms.find((r) => r.id === roomId);
    if (!target) return;
    const nextActive = target.isActive === false;
    const updatedRoom = { ...target, isActive: nextActive };
    if (!nextActive) {
      explicitlyClosedRoomIdsRef.current.add(roomId);
    } else {
      explicitlyClosedRoomIdsRef.current.delete(roomId);
    }
    setLiveRooms((prev) =>
      prev.map((r) => (r.id === roomId ? updatedRoom : r))
    );
    void upsertRoomToSupabase(updatedRoom);
    emitGlobalLiveSync('room_upsert', { room: updatedRoom });
    showToast(
      nextActive
        ? `"${target.title}" otağı yenidən aktivləşdirildi.`
        : `"${target.title}" otağı bağlandı (deaktiv edildi).`,
      'success'
    );
  };

  const handleAdminRenameRoom = (roomId: string, newTitle: string) => {
    if (!isAdmin && !isOwner) return;
    const clean = newTitle.trim();
    if (!clean) return;
    const target = liveRooms.find((r) => r.id === roomId);
    setLiveRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, title: clean } : r))
    );
    if (target) {
      const updated = { ...target, title: clean };
      void upsertRoomToSupabase(updated);
      emitGlobalLiveSync('room_upsert', { room: updated });
    }
    showToast(`Otağın adı "${clean}" olaraq dəyişdirildi.`, 'success');
  };

  const handleAdminDeleteRoom = (roomId: string) => {
    if (!isAdmin && !isOwner) return;
    const target = liveRooms.find((r) => r.id === roomId);
    explicitlyClosedRoomIdsRef.current.add(roomId);
    syncedRemoteRoomIdsRef.current.delete(roomId);
    setLiveRooms((prev) => prev.filter((r) => r.id !== roomId));
    void deleteRoomFromSupabase(roomId);
    emitGlobalLiveSync('room_remove', { roomId });
    showToast(
      target ? `"${target.title}" otağı tamamilə silindi.` : 'Otaq silindi.',
      'success'
    );
  };

  const handleSaveZegoConfig = (config: ZegoCloudConfig) => {
    if (!isAdmin && !isOwner) return;
    setZegoConfig(config);
    emitGlobalLiveSync('zego_config_update', { config });
    showToast(
      config.enabled && config.appId && config.serverSecret
        ? 'ZEGOCLOUD real canlı yayım serveri aktivləşdirildi!'
        : 'ZEGOCLOUD ayarları yadda saxlanıldı.',
      'success'
    );
  };

  const handleSaveAdSenseConfig = (config: AdSenseConfig) => {
    setAdSenseConfig(config);
    showToast('Google AdSense ayarları yadda saxlanıldı.', 'success');
  };

  const handleSaveApkConfig = (config: ApkConfig) => {
    setApkConfig(config);
    showToast('Android .APK yükləmə ayarları yadda saxlanıldı.', 'success');
  };

  const handleAddAffiliateProduct = (payload: {
    title: string;
    price: string;
    imageUrl: string;
    affiliateUrl: string;
    platform: AffiliatePlatform;
  }) => {
    const newProduct: AffiliateProduct = {
      id: `aff-${Date.now()}`,
      title: payload.title,
      price: payload.price,
      imageUrl: payload.imageUrl,
      affiliateUrl: payload.affiliateUrl,
      platform: payload.platform,
      createdAt: 'İndi',
    };
    setAffiliateProducts((prev) => [newProduct, ...prev]);
    pushAppNotification({
      recipientId: 'all',
      actorId: profile.id,
      actorName: 'PulTok Tövsiyələr',
      actorUsername: 'pultok',
      type: 'announcement',
      title: 'Yeni Tövsiyə Olunan Məhsul',
      body: `${newProduct.title} (${newProduct.platform} · ${newProduct.price}) əlavə edildi.`,
      targetType: 'tab',
      targetId: 'recommendations',
      targetTab: 'recommendations',
    });
    showToast('Yeni Affiliate məhsul "Tövsiyələr" bölməsinə əlavə edildi.', 'success');
  };

  const handleDeleteAffiliateProduct = (productId: string) => {
    setAffiliateProducts((prev) => prev.filter((item) => item.id !== productId));
    showToast('Affiliate məhsul silindi.', 'success');
  };

  const handleSaveNativeSponsorConfig = (config: NativeSponsorConfig) => {
    setNativeSponsorConfig(config);
    showToast('Native reklam və sponsor banner ayarları yadda saxlanıldı.', 'success');
  };

  const handleSendAdminAnnouncement = (payload: {
    title: string;
    body: string;
    targetTab: Exclude<AppTab, 'admin'>;
  }) => {
    pushAppNotification({
      recipientId: 'all',
      actorId: profile.id,
      actorName: 'PulTok Elanı',
      actorUsername: 'pultok',
      type: 'announcement',
      title: payload.title,
      body: payload.body,
      targetType: 'tab',
      targetId: payload.targetTab,
      targetTab: payload.targetTab,
    });
    showToast('Ümumi elan bütün istifadəçilərə göndərildi!', 'success');
  };

  const handleSaveOneSignalAppId = (appId: string) => {
    setNotificationPrefs((prev) => ({ ...prev, oneSignalAppId: appId }));
    if (appId) {
      initOneSignal(appId, profile.id);
    }
    showToast('OneSignal Push ayarları yadda saxlanıldı.', 'success');
  };

  const handleSubmitSupportMessage = (payload: {
    senderName: string;
    subject: string;
    message: string;
  }): boolean => {
    if (
      hasMaliciousCodeInFields([
        payload.senderName,
        payload.subject,
        payload.message,
      ])
    ) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return false;
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'support', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return false;
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newSupportMsg: SupportMessage = {
      id: `sup-${Date.now()}`,
      senderName: sanitizeUserText(payload.senderName) || profile.fullName,
      senderUsername: profile.username,
      subject: sanitizeUserText(payload.subject) || 'Dəstək',
      message: sanitizeUserText(payload.message),
      status: 'Yeni',
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setSupportMessages((prev) => [newSupportMsg, ...prev]);
    showToast('Müraciətiniz Dəstək komandasına göndərildi!', 'success');
    return true;
  };

  const handleMarkSupportMessageRead = (messageId: string) => {
    setSupportMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, status: 'Oxundu' } : m))
    );
    showToast('Dəstək mesajı oxunmuş kimi qeyd edildi.', 'success');
  };

  const handleDeleteSupportMessage = (messageId: string) => {
    setSupportMessages((prev) => prev.filter((m) => m.id !== messageId));
    showToast('Dəstək mesajı silindi.', 'success');
  };

  const handleBonusUser = (userId: string, coins: number) => {
    if (!isAdmin && !isOwner) return;
    const targetUser = platformUsers.find((u) => u.id === userId);
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, coins: u.coins + coins } : u))
    );
    if (userId === profile.id) {
      lastCoinMutationAtRef.current = Date.now();
      coinsRef.current += coins;
      setProfile((prev) => ({ ...prev, coins: prev.coins + coins }));
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const bonusTx: CoinTransaction = {
      id: `tx-bonus-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId,
      userName: targetUser?.fullName || 'PulTok İstifadəçisi',
      type: 'admin_bonus',
      source: `Admin Bonusu (+${coins} Sikkə)`,
      amount: coins,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setTransactions((prev) => [bonusTx, ...prev]);

    void creditUserCoinsInSupabase(userId, coins, targetUser?.email);
    void insertTransactionToSupabase({
      id: bonusTx.id,
      user_id: bonusTx.userId,
      user_name: bonusTx.userName,
      type: bonusTx.type,
      source: bonusTx.source,
      amount: bonusTx.amount,
    });
    emitGlobalLiveSync('user_wallet_credit', {
      userId,
      targetEmail: targetUser?.email,
      addCoins: coins,
      addWithdrawableCoins: 0,
      addEarnedCoins: coins,
    });
    pushAppNotification({
      recipientId: userId,
      actorId: profile.id,
      actorName: 'PulTok Admin',
      actorUsername: ADMIN_USERNAME,
      type: 'announcement',
      title: 'Yeni Sikkə Bonusu!',
      body: `Hesabınıza +${coins} PulTok Sikkəsi göndərildi!`,
      targetType: 'tab',
      targetId: 'profile',
      targetTab: 'profile',
    });
    showToast(`İstifadəçiyə +${coins} PulTok Sikkəsi bonus göndərildi və Supabase-də yeniləndi.`, 'success');
  };

  const handleToggleUserVip = (userId: string) => {
    if (!isAdmin && !isOwner) return;
    const targetUser = platformUsers.find((u) => u.id === userId);
    const nextVip = targetUser ? !targetUser.isVip : userId === profile.id ? !profile.isVip : true;

    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, isVip: !u.isVip } : u))
    );
    if (userId === profile.id) {
      setProfile((prev) => ({ ...prev, isVip: nextVip }));
    }
    void updateUserVipInSupabase(userId, nextVip, targetUser?.email);
    showToast('VIP statusu Supabase-də yeniləndi.', 'success');
  };

  const handlePurchaseVipMembership = () => {
    if (!requireAuthenticatedUser()) {
      return;
    }
    if (profile.isVip) {
      showToast('VIP Üzvlüyünüz artıq aktivdir!', 'success');
      return;
    }
    if (coinsRef.current < VIP_MEMBERSHIP_COST) {
      showToast(
        `VIP Üzv olmaq üçün balansınızda ${VIP_MEMBERSHIP_COST} PulTok Sikkəsi olmalıdır.`,
        'error'
      );
      setWalletModalState({ isOpen: true, tab: 'buy' });
      return;
    }

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const expiresAt = new Date(
      Date.now() + VIP_MEMBERSHIP_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();
    const callerIsOwner = isOwnerUser(profileEmailRef.current, profile.username);
    const netDelta = callerIsOwner ? 0 : -VIP_MEMBERSHIP_COST;

    lastCoinMutationAtRef.current = Date.now();
    coinsRef.current = Math.max(0, coinsRef.current + netDelta);

    setProfile((prev) => {
      const nextCoins = Math.max(0, prev.coins + netDelta);
      const nextBadges = prev.badges.includes('VIP Üzv')
        ? prev.badges
        : ['VIP Üzv', ...prev.badges];
      const updated: UserProfile = {
        ...prev,
        isVip: true,
        vipExpiresAt: expiresAt,
        coins: nextCoins,
        withdrawableCoins: callerIsOwner
          ? (prev.withdrawableCoins ?? 0) + VIP_MEMBERSHIP_COST
          : prev.withdrawableCoins ?? 0,
        badges: nextBadges,
        stats: callerIsOwner
          ? { ...prev.stats, coinsEarned: prev.stats.coinsEarned + VIP_MEMBERSHIP_COST }
          : prev.stats,
      };
      syncProfileToSupabase(authUser, {
        full_name: updated.fullName,
        username: updated.username,
        bio: updated.bio,
        city: updated.city,
        coins: updated.coins,
        cover_theme: updated.coverTheme,
        social_links: { ...updated.socialLinks },
        role: updated.role,
        is_vip: true,
      });
      return updated;
    });

    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (u.id === profile.id) {
          return {
            ...u,
            isVip: true,
            vipExpiresAt: expiresAt,
            coins: Math.max(0, u.coins + netDelta),
            badges: u.badges.includes('VIP Üzv') ? u.badges : ['VIP Üzv', ...u.badges],
          };
        }
        return u;
      })
    );

    setPosts((prev) =>
      prev.map((p) => (p.authorId === profile.id ? { ...p, authorIsVip: true } : p))
    );

    const commissionLog: CommissionLogItem = {
      id: `comm-vip-${Date.now()}`,
      sourceType: 'vip',
      sourceLabel: `VIP Üzvlük (${VIP_MEMBERSHIP_DAYS} gün · 100% Sayta)`,
      senderName: profile.fullName,
      recipientName: 'PulTok Platforması',
      grossCoins: VIP_MEMBERSHIP_COST,
      siteShareCoins: VIP_MEMBERSHIP_COST,
      creatorShareCoins: 0,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setPlatformCommissionCoins((prev) => prev + VIP_MEMBERSHIP_COST);
    setCommissionLogs((prev) => [commissionLog, ...prev]);

    emitGlobalLiveSync('commission_update', {
      logItem: commissionLog,
      siteShare: VIP_MEMBERSHIP_COST,
    });
    creditOwnerBalanceIfNotSelf(VIP_MEMBERSHIP_COST);

    const vipTx: CoinTransaction = {
      id: `tx-vip-${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      type: 'vip_purchase',
      source: `Aylıq VIP Üzvlük (${VIP_MEMBERSHIP_DAYS} gün)`,
      amount: -VIP_MEMBERSHIP_COST,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setTransactions((prev) => [vipTx, ...prev]);

    playGiftSound('legendary', giftSoundEnabled);
    showToast(
      `Təbriklər! ${VIP_MEMBERSHIP_DAYS} günlük VIP Üzvlük aktivləşdirildi. Paylaşımlarınız lentdə ön sıraya çıxarıldı!`,
      'success'
    );
  };

  const handleToggleUserAdmin = async (userId: string) => {
    if (!isOwner) {
      showToast('Yalnız Baş Admin digər istifadəçilərə Admin səlahiyyəti verə bilər.', 'error');
      return;
    }
    if (togglingAdminIdsRef.current.has(userId)) return;

    const target = platformUsers.find((u) => u.id === userId);
    if (!target) return;

    if (isOwnerUser(target.email, target.username) || target.role === 'owner') {
      showToast('Baş Admin toxunulmazdır — adminlikdən çıxarıla bilməz.', 'error');
      return;
    }

    const prevRole: 'admin' | 'user' = target.role === 'admin' ? 'admin' : 'user';
    const nextRole: 'admin' | 'user' = prevRole === 'admin' ? 'user' : 'admin';
    const targetEmailLower = target.email.toLowerCase();

    togglingAdminIdsRef.current.add(userId);
    adminRoleMutationUntilRef.current = Date.now() + 5000;

    const applyLocalRole = (roleToApply: 'admin' | 'user') => {
      setDelegatedAdminEmails((prev) =>
        roleToApply === 'admin'
          ? prev.includes(targetEmailLower)
            ? prev
            : [...prev, targetEmailLower]
          : prev.filter((e) => e !== targetEmailLower)
      );

      setPlatformUsers((prev) =>
        prev.map((u) => {
          if (u.id !== userId && u.email.toLowerCase() !== targetEmailLower) return u;
          return {
            ...u,
            role: roleToApply,
            badges:
              roleToApply === 'admin'
                ? ['Admin', ...u.badges.filter((b) => b !== 'Admin')]
                : u.badges.filter((b) => b !== 'Admin'),
          };
        })
      );

      if (
        profileIdRef.current === userId ||
        profileEmailRef.current.toLowerCase() === targetEmailLower
      ) {
        setProfile((prev) => ({
          ...prev,
          role: roleToApply,
          badges:
            roleToApply === 'admin'
              ? ['Admin', ...prev.badges.filter((b) => b !== 'Admin')]
              : prev.badges.filter((b) => b !== 'Admin'),
        }));
      }
    };

    applyLocalRole(nextRole);

    try {
      const savedOk = await updateUserRoleInSupabase(target.id, nextRole, target.email);
      if (!savedOk) {
        applyLocalRole(prevRole);
        showToast(
          'Supabase verilənlər bazasında rol yenilənmədi. Zəhmət olmasa yenidən cəhd edin.',
          'error'
        );
        return;
      }

      emitGlobalLiveSync('user_role_update', {
        userId: target.id,
        email: target.email,
        role: nextRole,
      });

      if (nextRole === 'admin') {
        pushAppNotification({
          recipientId: target.id,
          actorId: profile.id,
          actorName: 'PulTok Baş Admin',
          actorUsername: ADMIN_USERNAME,
          type: 'announcement',
          title: 'Admin Səlahiyyəti Verildi',
          body: 'Baş Admin tərəfindən hesabınıza Admin səlahiyyəti verildi. Profilinizdən Admin Panelini aça bilərsiniz.',
          targetType: 'tab',
          targetId: 'profile',
          targetTab: 'profile',
        });
        showToast('İstifadəçiyə Admin səlahiyyəti verildi', 'success');
      } else {
        showToast('İstifadəçinin Admin səlahiyyəti alındı.', 'success');
      }

      await refreshSupabaseProfiles(false);
    } finally {
      togglingAdminIdsRef.current.delete(userId);
    }
  };

  const handleAddAdminByEmail = async (rawEmail: string) => {
    if (!isOwner) {
      showToast('Yalnız Baş Admin yeni Admin əlavə edə bilər.', 'error');
      return;
    }
    const cleanEmail = rawEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast('Zəhmət olmasa düzgün e-poçt ünvanı daxil edin.', 'error');
      return;
    }
    if (isOwnerUser(cleanEmail)) {
      showToast('Baş Admin artıq toxunulmaz admin statusundadır.', 'error');
      return;
    }

    adminRoleMutationUntilRef.current = Date.now() + 5000;

    setDelegatedAdminEmails((prev) =>
      prev.includes(cleanEmail) ? prev : [...prev, cleanEmail]
    );

    const dbRes = await updateUserRoleByEmailInSupabase(cleanEmail, 'admin');
    const matchedRow = dbRes.matchedUser;
    const matchedUserId = matchedRow?.id || '';

    setPlatformUsers((prev) => {
      const idx = prev.findIndex(
        (u) => (matchedUserId && u.id === matchedUserId) || u.email.toLowerCase() === cleanEmail
      );
      if (idx >= 0) {
        return prev.map((u, i) =>
          i === idx
            ? {
                ...u,
                role: 'admin',
                badges: ['Admin', ...u.badges.filter((b) => b !== 'Admin')],
              }
            : u
        );
      }
      if (matchedRow) {
        const addedFromDb: UserProfile = {
          ...GUEST_PROFILE,
          id: matchedRow.id,
          email: cleanEmail,
          fullName: matchedRow.full_name || cleanEmail.split('@')[0],
          username: matchedRow.username || cleanEmail.split('@')[0],
          bio: matchedRow.bio || 'PulTok sosial şəbəkəsi istifadəçisi.',
          city: matchedRow.city || 'Bakı, Azərbaycan',
          coins: typeof matchedRow.coins === 'number' ? matchedRow.coins : 50,
          role: 'admin',
          badges: ['Admin', 'Təsdiqlənmiş Üzv'],
          isOnline: true,
          joinedAt: 'Supabase Üzvü',
        };
        return [addedFromDb, ...prev];
      }
      return prev;
    });

    if (profile.email.toLowerCase() === cleanEmail && !isOwnerUser(profile.email)) {
      setProfile((prev) => ({
        ...prev,
        role: 'admin',
        badges: ['Admin', ...prev.badges.filter((b) => b !== 'Admin')],
      }));
    }

    const existingTarget = platformUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    const syncId = matchedUserId || existingTarget?.id || '';

    emitGlobalLiveSync('user_role_update', {
      userId: syncId,
      email: cleanEmail,
      role: 'admin',
    });

    if (syncId) {
      pushAppNotification({
        recipientId: syncId,
        actorId: profile.id,
        actorName: 'PulTok Baş Admin',
        actorUsername: ADMIN_USERNAME,
        type: 'announcement',
        title: 'Admin Səlahiyyəti Verildi',
        body: 'Baş Admin tərəfindən hesabınıza Admin səlahiyyəti verildi. Profilinizdən Admin Panelini aça bilərsiniz.',
        targetType: 'tab',
        targetId: 'profile',
        targetTab: 'profile',
      });
    }

    showToast(
      dbRes.updated
        ? `${cleanEmail} istifadəçisinə Admin səlahiyyəti verildi və Supabase-də yeniləndi!`
        : `${cleanEmail} admin siyahısına əlavə edildi. Sayta daxil olan kimi Admin Panelini aça biləcək.`,
      'success'
    );
  };

  const handleRemoveAdminByEmail = async (rawEmail: string) => {
    if (!isOwner) {
      showToast('Yalnız Baş Admin səlahiyyəti geri ala bilər.', 'error');
      return;
    }
    const cleanEmail = rawEmail.trim().toLowerCase();
    if (!cleanEmail || isOwnerUser(cleanEmail)) {
      showToast('Baş Admin toxunulmazdır — adminlikdən çıxarıla bilməz.', 'error');
      return;
    }

    adminRoleMutationUntilRef.current = Date.now() + 5000;

    setDelegatedAdminEmails((prev) => prev.filter((e) => e !== cleanEmail));
    setPlatformUsers((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === cleanEmail
          ? {
              ...u,
              role: 'user',
              badges: u.badges.filter((b) => b !== 'Admin'),
            }
          : u
      )
    );

    if (profile.email.toLowerCase() === cleanEmail && !isOwnerUser(profile.email)) {
      setProfile((prev) => ({
        ...prev,
        role: 'user',
        badges: prev.badges.filter((b) => b !== 'Admin'),
      }));
    }

    await updateUserRoleByEmailInSupabase(cleanEmail, 'user');
    const existingTarget = platformUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail
    );
    emitGlobalLiveSync('user_role_update', {
      userId: existingTarget?.id || '',
      email: cleanEmail,
      role: 'user',
    });
    showToast(`${cleanEmail} ünvanının Admin səlahiyyəti alındı.`, 'success');
  };

  // Coin-Billed Voice & Video Call Handlers (Strictly paid in coins, 60% site / 40% recipient)
  const handleStartCall = (peer: UserProfile, callType: CallType) => {
    if (!requireAuthenticatedUser()) {
      return;
    }
    if (peer.id === profile.id) {
      showToast('Özünüzə zəng edə bilməzsiniz.', 'error');
      return;
    }
    const rate = CALL_RATES[callType];
    if (coinsRef.current < rate) {
      showToast(
        `${callType === 'video' ? 'Görüntülü' : 'Səsli'} zəng üçün minimum ${rate} PulTok Sikkəsi lazımdır. Balansınızı artırın.`,
        'error'
      );
      setWalletModalState({ isOpen: true, tab: 'buy' });
      return;
    }

    if (callAutoAnswerTimerRef.current) {
      window.clearTimeout(callAutoAnswerTimerRef.current);
      callAutoAnswerTimerRef.current = null;
    }
    remoteRingAckRef.current = false;

    const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const session: ActiveCallSession = {
      callId,
      callType,
      role: 'caller',
      status: 'ringing',
      peerId: peer.id,
      peerEmail: peer.email,
      peerName: peer.fullName,
      peerUsername: peer.username,
      peerAvatarUrl: peer.avatarUrl,
      ratePerMinute: rate,
    };
    setActiveCall(session);

    const invite: IncomingCallInvite = {
      callId,
      callType,
      callerId: profile.id,
      callerEmail: profile.email,
      callerName: profile.fullName,
      callerUsername: profile.username,
      callerAvatarUrl: profile.avatarUrl,
      calleeId: peer.id,
      calleeEmail: peer.email,
      ratePerMinute: rate,
      createdAt: Date.now(),
    };
    emitGlobalLiveSync('call_invite', { invite });
    void insertCallToSupabase({
      id: callId,
      callerId: profile.id,
      receiverId: peer.id,
      callType,
      status: 'ringing',
      callerName: profile.fullName,
      callerUsername: profile.username,
      callerAvatarUrl: profile.avatarUrl,
      callerEmail: profile.email,
      receiverEmail: peer.email,
      ratePerMinute: rate,
    });
    void triggerSupabasePushNotification({
      targetUserId: peer.id,
      eventType: 'incoming_call',
      title: '📞 Gələn Zəng - PulTok',
      body: `${profile.fullName} sizə zəng edir!`,
      url: 'https://pultok.com',
      data: {
        type: 'incoming_call',
        callId,
        callType,
        callerId: profile.id,
        callerName: profile.fullName,
        callerUsername: profile.username,
        callerEmail: profile.email,
        callerAvatarUrl: profile.avatarUrl,
        ratePerMinute: rate,
      },
    });
  };

  const handleAcceptIncomingCall = () => {
    if (!incomingCall) return;
    const invite = incomingCall;
    setIncomingCall(null);
    setActiveCall({
      callId: invite.callId,
      callType: invite.callType,
      role: 'callee',
      status: 'connected',
      peerId: invite.callerId,
      peerEmail: invite.callerEmail,
      peerName: invite.callerName,
      peerUsername: invite.callerUsername,
      peerAvatarUrl: invite.callerAvatarUrl,
      ratePerMinute: invite.ratePerMinute,
    });
    emitGlobalLiveSync('call_accept', { callId: invite.callId });
    void updateCallStatusInSupabase(invite.callId, 'connected');
  };

  const handleRejectIncomingCall = () => {
    if (!incomingCall) return;
    emitGlobalLiveSync('call_reject', { callId: incomingCall.callId });
    void updateCallStatusInSupabase(incomingCall.callId, 'rejected');
    setIncomingCall(null);
  };

  const handleRemoteCallAccepted = useCallback((callId: string) => {
    if (callAutoAnswerTimerRef.current) {
      window.clearTimeout(callAutoAnswerTimerRef.current);
      callAutoAnswerTimerRef.current = null;
    }
    setActiveCall((prev) =>
      prev && prev.callId === callId && prev.status === 'ringing'
        ? { ...prev, status: 'connected' }
        : prev
    );
  }, []);

  const handleBillCallMinute = useCallback(
    (
      peerId: string,
      peerName: string,
      callType: CallType,
      minuteNumber: number
    ): { ok: boolean; message?: string } => {
      const rate = CALL_RATES[callType];
      if (coinsRef.current < rate) {
        return {
          ok: false,
          message: 'Balansınız bitdiyi üçün zəng avtomatik dayandırıldı.',
        };
      }

      const siteShare = Math.round(rate * SITE_COMMISSION_RATE);
      const creatorShare = rate - siteShare;
      const callLabel = callType === 'video' ? 'Görüntülü Zəng' : 'Səsli Zəng';
      const nowLabel = new Date().toLocaleTimeString('az-AZ', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const callerIsOwner = isOwnerUser(profileEmailRef.current, profile.username);
      const ownerCallDelta = callerIsOwner ? -rate + siteShare : -rate;

      lastCoinMutationAtRef.current = Date.now();
      coinsRef.current = Math.max(0, coinsRef.current + ownerCallDelta);

      setProfile((prev) => {
        const nextCoins = Math.max(0, prev.coins + ownerCallDelta);
        const updated = {
          ...prev,
          coins: nextCoins,
          withdrawableCoins: callerIsOwner
            ? (prev.withdrawableCoins ?? 0) + siteShare
            : prev.withdrawableCoins,
          stats: callerIsOwner
            ? { ...prev.stats, coinsEarned: prev.stats.coinsEarned + siteShare }
            : prev.stats,
        };
        syncProfileToSupabase(authUser, {
          full_name: updated.fullName,
          username: updated.username,
          bio: updated.bio,
          city: updated.city,
          coins: updated.coins,
          cover_theme: updated.coverTheme,
          social_links: { ...updated.socialLinks },
          role: updated.role,
        });
        return updated;
      });

      setPlatformUsers((prev) =>
        prev.map((u) => {
          if (u.id === profile.id) {
            return { ...u, coins: Math.max(0, u.coins + ownerCallDelta) };
          }
          if (u.id === peerId) {
            return {
              ...u,
              coins: u.coins + creatorShare,
              withdrawableCoins: (u.withdrawableCoins ?? 0) + creatorShare,
              stats: { ...u.stats, coinsEarned: u.stats.coinsEarned + creatorShare },
            };
          }
          return u;
        })
      );

      const commissionLog: CommissionLogItem = {
        id: `comm-call-${Date.now()}-${minuteNumber}`,
        sourceType: callType === 'video' ? 'video_call' : 'voice_call',
        sourceLabel: `${callLabel} · ${minuteNumber}-ci dəq`,
        senderName: profile.fullName,
        recipientName: peerName,
        grossCoins: rate,
        siteShareCoins: siteShare,
        creatorShareCoins: creatorShare,
        createdAt: `Bu gün, ${nowLabel}`,
      };
      setPlatformCommissionCoins((prev) => prev + siteShare);
      setCommissionLogs((prev) => [commissionLog, ...prev]);

      emitGlobalLiveSync('commission_update', {
        logItem: commissionLog,
        siteShare,
      });
      const peerUser = platformUsersRef.current.find((u) => u.id === peerId);
      void creditUserCoinsInSupabase(peerId, creatorShare, peerUser?.email);
      emitGlobalLiveSync('user_wallet_credit', {
        userId: peerId,
        targetEmail: peerUser?.email,
        addCoins: creatorShare,
        addWithdrawableCoins: creatorShare,
        addEarnedCoins: creatorShare,
      });
      creditOwnerBalanceIfNotSelf(siteShare);

      const chargeTx: CoinTransaction = {
        id: `tx-call-c-${Date.now()}-${minuteNumber}`,
        userId: profile.id,
        userName: profile.fullName,
        type: 'call_charge',
        source: `${callLabel} (${minuteNumber}-ci dəq) → ${peerName}`,
        amount: -rate,
        createdAt: `Bu gün, ${nowLabel}`,
      };
      const earnTx: CoinTransaction = {
        id: `tx-call-e-${Date.now() + 1}-${minuteNumber}`,
        userId: peerId,
        userName: peerName,
        type: 'call_earning',
        source: `${callLabel} Qazancı · ${profile.fullName}`,
        amount: creatorShare,
        createdAt: `Bu gün, ${nowLabel}`,
      };
      setTransactions((prev) => [chargeTx, earnTx, ...prev]);
      void insertTransactionToSupabase({
        id: chargeTx.id,
        user_id: chargeTx.userId,
        user_name: chargeTx.userName,
        type: chargeTx.type,
        source: chargeTx.source,
        amount: chargeTx.amount,
      });
      void insertTransactionToSupabase({
        id: earnTx.id,
        user_id: earnTx.userId,
        user_name: earnTx.userName,
        type: earnTx.type,
        source: earnTx.source,
        amount: earnTx.amount,
      });

      return { ok: true };
    },
    [
      authUser,
      creditOwnerBalanceIfNotSelf,
      emitGlobalLiveSync,
      profile.fullName,
      profile.id,
      profile.username,
    ]
  );

  const handleOpenUserProfile = useCallback(
    (
      userOrPartial: Partial<UserProfile> & {
        id?: string;
        username?: string;
        fullName?: string;
        avatarUrl?: string;
      }
    ) => {
      const cleanId = (userOrPartial.id || '').trim();
      const cleanUsername = (userOrPartial.username || '')
        .trim()
        .toLowerCase()
        .replace(/^@+/, '');
      const matched =
        platformUsersRef.current.find(
          (u) =>
            (cleanId && u.id === cleanId) ||
            (cleanUsername && u.username.toLowerCase() === cleanUsername)
        ) ||
        (cleanId === profile.id ||
        (cleanUsername && cleanUsername === profile.username.toLowerCase())
          ? profile
          : null);

      if (matched) {
        setSelectedPublicProfileUser(matched);
        return;
      }

      setSelectedPublicProfileUser({
        ...GUEST_PROFILE,
        id: cleanId || `user-${cleanUsername || Date.now()}`,
        email: userOrPartial.email || '',
        fullName: userOrPartial.fullName || userOrPartial.username || 'PulTok İstifadəçisi',
        username: cleanUsername || 'pultok_user',
        bio: userOrPartial.bio || 'PulTok sosial şəbəkəsi istifadəçisi.',
        city: userOrPartial.city || 'Bakı, Azərbaycan',
        avatarUrl: userOrPartial.avatarUrl || IMAGES.avatar,
        isVip: Boolean(userOrPartial.isVip),
        isOnline: Boolean(userOrPartial.isOnline),
        lastSeen: userOrPartial.lastSeen,
      });
    },
    [profile]
  );

  const handleEndCall = useCallback(
    (reason?: string) => {
      if (callAutoAnswerTimerRef.current) {
        window.clearTimeout(callAutoAnswerTimerRef.current);
        callAutoAnswerTimerRef.current = null;
      }
      if (reason) {
        setActiveCall((prev) => {
          if (prev && prev.status !== 'ended') {
            emitGlobalLiveSync('call_end', {
              callId: prev.callId,
              reason: `${profile.fullName} zəngi bitirdi.`,
            });
            void updateCallStatusInSupabase(prev.callId, 'ended');
          }
          return prev ? { ...prev, status: 'ended', endedReason: reason } : null;
        });
        showToast(reason, 'error');
      } else {
        setActiveCall((prev) => {
          if (prev && prev.status !== 'ended') {
            emitGlobalLiveSync('call_end', {
              callId: prev.callId,
              reason: `${profile.fullName} zəngi bitirdi.`,
            });
            void updateCallStatusInSupabase(prev.callId, 'ended');
          }
          return null;
        });
      }
    },
    [emitGlobalLiveSync, profile.fullName, showToast]
  );

  // Wallet: Coin Purchases (M10 / Binance USD) & Creator Withdrawals (Min 5 AZN = 500 coins)
  const handleSavePaymentSettings = (settings: PaymentSettingsConfig) => {
    if (!isAdmin && !isOwner) return;
    setPaymentSettings(settings);
    emitGlobalLiveSync('payment_settings_update', { settings });
    showToast('M10 və Binance USD ödəniş ayarları yadda saxlanıldı.', 'success');
  };

  const handleSubmitPaymentReceipt = (payload: {
    packageItem: CoinPackage;
    method: PaymentMethod;
    paymentChannel?: PaymentChannel;
    region?: PaymentRegion;
    transactionId: string;
    senderNote?: string;
  }): { ok: boolean; error?: string } => {
    if (!requireAuthenticatedUser()) {
      return { ok: false, error: GUEST_LOCK_WARNING };
    }
    if (hasMaliciousCodeInFields([payload.transactionId, payload.senderNote])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return { ok: false, error: SECURITY_XSS_SQL_NOTICE };
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'payment', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return { ok: false, error: rateCheck.message };
    }

    const safeTxId = sanitizeUserText(payload.transactionId);
    const safeSenderNote = payload.senderNote
      ? sanitizeUserText(payload.senderNote)
      : undefined;
    const normalizedTxId = safeTxId.trim().toUpperCase();
    if (normalizedTxId.length < 4) {
      return { ok: false, error: 'Zəhmət olmasa düzgün əməliyyat kodu (Order ID / TXID) daxil edin.' };
    }

    const isDuplicate =
      usedTransactionIds.includes(normalizedTxId) ||
      paymentRequests.some(
        (r) => r.transactionId.trim().toUpperCase() === normalizedTxId
      );
    if (isDuplicate) {
      const errMsg =
        'Bu qəbz / əməliyyat kodu artıq sistemdə istifadə olunub! Eyni qəbzin ikinci dəfə istifadəsi bloklandı.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }

    const resolvedChannel: PaymentChannel =
      payload.paymentChannel || (payload.method === 'm10' ? 'm10' : 'binance_pay');
    const usdAmount = payload.packageItem.usdtPrice;
    const channelPrefix =
      resolvedChannel === 'binance_pay'
        ? `[Binance Pay ID · $${usdAmount.toFixed(2)}]`
        : resolvedChannel === 'usdt_crypto'
        ? `[Kripto USDT · $${usdAmount.toFixed(2)}]`
        : '';
    const combinedNote = channelPrefix
      ? safeSenderNote
        ? `${channelPrefix} ${safeSenderNote}`
        : channelPrefix
      : safeSenderNote || undefined;

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newReceipt: PaymentReceiptRequest = {
      id: `pay-${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      userUsername: profile.username,
      packageCoins: payload.packageItem.coins,
      amountAzn: payload.packageItem.aznPrice,
      amountUsd: usdAmount,
      method: payload.method,
      paymentChannel: resolvedChannel,
      transactionId: safeTxId.trim(),
      normalizedTxId,
      senderNote: combinedNote,
      status: 'Gözləmədə',
      createdAt: `Bu gün, ${nowLabel}`,
    };

    setUsedTransactionIds((prev) => [normalizedTxId, ...prev]);
    setPaymentRequests((prev) => [newReceipt, ...prev]);
    void upsertPaymentToSupabase(newReceipt);
    emitGlobalLiveSync('payment_receipt_upsert', {
      receipt: newReceipt,
      normalizedTxId,
    });
    showToast(
      'Ödəniş qəbziniz Baş Admin təsdiqinə göndərildi! Təsdiqdən sonra sikkələr hesabınıza yüklənəcək.',
      'success'
    );
    return { ok: true };
  };

  const handleApprovePaymentReceipt = (receiptId: string) => {
    if (!isAdmin && !isOwner) return;
    const req = paymentRequests.find((r) => r.id === receiptId);
    if (!req || req.status !== 'Gözləmədə') return;

    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const updatedReq: PaymentReceiptRequest = {
      ...req,
      status: 'Təsdiqləndi',
    };
    setPaymentRequests((prev) =>
      prev.map((r) => (r.id === receiptId ? updatedReq : r))
    );
    void updatePaymentStatusInSupabase(receiptId, 'Təsdiqləndi', updatedReq);
    void creditUserCoinsInSupabase(req.userId, req.packageCoins);

    if (req.userId === profile.id) {
      lastCoinMutationAtRef.current = Date.now();
      coinsRef.current += req.packageCoins;
      setProfile((prev) => ({ ...prev, coins: prev.coins + req.packageCoins }));
    }
    setPlatformUsers((prev) =>
      prev.map((u) =>
        u.id === req.userId ? { ...u, coins: u.coins + req.packageCoins } : u
      )
    );

    const usdAmount =
      typeof req.amountUsd === 'number'
        ? req.amountUsd
        : Number((req.amountAzn * 0.6).toFixed(2));
    const methodText =
      req.method === 'm10'
        ? `M10 · ${req.amountAzn} AZN`
        : req.paymentChannel === 'usdt_crypto'
        ? `Kripto USDT · $${usdAmount.toFixed(2)} USD`
        : `Binance Pay ID · $${usdAmount.toFixed(2)} USD`;

    const tx: CoinTransaction = {
      id: `tx-buy-${Date.now()}`,
      userId: req.userId,
      userName: req.userName,
      type: 'coin_purchase',
      source: `Sikkə Alışı (${methodText})`,
      amount: req.packageCoins,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setTransactions((prev) => [tx, ...prev]);
    void insertTransactionToSupabase({
      id: tx.id,
      user_id: tx.userId,
      user_name: tx.userName,
      type: tx.type,
      source: tx.source,
      amount: tx.amount,
    });

    pushAppNotification({
      recipientId: req.userId,
      actorId: profile.id,
      actorName: 'PulTok Ödəniş Sistemi',
      actorUsername: 'pultok',
      type: 'announcement',
      title: 'Sikkə Alışınız Təsdiqləndi!',
      body: `+${req.packageCoins} PulTok Sikkəsi (${
        req.method === 'm10' ? `${req.amountAzn} AZN` : `$${usdAmount.toFixed(2)} USD`
      }) hesabınıza yükləndi.`,
      targetType: 'tab',
      targetId: 'profile',
      targetTab: 'profile',
    });

    emitGlobalLiveSync('payment_receipt_upsert', { receipt: updatedReq });
    emitGlobalLiveSync('user_wallet_credit', {
      userId: req.userId,
      addCoins: req.packageCoins,
      addWithdrawableCoins: 0,
      addEarnedCoins: 0,
    });
    showToast(`${req.userName} üçün +${req.packageCoins} Sikkə yükləndi!`, 'success');
  };

  const handleRejectPaymentReceipt = (receiptId: string) => {
    if (!isAdmin && !isOwner) return;
    const req = paymentRequests.find((r) => r.id === receiptId);
    if (!req || req.status !== 'Gözləmədə') return;

    const updatedReq: PaymentReceiptRequest = {
      ...req,
      status: 'Rədd edildi',
    };
    setPaymentRequests((prev) =>
      prev.map((r) => (r.id === receiptId ? updatedReq : r))
    );
    void updatePaymentStatusInSupabase(receiptId, 'Rədd edildi', updatedReq);
    emitGlobalLiveSync('payment_receipt_upsert', { receipt: updatedReq });
    showToast('Ödəniş qəbzi rədd edildi.', 'success');
  };

  const handleSubmitWithdrawal = (payload: {
    amountCoins: number;
    method: PaymentMethod;
    destination: string;
  }): { ok: boolean; error?: string } => {
    if (!requireAuthenticatedUser()) {
      return { ok: false, error: GUEST_LOCK_WARNING };
    }
    if (hasMaliciousCodeInFields([payload.destination])) {
      showToast(SECURITY_XSS_SQL_NOTICE, 'error');
      return { ok: false, error: SECURITY_XSS_SQL_NOTICE };
    }
    const rateCheck = checkSecurityRateLimit(profile.id, 'payment', 5, 60_000);
    if (!rateCheck.allowed) {
      showToast(rateCheck.message!, 'error');
      return { ok: false, error: rateCheck.message };
    }
    const safeDestination = sanitizeUserText(payload.destination);
    if (!safeDestination) {
      return { ok: false, error: 'Zəhmət olmasa düzgün hesab ünvanı daxil edin.' };
    }

    const availableWithdrawable = profile.withdrawableCoins ?? 0;
    if (payload.amountCoins < MIN_WITHDRAWAL_COINS) {
      return {
        ok: false,
        error: `Minimum çıxarış məbləği ${MIN_WITHDRAWAL_COINS} qazanılmış sikkədir (${(
          MIN_WITHDRAWAL_COINS / COINS_PER_AZN
        ).toFixed(2)} AZN).`,
      };
    }
    if (payload.amountCoins > availableWithdrawable) {
      return {
        ok: false,
        error: `Qazanılmış çıxarış balansınız kifayət deyil (${availableWithdrawable} sikkə).`,
      };
    }

    const amountAzn = Number((payload.amountCoins / COINS_PER_AZN).toFixed(2));
    const nowLabel = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    lastCoinMutationAtRef.current = Date.now();
    coinsRef.current = Math.max(0, coinsRef.current - payload.amountCoins);
    setProfile((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - payload.amountCoins),
      withdrawableCoins: Math.max(0, (prev.withdrawableCoins ?? 0) - payload.amountCoins),
      diamonds: Math.max(0, (prev.diamonds ?? prev.withdrawableCoins ?? 0) - payload.amountCoins),
    }));
    setPlatformUsers((prev) =>
      prev.map((u) =>
        u.id === profile.id
          ? {
              ...u,
              coins: Math.max(0, u.coins - payload.amountCoins),
              withdrawableCoins: Math.max(
                0,
                (u.withdrawableCoins ?? 0) - payload.amountCoins
              ),
              diamonds: Math.max(
                0,
                (u.diamonds ?? u.withdrawableCoins ?? 0) - payload.amountCoins
              ),
            }
          : u
      )
    );

    const newWithdrawal: WithdrawalRequest = {
      id: `wd-${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      userUsername: profile.username,
      amountCoins: payload.amountCoins,
      amountAzn,
      method: payload.method,
      destination: safeDestination,
      status: 'Gözləmədə',
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setWithdrawalRequests((prev) => [newWithdrawal, ...prev]);

    const methodLabel =
      payload.method === 'bank_card'
        ? 'Bank Kartı'
        : payload.method === 'm10'
        ? 'M10'
        : 'Binance USD';

    const tx: CoinTransaction = {
      id: `tx-wd-${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      type: 'withdrawal',
      source: `Pul Çıxarış Sorğusu (${amountAzn.toFixed(2)} AZN · ${methodLabel})`,
      amount: -payload.amountCoins,
      createdAt: `Bu gün, ${nowLabel}`,
    };
    setTransactions((prev) => [tx, ...prev]);

    emitGlobalLiveSync('withdrawal_upsert', { withdrawal: newWithdrawal });
    void reconcileBalanceAndRoleFromSupabase(true);
    showToast(
      `${amountAzn.toFixed(2)} AZN (${payload.amountCoins} sikkə) çıxarış sorğunuz Baş Adminə göndərildi!`,
      'success'
    );
    return { ok: true };
  };

  /**
   * Fast Card Payment Top-Up Handler
   * Simulates immediate card processing and adds coins to user's wallet.
   *
   * PRODUCTION PAYMENT GATEWAY INTEGRATION:
   * To connect live online banking (e.g. Payriff, Kapital Bank / Birkart, Pasha Bank, or Stripe):
   * 1. Send { packageId: payload.packageItem.id, amountAzn: payload.packageItem.aznPrice, cardNumber: payload.cardNumber, expiry: payload.expiry, cvv: payload.cvv }
   *    to your backend endpoint (e.g. POST /api/payment/create-order).
   * 2. Receive 3DS redirect or session token, verify transaction signature via webhook.
   * 3. Upon HTTP 200 confirmation, credit coins to user database balance.
   */
  const handleInstantCardTopUp = useCallback(
    (payload: { packageItem: CoinPackage; cardNumber: string; expiry: string; cvv: string }): { ok: boolean; error?: string } => {
      const coinsToAdd = payload.packageItem.coins;
      const last4 = payload.cardNumber.replace(/\s+/g, '').slice(-4) || '••••';

      lastCoinMutationAtRef.current = Date.now();
      coinsRef.current += coinsToAdd;
      setProfile((prev) => ({
        ...prev,
        coins: prev.coins + coinsToAdd,
      }));
      setPlatformUsers((prev) =>
        prev.map((u) => (u.id === profile.id ? { ...u, coins: u.coins + coinsToAdd } : u))
      );

      const newTx: CoinTransaction = {
        id: `tx-card-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        userId: profile.id,
        userName: profile.fullName || profile.username,
        type: 'coin_purchase',
        source: `Bank Kartı (*${last4}) · ${payload.packageItem.aznPrice} AZN`,
        amount: coinsToAdd,
        createdAt: 'İndicə',
      };
      setTransactions((prev) => [newTx, ...prev]);

      showToast(`Təbrik edirik! +${coinsToAdd} Sikkə anında balansınıza əlavə edildi!`, 'success');
      playGiftSound('daily', giftSoundEnabled);
      return { ok: true };
    },
    [profile.id, profile.fullName, profile.username, showToast, giftSoundEnabled]
  );

  const handleApproveWithdrawal = (withdrawalId: string) => {
    if (!isAdmin && !isOwner) return;
    const req = withdrawalRequests.find((w) => w.id === withdrawalId);
    if (!req || req.status !== 'Gözləmədə') return;

    const updated: WithdrawalRequest = {
      ...req,
      status: 'Ödənildi',
    };
    setWithdrawalRequests((prev) =>
      prev.map((w) => (w.id === withdrawalId ? updated : w))
    );
    emitGlobalLiveSync('withdrawal_upsert', { withdrawal: updated });
    pushAppNotification({
      recipientId: req.userId,
      actorId: profile.id,
      actorName: 'PulTok Maliyyə',
      actorUsername: 'pultok',
      type: 'announcement',
      title: 'Pul Çıxarışınız Ödənildi!',
      body: `${req.amountAzn.toFixed(2)} AZN (${req.destination}) hesabınıza köçürüldü.`,
      targetType: 'tab',
      targetId: 'profile',
      targetTab: 'profile',
    });
    showToast(`${req.userName} üçün ${req.amountAzn.toFixed(2)} AZN çıxarış təsdiqləndi.`, 'success');
  };

  const handleRejectWithdrawal = (withdrawalId: string) => {
    if (!isAdmin && !isOwner) return;
    const req = withdrawalRequests.find((w) => w.id === withdrawalId);
    if (!req || req.status !== 'Gözləmədə') return;

    const updated: WithdrawalRequest = {
      ...req,
      status: 'Rədd edildi',
    };
    setWithdrawalRequests((prev) =>
      prev.map((w) => (w.id === withdrawalId ? updated : w))
    );

    if (req.userId === profile.id) {
      coinsRef.current += req.amountCoins;
      setProfile((prev) => ({
        ...prev,
        coins: prev.coins + req.amountCoins,
        withdrawableCoins: (prev.withdrawableCoins ?? 0) + req.amountCoins,
      }));
    }
    setPlatformUsers((prev) =>
      prev.map((u) =>
        u.id === req.userId
          ? {
              ...u,
              coins: u.coins + req.amountCoins,
              withdrawableCoins: (u.withdrawableCoins ?? 0) + req.amountCoins,
            }
          : u
      )
    );
    emitGlobalLiveSync('withdrawal_upsert', { withdrawal: updated });
    emitGlobalLiveSync('user_wallet_credit', {
      userId: req.userId,
      addCoins: req.amountCoins,
      addWithdrawableCoins: req.amountCoins,
      addEarnedCoins: 0,
    });
    showToast('Çıxarış sorğusu rədd edildi və sikkələr istifadəçiyə qaytarıldı.', 'success');
  };

  const unreadMessagesCount = directMessages.filter(
    (m) => m.receiverId === profile.id && !readMessageIds.includes(m.id)
  ).length;

  // Anti-Clickjacking Block: prevent PulTok from being embedded in unauthorized external iframes
  if (isClickjacked) {
    return (
      <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-[#131A2A] p-6 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display text-xl font-bold text-white">
            Kiber-Təhlükəsizlik Qalxanı
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            PulTok kənar saytların içində (iframe / Clickjacking) açıla bilməz. Hesabınızın və
            sikkələrinizin təhlükəsizliyi üçün birbaşa rəsmi ünvandan daxil olun.
          </p>
          <a
            href="https://pultok.com/"
            target="_top"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center hover:bg-amber-300 transition-colors"
          >
            Rəsmi PulTok.com Saytına Keç
          </a>
        </div>
      </div>
    );
  }

  // Prevent flashing home page while checking session on /admin
  if (!authSessionChecked && isAdminPath()) {
    return <div className="min-h-screen bg-[#0B0F19]" />;
  }

  const pendingPaymentsCount = paymentRequests.filter(
    (r) => r.status === 'Gözləmədə'
  ).length;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#0B0F19] text-slate-100 flex flex-col">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        profile={profile}
        apkConfig={apkConfig}
        isApkMode={isApkMode}
        isGoogleAuthed={Boolean(authUser)}
        notifications={visibleNotifications}
        notificationPrefs={notificationPrefs}
        pushPermission={pushPermission}
        unreadMessagesCount={unreadMessagesCount}
        onNotificationClick={handleNotificationClick}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onUpdateNotificationPrefs={setNotificationPrefs}
        onRequestPushPermission={handleRequestPushPermission}
        onOpenCreate={() => {
          if (!requireAuthenticatedUser()) return;
          setCreateModalState({ isOpen: true, tab: 'reels', publishAsStory: false });
        }}
        onOpenMessages={() => handleOpenMessages()}
        onOpenAuth={() => {
          setGuestLockNotice(null);
          setIsAuthModalOpen(true);
        }}
        onOpenWallet={(tab = 'buy') => {
          if (!requireAuthenticatedUser()) return;
          setWalletModalState({ isOpen: true, tab });
        }}
        canAccessAdmin={isAdmin}
        adminRoleLabel={isOwner ? 'Baş Admin' : 'Admin'}
        pendingPaymentsCount={pendingPaymentsCount}
        onOpenAdmin={handleOpenSecretAdmin}
        onNotify={showToast}
        giftSoundEnabled={giftSoundEnabled}
        onToggleGiftSound={handleToggleGiftSound}
      />

      <main className="flex-1 max-w-6xl w-full min-w-0 mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-10">
        {activeTab === 'discover' && (
          <DiscoverView
            profile={profile}
            users={platformUsers}
            posts={posts}
            stories={stories}
            liveRooms={liveRooms}
            followingIds={followingIds}
            adSenseConfig={adSenseConfig}
            apkConfig={apkConfig}
            nativeSponsorConfig={nativeSponsorConfig}
            affiliateProducts={affiliateProducts}
            giftSoundEnabled={giftSoundEnabled}
            onToggleGiftSound={handleToggleGiftSound}
            onOpenCreatePost={() => {
              if (!requireAuthenticatedUser()) return;
              setCreateModalState({ isOpen: true, tab: 'post', publishAsStory: false });
            }}
            onOpenCreateStory={() => {
              if (!requireAuthenticatedUser()) return;
              setCreateModalState({ isOpen: true, tab: 'post', publishAsStory: true });
            }}
            onOpenRooms={() => handleSelectTab('rooms')}
            onEnterRoom={(roomId) => {
              if (handleEnterRoom(roomId)) {
                setPendingLiveRoomId(roomId);
                handleSelectTab('rooms');
              }
            }}
            onStartLiveBroadcast={() => {
              if (!requireAuthenticatedUser()) return;
              setCreateModalState({ isOpen: true, tab: 'live', publishAsStory: false });
            }}
            onOpenRecommendations={() => handleSelectTab('recommendations')}
            onToggleLike={handleToggleLike}
            onAddComment={handleAddComment}
            onRecordView={handleRecordPostView}
            onSendGift={handleSendGift}
            onPreviewGift={handlePreviewGift}
            onToggleFollowCreator={handleToggleFollowCreator}
            onOpenMessages={handleOpenMessages}
            onOpenUserProfile={handleOpenUserProfile}
            onReportPost={handleReportPost}
            onNotify={showToast}
          />
        )}

        {activeTab === 'rooms' && (
          <RoomsView
            profile={profile}
            isAdmin={isAdmin || isOwner}
            rooms={liveRooms}
            platformUsers={platformUsers}
            giftLogs={giftLogs}
            zegoConfig={zegoConfig}
            pendingLiveRoomId={pendingLiveRoomId}
            onClearPendingLiveRoom={() => setPendingLiveRoomId(null)}
            giftSoundEnabled={giftSoundEnabled}
            onToggleGiftSound={handleToggleGiftSound}
            onEnterRoom={handleEnterRoom}
            onCreateRoom={handleCreateRoom}
            onStartLiveBroadcast={() => {
              setCreateModalState({ isOpen: true, tab: 'live', publishAsStory: false });
              return '';
            }}
            onEndLiveBroadcast={handleEndLiveBroadcast}
            onJoinLeaveSeat={handleJoinLeaveSeat}
            onToggleSeatMute={handleToggleSeatMute}
            onToggleSeatLock={handleToggleSeatLock}
            onToggleRoomSeatCount={handleToggleRoomSeatCount}
            onToggleRoomPkBattle={handleToggleRoomPkBattle}
            onUpdateRoomEntryPrice={handleUpdateRoomEntryPrice}
            onUpdateRoomTheme={handleUpdateRoomTheme}
            onUpdateRoomMusic={handleUpdateRoomMusic}
            onSendRoomMessage={handleSendRoomMessage}
            onSendRoomGift={handleSendRoomGift}
            onPreviewGift={handlePreviewGift}
            onOpenGamesHub={() => handleSelectTab('games')}
            onOpenUserProfile={handleOpenUserProfile}
            onNotify={showToast}
          />
        )}

        {activeTab === 'profile' && (
          <VipProfileView
            profile={profile}
            posts={posts}
            adSenseConfig={adSenseConfig}
            apkConfig={apkConfig}
            nativeSponsorConfig={nativeSponsorConfig}
            affiliateProducts={affiliateProducts}
            leaderboardRank={leaderboardRank}
            followingIds={followingIds}
            focusedPostId={focusedPostId}
            onClearFocusedPost={() => setFocusedPostId(null)}
            onOpenEdit={() => setIsEditProfileOpen(true)}
            onOpenWallet={(tab = 'buy') => setWalletModalState({ isOpen: true, tab })}
            canAccessSecretAdmin={isAdmin}
            pendingPaymentsCount={pendingPaymentsCount}
            onOpenSecretAdmin={handleOpenSecretAdmin}
            onPurchaseVip={handlePurchaseVipMembership}
            onToggleLike={handleToggleLike}
            onAddComment={handleAddComment}
            onAddPost={handleAddPost}
            onRecordView={handleRecordPostView}
            onSendGift={handleSendGift}
            onPreviewGift={handlePreviewGift}
            giftSoundEnabled={giftSoundEnabled}
            onToggleGiftSound={handleToggleGiftSound}
            onToggleFollowCreator={handleToggleFollowCreator}
            onOpenMessages={handleOpenMessages}
            onOpenUserProfile={handleOpenUserProfile}
            onGoToGames={() => handleSelectTab('games')}
            onGoToLeaderboard={() => handleSelectTab('leaderboard')}
            onGoToRecommendations={() => handleSelectTab('recommendations')}
            withdrawalRequests={withdrawalRequests}
            onSubmitWithdrawal={handleSubmitWithdrawal}
            onReportPost={handleReportPost}
            onNotify={showToast}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksView
            profile={profile}
            tasks={youtubeTasks}
            completedTaskIds={completedTaskIds}
            adSenseConfig={adSenseConfig}
            onCompleteTask={handleCompleteYouTubeTask}
            onNotify={showToast}
          />
        )}

        {activeTab === 'games' && (
          <GameHallView
            coins={profile.coins}
            onAdjustCoins={(delta, source) => creditCoins(delta, source, 'game_reward')}
            onPlaceBet={handlePlaceGameBet}
            onSettleWin={handleSettleGameWin}
            onOpenLeaderboard={() => handleSelectTab('leaderboard')}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            profile={profile}
            users={platformUsers}
            transactions={transactions}
            adSenseConfig={adSenseConfig}
            apkConfig={apkConfig}
            followingIds={followingIds}
            highlightedUserId={highlightedUserId}
            giftSoundEnabled={giftSoundEnabled}
            onToggleGiftSound={handleToggleGiftSound}
            onToggleFollowCreator={handleToggleFollowCreator}
            onOpenMessages={handleOpenMessages}
            onOpenUserProfile={handleOpenUserProfile}
            onStartCall={handleStartCall}
            onOpenWallet={() => setWalletModalState({ isOpen: true, tab: 'buy' })}
            onSendGiftToCreator={handleSendGiftToCreator}
            onPreviewGift={handlePreviewGift}
            onGoToGames={() => handleSelectTab('games')}
            onNotify={showToast}
          />
        )}

        {activeTab === 'recommendations' && (
          <RecommendationsView products={affiliateProducts} adSenseConfig={adSenseConfig} />
        )}

        {activeTab === 'admin' && isAdmin && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0B0F19]">
            <div className="max-w-6xl w-full min-w-0 mx-auto px-3 sm:px-6 py-4 sm:py-6">
              <AdminPanelView
                isAdmin={isAdmin}
                isOwner={isOwner}
                platformCommissionCoins={platformCommissionCoins}
                commissionLogs={commissionLogs}
                paymentSettings={paymentSettings}
                paymentRequests={paymentRequests}
                withdrawalRequests={withdrawalRequests}
                giftLogs={giftLogs}
                postReports={postReports}
                users={platformUsers}
                youtubeTasks={youtubeTasks}
                rooms={liveRooms}
                adSenseConfig={adSenseConfig}
                apkConfig={apkConfig}
                affiliateProducts={affiliateProducts}
                nativeSponsorConfig={nativeSponsorConfig}
                oneSignalAppId={notificationPrefs.oneSignalAppId}
                zegoConfig={zegoConfig}
                supportMessages={supportMessages}
                onSavePaymentSettings={handleSavePaymentSettings}
                onApprovePaymentReceipt={handleApprovePaymentReceipt}
                onRejectPaymentReceipt={handleRejectPaymentReceipt}
                onApproveWithdrawal={handleApproveWithdrawal}
                onRejectWithdrawal={handleRejectWithdrawal}
                onCreateRoom={handleAdminCreateRoom}
                onToggleRoomActive={handleAdminToggleRoomActive}
                onRenameRoom={handleAdminRenameRoom}
                onDeleteRoom={handleAdminDeleteRoom}
                onDeleteReportedPost={handleDeleteReportedPost}
                onDismissReport={handleDismissReport}
                onMarkSupportMessageRead={handleMarkSupportMessageRead}
                onDeleteSupportMessage={handleDeleteSupportMessage}
                onBonusUser={handleBonusUser}
                onToggleUserVip={handleToggleUserVip}
                onToggleUserAdmin={handleToggleUserAdmin}
                onAddYouTubeTask={handleAddYouTubeTask}
                onDeleteYouTubeTask={handleDeleteYouTubeTask}
                onSaveAdSenseConfig={handleSaveAdSenseConfig}
                onSaveApkConfig={handleSaveApkConfig}
                onAddAffiliateProduct={handleAddAffiliateProduct}
                onDeleteAffiliateProduct={handleDeleteAffiliateProduct}
                onSaveNativeSponsorConfig={handleSaveNativeSponsorConfig}
                onSendAnnouncement={handleSendAdminAnnouncement}
                delegatedAdminEmails={delegatedAdminEmails}
                onAddAdminByEmail={handleAddAdminByEmail}
                onRemoveAdminByEmail={handleRemoveAdminByEmail}
                onRefreshUsers={() => refreshSupabaseProfiles(true)}
                onSaveOneSignalAppId={handleSaveOneSignalAppId}
                onSaveZegoConfig={handleSaveZegoConfig}
                onExitAdmin={handleExitAdmin}
              />
            </div>
          </div>
        )}
      </main>

      {/* Official Legal & Contact Footer */}
      <footer className="w-full max-w-full overflow-x-clip border-t border-white/10 bg-[#0B0F19] pb-20 md:pb-6">
        <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
          <p
            onClick={handleFooterCopyrightTap}
            className="select-none"
          >
            © PulTok v2.0 · 2026 · 100% Pulsuz Sosial Şəbəkə və Əyləncə Platforması
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {!isApkMode && (
              <PWAInstallButton
                variant="header"
                onNotify={showToast}
                onInstalled={() =>
                  showToast('PulTok tətbiqi cihazınıza quraşdırıldı!', 'success')
                }
              />
            )}
            <button
              type="button"
              onClick={() => setLegalTopic('terms')}
              className="hover:text-amber-300 transition-colors cursor-pointer"
            >
              İstifadəçi Qaydaları
            </button>
            <button
              type="button"
              onClick={() => setLegalTopic('privacy')}
              className="hover:text-amber-300 transition-colors cursor-pointer"
            >
              Məxfilik Siyasəti
            </button>
            <button
              type="button"
              onClick={() => setLegalTopic('contact')}
              className="hover:text-amber-300 transition-colors cursor-pointer"
            >
              Əlaqə
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setGuestLockNotice(null);
        }}
        profile={profile}
        isApkMode={isApkMode}
        isGoogleAuthed={Boolean(authUser)}
        onEmailPasswordLogin={handleEmailPasswordLogin}
        onQuickGmailLogin={handleQuickGmailLogin}
        onRegisterUser={handleRegisterUser}
        onSignOut={handleSignOut}
        onGoToProfile={() => handleSelectTab('profile')}
        onRequestPushPermission={handleRequestPushPermission}
        onNotify={showToast}
        guestLockMessage={guestLockNotice}
      />

      <MessagesModal
        isOpen={isMessagesOpen}
        onClose={() => setIsMessagesOpen(false)}
        profile={profile}
        users={platformUsers}
        messages={directMessages}
        groupChats={groupChats}
        followingIds={followingIds}
        followerIds={followerIds}
        initialChatUserId={activeChatUserId}
        onSendMessage={handleSendDirectMessage}
        onCreateGroupChat={handleCreateGroupChat}
        onUnlockMessageMedia={handleUnlockMessageMedia}
        onMarkMessagesRead={handleMarkMessagesRead}
        onToggleFollow={handleToggleFollowCreator}
        onStartCall={(peer, callType) => {
          setIsMessagesOpen(false);
          handleStartCall(peer, callType);
        }}
        onOpenUserProfile={(peer) => {
          setIsMessagesOpen(false);
          handleOpenUserProfile(peer);
        }}
        onNotify={showToast}
      />

      <WalletModal
        isOpen={walletModalState.isOpen}
        initialTab={walletModalState.tab}
        onClose={() => setWalletModalState((prev) => ({ ...prev, isOpen: false }))}
        profile={profile}
        paymentSettings={paymentSettings}
        paymentRequests={paymentRequests}
        withdrawalRequests={withdrawalRequests}
        onSubmitPaymentReceipt={handleSubmitPaymentReceipt}
        onSubmitWithdrawal={handleSubmitWithdrawal}
        onInstantCardTopUp={handleInstantCardTopUp}
        onNotify={showToast}
      />

      <CallModal
        session={activeCall}
        profile={profile}
        zegoConfig={zegoConfig}
        onAcceptCall={handleRemoteCallAccepted}
        onBillCallMinute={handleBillCallMinute}
        onOpenWallet={() => setWalletModalState({ isOpen: true, tab: 'buy' })}
        onEndCall={handleEndCall}
      />

      <IncomingCallOverlay
        incomingCall={incomingCall}
        onAccept={handleAcceptIncomingCall}
        onReject={handleRejectIncomingCall}
      />

      <PublicProfileModal
        targetUser={
          selectedPublicProfileUser
            ? platformUsers.find((u) => u.id === selectedPublicProfileUser.id) ||
              selectedPublicProfileUser
            : null
        }
        currentUser={profile}
        posts={posts}
        isFollowing={Boolean(
          selectedPublicProfileUser &&
            followingIds.includes(selectedPublicProfileUser.id)
        )}
        onClose={() => setSelectedPublicProfileUser(null)}
        onToggleFollow={handleToggleFollowCreator}
        onSendMessage={handleOpenMessages}
        onStartCall={handleStartCall}
      />

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />

      <LegalModal
        topic={legalTopic}
        defaultSenderName={profile.fullName}
        onSelectTopic={setLegalTopic}
        onClose={() => setLegalTopic(null)}
        onSubmitSupportMessage={handleSubmitSupportMessage}
      />

      <CreatorStudioModal
        isOpen={createModalState.isOpen}
        initialTab={createModalState.tab}
        initialPublishAsStory={Boolean(createModalState.publishAsStory)}
        profile={profile}
        zegoAppId={zegoConfig.appId || '1609394970'}
        onClose={() => setCreateModalState((prev) => ({ ...prev, isOpen: false }))}
        onPublishPost={(payload) => {
          const allowed = handleAddPost(payload);
          if (allowed) {
            handleSelectTab('discover');
          }
          return allowed;
        }}
        onPublishStory={handlePublishStory}
        onGoLive={({ title, category, filterId, mirrored, lightBoost }) => {
          const id = handleStartLiveBroadcast(title, category, {
            filterId,
            mirrored,
            lightBoost,
          });
          setCreateModalState((prev) => ({ ...prev, isOpen: false }));
          if (id) {
            setPendingLiveRoomId(id);
            handleSelectTab('rooms');
          }
        }}
        onNotify={showToast}
      />

      {/* 4-Second Full-Screen Neon Gift Celebration Overlay */}
      <GiftCelebrationOverlay
        event={activeGiftCelebration}
        soundEnabled={giftSoundEnabled}
        onComplete={handleClearGiftCelebration}
      />

      {/* WhatsApp-style Push Permission Prompt for Logged-in Users */}
      <PushPermissionBanner
        isOpen={
          !isGuestUser &&
          pushPermission === 'default' &&
          !pushBannerDismissed &&
          !activeCall &&
          !incomingCall
        }
        isSubscribing={isSubscribingPush}
        onEnable={handleRequestPushPermission}
        onDismiss={handleDismissPushBanner}
      />

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          data-guest-allowed="true"
          className={`fixed bottom-20 md:bottom-6 left-3 right-3 sm:left-auto sm:right-6 z-[70] sm:max-w-sm rounded-xl border px-4 py-3 shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-medium ${
            toast.type === 'success'
              ? 'border-emerald-400/40 bg-[#131A2A] text-emerald-300'
              : 'border-rose-400/40 bg-[#131A2A] text-rose-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <Info className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
