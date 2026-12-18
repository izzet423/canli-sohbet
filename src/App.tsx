import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel, User as SupabaseAuthUser } from '@supabase/supabase-js';
import { Check, CheckCircle2, Info, Loader2, Lock, ShieldAlert, Swords, X } from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { ActivityNotificationsView } from './components/ActivityNotificationsView';
import { AuthGateScreen } from './components/AuthGateScreen';
import { BottomNavBar } from './components/BottomNavBar';
import {
  CreatePostModal,
  type CreatePostModalMode,
  type OriginalSoundPreset,
} from './components/CreatePostModal';
import { CreateRoomModal, type RoomCreateMode } from './components/CreateRoomModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GiftCelebrationOverlay } from './components/GiftCelebrationOverlay';
import type { GiftCurrencyType } from './components/GiftDrawerSheet';
import { HomeFeedView } from './components/HomeFeedView';
import { InboxView } from './components/InboxView';
import { LiveStreamScreen } from './components/LiveStreamScreen';
import { ProfileView } from './components/ProfileView';
import { PublicProfileModal } from './components/PublicProfileModal';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { RoomsHubView } from './components/RoomsHubView';
import { SearchView } from './components/SearchView';
import { SimpleAuthModal } from './components/SimpleAuthModal';
import { SponsoredAdSlot } from './components/SponsoredAdSlot';
import { VoiceRoomScreen, type SpinWheelPrize } from './components/VoiceRoomScreen';
import { WalletModal } from './components/WalletModal';
import { WeeklyLeaderboardModal } from './components/WeeklyLeaderboardModal';
import { GameHubModal } from './components/RoomExtrasModals';
import { IncomingCallModal } from './components/IncomingCallModal';
import { DmVideoCallModal } from './components/DmVideoCallModal';
import { buildOneOnOneCallRoomId } from './lib/zegocloud';
import {
  ASSETS,
  COIN_PACKAGES,
  COINS_PER_AZN,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_USER_PROFILE,
  GIFT_CATALOG,
  INITIAL_AFFILIATE_PRODUCTS,
  INITIAL_CHAT_THREADS,
  INITIAL_FEED_POSTS,
  INITIAL_GIFT_LOGS,
  INITIAL_INBOX_FRIENDS,
  INITIAL_INBOX_NOTIFICATIONS,
  INITIAL_INTEGRATIONS_CONFIG,
  INITIAL_LIVE_STREAMS,
  INITIAL_PAYMENT_SETTINGS,
  INITIAL_PLATFORM_USERS,
  INITIAL_POST_REPORTS,
  INITIAL_SUPPORT_MESSAGES,
  INITIAL_VOICE_ROOMS,
  INITIAL_YOUTUBE_TASKS,
  MIN_WITHDRAWAL_COINS,
  OWNER_EMAIL,
} from './data/seedData';
import { playGiftSound } from './lib/giftAudio';
import { initCapacitorPushNotifications } from './lib/capacitorPush';
import { initOneSignalAndLogin, logoutOneSignal } from './lib/oneSignal';
import {
  playSoftNotificationChime,
  requestBrowserNotificationPermission,
  sendWebPushNotification,
  showBackgroundSystemNotification,
  subscribeUserToWebPush,
} from './lib/pushNotifications';
import {
  canPublishWithinDailyQuota,
  checkProfanity18Plus,
  isWithinLast24Hours,
  loadPostReportsMap,
  recordDailyPublishQuota,
  recordModerationStrike,
  sanitizeSafeUrl,
  sanitizeText,
  savePostReportsMap,
  STORY_TTL_MS,
  type StoredPostReportRecord,
} from './lib/security';
import { isApkOrStandalone } from './lib/apkMode';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  DM_RETENTION_MS,
  fetchAllSupabaseCollections,
  fetchAppSettings,
  fetchPaymentReceipts,
  fetchUserBlocks,
  fetchUserNotifications,
  fetchUserReports,
  fetchWithdrawalRequests,
  isMessageWithin7Days,
  mapCoinOrderFromRow,
  mapDmFromRow,
  mapLiveStreamFromRow,
  mapPostFromRow,
  mapProfileFromRow,
  mapStoryFromRow,
  mapVoiceRoomFromRow,
  mergeRoomSeatsIntoRooms,
  readLocalWithdrawalRequests,
  reportSupabaseError,
  sendTelegramReceiptAlert,
  subscribePulTokRealtime,
  subscribeSupabaseErrors,
  syncAdminAddCoinsRpc,
  syncAppendVoiceRoomMessage,
  syncApprovePaymentReceiptRpc,
  syncBanUserProfile,
  syncBlockUser,
  syncClaimDailyBonusRpc,
  syncClaimReferralBonus,
  syncCleanupExpiredStories,
  syncCleanupOldMessages,
  syncClearDmConversation,
  syncCloseUserActiveRooms,
  syncCreateCall,
  syncDeleteMyAccountRpc,
  syncCreateUserReport,
  syncDeleteDmMessage,
  syncDeleteLiveStream,
  syncDeletePost,
  syncDeleteProfile,
  syncDeleteRoomSeat,
  syncDeleteVoiceRoom,
  syncFetchSingleProfile,
  syncInsertDmMessage,
  syncInsertNotification,
  syncInsertPaymentReceipt,
  syncInsertRoomMessage,
  syncMarkAllNotificationsRead,
  syncMarkDmMessagesRead,
  syncRejectPaymentReceipt,
  syncResolveUserReport,
  syncAddSilverCoins,
  syncSendGiftSecureRpc,
  syncToggleBookmarkRow,
  syncToggleFollowRow,
  syncTouchProfileOnline,
  syncUnblockUser,
  syncUpdateCallStatus,
  syncUpdateDmMessage,
  syncUpdateLiveRoomPkState,
  syncUpdateLiveRoomSettings,
  syncUpdateProfileExtras,
  syncUpsertAppSettings,
  syncUpsertCoinOrder,
  syncUpsertLiveStream,
  syncUpsertPost,
  syncUpsertProfile,
  syncUpsertRoomSeat,
  syncUpsertStory,
  syncUpsertVoiceRoom,
  syncUpsertWithdrawalRequest,
  fetchUserFollowConnections,
  type DmMessageRow,
  type RoomSeatRow,
} from './lib/supabaseSync';
import type {
  AffiliateProductItem,
  ChatThread,
  CoinPackage,
  DirectChatMessage,
  FeedPost,
  GiftCategory,
  GiftCelebrationEvent,
  GiftDefinition,
  GiftLogEntry,
  InboxFriend,
  InboxNotification,
  LiveStreamRoom,
  MainTab,
  PaymentChannel,
  PaymentMethod,
  PaymentReceiptRequest,
  PaymentRegion,
  PaymentSettingsConfig,
  PkBattleState,
  PlatformIntegrationsConfig,
  PostReportItem,
  ProfileSocialLinks,
  SiteSettings,
  StoryItem,
  SupportMessageItem,
  UserProfile,
  UserReportItem,
  VoiceRoom,
  VoiceRoomTheme,
  WithdrawalRequest,
  YouTubeTaskItem,
} from './types/pultok';

interface ToastBanner {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

function isTransientFetchError(msg: string): boolean {
  const lower = String(msg || '').toLowerCase();
  return (
    lower.includes('failed to fetch') ||
    lower.includes('load failed') ||
    lower.includes('networkerror when attempting to fetch')
  );
}

const GUEST_PROFILE: UserProfile = {
  ...DEFAULT_USER_PROFILE,
  id: 'guest_visitor',
  email: '',
  fullName: 'Qonaq',
  username: 'qonaq',
  coins: 0,
  silverCoins: 0,
  withdrawableCoins: 0,
  withdrawableAzn: 0,
  diamonds: 0,
  followersCount: 0,
  followingCount: 0,
  likesCount: 0,
  isVip: false,
  isOnline: false,
  role: 'user',
  isBanned: false,
};

const YOUTUBE_TASKS_STORAGE_KEY = 'pultok_youtube_tasks_v1';
const PENDING_REF_STORAGE_KEY = 'pultok_pending_ref_v1';

const DEFAULT_PROMO_YOUTUBE_TASKS: YouTubeTaskItem[] = [
  {
    id: 'yt_zenfluxai',
    title: 'Zenflux AI · Rəsmi Kanal',
    url: 'https://www.youtube.com/@zenfluxai?sub_confirmation=1',
    channelHandle: '@zenfluxai',
    rewardCoins: 100,
    active: true,
  },
];

function loadInitialYoutubeTasks(): YouTubeTaskItem[] {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(YOUTUBE_TASKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage parse error
    }
  }
  return isSupabaseConfigured ? DEFAULT_PROMO_YOUTUBE_TASKS : INITIAL_YOUTUBE_TASKS;
}

const LEGACY_FAKE_SEAT_IDS = new Set([
  'creator_leyla',
  'creator_murad',
  'creator_narmin',
  'creator_tural',
  'guest_kamran',
  'guest_ayla',
  'guest_emre',
]);

function stripLegacyFakeSeats(room: VoiceRoom): {
  room: VoiceRoom;
  changed: boolean;
} {
  const existingSeats = Array.isArray(room?.seats) ? room.seats : [];
  let changed = !Array.isArray(room?.seats) || existingSeats.length < 10;
  const baseSeats: VoiceRoom['seats'] = Array.from({ length: 10 }, (_, idx) => {
    const found =
      existingSeats.find((s) => s.seatNumber === idx + 1) || existingSeats[idx];
    return (
      found || {
        seatNumber: idx + 1,
        isMuted: true,
        isCameraOn: false,
        isHost: false,
      }
    );
  });
  const cleanedSeats = baseSeats.map((seat) => {
    if (seat.occupantId && LEGACY_FAKE_SEAT_IDS.has(seat.occupantId)) {
      changed = true;
      return {
        seatNumber: seat.seatNumber,
        isMuted: true,
        isCameraOn: false,
        isHost: false,
      };
    }
    return seat;
  });
  if (!changed) return { room, changed: false };
  const occupiedCount = cleanedSeats.filter((s) => Boolean(s.occupantId)).length;
  return {
    room: {
      ...room,
      participantCount: occupiedCount,
      seats: cleanedSeats,
    },
    changed: true,
  };
}

function buildThreadsFromDmRows(
  dmRows: DmMessageRow[],
  currentUserId: string,
  openFriendId: string | null = null
): ChatThread[] {
  if (!Array.isArray(dmRows)) return [];
  const byPeer = new Map<string, DirectChatMessage[]>();

  for (const row of dmRows) {
    if (!row || (row.senderId !== currentUserId && row.recipientId !== currentUserId)) {
      continue;
    }
    if (!isMessageWithin7Days(row.message)) {
      continue;
    }
    const peerId =
      row.senderId === currentUserId ? row.recipientId : row.senderId;
    const existing = byPeer.get(peerId) || [];
    existing.push(row.message);
    byPeer.set(peerId, existing);
  }

  return Array.from(byPeer.entries()).map(([friendId, messages]) => ({
    friendId,
    unreadCount:
      friendId === openFriendId
        ? 0
        : messages.filter((m) => m.senderId !== currentUserId && !m.isRead)
            .length,
    messages,
  }));
}

