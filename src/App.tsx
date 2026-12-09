import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { BottomNavBar } from './components/BottomNavBar';
import { CreateActionModal, type CreateModalStep } from './components/CreateActionModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GiftCelebrationOverlay } from './components/GiftCelebrationOverlay';
import { HomeFeedView } from './components/HomeFeedView';
import { InboxView } from './components/InboxView';
import { LiveStreamScreen } from './components/LiveStreamScreen';
import { ProfileView } from './components/ProfileView';
import { RoomsHubView } from './components/RoomsHubView';
import { SimpleAuthModal } from './components/SimpleAuthModal';
import { VoiceRoomScreen } from './components/VoiceRoomScreen';
import { WalletModal } from './components/WalletModal';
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
import { safeReadStorage, safeWriteStorage } from './lib/storage';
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
  PlatformIntegrationsConfig,
  PostReportItem,
  SiteSettings,
  SupportMessageItem,
  UserProfile,
  VoiceRoom,
  WithdrawalRequest,
  YouTubeTaskItem,
} from './types/pultok';

const KEYS = {
  profile: 'pultok_v3_profile',
  posts: 'pultok_v3_posts',
  following: 'pultok_v3_following',
  voiceRooms: 'pultok_v3_voice_rooms',
  liveStreams: 'pultok_v3_live_streams',
  threads: 'pultok_v3_threads',
  notifications: 'pultok_v3_notifications',
  paymentRequests: 'pultok_v3_payment_requests',
  withdrawalRequests: 'pultok_v3_withdrawal_requests',
  platformUsers: 'pultok_v3_platform_users',
  giftStats: 'pultok_v3_gift_stats',
  giftCatalog: 'pultok_v3_gift_catalog',
  coinPackages: 'pultok_v3_coin_packages',
  siteSettings: 'pultok_v3_site_settings',
  paymentSettings: 'pultok_v3_payment_settings',
  giftLogs: 'pultok_v3_gift_logs',
  postReports: 'pultok_v3_post_reports',
  supportMessages: 'pultok_v3_support_messages',
  youtubeTasks: 'pultok_v3_youtube_tasks',
  affiliateProducts: 'pultok_v3_affiliate_products',
  integrationsConfig: 'pultok_v3_integrations_config',
};

