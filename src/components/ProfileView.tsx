import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Camera,
  Check,
  Coins,
  Edit3,
  ExternalLink,
  FileText,
  Gem,
  Gift,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Megaphone,
  PlayCircle,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Video,
  Wallet,
  X,
  Youtube,
} from 'lucide-react';
import { ASSETS, COINS_PER_AZN } from '../data/seedData';
import {
  canPublishWithinDailyQuota,
  inspectMediaFileForNsfw,
  isWithinLast24Hours,
} from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchUserBookmarks,
  fetchUserFollowConnections,
  fetchUserReceivedGiftNotifications,
  uploadImageToPultokServer,
  uploadMediaToSupabaseStorage,
} from '../lib/supabaseSync';
import type {
  FeedPost,
  GiftLogEntry,
  LiveStreamRoom,
  ProfileSocialLinks,
  SiteSettings,
  StoryItem,
  UserProfile,
  YouTubeTaskItem,
} from '../types/pultok';
import {
  buildReceivedGiftShowcase,
  FollowListModal,
  Profile4TabShowcase,
  ProfileShowcaseTab,
  VipProfileBannerAndIdentity,
  VipProfileStatsRow,
} from './ProfileSocialShared';
import { PWAInstallButton } from './PWAInstallButton';
import { LegalPolicyModal } from './LegalPolicyModal';

interface ProfileViewProps {
  profile: UserProfile;
  posts: FeedPost[];
  allUsers?: UserProfile[];
  onlineUserIds?: Set<string>;
  followingIds?: string[];
  stories?: StoryItem[];
  liveStreams?: LiveStreamRoom[];
  giftLogs?: GiftLogEntry[];
  siteSettings?: SiteSettings;
  youtubeTasks?: YouTubeTaskItem[];
  canAccessAdmin?: boolean;
  hideAds?: boolean;
  onOpenWallet: (tab?: 'buy' | 'withdraw') => void;
  onClaimDailyBonus?: () => void;
  dailyBonusClaimedToday?: boolean;
  onClaimYoutubeTask?: (task: YouTubeTaskItem) => boolean;
  onOpenAuthModal: () => void;
  onUpdateAvatar?: (avatarUrl: string) => void;
  onUpdateProfileExtras?: (updates: {
    bio?: string;
    coverUrl?: string;
    socialLinks?: ProfileSocialLinks;
  }) => void;
  onCreateStory?: (payload: {
    noteText: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
  }) => boolean;
  onToggleFollow?: (userId: string, fullName: string) => void;
  onOpenPublicProfile?: (userId: string, fallbackName?: string) => void;
  onJoinLiveStream?: (streamId: string) => void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
  onSelectPost: (postId: string) => void;
  onOpenAdminPanel?: () => void;
}