function mergeServerThreadsWithLocalPending(
  serverThreads: ChatThread[],
  prevThreads: ChatThread[],
  currentUserId: string,
  deletedMsgIds?: Set<string>,
  clearedThreadAt?: Record<string, number>
): ChatThread[] {
  const now = Date.now();
  const byPeer = new Map<string, ChatThread>();

  for (const thread of serverThreads) {
    const filteredServerMsgs = deletedMsgIds
      ? thread.messages.filter((m) => !deletedMsgIds.has(m.id))
      : [...thread.messages];
    byPeer.set(thread.friendId, {
      ...thread,
      messages: filteredServerMsgs,
    });
  }

  for (const prevThread of prevThreads) {
    const clearedAt = clearedThreadAt?.[prevThread.friendId] || 0;
    const recentPending = prevThread.messages.filter((m) => {
      if (m.senderId !== currentUserId) return false;
      if (deletedMsgIds?.has(m.id)) return false;
      const tsMatch = /^dm_(?:g_)?(\d+)/.exec(m.id);
      if (!tsMatch) return false;
      const createdMs = Number(tsMatch[1]);
      if (!Number.isFinite(createdMs)) return false;
      if (clearedAt > 0 && createdMs <= clearedAt) return false;
      return now - createdMs < 60_000;
    });
    if (recentPending.length === 0) continue;

    const target = byPeer.get(prevThread.friendId);
    if (!target) {
      byPeer.set(prevThread.friendId, {
        friendId: prevThread.friendId,
        unreadCount: 0,
        messages: recentPending,
      });
      continue;
    }

    const existingIds = new Set(target.messages.map((m) => m.id));
    for (const pendingMsg of recentPending) {
      if (!existingIds.has(pendingMsg.id)) {
        target.messages.push(pendingMsg);
      }
    }
  }

  return Array.from(byPeer.values());
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [focusPostId, setFocusPostId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const p = new URLSearchParams(window.location.search || '').get('post');
      return p ? p.trim() : null;
    } catch {
      return null;
    }
  });

  // Mandatory Auth State (starts null — no guest mode)
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);

  const [platformUsers, setPlatformUsers] = useState<UserProfile[]>(
    isSupabaseConfigured ? [] : INITIAL_PLATFORM_USERS
  );
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const onlineUserIdsSet = useMemo(() => new Set(onlineUserIds), [onlineUserIds]);
  const [giftStats, setGiftStats] = useState<{ volume: number; count: number }>({
    volume: isSupabaseConfigured ? 0 : 5350,
    count: isSupabaseConfigured ? 0 : 24,
  });
  const [posts, setPosts] = useState<FeedPost[]>(
    isSupabaseConfigured ? [] : INITIAL_FEED_POSTS
  );
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [voiceRooms, setVoiceRooms] = useState<VoiceRoom[]>(
    isSupabaseConfigured ? [] : INITIAL_VOICE_ROOMS
  );
  const [liveStreams, setLiveStreams] = useState<LiveStreamRoom[]>(
    isSupabaseConfigured ? [] : INITIAL_LIVE_STREAMS
  );
  const [notifications, setNotifications] = useState<InboxNotification[]>(
    isSupabaseConfigured ? [] : INITIAL_INBOX_NOTIFICATIONS
  );
  const [threads, setThreads] = useState<ChatThread[]>(
    isSupabaseConfigured ? [] : INITIAL_CHAT_THREADS
  );

  const [paymentRequests, setPaymentRequests] = useState<
    PaymentReceiptRequest[]
  >([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState<
    WithdrawalRequest[]
  >(() => readLocalWithdrawalRequests());
  const [giftCatalog, setGiftCatalog] =
    useState<GiftDefinition[]>(GIFT_CATALOG);
  const [coinPackages, setCoinPackages] =
    useState<CoinPackage[]>(COIN_PACKAGES);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(
    DEFAULT_SITE_SETTINGS
  );
  const [paymentSettings, setPaymentSettings] =
    useState<PaymentSettingsConfig>(INITIAL_PAYMENT_SETTINGS);
  const [giftLogs, setGiftLogs] = useState<GiftLogEntry[]>(
    isSupabaseConfigured ? [] : INITIAL_GIFT_LOGS
  );
  const [postReports, setPostReports] = useState<PostReportItem[]>(
    isSupabaseConfigured ? [] : INITIAL_POST_REPORTS
  );
  const [userReports, setUserReports] = useState<UserReportItem[]>([]);
  const [blockedByMeIds, setBlockedByMeIds] = useState<string[]>([]);
  const [blockedMeIds, setBlockedMeIds] = useState<string[]>([]);
  const [supportMessages, setSupportMessages] = useState<SupportMessageItem[]>(
    isSupabaseConfigured ? [] : INITIAL_SUPPORT_MESSAGES
  );
  const [youtubeTasks, setYoutubeTasks] = useState<YouTubeTaskItem[]>(
    loadInitialYoutubeTasks
  );
  const [affiliateProducts, setAffiliateProducts] = useState<
    AffiliateProductItem[]
  >(isSupabaseConfigured ? [] : INITIAL_AFFILIATE_PRODUCTS);
  const [integrationsConfig, setIntegrationsConfig] =
    useState<PlatformIntegrationsConfig>(INITIAL_INTEGRATIONS_CONFIG);

  // Active Screen / Modal States
  const [activeVoiceRoomId, setActiveVoiceRoomId] = useState<string | null>(
    null
  );
  const [activeLiveStreamId, setActiveLiveStreamId] = useState<string | null>(
    null
  );
  const [activeChatFriendId, setActiveChatFriendId] = useState<string | null>(
    null
  );
  const [publicProfileTarget, setPublicProfileTarget] = useState<{
    userId: string;
    fallbackName?: string;
  } | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialMode, setCreateInitialMode] =
    useState<CreatePostModalMode>('post');
  const [createInitialSound, setCreateInitialSound] =
    useState<OriginalSoundPreset | null>(null);
  const [roomCreateMode, setRoomCreateMode] = useState<RoomCreateMode | null>(
    null
  );
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [walletInitialTab, setWalletInitialTab] = useState<'buy' | 'withdraw'>('buy');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAuthGateModalOpen, setIsAuthGateModalOpen] = useState(false);
  const [isResetPasswordOpen, setIsResetPasswordOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isGlobalGameHubOpen, setIsGlobalGameHubOpen] = useState(false);
  const [pinPromptRoom, setPinPromptRoom] = useState<VoiceRoom | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [myFollowerIds, setMyFollowerIds] = useState<string[]>([]);
  const [postReportsMap, setPostReportsMap] = useState<
    Record<string, StoredPostReportRecord>
  >(() => loadPostReportsMap());

  const [incomingCall, setIncomingCall] = useState<{
    id: string;
    callerId: string;
    callerName: string;
    callerAvatar: string;
    receiverId: string;
    callType: 'audio' | 'video';
    roomId: string;
  } | null>(null);

  const [activeCall, setActiveCall] = useState<{
    id: string;
    friend: InboxFriend;
    callType: 'audio' | 'video';
    roomId: string;
    isCaller: boolean;
    status: 'ringing' | 'accepted';
  } | null>(null);

  const activeTabRef = useRef<MainTab>('home');
  activeTabRef.current = activeTab;
  const activeChatFriendIdRef = useRef<string | null>(null);
  activeChatFriendIdRef.current = activeChatFriendId;
  const incomingCallRef = useRef(incomingCall);
  incomingCallRef.current = incomingCall;
  const activeCallRef = useRef(activeCall);
  activeCallRef.current = activeCall;
  const inboxFriendsRef = useRef<InboxFriend[]>([]);
  const onlineUserIdsRef = useRef<Set<string>>(new Set());
  onlineUserIdsRef.current = onlineUserIdsSet;
  const platformUsersRef = useRef<UserProfile[]>([]);
  platformUsersRef.current = platformUsers;
  const blockedByMeIdsRef = useRef<string[]>([]);
  blockedByMeIdsRef.current = blockedByMeIds;
  const blockedMeIdsRef = useRef<string[]>([]);
  blockedMeIdsRef.current = blockedMeIds;
  const deletedDmIdsRef = useRef<Set<string>>(new Set());
  const clearedThreadAtRef = useRef<Record<string, number>>({});
  const callSignalingChannelRef = useRef<RealtimeChannel | null>(null);
  const pkSignalingChannelRef = useRef<RealtimeChannel | null>(null);
  const [incomingPkInvite, setIncomingPkInvite] = useState<{
    inviteId: string;
    hostStreamId: string;
    hostId: string;
    hostName: string;
    hostAvatar: string;
    hostTitle?: string;
    hostCover?: string;
    inviteKind?: 'pk' | 'guest';
    targetUserId: string;
  } | null>(null);
  const [autoJoinPkStreamId, setAutoJoinPkStreamId] = useState<string | null>(
    null
  );
  const isApkMode = useMemo(() => isApkOrStandalone(), []);

  const [giftEvent, setGiftEvent] = useState<GiftCelebrationEvent | null>(null);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [runtimeError, setRuntimeErrorState] = useState<string | null>(null);
  const [dailyBonusClaimedDate, setDailyBonusClaimedDate] = useState<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const setRuntimeError = useCallback((msg: string | null) => {
    if (msg) {
      console.error('[PulTok Error]', msg);
    }
    setRuntimeErrorState(null);
  }, []);

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const lower = String(message || '').toLowerCase();
      if (
        lower.includes('record') ||
        lower.includes('field') ||
        lower.includes('schema') ||
        lower.includes('cache') ||
        lower.includes('function') ||
        lower.includes('violates') ||
        lower.includes('policy') ||
        lower.includes('relation') ||
        lower.includes('column') ||
        lower.includes('syntax') ||
        lower.includes('pgrst') ||
        lower.includes('jwt') ||
        lower.includes('null') ||
        lower.includes('undefined') ||
        lower.includes('500') ||
        lower.includes('400') ||
        lower.includes('401') ||
        lower.includes('403') ||
        lower.includes('404') ||
        lower.includes('502') ||
        lower.includes('503') ||
        lower.includes('error:') ||
        lower.includes('supabase') ||
        lower.includes('sql') ||
        lower.includes('fetch') ||
        lower.includes('failed') ||
        lower.includes('timeout') ||
        lower.includes('cors') ||
        lower.includes('exception') ||
        lower.includes('xəta baş verdi') ||
        lower.includes('bazaya') ||
        lower.includes('yazılmadı')
      ) {
        return; // Suppress technical errors entirely
      }
      setToast({ id: String(Date.now()), message, type });
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3000);
    },
    []
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleWindowError = (event: ErrorEvent) => {
      try {
        const msg = event?.error?.message || event?.message || '';
        if (
          !msg ||
          msg === 'Script error.' ||
          msg.includes('ResizeObserver loop')
        ) {
          return;
        }
        if (isTransientFetchError(msg)) {
          console.error('[PulTok Network Error]', event?.error || msg);
          return;
        }
        setRuntimeError(msg);
      } catch {
        // Ignore handler errors
      }
    };
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      try {
        const reason = event?.reason;
        const msg =
          typeof reason === 'string'
            ? reason
            : reason instanceof Error
            ? reason.message
            : '';
        if (!msg) return;
        if (isTransientFetchError(msg)) {
          console.error('[PulTok Network Rejection]', reason);
          return;
        }
        setRuntimeError(msg);
      } catch {
        // Ignore handler errors
      }
    };
    window.addEventListener('error', handleWindowError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => {
      window.removeEventListener('error', handleWindowError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [setRuntimeError]);

  useEffect(() => {
    return subscribeSupabaseErrors((msg) => {
      console.warn('[PulTok Supabase]', msg);
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        YOUTUBE_TASKS_STORAGE_KEY,
        JSON.stringify(youtubeTasks)
      );
    } catch {
      // Ignore storage error
    }
  }, [youtubeTasks]);

  useEffect(() => {
    if (profile) {
      setIsAuthGateModalOpen(false);
    }
  }, [profile]);

  // 7-day automatic message privacy cleanup whenever Inbox is opened
  useEffect(() => {
    if (activeTab !== 'inbox' || !profile) return;
    setThreads((prev) =>
      prev.map((t) => ({
        ...t,
        messages: t.messages.filter(isMessageWithin7Days),
      }))
    );
    void syncCleanupOldMessages();
  }, [activeTab, profile?.id]);



  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Capture ?ref=username referral code and Supabase password recovery link cleanly on entry
    try {
      const hashStr = window.location.hash || '';
      const searchStr = window.location.search || '';
      const hasOAuthHashOrCode =
        hashStr.includes('access_token=') ||
        hashStr.includes('refresh_token=') ||
        searchStr.includes('code=');
      if (hashStr.includes('type=recovery') || searchStr.includes('type=recovery')) {
        setIsResetPasswordOpen(true);
      }

      const urlParams = new URLSearchParams(searchStr);
      const refParam = (urlParams.get('ref') || '').trim().replace(/^@/, '');
      if (refParam) {
        window.localStorage.setItem(PENDING_REF_STORAGE_KEY, refParam);
        if (!hasOAuthHashOrCode) {
          urlParams.delete('ref');
          const cleanedSearch = urlParams.toString();
          window.history.replaceState(
            { page: 'home' },
            '',
            cleanedSearch
              ? `${window.location.pathname}?${cleanedSearch}`
              : window.location.pathname
          );
        }
      } else if (!hasOAuthHashOrCode && !hashStr.includes('type=recovery')) {
        window.history.replaceState({ page: 'home' }, '');
      }
    } catch {
      // Ignore history/URL API errors
    }

    const handlePopState = (_e: PopStateEvent) => {
      setActiveVoiceRoomId(null);
      setActiveLiveStreamId(null);
      setActiveChatFriendId(null);
      setPublicProfileTarget(null);
      setIsCreateOpen(false);
      setRoomCreateMode(null);
      setIsWalletOpen(false);
      setIsAdminOpen(false);
      setIsAuthGateModalOpen(false);
      setActiveTab('home');
      try {
        if (!window.location.hash.includes('access_token=')) {
          window.history.pushState({ page: 'home' }, '');
        }
      } catch {
        // Ignore history API errors
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.hash.includes('access_token=')) return;
    const hasOverlay =
      Boolean(activeVoiceRoomId) ||
      Boolean(activeLiveStreamId) ||
      Boolean(activeChatFriendId) ||
      isCreateOpen ||
      Boolean(roomCreateMode) ||
      isWalletOpen ||
      isAdminOpen ||
      activeTab !== 'home';

    if (hasOverlay) {
      try {
        window.history.pushState({ modalOpen: true }, '');
      } catch {
        // Ignore history API errors
      }
    }
  }, [
    activeVoiceRoomId,
    activeLiveStreamId,
    activeChatFriendId,
    isCreateOpen,
    roomCreateMode,
    isWalletOpen,
    isAdminOpen,
    activeTab,
  ]);

  // Resolve Supabase Auth Session -> Public Profile
  const resolveSupabaseUser = useCallback(
    async (authUser: SupabaseAuthUser) => {
      if (!supabase) {
        setAuthLoading(false);
        return;
      }
      try {
        const email = (authUser.email || '').trim().toLowerCase();
        const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
        const fallbackName = String(
          meta.full_name || meta.name || email.split('@')[0] || 'İstifadəçi'
        );
        const fallbackUsername =
          String(
            meta.username || email.split('@')[0] || authUser.id.slice(0, 8)
          ).replace(/[^a-zA-Z0-9_]/g, '') || 'istifadeci';
        const fallbackAvatar = String(
          meta.avatar_url || meta.picture || ASSETS.vipAvatar
        );

        const { data: existingRow, error: profileSelectError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .maybeSingle();
        if (profileSelectError) {
          reportSupabaseError(profileSelectError, 'profiles.select_self');
        }

        if (existingRow) {
          const mapped = mapProfileFromRow(
            existingRow as Record<string, unknown>
          );
          if (mapped.isBanned) {
            try {
              logoutOneSignal();
            } catch {
              // Ignore OneSignal errors
            }
            await supabase.auth.signOut();
            setProfile(null);
            notify('Bu hesab administrator tərəfindən ban edilib.', 'error');
            return;
          }
          const activeProfile =
            email === OWNER_EMAIL && mapped.role !== 'owner'
              ? {
                  ...mapped,
                  role: 'owner' as const,
                  isOnline: onlineUserIdsRef.current.has(mapped.id),
                }
              : {
                  ...mapped,
                  isOnline: onlineUserIdsRef.current.has(mapped.id),
                };
          void syncTouchProfileOnline(activeProfile.id, activeProfile.role);
          setProfile(activeProfile);
          setPlatformUsers((prev) => {
            const safePrev = Array.isArray(prev) ? prev : [];
            return safePrev.some((u) => u.id === activeProfile.id)
              ? safePrev.map((u) =>
                  u.id === activeProfile.id ? activeProfile : u
                )
              : [activeProfile, ...safePrev];
          });
          return;
        }

        const freshProfile: UserProfile = {
          ...DEFAULT_USER_PROFILE,
          id: authUser.id,
          email,
          fullName: fallbackName,
          username: fallbackUsername,
          avatarUrl: fallbackAvatar,
          coins: 0,
          silverCoins: 1000,
          withdrawableCoins: 0,
          withdrawableAzn: 0,
          diamonds: 0,
          followersCount: 0,
          followingCount: 0,
          likesCount: 0,
          isVip: false,
          isOnline: onlineUserIdsRef.current.has(authUser.id),
          role: email === OWNER_EMAIL ? 'owner' : 'user',
          isBanned: false,
        };

        await syncUpsertProfile(freshProfile);
        setProfile(freshProfile);
        setPlatformUsers((prev) => {
          const safePrev = Array.isArray(prev) ? prev : [];
          return safePrev.some((u) => u.id === freshProfile.id)
            ? safePrev
            : [freshProfile, ...safePrev];
        });

        try {
          const pendingRef = window.localStorage.getItem(PENDING_REF_STORAGE_KEY);
          if (pendingRef) {
            window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
            const bonusRes = await syncClaimReferralBonus(
              pendingRef,
              freshProfile.id
            );
            if (bonusRes.ok && bonusRes.referrerId) {
              void syncInsertNotification({
                userId: bonusRes.referrerId,
                actorId: freshProfile.id,
                actorName: freshProfile.fullName,
                actorAvatarUrl: freshProfile.avatarUrl,
                type: 'follow',
                title: 'Dəvət bonusu: +200 Gümüş Sikkə!',
                body: `@${freshProfile.username} sizin dəvət linkinizlə qeydiyyatdan keçdi.`,
              });
              notify(
                `Dəvət linki ilə xoş gəldiniz! @${pendingRef} +200 Gümüş Sikkə qazandı.`,
                'success'
              );
            }
          }
        } catch {
          // Ignore referral claim storage errors
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Profil məlumatları yüklənərkən xəta baş verdi.';
        setRuntimeError(msg);
      } finally {
        setAuthLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    try {
      const cleanOAuthUrlIfPresent = () => {
        if (typeof window === 'undefined') return;
        try {
          const h = window.location.hash || '';
          const s = window.location.search || '';
          if (
            (h.includes('access_token=') ||
              h.includes('refresh_token=') ||
              s.includes('code=')) &&
            !h.includes('type=recovery') &&
            !s.includes('type=recovery')
          ) {
            window.history.replaceState(
              { page: 'home' },
              '',
              window.location.pathname || '/'
            );
          }
        } catch {
          // Ignore history API errors
        }
      };

      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!mounted) return;
          if (data?.session?.user) {
            cleanOAuthUrlIfPresent();
            void resolveSupabaseUser(data.session.user);
          } else {
            setProfile(null);
            setAuthLoading(false);
          }
        })
        .catch((err) => {
          if (mounted) {
            setProfile(null);
            setAuthLoading(false);
            if (err instanceof Error && err.message) {
              setRuntimeError(err.message);
            }
          }
        });

      const authListener = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        if (event === 'PASSWORD_RECOVERY') {
          setIsResetPasswordOpen(true);
        }
        if (session?.user) {
          cleanOAuthUrlIfPresent();
          void resolveSupabaseUser(session.user);
        } else {
          setProfile(null);
          setAuthLoading(false);
        }
      });
      subscription = authListener?.data?.subscription || null;
    } catch (err) {
      if (mounted) {
        setProfile(null);
        setAuthLoading(false);
        setRuntimeError(
          err instanceof Error ? err.message : 'Sessiya yoxlanışı xətası'
        );
      }
    }

    return () => {
      mounted = false;
      try {
        subscription?.unsubscribe();
      } catch {
        // Ignore unsubscribe error
      }
    };
  }, [resolveSupabaseUser]);

  // Initial Fetch + Realtime Sync across all devices when authenticated
  const currentUserId = profile?.id || null;

  useEffect(() => {
    if (!currentUserId) return;

    try {
      void requestBrowserNotificationPermission();
      void subscribeUserToWebPush(currentUserId);
    } catch {
      // Ignore notification permission errors
    }

    try {
      initOneSignalAndLogin(currentUserId);
    } catch {
      // Never crash if OneSignal is blocked or unavailable
    }

    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search || '');
        const action = params.get('pultokAction');
        if (action === 'answer_call') {
          const callId = params.get('callId') || '';
          const callType = params.get('callType') === 'audio' ? 'audio' : 'video';
          const roomId = params.get('roomId') || '';
          const callerId = params.get('callerId') || '';
          const callerName = params.get('callerName') || 'Zəng edən';
          const callerAvatar = params.get('callerAvatarUrl') || ASSETS.vipAvatar;
          if (callId && roomId && callerId) {
            setIncomingCall({
              id: callId,
              callerId,
              callerName,
              callerAvatar,
              receiverId: currentUserId,
              callType,
              roomId,
            });
          }
          window.history.replaceState({ page: 'home' }, '', window.location.pathname);
        } else if (action === 'open_chat') {
          const friendId = params.get('friendId') || '';
          if (friendId) {
            setActiveTab('inbox');
            setActiveChatFriendId(friendId);
            void syncMarkDmMessagesRead(friendId, currentUserId);
          }
          window.history.replaceState({ page: 'home' }, '', window.location.pathname);
        }
      } catch {
        // Ignore URL search / history errors
      }
    }

    const cleanupCapacitorPush = initCapacitorPushNotifications(currentUserId, {
      onForegroundPush: ({ title, body }) => {
        notify(body ? `${title}: ${body}` : title, 'info');
      },
      onNotificationAction: (data) => {
        try {
          const actionType = String(data.type || data.actionType || '');
          if (actionType === 'incoming_call') {
            const callId = String(data.callId || '');
            const roomId = String(data.roomId || '');
            const callerId = String(data.callerId || '');
            const callerName = String(data.callerName || 'Zəng edən');
            const callerAvatar = String(data.callerAvatarUrl || ASSETS.vipAvatar);
            const callType = data.callType === 'audio' ? 'audio' : 'video';
            if (callId && roomId && callerId) {
              setIncomingCall({
                id: callId,
                callerId,
                callerName,
                callerAvatar,
                receiverId: currentUserId,
                callType,
                roomId,
              });
            }
          } else if (actionType === 'direct_message') {
            const friendId = String(data.friendId || '');
            if (friendId) {
              setActiveTab('inbox');
              setActiveChatFriendId(friendId);
              void syncMarkDmMessagesRead(friendId, currentUserId);
            }
          } else if (actionType === 'live_room') {
            const streamId = String(data.streamId || '');
            if (streamId) {
              setActiveLiveStreamId(streamId);
            }
          } else {
            const postId = String(data.postId || '');
            if (postId.startsWith('live:')) {
              setActiveLiveStreamId(postId.slice(5));
            } else if (postId) {
              setFocusPostId(postId);
              setActiveTab('home');
            } else {
              setActiveTab('notifications');
            }
          }
        } catch {
          // Ignore malformed Capacitor notification action payload
        }
      },
    });

    // Fetch mutual-follow follower IDs & initialize FCM token bridge
    let cancelledFollowFetch = false;
    void fetchUserFollowConnections(currentUserId)
      .then(({ followerIds }) => {
        if (!cancelledFollowFetch) {
          setMyFollowerIds(Array.isArray(followerIds) ? followerIds : []);
        }
      })
      .catch(() => {});

    const fcmBridge = (
      window as unknown as {
        PulTokPushFcm?: {
          initFcm?: (
            onToken?: (token: string) => void,
            onNotif?: (notif: { title?: string; body?: string }) => void
          ) => void;
        };
      }
    ).PulTokPushFcm;
    fcmBridge?.initFcm?.(
      (token) => {
        if (token && isSupabaseConfigured && supabase) {
          void supabase
            .from('profiles')
            .update({ fcm_token: token })
            .eq('id', currentUserId);
        }
      },
      (notif) => {
        if (notif?.title || notif?.body) {
          notify(notif.body ? `${notif.title || 'Bildiriş'}: ${notif.body}` : String(notif.title), 'info');
        }
      }
    );

    const swAvailable =
      typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

    const handleSwMessage = (event: MessageEvent) => {
      try {
        const msg = event.data as {
          type?: string;
          action?: string;
          payload?: Record<string, unknown>;
        };
        if (
          !msg ||
          (msg.type !== 'PULTOK_NOTIFICATION_ACTION' &&
            msg.type !== 'PULTOK_PUSH_CLICKED' &&
            msg.type !== 'PULTOK_PUSH_ACTION') ||
          !msg.payload
        ) {
          return;
        }

        const payload = msg.payload;
        const actionType = String(payload.actionType || payload.type || '');
        if (actionType === 'incoming_call' || actionType === 'call') {
          const callId = String(payload.callId || payload.id || '');
          const callerId = String(payload.callerId || payload.user_id || '');
          const callerName = String(payload.callerName || 'Zəng edən');
          const callerAvatar = String(payload.callerAvatarUrl || ASSETS.vipAvatar);
          const callType = payload.callType === 'audio' ? 'audio' : 'video';
          const roomId = String(payload.roomId || '');

          if (msg.action === 'decline' && callId) {
            void syncUpdateCallStatus(callId, 'rejected');
            setIncomingCall(null);
            return;
          }

          if (msg.action === 'answer' && callId && roomId && callerId) {
            void syncUpdateCallStatus(callId, 'accepted');
            const matchedFriend = inboxFriendsRef.current.find(
              (f) => f.id === callerId
            ) || {
              id: callerId,
              name: callerName,
              username: callerId.slice(0, 8),
              avatarUrl: callerAvatar,
              isOnline: onlineUserIdsRef.current.has(callerId),
              noteText: '',
              lastSeen: onlineUserIdsRef.current.has(callerId)
                ? 'Onlayn'
                : 'Oflayn',
            };
            setIncomingCall(null);
            setActiveCall({
              id: callId,
              friend: matchedFriend,
              callType,
              roomId,
              isCaller: false,
              status: 'accepted',
            });
            return;
          }

          if (callId && roomId && callerId) {
            setIncomingCall({
              id: callId,
              callerId,
              callerName,
              callerAvatar,
              receiverId: currentUserId,
              callType,
              roomId,
            });
          }
        } else if (
          actionType === 'direct_message' ||
          actionType === 'message' ||
          payload.url === '/messages'
        ) {
          const friendId = String(
            payload.friendId || payload.senderId || payload.user_id || ''
          );
          setActiveTab('inbox');
          if (friendId) {
            setActiveChatFriendId(friendId);
            void syncMarkDmMessagesRead(friendId, currentUserId);
          }
        }
      } catch {
        // Ignore malformed SW messages
      }
    };

    if (swAvailable) {
      try {
        navigator.serviceWorker.addEventListener('message', handleSwMessage);
      } catch {
        // Ignore SW listener errors
      }
    }

    return () => {
      cancelledFollowFetch = true;
      cleanupCapacitorPush();
      if (swAvailable) {
        try {
          navigator.serviceWorker.removeEventListener('message', handleSwMessage);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [currentUserId, notify]);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return;
    const client = supabase;
    let active = true;

    const hydrateAll = async () => {
      try {
        const data = await fetchAllSupabaseCollections(currentUserId);
        if (!active || !data) return;

        if (Array.isArray(data.profiles)) {
          setPlatformUsers(data.profiles);
          if (currentUserId) {
            const selfRow = data.profiles.find((u) => u.id === currentUserId);
            if (selfRow) {
              setProfile(selfRow);
            }
          }
        }
        if (Array.isArray(data.posts)) {
          setPosts(data.posts);
        }
        if (Array.isArray(data.stories)) {
          setStories(data.stories.filter((s) => isWithinLast24Hours(s.createdAt)));
        }
        if (Array.isArray(data.voiceRooms)) {
          const cleanedRooms = data.voiceRooms.map((room) => {
            const res = stripLegacyFakeSeats(room);
            if (res.changed) {
              void syncUpsertVoiceRoom(res.room);
            }
            return res.room;
          });
          setVoiceRooms(cleanedRooms);
        }
        if (Array.isArray(data.liveStreams)) {
          setLiveStreams(data.liveStreams);
        }
        if (currentUserId && Array.isArray(data.dmMessages)) {
          const serverThreads = buildThreadsFromDmRows(
            data.dmMessages,
            currentUserId,
            activeChatFriendIdRef.current
          );
          setThreads((prevThreads) =>
            mergeServerThreadsWithLocalPending(
              serverThreads,
              prevThreads,
              currentUserId,
              deletedDmIdsRef.current,
              clearedThreadAtRef.current
            )
          );
        }
        const appSettings = await fetchAppSettings();
        if (active && appSettings) {
          if (Object.keys(appSettings.payment).length > 0) {
            setPaymentSettings((prev) => ({
              ...prev,
              ...appSettings.payment,
            }));
          }
          if (appSettings.adSenseClientId !== undefined) {
            setIntegrationsConfig((prev) => ({
              ...prev,
              adSenseClientId: appSettings.adSenseClientId || '',
              adSenseEnabled: Boolean(appSettings.adSenseClientId),
            }));
          }
        }

        if (currentUserId) {
          const receipts = await fetchPaymentReceipts();
          const legacyOrders = Array.isArray(data.coinOrders) ? data.coinOrders : [];
          const usersSource = Array.isArray(data.profiles)
            ? data.profiles
            : platformUsersRef.current;
          const userMap = new Map(usersSource.map((u) => [u.id, u]));
          const enrichedReceipts = receipts.map((r) => {
            const u = userMap.get(r.userId);
            return u
              ? {
                  ...r,
                  userName: r.userName === 'İstifadəçi' ? u.fullName : r.userName,
                  userUsername:
                    r.userUsername === 'user' ? u.username : r.userUsername,
                }
              : r;
          });
          const seenIds = new Set(enrichedReceipts.map((r) => r.id));
          if (active) {
            setPaymentRequests([
              ...enrichedReceipts,
              ...legacyOrders.filter((o) => !seenIds.has(o.id)),
            ]);
          }
        }
        const loadedWithdrawals = await fetchWithdrawalRequests();
        if (active && Array.isArray(loadedWithdrawals)) {
          setWithdrawalRequests(loadedWithdrawals);
        }
        if (currentUserId) {
          const [blockState, loadedReports] = await Promise.all([
            fetchUserBlocks(currentUserId),
            fetchUserReports(),
          ]);
          if (active) {
            setBlockedByMeIds(blockState.blockedByMe);
            setBlockedMeIds(blockState.blockedMe);
            setUserReports(loadedReports);
          }
        } else {
          const loadedReports = await fetchUserReports();
          if (active) {
            setBlockedByMeIds([]);
            setBlockedMeIds([]);
            setUserReports(loadedReports);
          }
        }
        if (currentUserId && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
        }
        if (currentUserId && Array.isArray(data.followingIds)) {
          setFollowingIds(data.followingIds);
        }
        if (currentUserId && data.pendingIncomingCall) {
          const c = data.pendingIncomingCall;
          const isBlockedCaller =
            blockedByMeIdsRef.current.includes(c.caller_id) ||
            blockedMeIdsRef.current.includes(c.caller_id);
          const createdMs = c.created_at
            ? new Date(c.created_at).getTime()
            : Date.now();
          if (!isBlockedCaller && Date.now() - createdMs < 90_000) {
            setIncomingCall({
              id: c.id,
              callerId: c.caller_id,
              callerName: c.caller_name,
              callerAvatar: c.caller_avatar || ASSETS.vipAvatar,
              receiverId: c.receiver_id,
              callType: c.call_type === 'audio' ? 'audio' : 'video',
              roomId: c.room_id,
            });
          }
        }
      } catch (err) {
        if (active) {
          setRuntimeError(
            err instanceof Error
              ? err.message
              : 'Məlumatların yüklənməsi zamanı xəta baş verdi.'
          );
        }
      }
    };

    void hydrateAll();

    const channel = subscribePulTokRealtime({
      onProfilesChange: async () => {
        try {
          const { data, error } = await client
            .from('profiles')
            .select('*')
            .limit(100);
          if (error) {
            reportSupabaseError(error, 'profiles.realtime_select');
            return;
          }
          if (!active || !Array.isArray(data)) return;
          const mapped = data.map((r) =>
            mapProfileFromRow(r as Record<string, unknown>)
          );
          setPlatformUsers(mapped);
          if (currentUserId) {
            const selfRow = mapped.find((u) => u.id === currentUserId);
            if (selfRow) {
              setProfile(selfRow);
            }
          }
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onPostsChange: async () => {
        try {
          const { data, error } = await client
            .from('posts')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(30);
          if (error) {
            reportSupabaseError(error, 'posts.realtime_select');
            return;
          }
          if (!active || !Array.isArray(data)) return;
          const uid = currentUserId || '';
          setPosts((prevPosts) => {
            const bookmarkedIds = new Set(
              prevPosts.filter((p) => p.isBookmarked).map((p) => p.id)
            );
            return data.map((r) => {
              const post = mapPostFromRow(r as Record<string, unknown>, uid);
              return bookmarkedIds.has(post.id)
                ? { ...post, isBookmarked: true }
                : post;
            });
          });
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onStoriesChange: async () => {
        try {
          const storyCutoffIso = new Date(Date.now() - STORY_TTL_MS).toISOString();
          void syncCleanupExpiredStories(currentUserId);
          const { data, error } = await client
            .from('stories')
            .select('*')
            .gte('created_at', storyCutoffIso)
            .order('created_at', { ascending: false })
            .limit(50);
          if (error) {
            reportSupabaseError(error, 'stories.realtime_select');
            return;
          }
          if (!active || !Array.isArray(data)) return;
          setStories(
            data
              .map((r) => mapStoryFromRow(r as Record<string, unknown>))
              .filter((s) => isWithinLast24Hours(s.createdAt))
          );
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onLiveRoomsChange: async () => {
        try {
          const [roomsRes, seatsRes] = await Promise.all([
            client
              .from('live_rooms')
              .select('*')
              .order('updated_at', { ascending: false })
              .limit(30),
            client.from('room_seats').select('*').limit(200),
          ]);
          if (roomsRes.error) {
            reportSupabaseError(roomsRes.error, 'live_rooms.realtime_select');
          }
          if (seatsRes.error) {
            reportSupabaseError(seatsRes.error, 'room_seats.realtime_select');
          }
          if (!active || !Array.isArray(roomsRes.data)) return;
          const rows = (roomsRes.data as Record<string, unknown>[]).filter(
            (r) => r.is_live !== false && r.status !== 'ended'
          );
          const voiceRows = rows.filter((r) => r.room_type !== 'live');
          const liveRows = rows.filter((r) => r.room_type === 'live');
          const allSeats = (Array.isArray(seatsRes.data)
            ? seatsRes.data
            : []) as RoomSeatRow[];
          setVoiceRooms(
            mergeRoomSeatsIntoRooms(
              voiceRows.map((r) => stripLegacyFakeSeats(mapVoiceRoomFromRow(r)).room),
              allSeats
            )
          );
          setLiveStreams(
            liveRows.map((r) => mapLiveStreamFromRow(r, currentUserId || ''))
          );
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onRoomSeatsChange: async () => {
        try {
          const { data, error } = await client
            .from('room_seats')
            .select('*')
            .limit(200);
          if (error) {
            reportSupabaseError(error, 'room_seats.realtime_select');
            return;
          }
          if (!active || !Array.isArray(data)) return;
          const allSeats = data as RoomSeatRow[];
          setVoiceRooms((prevRooms) =>
            mergeRoomSeatsIntoRooms(
              Array.isArray(prevRooms) ? prevRooms : [],
              allSeats
            )
          );
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onDirectMessagesChange: async (payload) => {
        if (!currentUserId) return;
        try {
          const openFriend =
            activeTabRef.current === 'inbox'
              ? activeChatFriendIdRef.current
              : null;

          // Instant zero-latency append when an INSERT event arrives from 'messages' or 'direct_messages'
          if (payload.eventType === 'INSERT' && payload.newRow) {
            const instantDm = mapDmFromRow(payload.newRow);
            if (
              instantDm.id &&
              (instantDm.senderId === currentUserId ||
                instantDm.recipientId === currentUserId) &&
              !deletedDmIdsRef.current.has(instantDm.id)
            ) {
              const peerId =
                instantDm.senderId === currentUserId
                  ? instantDm.recipientId
                  : instantDm.senderId;
              const isIncoming = instantDm.senderId !== currentUserId;
              const isChatOpen = openFriend === peerId && !document.hidden;
              setThreads((prev) => {
                const existingThread = prev.find((t) => t.friendId === peerId);
                if (!existingThread) {
                  return [
                    ...prev,
                    {
                      friendId: peerId,
                      unreadCount: isIncoming && !isChatOpen ? 1 : 0,
                      messages: [instantDm.message],
                    },
                  ];
                }
                if (
                  existingThread.messages.some((m) => m.id === instantDm.message.id)
                ) {
                  return prev;
                }
                return prev.map((t) =>
                  t.friendId === peerId
                    ? {
                        ...t,
                        unreadCount:
                          isIncoming && !isChatOpen ? t.unreadCount + 1 : 0,
                        messages: [...t.messages, instantDm.message],
                      }
                    : t
                );
              });
            }
          }

          if (
            payload.eventType === 'INSERT' &&
            payload.newRow &&
            String(
              payload.newRow.recipient_id || payload.newRow.receiver_id || ''
            ) === currentUserId
          ) {
            const senderId = String(payload.newRow.sender_id || '');
            if (
              !blockedByMeIdsRef.current.includes(senderId) &&
              !blockedMeIdsRef.current.includes(senderId)
            ) {
              const messageBody = String(
                payload.newRow.text ??
                  payload.newRow.content ??
                  'Yeni mesaj göndərdi'
              );
              const sender = inboxFriendsRef.current.find((f) => f.id === senderId);
              const senderName = sender?.name || 'Yeni mesaj';

              if (openFriend === senderId && !document.hidden) {
                void syncMarkDmMessagesRead(senderId, currentUserId);
              } else {
                if (openFriend !== senderId) {
                  notify(`${senderName}: ${messageBody}`, 'info');
                }
                playSoftNotificationChime();
                void showBackgroundSystemNotification({
                  type: 'direct_message',
                  friendId: senderId,
                  senderName,
                  title: `💬 ${senderName}`,
                  body: messageBody,
                  icon: sender?.avatarUrl || '/pwa-192x192.png',
                });
              }
            }
          }

          const cutoffIso = new Date(Date.now() - DM_RETENTION_MS).toISOString();
          const { data, error } = await client
            .from('direct_messages')
            .select('*')
            .or(`sender_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
            .gte('created_at', cutoffIso)
            .order('created_at', { ascending: false })
            .limit(200);
          if (error) {
            reportSupabaseError(error, 'direct_messages.realtime_select');
            return;
          }
          if (!active || !Array.isArray(data)) return;
          const rows = data
            .slice()
            .reverse()
            .map((r) => mapDmFromRow(r as Record<string, unknown>));
          const serverThreads = buildThreadsFromDmRows(
            rows,
            currentUserId,
            openFriend
          );
          setThreads((prevThreads) =>
            mergeServerThreadsWithLocalPending(
              serverThreads,
              prevThreads,
              currentUserId,
              deletedDmIdsRef.current,
              clearedThreadAtRef.current
            )
          );
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onCallsChange: (payload) => {
        if (!currentUserId) return;
        try {
          if (!active || !payload.newRow) return;
          const row = payload.newRow;
          const callId = String(row.id || '');
          const callerId = String(row.caller_id || '');
          const receiverId = String(row.receiver_id || '');
          const status = String(row.status || '') as
            | 'ringing'
            | 'accepted'
            | 'rejected'
            | 'ended';
          const callType =
            String(row.call_type || 'video') === 'audio' ? 'audio' : 'video';
          const roomId = String(row.room_id || '');

          if (receiverId === currentUserId) {
            if (status === 'ringing') {
              if (
                blockedByMeIdsRef.current.includes(callerId) ||
                blockedMeIdsRef.current.includes(callerId)
              ) {
                return;
              }
              const callerName = String(row.caller_name || 'Zəng edən');
              const callerAvatar = String(row.caller_avatar || ASSETS.vipAvatar);
              setIncomingCall({
                id: callId,
                callerId,
                callerName,
                callerAvatar,
                receiverId,
                callType,
                roomId,
              });
              if (document.hidden) {
                void showBackgroundSystemNotification({
                  type: 'incoming_call',
                  callId,
                  callType,
                  roomId,
                  callerId,
                  callerName,
                  callerAvatarUrl: callerAvatar,
                  icon: callerAvatar || '/pwa-192x192.png',
                });
              }
            } else if (
              status === 'ended' ||
              status === 'rejected' ||
              status === 'accepted'
            ) {
              if (incomingCallRef.current?.id === callId) {
                setIncomingCall(null);
              }
              if (status === 'ended' && activeCallRef.current?.id === callId) {
                setActiveCall(null);
                notify('Zəng bitdi', 'info');
              }
            }
          }

          if (callerId === currentUserId && activeCallRef.current?.id === callId) {
            if (status === 'accepted') {
              setActiveCall((prev) =>
                prev && prev.id === callId ? { ...prev, status: 'accepted' } : prev
              );
            } else if (status === 'rejected') {
              setActiveCall(null);
              notify('Qarşı tərəf zəngi rədd etdi', 'info');
            } else if (status === 'ended') {
              setActiveCall(null);
              notify('Zəng bitdi', 'info');
            }
          }
        } catch {
          // Ignore transient call realtime error
        }
      },
      onNotificationsChange: async (payload) => {
        if (!currentUserId) return;
        try {
          if (!active) return;
          const fresh = await fetchUserNotifications(currentUserId);
          if (!active) return;
          setNotifications(Array.isArray(fresh) ? fresh : []);

          if (
            payload.eventType === 'INSERT' &&
            payload.newRow &&
            String(payload.newRow.user_id || '') === currentUserId
          ) {
            const title = String(payload.newRow.title || 'Yeni Bildiriş');
            const body = String(payload.newRow.body || '');
            notify(title, 'info');
            playSoftNotificationChime();
            if (document.hidden) {
              void showBackgroundSystemNotification({
                type: 'general',
                title,
                body,
                icon: String(payload.newRow.actor_avatar || '/pwa-192x192.png'),
              });
            }
          }
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onCoinOrdersChange: async () => {
        if (!currentUserId) return;
        try {
          const [ordersRes, receipts] = await Promise.all([
            client
              .from('coin_orders')
              .select('*')
              .order('created_at', { ascending: false })
              .limit(30),
            fetchPaymentReceipts(),
          ]);
          if (!active) return;
          const legacyOrders =
            !ordersRes.error && Array.isArray(ordersRes.data)
              ? ordersRes.data.map((r) => mapCoinOrderFromRow(r as Record<string, unknown>))
              : [];
          const userMap = new Map(platformUsersRef.current.map((u) => [u.id, u]));
          const enrichedReceipts = receipts.map((r) => {
            const u = userMap.get(r.userId);
            return u
              ? {
                  ...r,
                  userName: r.userName === 'İstifadəçi' ? u.fullName : r.userName,
                  userUsername:
                    r.userUsername === 'user' ? u.username : r.userUsername,
                }
              : r;
          });
          const seenIds = new Set(enrichedReceipts.map((r) => r.id));
          setPaymentRequests([
            ...enrichedReceipts,
            ...legacyOrders.filter((o) => !seenIds.has(o.id)),
          ]);
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onPaymentReceiptsChange: async () => {
        if (!currentUserId || !active) return;
        try {
          const [ordersRes, receipts] = await Promise.all([
            client
              .from('coin_orders')
              .select('*')
              .order('created_at', { ascending: false })
              .limit(30),
            fetchPaymentReceipts(),
          ]);
          if (!active) return;
          const legacyOrders =
            !ordersRes.error && Array.isArray(ordersRes.data)
              ? ordersRes.data.map((r) => mapCoinOrderFromRow(r as Record<string, unknown>))
              : [];
          const userMap = new Map(platformUsersRef.current.map((u) => [u.id, u]));
          const enrichedReceipts = receipts.map((r) => {
            const u = userMap.get(r.userId);
            return u
              ? {
                  ...r,
                  userName: r.userName === 'İstifadəçi' ? u.fullName : r.userName,
                  userUsername:
                    r.userUsername === 'user' ? u.username : r.userUsername,
                }
              : r;
          });
          const seenIds = new Set(enrichedReceipts.map((r) => r.id));
          setPaymentRequests([
            ...enrichedReceipts,
            ...legacyOrders.filter((o) => !seenIds.has(o.id)),
          ]);
        } catch {
          // Ignore transient realtime sync error
        }
      },
      onAppSettingsChange: async () => {
        if (!active) return;
        const appSettings = await fetchAppSettings();
        if (!active || !appSettings) return;
        if (Object.keys(appSettings.payment).length > 0) {
          setPaymentSettings((prev) => ({ ...prev, ...appSettings.payment }));
        }
        if (appSettings.adSenseClientId !== undefined) {
          setIntegrationsConfig((prev) => ({
            ...prev,
            adSenseClientId: appSettings.adSenseClientId || '',
            adSenseEnabled: Boolean(appSettings.adSenseClientId),
          }));
        }
      },
      onUserBlocksChange: async () => {
        if (!currentUserId || !active) return;
        const blockState = await fetchUserBlocks(currentUserId);
        if (!active) return;
        setBlockedByMeIds(blockState.blockedByMe);
        setBlockedMeIds(blockState.blockedMe);
      },
      onUserReportsChange: async () => {
        if (!active) return;
        const loaded = await fetchUserReports();
        if (!active) return;
        setUserReports(loaded);
      },
    });

    // Lightweight 5-second fallback sync for calls (alongside Realtime)
    const syncCallsLightweight = async () => {
      if (!active || !currentUserId || document.hidden) return;
      try {
        const openActiveCall = activeCallRef.current;
        if (openActiveCall?.id) {
          const { data: activeRow, error: activeCallErr } = await client
            .from('calls')
            .select('id, status')
            .eq('id', openActiveCall.id)
            .maybeSingle();
          if (activeCallErr) {
            reportSupabaseError(activeCallErr, 'calls.poll_active');
          } else if (active && activeRow) {
            const st = String(activeRow.status || '');
            if (st === 'accepted' && openActiveCall.status !== 'accepted') {
              setActiveCall((prev) =>
                prev && prev.id === openActiveCall.id
                  ? { ...prev, status: 'accepted' }
                  : prev
              );
            } else if (st === 'rejected') {
              setActiveCall(null);
              notify('Qarşı tərəf zəngi rədd etdi', 'info');
            } else if (st === 'ended') {
              setActiveCall(null);
              notify('Zəng bitdi', 'info');
            }
          }
        }

        const openIncoming = incomingCallRef.current;
        if (openIncoming?.id) {
          const { data: incRow, error: incErr } = await client
            .from('calls')
            .select('id, status')
            .eq('id', openIncoming.id)
            .maybeSingle();
          if (incErr) {
            reportSupabaseError(incErr, 'calls.poll_incoming_status');
          } else if (active && incRow && String(incRow.status || '') !== 'ringing') {
            setIncomingCall(null);
          }
        } else if (!openActiveCall) {
          const { data: ringingRows, error: ringingErr } = await client
            .from('calls')
            .select(
              'id, caller_id, caller_name, caller_avatar, receiver_id, call_type, room_id, status, created_at'
            )
            .eq('receiver_id', currentUserId)
            .eq('status', 'ringing')
            .order('created_at', { ascending: false })
            .limit(1);
          if (ringingErr) {
            reportSupabaseError(ringingErr, 'calls.poll_ringing');
          } else if (active && Array.isArray(ringingRows) && ringingRows.length > 0) {
            const c = ringingRows[0];
            const callerId = String(c.caller_id || '');
            const isBlockedCaller =
              blockedByMeIdsRef.current.includes(callerId) ||
              blockedMeIdsRef.current.includes(callerId);
            const createdMs = c.created_at
              ? new Date(String(c.created_at)).getTime()
              : Date.now();
            if (!isBlockedCaller && Date.now() - createdMs < 90_000) {
              setIncomingCall({
                id: String(c.id || ''),
                callerId,
                callerName: String(c.caller_name || 'Zəng edən'),
                callerAvatar: String(c.caller_avatar || ASSETS.vipAvatar),
                receiverId: String(c.receiver_id || currentUserId),
                callType: c.call_type === 'audio' ? 'audio' : 'video',
                roomId: String(c.room_id || ''),
              });
            }
          }
        }
      } catch {
        // Ignore transient call poll error
      }

      if (activeTabRef.current === 'inbox') {
        try {
          const cutoffIso = new Date(Date.now() - DM_RETENTION_MS).toISOString();
          const { data: dmData } = await client
            .from('direct_messages')
            .select('*')
            .or(`sender_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
            .gte('created_at', cutoffIso)
            .order('created_at', { ascending: false })
            .limit(200);
          if (active && Array.isArray(dmData)) {
            const rows = dmData
              .slice()
              .reverse()
              .map((r) => mapDmFromRow(r as Record<string, unknown>));
            const serverThreads = buildThreadsFromDmRows(
              rows,
              currentUserId,
              activeChatFriendIdRef.current
            );
            setThreads((prevThreads) =>
              mergeServerThreadsWithLocalPending(
                serverThreads,
                prevThreads,
                currentUserId,
                deletedDmIdsRef.current,
                clearedThreadAtRef.current
              )
            );
          }
        } catch {
          // Ignore transient inbox poll error
        }
      }
    };

    // Dedicated Realtime Broadcast Channels: 'call-signaling' & 'pk-signaling'
    const callBroadcastChannel = currentUserId
      ? client
          .channel('call-signaling', {
            config: { broadcast: { self: false } },
          })
          .on('broadcast', { event: 'incoming-call' }, (msg) => {
            if (!active || !msg?.payload) return;
            const p = msg.payload as {
              id?: string;
              callerId?: string;
              callerName?: string;
              callerAvatar?: string;
              receiverId?: string;
              callType?: 'audio' | 'video';
              roomId?: string;
            };
            if (!p.id || !p.callerId || p.receiverId !== currentUserId) return;
            if (
              blockedByMeIdsRef.current.includes(p.callerId) ||
              blockedMeIdsRef.current.includes(p.callerId)
            ) {
              return;
            }
            const callerName = p.callerName || 'Zəng edən';
            const callerAvatar = p.callerAvatar || ASSETS.vipAvatar;
            const callType = p.callType === 'audio' ? 'audio' : 'video';
            const roomId = p.roomId || '';
            setIncomingCall({
              id: p.id,
              callerId: p.callerId,
              callerName,
              callerAvatar,
              receiverId: p.receiverId,
              callType,
              roomId,
            });
            if (document.hidden) {
              void showBackgroundSystemNotification({
                type: 'incoming_call',
                callId: p.id,
                callType,
                roomId,
                callerId: p.callerId,
                callerName,
                callerAvatarUrl: callerAvatar,
                icon: callerAvatar || '/pwa-192x192.png',
              });
            }
          })
          .on('broadcast', { event: 'call-status' }, (msg) => {
            if (!active || !msg?.payload) return;
            const p = msg.payload as {
              id?: string;
              callerId?: string;
              receiverId?: string;
              status?: 'accepted' | 'rejected' | 'ended';
            };
            if (!p.id || !p.status) return;
            if (incomingCallRef.current?.id === p.id) {
              if (
                p.status === 'ended' ||
                p.status === 'rejected' ||
                p.status === 'accepted'
              ) {
                setIncomingCall(null);
              }
            }
            if (activeCallRef.current?.id === p.id) {
              if (p.status === 'accepted') {
                setActiveCall((prev) =>
                  prev && prev.id === p.id ? { ...prev, status: 'accepted' } : prev
                );
              } else if (p.status === 'rejected') {
                setActiveCall(null);
                notify('Qarşı tərəf zəngi rədd etdi', 'info');
              } else if (p.status === 'ended') {
                setActiveCall(null);
                notify('Zəng bitdi', 'info');
              }
            }
          })
          .subscribe()
      : null;

    callSignalingChannelRef.current = callBroadcastChannel;

    const pkBroadcastChannel = currentUserId
      ? client
          .channel('pk-signaling', {
            config: { broadcast: { self: false } },
          })
          .on('broadcast', { event: 'pk-invite' }, (msg) => {
            if (!active || !msg?.payload) return;
            const p = msg.payload as {
              inviteId?: string;
              hostStreamId?: string;
              hostId?: string;
              hostName?: string;
              hostAvatar?: string;
              hostTitle?: string;
              hostCover?: string;
              inviteKind?: 'pk' | 'guest';
              targetUserId?: string;
            };
            if (
              !p.inviteId ||
              !p.hostStreamId ||
              !p.hostId ||
              p.targetUserId !== currentUserId
            ) {
              return;
            }
            if (
              blockedByMeIdsRef.current.includes(p.hostId) ||
              blockedMeIdsRef.current.includes(p.hostId)
            ) {
              return;
            }
            playSoftNotificationChime();
            setIncomingPkInvite({
              inviteId: p.inviteId,
              hostStreamId: p.hostStreamId,
              hostId: p.hostId,
              hostName: p.hostName || 'Yayımçı',
              hostAvatar: p.hostAvatar || ASSETS.vipAvatar,
              hostTitle: p.hostTitle,
              hostCover: p.hostCover,
              inviteKind: p.inviteKind === 'guest' ? 'guest' : 'pk',
              targetUserId: p.targetUserId,
            });
          })
          .on('broadcast', { event: 'pk-response' }, (msg) => {
            if (!active || !msg?.payload) return;
            const p = msg.payload as {
              inviteId?: string;
              hostStreamId?: string;
              hostId?: string;
              accepted?: boolean;
              opponentId?: string;
              opponentName?: string;
              opponentAvatar?: string;
            };
            if (!p.hostStreamId || p.hostId !== currentUserId) return;
            if (p.accepted) {
              const startMs = Date.now();
              setLiveStreams((prev) =>
                prev.map((s) => {
                  if (s.id !== p.hostStreamId) return s;
                  const nextPk: PkBattleState = {
                    active: true,
                    mode: 'video',
                    startedAtMs: startMs,
                    durationSec: 300,
                    seat1Score: 0,
                    seat2Score: 0,
                    leftName: s.hostName,
                    rightName: p.opponentName || 'Rəqib VIP',
                    leftAvatar: s.hostAvatarUrl,
                    rightAvatar: p.opponentAvatar || ASSETS.vipAvatar,
                    rightUserId: p.opponentId,
                  };
                  void syncUpdateLiveRoomPkState(s.id, nextPk);
                  void syncInsertRoomMessage({
                    id: `lpk_start_${startMs}`,
                    room_id: s.id,
                    sender_id: currentUserId,
                    sender_name: s.hostName,
                    msg_type: 'system',
                    text: `__PK_START__:${startMs}:video:${encodeURIComponent(
                      p.opponentName || 'Rəqib VIP'
                    )}:${encodeURIComponent(p.opponentId || '')}`,
                  });
                  void syncInsertRoomMessage({
                    id: `lpk_ch_${startMs}`,
                    room_id: s.id,
                    sender_id: p.opponentId || currentUserId,
                    sender_name: p.opponentName || 'Rəqib VIP',
                    msg_type: 'system',
                    text: `__PK_CHALLENGER__:${encodeURIComponent(
                      p.opponentName || 'Rəqib VIP'
                    )}:${encodeURIComponent(p.opponentAvatar || '')}:${encodeURIComponent(
                      p.opponentId || ''
                    )}`,
                  });
                  return { ...s, pkState: nextPk };
                })
              );
              notify(
                `⚔️ ${p.opponentName || 'Rəqib'} dəvəti qəbul etdi! Ortaq ekran açıldı.`,
                'success'
              );
            } else {
              notify(
                `${p.opponentName || 'İstifadəçi'} dəvəti rədd etdi`,
                'info'
              );
            }
          })
          .subscribe()
      : null;

    pkSignalingChannelRef.current = pkBroadcastChannel;

    const callsSyncInterval = currentUserId
      ? window.setInterval(() => {
          void syncCallsLightweight();
        }, 5000)
      : null;

    return () => {
      active = false;
      callSignalingChannelRef.current = null;
      pkSignalingChannelRef.current = null;
      if (callsSyncInterval !== null) {
        window.clearInterval(callsSyncInterval);
      }
      if (callBroadcastChannel) {
        try {
          void client.removeChannel(callBroadcastChannel);
        } catch {
          // Ignore cleanup error
        }
      }
      if (pkBroadcastChannel) {
        try {
          void client.removeChannel(pkBroadcastChannel);
        } catch {
          // Ignore cleanup error
        }
      }
      if (channel) {
        try {
          void client.removeChannel(channel);
        } catch {
          // Ignore cleanup error
        }
      }
    };
  }, [currentUserId, notify]);

  // Real-time Supabase Presence Channel ('pultok-online-users')
  useEffect(() => {
    if (!supabase || !isSupabaseConfigured || !currentUserId) {
      setOnlineUserIds([]);
      return;
    }

    const client = supabase;
    let active = true;

    const presenceChannel = client.channel('pultok-online-users', {
      config: { presence: { key: currentUserId } },
    });

    const syncOnlineIdsFromPresence = () => {
      if (!active) return;
      const state = presenceChannel.presenceState<Record<string, unknown>>();
      const ids = new Set<string>();
      for (const [presenceKey, presences] of Object.entries(state || {})) {
        if (Array.isArray(presences)) {
          for (const item of presences) {
            const uid =
              item && typeof item === 'object' && 'user_id' in item
                ? String((item as { user_id?: unknown }).user_id || '').trim()
                : '';
            if (uid) {
              ids.add(uid);
            } else if (presenceKey) {
              ids.add(presenceKey);
            }
          }
        }
      }
      setOnlineUserIds(Array.from(ids));
    };

    presenceChannel
      .on('presence', { event: 'sync' }, syncOnlineIdsFromPresence)
      .on('presence', { event: 'join' }, syncOnlineIdsFromPresence)
      .on('presence', { event: 'leave' }, syncOnlineIdsFromPresence)
      .subscribe(async (status) => {
        if (!active) return;
        if (status === 'SUBSCRIBED') {
          try {
            await presenceChannel.track({
              user_id: currentUserId,
              online_at: new Date().toISOString(),
            });
            syncOnlineIdsFromPresence();
          } catch {
            // Ignore transient track error
          }
        }
      });

    const handlePageExit = () => {
      try {
        void presenceChannel.untrack();
      } catch {
        // Ignore untrack error
      }
    };

    window.addEventListener('pagehide', handlePageExit);
    window.addEventListener('beforeunload', handlePageExit);

    return () => {
      active = false;
      window.removeEventListener('pagehide', handlePageExit);
      window.removeEventListener('beforeunload', handlePageExit);
      try {
        void presenceChannel.untrack();
      } catch {
        // Ignore untrack error
      }
      try {
        void client.removeChannel(presenceChannel);
      } catch {
        // Ignore cleanup error
      }
      setOnlineUserIds([]);
    };
  }, [currentUserId]);

  const safePlatformUsers = useMemo(
    () =>
      (Array.isArray(platformUsers) ? platformUsers : []).map((u) => ({
        ...u,
        isOnline: onlineUserIdsSet.has(u.id),
      })),
    [platformUsers, onlineUserIdsSet]
  );
  const safePosts = Array.isArray(posts) ? posts : [];
  const safeStories = useMemo(
    () =>
      (Array.isArray(stories)
        ? stories.filter((s) => isWithinLast24Hours(s.createdAt))
        : []
      ).map((s) => ({
        ...s,
        isOnline: onlineUserIdsSet.has(s.userId),
      })),
    [stories, onlineUserIdsSet]
  );

  // Periodic automatic cleanup for stories older than 24 hours
  useEffect(() => {
    const pruneExpired = () => {
      setStories((prev) => {
        if (!Array.isArray(prev) || prev.length === 0) return prev;
        const fresh = prev.filter((s) => isWithinLast24Hours(s.createdAt));
        return fresh.length === prev.length ? prev : fresh;
      });
      if (isSupabaseConfigured) {
        void syncCleanupExpiredStories(currentUserId);
      }
    };
    const timer = window.setInterval(pruneExpired, 60_000);
    return () => window.clearInterval(timer);
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) {
      setBlockedByMeIds([]);
      setBlockedMeIds([]);
      return;
    }
    if (isSupabaseConfigured) return;
    let active = true;
    Promise.all([fetchUserBlocks(currentUserId), fetchUserReports()]).then(
      ([blockState, loadedReports]) => {
        if (!active) return;
        setBlockedByMeIds(blockState.blockedByMe);
        setBlockedMeIds(blockState.blockedMe);
        setUserReports(loadedReports);
      }
    );
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const isUserBlockedBetween = useCallback((otherUserId?: string) => {
    if (!otherUserId) return false;
    return (
      blockedByMeIdsRef.current.includes(otherUserId) ||
      blockedMeIdsRef.current.includes(otherUserId)
    );
  }, []);
  const safeFollowingIds = Array.isArray(followingIds) ? followingIds : [];
  const safeVoiceRooms = Array.isArray(voiceRooms) ? voiceRooms : [];
  const safeLiveStreams = Array.isArray(liveStreams) ? liveStreams : [];
  const safeNotifications = Array.isArray(notifications) ? notifications : [];
  const safeThreads = Array.isArray(threads) ? threads : [];
  const safePaymentRequests = Array.isArray(paymentRequests)
    ? paymentRequests
    : [];
  const safeWithdrawalRequests = Array.isArray(withdrawalRequests)
    ? withdrawalRequests
    : [];
  const safeGiftCatalog = useMemo(() => {
    const base =
      Array.isArray(giftCatalog) && giftCatalog.length > 0
        ? giftCatalog
        : GIFT_CATALOG;
    const existingIds = new Set(base.map((g) => g.id));
    const additions = GIFT_CATALOG.filter((g) => !existingIds.has(g.id));
    return [...base, ...additions].sort((a, b) => a.order - b.order);
  }, [giftCatalog]);
  const safeCoinPackages = Array.isArray(coinPackages)
    ? coinPackages
    : COIN_PACKAGES;
  const safeGiftLogs = Array.isArray(giftLogs) ? giftLogs : [];
  const safePostReports = Array.isArray(postReports) ? postReports : [];
  const safeSupportMessages = Array.isArray(supportMessages)
    ? supportMessages
    : [];
  const safeYoutubeTasks = Array.isArray(youtubeTasks) ? youtubeTasks : [];
  const safeAffiliateProducts = Array.isArray(affiliateProducts)
    ? affiliateProducts
    : [];

  // Show real registered Supabase users in Inbox & Search (only include starter friends in offline preview without Supabase)
  const inboxFriends = useMemo<InboxFriend[]>(() => {
    const realFriends: InboxFriend[] = safePlatformUsers
      .filter((u) => u && u.id !== currentUserId && !u.isBanned)
      .map((u) => {
        const online = onlineUserIdsSet.has(u.id);
        return {
          id: u.id,
          name: u.fullName,
          username: u.username,
          avatarUrl: u.avatarUrl || ASSETS.vipAvatar,
          isOnline: online,
          lastSeen: online ? 'Onlayn' : 'Oflayn',
          noteText: u.bio ? u.bio.slice(0, 26) : 'PulTok üzvü ✨',
        };
      });

    if (isSupabaseConfigured) {
      return realFriends;
    }

    const merged: InboxFriend[] = [...realFriends];
    for (const starter of INITIAL_INBOX_FRIENDS) {
      if (!merged.some((f) => f.id === starter.id)) {
        const online = onlineUserIdsSet.has(starter.id);
        merged.push({
          ...starter,
          isOnline: online,
          lastSeen: online ? 'Onlayn' : 'Oflayn',
        });
      }
    }
    return merged;
  }, [safePlatformUsers, currentUserId, onlineUserIdsSet]);
  inboxFriendsRef.current = inboxFriends;

  const unreadMessagesCount = useMemo(
    () => safeThreads.reduce((acc, t) => acc + (t?.unreadCount || 0), 0),
    [safeThreads]
  );

  const unreadNotificationsCount = useMemo(
    () => safeNotifications.filter((n) => n?.unread).length,
    [safeNotifications]
  );

  const activeVoiceRoom = useMemo(
    () => safeVoiceRooms.find((r) => r?.id === activeVoiceRoomId) || null,
    [safeVoiceRooms, activeVoiceRoomId]
  );

  const activeLiveStream = useMemo(
    () => safeLiveStreams.find((s) => s?.id === activeLiveStreamId) || null,
    [safeLiveStreams, activeLiveStreamId]
  );

  const visibleFeedPosts = useMemo(
    () => safePosts.filter((p) => (postReportsMap[p.id]?.count || 0) < 3),
    [safePosts, postReportsMap]
  );

  const validateAndModerateText = useCallback(
    (rawText: string, contextLabel: string, _rateKey?: string): string | null => {
      const cleaned = sanitizeText(rawText, 1500);
      const profanity = checkProfanity18Plus(cleaned);
      if (profanity.flagged) {
        if (profile) {
          const strike = recordModerationStrike(profile.id);
          if (strike.shouldBan) {
            void syncBanUserProfile(profile.id);
            setPlatformUsers((prev) =>
              prev.map((u) => (u.id === profile.id ? { ...u, isBanned: true } : u))
            );
            setActiveVoiceRoomId(null);
            setActiveLiveStreamId(null);
            setActiveChatFriendId(null);
            setIsCreateOpen(false);
            setRoomCreateMode(null);
            setIsWalletOpen(false);
            setIsAdminOpen(false);
            try {
              logoutOneSignal();
            } catch {
              // Ignore OneSignal errors
            }
            void supabase?.auth.signOut();
            setProfile(null);
            const banMsg =
              '18+ qadağan olunmuş sözləri 3 dəfə təkrarladığınız üçün hesabınız avtomatik ban edildi!';
            setRuntimeError(banMsg);
            notify(banMsg, 'error');
          } else {
            notify(
              `${contextLabel}: 18+ və söyüş ifadələri qadağandır! (Xəbərdarlıq ${strike.count}/3 — 3-cü dəfədə hesab banlanacaq)`,
              'error'
            );
          }
        } else {
          notify(`${contextLabel}: 18+ və söyüş ifadələri qadağandır.`, 'error');
        }
        return null;
      }

      return cleaned;
    },
    [profile, notify]
  );

  const executeSecureGiftTransfer = useCallback(
    async (
      gift: GiftDefinition,
      recipientUserId: string,
      recipientName: string,
      locationLabel = 'Platforma',
      currency: GiftCurrencyType = 'gold'
    ): Promise<boolean> => {
      if (!profile) return false;

      const targetReceiverId = recipientUserId || profile.id;
      if (targetReceiverId !== profile.id && isUserBlockedBetween(targetReceiverId)) {
        notify('Bloklanmış istifadəçiyə hədiyyə göndərilə bilməz.', 'info');
        return false;
      }

      if (currency === 'silver') {
        if ((profile.silverCoins || 0) < gift.cost) {
          notify('Gümüş Sikkə balansınız kifayət deyil.', 'info');
          return false;
        }
      } else {
        if (profile.coins < gift.cost) {
          notify('Qızıl Sikkə balansınız kifayət deyil.', 'info');
          return false;
        }
      }

      if (isSupabaseConfigured) {
        const rpcRes = await syncSendGiftSecureRpc(
          profile.id,
          targetReceiverId,
          gift.cost,
          gift.name,
          currency
        );
        if (!rpcRes.ok) {
          const errLower = String(rpcRes.error || '').toLowerCase();
          if (errLower.includes('kifayət')) {
            notify(rpcRes.error || 'Balansınız kifayət deyil.', 'info');
            return false;
          }
          // Otherwise proceed optimistically without showing a red error toast
          setProfile((prev) => {
            if (!prev) return prev;
            if (currency === 'silver') {
              const nextSilver = Math.max(0, (prev.silverCoins || 0) - gift.cost);
              return { ...prev, silverCoins: nextSilver, withdrawableCoins: nextSilver };
            }
            return { ...prev, coins: Math.max(0, prev.coins - gift.cost) };
          });
        } else if (rpcRes.senderProfile) {
          setProfile(rpcRes.senderProfile);
          setPlatformUsers((prev) =>
            prev.map((u) =>
              u.id === rpcRes.senderProfile?.id ? rpcRes.senderProfile : u
            )
          );
        } else {
          setProfile((prev) => {
            if (!prev) return prev;
            if (currency === 'silver') {
              const nextSilver = Math.max(0, (prev.silverCoins || 0) - gift.cost);
              return { ...prev, silverCoins: nextSilver, withdrawableCoins: nextSilver };
            }
            return { ...prev, coins: Math.max(0, prev.coins - gift.cost) };
          });
        }
        if (rpcRes.receiverProfile) {
          setPlatformUsers((prev) =>
            prev.map((u) =>
              u.id === rpcRes.receiverProfile?.id ? rpcRes.receiverProfile : u
            )
          );
          if (rpcRes.receiverProfile.id === profile.id) {
            setProfile(rpcRes.receiverProfile);
          }
        }
      } else if (currency === 'silver') {
        const nextSilver = Math.max(0, (profile.silverCoins || 0) - gift.cost);
        setProfile((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            silverCoins: nextSilver,
            ...(targetReceiverId === prev.id
              ? { diamonds: (prev.diamonds || 0) + gift.cost }
              : {}),
          };
        });
        setPlatformUsers((prev) =>
          prev.map((u) => {
            if (u.id === profile.id && targetReceiverId === profile.id) {
              return {
                ...u,
                silverCoins: nextSilver,
                diamonds: (u.diamonds || 0) + gift.cost,
              };
            }
            if (u.id === profile.id) {
              return { ...u, silverCoins: nextSilver };
            }
            if (u.id === targetReceiverId) {
              return { ...u, diamonds: (u.diamonds || 0) + gift.cost };
            }
            return u;
          })
        );
      } else {
        // 60% silver coins + 40% withdrawable AZN balance goes to recipient
        const receiverSilverCoins = Math.round(gift.cost * 0.6);
        const receiverAznCoins = Math.round(gift.cost * 0.4);
        setProfile((prev) => {
          if (!prev) return prev;
          const afterSpend = Math.max(0, prev.coins - gift.cost);
          if (targetReceiverId === prev.id) {
            const nextWdCoins = (prev.withdrawableCoins || 0) + receiverAznCoins;
            return {
              ...prev,
              coins: afterSpend,
              silverCoins: (prev.silverCoins || 0) + receiverSilverCoins,
              withdrawableCoins: nextWdCoins,
              withdrawableAzn: Number((nextWdCoins / COINS_PER_AZN).toFixed(2)),
              diamonds: (prev.diamonds || 0) + gift.cost,
            };
          }
          return { ...prev, coins: afterSpend };
        });
        setPlatformUsers((prev) =>
          prev.map((u) => {
            if (u.id === profile.id && targetReceiverId === profile.id) {
              const nextWdCoins = (u.withdrawableCoins || 0) + receiverAznCoins;
              return {
                ...u,
                coins: Math.max(0, u.coins - gift.cost),
                silverCoins: (u.silverCoins || 0) + receiverSilverCoins,
                withdrawableCoins: nextWdCoins,
                withdrawableAzn: Number((nextWdCoins / COINS_PER_AZN).toFixed(2)),
                diamonds: (u.diamonds || 0) + gift.cost,
              };
            }
            if (u.id === profile.id) {
              return { ...u, coins: Math.max(0, u.coins - gift.cost) };
            }
            if (u.id === targetReceiverId) {
              const nextWdCoins = (u.withdrawableCoins || 0) + receiverAznCoins;
              return {
                ...u,
                silverCoins: (u.silverCoins || 0) + receiverSilverCoins,
                withdrawableCoins: nextWdCoins,
                withdrawableAzn: Number((nextWdCoins / COINS_PER_AZN).toFixed(2)),
                diamonds: (u.diamonds || 0) + gift.cost,
              };
            }
            return u;
          })
        );
      }

      setGiftStats((prev) => ({
        volume: prev.volume + gift.cost,
        count: prev.count + 1,
      }));
      setGiftLogs((prev) => [
        {
          id: `glog_${Date.now()}`,
          senderName: profile.fullName,
          recipientName,
          giftName: gift.name,
          giftEmoji: gift.emoji,
          cost: gift.cost,
          location: `${locationLabel} · ${currency === 'silver' ? 'Gümüş' : 'Qızıl'}`,
          createdAt: 'İndi',
        },
        ...prev.slice(0, 49),
      ]);

      playGiftSound(gift.category, true);
      setGiftEvent({
        id: `gift_${Date.now()}`,
        senderName: profile.fullName,
        creatorName: recipientName,
        gift,
      });
      notify('🎁 Hədiyyə göndərildi!', 'success');
      return true;
    },
    [profile, notify]
  );

  const handleLocalAuthSuccess = useCallback(
    ({
      fullName,
      username,
      email,
    }: {
      mode: 'login' | 'register';
      fullName: string;
      username: string;
      email: string;
    }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const isOwnerLogin = normalizedEmail === OWNER_EMAIL;
      const existing = platformUsers.find(
        (u) =>
          u.email.toLowerCase() === normalizedEmail ||
          u.username.toLowerCase() === username.toLowerCase()
      );
      if (existing) {
        if (existing.isBanned) {
          notify('Bu hesab ban edilib.', 'error');
          return;
        }
        const resolved = isOwnerLogin
          ? { ...existing, role: 'owner' as const }
          : existing;
        setProfile(resolved);
        notify(`Xoş gəldiniz, ${resolved.fullName}!`, 'success');
        return;
      }

      const createdUser: UserProfile = {
        ...DEFAULT_USER_PROFILE,
        id: `user_${Date.now()}`,
        fullName,
        username,
        email: normalizedEmail,
        coins: 0,
        silverCoins: 1000,
        withdrawableCoins: 0,
        diamonds: 0,
        role: isOwnerLogin ? 'owner' : 'user',
        isBanned: false,
      };
      setPlatformUsers((prev) => [createdUser, ...prev]);
      setProfile(createdUser);
      try {
        const pendingRef = window.localStorage.getItem(PENDING_REF_STORAGE_KEY);
        if (pendingRef) {
          window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
          const refOwner = platformUsers.find(
            (u) => u.username.toLowerCase() === pendingRef.toLowerCase()
          );
          if (refOwner) {
            setPlatformUsers((prev) =>
              prev.map((u) =>
                u.id === refOwner.id
                  ? { ...u, silverCoins: (u.silverCoins || 0) + 200 }
                  : u
              )
            );
          }
        }
      } catch {
        // Ignore storage error
      }
      notify(`Xoş gəldiniz, ${fullName}!`, 'success');
    },
    [platformUsers, notify]
  );

  const handleSyncSingleRoomSeats = useCallback(
    (roomId: string, seatRows: RoomSeatRow[]) => {
      setVoiceRooms((prevRooms) =>
        (Array.isArray(prevRooms) ? prevRooms : []).map((room) =>
          room.id === roomId
            ? mergeRoomSeatsIntoRooms([room], seatRows)[0]
            : room
        )
      );
    },
    []
  );

  const requireAuth = useCallback(
    (message?: string): boolean => {
      if (profile) return true;
      setIsAuthGateModalOpen(true);
      if (message) {
        notify(message, 'info');
      }
      return false;
    },
    [profile, notify]
  );

  const resolvedPublicProfileUser = useMemo<UserProfile | null>(() => {
    if (!publicProfileTarget) return null;
    const { userId, fallbackName } = publicProfileTarget;
    const targetOnline = onlineUserIdsSet.has(userId);
    if (profile && profile.id === userId) {
      return { ...profile, isOnline: targetOnline };
    }
    const foundUser = safePlatformUsers.find((u) => u.id === userId);
    if (foundUser) return { ...foundUser, isOnline: targetOnline };

    const fromPost = safePosts.find((p) => p.authorId === userId);
    if (fromPost) {
      return {
        ...DEFAULT_USER_PROFILE,
        id: fromPost.authorId,
        email: '',
        fullName: fromPost.authorName,
        username: fromPost.authorUsername,
        avatarUrl: fromPost.authorAvatarUrl || ASSETS.vipAvatar,
        bio: 'PulTok yaradıcısı ✨',
        coins: 0,
        silverCoins: 0,
        withdrawableCoins: 0,
        diamonds: 0,
        followersCount: 0,
        followingCount: 0,
        likesCount: fromPost.likesCount || 0,
        isVip: false,
        isOnline: targetOnline,
        role: 'user',
        isBanned: false,
      };
    }

    const fromFriend = inboxFriends.find((f) => f.id === userId);
    if (fromFriend) {
      return {
        ...DEFAULT_USER_PROFILE,
        id: fromFriend.id,
        email: '',
        fullName: fromFriend.name,
        username: fromFriend.username,
        avatarUrl: fromFriend.avatarUrl || ASSETS.vipAvatar,
        bio: fromFriend.noteText || 'PulTok üzvü',
        coins: 0,
        silverCoins: 0,
        withdrawableCoins: 0,
        diamonds: 0,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        isVip: false,
        isOnline: targetOnline,
        role: 'user',
        isBanned: false,
      };
    }

    return {
      ...DEFAULT_USER_PROFILE,
      id: userId,
      email: '',
      fullName: fallbackName || 'İstifadəçi',
      username: userId.slice(0, 8),
      avatarUrl: ASSETS.vipAvatar,
      bio: 'PulTok üzvü',
      coins: 0,
      silverCoins: 0,
      withdrawableCoins: 0,
      diamonds: 0,
      followersCount: 0,
      followingCount: 0,
      likesCount: 0,
      isVip: false,
      isOnline: targetOnline,
      role: 'user',
      isBanned: false,
    };
  }, [
    publicProfileTarget,
    profile,
    safePlatformUsers,
    safePosts,
    inboxFriends,
    onlineUserIdsSet,
  ]);

  const awardSilverCoinsToProfile = useCallback(
    (amount: number, successMessage?: string) => {
      if (!profile || amount <= 0) return;
      const cleanAmt = Math.floor(amount);
      setProfile((prev) => {
        if (!prev) return prev;
        const nextSilver = (prev.silverCoins || 0) + cleanAmt;
        const updated: UserProfile = {
          ...prev,
          silverCoins: nextSilver,
        };
        void syncAddSilverCoins(prev.id, nextSilver);
        return updated;
      });
      setPlatformUsers((prev) =>
        prev.map((u) =>
          u.id === profile.id
            ? { ...u, silverCoins: (u.silverCoins || 0) + cleanAmt }
            : u
        )
      );
      if (successMessage) {
        notify(successMessage, 'success');
      }
    },
    [profile, notify]
  );

  // Brief session check spinner (then opens directly in PulTok Guest Mode if unauthenticated)
  if (authLoading) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#090D18] text-white flex flex-col items-center justify-center gap-3 p-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 via-rose-500 to-violet-600 flex items-center justify-center text-white font-display font-extrabold text-2xl shadow-lg animate-pulse">
          {((siteSettings?.siteName || 'PulTok').trim()[0] || 'P').toUpperCase()}
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          <span>Yüklənir...</span>
        </div>
      </div>
    );
  }

  const isGuest = !profile;
  const activeProfile: UserProfile = profile
    ? { ...profile, isOnline: onlineUserIdsSet.has(profile.id) }
    : GUEST_PROFILE;

  // Admin Panel access: strictly verified Supabase role ('owner', 'admin', or 'superadmin')
  const isAdmin =
    Boolean(profile) &&
    (activeProfile.role === 'owner' ||
      activeProfile.role === 'admin' ||
      activeProfile.role === 'superadmin');

  const showAdminToast = (message: string, type: 'error' | 'info' = 'error') => {
    setToast({ id: String(Date.now()), message, type });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const showAdminAlert = (reason: string) => {
    const sbUrl =
      (supabase as unknown as { supabaseUrl?: string } | null)?.supabaseUrl || '';
    const msg = `Admin yoxlaması: ${reason} | URL: ${sbUrl}`;
    showAdminToast(msg, 'error');
    try {
      window.alert(msg);
    } catch {
      // toast remains visible if modal dialogs are blocked
    }
  };

  const handleOpenAdminPanel = async () => {
    if (!isSupabaseConfigured || !supabase) {
      showAdminAlert('baza bağlantısı aktiv deyil');
      return;
    }
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        showAdminAlert(`RPC xətası - sessiya (${sessionError.message})`);
        return;
      }
      if (!sessionData?.session) {
        showAdminAlert('sessiya yoxdur');
        return;
      }
      const { data, error } = await supabase.rpc('is_admin');
      if (error) {
        showAdminAlert(`RPC xətası - ${error.message || 'naməlum xəta'}`);
        return;
      }
      if (data === true) {
        setIsAdminOpen(true);
      } else {
        showAdminAlert(
          data === false ? 'false' : `false (${String(data)})`
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'naməlum xəta';
      showAdminAlert(`RPC xətası - ${msg}`);
    }
  };

  // Admin Handlers (Owner is untouchable)
  const handleAdminGiveCoins = async (userId: string, amount: number) => {
    if (!isAdmin) return;
    if (isSupabaseConfigured) {
      const rpcRes = await syncAdminAddCoinsRpc(userId, amount);
      if (!rpcRes.ok) {
        notify(rpcRes.error || 'Sikkə əlavə edilə bilmədi.', 'error');
        return;
      }
      if (rpcRes.updatedProfile) {
        const refreshed = rpcRes.updatedProfile;
        setPlatformUsers((prev) => {
          const exists = prev.some((u) => u.id === refreshed.id);
          return exists
            ? prev.map((u) => (u.id === refreshed.id ? refreshed : u))
            : [refreshed, ...prev];
        });
        if (profile && profile.id === refreshed.id) {
          setProfile(refreshed);
        }
      } else {
        setPlatformUsers((prev) =>
          prev.map((u) =>
            u.id === userId
              ? { ...u, coins: Math.max(0, (u.coins || 0) + amount) }
              : u
          )
        );
        if (profile && profile.id === userId) {
          setProfile((prev) =>
            prev
              ? { ...prev, coins: Math.max(0, (prev.coins || 0) + amount) }
              : prev
          );
        }
      }
      notify(`+${amount} Qızıl Sikkə yükləndi!`, 'success');
      return;
    }

    setPlatformUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? { ...u, coins: Math.max(0, (u.coins || 0) + amount) }
          : u
      )
    );
    if (profile && profile.id === userId) {
      setProfile((prev) =>
        prev ? { ...prev, coins: Math.max(0, (prev.coins || 0) + amount) } : prev
      );
    }
    notify(`+${amount} Qızıl Sikkə yükləndi!`, 'success');
  };

  const handleAdminToggleBan = (userId: string) => {
    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (
          u.id !== userId ||
          u.role === 'owner' ||
          u.role === 'superadmin' ||
          u.email?.toLowerCase() === OWNER_EMAIL
        ) {
          return u;
        }
        const updated = { ...u, isBanned: !u.isBanned };
        void syncUpsertProfile(updated);
        return updated;
      })
    );
    notify('İstifadəçi statusu yeniləndi');
  };

  const handleAdminToggleRole = (userId: string) => {
    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (
          u.id !== userId ||
          u.role === 'owner' ||
          u.role === 'superadmin' ||
          u.email?.toLowerCase() === OWNER_EMAIL
        ) {
          return u;
        }
        const nextRole = u.role === 'admin' ? 'user' : 'admin';
        const updated: UserProfile = { ...u, role: nextRole };
        void syncUpsertProfile(updated);
        if (profile && profile.id === userId) {
          setProfile(updated);
        }
        return updated;
      })
    );
    notify('İstifadəçi adminlik statusu yeniləndi', 'success');
  };

  const handleAdminCloseVoiceRoom = (roomId: string) => {
    setVoiceRooms((prev) => prev.filter((r) => r.id !== roomId));
    void syncDeleteVoiceRoom(roomId);
    if (activeVoiceRoomId === roomId) {
      setActiveVoiceRoomId(null);
    }
    notify('Səsli otaq admin tərəfindən bağlandı', 'success');
  };

  const handleAdminCloseLiveStream = (streamId: string) => {
    setLiveStreams((prev) => prev.filter((s) => s.id !== streamId));
    void syncDeleteLiveStream(streamId);
    if (activeLiveStreamId === streamId) {
      setActiveLiveStreamId(null);
    }
    notify('Canlı yayım admin tərəfindən bağlandı', 'success');
  };

  const handleAdminUpdateUser = (
    userId: string,
    updates: { fullName: string; bio: string; coins: number }
  ) => {
    setPlatformUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const updated = { ...u, ...updates };
        void syncUpsertProfile(updated);
        return updated;
      })
    );
    if (profile && profile.id === userId) {
      const updatedSelf = { ...profile, ...updates };
      setProfile(updatedSelf);
      void syncUpsertProfile(updatedSelf);
    }
    notify('İstifadəçi məlumatları yeniləndi!', 'success');
  };

  const handleAdminDeleteUser = (userId: string) => {
    const target = platformUsers.find((u) => u.id === userId);
    if (
      !target ||
      target.role === 'owner' ||
      target.role === 'superadmin' ||
      target.email?.toLowerCase() === OWNER_EMAIL
    ) {
      return;
    }
    setPlatformUsers((prev) => prev.filter((u) => u.id !== userId));
    void syncDeleteProfile(userId);
    if (profile && profile.id === userId) {
      logoutOneSignal();
      void supabase?.auth.signOut();
      setProfile(null);
    }
    notify('İstifadəçi hesabı silindi', 'success');
  };

  const handleApprovePaymentOrder = (orderId: string) => {
    const order = paymentRequests.find((r) => r.id === orderId);
    if (!order || order.status !== 'Gözləmədə') return;

    const isUuidReceipt =
      order.sourceTable === 'payment_receipts' ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        order.id
      );

    if (isUuidReceipt && isSupabaseConfigured) {
      void (async () => {
        const rpcRes = await syncApprovePaymentReceiptRpc(order.id);
        if (!rpcRes.ok) {
          notify(rpcRes.message, 'error');
          return;
        }
        setPaymentRequests((prev) =>
          prev.map((r) =>
            r.id === orderId ? { ...r, status: 'Təsdiqləndi' } : r
          )
        );
        const refreshed = await syncFetchSingleProfile(order.userId);
        if (refreshed) {
          setPlatformUsers((prev) =>
            prev.map((u) => (u.id === refreshed.id ? refreshed : u))
          );
          if (profile && profile.id === refreshed.id) {
            setProfile(refreshed);
          }
        }
        if (order.userId) {
          void syncInsertNotification({
            userId: order.userId,
            actorId: profile?.id || order.userId,
            actorName: 'PulTok Ödəniş Mərkəzi',
            actorAvatarUrl: ASSETS.vipAvatar,
            type: 'system',
            title: 'Sikkə sifarişiniz təsdiqləndi!',
            body: `+${order.packageCoins} Qızıl Sikkə balansınıza əlavə edildi.`,
          });
        }
        notify(rpcRes.message, 'success');
      })();
      return;
    }

    const updatedOrder: PaymentReceiptRequest = {
      ...order,
      status: 'Təsdiqləndi',
    };
    setPaymentRequests((prev) =>
      prev.map((r) => (r.id === orderId ? updatedOrder : r))
    );
    void syncUpsertCoinOrder(updatedOrder);
    handleAdminGiveCoins(order.userId, order.packageCoins);
    if (order.userId) {
      void syncInsertNotification({
        userId: order.userId,
        actorId: profile?.id || order.userId,
        actorName: 'PulTok Ödəniş Mərkəzi',
        actorAvatarUrl: ASSETS.vipAvatar,
        type: 'system',
        title: 'Sikkə sifarişiniz təsdiqləndi!',
        body: `+${order.packageCoins} Qızıl Sikkə balansınıza əlavə edildi.`,
      });
    }
  };

  const handleRejectPaymentOrder = (orderId: string) => {
    const target = paymentRequests.find((r) => r.id === orderId);
    const isUuidReceipt =
      target?.sourceTable === 'payment_receipts' ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        orderId
      );

    setPaymentRequests((prev) =>
      prev.map((r) => {
        if (r.id !== orderId) return r;
        const updatedOrder: PaymentReceiptRequest = {
          ...r,
          status: 'Rədd edildi',
        };
        if (isUuidReceipt && isSupabaseConfigured) {
          void syncRejectPaymentReceipt(orderId);
        } else {
          void syncUpsertCoinOrder(updatedOrder);
        }
        return updatedOrder;
      })
    );
    notify('Ödəniş sifarişi rədd edildi');
  };

  const handleUpdateWithdrawalStatus = (
    withdrawalId: string,
    status: 'Ödənildi' | 'Rədd edildi'
  ) => {
    const wd = withdrawalRequests.find((w) => w.id === withdrawalId);
    if (!wd || wd.status !== 'Gözləmədə') return;

    const updatedReq: WithdrawalRequest = { ...wd, status };
    setWithdrawalRequests((prev) =>
      prev.map((w) => (w.id === withdrawalId ? updatedReq : w))
    );
    void syncUpsertWithdrawalRequest(updatedReq);

    if (status === 'Ödənildi') {
      let updatedTargetInList = false;
      setPlatformUsers((prev) =>
        prev.map((u) => {
          if (u.id !== wd.userId) return u;
          updatedTargetInList = true;
          const nextWdCoins = Math.max(
            0,
            (u.withdrawableCoins || 0) - wd.amountCoins
          );
          const currentAzn =
            u.withdrawableAzn !== undefined
              ? u.withdrawableAzn
              : (u.withdrawableCoins || 0) / COINS_PER_AZN;
          const nextWdAzn = Number(Math.max(0, currentAzn - wd.amountAzn).toFixed(2));
          const updatedUser: UserProfile = {
            ...u,
            withdrawableCoins: nextWdCoins,
            withdrawableAzn: nextWdAzn,
          };
          void syncUpsertProfile(updatedUser);
          return updatedUser;
        })
      );

      if (profile && wd.userId === profile.id) {
        const nextWdCoins = Math.max(
          0,
          (profile.withdrawableCoins || 0) - wd.amountCoins
        );
        const currentAzn =
          profile.withdrawableAzn !== undefined
            ? profile.withdrawableAzn
            : (profile.withdrawableCoins || 0) / COINS_PER_AZN;
        const nextWdAzn = Number(Math.max(0, currentAzn - wd.amountAzn).toFixed(2));
        const updatedSelf: UserProfile = {
          ...profile,
          withdrawableCoins: nextWdCoins,
          withdrawableAzn: nextWdAzn,
        };
        setProfile(updatedSelf);
        void syncUpsertProfile(updatedSelf);
      } else if (!updatedTargetInList && isSupabaseConfigured) {
        void syncFetchSingleProfile(wd.userId).then((fetched) => {
          if (!fetched) return;
          const nextWdCoins = Math.max(
            0,
            (fetched.withdrawableCoins || 0) - wd.amountCoins
          );
          const currentAzn =
            fetched.withdrawableAzn !== undefined
              ? fetched.withdrawableAzn
              : (fetched.withdrawableCoins || 0) / COINS_PER_AZN;
          const nextWdAzn = Number(Math.max(0, currentAzn - wd.amountAzn).toFixed(2));
          void syncUpsertProfile({
            ...fetched,
            withdrawableCoins: nextWdCoins,
            withdrawableAzn: nextWdAzn,
          });
        });
      }

      if (wd.userId) {
        void syncInsertNotification({
          userId: wd.userId,
          actorId: profile?.id || wd.userId,
          actorName: 'PulTok Çıxarış Mərkəzi',
          actorAvatarUrl: ASSETS.vipAvatar,
          type: 'system',
          title: 'Çıxarış sorğunuz ödənildi!',
          body: `${wd.amountAzn.toFixed(2)} AZN məbləğində çıxarışınız təsdiqləndi və balansınızdan çıxıldı.`,
        });
      }
    }

    notify(
      status === 'Ödənildi'
        ? 'Çıxarış ödənildi və istifadəçinin balansından çıxıldı!'
        : 'Çıxarış sorğusu rədd edildi',
      status === 'Ödənildi' ? 'success' : 'info'
    );
  };

  const handleUpdatePaymentSettings = (updates: PaymentSettingsConfig) => {
    setPaymentSettings(updates);
    if (isSupabaseConfigured) {
      void syncUpsertAppSettings({
        ...updates,
        adSenseClientId: integrationsConfig.adSenseClientId,
      }).then((res) => {
        if (!res.ok && res.error) {
          notify(`Ayarlar bazaya yazılmadı: ${res.error}`, 'error');
        }
      });
    }
    notify('Sayt, ödəniş və Telegram ayarları yadda saxlanıldı!', 'success');
  };

  const handleResolvePostReport = (reportId: string) => {
    setPostReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Həll edildi' } : r))
    );
    notify('Şikayət həll edildi', 'success');
  };

  const handleResolveUserReport = (reportId: string) => {
    setUserReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Həll edildi' } : r))
    );
    void syncResolveUserReport(reportId);
    notify('İstifadəçi şikayəti həll edildi', 'success');
  };

  const handleBanReportedUser = (userId: string, reportId: string) => {
    if (!isAdmin) return;
    const target = platformUsers.find((u) => u.id === userId);
    if (
      target &&
      (target.role === 'owner' ||
        target.role === 'superadmin' ||
        target.email?.toLowerCase() === OWNER_EMAIL)
    ) {
      notify('Owner hesabı banlana bilməz.', 'error');
      return;
    }

    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, isBanned: true } : u))
    );
    void syncBanUserProfile(userId);
    setUserReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Həll edildi' } : r))
    );
    void syncResolveUserReport(reportId);
    notify('İstifadəçi banlandı və şikayət bağlandı.', 'success');
  };

  const handleToggleBlockUser = async (
    targetUserId: string,
    targetUserName?: string
  ) => {
    if (!requireAuth('Bloklamaq üçün daxil olun') || !profile) return;
    if (!targetUserId || targetUserId === profile.id) return;

    const currentlyBlocked = blockedByMeIds.includes(targetUserId);
    if (currentlyBlocked) {
      setBlockedByMeIds((prev) => prev.filter((id) => id !== targetUserId));
      await syncUnblockUser(profile.id, targetUserId);
      notify(
        `${targetUserName || 'İstifadəçi'} blokdan çıxarıldı.`,
        'info'
      );
    } else {
      setBlockedByMeIds((prev) =>
        prev.includes(targetUserId) ? prev : [...prev, targetUserId]
      );
      await syncBlockUser(profile.id, targetUserId);
      if (incomingCall?.callerId === targetUserId) {
        setIncomingCall(null);
      }
      notify(
        `${targetUserName || 'İstifadəçi'} bloklandı. Artıq sizə yaza, zəng edə və hədiyyə göndərə bilməz.`,
        'success'
      );
    }
  };

  const handleReportUser = async (payload: {
    reportedUserId: string;
    reportedUserName: string;
    reportedUserUsername?: string;
    reason: string;
    details?: string;
  }) => {
    if (!requireAuth('Şikayət etmək üçün daxil olun') || !profile) return;
    if (!payload.reportedUserId || payload.reportedUserId === profile.id) return;

    const createdReport = await syncCreateUserReport({
      reporterId: profile.id,
      reporterName: profile.fullName,
      reportedUserId: payload.reportedUserId,
      reportedUserName: payload.reportedUserName,
      reportedUserUsername: payload.reportedUserUsername,
      reason: payload.reason,
      details: payload.details,
    });
    setUserReports((prev) => [createdReport, ...prev]);
    notify(
      `${payload.reportedUserName} barədə şikayətiniz Admin Panelinə göndərildi.`,
      'success'
    );
  };

  const handleReplySupportMessage = (msgId: string) => {
    setSupportMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, status: 'Cavablandı' } : m))
    );
    notify('Dəstək mesajı cavablandı kimi işarələndi', 'success');
  };

  const handleAddYouTubeTask = (payload: {
    title: string;
    url: string;
    channelHandle?: string;
    rewardCoins: number;
  }) => {
    setYoutubeTasks((prev) => [
      { id: `yt_${Date.now()}`, ...payload, active: true },
      ...prev,
    ]);
    notify('YouTube kanal/video əlavə edildi', 'success');
  };

  const handleDeleteYouTubeTask = (taskId: string) => {
    setYoutubeTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const handleAddAffiliateProduct = (payload: {
    title: string;
    url: string;
    commissionLabel: string;
  }) => {
    setAffiliateProducts((prev) => [
      { id: `aff_${Date.now()}`, ...payload },
      ...prev,
    ]);
    notify('Affiliate məhsul əlavə edildi', 'success');
  };

  const handleDeleteAffiliateProduct = (id: string) => {
    setAffiliateProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdateIntegrationsConfig = (
    updates: PlatformIntegrationsConfig
  ) => {
    const normalized: PlatformIntegrationsConfig = {
      ...updates,
      adSenseEnabled: Boolean(updates.adSenseClientId.trim()),
    };
    setIntegrationsConfig(normalized);
    if (isSupabaseConfigured) {
      void syncUpsertAppSettings({
        ...paymentSettings,
        adSenseClientId: normalized.adSenseClientId,
      });
    }
    notify('İnteqrasiya ayarları yadda saxlanıldı!', 'success');
  };

  const handleSendAnnouncement = (message: string) => {
    setSiteSettings((prev) => ({ ...prev, announcementBanner: message }));
    setNotifications((prev) => [
      {
        id: `notif_${Date.now()}`,
        type: 'system',
        title: 'Admin Elanı',
        body: message,
        timeLabel: 'İndi',
        unread: true,
      },
      ...prev,
    ]);
    notify('Elan bütün istifadəçilərə göndərildi!', 'success');
  };

  const handleAdminUpdateVoiceRoom = (
    roomId: string,
    updates: { title: string; category: string }
  ) => {
    setVoiceRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const updated = { ...r, ...updates };
        void syncUpsertVoiceRoom(updated);
        return updated;
      })
    );
    notify('Səsli otaq yeniləndi', 'success');
  };

  const handleAdminUpdateLiveStream = (
    streamId: string,
    updates: { title: string }
  ) => {
    setLiveStreams((prev) =>
      prev.map((s) => {
        if (s.id !== streamId) return s;
        const updated = { ...s, ...updates };
        void syncUpsertLiveStream(updated);
        return updated;
      })
    );
    notify('Canlı yayım yeniləndi', 'success');
  };

  const handleAdminUpdatePost = (
    postId: string,
    updates: { caption: string }
  ) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const updated = { ...p, ...updates };
        void syncUpsertPost(updated);
        return updated;
      })
    );
    notify('Post yeniləndi', 'success');
  };

  const handleAdminDeletePost = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    void syncDeletePost(postId);
    notify('Post silindi', 'success');
  };

  const handleAdminUpdateGift = (
    giftId: string,
    updates: { name: string; emoji: string; cost: number }
  ) => {
    setGiftCatalog((prev) =>
      prev.map((g) => (g.id === giftId ? { ...g, ...updates } : g))
    );
    notify('Hədiyyə qiyməti/adı yeniləndi', 'success');
  };

  const handleAdminAddGift = (payload: {
    name: string;
    emoji: string;
    cost: number;
    category: GiftCategory;
  }) => {
    const categoryLabel =
      payload.category === 'daily'
        ? 'Gündəlik'
        : payload.category === 'luxury'
        ? 'Lüks'
        : 'Əfsanəvi';
    const newGift: GiftDefinition = {
      id: `gift_${Date.now()}`,
      order: giftCatalog.length + 1,
      name: payload.name,
      emoji: payload.emoji,
      cost: payload.cost,
      category: payload.category,
      categoryLabel,
    };
    setGiftCatalog((prev) => [...prev, newGift]);
    notify('Yeni hədiyyə əlavə edildi!', 'success');
  };

  const handleAdminUpdateCoinPackage = (
    packageId: string,
    updates: { coins: number; aznPrice: number }
  ) => {
    setCoinPackages((prev) =>
      prev.map((pkg) => (pkg.id === packageId ? { ...pkg, ...updates } : pkg))
    );
    notify('Sikkə paketi yeniləndi!', 'success');
  };

  const handleAdminUpdateSiteSettings = (updates: SiteSettings) => {
    setSiteSettings(updates);
    notify('Sayt ayarları yadda saxlanıldı!', 'success');
  };

  // Section 1: Home Feed Handlers
  const handleToggleLike = (postId: string) => {
    if (!requireAuth('Bəyənmək üçün hesabınıza daxil olun') || !profile) return;
    const targetPost = posts.find((p) => p.id === postId);
    const willLike = targetPost ? !targetPost.isLiked : false;

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.isLiked;
        const existingLikedBy = post.likedByIds || [];
        const nextLikedBy = nextLiked
          ? Array.from(new Set([...existingLikedBy, profile.id]))
          : existingLikedBy.filter((id) => id !== profile.id);
        const updated: FeedPost = {
          ...post,
          isLiked: nextLiked,
          likedByIds: nextLikedBy,
          likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
        };
        void syncUpsertPost(updated);
        return updated;
      })
    );

    if (willLike && targetPost && targetPost.authorId !== profile.id) {
      void syncInsertNotification({
        userId: targetPost.authorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'like',
        title: `${profile.fullName} paylaşımını bəyəndi`,
        body: targetPost.caption.slice(0, 80) || 'Yeni bəyənmə',
        postId: targetPost.id,
      });
    }
  };

  const handleToggleBookmark = (postId: string) => {
    if (!requireAuth('Əlfəcinə əlavə etmək üçün daxil olun') || !profile) return;
    const targetPost = posts.find((p) => p.id === postId);
    const nextBookmarked = targetPost ? !targetPost.isBookmarked : true;

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const updated: FeedPost = {
          ...post,
          isBookmarked: nextBookmarked,
          bookmarksCount: Math.max(
            0,
            post.bookmarksCount + (nextBookmarked ? 1 : -1)
          ),
        };
        void syncUpsertPost(updated);
        return updated;
      })
    );
    void syncToggleBookmarkRow(profile.id, postId, nextBookmarked);
    if (nextBookmarked && targetPost && targetPost.authorId !== profile.id) {
      void syncInsertNotification({
        userId: targetPost.authorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'bookmark',
        title: `${profile.fullName} paylaşımını yadda saxladı`,
        body: targetPost.caption.slice(0, 80) || 'Əlfəcinlərə əlavə etdi',
        postId: targetPost.id,
      });
    }
    notify(
      nextBookmarked ? 'Əlfəcinlərə əlavə edildi' : 'Əlfəcindən çıxarıldı',
      'success'
    );
  };

  const handleAddComment = (
    postId: string,
    text: string,
    extras?: { audioUrl?: string; gifUrl?: string; audioDurationSec?: number }
  ): boolean => {
    if (!requireAuth('Şərh yazmaq üçün daxil olun') || !profile) return false;
    const hasMedia = Boolean(extras?.audioUrl || extras?.gifUrl);
    const cleaned = hasMedia
      ? sanitizeText(text || (extras?.audioUrl ? 'Səsli şərh' : 'GIF'), 500)
      : validateAndModerateText(text, 'Şərh', 'add_comment');
    if (!cleaned) return false;

    const safeAudioUrl = extras?.audioUrl ? sanitizeSafeUrl(extras.audioUrl) : undefined;
    const safeGifUrl = extras?.gifUrl ? sanitizeSafeUrl(extras.gifUrl) : undefined;

    const targetPost = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const updated: FeedPost = {
          ...post,
          commentsCount: post.commentsCount + 1,
          comments: [
            ...post.comments,
            {
              id: `c_${Date.now()}`,
              authorName: profile.fullName,
              authorUsername: profile.username,
              authorAvatarUrl: profile.avatarUrl,
              text: cleaned,
              audioUrl: safeAudioUrl || undefined,
              gifUrl: safeGifUrl || undefined,
              audioDurationSec: extras?.audioDurationSec,
              createdAt: 'İndi',
            },
          ],
        };
        void syncUpsertPost(updated);
        return updated;
      })
    );

    if (targetPost && targetPost.authorId !== profile.id) {
      void syncInsertNotification({
        userId: targetPost.authorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'comment',
        title: `${profile.fullName} paylaşımına şərh yazdı`,
        body: safeAudioUrl
          ? '🎤 Səsli şərh göndərdi'
          : safeGifUrl
          ? '🖼️ GIF göndərdi'
          : cleaned.slice(0, 100),
        postId: targetPost.id,
      });
    }
    return true;
  };

  const handleReportPost = (post: FeedPost, reason: string) => {
    if (!requireAuth('Şikayət etmək üçün daxil olun') || !profile) return;

    const existing = postReportsMap[post.id] || { count: 0, reporterIds: [] };
    if (existing.reporterIds.includes(profile.id)) {
      notify('Bu paylaşım barədə artıq şikayət göndərmisiniz.', 'info');
      return;
    }

    const nextCount = existing.count + 1;
    const nextRecord: StoredPostReportRecord = {
      count: nextCount,
      reporterIds: [...existing.reporterIds, profile.id],
    };
    const updatedMap = { ...postReportsMap, [post.id]: nextRecord };
    setPostReportsMap(updatedMap);
    savePostReportsMap(updatedMap);

    setPostReports((prev) => [
      {
        id: `rep_${Date.now()}`,
        postId: post.id,
        postCaption:
          sanitizeText(post.caption || `@${post.authorUsername}`, 120) ||
          `@${post.authorUsername}`,
        reporterName: profile.fullName,
        reason: sanitizeText(reason, 200),
        status: nextCount >= 3 ? 'Həll edildi' : 'Açıq',
        createdAt: 'İndi',
      },
      ...prev,
    ]);

    if (nextCount >= 3) {
      notify('Bu paylaşım 3 şikayət aldığı üçün avtomatik gizlədildi!', 'error');
    } else {
      notify(`Şikayət qeydə alındı (${nextCount}/3).`, 'success');
    }
  };

  const handleSharePost = (postId: string) => {
    const targetPost = posts.find((p) => p.id === postId);
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const updated = { ...p, sharesCount: p.sharesCount + 1 };
        void syncUpsertPost(updated);
        return updated;
      })
    );
    if (profile && targetPost && targetPost.authorId !== profile.id) {
      void syncInsertNotification({
        userId: targetPost.authorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'share',
        title: `${profile.fullName} paylaşımını paylaşdı`,
        body: targetPost.caption.slice(0, 80) || 'Paylaşım linkini paylaşdı',
        postId: targetPost.id,
      });
    }
    const shareUrl = `${window.location.origin}/?post=${postId}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    notify('Paylaşım linki kopyalandı!', 'success');
  };

  const handleSharePostToFriend = (post: FeedPost, friendId: string) => {
    if (!requireAuth('Dosta göndərmək üçün daxil olun') || !profile) return;
    const friend = inboxFriends.find((f) => f.id === friendId);
    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const shareMsg: DirectChatMessage = {
      id: `dm_share_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: profile.id,
      text: post.caption || `${post.authorName} paylaşımı`,
      mediaType: 'post_share',
      mediaUrl: post.mediaUrl,
      sharedPostId: post.id,
      sharedPostPreview: {
        caption: post.caption || 'PulTok paylaşımı',
        authorName: post.authorName,
        mediaUrl: post.mediaUrl,
        mediaType: post.mediaType,
      },
      createdAt: nowTime,
      isRead: false,
    };

    setThreads((prev) => {
      const exists = prev.some((t) => t.friendId === friendId);
      if (!exists) {
        return [...prev, { friendId, unreadCount: 0, messages: [shareMsg] }];
      }
      return prev.map((t) =>
        t.friendId === friendId
          ? { ...t, messages: [...t.messages, shareMsg] }
          : t
      );
    });
    void syncInsertDmMessage(shareMsg, friendId, {
      name: profile.fullName,
      avatarUrl: profile.avatarUrl,
    });
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== post.id) return p;
        const updated = { ...p, sharesCount: p.sharesCount + 1 };
        void syncUpsertPost(updated);
        return updated;
      })
    );
    if (post.authorId !== profile.id) {
      void syncInsertNotification({
        userId: post.authorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'share',
        title: `${profile.fullName} paylaşımını paylaşdı`,
        body: `${friend?.name || 'Bir dostu'} ilə paylaşdı`,
        postId: post.id,
      });
    }
    notify(
      `${friend?.name || 'Dostunuza'} paylaşım göndərildi!`,
      'success'
    );
  };

  const handleToggleFollow = (authorId: string, authorName: string) => {
    if (!requireAuth('İzləmək üçün hesabınıza daxil olun') || !profile) return;
    if (authorId === profile.id) return;
    const isCurrentlyFollowing = followingIds.includes(authorId);
    const shouldFollow = !isCurrentlyFollowing;
    setFollowingIds((prev) =>
      shouldFollow
        ? Array.from(new Set([...prev, authorId]))
        : prev.filter((id) => id !== authorId)
    );

    const updatedSelf = {
      ...profile,
      followingCount: Math.max(
        0,
        profile.followingCount + (shouldFollow ? 1 : -1)
      ),
    };
    setProfile(updatedSelf);
    void syncUpsertProfile(updatedSelf);
    void syncToggleFollowRow(profile.id, authorId, shouldFollow);

    if (shouldFollow) {
      void syncInsertNotification({
        userId: authorId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'follow',
        title: `${profile.fullName} səni izləməyə başladı`,
        body: `@${profile.username} səni izləyir`,
      });
    }

    notify(
      shouldFollow ? `${authorName} izlənilir` : `${authorName} izləmədən çıxarıldı`,
      'success'
    );
  };

  // Story / Note Sync Handler (text, image, or video)
  const handleUpdateMyStory = (payload: {
    noteText: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
  }): boolean => {
    if (!requireAuth('Hekayə paylaşmaq üçün daxil olun') || !profile) return false;

    const activeOwnStoriesCount = safeStories.filter(
      (s) => s.userId === profile.id && isWithinLast24Hours(s.createdAt)
    ).length;
    const quota = canPublishWithinDailyQuota(
      profile.id,
      'story',
      activeOwnStoriesCount
    );
    if (!quota.allowed) {
      notify(
        quota.reason ||
          'Gündəlik limit dolub: 24 saat ərzində maksimum 5 hekayə (status) paylaşa bilərsiniz.',
        'error'
      );
      return false;
    }

    const cleanedNote = validateAndModerateText(
      payload.noteText || '',
      'Hekayə mətni',
      'story_update'
    );
    if (cleanedNote === null) return false;

    const story: StoryItem = {
      id: `story_${profile.id}_${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
      noteText: cleanedNote,
      mediaUrl: sanitizeSafeUrl(payload.mediaUrl) || undefined,
      mediaType: payload.mediaType,
      isOnline: onlineUserIdsSet.has(profile.id),
      createdAt: new Date().toISOString(),
    };
    setStories((prev) => [
      story,
      ...(Array.isArray(prev)
        ? prev.filter((s) => isWithinLast24Hours(s.createdAt))
        : []),
    ]);
    recordDailyPublishQuota(profile.id, 'story');
    void syncUpsertStory(story);
    notify('Hekayəniz paylaşıldı!', 'success');
    return true;
  };

  const handleUpdateAvatar = (avatarUrl: string) => {
    if (!profile) return;
    const updatedSelf: UserProfile = { ...profile, avatarUrl };
    setProfile(updatedSelf);
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === profile.id ? updatedSelf : u))
    );
    void syncUpsertProfile(updatedSelf);
    notify('Profil şəkli yeniləndi!', 'success');
  };

  const handleUpdateProfileExtras = (updates: {
    bio?: string;
    coverUrl?: string;
    socialLinks?: ProfileSocialLinks;
  }) => {
    if (!profile) return;
    let cleanedBio = profile.bio;
    if (updates.bio !== undefined) {
      if (updates.bio.trim()) {
        const moderated = validateAndModerateText(updates.bio, 'Bio', 'profile_bio');
        if (!moderated) return;
        cleanedBio = moderated;
      } else {
        cleanedBio = '';
      }
    }
    const updatedSelf: UserProfile = {
      ...profile,
      bio: cleanedBio,
      coverUrl:
        updates.coverUrl !== undefined
          ? sanitizeSafeUrl(updates.coverUrl) || profile.coverUrl
          : profile.coverUrl,
      socialLinks:
        updates.socialLinks !== undefined
          ? updates.socialLinks
          : profile.socialLinks,
    };
    setProfile(updatedSelf);
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === profile.id ? updatedSelf : u))
    );
    void syncUpdateProfileExtras(profile.id, {
      bio: updates.bio !== undefined ? cleanedBio : undefined,
      coverUrl: updates.coverUrl,
      socialLinks: updates.socialLinks,
    });
  };

  const handleSendProfileGift = async (
    targetUser: UserProfile,
    gift: GiftDefinition,
    currency: GiftCurrencyType = 'gold'
  ): Promise<boolean> => {
    if (!requireAuth('Hədiyyə göndərmək üçün daxil olun') || !profile) return false;
    const ok = await executeSecureGiftTransfer(
      gift,
      targetUser.id,
      targetUser.fullName,
      'VIP Profil',
      currency
    );
    if (!ok) return false;

    const coinLabel = currency === 'silver' ? 'Gümüş Sikkə' : 'Qızıl Sikkə';
    if (targetUser.id !== profile.id) {
      void syncInsertNotification({
        userId: targetUser.id,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'gift',
        title: `${profile.fullName} sənə hədiyyə göndərdi`,
        body: `${gift.emoji} ${gift.name} (${gift.cost} ${coinLabel}) · VIP Profil`,
      });
    }
    notify(`${targetUser.fullName} üçün ${gift.name} göndərildi!`, 'success');
    return true;
  };

  // Section 2: Voice Room Handlers (Read-Merge-Write against Supabase so concurrent real users never overwrite each other)
  const syncRoomSeatsAtomically = (
    roomId: string,
    transformRoom: (room: VoiceRoom) => VoiceRoom
  ) => {
    setVoiceRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return transformRoom(room);
      })
    );
  };

  const handleSitInSeat = (roomId: string, seatNumber: number) => {
    if (!requireAuth('Mikrofon yerinə oturmaq üçün daxil olun') || !profile) return;
    const seatIndex = seatNumber - 1; // 0 to 9
    const currentRoom = voiceRooms.find((r) => r.id === roomId);
    if (!currentRoom) return;

    const targetSeat = currentRoom.seats.find((s) => s.seatNumber === seatNumber);
    if (
      targetSeat &&
      targetSeat.occupantId &&
      targetSeat.occupantId !== profile.id
    ) {
      notify('Bu oturacaq artıq məşğuldur.', 'error');
      return;
    }

    // Clear any previous seat occupied by user in this room first
    const prevSeat = currentRoom.seats.find(
      (s) => s.occupantId === profile.id
    );
    if (prevSeat && prevSeat.seatNumber !== seatNumber) {
      void syncDeleteRoomSeat(`${roomId}:${prevSeat.seatNumber - 1}`);
    }

    const isMuted = false;
    const isCameraOn = false;

    // Upsert to Supabase room_seats table
    void syncUpsertRoomSeat({
      id: `${roomId}:${seatIndex}`,
      room_id: roomId,
      seat_index: seatIndex,
      user_id: profile.id,
      user_name: profile.fullName,
      user_avatar: profile.avatarUrl || '',
      is_muted: isMuted,
      is_camera_on: isCameraOn,
    });

    syncRoomSeatsAtomically(roomId, (room) => {
      const seats = room.seats.map((seat) => {
        if (seat.occupantId === profile.id && seat.seatNumber !== seatNumber) {
          return {
            seatNumber: seat.seatNumber,
            isMuted: true,
            isCameraOn: false,
            isHost: false,
          };
        }
        if (seat.seatNumber === seatNumber) {
          return {
            seatNumber,
            occupantId: profile.id,
            occupantName: profile.fullName,
            occupantAvatarUrl: profile.avatarUrl,
            isMuted,
            isCameraOn,
            isHost: room.ownerId === profile.id,
          };
        }
        return seat;
      });
      const occupiedCount = seats.filter((s) => Boolean(s.occupantId)).length;
      return {
        ...room,
        participantCount: occupiedCount,
        seats,
      };
    });
    notify(`${seatNumber}-ci mikrofon yerinə oturdunuz`, 'success');
  };

  const handleLeaveSeat = (roomId: string) => {
    if (!profile) return;
    const currentRoom = voiceRooms.find((r) => r.id === roomId);
    if (currentRoom) {
      const myOccupiedSeat = currentRoom.seats.find(
        (s) => s.occupantId === profile.id
      );
      if (myOccupiedSeat) {
        void syncDeleteRoomSeat(`${roomId}:${myOccupiedSeat.seatNumber - 1}`);
      }
    }

    syncRoomSeatsAtomically(roomId, (room) => {
      const seats = room.seats.map((seat) =>
        seat.occupantId === profile.id
          ? {
              seatNumber: seat.seatNumber,
              isMuted: true,
              isCameraOn: false,
              isHost: false,
            }
          : seat
      );
      const occupiedCount = seats.filter((s) => Boolean(s.occupantId)).length;
      return {
        ...room,
        participantCount: occupiedCount,
        seats,
      };
    });
    notify('Oturacaqdan qalxdınız');
  };

  const handleToggleSeatMute = (roomId: string) => {
    if (!profile) return;
    const currentRoom = voiceRooms.find((r) => r.id === roomId);
    if (!currentRoom) return;
    const mySeat = currentRoom.seats.find((s) => s.occupantId === profile.id);
    if (!mySeat) return;

    const nextMuted = !mySeat.isMuted;
    const seatIndex = mySeat.seatNumber - 1;

    void syncUpsertRoomSeat({
      id: `${roomId}:${seatIndex}`,
      room_id: roomId,
      seat_index: seatIndex,
      user_id: profile.id,
      user_name: profile.fullName,
      user_avatar: profile.avatarUrl || '',
      is_muted: nextMuted,
      is_camera_on: Boolean(mySeat.isCameraOn),
    });

    syncRoomSeatsAtomically(roomId, (room) => ({
      ...room,
      seats: room.seats.map((seat) =>
        seat.occupantId === profile.id
          ? { ...seat, isMuted: nextMuted }
          : seat
      ),
    }));
  };

  const handleToggleSeatCamera = (roomId: string, isCameraOn: boolean) => {
    if (!profile) return;
    const currentRoom = voiceRooms.find((r) => r.id === roomId);
    if (!currentRoom) return;
    const mySeat = currentRoom.seats.find((s) => s.occupantId === profile.id);
    if (!mySeat) return;

    const seatIndex = mySeat.seatNumber - 1;

    void syncUpsertRoomSeat({
      id: `${roomId}:${seatIndex}`,
      room_id: roomId,
      seat_index: seatIndex,
      user_id: profile.id,
      user_name: profile.fullName,
      user_avatar: profile.avatarUrl || '',
      is_muted: Boolean(mySeat.isMuted),
      is_camera_on: isCameraOn,
    });

    syncRoomSeatsAtomically(roomId, (room) => ({
      ...room,
      seats: room.seats.map((seat) =>
        seat.occupantId === profile.id ? { ...seat, isCameraOn } : seat
      ),
    }));
  };

  const handleSendVoiceRoomMessage = (roomId: string, text: string): boolean => {
    if (!requireAuth('Otaq çatında yazmaq üçün daxil olun') || !profile) return false;
    const cleaned = validateAndModerateText(text, 'Otaq mesajı', 'voice_chat');
    if (!cleaned) return false;

    const currentRoom = voiceRooms.find((r) => r.id === roomId);
    const newMsg = {
      id: `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderName: profile.fullName,
      senderAvatarUrl: profile.avatarUrl,
      text: cleaned,
      type: 'chat' as const,
      createdAt: 'İndi',
    };
    syncRoomSeatsAtomically(roomId, (room) => ({
      ...room,
      messages: [...room.messages.slice(-59), newMsg],
    }));
    void syncAppendVoiceRoomMessage(roomId, newMsg, currentRoom);
    return true;
  };

  const handleUpdateVoiceRoomSettings = (
    roomId: string,
    updates: {
      theme?: VoiceRoomTheme;
      musicUrl?: string;
      musicTitle?: string;
    }
  ) => {
    if (!profile) return;
    const room = voiceRooms.find((r) => r.id === roomId);
    if (!room || room.ownerId !== profile.id) return;

    syncRoomSeatsAtomically(roomId, (r) => ({
      ...r,
      theme: updates.theme ?? r.theme,
      musicUrl:
        updates.musicUrl !== undefined ? updates.musicUrl || undefined : r.musicUrl,
      musicTitle:
        updates.musicTitle !== undefined
          ? updates.musicTitle || undefined
          : r.musicTitle,
    }));

    void syncUpdateLiveRoomSettings(roomId, {
      room_theme: updates.theme,
      music_url: updates.musicUrl,
      music_title: updates.musicTitle,
    });
  };

  const handleUpdateVoiceRoomPkState = (
    roomId: string,
    pkState: PkBattleState | null
  ) => {
    syncRoomSeatsAtomically(roomId, (r) => ({
      ...r,
      pkState: pkState || undefined,
    }));
    void syncUpdateLiveRoomPkState(roomId, pkState);
  };

  const handleUpdateLiveStreamPkState = (
    streamId: string,
    pkState: PkBattleState | null
  ) => {
    setLiveStreams((prev) =>
      prev.map((s) =>
        s.id === streamId ? { ...s, pkState: pkState || undefined } : s
      )
    );
    void syncUpdateLiveRoomPkState(streamId, pkState);
  };

  const handleSendVoiceRoomGift = async (
    roomId: string,
    gift: GiftDefinition,
    recipientOverride?: { userId?: string; userName: string },
    currency: GiftCurrencyType = 'gold'
  ): Promise<boolean> => {
    if (!requireAuth('Hədiyyə göndərmək üçün daxil olun') || !profile) return false;
    const room = voiceRooms.find((r) => r.id === roomId);
    if (!room) return false;
    const targetName = recipientOverride?.userName || room.ownerName;
    const targetUserId = recipientOverride?.userId || room.ownerId || profile.id;

    const ok = await executeSecureGiftTransfer(
      gift,
      targetUserId,
      targetName,
      room.title,
      currency
    );
    if (!ok) return false;

    const coinLabel = currency === 'silver' ? 'Gümüş Sikkə' : 'Qızıl Sikkə';
    const giftId = `rg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const giftText = `${profile.fullName} ➡️ ${targetName} üçün ${gift.name} göndərdi!`;
    const newGiftMsg = {
      id: giftId,
      senderName: profile.fullName,
      senderAvatarUrl: profile.avatarUrl,
      text: giftText,
      type: 'gift' as const,
      giftEmoji: gift.emoji,
      createdAt: 'İndi',
    };
    syncRoomSeatsAtomically(roomId, (r) => ({
      ...r,
      messages: [...r.messages.slice(-59), newGiftMsg],
    }));
    void syncAppendVoiceRoomMessage(roomId, newGiftMsg, room);
    void syncInsertRoomMessage({
      id: giftId,
      room_id: roomId,
      sender_id: profile.id,
      sender_name: profile.fullName,
      sender_avatar: profile.avatarUrl,
      msg_type: 'gift',
      gift_emoji: gift.emoji,
      text: giftText,
    });
    if (targetUserId && targetUserId !== profile.id) {
      void syncInsertNotification({
        userId: targetUserId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'gift',
        title: `${profile.fullName} sənə hədiyyə göndərdi`,
        body: `${gift.emoji} ${gift.name} (${gift.cost} ${coinLabel}) · ${room.title}`,
      });
    }
    return true;
  };

  const handleClaimTreasureChest = () => {
    if (!requireAuth('Sürpriz sandığı açmaq üçün daxil olun') || !profile) return;
    awardSilverCoinsToProfile(
      20,
      '+20 Gümüş Sikkə sürpriz sandıqdan balansınıza əlavə edildi!'
    );
  };

  const handleHostToggleSeatMute = (
    roomId: string,
    seatNumber: number,
    mute: boolean
  ) => {
    if (!profile) return;
    const room = voiceRooms.find((r) => r.id === roomId);
    if (!room || room.ownerId !== profile.id) return;
    const targetSeat = room.seats.find((s) => s.seatNumber === seatNumber);
    if (!targetSeat?.occupantId) return;

    const seatIndex = seatNumber - 1;
    void syncUpsertRoomSeat({
      id: `${roomId}:${seatIndex}`,
      room_id: roomId,
      seat_index: seatIndex,
      user_id: targetSeat.occupantId,
      user_name: targetSeat.occupantName || 'İstifadəçi',
      user_avatar: targetSeat.occupantAvatarUrl || '',
      is_muted: mute,
      is_camera_on: Boolean(targetSeat.isCameraOn),
    });

    syncRoomSeatsAtomically(roomId, (r) => ({
      ...r,
      seats: r.seats.map((seat) =>
        seat.seatNumber === seatNumber ? { ...seat, isMuted: mute } : seat
      ),
    }));
    notify(
      mute
        ? `${targetSeat.occupantName || 'İstifadəçi'} mikrofonu bağlandı`
        : `${targetSeat.occupantName || 'İstifadəçi'} mikrofonu açıldı`
    );
  };

  const handleHostKickUser = (
    roomId: string,
    seatNumber: number,
    userId: string,
    userName: string
  ) => {
    if (!profile) return;
    const room = voiceRooms.find((r) => r.id === roomId);
    if (!room || room.ownerId !== profile.id) return;

    void syncDeleteRoomSeat(`${roomId}:${seatNumber - 1}`);
    syncRoomSeatsAtomically(roomId, (r) => {
      const nextSeats = r.seats.map((seat) =>
        seat.seatNumber === seatNumber || seat.occupantId === userId
          ? {
              seatNumber: seat.seatNumber,
              isMuted: true,
              isCameraOn: false,
              isHost: false,
            }
          : seat
      );
      const kickMsg = {
        id: `kick_${Date.now()}`,
        senderName: 'Sistem',
        text: `🚫 ${userName} otaq sahibi tərəfindən otaqdan çıxarıldı.`,
        type: 'system' as const,
        createdAt: 'İndi',
      };
      return {
        ...r,
        participantCount: nextSeats.filter((s) => Boolean(s.occupantId)).length,
        seats: nextSeats,
        messages: [...r.messages.slice(-59), kickMsg],
      };
    });

    void syncInsertRoomMessage({
      id: `kick_sig_${Date.now()}`,
      room_id: roomId,
      sender_id: profile.id,
      sender_name: profile.fullName,
      msg_type: 'system',
      text: `__KICK__:${userId}`,
    });
    notify(`${userName} otaqdan çıxarıldı`, 'info');
  };

  const handleHostReportOrBlockUser = (
    roomId: string,
    userId: string,
    userName: string,
    action: 'report' | 'block'
  ) => {
    if (!profile) return;
    const room = voiceRooms.find((r) => r.id === roomId);
    if (!room || room.ownerId !== profile.id) return;

    const newReport: PostReportItem = {
      id: `rep_room_${Date.now()}`,
      postId: roomId,
      postCaption: `Səsli Otaq (${room.title}) · İstifadəçi: ${userName} (${userId})`,
      reason:
        action === 'block'
          ? 'Otaq sahibi tərəfindən bloklandı'
          : 'Otaq sahibi tərəfindən şikayət edildi',
      reporterName: profile.fullName,
      status: 'Açıq',
      createdAt: 'İndi',
    };
    setPostReports((prev) => [newReport, ...prev]);

    if (action === 'block') {
      const occupiedSeat = room.seats.find((s) => s.occupantId === userId);
      if (occupiedSeat) {
        handleHostKickUser(roomId, occupiedSeat.seatNumber, userId, userName);
      }
      if (!blockedByMeIds.includes(userId)) {
        setBlockedByMeIds((prev) => [...prev, userId]);
        void syncBlockUser(profile.id, userId);
      }
      notify(`${userName} bloklandı və otaqdan çıxarıldı.`, 'info');
    } else {
      const targetProfile = platformUsers.find((u) => u.id === userId);
      void handleReportUser({
        reportedUserId: userId,
        reportedUserName: userName,
        reportedUserUsername: targetProfile?.username,
        reason: 'Təhqir',
        details: `Səsli Otaq: ${room.title}`,
      });
    }
  };

  const handleSpinLuckyWheel = async (
    roomId: string,
    prize: SpinWheelPrize
  ): Promise<boolean> => {
    if (!requireAuth('Şans Çarxını fırlatmaq üçün daxil olun') || !profile) {
      return false;
    }
    const SPIN_COST = 50;
    const useGold = (profile.coins || 0) >= SPIN_COST;
    const useSilver = !useGold && (profile.silverCoins ?? 0) >= SPIN_COST;
    if (!useGold && !useSilver) {
      notify(`Şans Çarxı üçün minimum ${SPIN_COST} sikkə lazımdır.`, 'error');
      return false;
    }

    const room = voiceRooms.find((r) => r.id === roomId);
    let nextGold = profile.coins || 0;
    let nextSilver = profile.silverCoins ?? 0;

    if (useGold) {
      nextGold = Math.max(0, nextGold - SPIN_COST);
    } else {
      nextSilver = Math.max(0, nextSilver - SPIN_COST);
    }

    if (prize.type === 'coins') {
      nextSilver += prize.amountCoins;
    }

    const updatedSelf: UserProfile = {
      ...profile,
      coins: nextGold,
      silverCoins: nextSilver,
    };
    setProfile(updatedSelf);
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === updatedSelf.id ? updatedSelf : u))
    );
    void syncUpsertProfile(updatedSelf);

    const spinMsgId = `spin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const winText = `🎰 Şans Çarxından ${prize.emoji} ${prize.label} qazandı!`;
    const newSpinMsg = {
      id: spinMsgId,
      senderName: profile.fullName,
      senderAvatarUrl: profile.avatarUrl,
      text: winText,
      type: (prize.type === 'gift' ? 'gift' : 'system') as 'gift' | 'system',
      giftEmoji: prize.emoji,
      createdAt: 'İndi',
    };

    if (room) {
      syncRoomSeatsAtomically(roomId, (r) => ({
        ...r,
        messages: [...r.messages.slice(-59), newSpinMsg],
      }));
      void syncAppendVoiceRoomMessage(roomId, newSpinMsg, room);
      void syncInsertRoomMessage({
        id: spinMsgId,
        room_id: roomId,
        sender_id: profile.id,
        sender_name: profile.fullName,
        sender_avatar: profile.avatarUrl,
        msg_type: prize.type === 'gift' ? 'gift' : 'system',
        gift_emoji: prize.emoji,
        text: winText,
      });
    }

    if (prize.type === 'gift') {
      const matchedGift =
        safeGiftCatalog.find((g) => g.id === prize.giftId) || {
          id: prize.id,
          order: 1,
          name: prize.label,
          emoji: prize.emoji,
          cost: prize.amountCoins,
          category: 'luxury' as const,
          categoryLabel: 'Lüks',
        };
      playGiftSound(matchedGift.category, true);
      setGiftEvent({
        id: spinMsgId,
        senderName: profile.fullName,
        creatorName: room?.ownerName || profile.fullName,
        gift: matchedGift,
      });
    }

    return true;
  };

  const handlePayForVideoAccess = async (cost = 50): Promise<boolean> => {
    if (!profile) {
      notify('Ödəniş üçün daxil olun', 'error');
      return false;
    }
    const currentCoins = profile.coins ?? 0;
    if (currentCoins < cost) {
      notify(`Kameranı açıq saxlamaq üçün ${cost} Qızıl Sikkə lazımdır. Balansınız: ${currentCoins}`, 'error');
      setIsWalletOpen(true);
      return false;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.rpc('pay_for_video_access', { p_cost: cost });
        if (error) {
          console.warn('pay_for_video_access rpc fallback:', error);
        }
      } catch (err) {
        console.warn('pay_for_video_access error:', err);
      }
    }

    const nextCoins = Math.max(0, currentCoins - cost);
    const updatedSelf: UserProfile = { ...profile, coins: nextCoins };
    setProfile(updatedSelf);
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === profile.id ? updatedSelf : u))
    );
    if (isSupabaseConfigured) {
      void syncUpsertProfile(updatedSelf);
    }
    notify(`Kamera limitsiz açıldı! (${cost} Qızıl Sikkə ödənildi)`, 'success');
    return true;
  };

  // Live Stream Handlers
  const handleSendLiveMessage = (streamId: string, text: string): boolean => {
    if (!requireAuth('Canlı yayımda yazmaq üçün daxil olun') || !profile) return false;
    const cleaned = validateAndModerateText(text, 'Canlı yayım mesajı', 'live_chat');
    if (!cleaned) return false;

    setLiveStreams((prev) =>
      prev.map((s) => {
        if (s.id !== streamId) return s;
        const updatedStream: LiveStreamRoom = {
          ...s,
          messages: [
            ...s.messages.slice(-50),
            {
              id: `lm_${Date.now()}`,
              senderName: profile.fullName,
              text: cleaned,
              type: 'chat',
              createdAt: 'İndi',
            },
          ],
        };
        void syncUpsertLiveStream(updatedStream);
        return updatedStream;
      })
    );
    return true;
  };

  const handleSendLiveGift = async (
    streamId: string,
    gift: GiftDefinition,
    recipientOverride?: {
      side?: 'red' | 'blue';
      userId?: string;
      userName: string;
    },
    currency: GiftCurrencyType = 'gold'
  ): Promise<boolean> => {
    if (!requireAuth('Hədiyyə göndərmək üçün daxil olun') || !profile) return false;
    const stream = liveStreams.find((s) => s.id === streamId);
    if (!stream) return false;

    const targetUserId = recipientOverride?.userId || stream.hostId || profile.id;
    const targetName = recipientOverride?.userName || stream.hostName;

    const ok = await executeSecureGiftTransfer(
      gift,
      targetUserId,
      targetName,
      stream.title,
      currency
    );
    if (!ok) return false;

    const coinLabel = currency === 'silver' ? 'Gümüş Sikkə' : 'Qızıl Sikkə';
    const giftId = `lg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const giftText = `${profile.fullName} ➡️ ${targetName} üçün ${gift.name} göndərdi!`;

    setLiveStreams((prev) =>
      prev.map((s) => {
        if (s.id !== streamId) return s;
        const nextPkState =
          s.pkState?.active && recipientOverride?.side
            ? recipientOverride.side === 'blue'
              ? { ...s.pkState, seat2Score: s.pkState.seat2Score + gift.cost }
              : { ...s.pkState, seat1Score: s.pkState.seat1Score + gift.cost }
            : s.pkState;
        const updatedStream: LiveStreamRoom = {
          ...s,
          totalDiamonds: s.totalDiamonds + gift.cost,
          pkState: nextPkState,
          messages: [
            ...s.messages.slice(-50),
            {
              id: giftId,
              senderName: profile.fullName,
              senderAvatarUrl: profile.avatarUrl,
              text: giftText,
              type: 'gift',
              giftEmoji: gift.emoji,
              createdAt: 'İndi',
            },
          ],
        };
        void syncUpsertLiveStream(updatedStream);
        return updatedStream;
      })
    );
    void syncInsertRoomMessage({
      id: giftId,
      room_id: streamId,
      sender_id: profile.id,
      sender_name: profile.fullName,
      sender_avatar: profile.avatarUrl,
      msg_type: 'gift',
      gift_emoji: gift.emoji,
      text: giftText,
    });
    if (targetUserId && targetUserId !== profile.id) {
      void syncInsertNotification({
        userId: targetUserId,
        actorId: profile.id,
        actorName: profile.fullName,
        actorAvatarUrl: profile.avatarUrl,
        type: 'gift',
        title: `${profile.fullName} canlı yayımda hədiyyə göndərdi`,
        body: `${gift.emoji} ${gift.name} (${gift.cost} ${coinLabel})`,
      });
    }
    return true;
  };

  // Section 3: Create Flows
  const handlePublishPostFromModal = async (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    posterUrl?: string;
    audioTitle?: string;
    originalAudioUrl?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!requireAuth('Paylaşım etmək üçün daxil olun') || !profile) {
      return { ok: false, error: 'Paylaşım etmək üçün daxil olmalısınız.' };
    }

    if (payload.mediaType === 'video') {
      const quota = canPublishWithinDailyQuota(profile.id, 'video_post');
      if (!quota.allowed) {
        const msg =
          quota.reason ||
          'Gündəlik limit dolub: 24 saat ərzində maksimum 3 video paylaşa bilərsiniz.';
        return { ok: false, error: msg };
      }
    }

    const moderatedCaption = payload.caption.trim()
      ? validateAndModerateText(payload.caption, 'Paylaşım açıqlaması')
      : '';
    if (moderatedCaption === null) {
      return {
        ok: false,
        error: 'Açıqlama mətnində qadağan olunmuş ifadə aşkarlandı.',
      };
    }

    const safeUrl = sanitizeSafeUrl(payload.mediaUrl, false);
    if (!safeUrl) {
      return {
        ok: false,
        error: `Media linki etibarsızdır: ${payload.mediaUrl || 'boş link'}`,
      };
    }

    const safePosterUrl = payload.posterUrl
      ? sanitizeSafeUrl(payload.posterUrl, false) || undefined
      : undefined;
    const safeOriginalAudioUrl = payload.originalAudioUrl
      ? sanitizeSafeUrl(payload.originalAudioUrl, false) || undefined
      : payload.mediaType === 'video'
      ? safeUrl
      : undefined;

    const newPost: FeedPost = {
      id: `post_${Date.now()}`,
      authorId: profile.id,
      authorName: profile.fullName,
      authorUsername: profile.username,
      authorAvatarUrl: profile.avatarUrl,
      caption: moderatedCaption,
      mediaType: payload.mediaType,
      mediaUrl: safeUrl,
      posterUrl: safePosterUrl,
      audioTitle:
        (payload.audioTitle || '').trim() || `Orijinal Səs - @${profile.username}`,
      originalAudioUrl: safeOriginalAudioUrl,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      isLiked: false,
      isBookmarked: false,
      likedByIds: [],
      comments: [],
      createdAt: 'İndi',
    };

    const syncRes = await syncUpsertPost(newPost);
    if (!syncRes.ok) {
      return {
        ok: false,
        error:
          syncRes.error ||
          'Paylaşım Supabase bazasına yazılarkən xəta baş verdi.',
      };
    }

    setPosts((prev) => [newPost, ...prev]);
    if (payload.mediaType === 'video') {
      recordDailyPublishQuota(profile.id, 'video_post');
    }
    void fetchUserFollowConnections(profile.id).then(({ followerIds }) => {
      followerIds.forEach((followerId) => {
        void syncInsertNotification({
          userId: followerId,
          actorId: profile.id,
          actorName: profile.fullName,
          actorAvatarUrl: profile.avatarUrl,
          type: 'system',
          title: `${profile.fullName} yeni paylaşım etdi!`,
          body:
            moderatedCaption.slice(0, 90) || 'Yeni şəkil və ya video paylaşımı',
          postId: newPost.id,
        });
      });
    });
    setFocusPostId(newPost.id);
    setActiveTab('home');
    notify('Yeni paylaşım əlavə edildi!', 'success');
    return { ok: true };
  };

  const handlePublishStoryFromModal = async (payload: {
    noteText: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!requireAuth('Status paylaşmaq üçün daxil olun') || !profile) {
      return { ok: false, error: 'Status paylaşmaq üçün daxil olmalısınız.' };
    }

    const activeOwnStoriesCount = safeStories.filter(
      (s) => s.userId === profile.id && isWithinLast24Hours(s.createdAt)
    ).length;
    const quota = canPublishWithinDailyQuota(
      profile.id,
      'story',
      activeOwnStoriesCount
    );
    if (!quota.allowed) {
      return {
        ok: false,
        error:
          quota.reason ||
          'Gündəlik limit dolub: 24 saat ərzində maksimum 5 status paylaşa bilərsiniz.',
      };
    }

    const cleanedNote = payload.noteText.trim()
      ? validateAndModerateText(payload.noteText, 'Status açıqlaması')
      : '';
    if (cleanedNote === null) {
      return {
        ok: false,
        error: 'Status mətnində qadağan olunmuş ifadə aşkarlandı.',
      };
    }

    const safeUrl = sanitizeSafeUrl(payload.mediaUrl, false);
    if (!safeUrl) {
      return {
        ok: false,
        error: `Status media linki etibarsızdır: ${payload.mediaUrl || 'boş link'}`,
      };
    }

    const story: StoryItem = {
      id: `story_${profile.id}_${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      username: profile.username,
      avatarUrl: profile.avatarUrl,
      noteText: cleanedNote,
      mediaUrl: safeUrl,
      mediaType: payload.mediaType,
      isOnline: onlineUserIdsSet.has(profile.id),
      createdAt: new Date().toISOString(),
    };

    const syncRes = await syncUpsertStory(story);
    if (!syncRes.ok) {
      return {
        ok: false,
        error:
          syncRes.error ||
          'Status Supabase bazasına yazılarkən xəta baş verdi.',
      };
    }

    setStories((prev) => [
      story,
      ...(Array.isArray(prev)
        ? prev.filter((s) => isWithinLast24Hours(s.createdAt))
        : []),
    ]);
    recordDailyPublishQuota(profile.id, 'story');
    setActiveTab('home');
    notify('Statusunuz paylaşıldı!', 'success');
    return { ok: true };
  };

  const handleRequestJoinVoiceRoom = (roomId: string) => {
    const target = safeVoiceRooms.find((r) => r.id === roomId);
    const isLocked = Boolean(
      target && (target.isPrivate || (target.roomPin && target.roomPin.trim()))
    );
    const isOwnerOrAdmin = Boolean(
      target && ((profile && target.ownerId === profile.id) || isAdmin)
    );
    if (target && isLocked && !isOwnerOrAdmin) {
      setPinPromptRoom(target);
      setPinInput('');
      setPinError(null);
      return;
    }
    setActiveVoiceRoomId(roomId);
  };

  const handleConfirmRoomPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinPromptRoom) return;
    const expected = String(pinPromptRoom.roomPin || '').trim();
    const entered = pinInput.trim();
    if (!entered) {
      setPinError('Zəhmət olmasa şəxsi kodu daxil edin.');
      return;
    }
    if (expected && entered !== expected) {
      setPinError('Kod yanlışdır. Yenidən cəhd edin.');
      return;
    }
    if (!expected) {
      setPinError('Bu otağın kodu təsdiqlənmədi.');
      return;
    }
    const roomId = pinPromptRoom.id;
    setPinPromptRoom(null);
    setPinInput('');
    setPinError(null);
    setActiveVoiceRoomId(roomId);
  };

  const handleCreateVoiceRoom = (payload: {
    title: string;
    countryFlag: string;
    countryName: string;
    category: string;
    coverUrl: string;
    isPrivate?: boolean;
    roomPin?: string;
  }) => {
    if (!requireAuth('Səsli otaq açmaq üçün daxil olun') || !profile) return;

    // Max 1 active voice room / live stream per user: close any previous room/stream in DB (is_live = false)
    const existingOwnRooms = voiceRooms.filter((r) => r.ownerId === profile.id);
    const roomId = `voice_${Date.now()}`;
    void syncCloseUserActiveRooms(profile.id, roomId);
    const cleanPin = payload.roomPin
      ? String(payload.roomPin).replace(/\D/g, '').slice(0, 6)
      : '';
    const isPrivate = Boolean(payload.isPrivate && cleanPin.length >= 4);
    const newRoom: VoiceRoom = {
      id: roomId,
      title: sanitizeText(payload.title, 100) || 'Yeni Səsli Otaq',
      coverUrl: payload.coverUrl,
      countryFlag: payload.countryFlag,
      countryName: payload.countryName,
      category: payload.category,
      ownerId: profile.id,
      ownerName: profile.fullName,
      ownerAvatarUrl: profile.avatarUrl,
      participantCount: 1,
      isPrivate,
      roomPin: isPrivate ? cleanPin : undefined,
      seats: Array.from({ length: 10 }, (_, idx) =>
        idx === 0
          ? {
              seatNumber: 1,
              occupantId: profile.id,
              occupantName: profile.fullName,
              occupantAvatarUrl: profile.avatarUrl,
              isMuted: false,
              isHost: true,
            }
          : {
              seatNumber: idx + 1,
              isMuted: true,
              isHost: false,
            }
      ),
      messages: [
        {
          id: `sys_${Date.now()}`,
          senderName: 'Sistem',
          text: 'Səsli otağınız yaradıldı! 10 mikrofon yeri qonaqlar üçün açıqdır.',
          type: 'system',
          createdAt: 'İndi',
        },
      ],
    };

    setVoiceRooms((prev) => [
      newRoom,
      ...prev.filter((r) => r.ownerId !== profile.id),
    ]);
    setLiveStreams((prev) => prev.filter((s) => s.hostId !== profile.id));
    void syncUpsertVoiceRoom(newRoom);
    void syncUpsertRoomSeat({
      id: `${roomId}:0`,
      room_id: roomId,
      seat_index: 0,
      user_id: profile.id,
      user_name: profile.fullName,
      user_avatar: profile.avatarUrl || '',
      is_muted: false,
      is_camera_on: false,
    });
    setActiveTab('rooms');
    setActiveVoiceRoomId(roomId);
    notify(
      existingOwnRooms.length > 0
        ? 'Yeni otaq açıldı! Əvvəlki otağınız bağlandı.'
        : 'Səsli otaq açıldı!',
      'success'
    );
  };

  const handleStartLiveStream = (payload: {
    title: string;
    coverUrl: string;
  }) => {
    if (!requireAuth('Canlı yayım açmaq üçün daxil olun') || !profile) return;

    // Max 1 active live stream / room per user: set previous rooms is_live = false in Supabase
    const streamId = `live_${Date.now()}`;
    void syncCloseUserActiveRooms(profile.id, streamId);
    const newStream: LiveStreamRoom = {
      id: streamId,
      title: sanitizeText(payload.title, 100) || 'Canlı Yayım',
      hostId: profile.id,
      hostName: profile.fullName,
      hostUsername: profile.username,
      hostAvatarUrl: profile.avatarUrl,
      coverUrl: payload.coverUrl || ASSETS.coverBaku,
      viewerCount: 1,
      totalDiamonds: 0,
      isHostSelf: true,
      messages: [
        {
          id: `lsys_${Date.now()}`,
          senderName: 'Sistem',
          text: 'Canlı yayımınız başladı!',
          type: 'system',
          createdAt: 'İndi',
        },
      ],
    };

    setLiveStreams((prev) => [
      newStream,
      ...prev.filter((s) => s.hostId !== profile.id),
    ]);
    setVoiceRooms((prev) => prev.filter((r) => r.ownerId !== profile.id));
    void syncUpsertLiveStream(newStream);
    void fetchUserFollowConnections(profile.id).then(({ followerIds }) => {
      followerIds.forEach((followerId) => {
        void syncInsertNotification({
          userId: followerId,
          actorId: profile.id,
          actorName: profile.fullName,
          actorAvatarUrl: profile.avatarUrl,
          type: 'live',
          title: `🔴 ${profile.fullName} canlı yayım başlatdı!`,
          body: `${newStream.title} · İzləmək üçün toxunun`,
          postId: `live:${streamId}`,
        });
      });
    });
    setActiveTab('rooms');
    setActiveLiveStreamId(streamId);
    notify('Canlı yayım başladı!', 'success');
  };

  // Section 4: Inbox & Direct Chat Handlers
  const handleSelectChatFriend = (friendId: string | null) => {
    setActiveChatFriendId(friendId);
    if (!friendId || !profile) return;

    void syncMarkDmMessagesRead(friendId, profile.id);

    setThreads((prev) => {
      const exists = prev.some((t) => t.friendId === friendId);
      if (!exists) {
        return [
          ...prev,
          {
            friendId,
            unreadCount: 0,
            messages: [],
          },
        ];
      }
      return prev.map((t) =>
        t.friendId === friendId
          ? {
              ...t,
              unreadCount: 0,
              messages: t.messages.map((m) => ({ ...m, isRead: true })),
            }
          : t
      );
    });
  };

  const handleStartCall = (friendId: string, callType: 'audio' | 'video') => {
    if (!requireAuth('Zəng etmək üçün daxil olun') || !profile) return;
    if (isUserBlockedBetween(friendId)) {
      notify('Bloklanmış istifadəçiyə zəng edilə bilməz.', 'error');
      return;
    }
    const friendObj = inboxFriends.find((f) => f.id === friendId);
    if (!friendObj) return;

    const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const baseRoom = buildOneOnOneCallRoomId(profile.id, friendId).slice(0, 50);
    const roomId = `${baseRoom}${Date.now().toString(36)}`;

    void syncCreateCall({
      id: callId,
      caller_id: profile.id,
      caller_name: profile.fullName,
      caller_avatar: profile.avatarUrl || ASSETS.vipAvatar,
      receiver_id: friendId,
      call_type: callType,
      room_id: roomId,
      status: 'ringing',
    });

    if (callSignalingChannelRef.current) {
      void callSignalingChannelRef.current.send({
        type: 'broadcast',
        event: 'incoming-call',
        payload: {
          id: callId,
          callerId: profile.id,
          callerName: profile.fullName,
          callerAvatar: profile.avatarUrl || ASSETS.vipAvatar,
          receiverId: friendId,
          callType,
          roomId,
        },
      });
    }

    const callerName = profile.fullName || 'İstifadəçi';
    if (supabase && isSupabaseConfigured) {
      void supabase.functions
        .invoke('send-push', {
          body: {
            user_id: friendId,
            title: 'Gələn Zəng 📞',
            body: callerName + ' sizə zəng edir...',
            url: '/messages',
            type: 'call',
          },
        })
        .catch((err) => {
          console.warn('send-push call invoke error:', err);
        });
    }

    // Trigger high-priority Web Push Notification with call ringing
    void sendWebPushNotification({
      userId: friendId,
      title: 'Gələn Zəng 📞',
      body: callerName + ' sizə zəng edir...',
      url: '/messages',
      type: 'call',
    });

    // 1. Record call history in messages table & top Notification badge
    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nowMs = Date.now();
    const callText = callType === 'audio' ? '📞 Səsli zəng' : '📹 Görüntülü zəng';
    const callMsg: DirectChatMessage = {
      id: `call_msg_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: profile.id,
      text: callText,
      mediaType: 'text',
      createdAt: nowTime,
      createdAtMs: nowMs,
      isRead: false,
    };

    setThreads((prev) => {
      const exists = prev.some((t) => t.friendId === friendId);
      if (!exists) {
        return [...prev, { friendId, unreadCount: 0, messages: [callMsg] }];
      }
      return prev.map((t) =>
        t.friendId === friendId
          ? {
              ...t,
              unreadCount: 0,
              messages: [...t.messages.filter(isMessageWithin7Days), callMsg],
            }
          : t
      );
    });

    void syncInsertDmMessage(callMsg, friendId, {
      name: profile.fullName,
      avatarUrl: profile.avatarUrl,
    });

    void syncInsertNotification({
      userId: friendId,
      actorId: profile.id,
      actorName: profile.fullName,
      actorAvatarUrl: profile.avatarUrl || ASSETS.vipAvatar,
      type: 'system',
      title: 'Zəng',
      body: `${profile.fullName || 'İstifadəçi'} sizə zəng etdi (${nowTime})`,
    });

    setActiveCall({
      id: callId,
      friend: friendObj,
      callType,
      roomId,
      isCaller: true,
      status: 'ringing',
    });
  };

  const handleAcceptIncomingCall = () => {
    if (!incomingCall) return;
    const call = incomingCall;
    void syncUpdateCallStatus(call.id, 'accepted');
    if (callSignalingChannelRef.current) {
      void callSignalingChannelRef.current.send({
        type: 'broadcast',
        event: 'call-status',
        payload: {
          id: call.id,
          callerId: call.callerId,
          receiverId: call.receiverId,
          status: 'accepted',
        },
      });
    }

    const matchedFriend = inboxFriends.find((f) => f.id === call.callerId) || {
      id: call.callerId,
      name: call.callerName || 'İstifadəçi',
      username: call.callerId.slice(0, 8),
      avatarUrl: call.callerAvatar || ASSETS.vipAvatar,
      isOnline: onlineUserIdsSet.has(call.callerId),
      noteText: '',
      lastSeen: onlineUserIdsSet.has(call.callerId) ? 'Onlayn' : 'Oflayn',
    };

    setIncomingCall(null);
    setActiveCall({
      id: call.id,
      friend: matchedFriend,
      callType: call.callType,
      roomId: call.roomId,
      isCaller: false,
      status: 'accepted',
    });
  };

  const handleRejectIncomingCall = () => {
    if (!incomingCall) return;
    const call = incomingCall;
    void syncUpdateCallStatus(call.id, 'rejected');
    if (callSignalingChannelRef.current) {
      void callSignalingChannelRef.current.send({
        type: 'broadcast',
        event: 'call-status',
        payload: {
          id: call.id,
          callerId: call.callerId,
          receiverId: call.receiverId,
          status: 'rejected',
        },
      });
    }

    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const missedText = `📵 Cavabsız zəng (${nowTime})`;
    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === call.callerId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.text.includes('Səsli zəng') || m.text.includes('Görüntülü zəng')
                  ? { ...m, text: missedText }
                  : m
              ),
            }
          : t
      )
    );

    setIncomingCall(null);
  };

  const handleEndActiveCall = () => {
    if (!activeCall) return;
    const closingCallId = activeCall.id;
    const peerId = activeCall.friend.id;
    setActiveCall(null);
    void syncUpdateCallStatus(closingCallId, 'ended');
    if (callSignalingChannelRef.current) {
      void callSignalingChannelRef.current.send({
        type: 'broadcast',
        event: 'call-status',
        payload: {
          id: closingCallId,
          callerId: profile?.id,
          receiverId: peerId,
          status: 'ended',
        },
      });
    }

    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const missedText = `📵 Cavabsız zəng (${nowTime})`;
    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === peerId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.text.includes('Səsli zəng') || m.text.includes('Görüntülü zəng')
                  ? { ...m, text: missedText }
                  : m
              ),
            }
          : t
      )
    );
  };

  const handleSendDirectMessage = (
    friendId: string,
    payload: {
      text: string;
      mediaType: DirectChatMessage['mediaType'];
      mediaUrl?: string;
      audioDurationSec?: number;
    }
  ): boolean => {
    if (!requireAuth('Mesaj yazmaq üçün daxil olun') || !profile) return false;
    if (isUserBlockedBetween(friendId)) {
      notify('Bloklanmış istifadəçiyə mesaj göndərilə bilməz.', 'error');
      return false;
    }

    let finalText = sanitizeText(payload.text, 1000);
    if (payload.mediaType === 'text') {
      const checked = validateAndModerateText(payload.text, 'Mesaj', 'dm_send');
      if (!checked) return false;
      finalText = checked;
    }

    if (payload.mediaType === 'audio' || payload.mediaType === 'video') {
      const cleanMediaUrl = sanitizeSafeUrl(payload.mediaUrl, false);
      if (!cleanMediaUrl || cleanMediaUrl.startsWith('blob:')) {
        notify(
          payload.mediaType === 'audio'
            ? 'Səsli mesaj linki yaradılmadı. Yenidən cəhd edin.'
            : 'Video linki yaradılmadı. Yenidən cəhd edin.',
          'error'
        );
        return false;
      }
    }

    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const nowMs = Date.now();
    const newMsg: DirectChatMessage = {
      id: `dm_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: profile.id,
      text: finalText,
      mediaType: payload.mediaType,
      mediaUrl:
        sanitizeSafeUrl(payload.mediaUrl, payload.mediaType !== 'audio') || undefined,
      audioDurationSec: payload.audioDurationSec,
      createdAt: nowTime,
      createdAtMs: nowMs,
      isRead: false,
    };

    setThreads((prev) => {
      const exists = prev.some((t) => t.friendId === friendId);
      if (!exists) {
        return [...prev, { friendId, unreadCount: 0, messages: [newMsg] }];
      }
      return prev.map((t) =>
        t.friendId === friendId
          ? {
              ...t,
              unreadCount: 0,
              messages: [...t.messages.filter(isMessageWithin7Days), newMsg],
            }
          : t
      );
    });
    void syncInsertDmMessage(newMsg, friendId, {
      name: profile.fullName,
      avatarUrl: profile.avatarUrl,
    }).then((ok) => {
      if (!ok && isSupabaseConfigured) {
        notify('Mesaj serverə yazılarkən xəta baş verdi.', 'error');
      }
    });

    const callerName = profile.fullName || 'İstifadəçi';
    if (supabase && isSupabaseConfigured) {
      void supabase.functions
        .invoke('send-push', {
          body: {
            user_id: friendId,
            title: callerName || 'Yeni Mesaj 💬',
            body: finalText
              ? `${callerName}: ${finalText.length > 50 ? finalText.slice(0, 47) + '...' : finalText}`
              : `${callerName} sizə yeni mesaj göndərdi`,
            url: '/messages',
            type: 'message',
          },
        })
        .catch((err) => {
          console.warn('send-push message invoke error:', err);
        });
    }

    // Send Web Push Notification to recipient
    void sendWebPushNotification({
      userId: friendId,
      title: callerName || 'Yeni Mesaj 💬',
      body: finalText
        ? `${callerName}: ${finalText.length > 50 ? finalText.slice(0, 47) + '...' : finalText}`
        : `${callerName} sizə yeni mesaj göndərdi`,
      url: '/messages',
      type: 'message',
    });

    void syncCleanupOldMessages();

    // Friendly instant reply only for local starter demo bots when Supabase Realtime isn't driving a real peer
    const isStarterBot =
      !isSupabaseConfigured &&
      INITIAL_INBOX_FRIENDS.some((f) => f.id === friendId);
    if (isStarterBot) {
      window.setTimeout(() => {
        const replyMsg: DirectChatMessage = {
          id: `dm_r_${Date.now()}`,
          senderId: friendId,
          text:
            payload.mediaType === 'audio'
              ? 'Səsli mesajını dinlədim, əladır! 👏'
              : payload.mediaType === 'image'
              ? 'Çox gözəl şəkildir! ✨'
              : 'Mesajın çatdı, təşəkkürlər! 😊',
          mediaType: 'text',
          createdAt: new Date().toLocaleTimeString('az-AZ', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isRead: true,
        };
        setThreads((prev) =>
          prev.map((t) =>
            t.friendId === friendId
              ? { ...t, messages: [...t.messages, replyMsg] }
              : t
          )
        );
      }, 1100);
    }
    return true;
  };

  const handleEditDirectMessage = (
    friendId: string,
    msgId: string,
    newText: string
  ): boolean => {
    if (!profile) return false;
    const cleaned = validateAndModerateText(newText, 'Mesaj redaktəsi', 'dm_edit');
    if (!cleaned) return false;

    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === friendId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId ? { ...m, text: cleaned, isEdited: true } : m
              ),
            }
          : t
      )
    );
    void syncUpdateDmMessage(msgId, cleaned);
    notify('Mesaj redaktə edildi', 'success');
    return true;
  };

  const handleDeleteDirectMessage = (friendId: string, msgId: string) => {
    if (!profile) return;
    deletedDmIdsRef.current.add(msgId);
    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === friendId
          ? {
              ...t,
              messages: t.messages.filter((m) => m.id !== msgId),
            }
          : t
      )
    );
    void syncDeleteDmMessage(msgId);
    notify('Mesaj silindi');
  };

  const handleClearDirectConversation = (friendId: string) => {
    if (!profile) return;
    clearedThreadAtRef.current[friendId] = Date.now();
    const currentThread = threads.find((t) => t.friendId === friendId);
    if (currentThread) {
      for (const m of currentThread.messages) {
        deletedDmIdsRef.current.add(m.id);
      }
    }
    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === friendId ? { ...t, unreadCount: 0, messages: [] } : t
      )
    );
    void syncClearDmConversation(profile.id, friendId);
    notify('Bütün söhbət mesajları silindi', 'info');
  };

  const handleSendChatGift = async (
    friendId: string,
    gift: GiftDefinition,
    currency: GiftCurrencyType = 'gold'
  ): Promise<boolean> => {
    if (!requireAuth('Hədiyyə göndərmək üçün daxil olun') || !profile) return false;
    if (isUserBlockedBetween(friendId)) {
      notify('Bloklanmış istifadəçiyə hədiyyə göndərilə bilməz.', 'error');
      return false;
    }
    const friendObj = inboxFriends.find((f) => f.id === friendId);
    if (!friendObj) return false;

    const ok = await executeSecureGiftTransfer(
      gift,
      friendId,
      friendObj.name,
      'Şəxsi Mesaj',
      currency
    );
    if (!ok) return false;

    const coinLabel = currency === 'silver' ? 'Gümüş Sikkə' : 'Qızıl Sikkə';
    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const giftMsg: DirectChatMessage = {
      id: `dm_g_${Date.now()}`,
      senderId: profile.id,
      text: `${gift.name} göndərdi`,
      mediaType: 'gift',
      giftEmoji: gift.emoji,
      giftName: gift.name,
      giftCost: gift.cost,
      createdAt: nowTime,
      isRead: false,
    };

    setThreads((prev) => {
      const exists = prev.some((t) => t.friendId === friendId);
      if (!exists) {
        return [...prev, { friendId, unreadCount: 0, messages: [giftMsg] }];
      }
      return prev.map((t) =>
        t.friendId === friendId
          ? { ...t, messages: [...t.messages, giftMsg] }
          : t
      );
    });
    void syncInsertDmMessage(giftMsg, friendId, {
      name: profile.fullName,
      avatarUrl: profile.avatarUrl,
    });
    void syncInsertNotification({
      userId: friendId,
      actorId: profile.id,
      actorName: profile.fullName,
      actorAvatarUrl: profile.avatarUrl,
      type: 'gift',
      title: `${profile.fullName} sənə hədiyyə göndərdi`,
      body: `${gift.emoji} ${gift.name} (${gift.cost} ${coinLabel})`,
    });
    return true;
  };

  // Section 5: Silver Coin Earners (Daily Bonus, YouTube Task, Video Watch) & Wallet
  const todayDateKey = new Date().toISOString().slice(0, 10);
  const dailyBonusStorageKey = profile
    ? `pultok_daily_bonus_v1_${profile.id}`
    : '';
  const dailyBonusClaimedToday = Boolean(
    profile &&
      (dailyBonusClaimedDate === todayDateKey ||
        (typeof window !== 'undefined' &&
          window.localStorage.getItem(dailyBonusStorageKey) === todayDateKey))
  );

  const handleClaimDailyBonus = async () => {
    if (!requireAuth('Günlük bonus almaq üçün daxil olun') || !profile) return;
    if (dailyBonusClaimedToday) {
      notify('Günlük bonus bu gün artıq alınıb. Sabah yenidən yoxlayın!', 'info');
      return;
    }
    const rpcRes = await syncClaimDailyBonusRpc(profile.id);
    if (!rpcRes.ok) {
      notify(rpcRes.message, 'error');
      return;
    }
    try {
      window.localStorage.setItem(dailyBonusStorageKey, todayDateKey);
    } catch {
      // Ignore storage error
    }
    setDailyBonusClaimedDate(todayDateKey);
    const addedSilver = rpcRes.silverCoinsAwarded || 100;
    setProfile((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        silverCoins: (prev.silverCoins ?? 0) + addedSilver,
      };
    });
    notify(rpcRes.message, 'success');
  };

  const handleClaimYoutubeTask = (task: YouTubeTaskItem): boolean => {
    if (!requireAuth('YouTube mükafatı üçün daxil olun') || !profile) return false;
    const reward = 100;

    // Call supabase.rpc('claim_youtube_bonus')
    if (isSupabaseConfigured && supabase) {
      void (async () => {
        try {
          const { error } = await supabase.rpc('claim_youtube_bonus', {
            p_user_id: profile.id,
            p_coins: reward,
          });
          if (error) {
            try {
              await supabase.rpc('claim_youtube_bonus');
            } catch {
              // fallback
            }
          }
        } catch {
          // RPC fallback
        }
      })();
    }

    // Award in-app Gold Coins ('coins' - Saytdaxili Sikkə)
    const updatedSelf: UserProfile = {
      ...profile,
      coins: (profile.coins ?? 0) + reward,
    };
    setProfile(updatedSelf);
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === profile.id ? updatedSelf : u))
    );
    if (isSupabaseConfigured) {
      void syncUpsertProfile(updatedSelf);
    }
    notify(`+${reward} Saytdaxili Sikkə qazanıldı! (Hədiyyə və kamera üçün)`, 'success');
    return true;
  };

  const handleSubmitPaymentReceipt = (payload: {
    packageItem: CoinPackage;
    method: PaymentMethod;
    paymentChannel: PaymentChannel;
    region: PaymentRegion;
    transactionId: string;
    receiptUrl?: string;
    senderNote?: string;
  }): { ok: boolean; error?: string } => {
    if (!profile) return { ok: false, error: 'Əvvəlcə daxil olun.' };
    const cleanReceiptUrl = (payload.receiptUrl || '').trim();
    const cleanTxId = (payload.transactionId || '').trim();
    const cleanSenderName = (payload.senderNote || '').trim();
    if (!cleanReceiptUrl || cleanReceiptUrl.startsWith('blob:')) {
      return {
        ok: false,
        error: 'Ödəniş çekinin şəkli (skreynşot) mütləq yüklənməlidir.',
      };
    }
    if (cleanTxId.length < 5) {
      return {
        ok: false,
        error: 'Qəbz kodu və ya əməliyyat nömrəsi minimum 5 simvol olmalıdır.',
      };
    }
    if (cleanSenderName.length < 3) {
      return {
        ok: false,
        error: 'Ad və Soyad minimum 3 simvol olmalıdır.',
      };
    }
    const tempId = `pay_${Date.now()}`;
    const newReq: PaymentReceiptRequest = {
      id: tempId,
      userId: profile.id,
      userName: profile.fullName,
      userUsername: profile.username,
      packageCoins: payload.packageItem.coins,
      amountAzn: payload.packageItem.aznPrice,
      method: payload.method,
      paymentChannel: payload.paymentChannel,
      transactionId: payload.transactionId,
      normalizedTxId: payload.transactionId.replace(/\s+/g, '').toUpperCase(),
      receiptUrl: payload.receiptUrl,
      sourceTable: isSupabaseConfigured ? 'payment_receipts' : 'coin_orders',
      senderNote: payload.senderNote,
      status: 'Gözləmədə',
      createdAt: 'İndi',
    };
    setPaymentRequests((prev) => [newReq, ...prev]);

    if (isSupabaseConfigured) {
      void syncInsertPaymentReceipt({
        userId: profile.id,
        amountAzn: payload.packageItem.aznPrice,
        coinsToAdd: payload.packageItem.coins,
        receiptUrl: payload.receiptUrl || `text:${payload.transactionId}`,
      }).then((res) => {
        if (res.ok && res.row) {
          const inserted = res.row;
          setPaymentRequests((prev) =>
            prev.map((item) =>
              item.id === tempId
                ? {
                    ...inserted,
                    userName: profile.fullName,
                    userUsername: profile.username,
                    method: payload.method,
                    paymentChannel: payload.paymentChannel,
                    transactionId: payload.transactionId,
                    senderNote: payload.senderNote,
                  }
                : item
            )
          );
        } else {
          void syncUpsertCoinOrder({ ...newReq, sourceTable: 'coin_orders' });
        }
      });
    } else {
      void syncUpsertCoinOrder(newReq);
    }

    void sendTelegramReceiptAlert({
      botToken: paymentSettings.telegramBotToken,
      chatId: paymentSettings.telegramAdminChatId,
      userName: profile.fullName,
      userUsername: profile.username,
      userId: profile.id,
      packageCoins: payload.packageItem.coins,
      amountAzn: payload.packageItem.aznPrice,
      transactionId: payload.transactionId,
      receiptUrl: payload.receiptUrl,
    });

    notify('Ödəniş çeki Admin Təsdiqinə göndərildi!', 'success');
    return { ok: true };
  };

  const handleSubmitWithdrawal = (payload: {
    amountCoins: number;
    method: PaymentMethod;
    destination: string;
  }): { ok: boolean; error?: string } => {
    if (!profile) return { ok: false, error: 'Əvvəlcə daxil olun.' };
    if (payload.amountCoins < MIN_WITHDRAWAL_COINS) {
      return {
        ok: false,
        error: `Minimum çıxarış 5.00 AZN (${MIN_WITHDRAWAL_COINS} sikkə)-dir.`,
      };
    }

    const pendingCoins = withdrawalRequests
      .filter((w) => w.userId === profile.id && w.status === 'Gözləmədə')
      .reduce((sum, w) => sum + (w.amountCoins || 0), 0);
    const availableCoins = Math.max(
      0,
      (profile.withdrawableCoins || 0) - pendingCoins
    );
    if (availableCoins < payload.amountCoins) {
      return { ok: false, error: 'Çıxarıla bilən balans kifayət deyil.' };
    }

    const req: WithdrawalRequest = {
      id: `wd_${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      userUsername: profile.username,
      amountCoins: payload.amountCoins,
      amountAzn: Number((payload.amountCoins / COINS_PER_AZN).toFixed(2)),
      method: payload.method,
      destination: payload.destination,
      status: 'Gözləmədə',
      createdAt: 'İndi',
    };

    setWithdrawalRequests((prev) => [req, ...prev]);
    void syncUpsertWithdrawalRequest(req);
    notify('Çıxarış sorğunuz Admin Panelinə göndərildi!', 'success');
    return { ok: true };
  };

  const isFeedPaused =
    activeTab !== 'home' ||
    isCreateOpen ||
    roomCreateMode !== null ||
    activeVoiceRoomId !== null ||
    activeLiveStreamId !== null ||
    isWalletOpen ||
    isAdminOpen ||
    isAuthOpen ||
    isAuthGateModalOpen ||
    isResetPasswordOpen ||
    publicProfileTarget !== null ||
    activeCall !== null ||
    incomingCall !== null;

  return (
    <div className="min-h-[var(--app-height,100dvh)] w-full bg-[#0B0F19] text-slate-100 flex flex-col md:flex-row overflow-x-clip">

      {/* Persistent Navigation (Mobile Bottom Bar + Desktop Left Rail) */}
      <ErrorBoundary fallbackTitle="Naviqasiya bərpa edildi">
        <BottomNavBar
          activeTab={activeTab}
          unreadMessagesCount={unreadMessagesCount}
          unreadNotificationsCount={unreadNotificationsCount}
          siteName={siteSettings?.siteName || 'PulTok'}
          canAccessAdmin={isAdmin}
          apkDownloadUrl={integrationsConfig?.apkDownloadUrl}
          hideApkButton={isApkMode}
          onSelectTab={(tab) => {
            if (
              (tab === 'inbox' || tab === 'notifications' || tab === 'profile') &&
              !requireAuth('Bu bölməyə keçmək üçün daxil olun')
            ) {
              return;
            }
            setActiveChatFriendId(null);
            setActiveTab(tab);
          }}
          onOpenCreateMenu={() => {
            if (!requireAuth('Paylaşım etmək üçün daxil olun')) return;
            setCreateInitialMode('post');
            setIsCreateOpen(true);
          }}
          onOpenAdminPanel={() => void handleOpenAdminPanel()}
          onOpenGames={() => setIsGlobalGameHubOpen(true)}
        />
      </ErrorBoundary>

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 min-h-[var(--app-height,100dvh)] overflow-visible touch-pan-y">
        {activeTab === 'home' && (
          <ErrorBoundary fallbackTitle="Ana Səhifə bərpa edildi">
            <HomeFeedView
              posts={visibleFeedPosts}
              followingIds={safeFollowingIds}
              friends={inboxFriends}
              stories={safeStories}
              onlineUserIds={onlineUserIdsSet}
              currentUser={profile || undefined}
              coins={activeProfile.coins}
              silverCoins={activeProfile.silverCoins ?? 0}
              isGuest={isGuest}
              unreadNotificationsCount={unreadNotificationsCount}
              announcementBanner={siteSettings?.announcementBanner}
              apkDownloadUrl={integrationsConfig?.apkDownloadUrl}
              adSenseClientId={integrationsConfig?.adSenseClientId}
              hideAds={isApkMode}
              isFeedPaused={isFeedPaused}
              initialPostId={focusPostId}
              onOpenCreateStory={() => {
                if (!requireAuth('Status paylaşmaq üçün daxil olun')) return;
                setCreateInitialSound(null);
                setCreateInitialMode('story');
                setIsCreateOpen(true);
              }}
              onUseOriginalSound={(sound) => {
                if (!requireAuth('Bu səslə video paylaşmaq üçün daxil olun')) return;
                setCreateInitialMode('post');
                setCreateInitialSound(sound);
                setIsCreateOpen(true);
              }}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onAddComment={handleAddComment}
              onSharePost={handleSharePost}
              onSharePostToFriend={handleSharePostToFriend}
              onReportPost={handleReportPost}
              onToggleFollow={handleToggleFollow}
              onOpenWallet={() => {
                if (!requireAuth('Cüzdandan istifadə etmək üçün daxil olun')) return;
                setIsWalletOpen(true);
              }}
              onOpenNotifications={() => {
                if (!requireAuth('Bildirişlər üçün daxil olun')) return;
                setActiveTab('notifications');
              }}
              onOpenSearch={() => setActiveTab('search')}
              onOpenAuthPrompt={() => setIsAuthGateModalOpen(true)}
              onOpenPublicProfile={(userId, fallbackName) =>
                setPublicProfileTarget({ userId, fallbackName })
              }
              onOpenCreatorChat={(authorId) => {
                if (!requireAuth('Mesaj yazmaq üçün daxil olun')) return;
                const matchFriend = inboxFriends.find((f) => f.id === authorId);
                setActiveTab('inbox');
                if (matchFriend) {
                  handleSelectChatFriend(matchFriend.id);
                }
              }}
              onOpenGames={() => setIsGlobalGameHubOpen(true)}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'search' && (
          <ErrorBoundary fallbackTitle="Axtarış bölməsi bərpa edildi">
            <SearchView
              currentUserId={profile?.id}
              platformUsers={safePlatformUsers}
              posts={visibleFeedPosts}
              voiceRooms={safeVoiceRooms}
              liveStreams={safeLiveStreams}
              followingIds={safeFollowingIds}
              onlineUserIds={onlineUserIdsSet}
              blockedByMeIds={blockedByMeIds}
              blockedMeIds={blockedMeIds}
              onSelectPost={(postId) => {
                setFocusPostId(postId);
                setActiveTab('home');
              }}
              onOpenPublicProfile={(userId, fallbackName) =>
                setPublicProfileTarget({ userId, fallbackName })
              }
              onToggleFollow={handleToggleFollow}
              onJoinVoiceRoom={handleRequestJoinVoiceRoom}
              onJoinLiveStream={(streamId) => setActiveLiveStreamId(streamId)}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'rooms' && (
          <ErrorBoundary fallbackTitle="Otaqlar bölməsi bərpa edildi">
            <RoomsHubView
              voiceRooms={safeVoiceRooms}
              liveStreams={safeLiveStreams}
              coins={activeProfile.coins}
              silverCoins={activeProfile.silverCoins ?? 0}
              adSenseClientId={integrationsConfig?.adSenseClientId || ''}
              hideAds={isApkMode}
              onJoinVoiceRoom={handleRequestJoinVoiceRoom}
              onJoinLiveStream={(streamId) => setActiveLiveStreamId(streamId)}
              onOpenCreateVoiceRoom={() => {
                if (!requireAuth('Səsli otaq açmaq üçün daxil olun')) return;
                setRoomCreateMode('voice');
              }}
              onOpenCreateLiveStream={() => {
                if (!requireAuth('Canlı yayım açmaq üçün daxil olun')) return;
                setRoomCreateMode('live');
              }}
              onOpenWallet={() => {
                if (!requireAuth('Cüzdandan istifadə etmək üçün daxil olun')) return;
                setIsWalletOpen(true);
              }}
              onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
              onOpenGames={() => setIsGlobalGameHubOpen(true)}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'inbox' && profile && (
          <ErrorBoundary fallbackTitle="Mesajlar bölməsi bərpa edildi">
            <InboxView
              currentUser={profile}
              friends={inboxFriends}
              unreadNotificationsCount={unreadNotificationsCount}
              threads={safeThreads}
              activeFriendId={activeChatFriendId}
              stories={safeStories}
              giftCatalog={safeGiftCatalog}
              onlineUserIds={onlineUserIdsSet}
              followingIds={safeFollowingIds}
              followerIds={myFollowerIds}
              blockedByMeIds={blockedByMeIds}
              blockedMeIds={blockedMeIds}
              onSelectFriend={handleSelectChatFriend}
              onOpenNotifications={() => setActiveTab('notifications')}
              onOpenPublicProfile={(userId) =>
                setPublicProfileTarget({ userId })
              }
              onOpenSharedPost={(postId) => {
                setFocusPostId(postId);
                setActiveTab('home');
              }}
              onSendMessage={handleSendDirectMessage}
              onEditMessage={handleEditDirectMessage}
              onDeleteMessage={handleDeleteDirectMessage}
              onClearConversation={handleClearDirectConversation}
              onToggleBlockUser={handleToggleBlockUser}
              onReportUser={handleReportUser}
              onSendChatGift={handleSendChatGift}
              onUpdateMyStory={handleUpdateMyStory}
              onNotify={notify}
              onOpenWallet={() => setIsWalletOpen(true)}
              onStartCall={handleStartCall}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'notifications' && profile && (
          <ErrorBoundary fallbackTitle="Bildirişlər bölməsi bərpa edildi">
            <ActivityNotificationsView
              notifications={safeNotifications}
              onMarkAllRead={() => {
                setNotifications((prev) =>
                  (Array.isArray(prev) ? prev : []).map((n) => ({
                    ...n,
                    unread: false,
                  }))
                );
                void syncMarkAllNotificationsRead(profile.id);
              }}
              onOpenPost={(postId) => {
                setFocusPostId(postId);
                setActiveTab('home');
              }}
              onOpenLiveStream={(streamId) => {
                const exists = safeLiveStreams.some((s) => s.id === streamId);
                if (!exists) {
                  notify('Bu canlı yayım artıq başa çatıb.', 'info');
                  return;
                }
                setActiveLiveStreamId(streamId);
              }}
              onOpenUserChat={(userId) => {
                setActiveTab('inbox');
                handleSelectChatFriend(userId);
              }}
              onOpenPublicProfile={(userId) =>
                setPublicProfileTarget({ userId })
              }
              onOpenInbox={() => setActiveTab('inbox')}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'profile' && profile && (
          <ErrorBoundary fallbackTitle="Profil bölməsi bərpa edildi">
            <ProfileView
              profile={activeProfile}
              posts={visibleFeedPosts}
              allUsers={safePlatformUsers}
              onlineUserIds={onlineUserIdsSet}
              followingIds={safeFollowingIds}
              stories={safeStories}
              liveStreams={safeLiveStreams}
              giftLogs={safeGiftLogs}
              siteSettings={siteSettings}
              youtubeTasks={safeYoutubeTasks}
              canAccessAdmin={isAdmin}
              hideAds={isApkMode}
              onOpenWallet={(tab) => {
                setWalletInitialTab(tab || 'buy');
                setIsWalletOpen(true);
              }}
              onClaimDailyBonus={handleClaimDailyBonus}
              dailyBonusClaimedToday={dailyBonusClaimedToday}
              onClaimYoutubeTask={handleClaimYoutubeTask}
              onOpenAuthModal={() => setIsAuthOpen(true)}
              onUpdateAvatar={handleUpdateAvatar}
              onUpdateProfileExtras={handleUpdateProfileExtras}
              onCreateStory={handleUpdateMyStory}
              onToggleFollow={handleToggleFollow}
              onOpenPublicProfile={(userId, fallbackName) =>
                setPublicProfileTarget({ userId, fallbackName })
              }
              onJoinLiveStream={(streamId) => setActiveLiveStreamId(streamId)}
              onNotify={notify}
              onSelectPost={(postId) => {
                setFocusPostId(postId);
                setActiveTab('home');
              }}
              onOpenAdminPanel={() => void handleOpenAdminPanel()}
            />
          </ErrorBoundary>
        )}
      </main>

      {/* Active Full-Screen Voice Room */}
      {activeVoiceRoom && (
        <ErrorBoundary
          fallbackTitle="Səsli otaq bağlandı"
          onReset={() => setActiveVoiceRoomId(null)}
        >
          <VoiceRoomScreen
            room={activeVoiceRoom}
            currentUser={activeProfile}
            giftCatalog={safeGiftCatalog}
            onExit={() => {
              const seats = Array.isArray(activeVoiceRoom.seats)
                ? activeVoiceRoom.seats
                : [];
              if (profile && seats.some((s) => s.occupantId === profile.id)) {
                handleLeaveSeat(activeVoiceRoom.id);
              }
              setActiveVoiceRoomId(null);
              setActiveTab('home');
            }}
            onEndRoom={(roomId) => {
              if (profile) {
                handleLeaveSeat(roomId);
              }
              setVoiceRooms((prev) => prev.filter((r) => r.id !== roomId));
              void syncDeleteVoiceRoom(roomId);
              setActiveVoiceRoomId(null);
              setActiveTab('home');
              notify('Səsli otaq yayımı bitirildi.', 'info');
            }}
            onSyncRoomSeats={handleSyncSingleRoomSeats}
            onSitInSeat={handleSitInSeat}
            onLeaveSeat={handleLeaveSeat}
            onToggleSeatMute={handleToggleSeatMute}
            onToggleSeatCamera={handleToggleSeatCamera}
            onHostToggleSeatMute={handleHostToggleSeatMute}
            onHostKickUser={handleHostKickUser}
            onHostReportOrBlockUser={handleHostReportOrBlockUser}
            onSpinLuckyWheel={handleSpinLuckyWheel}
            onSendMessage={handleSendVoiceRoomMessage}
            onSendGift={handleSendVoiceRoomGift}
            onUpdateRoomSettings={handleUpdateVoiceRoomSettings}
            onUpdateRoomPkState={handleUpdateVoiceRoomPkState}
            onClaimTreasureChest={handleClaimTreasureChest}
            onOpenPublicProfile={(userId, fallbackName) =>
              setPublicProfileTarget({ userId, fallbackName })
            }
            onRemoteGiftReceived={(giftPayload) => {
              const matchedGift =
                (giftPayload.giftId &&
                  safeGiftCatalog.find((g) => g.id === giftPayload.giftId)) ||
                (giftPayload.giftEmoji &&
                  safeGiftCatalog.find((g) => g.emoji === giftPayload.giftEmoji)) || {
                  id: giftPayload.giftId || `remote_${giftPayload.id}`,
                  order: 1,
                  name: giftPayload.giftName || 'Hədiyyə',
                  emoji: giftPayload.giftEmoji || '🎁',
                  cost: giftPayload.giftCost || 100,
                  category: giftPayload.giftCategory || ('luxury' as const),
                  categoryLabel: 'Lüks' as const,
                };
              playGiftSound(matchedGift.category, true);
              setGiftEvent({
                id: `remote_${giftPayload.id}`,
                senderName: giftPayload.senderName,
                creatorName:
                  giftPayload.recipientName || activeVoiceRoom.ownerName,
                gift: matchedGift,
              });
            }}
            onOpenWallet={() => {
              if (!requireAuth('Cüzdandan istifadə etmək üçün daxil olun')) return;
              setIsWalletOpen(true);
            }}
            onPayForVideoAccess={handlePayForVideoAccess}
            onReportUser={handleReportUser}
            onQuizRewardClaimed={(newCoins, added) => {
              if (profile) {
                setProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        coins:
                          typeof newCoins === 'number'
                            ? newCoins
                            : (prev.coins || 0) + (added || 0),
                      }
                    : prev
                );
              }
            }}
          />
        </ErrorBoundary>
      )}

      {/* Active Full-Screen Live Stream */}
      {activeLiveStream && (
        <ErrorBoundary
          fallbackTitle="Canlı yayım bağlandı"
          onReset={() => {
            setActiveLiveStreamId(null);
            setAutoJoinPkStreamId(null);
          }}
        >
          <LiveStreamScreen
            stream={activeLiveStream}
            currentUser={activeProfile}
            onlineUsers={safePlatformUsers}
            giftCatalog={safeGiftCatalog}
            isFollowingHost={safeFollowingIds.includes(activeLiveStream.hostId)}
            autoJoinAsChallenger={autoJoinPkStreamId === activeLiveStream.id}
            onExit={() => {
              setActiveLiveStreamId(null);
              setAutoJoinPkStreamId(null);
              setActiveTab('home');
            }}
            onEndBroadcast={(streamId) => {
              setLiveStreams((prev) => prev.filter((s) => s.id !== streamId));
              void syncDeleteLiveStream(streamId);
              setActiveLiveStreamId(null);
              setAutoJoinPkStreamId(null);
              setActiveTab('home');
              notify('Canlı yayım bitirildi.', 'info');
            }}
            onSendPkInvite={async (opponent, mode) => {
              if (!pkSignalingChannelRef.current || !profile) return false;
              const inviteId = `pki_${Date.now()}_${Math.random()
                .toString(36)
                .slice(2, 6)}`;
              const result = await pkSignalingChannelRef.current.send({
                type: 'broadcast',
                event: 'pk-invite',
                payload: {
                  inviteId,
                  hostStreamId: activeLiveStream.id,
                  hostId: profile.id,
                  hostName: profile.fullName,
                  hostAvatar: profile.avatarUrl || ASSETS.vipAvatar,
                  hostTitle: activeLiveStream.title,
                  hostCover: activeLiveStream.coverUrl,
                  inviteKind: mode === 'guest' ? 'guest' : 'pk',
                  targetUserId: opponent.id,
                },
              });
              return result === 'ok';
            }}
            onToggleFollowHost={() =>
              handleToggleFollow(
                activeLiveStream.hostId,
                activeLiveStream.hostName
              )
            }
            onSendMessage={handleSendLiveMessage}
            onSendGift={handleSendLiveGift}
            onUpdateStreamPkState={handleUpdateLiveStreamPkState}
            onRemoteGiftReceived={(giftPayload) => {
              const matchedGift =
                (giftPayload.giftId &&
                  safeGiftCatalog.find((g) => g.id === giftPayload.giftId)) ||
                (giftPayload.giftEmoji &&
                  safeGiftCatalog.find((g) => g.emoji === giftPayload.giftEmoji)) || {
                  id: giftPayload.giftId || `remote_${giftPayload.id}`,
                  order: 1,
                  name: giftPayload.giftName || 'Hədiyyə',
                  emoji: giftPayload.giftEmoji || '🎁',
                  cost: giftPayload.giftCost || 100,
                  category: giftPayload.giftCategory || ('luxury' as const),
                  categoryLabel: 'Lüks' as const,
                };
              playGiftSound(matchedGift.category, true);
              setGiftEvent({
                id: `remote_${giftPayload.id}`,
                senderName: giftPayload.senderName,
                creatorName:
                  giftPayload.recipientName || activeLiveStream.hostName,
                gift: matchedGift,
              });
            }}
            onOpenWallet={() => {
              if (!requireAuth('Cüzdandan istifadə etmək üçün daxil olun')) return;
              setIsWalletOpen(true);
            }}
            onNotify={notify}
            onReportUser={handleReportUser}
            onQuizRewardClaimed={(newCoins, added) => {
              if (profile) {
                setProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        coins:
                          typeof newCoins === 'number'
                            ? newCoins
                            : (prev.coins || 0) + (added || 0),
                      }
                    : prev
                );
              }
            }}
          />
        </ErrorBoundary>
      )}

      {/* Public Profile Modal */}
      <ErrorBoundary
        fallbackTitle="İstifadəçi profili bağlandı"
        onReset={() => setPublicProfileTarget(null)}
      >
        <PublicProfileModal
          user={resolvedPublicProfileUser}
          posts={safePosts}
          allUsers={safePlatformUsers}
          onlineUserIds={onlineUserIdsSet}
          currentUserCoins={activeProfile.coins}
          currentUserSilverCoins={activeProfile.silverCoins ?? 0}
          currentUserId={profile?.id || ''}
          myFollowingIds={safeFollowingIds}
          stories={safeStories}
          liveStreams={safeLiveStreams}
          giftLogs={safeGiftLogs}
          giftCatalog={safeGiftCatalog}
          onJoinLiveStream={(streamId) => setActiveLiveStreamId(streamId)}
          isSelf={Boolean(
            profile &&
              resolvedPublicProfileUser &&
              profile.id === resolvedPublicProfileUser.id
          )}
          isFollowing={Boolean(
            resolvedPublicProfileUser &&
              safeFollowingIds.includes(resolvedPublicProfileUser.id)
          )}
          isBlocked={Boolean(
            resolvedPublicProfileUser &&
              blockedByMeIds.includes(resolvedPublicProfileUser.id)
          )}
          onClose={() => setPublicProfileTarget(null)}
          onToggleFollow={handleToggleFollow}
          onToggleBlock={handleToggleBlockUser}
          onReportUser={handleReportUser}
          onSendMessage={(userId) => {
            if (!requireAuth('Mesaj yazmaq üçün daxil olun')) return;
            setPublicProfileTarget(null);
            setActiveVoiceRoomId(null);
            setActiveTab('inbox');
            handleSelectChatFriend(userId);
          }}
          onSendGift={handleSendProfileGift}
          onSelectPost={(postId) => {
            setPublicProfileTarget(null);
            setFocusPostId(postId);
            setActiveTab('home');
          }}
          onSelectUserProfile={(userId, fallbackName) =>
            setPublicProfileTarget({ userId, fallbackName })
          }
          onOpenWallet={() => {
            if (!requireAuth('Cüzdandan istifadə etmək üçün daxil olun')) return;
            setWalletInitialTab('buy');
            setIsWalletOpen(true);
          }}
          onNotify={notify}
        />
      </ErrorBoundary>

      {/* Center "+" TikTok/Reels Create Post & Status Modal */}
      <ErrorBoundary
        fallbackTitle="Paylaşım pəncərəsi bağlandı"
        onReset={() => {
          setIsCreateOpen(false);
          setCreateInitialSound(null);
        }}
      >
        <CreatePostModal
          isOpen={isCreateOpen && Boolean(profile)}
          initialMode={createInitialMode}
          initialSound={createInitialSound}
          currentUserId={profile?.id}
          myActiveStoriesCount24h={safeStories.filter((s) => s.userId === profile?.id).length}
          onClose={() => {
            setIsCreateOpen(false);
            setCreateInitialSound(null);
          }}
          onPublishPost={handlePublishPostFromModal}
          onPublishStory={handlePublishStoryFromModal}
          onStartLiveStream={handleStartLiveStream}
          onOpenVoiceRoomModal={() => setRoomCreateMode('voice')}
          onValidateText={(text, label) =>
            validateAndModerateText(text, label) !== null
          }
        />
      </ErrorBoundary>

      {/* Voice Room / Live Stream Creation Modal (Rooms Hub) */}
      <ErrorBoundary
        fallbackTitle="Otaq yaratma pəncərəsi bağlandı"
        onReset={() => setRoomCreateMode(null)}
      >
        <CreateRoomModal
          isOpen={roomCreateMode !== null && Boolean(profile)}
          mode={roomCreateMode || 'voice'}
          onClose={() => setRoomCreateMode(null)}
          onCreateVoiceRoom={handleCreateVoiceRoom}
          onStartLiveStream={handleStartLiveStream}
          onValidateText={(text, label) =>
            validateAndModerateText(text, label) !== null
          }
        />
      </ErrorBoundary>

      {/* Secure Coin Store & Withdraw Modal */}
      {profile && (
        <ErrorBoundary
          fallbackTitle="Balans pəncərəsi bağlandı"
          onReset={() => setIsWalletOpen(false)}
        >
          <WalletModal
            isOpen={isWalletOpen}
            initialTab={walletInitialTab}
            onClose={() => {
              setIsWalletOpen(false);
              setWalletInitialTab('buy');
            }}
            profile={profile}
            paymentSettings={paymentSettings}
            coinPackages={safeCoinPackages}
            paymentRequests={safePaymentRequests}
            withdrawalRequests={safeWithdrawalRequests}
            onSubmitPaymentReceipt={handleSubmitPaymentReceipt}
            onSubmitWithdrawal={handleSubmitWithdrawal}
            onNotify={(msg, type) => notify(msg, type || 'info')}
          />
        </ErrorBoundary>
      )}

      {/* Profile Edit / Sign Out Modal */}
      {profile && (
        <ErrorBoundary
          fallbackTitle="Profil pəncərəsi bağlandı"
          onReset={() => setIsAuthOpen(false)}
        >
          <SimpleAuthModal
            isOpen={isAuthOpen}
            profile={profile}
            onClose={() => setIsAuthOpen(false)}
            onUpdateProfile={(updates) => {
              if (updates.fullName !== undefined) {
                const okName = validateAndModerateText(
                  updates.fullName,
                  'Ad Soyad',
                  'update_profile'
                );
                if (!okName) return false;
              }
              if (updates.bio !== undefined && updates.bio.trim()) {
                const okBio = validateAndModerateText(updates.bio, 'Bio');
                if (!okBio) return false;
              }
              const updatedSelf: UserProfile = {
                ...profile,
                ...updates,
                fullName: sanitizeText(updates.fullName ?? profile.fullName, 80) || profile.fullName,
                bio: sanitizeText(updates.bio ?? profile.bio, 300),
                avatarUrl: sanitizeSafeUrl(updates.avatarUrl ?? profile.avatarUrl) || profile.avatarUrl,
              };
              setProfile(updatedSelf);
              void syncUpsertProfile(updatedSelf);
              notify('Profil yeniləndi!', 'success');
              return true;
            }}
            onSignOut={() => {
              if (activeVoiceRoomId) {
                handleLeaveSeat(activeVoiceRoomId);
              }
              void syncUpsertProfile({ ...profile, isOnline: false });
              setIsAdminOpen(false);
              setIsWalletOpen(false);
              setIsCreateOpen(false);
              setIsAuthOpen(false);
              setActiveVoiceRoomId(null);
              setActiveLiveStreamId(null);
              setActiveChatFriendId(null);
              setActiveTab('home');
              try {
                logoutOneSignal();
              } catch {
                // Ignore OneSignal errors
              }
              void supabase?.auth.signOut();
              setProfile(null);
              notify('Hesabdan çıxış edildi');
            }}
            onDeleteAccount={async () => {
              const targetUserId = profile?.id;
              if (!targetUserId) return;
              const res = await syncDeleteMyAccountRpc(targetUserId as string);
              if (!res.ok) {
                notify(res.message, 'error');
                return;
              }
              if (activeVoiceRoomId) {
                handleLeaveSeat(activeVoiceRoomId);
              }
              setIsAdminOpen(false);
              setIsWalletOpen(false);
              setIsCreateOpen(false);
              setIsAuthOpen(false);
              setActiveVoiceRoomId(null);
              setActiveLiveStreamId(null);
              setActiveChatFriendId(null);
              setActiveTab('home');
              try {
                logoutOneSignal();
              } catch {
                // Ignore OneSignal errors
              }
              try {
                void supabase?.auth.signOut();
              } catch {
                // Ignore signOut error
              }
              setProfile(null);
              notify('Hesabınız və bütün məlumatlarınız həmişəlik silindi.', 'success');
            }}
          />
        </ErrorBoundary>
      )}

      {/* Guest Mode Auth Prompt Modal (closable overlay when guests trigger protected actions) */}
      {isAuthGateModalOpen && !profile && (
        <ErrorBoundary
          fallbackTitle="Giriş ekranı bağlandı"
          onReset={() => setIsAuthGateModalOpen(false)}
        >
          <AuthGateScreen
            isModal
            onClose={() => setIsAuthGateModalOpen(false)}
            siteName={siteSettings?.siteName || 'PulTok'}
            apkDownloadUrl={integrationsConfig?.apkDownloadUrl}
            hideApkButton={isApkMode}
            onLocalAuthSuccess={handleLocalAuthSuccess}
          />
        </ErrorBoundary>
      )}

      {/* Supabase PASSWORD_RECOVERY Modal ("Yeni şifrə təyin et") */}
      <ErrorBoundary
        fallbackTitle="Şifrə yeniləmə pəncərəsi bağlandı"
        onReset={() => setIsResetPasswordOpen(false)}
      >
        <ResetPasswordModal
          isOpen={isResetPasswordOpen}
          onClose={() => {
            setIsResetPasswordOpen(false);
            try {
              if (window.location.hash.includes('type=recovery') || window.location.search.includes('type=recovery')) {
                window.history.replaceState({ page: 'home' }, '', window.location.pathname);
              }
            } catch {
              // Ignore history errors
            }
          }}
          onSuccess={() => {
            notify('Yeni şifrəniz uğurla təyin edildi!', 'success');
          }}
        />
      </ErrorBoundary>

      {/* Role-Based Full-Authority Admin Panel Modal */}
      {(isAdmin || isAdminOpen) && profile && (
        <ErrorBoundary
          fallbackTitle="Admin paneli bağlandı"
          onReset={() => setIsAdminOpen(false)}
        >
          <AdminPanelModal
            isOpen={isAdminOpen}
            currentUser={profile}
            users={safePlatformUsers}
            voiceRooms={safeVoiceRooms}
            liveStreams={safeLiveStreams}
            posts={safePosts}
            giftCatalog={safeGiftCatalog}
            coinPackages={safeCoinPackages}
            siteSettings={siteSettings}
            paymentSettings={paymentSettings}
            paymentRequests={safePaymentRequests}
            withdrawalRequests={safeWithdrawalRequests}
            giftLogs={safeGiftLogs}
            postReports={safePostReports}
            userReports={userReports}
            supportMessages={safeSupportMessages}
            youtubeTasks={safeYoutubeTasks}
            affiliateProducts={safeAffiliateProducts}
            integrationsConfig={integrationsConfig}
            totalGiftCoinsVolume={giftStats.volume}
            totalGiftsSentCount={giftStats.count}
            onClose={() => setIsAdminOpen(false)}
            onGiveCoins={handleAdminGiveCoins}
            onUpdateUser={handleAdminUpdateUser}
            onToggleBan={handleAdminToggleBan}
            onToggleAdminRole={handleAdminToggleRole}
            onDeleteUser={handleAdminDeleteUser}
            onApprovePaymentOrder={handleApprovePaymentOrder}
            onRejectPaymentOrder={handleRejectPaymentOrder}
            onUpdateWithdrawalStatus={handleUpdateWithdrawalStatus}
            onUpdatePaymentSettings={handleUpdatePaymentSettings}
            onUpdateVoiceRoom={handleAdminUpdateVoiceRoom}
            onCloseVoiceRoom={handleAdminCloseVoiceRoom}
            onUpdateLiveStream={handleAdminUpdateLiveStream}
            onCloseLiveStream={handleAdminCloseLiveStream}
            onCreatePost={(payload) => {
              void handlePublishPostFromModal(payload).then((res) => {
                if (!res.ok && res.error) {
                  notify(res.error, 'error');
                }
              });
            }}
            onUpdatePost={handleAdminUpdatePost}
            onDeletePost={handleAdminDeletePost}
            onResolvePostReport={handleResolvePostReport}
            onBanReportedUser={handleBanReportedUser}
            onResolveUserReport={handleResolveUserReport}
            onReplySupportMessage={handleReplySupportMessage}
            onAddYouTubeTask={handleAddYouTubeTask}
            onDeleteYouTubeTask={handleDeleteYouTubeTask}
            onAddAffiliateProduct={handleAddAffiliateProduct}
            onDeleteAffiliateProduct={handleDeleteAffiliateProduct}
            onUpdateIntegrationsConfig={handleUpdateIntegrationsConfig}
            onSendAnnouncement={handleSendAnnouncement}
            onUpdateGift={handleAdminUpdateGift}
            onAddGift={handleAdminAddGift}
            onUpdateCoinPackage={handleAdminUpdateCoinPackage}
            onUpdateSiteSettings={handleAdminUpdateSiteSettings}
          />
        </ErrorBoundary>
      )}

      {/* Weekly Leaderboard Modal */}
      <WeeklyLeaderboardModal
        isOpen={isLeaderboardOpen}
        users={safePlatformUsers}
        currentUserId={profile?.id}
        onClose={() => setIsLeaderboardOpen(false)}
        onOpenPublicProfile={(userId: string, fallbackName?: string) => {
          setIsLeaderboardOpen(false);
          setPublicProfileTarget({ userId, fallbackName });
        }}
      />

      {/* Standalone Global Game Hub Modal (accessible from Home & Rooms without entering a room) */}
      <ErrorBoundary
        fallbackTitle="Oyun mərkəzi bağlandı"
        onReset={() => setIsGlobalGameHubOpen(false)}
      >
        <GameHubModal
          isOpen={isGlobalGameHubOpen}
          roomId="global_hub"
          currentUserName={activeProfile.fullName}
          currentUserId={profile?.id || 'guest'}
          currentUserFlag={activeProfile.countryFlag || '🇦🇿'}
          currentUserAvatarUrl={activeProfile.avatarUrl || ''}
          onClose={() => setIsGlobalGameHubOpen(false)}
        />
      </ErrorBoundary>

      {/* Private Voice Room PIN Prompt Modal */}
      {pinPromptRoom && (
        <div
          className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmRoomPin}
            className="w-full max-w-sm rounded-3xl bg-[#0F0B1E] border border-amber-400/40 shadow-2xl p-5 space-y-4 text-white"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold truncate">Şəxsi Otaq Kodu</h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    🔒 {pinPromptRoom.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Bağla"
                onClick={() => {
                  setPinPromptRoom(null);
                  setPinInput('');
                  setPinError(null);
                }}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={6}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                if (pinError) setPinError(null);
              }}
              placeholder="4–6 rəqəmli kod"
              className="w-full min-h-[48px] rounded-xl border border-white/15 bg-black/50 px-4 text-center text-base font-extrabold tracking-[0.35em] text-white placeholder:text-xs placeholder:tracking-normal placeholder:font-medium focus:border-amber-400 focus:outline-none"
            />

            {pinError && (
              <p role="alert" className="text-xs font-bold text-rose-300 text-center">
                {pinError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPinPromptRoom(null);
                  setPinInput('');
                  setPinError(null);
                }}
                className="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
              >
                Ləğv et
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                Otağa Gir
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Full-Screen Virtual Gift Celebration */}
      <ErrorBoundary
        fallbackTitle="Hədiyyə effekti bağlandı"
        onReset={() => setGiftEvent(null)}
      >
        <GiftCelebrationOverlay
          event={giftEvent}
          soundEnabled={true}
          onComplete={() => setGiftEvent(null)}
        />
      </ErrorBoundary>

      {/* Incoming Live PK Battle Invite Modal */}
      {profile && incomingPkInvite && (
        <div
          className="fixed inset-0 z-[145] bg-black/80 backdrop-blur-lg flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Gələn PK Dəvəti"
        >
          <div className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#161E35] to-[#0A0F1D] p-6 text-center space-y-5 shadow-2xl">
            <div className="relative mx-auto w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-rose-500 via-amber-400 to-cyan-400 shadow-[0_0_28px_rgba(244,63,94,0.6)]">
              <img
                src={incomingPkInvite.hostAvatar || ASSETS.vipAvatar}
                alt={incomingPkInvite.hostName}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover border-2 border-[#0A0F1D]"
              />
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[10px] font-black inline-flex items-center gap-1 shadow whitespace-nowrap">
                <Swords className="w-3 h-3" />
                <span>
                  {incomingPkInvite.inviteKind === 'guest'
                    ? 'QONAQ DƏVƏTİ'
                    : 'PK DƏVƏTİ'}
                </span>
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-lg font-extrabold text-white">
                {incomingPkInvite.hostName}
              </h3>
              <p className="text-xs text-slate-300">
                {incomingPkInvite.inviteKind === 'guest'
                  ? 'Sizi ortaq canlı yayım ekranına (qonaq kimi) dəvət edir!'
                  : 'Sizi 5 dəqiqəlik Canlı PK döyüşünə dəvət edir!'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  const inv = incomingPkInvite;
                  setIncomingPkInvite(null);
                  if (pkSignalingChannelRef.current) {
                    void pkSignalingChannelRef.current.send({
                      type: 'broadcast',
                      event: 'pk-response',
                      payload: {
                        inviteId: inv.inviteId,
                        hostStreamId: inv.hostStreamId,
                        hostId: inv.hostId,
                        accepted: false,
                        opponentId: profile.id,
                        opponentName: profile.fullName,
                        opponentAvatar: profile.avatarUrl,
                      },
                    });
                  }
                }}
                className="min-h-[46px] rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-lg shadow-rose-600/35 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Rədd Et</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const inv = incomingPkInvite;
                  const startMs = Date.now();
                  const nextPk: PkBattleState = {
                    active: true,
                    mode: 'video',
                    startedAtMs: startMs,
                    durationSec: 300,
                    seat1Score: 0,
                    seat2Score: 0,
                    leftName: inv.hostName,
                    rightName: profile.fullName,
                    leftAvatar: inv.hostAvatar || ASSETS.vipAvatar,
                    rightAvatar: profile.avatarUrl || ASSETS.vipAvatar,
                    rightUserId: profile.id,
                  };
                  setIncomingPkInvite(null);

                  setLiveStreams((prev) => {
                    const exists = prev.some((s) => s.id === inv.hostStreamId);
                    if (exists) {
                      return prev.map((s) =>
                        s.id === inv.hostStreamId ? { ...s, pkState: nextPk } : s
                      );
                    }
                    const synthesized: LiveStreamRoom = {
                      id: inv.hostStreamId,
                      title: inv.hostTitle || `${inv.hostName} · Canlı Yayım`,
                      hostId: inv.hostId,
                      hostName: inv.hostName,
                      hostUsername: '',
                      hostAvatarUrl: inv.hostAvatar || ASSETS.vipAvatar,
                      coverUrl: inv.hostCover || inv.hostAvatar || ASSETS.coverBaku,
                      viewerCount: 2,
                      totalDiamonds: 0,
                      isHostSelf: false,
                      messages: [],
                      pkState: nextPk,
                    };
                    return [synthesized, ...prev];
                  });

                  if (pkSignalingChannelRef.current) {
                    void pkSignalingChannelRef.current.send({
                      type: 'broadcast',
                      event: 'pk-response',
                      payload: {
                        inviteId: inv.inviteId,
                        hostStreamId: inv.hostStreamId,
                        hostId: inv.hostId,
                        accepted: true,
                        opponentId: profile.id,
                        opponentName: profile.fullName,
                        opponentAvatar: profile.avatarUrl || ASSETS.vipAvatar,
                      },
                    });
                  }
                  setAutoJoinPkStreamId(inv.hostStreamId);
                  setActiveLiveStreamId(inv.hostStreamId);
                }}
                className="min-h-[46px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/35 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Qəbul Et</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PulTok Incoming Voice/Video Call Screen */}
      {profile && (
        <ErrorBoundary
          fallbackTitle="Gələn zəng pəncərəsi bağlandı"
          onReset={() => setIncomingCall(null)}
        >
          <IncomingCallModal
            incomingCall={incomingCall}
            friend={
              incomingCall
                ? inboxFriends.find((f) => f.id === incomingCall.callerId) || {
                    id: incomingCall.callerId,
                    name: incomingCall.callerName,
                    username: incomingCall.callerId.slice(0, 8),
                    avatarUrl: incomingCall.callerAvatar,
                    isOnline: onlineUserIdsSet.has(incomingCall.callerId),
                    noteText: '',
                    lastSeen: onlineUserIdsSet.has(incomingCall.callerId)
                      ? 'Onlayn'
                      : 'Oflayn',
                  }
                : null
            }
            onAccept={handleAcceptIncomingCall}
            onReject={handleRejectIncomingCall}
          />
        </ErrorBoundary>
      )}

      {/* Active 1-on-1 ZEGOCLOUD Voice/Video Call Modal */}
      {profile && (
        <ErrorBoundary
          fallbackTitle="Zəng ekranı bağlandı"
          onReset={() => setActiveCall(null)}
        >
          <DmVideoCallModal
            isOpen={activeCall !== null}
            friend={activeCall?.friend || null}
            callMode={activeCall?.callType || 'video'}
            currentUserId={profile.id}
            currentUserAvatarUrl={profile.avatarUrl}
            currentUserName={profile.fullName}
            currentUserCoins={profile.coins ?? 0}
            roomId={activeCall?.roomId}
            callStatus={activeCall?.status}
            onClose={handleEndActiveCall}
            onOpenWallet={() => setIsWalletOpen(true)}
            onPayForVideoAccess={handlePayForVideoAccess}
          />
        </ErrorBoundary>
      )}

      {/* Slim Borderless Bottom Ad Banner (rendered only when active ad code exists) */}
      <SponsoredAdSlot
        clientId={integrationsConfig?.adSenseClientId}
        enabled={Boolean(
          integrationsConfig?.adSenseEnabled &&
            (integrationsConfig?.adSenseClientId || '').trim() &&
            !isApkMode &&
            !activeVoiceRoom &&
            !activeLiveStream &&
            !isWalletOpen &&
            !isAdminOpen &&
            !isCreateOpen
        )}
        placement="pultok-bottom-bar"
      />

      {/* Lightweight Toast Notification */}
      {toast && toast.type !== 'error' && (
        <div
          key={toast.id}
          role="status"
          className="fixed top-[max(14px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[110] px-4 py-2.5 rounded-2xl border border-white/15 bg-[#121728]/95 backdrop-blur-lg shadow-2xl flex items-center gap-2 text-xs font-bold text-white max-w-[90vw]"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