interface ToastBanner {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [focusPostId, setFocusPostId] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() => {
    const stored = safeReadStorage<UserProfile>(KEYS.profile, DEFAULT_USER_PROFILE);
    if (stored.id === DEFAULT_USER_PROFILE.id) {
      return {
        ...stored,
        email: OWNER_EMAIL,
        role: 'owner',
        isBanned: false,
      };
    }
    return stored;
  });
  const [platformUsers, setPlatformUsers] = useState<UserProfile[]>(() =>
    safeReadStorage<UserProfile[]>(KEYS.platformUsers, INITIAL_PLATFORM_USERS)
  );
  const [giftStats, setGiftStats] = useState<{ volume: number; count: number }>(() =>
    safeReadStorage<{ volume: number; count: number }>(KEYS.giftStats, {
      volume: 5350,
      count: 24,
    })
  );
  const [posts, setPosts] = useState<FeedPost[]>(() =>
    safeReadStorage<FeedPost[]>(KEYS.posts, INITIAL_FEED_POSTS)
  );
  const [followingIds, setFollowingIds] = useState<string[]>(() =>
    safeReadStorage<string[]>(KEYS.following, ['creator_leyla'])
  );
  const [voiceRooms, setVoiceRooms] = useState<VoiceRoom[]>(() =>
    safeReadStorage<VoiceRoom[]>(KEYS.voiceRooms, INITIAL_VOICE_ROOMS)
  );
  const [liveStreams, setLiveStreams] = useState<LiveStreamRoom[]>(() =>
    safeReadStorage<LiveStreamRoom[]>(KEYS.liveStreams, INITIAL_LIVE_STREAMS)
  );
  const [friends] = useState<InboxFriend[]>(INITIAL_INBOX_FRIENDS);
  const [notifications, setNotifications] = useState<InboxNotification[]>(() =>
    safeReadStorage<InboxNotification[]>(KEYS.notifications, INITIAL_INBOX_NOTIFICATIONS)
  );
  const [threads, setThreads] = useState<ChatThread[]>(() =>
    safeReadStorage<ChatThread[]>(KEYS.threads, INITIAL_CHAT_THREADS)
  );

  const [paymentRequests, setPaymentRequests] = useState<PaymentReceiptRequest[]>(() =>
    safeReadStorage<PaymentReceiptRequest[]>(KEYS.paymentRequests, [])
  );
  const [withdrawalRequests, setWithdrawalRequests] = useState<WithdrawalRequest[]>(() =>
    safeReadStorage<WithdrawalRequest[]>(KEYS.withdrawalRequests, [])
  );
  const [giftCatalog, setGiftCatalog] = useState<GiftDefinition[]>(() =>
    safeReadStorage<GiftDefinition[]>(KEYS.giftCatalog, GIFT_CATALOG)
  );
  const [coinPackages, setCoinPackages] = useState<CoinPackage[]>(() =>
    safeReadStorage<CoinPackage[]>(KEYS.coinPackages, COIN_PACKAGES)
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() =>
    safeReadStorage<SiteSettings>(KEYS.siteSettings, DEFAULT_SITE_SETTINGS)
  );
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettingsConfig>(() =>
    safeReadStorage<PaymentSettingsConfig>(
      KEYS.paymentSettings,
      INITIAL_PAYMENT_SETTINGS
    )
  );
  const [giftLogs, setGiftLogs] = useState<GiftLogEntry[]>(() =>
    safeReadStorage<GiftLogEntry[]>(KEYS.giftLogs, INITIAL_GIFT_LOGS)
  );
  const [postReports, setPostReports] = useState<PostReportItem[]>(() =>
    safeReadStorage<PostReportItem[]>(KEYS.postReports, INITIAL_POST_REPORTS)
  );
  const [supportMessages, setSupportMessages] = useState<SupportMessageItem[]>(() =>
    safeReadStorage<SupportMessageItem[]>(
      KEYS.supportMessages,
      INITIAL_SUPPORT_MESSAGES
    )
  );
  const [youtubeTasks, setYoutubeTasks] = useState<YouTubeTaskItem[]>(() =>
    safeReadStorage<YouTubeTaskItem[]>(KEYS.youtubeTasks, INITIAL_YOUTUBE_TASKS)
  );
  const [affiliateProducts, setAffiliateProducts] = useState<
    AffiliateProductItem[]
  >(() =>
    safeReadStorage<AffiliateProductItem[]>(
      KEYS.affiliateProducts,
      INITIAL_AFFILIATE_PRODUCTS
    )
  );
  const [integrationsConfig, setIntegrationsConfig] =
    useState<PlatformIntegrationsConfig>(() =>
      safeReadStorage<PlatformIntegrationsConfig>(
        KEYS.integrationsConfig,
        INITIAL_INTEGRATIONS_CONFIG
      )
    );

  // Active Screen / Modal States
  const [activeVoiceRoomId, setActiveVoiceRoomId] = useState<string | null>(null);
  const [activeLiveStreamId, setActiveLiveStreamId] = useState<string | null>(null);
  const [activeChatFriendId, setActiveChatFriendId] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialStep, setCreateInitialStep] = useState<CreateModalStep>('menu');
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const [giftEvent, setGiftEvent] = useState<GiftCelebrationEvent | null>(null);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist core slices safely
  useEffect(() => {
    safeWriteStorage(KEYS.profile, profile);
  }, [profile]);

  useEffect(() => {
    safeWriteStorage(KEYS.posts, posts);
  }, [posts]);

  useEffect(() => {
    safeWriteStorage(KEYS.following, followingIds);
  }, [followingIds]);

  useEffect(() => {
    safeWriteStorage(KEYS.voiceRooms, voiceRooms);
  }, [voiceRooms]);

  useEffect(() => {
    safeWriteStorage(KEYS.liveStreams, liveStreams);
  }, [liveStreams]);

  useEffect(() => {
    safeWriteStorage(KEYS.threads, threads);
  }, [threads]);

  useEffect(() => {
    safeWriteStorage(KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    safeWriteStorage(KEYS.paymentRequests, paymentRequests);
  }, [paymentRequests]);

  useEffect(() => {
    safeWriteStorage(KEYS.withdrawalRequests, withdrawalRequests);
  }, [withdrawalRequests]);

  useEffect(() => {
    safeWriteStorage(KEYS.platformUsers, platformUsers);
  }, [platformUsers]);

  useEffect(() => {
    safeWriteStorage(KEYS.giftStats, giftStats);
  }, [giftStats]);

  useEffect(() => {
    safeWriteStorage(KEYS.giftCatalog, giftCatalog);
  }, [giftCatalog]);

  useEffect(() => {
    safeWriteStorage(KEYS.coinPackages, coinPackages);
  }, [coinPackages]);

  useEffect(() => {
    safeWriteStorage(KEYS.siteSettings, siteSettings);
    if (siteSettings.siteName?.trim()) {
      document.title = `${siteSettings.siteName.trim()} — Canlı Yayım və Səsli Söhbət`;
    }
  }, [siteSettings]);

  useEffect(() => {
    safeWriteStorage(KEYS.paymentSettings, paymentSettings);
  }, [paymentSettings]);

  useEffect(() => {
    safeWriteStorage(KEYS.giftLogs, giftLogs);
  }, [giftLogs]);

  useEffect(() => {
    safeWriteStorage(KEYS.postReports, postReports);
  }, [postReports]);

  useEffect(() => {
    safeWriteStorage(KEYS.supportMessages, supportMessages);
  }, [supportMessages]);

  useEffect(() => {
    safeWriteStorage(KEYS.youtubeTasks, youtubeTasks);
  }, [youtubeTasks]);

  useEffect(() => {
    safeWriteStorage(KEYS.affiliateProducts, affiliateProducts);
  }, [affiliateProducts]);

  useEffect(() => {
    safeWriteStorage(KEYS.integrationsConfig, integrationsConfig);
  }, [integrationsConfig]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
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

  const unreadMessagesCount = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0),
    [threads]
  );

  const activeVoiceRoom = useMemo(
    () => voiceRooms.find((r) => r.id === activeVoiceRoomId) || null,
    [voiceRooms, activeVoiceRoomId]
  );

  const activeLiveStream = useMemo(
    () => liveStreams.find((s) => s.id === activeLiveStreamId) || null,
    [liveStreams, activeLiveStreamId]
  );

  // Extended isAdmin check: owner (izzetnovruzov898@gmail.com), 'admin'/'superadmin', or preview mode
  const isPreviewEnv =
    typeof window !== 'undefined' &&
    (window.location.hostname.includes('ais-') ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  const isAdmin =
    profile.email?.toLowerCase() === OWNER_EMAIL ||
    profile.role === 'owner' ||
    profile.role === 'superadmin' ||
    profile.role === 'admin' ||
    isPreviewEnv;

  // Gift Spending Helper (also records to giftLogs)
  const spendCoinsAndCelebrate = useCallback(
    (
      gift: GiftDefinition,
      recipientName: string,
      locationLabel = 'Platforma'
    ): boolean => {
      if (profile.coins < gift.cost) {
        notify('Balansınızda kifayət qədər sikkə yoxdur.', 'error');
        return false;
      }

      setProfile((prev) => ({
        ...prev,
        coins: Math.max(0, prev.coins - gift.cost),
      }));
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
          location: locationLabel,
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
      return true;
    },
    [profile.coins, profile.fullName, notify]
  );

  // Admin Handlers (Owner is untouchable)
  const handleAdminGiveCoins = (userId: string, amount: number) => {
    setPlatformUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, coins: u.coins + amount } : u))
    );
    if (profile.id === userId) {
      setProfile((prev) => ({ ...prev, coins: prev.coins + amount }));
    }
    notify(`+${amount} Coin yükləndi!`, 'success');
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
        return { ...u, isBanned: !u.isBanned };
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
        if (profile.id === userId) {
          setProfile((p) => ({ ...p, role: nextRole }));
        }
        return { ...u, role: nextRole };
      })
    );
    notify('İstifadəçi adminlik statusu yeniləndi', 'success');
  };

  const handleAdminCloseVoiceRoom = (roomId: string) => {
    setVoiceRooms((prev) => prev.filter((r) => r.id !== roomId));
    if (activeVoiceRoomId === roomId) {
      setActiveVoiceRoomId(null);
    }
    notify('Səsli otaq admin tərəfindən bağlandı', 'success');
  };

  const handleAdminCloseLiveStream = (streamId: string) => {
    setLiveStreams((prev) => prev.filter((s) => s.id !== streamId));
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
      prev.map((u) => (u.id === userId ? { ...u, ...updates } : u))
    );
    if (profile.id === userId) {
      setProfile((prev) => ({ ...prev, ...updates }));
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
    if (profile.id === userId) {
      setProfile({
        ...DEFAULT_USER_PROFILE,
        id: 'guest',
        fullName: 'Qonaq İstifadəçi',
        username: 'qonaq',
        email: '',
        coins: 0,
        withdrawableCoins: 0,
        diamonds: 0,
        role: 'user',
      });
    }
    notify('İstifadəçi hesabı silindi', 'success');
  };

  const handleApprovePaymentOrder = (orderId: string) => {
    const order = paymentRequests.find((r) => r.id === orderId);
    if (!order || order.status !== 'Gözləmədə') return;

    setPaymentRequests((prev) =>
      prev.map((r) =>
        r.id === orderId ? { ...r, status: 'Təsdiqləndi' } : r
      )
    );
    handleAdminGiveCoins(order.userId, order.packageCoins);
  };

  const handleRejectPaymentOrder = (orderId: string) => {
    setPaymentRequests((prev) =>
      prev.map((r) =>
        r.id === orderId ? { ...r, status: 'Rədd edildi' } : r
      )
    );
    notify('Ödəniş sifarişi rədd edildi');
  };

  const handleUpdateWithdrawalStatus = (
    withdrawalId: string,
    status: 'Ödənildi' | 'Rədd edildi'
  ) => {
    const wd = withdrawalRequests.find((w) => w.id === withdrawalId);
    if (!wd || wd.status !== 'Gözləmədə') return;

    setWithdrawalRequests((prev) =>
      prev.map((w) => (w.id === withdrawalId ? { ...w, status } : w))
    );
    if (status === 'Rədd edildi' && wd.userId === profile.id) {
      setProfile((prev) => ({
        ...prev,
        withdrawableCoins: prev.withdrawableCoins + wd.amountCoins,
      }));
    }
    notify(
      status === 'Ödənildi'
        ? 'Çıxarış ödənildi kimi işarələndi!'
        : 'Çıxarış rədd edildi və balans geri qaytarıldı',
      status === 'Ödənildi' ? 'success' : 'info'
    );
  };

  const handleUpdatePaymentSettings = (updates: PaymentSettingsConfig) => {
    setPaymentSettings(updates);
    notify('Ödəniş kartı və hesab ayarları yadda saxlanıldı!', 'success');
  };

  const handleResolvePostReport = (reportId: string) => {
    setPostReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'Həll edildi' } : r))
    );
    notify('Şikayət həll edildi', 'success');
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
    rewardCoins: number;
  }) => {
    setYoutubeTasks((prev) => [
      { id: `yt_${Date.now()}`, ...payload, active: true },
      ...prev,
    ]);
    notify('YouTube tapşırığı əlavə edildi', 'success');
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
    setIntegrationsConfig(updates);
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
      prev.map((r) => (r.id === roomId ? { ...r, ...updates } : r))
    );
    notify('Səsli otaq yeniləndi', 'success');
  };

  const handleAdminUpdateLiveStream = (
    streamId: string,
    updates: { title: string }
  ) => {
    setLiveStreams((prev) =>
      prev.map((s) => (s.id === streamId ? { ...s, ...updates } : s))
    );
    notify('Canlı yayım yeniləndi', 'success');
  };

  const handleAdminUpdatePost = (
    postId: string,
    updates: { caption: string }
  ) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, ...updates } : p))
    );
    notify('Post yeniləndi', 'success');
  };

  const handleAdminDeletePost = (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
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
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.isLiked;
        return {
          ...post,
          isLiked: nextLiked,
          likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
        };
      })
    );
  };

  const handleToggleBookmark = (postId: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextBookmarked = !post.isBookmarked;
        return {
          ...post,
          isBookmarked: nextBookmarked,
          bookmarksCount: Math.max(0, post.bookmarksCount + (nextBookmarked ? 1 : -1)),
        };
      })
    );
    notify('Əlfəcin yeniləndi', 'success');
  };

  const handleAddComment = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          commentsCount: post.commentsCount + 1,
          comments: [
            ...post.comments,
            {
              id: `c_${Date.now()}`,
              authorName: profile.fullName,
              authorUsername: profile.username,
              authorAvatarUrl: profile.avatarUrl,
              text,
              createdAt: 'İndi',
            },
          ],
        };
      })
    );
  };

  const handleSharePost = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, sharesCount: p.sharesCount + 1 } : p
      )
    );
    const shareUrl = `${window.location.origin}/?post=${postId}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    notify('Paylaşım linki kopyalandı!', 'success');
  };

  const handleToggleFollow = (authorId: string, authorName: string) => {
    if (authorId === profile.id) return;
    setFollowingIds((prev) => {
      const exists = prev.includes(authorId);
      const next = exists
        ? prev.filter((id) => id !== authorId)
        : [...prev, authorId];
      setProfile((p) => ({
        ...p,
        followingCount: Math.max(0, p.followingCount + (exists ? -1 : 1)),
      }));
      notify(
        exists ? `${authorName} izləmədən çıxarıldı` : `${authorName} izlənilir`,
        'success'
      );
      return next;
    });
  };

  // Section 2: Voice Room Handlers
  const handleSitInSeat = (roomId: string, seatNumber: number) => {
    setVoiceRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        const alreadySeated = room.seats.some((s) => s.occupantId === profile.id);
        const seats = room.seats.map((seat) => {
          if (seat.occupantId === profile.id) {
            return { seatNumber: seat.seatNumber, isMuted: true, isHost: false };
          }
          if (seat.seatNumber === seatNumber && !seat.occupantId) {
            return {
              seatNumber,
              occupantId: profile.id,
              occupantName: profile.fullName,
              occupantAvatarUrl: profile.avatarUrl,
              isMuted: false,
              isHost: room.ownerId === profile.id,
            };
          }
          return seat;
        });
        return {
          ...room,
          participantCount: alreadySeated
            ? room.participantCount
            : room.participantCount + 1,
          seats,
        };
      })
    );
    notify(`${seatNumber}-ci mikrofon yerinə oturdunuz`, 'success');
  };

  const handleLeaveSeat = (roomId: string) => {
    setVoiceRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          seats: room.seats.map((seat) =>
            seat.occupantId === profile.id
              ? { seatNumber: seat.seatNumber, isMuted: true, isHost: false }
              : seat
          ),
        };
      })
    );
    notify('Oturacaqdan qalxdınız');
  };

  const handleToggleSeatMute = (roomId: string) => {
    setVoiceRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          seats: room.seats.map((seat) =>
            seat.occupantId === profile.id
              ? { ...seat, isMuted: !seat.isMuted }
              : seat
          ),
        };
      })
    );
  };

  const handleSendVoiceRoomMessage = (roomId: string, text: string) => {
    setVoiceRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) return room;
        return {
          ...room,
          messages: [
            ...room.messages.slice(-50),
            {
              id: `rm_${Date.now()}`,
              senderName: profile.fullName,
              senderAvatarUrl: profile.avatarUrl,
              text,
              type: 'chat',
              createdAt: 'İndi',
            },
          ],
        };
      })
    );
  };

  const handleSendVoiceRoomGift = (roomId: string, gift: GiftDefinition): boolean => {
    const room = voiceRooms.find((r) => r.id === roomId);
    if (!room) return false;
    if (!spendCoinsAndCelebrate(gift, room.ownerName)) return false;

    setVoiceRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        return {
          ...r,
          messages: [
            ...r.messages.slice(-50),
            {
              id: `rg_${Date.now()}`,
              senderName: profile.fullName,
              text: `${room.ownerName} üçün ${gift.name} göndərdi (${gift.cost} Sikkə)`,
              type: 'gift',
              giftEmoji: gift.emoji,
              createdAt: 'İndi',
            },
          ],
        };
      })
    );
    return true;
  };

  // Live Stream Handlers
  const handleSendLiveMessage = (streamId: string, text: string) => {
    setLiveStreams((prev) =>
      prev.map((s) => {
        if (s.id !== streamId) return s;
        return {
          ...s,
          messages: [
            ...s.messages.slice(-50),
            {
              id: `lm_${Date.now()}`,
              senderName: profile.fullName,
              text,
              type: 'chat',
              createdAt: 'İndi',
            },
          ],
        };
      })
    );
  };

  const handleSendLiveGift = (streamId: string, gift: GiftDefinition): boolean => {
    const stream = liveStreams.find((s) => s.id === streamId);
    if (!stream) return false;
    if (!spendCoinsAndCelebrate(gift, stream.hostName)) return false;

    setLiveStreams((prev) =>
      prev.map((s) => {
        if (s.id !== streamId) return s;
        return {
          ...s,
          totalDiamonds: s.totalDiamonds + gift.cost,
          messages: [
            ...s.messages.slice(-50),
            {
              id: `lg_${Date.now()}`,
              senderName: profile.fullName,
              text: `${gift.name} göndərdi (${gift.cost} Sikkə)`,
              type: 'gift',
              giftEmoji: gift.emoji,
              createdAt: 'İndi',
            },
          ],
        };
      })
    );
    return true;
  };

  // Section 3: Create Flows
  const handleCreatePost = (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    audioTitle: string;
  }) => {
    const newPost: FeedPost = {
      id: `post_${Date.now()}`,
      authorId: profile.id,
      authorName: profile.fullName,
      authorUsername: profile.username,
      authorAvatarUrl: profile.avatarUrl,
      caption: payload.caption,
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaUrl,
      audioTitle: payload.audioTitle,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      isLiked: false,
      isBookmarked: false,
      comments: [],
      createdAt: 'İndi',
    };
    setPosts((prev) => [newPost, ...prev]);
    setFocusPostId(newPost.id);
    setActiveTab('home');
    notify('Yeni paylaşım əlavə edildi!', 'success');
  };

  const handleCreateVoiceRoom = (payload: {
    title: string;
    countryFlag: string;
    countryName: string;
    category: string;
    coverUrl: string;
  }) => {
    const roomId = `voice_${Date.now()}`;
    const newRoom: VoiceRoom = {
      id: roomId,
      title: payload.title,
      coverUrl: payload.coverUrl,
      countryFlag: payload.countryFlag,
      countryName: payload.countryName,
      category: payload.category,
      ownerId: profile.id,
      ownerName: profile.fullName,
      ownerAvatarUrl: profile.avatarUrl,
      participantCount: 1,
      seats: Array.from({ length: 8 }, (_, idx) =>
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
          text: 'Səsli otağınız yaradıldı! Boş oturacaqlar qonaqlar üçün açıqdır.',
          type: 'system',
          createdAt: 'İndi',
        },
      ],
    };

    setVoiceRooms((prev) => [newRoom, ...prev]);
    setActiveTab('rooms');
    setActiveVoiceRoomId(roomId);
    notify('Səsli otaq açıldı!', 'success');
  };

  const handleStartLiveStream = (payload: { title: string; coverUrl: string }) => {
    const streamId = `live_${Date.now()}`;
    const newStream: LiveStreamRoom = {
      id: streamId,
      title: payload.title,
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

    setLiveStreams((prev) => [newStream, ...prev]);
    setActiveTab('rooms');
    setActiveLiveStreamId(streamId);
    notify('Canlı yayım başladı!', 'success');
  };

  // Section 4: Inbox & Direct Chat Handlers
  const handleSelectChatFriend = (friendId: string | null) => {
    setActiveChatFriendId(friendId);
    if (!friendId) return;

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

  const handleSendDirectMessage = (
    friendId: string,
    payload: {
      text: string;
      mediaType: DirectChatMessage['mediaType'];
      mediaUrl?: string;
      audioDurationSec?: number;
    }
  ) => {
    const nowTime = new Date().toLocaleTimeString('az-AZ', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const newMsg: DirectChatMessage = {
      id: `dm_${Date.now()}`,
      senderId: profile.id,
      text: payload.text,
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaUrl,
      audioDurationSec: payload.audioDurationSec,
      createdAt: nowTime,
      isRead: true,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === friendId
          ? { ...t, unreadCount: 0, messages: [...t.messages, newMsg] }
          : t
      )
    );

    // Friendly instant reply simulation
    const friendObj = friends.find((f) => f.id === friendId);
    if (friendObj) {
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
  };

  const handleSendChatGift = (friendId: string, gift: GiftDefinition): boolean => {
    const friendObj = friends.find((f) => f.id === friendId);
    if (!friendObj) return false;
    if (!spendCoinsAndCelebrate(gift, friendObj.name)) return false;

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
      isRead: true,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.friendId === friendId
          ? { ...t, messages: [...t.messages, giftMsg] }
          : t
      )
    );
    return true;
  };

  // Section 5: Wallet & Auth Handlers
  const handleAddTestCoins = () => {
    setProfile((prev) => ({
      ...prev,
      coins: prev.coins + 500,
    }));
    notify('+500 Test Sikkəsi balansınıza əlavə edildi!', 'success');
  };

  const handleSubmitPaymentReceipt = (payload: {
    packageItem: CoinPackage;
    method: PaymentMethod;
    paymentChannel: PaymentChannel;
    region: PaymentRegion;
    transactionId: string;
    senderNote?: string;
  }): { ok: boolean; error?: string } => {
    const newReq: PaymentReceiptRequest = {
      id: `pay_${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      userUsername: profile.username,
      packageCoins: payload.packageItem.coins,
      amountAzn: payload.packageItem.aznPrice,
      method: payload.method,
      paymentChannel: payload.paymentChannel,
      transactionId: payload.transactionId,
      normalizedTxId: payload.transactionId.replace(/\s+/g, '').toUpperCase(),
      senderNote: payload.senderNote,
      status: 'Gözləmədə',
      createdAt: 'İndi',
    };
    setPaymentRequests((prev) => [newReq, ...prev]);
    notify('Ödəniş sorğunuz qəbul edildi!', 'success');
    return { ok: true };
  };

  const handleSubmitWithdrawal = (payload: {
    amountCoins: number;
    method: PaymentMethod;
    destination: string;
  }): { ok: boolean; error?: string } => {
    if (payload.amountCoins < MIN_WITHDRAWAL_COINS) {
      return {
        ok: false,
        error: `Minimum çıxarış ${MIN_WITHDRAWAL_COINS} sikkədir.`,
      };
    }
    if ((profile.withdrawableCoins || 0) < payload.amountCoins) {
      return { ok: false, error: 'Qazanılmış balans kifayət deyil.' };
    }

    const req: WithdrawalRequest = {
      id: `wd_${Date.now()}`,
      userId: profile.id,
      userName: profile.fullName,
      userUsername: profile.username,
      amountCoins: payload.amountCoins,
      amountAzn: payload.amountCoins / COINS_PER_AZN,
      method: payload.method,
      destination: payload.destination,
      status: 'Gözləmədə',
      createdAt: 'İndi',
    };

    setProfile((prev) => ({
      ...prev,
      withdrawableCoins: Math.max(0, prev.withdrawableCoins - payload.amountCoins),
    }));
    setWithdrawalRequests((prev) => [req, ...prev]);
    notify('Çıxarış sorğunuz göndərildi!', 'success');
    return { ok: true };
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-slate-100 flex flex-col md:flex-row overflow-x-hidden">
      {/* Persistent Navigation (Mobile Bottom Bar + Desktop Left Rail) */}
      <BottomNavBar
        activeTab={activeTab}
        unreadMessagesCount={unreadMessagesCount}
        siteName={siteSettings.siteName}
        canAccessAdmin={isAdmin}
        onSelectTab={(tab) => {
          setActiveChatFriendId(null);
          setActiveTab(tab);
        }}
        onOpenCreateMenu={() => {
          setCreateInitialStep('menu');
          setIsCreateOpen(true);
        }}
        onOpenAdminPanel={() => setIsAdminOpen(true)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 min-h-[100dvh]">
        {activeTab === 'home' && (
          <ErrorBoundary fallbackTitle="Ana Səhifə bərpa edildi">
            <HomeFeedView
              posts={posts}
              followingIds={followingIds}
              coins={profile.coins}
              announcementBanner={siteSettings.announcementBanner}
              initialPostId={focusPostId}
              onToggleLike={handleToggleLike}
              onToggleBookmark={handleToggleBookmark}
              onAddComment={handleAddComment}
              onSharePost={handleSharePost}
              onToggleFollow={handleToggleFollow}
              onOpenWallet={() => setIsWalletOpen(true)}
              onOpenCreatorChat={(authorId) => {
                const matchFriend = friends.find((f) => f.id === authorId);
                if (matchFriend) {
                  setActiveTab('inbox');
                  handleSelectChatFriend(matchFriend.id);
                } else {
                  setActiveTab('inbox');
                }
              }}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'rooms' && (
          <ErrorBoundary fallbackTitle="Otaqlar bölməsi bərpa edildi">
            <RoomsHubView
              voiceRooms={voiceRooms}
              liveStreams={liveStreams}
              coins={profile.coins}
              onJoinVoiceRoom={(roomId) => setActiveVoiceRoomId(roomId)}
              onJoinLiveStream={(streamId) => setActiveLiveStreamId(streamId)}
              onOpenCreateVoiceRoom={() => {
                setCreateInitialStep('voice');
                setIsCreateOpen(true);
              }}
              onOpenCreateLiveStream={() => {
                setCreateInitialStep('live');
                setIsCreateOpen(true);
              }}
              onOpenWallet={() => setIsWalletOpen(true)}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'inbox' && (
          <ErrorBoundary fallbackTitle="Mesajlar bölməsi bərpa edildi">
            <InboxView
              currentUser={profile}
              friends={friends}
              notifications={notifications}
              threads={threads}
              activeFriendId={activeChatFriendId}
              giftCatalog={giftCatalog}
              onSelectFriend={handleSelectChatFriend}
              onMarkNotificationsRead={() =>
                setNotifications((prev) =>
                  prev.map((n) => ({ ...n, unread: false }))
                )
              }
              onSendMessage={handleSendDirectMessage}
              onSendChatGift={handleSendChatGift}
              onOpenWallet={() => setIsWalletOpen(true)}
            />
          </ErrorBoundary>
        )}

        {activeTab === 'profile' && (
          <ErrorBoundary fallbackTitle="Profil bölməsi bərpa edildi">
            <ProfileView
              profile={profile}
              posts={posts}
              siteSettings={siteSettings}
              canAccessAdmin={isAdmin}
              onOpenWallet={() => setIsWalletOpen(true)}
              onAddTestCoins={handleAddTestCoins}
              onOpenAuthModal={() => setIsAuthOpen(true)}
              onOpenAdminPanel={() => setIsAdminOpen(true)}
              onSelectPost={(postId) => {
                setFocusPostId(postId);
                setActiveTab('home');
              }}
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
            currentUser={profile}
            giftCatalog={giftCatalog}
            onExit={() => setActiveVoiceRoomId(null)}
            onSitInSeat={handleSitInSeat}
            onLeaveSeat={handleLeaveSeat}
            onToggleSeatMute={handleToggleSeatMute}
            onSendMessage={handleSendVoiceRoomMessage}
            onSendGift={handleSendVoiceRoomGift}
            onOpenWallet={() => setIsWalletOpen(true)}
          />
        </ErrorBoundary>
      )}

      {/* Active Full-Screen Live Stream */}
      {activeLiveStream && (
        <ErrorBoundary
          fallbackTitle="Canlı yayım bağlandı"
          onReset={() => setActiveLiveStreamId(null)}
        >
          <LiveStreamScreen
            stream={activeLiveStream}
            currentUser={profile}
            giftCatalog={giftCatalog}
            isFollowingHost={followingIds.includes(activeLiveStream.hostId)}
            onExit={() => setActiveLiveStreamId(null)}
            onToggleFollowHost={() =>
              handleToggleFollow(activeLiveStream.hostId, activeLiveStream.hostName)
            }
            onSendMessage={handleSendLiveMessage}
            onSendGift={handleSendLiveGift}
            onOpenWallet={() => setIsWalletOpen(true)}
          />
        </ErrorBoundary>
      )}

      {/* Center "+" Create Modal */}
      <CreateActionModal
        isOpen={isCreateOpen}
        initialStep={createInitialStep}
        onClose={() => setIsCreateOpen(false)}
        onCreatePost={handleCreatePost}
        onCreateVoiceRoom={handleCreateVoiceRoom}
        onStartLiveStream={handleStartLiveStream}
      />

      {/* Secure Coin Store & Withdraw Modal */}
      <WalletModal
        isOpen={isWalletOpen}
        onClose={() => setIsWalletOpen(false)}
        profile={profile}
        paymentSettings={paymentSettings}
        coinPackages={coinPackages}
        paymentRequests={paymentRequests}
        withdrawalRequests={withdrawalRequests}
        onSubmitPaymentReceipt={handleSubmitPaymentReceipt}
        onSubmitWithdrawal={handleSubmitWithdrawal}
        onNotify={(msg, type) => notify(msg, type || 'info')}
      />

      {/* Profile / Account Auth Modal */}
      <SimpleAuthModal
        isOpen={isAuthOpen}
        profile={profile}
        onClose={() => setIsAuthOpen(false)}
        onUpdateProfile={(updates) => {
          setProfile((prev) => ({ ...prev, ...updates }));
          notify('Profil yeniləndi!', 'success');
        }}
        onLoginAccount={({ fullName, username, email }) => {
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
            setProfile(
              isOwnerLogin ? { ...existing, role: 'owner' } : existing
            );
            notify(`Xoş gəldiniz, ${existing.fullName}!`, 'success');
            return;
          }
          const createdUser: UserProfile = {
            ...DEFAULT_USER_PROFILE,
            id: `user_${Date.now()}`,
            fullName,
            username,
            email,
            coins: 1000,
            role: isOwnerLogin ? 'owner' : 'user',
            isBanned: false,
          };
          setPlatformUsers((prev) => [...prev, createdUser]);
          setProfile(createdUser);
          notify(`Xoş gəldiniz, ${fullName}!`, 'success');
        }}
        onSignOut={() => {
          setProfile({
            ...DEFAULT_USER_PROFILE,
            id: 'guest',
            fullName: 'Qonaq İstifadəçi',
            username: 'qonaq',
            email: '',
            coins: 0,
            withdrawableCoins: 0,
            diamonds: 0,
            role: 'user',
          });
          notify('Hesabdan çıxış edildi');
        }}
      />

      {/* Role-Based Full-Authority Admin Panel Modal */}
      {isAdmin && (
        <AdminPanelModal
          isOpen={isAdminOpen}
          currentUser={profile}
          users={platformUsers}
          voiceRooms={voiceRooms}
          liveStreams={liveStreams}
          posts={posts}
          giftCatalog={giftCatalog}
          coinPackages={coinPackages}
          siteSettings={siteSettings}
          paymentSettings={paymentSettings}
          paymentRequests={paymentRequests}
          withdrawalRequests={withdrawalRequests}
          giftLogs={giftLogs}
          postReports={postReports}
          supportMessages={supportMessages}
          youtubeTasks={youtubeTasks}
          affiliateProducts={affiliateProducts}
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
          onCreatePost={handleCreatePost}
          onUpdatePost={handleAdminUpdatePost}
          onDeletePost={handleAdminDeletePost}
          onResolvePostReport={handleResolvePostReport}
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
      )}

      {/* Full-Screen Virtual Gift Celebration */}
      <GiftCelebrationOverlay
        event={giftEvent}
        soundEnabled={true}
        onComplete={() => setGiftEvent(null)}
      />

      {/* Lightweight Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="fixed top-[max(14px,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[110] px-4 py-2.5 rounded-2xl border border-white/15 bg-[#121728]/95 backdrop-blur-lg shadow-2xl flex items-center gap-2 text-xs font-bold text-white max-w-[90vw]"
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : toast.type === 'error' ? (
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