function resolveYoutubeHref(item: YouTubeTaskItem): string {
  const raw = (item.url || item.channelHandle || '').trim();
  if (!raw) return 'https://www.youtube.com/@zenfluxai?sub_confirmation=1';
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }
  const handle = raw.startsWith('@') ? raw : `@${raw}`;
  return `https://www.youtube.com/${handle}?sub_confirmation=1`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  posts,
  allUsers = [],
  onlineUserIds,
  followingIds = [],
  stories = [],
  liveStreams = [],
  giftLogs = [],
  siteSettings,
  youtubeTasks = [],
  canAccessAdmin,
  hideAds = false,
  onOpenWallet,
  onClaimDailyBonus,
  dailyBonusClaimedToday = false,
  onClaimYoutubeTask,
  onOpenAuthModal,
  onUpdateAvatar,
  onUpdateProfileExtras,
  onCreateStory,
  onToggleFollow,
  onOpenPublicProfile,
  onJoinLiveStream,
  onNotify,
  onSelectPost,
  onOpenAdminPanel,
}) => {
  const [contentTab, setContentTab] = useState<ProfileShowcaseTab>('posts');
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'terms'>('privacy');
  const [isMediaSheetOpen, setIsMediaSheetOpen] = useState(false);
  const [isEditExtrasOpen, setIsEditExtrasOpen] = useState(false);
  const [isStoryPreviewOpen, setIsStoryPreviewOpen] = useState(false);

  const [uploadingTarget, setUploadingTarget] = useState<
    'avatar' | 'cover' | 'story' | null
  >(null);
  const [storyNoteInput, setStoryNoteInput] = useState('');
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [fcmStatusText, setFcmStatusText] = useState('');
  const [adStatusText, setAdStatusText] = useState('');
  const [adLoading, setAdLoading] = useState(false);

  const isInApkMode = (() => {
    try {
      const w = window as unknown as {
        __PULTOK_IN_APP__?: boolean;
        PulTokMonetization?: { isApkEnvironment?: () => boolean };
      };
      return Boolean(w.__PULTOK_IN_APP__ === true || w.PulTokMonetization?.isApkEnvironment?.());
    } catch {
      return false;
    }
  })();

  const handleEnableFcm = async () => {
    try {
      const w = window as unknown as {
        PulTokPushFcm?: {
          initFcm?: (onTok?: (t: string) => void) => boolean;
        };
      };
      const started = w.PulTokPushFcm?.initFcm?.(() => {
        setFcmStatusText('Bildirişlər aktiv edildi ✓');
        onNotify?.('Push bildirişlər aktiv edildi!', 'success');
      });
      if (started) {
        setFcmStatusText('Bildiriş icazəsi yoxlanıldı ✓');
        return;
      }
      if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          setFcmStatusText('Brauzer bildirişləri aktiv edildi ✓');
          onNotify?.('Bildirişlər aktiv edildi!', 'success');
        } else {
          setFcmStatusText('İcazə verilmədi. Brauzer ayarlarından aktiv edə bilərsiniz.');
        }
      } else {
        setFcmStatusText('Bu cihazda bildiriş dəstəyi aktiv deyil.');
      }
    } catch {
      setFcmStatusText('Bildiriş aktiv edilərkən müvəqqəti xəta oldu.');
    }
  };

  const handleWatchRewardedAd = async () => {
    setAdLoading(true);
    setAdStatusText('');
    try {
      const w = window as unknown as {
        PulTokMonetization?: {
          showRewardedAd?: () => Promise<{ ok?: boolean; reason?: string }>;
        };
      };
      const res = await w.PulTokMonetization?.showRewardedAd?.();
      if (res?.ok) {
        setAdStatusText('Reklam tamamlandı! Mükafat hesablandı.');
        onNotify?.('Reklam izlənildi!', 'success');
      } else {
        setAdStatusText('Reklam hazırda əlçatan deyil. Bir az sonra yenidən yoxlayın.');
      }
    } catch {
      setAdStatusText('Reklam yüklənmədi.');
    } finally {
      setAdLoading(false);
    }
  };

  useEffect(() => {
    if (isInApkMode || hideAds) return;
    try {
      const scriptId = 'pultok-adsense-script';
      if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src =
          'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7306555788309091';
        document.head.appendChild(script);
      }
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Adblocker və ya şəbəkə xətasını səssizcə ötür
    }
  }, [isInApkMode, hideAds]);
  const [claimedYtIds, setClaimedYtIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(
        `pultok_claimed_yt_${profile.id || 'guest'}`
      );
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, boolean>)
        : {};
    } catch {
      return {};
    }
  });
  const activeYoutubeTasks = useMemo(
    () => (Array.isArray(youtubeTasks) ? youtubeTasks : []).filter((t) => t && t.active !== false),
    [youtubeTasks]
  );

  const [bioDraft, setBioDraft] = useState(profile.bio || '');
  const [instagramDraft, setInstagramDraft] = useState(
    profile.socialLinks?.instagram || ''
  );
  const [tiktokDraft, setTiktokDraft] = useState(profile.socialLinks?.tiktok || '');
  const [youtubeDraft, setYoutubeDraft] = useState(
    profile.socialLinks?.youtube || ''
  );
  const [websiteDraft, setWebsiteDraft] = useState(
    profile.socialLinks?.website || ''
  );

  const [remoteBookmarkedIds, setRemoteBookmarkedIds] = useState<string[]>([]);
  const [remoteFollows, setRemoteFollows] = useState<{
    followerIds: string[];
    followingIds: string[];
  }>({ followerIds: [], followingIds: [] });
  const [remoteGiftNotifs, setRemoteGiftNotifs] = useState<
    Array<{
      id: string;
      senderName: string;
      title: string;
      body: string;
      createdAt: string;
    }>
  >([]);
  const [followModalState, setFollowModalState] = useState<{
    isOpen: boolean;
    tab: 'following' | 'followers';
    loading: boolean;
  }>({
    isOpen: false,
    tab: 'followers',
    loading: false,
  });

  useEffect(() => {
    setBioDraft(profile.bio || '');
    setInstagramDraft(profile.socialLinks?.instagram || '');
    setTiktokDraft(profile.socialLinks?.tiktok || '');
    setYoutubeDraft(profile.socialLinks?.youtube || '');
    setWebsiteDraft(profile.socialLinks?.website || '');
  }, [
    profile.id,
    profile.bio,
    profile.socialLinks?.instagram,
    profile.socialLinks?.tiktok,
    profile.socialLinks?.youtube,
    profile.socialLinks?.website,
  ]);

  useEffect(() => {
    let cancelled = false;
    if (!profile.id || !isSupabaseConfigured) return;

    Promise.all([
      fetchUserBookmarks(profile.id),
      fetchUserFollowConnections(profile.id),
      fetchUserReceivedGiftNotifications(profile.id),
    ])
      .then(([bookmarks, connections, giftNotifs]) => {
        if (cancelled) return;
        setRemoteBookmarkedIds(bookmarks);
        setRemoteFollows(connections);
        setRemoteGiftNotifs(giftNotifs);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [profile.id]);

  const isAdminRole =
    canAccessAdmin ??
    (profile.role === 'owner' ||
      profile.role === 'superadmin' ||
      profile.role === 'admin');

  const safePosts = useMemo(() => (Array.isArray(posts) ? posts : []), [posts]);

  const authoredPosts = useMemo(
    () => safePosts.filter((p) => p.authorId === profile.id),
    [safePosts, profile.id]
  );

  const likedPosts = useMemo(
    () =>
      safePosts.filter(
        (p) => p.isLiked || p.likedByIds?.includes(profile.id)
      ),
    [safePosts, profile.id]
  );

  const bookmarkedPosts = useMemo(() => {
    const bookmarkSet = new Set(remoteBookmarkedIds);
    return safePosts.filter((p) => p.isBookmarked || bookmarkSet.has(p.id));
  }, [safePosts, remoteBookmarkedIds]);

  const receivedGifts = useMemo(
    () => buildReceivedGiftShowcase(profile, giftLogs, remoteGiftNotifs),
    [profile, giftLogs, remoteGiftNotifs]
  );

  const activeStory = useMemo(
    () =>
      (Array.isArray(stories) ? stories : []).find(
        (s) => s.userId === profile.id && (s.mediaUrl || s.noteText)
      ) || null,
    [stories, profile.id]
  );

  const activeUserLiveStream = useMemo(() => {
    const list = Array.isArray(liveStreams) ? liveStreams : [];
    const targetName = (profile.fullName || '').trim();
    return (
      list.find(
        (s) =>
          s.hostId === profile.id ||
          Boolean(
            s.pkState?.active &&
              (s.pkState.rightUserId === profile.id ||
                (targetName && s.pkState.rightName === targetName))
          )
      ) || null
    );
  }, [liveStreams, profile.id, profile.fullName]);

  const mergedFollowingIds = useMemo(
    () =>
      Array.from(new Set([...(followingIds || []), ...remoteFollows.followingIds])),
    [followingIds, remoteFollows.followingIds]
  );

  const effectiveFollowingCount = Math.max(
    profile.followingCount || 0,
    mergedFollowingIds.length
  );
  const effectiveFollowersCount = Math.max(
    profile.followersCount || 0,
    remoteFollows.followerIds.length
  );
  const effectiveLikesCount = useMemo(() => {
    const postLikes = authoredPosts.reduce((sum, p) => sum + (p.likesCount || 0), 0);
    return Math.max(profile.likesCount || 0, postLikes);
  }, [profile.likesCount, authoredPosts]);

  const withdrawableAzn = (
    profile.withdrawableAzn !== undefined
      ? profile.withdrawableAzn
      : (profile.withdrawableCoins || 0) / COINS_PER_AZN
  ).toFixed(2);

  const referralLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?ref=${encodeURIComponent(profile.username)}`
      : `https://pultok.com/?ref=${encodeURIComponent(profile.username)}`;

  const handleCopyUsername = () => {
    const text = `@${profile.username}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedUsername(true);
    onNotify?.(`${text} kopyalandı!`, 'success');
    window.setTimeout(() => setCopiedUsername(false), 2000);
  };

  const handleCopyReferral = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(referralLink).catch(() => {});
    }
    setCopiedRef(true);
    onNotify?.('Dəvət linki kopyalandı! (+200 Gümüş Sikkə bonusu)', 'success');
    window.setTimeout(() => setCopiedRef(false), 2500);
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Fayl oxunmadı.'));
      };
      reader.onerror = () => reject(new Error('Fayl oxunarkən xəta baş verdi.'));
      reader.readAsDataURL(file);
    });

  const uploadOrConvertMedia = async (
    file: File,
    folder: 'avatars' | 'covers' | 'stories'
  ): Promise<string> => {
    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      throw new Error(check.reason || '18+ və ya uyğunsuz media bloklandı.');
    }
    if (folder === 'avatars' || folder === 'covers') {
      return uploadImageToPultokServer(file);
    }
    if (isSupabaseConfigured) {
      return uploadMediaToSupabaseStorage(file, folder);
    }
    return readFileAsDataUrl(file);
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpdateAvatar) return;

    setUploadingTarget('avatar');
    try {
      const url = await uploadOrConvertMedia(file, 'avatars');
      onUpdateAvatar(url);
      setIsMediaSheetOpen(false);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Profil şəkli yüklənmədi.',
        'error'
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingTarget('cover');
    try {
      const url = await uploadOrConvertMedia(file, 'covers');
      onUpdateProfileExtras?.({ coverUrl: url });
      onNotify?.('VIP örtük şəkli yeniləndi!', 'success');
      setIsMediaSheetOpen(false);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Örtük şəkli yüklənmədi.',
        'error'
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleStoryMediaChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onCreateStory) return;

    const myStories24hCount = (Array.isArray(stories) ? stories : []).filter(
      (s) => s.userId === profile.id && isWithinLast24Hours(s.createdAt)
    ).length;
    const quota = canPublishWithinDailyQuota(
      profile.id,
      'story',
      myStories24hCount
    );
    if (!quota.allowed) {
      onNotify?.(
        quota.reason ||
          'Gündəlik limit dolub: 24 saat ərzində maksimum 5 hekayə (status) paylaşa bilərsiniz.',
        'error'
      );
      return;
    }

    setUploadingTarget('story');
    try {
      const url = await uploadOrConvertMedia(file, 'stories');
      const mediaType: 'image' | 'video' = file.type.startsWith('video/')
        ? 'video'
        : 'image';
      const ok = onCreateStory({
        noteText: storyNoteInput.trim() || 'Yeni VIP Status ✨',
        mediaUrl: url,
        mediaType,
      });
      if (ok) {
        setStoryNoteInput('');
        setIsMediaSheetOpen(false);
      }
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Status yüklənmədi.',
        'error'
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSaveBioAndLinks = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLinks: ProfileSocialLinks = {
      ...(instagramDraft.trim() ? { instagram: instagramDraft.trim() } : {}),
      ...(tiktokDraft.trim() ? { tiktok: tiktokDraft.trim() } : {}),
      ...(youtubeDraft.trim() ? { youtube: youtubeDraft.trim() } : {}),
      ...(websiteDraft.trim() ? { website: websiteDraft.trim() } : {}),
    };
    onUpdateProfileExtras?.({
      bio: bioDraft.trim(),
      socialLinks: cleanedLinks,
    });
    onNotify?.('Bio və sosial linklər yeniləndi!', 'success');
    setIsEditExtrasOpen(false);
  };

  const handleOpenFollowList = async (tab: 'following' | 'followers') => {
    setFollowModalState({ isOpen: true, tab, loading: isSupabaseConfigured });
    if (isSupabaseConfigured && profile.id) {
      const res = await fetchUserFollowConnections(profile.id);
      setRemoteFollows(res);
      setFollowModalState((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-white pb-24 md:pb-10">
      {/* Top Sticky VIP Header */}
      <header className="sticky top-0 z-20 bg-[#0B0F19]/88 backdrop-blur-xl border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)] shrink-0" />
            <h1 className="font-display text-sm sm:text-base font-extrabold text-white truncate">
              @{profile.username}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdminRole && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="min-h-[38px] px-3 rounded-xl bg-gradient-to-r from-amber-400/25 via-yellow-400/20 to-amber-500/25 border border-amber-400/60 hover:brightness-110 text-xs font-extrabold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/10"
              >
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>Admin Panel</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAuthModal}
              className="min-h-[38px] px-3 rounded-xl bg-white/8 border border-white/12 hover:bg-white/14 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-300" />
              <span>Profil &amp; Hesab</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 pt-4 space-y-5">
        {/* 1. VIP Aurora Cover + Glowing Neon Avatar + VIP Lv + Copyable @username + Colored Bio + Links */}
        <VipProfileBannerAndIdentity
          user={profile}
          isSelf
          onlineUserIds={onlineUserIds}
          activeStory={activeStory}
          activeLiveStream={activeUserLiveStream}
          copiedUsername={copiedUsername}
          onCopyUsername={handleCopyUsername}
          onOpenAvatarOrCoverMenu={() => setIsMediaSheetOpen(true)}
          onJoinLiveStream={onJoinLiveStream}
          onOpenEditBioLinks={() => setIsEditExtrasOpen(true)}
        />

        {/* 2. Glassmorphism Statistics Strip (Clickable Following & Followers) */}
        <VipProfileStatsRow
          followingCount={effectiveFollowingCount}
          followersCount={effectiveFollowersCount}
          likesCount={effectiveLikesCount}
          onOpenFollowList={handleOpenFollowList}
        />

        {/* 2B. VIP Cüzdan & Qazanc Card */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#1C1433]/90 via-[#121728]/95 to-[#1D1528]/90 backdrop-blur-xl p-4 sm:p-5 space-y-4 shadow-[0_18px_45px_rgba(12,8,28,0.6)]">
          <div
            aria-hidden="true"
            className="absolute -top-12 -right-10 w-44 h-44 rounded-full bg-amber-400/15 blur-2xl pointer-events-none"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                  VIP Cüzdan &amp; Qazanc
                </h2>
                <p className="text-[11px] text-slate-300">
                  Hədiyyə və canlı yayım gəlirləri birbaşa çıxarış balansına yazılır
                </p>
              </div>
            </div>

            {onClaimDailyBonus && (
              <button
                type="button"
                onClick={onClaimDailyBonus}
                disabled={dailyBonusClaimedToday}
                className={`min-h-[34px] px-3 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all ${
                  dailyBonusClaimedToday
                    ? 'bg-white/5 border-white/10 text-slate-400 cursor-default'
                    : 'bg-gradient-to-r from-cyan-400/20 to-slate-200/20 hover:brightness-110 border-cyan-300/45 text-cyan-200 cursor-pointer shadow'
                }`}
              >
                <Gift className="w-3.5 h-3.5 text-cyan-300" />
                <span>
                  {dailyBonusClaimedToday
                    ? 'Günlük Bonus Alındı ✓'
                    : 'Günlük Bonus (+100 Gümüş)'}
                </span>
              </button>
            )}
          </div>

          {/* Three Glass Balance Sub-cards: Qızıl Sikkə, Gümüş Sikkə, Qazanc Balansı */}
          <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-amber-300/25 bg-black/30 p-3">
              <p className="text-[11px] font-semibold text-amber-200/90">
                🪙 Qızıl Sikkə Balansı
              </p>
              <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-amber-300 flex items-center gap-1.5 mt-1">
                <Coins className="w-5 h-5 text-amber-400 shrink-0" />
                <span>{profile.coins}</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Kart / m10 ilə alınan sikkələr
              </p>
            </div>

            <div className="rounded-2xl border border-cyan-300/25 bg-black/30 p-3">
              <p className="text-[11px] font-semibold text-cyan-200/90">
                🥈 Gümüş Sikkə Balansı
              </p>
              <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-cyan-200 flex items-center gap-1.5 mt-1">
                <Coins className="w-5 h-5 text-cyan-300 shrink-0" />
                <span>{profile.silverCoins ?? 0}</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Tapşırıq və günlük bonusdan
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-emerald-400/25 bg-black/30 p-3">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[11px] font-semibold text-slate-300">
                  Qazanc Balansı
                </p>
                <span className="text-[10px] font-mono-num font-bold text-cyan-300 inline-flex items-center gap-0.5">
                  <Gem className="w-3 h-3" />
                  {profile.diamonds}
                </span>
              </div>
              <p className="font-mono-num text-xl sm:text-2xl font-extrabold text-emerald-300 mt-1 flex flex-wrap items-baseline gap-x-1.5 leading-tight">
                <span>{profile.withdrawableCoins || 0}</span>
                <span className="text-xs sm:text-sm font-bold text-emerald-200/90 whitespace-nowrap">
                  ({withdrawableAzn} AZN)
                </span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Çıxarıla bilən real qazanc
              </p>
            </div>
          </div>

          {/* Action Buttons: Sikkə Al / Qazancı Çıxar / Dəvət Et */}
          <div className="relative grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenWallet('buy')}
              className="min-h-[46px] px-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              <Coins className="w-4 h-4 shrink-0" />
              <span>Sikkə Al</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenWallet('withdraw')}
              className="min-h-[46px] px-3 rounded-2xl border border-emerald-400/45 bg-emerald-500/18 hover:bg-emerald-500/28 text-emerald-200 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>Qazancı Çıxar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyReferral}
            className="relative w-full min-h-[44px] px-3.5 rounded-2xl border border-violet-400/35 bg-gradient-to-r from-violet-500/18 via-fuchsia-500/14 to-emerald-500/18 hover:brightness-110 text-xs font-extrabold text-white flex items-center justify-between gap-2 cursor-pointer transition-all"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <UserPlus className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="truncate">
                Dostunu Dəvət Et (?ref={profile.username}, +200 Gümüş Sikkə)
              </span>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-black shrink-0 inline-flex items-center gap-1">
              {copiedRef ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Kopyalandı</span>
                </>
              ) : (
                <span>Kopyala</span>
              )}
            </span>
          </button>

          {isAdminRole && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="relative w-full min-h-[44px] px-4 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-500/22 via-yellow-400/18 to-amber-500/22 text-amber-200 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>Gizli Admin Paneli Aç</span>
            </button>
          )}
        </section>

        {/* Tapşırıqlar / Rəsmi Kanal (YouTube) */}
        {activeYoutubeTasks.length > 0 && (
          <section className="rounded-2xl border border-rose-500/30 bg-gradient-to-br from-[#1B1020]/95 via-[#131728]/95 to-[#0E1220]/95 p-4 space-y-3 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-600/20 border border-rose-500/45 text-rose-400 flex items-center justify-center shrink-0">
                  <Youtube className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-extrabold text-white">
                    Tapşırıqlar / Rəsmi Kanal
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Rəsmi YouTube kanalımıza abunə olub bonus qazanın
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-[10px] font-extrabold text-rose-300 shrink-0">
                Rəsmi
              </span>
            </div>

            <div className="space-y-2.5">
              {activeYoutubeTasks.map((task) => {
                const isClaimed = Boolean(claimedYtIds[task.id]);
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border border-white/10 bg-black/30 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {task.channelHandle && (
                          <span className="font-bold text-amber-300">
                            {task.channelHandle}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 font-bold">
                          <span>🪙</span>
                          <span>
                            {isClaimed
                              ? '+100 Saytdaxili Sikkə Alındı ✓'
                              : '+100 Saytdaxili Sikkə'}
                          </span>
                        </span>
                      </div>
                    </div>

                    <a
                      href={resolveYoutubeHref(task)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (isClaimed) return;
                        const claimed = onClaimYoutubeTask?.(task);
                        if (claimed !== false) {
                          setClaimedYtIds((prev) => {
                            const next = { ...prev, [task.id]: true };
                            try {
                              window.localStorage.setItem(
                                `pultok_claimed_yt_${profile.id || 'guest'}`,
                                JSON.stringify(next)
                              );
                            } catch {
                              // Ignore storage errors
                            }
                            return next;
                          });
                        }
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 hover:brightness-110 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/25 shrink-0 whitespace-nowrap"
                    >
                      <Youtube className="w-4 h-4 shrink-0" />
                      <span>
                        {isClaimed
                          ? 'Kanala Bax'
                          : 'Abunə Ol (+100 Saytdaxili Sikkə)'}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
                    </a>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* PWA Install & Background Notifications Card */}
        <PWAInstallButton />

        {/* Bildirişlər (FCM) & Reklam / Mükafat (Web AdSense / APK AdMob) */}
        <section className="rounded-2xl border border-white/10 bg-[#121728]/90 backdrop-blur-lg p-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-white">
                  Anlıq Bildirişlər
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {fcmStatusText || 'Mesaj, hədiyyə və canlı yayım xəbərləri'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnableFcm}
              className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0 whitespace-nowrap"
            >
              Bildirişləri aktiv et
            </button>
          </div>

          {isInApkMode ? (
            <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
                  <PlayCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-white">
                    Mükafatlı Reklam (AdMob)
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {adStatusText || 'Qısa reklam izləyərək sikkə qazanın'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={adLoading}
                onClick={handleWatchRewardedAd}
                className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-60 shrink-0 whitespace-nowrap"
              >
                {adLoading ? 'Yüklənir...' : 'Reklam izlə, sikkə qazan'}
              </button>
            </div>
          ) : (
            !hideAds && (
              <div className="pt-2 border-t border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-slate-500 mb-1.5">
                  Sponsor Reklam (AdSense)
                </p>
                <div className="w-full min-h-[54px] rounded-xl bg-black/25 border border-white/5 flex items-center justify-center overflow-hidden">
                  <ins
                    className="adsbygoogle"
                    style={{ display: 'block', width: '100%', minHeight: '50px' }}
                    data-ad-client="ca-pub-7306555788309091"
                    data-ad-slot="auto"
                    data-ad-format="auto"
                    data-full-width-responsive="true"
                  />
                </div>
              </div>
            )
          )}
        </section>

        {/* Site Announcement, Rules & Google Play Legal Policies */}
        <section className="rounded-2xl border border-white/10 bg-[#121728]/90 backdrop-blur-lg p-3.5 space-y-2.5">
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
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setLegalTab('privacy');
                setIsLegalOpen(true);
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-cyan-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-cyan-400" />
              <span>Məxfilik Siyasəti</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLegalTab('terms');
                setIsLegalOpen(true);
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-amber-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              <span>İstifadə Şərtləri</span>
            </button>
          </div>
        </section>

        {/* 3. 4-Tab Modern Showcase (Paylaşımlar, Bəyəndiklərim, Əlfəcinlər, Hədiyyələr) */}
        <Profile4TabShowcase
          activeTab={contentTab}
          onChangeTab={setContentTab}
          authoredPosts={authoredPosts}
          likedPosts={likedPosts}
          bookmarkedPosts={bookmarkedPosts}
          receivedGifts={receivedGifts}
          isSelf
          onSelectPost={onSelectPost}
        />
      </div>

      {/* Avatar / Cover / Status (Story) Action Sheet */}
      {isMediaSheetOpen && (
        <div
          className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setIsMediaSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl border border-white/15 bg-[#121728] p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 animate-sheet-up shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <h3 className="font-display text-base font-extrabold text-white">
                  Avatar, Örtük və Status (Story)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMediaSheetOpen(false)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeStory && (
              <button
                type="button"
                onClick={() => {
                  setIsMediaSheetOpen(false);
                  setIsStoryPreviewOpen(true);
                }}
                className="w-full min-h-[44px] px-4 rounded-2xl border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-extrabold text-rose-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Video className="w-4 h-4" />
                <span>Mövcud Statusa Bax</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <label className="min-h-[54px] px-3 py-2.5 rounded-2xl border border-amber-400/35 bg-amber-400/12 hover:bg-amber-400/20 text-xs font-extrabold text-amber-200 flex flex-col items-center justify-center gap-1 cursor-pointer">
                {uploadingTarget === 'avatar' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4 text-amber-300" />
                )}
                <span>{uploadingTarget === 'avatar' ? 'Yüklənir...' : 'Profil Şəkli Yüklə'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  disabled={uploadingTarget !== null}
                  className="hidden"
                />
              </label>

              <label className="min-h-[54px] px-3 py-2.5 rounded-2xl border border-purple-400/35 bg-purple-500/15 hover:bg-purple-500/25 text-xs font-extrabold text-purple-200 flex flex-col items-center justify-center gap-1 cursor-pointer">
                {uploadingTarget === 'cover' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-purple-300" />
                )}
                <span>{uploadingTarget === 'cover' ? 'Yüklənir...' : 'VIP Örtük Yüklə'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverFileChange}
                  disabled={uploadingTarget !== null}
                  className="hidden"
                />
              </label>
            </div>

            {onCreateStory && (
              <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
                <p className="text-xs font-extrabold text-white">
                  Şəkil və ya Qısa Video Status (Story) Paylaş
                </p>
                <input
                  type="text"
                  value={storyNoteInput}
                  onChange={(e) => setStoryNoteInput(e.target.value)}
                  maxLength={120}
                  placeholder="Status başlığı yazın (isteğe bağlı)..."
                  className="w-full min-h-[40px] rounded-xl bg-white/6 border border-white/10 px-3 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400/60"
                />
                <label className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer">
                  {uploadingTarget === 'story' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>
                    {uploadingTarget === 'story'
                      ? 'Status yüklənir...'
                      : 'Qalereyadan Status Paylaş (Foto/Video)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleStoryMediaChange}
                    disabled={uploadingTarget !== null}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Bio & Social Links Modal */}
      {isEditExtrasOpen && (
        <div
          className="fixed inset-0 z-[105] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setIsEditExtrasOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveBioAndLinks}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl border border-white/15 bg-[#121728] p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-3.5 animate-sheet-up shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-white">
                Bio &amp; Sosial Linklər
              </h3>
              <button
                type="button"
                onClick={() => setIsEditExtrasOpen(false)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-300">
                Rəngli Bio Mətni
              </label>
              <textarea
                rows={3}
                maxLength={280}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                placeholder="Özünüz haqqında qısa VIP təsvir yazın..."
                className="w-full rounded-xl bg-[#0B0F19] border border-white/12 p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
              />
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-[#0B0F19] border border-white/12 px-3 min-h-[42px]">
                <Link2 className="w-4 h-4 text-pink-400 shrink-0" />
                <input
                  type="text"
                  value={instagramDraft}
                  onChange={(e) => setInstagramDraft(e.target.value)}
                  placeholder="Sosial Hesab 1 (@istifadeci və ya link)"
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#0B0F19] border border-white/12 px-3 min-h-[42px]">
                <Video className="w-4 h-4 text-cyan-400 shrink-0" />
                <input
                  type="text"
                  value={tiktokDraft}
                  onChange={(e) => setTiktokDraft(e.target.value)}
                  placeholder="Sosial Hesab 2 (@istifadeci və ya link)"
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#0B0F19] border border-white/12 px-3 min-h-[42px]">
                <Youtube className="w-4 h-4 text-rose-400 shrink-0" />
                <input
                  type="text"
                  value={youtubeDraft}
                  onChange={(e) => setYoutubeDraft(e.target.value)}
                  placeholder="YouTube (kanal adı və ya link)"
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-[#0B0F19] border border-white/12 px-3 min-h-[42px]">
                <Globe className="w-4 h-4 text-amber-300 shrink-0" />
                <input
                  type="text"
                  value={websiteDraft}
                  onChange={(e) => setWebsiteDraft(e.target.value)}
                  placeholder="Vebsayt (https://...)"
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              Yadda Saxla
            </button>
          </form>
        </div>
      )}

      {/* Active Story Preview Modal */}
      {isStoryPreviewOpen && activeStory && (
        <div
          className="fixed inset-0 z-[115] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsStoryPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#121728] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2">
                <img
                  src={profile.avatarUrl || ASSETS.vipAvatar}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-amber-300"
                />
                <span className="text-xs font-extrabold text-white">
                  {profile.fullName} · Status
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsStoryPreviewOpen(false)}
                aria-label="Bağla"
                className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {activeStory.mediaUrl ? (
              activeStory.mediaType === 'video' ? (
                <video
                  src={activeStory.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[65dvh] object-contain bg-black"
                />
              ) : (
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.noteText || 'Status'}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[65dvh] object-contain bg-black"
                />
              )
            ) : null}
            {activeStory.noteText && (
              <p className="p-4 text-xs sm:text-sm font-semibold text-amber-100 text-center">
                {activeStory.noteText}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Followers / Following List Modal */}
      <FollowListModal
        isOpen={followModalState.isOpen}
        initialTab={followModalState.tab}
        targetName={profile.fullName}
        followingIds={mergedFollowingIds}
        followerIds={remoteFollows.followerIds}
        allUsers={allUsers}
        onlineUserIds={onlineUserIds}
        myFollowingIds={mergedFollowingIds}
        currentUserId={profile.id}
        loading={followModalState.loading}
        onClose={() =>
          setFollowModalState((prev) => ({ ...prev, isOpen: false }))
        }
        onSelectUser={(uid, name) => onOpenPublicProfile?.(uid, name)}
        onToggleFollow={(uid, name) => onToggleFollow?.(uid, name)}
      />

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

      <LegalPolicyModal
        isOpen={isLegalOpen}
        initialTab={legalTab}
        onClose={() => setIsLegalOpen(false)}
      />
    </div>
  );
};
