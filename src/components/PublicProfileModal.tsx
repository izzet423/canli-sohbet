import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  Flag,
  Gift,
  MessageCircle,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { ASSETS, GIFT_CATALOG } from '../data/seedData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchUserBookmarks,
  fetchUserFollowConnections,
  fetchUserReceivedGiftNotifications,
} from '../lib/supabaseSync';
import type {
  FeedPost,
  GiftDefinition,
  GiftLogEntry,
  LiveStreamRoom,
  StoryItem,
  UserProfile,
} from '../types/pultok';
import { GiftDrawerSheet, type GiftCurrencyType } from './GiftDrawerSheet';
import { ReportUserModal } from './ReportUserModal';
import {
  buildReceivedGiftShowcase,
  FollowListModal,
  Profile4TabShowcase,
  ProfileShowcaseTab,
  VipProfileBannerAndIdentity,
  VipProfileStatsRow,
} from './ProfileSocialShared';

interface PublicProfileModalProps {
  user: UserProfile | null;
  posts: FeedPost[];
  allUsers?: UserProfile[];
  onlineUserIds?: Set<string>;
  currentUserCoins?: number;
  currentUserSilverCoins?: number;
  currentUserId?: string;
  myFollowingIds?: string[];
  stories?: StoryItem[];
  liveStreams?: LiveStreamRoom[];
  giftLogs?: GiftLogEntry[];
  giftCatalog?: GiftDefinition[];
  isSelf: boolean;
  isFollowing: boolean;
  isBlocked?: boolean;
  onClose: () => void;
  onToggleFollow: (userId: string, fullName: string) => void;
  onToggleBlock?: (userId: string, fullName: string) => void;
  onReportUser?: (payload: {
    reportedUserId: string;
    reportedUserName: string;
    reportedUserUsername?: string;
    reason: string;
    details?: string;
  }) => void;
  onSendMessage: (userId: string) => void;
  onSendGift?: (
    targetUser: UserProfile,
    gift: GiftDefinition,
    currency?: GiftCurrencyType
  ) => boolean | Promise<boolean>;
  onSelectPost: (postId: string) => void;
  onSelectUserProfile?: (userId: string, fallbackName?: string) => void;
  onJoinLiveStream?: (streamId: string) => void;
  onOpenWallet?: () => void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export const PublicProfileModal: React.FC<PublicProfileModalProps> = ({
  user,
  posts,
  allUsers = [],
  onlineUserIds,
  currentUserCoins = 0,
  currentUserSilverCoins = 0,
  currentUserId = '',
  myFollowingIds = [],
  stories = [],
  liveStreams = [],
  giftLogs = [],
  giftCatalog = GIFT_CATALOG,
  isSelf,
  isFollowing,
  isBlocked = false,
  onClose,
  onToggleFollow,
  onToggleBlock,
  onReportUser,
  onSendMessage,
  onSendGift,
  onSelectPost,
  onSelectUserProfile,
  onJoinLiveStream,
  onOpenWallet,
  onNotify,
}) => {
  // All hooks strictly at the top before any conditional return
  const [contentTab, setContentTab] = useState<ProfileShowcaseTab>('posts');
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [isGiftSheetOpen, setIsGiftSheetOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [previewStory, setPreviewStory] = useState<StoryItem | null>(null);
  const [remoteFollows, setRemoteFollows] = useState<{
    followerIds: string[];
    followingIds: string[];
  }>({ followerIds: [], followingIds: [] });
  const [remoteBookmarkedIds, setRemoteBookmarkedIds] = useState<string[]>([]);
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

  const targetUserId = user?.id || '';

  useEffect(() => {
    if (!targetUserId) return;
    setContentTab('posts');
    setIsGiftSheetOpen(false);
    setIsReportModalOpen(false);
    setPreviewStory(null);
    setCopiedUsername(false);

    if (!isSupabaseConfigured) {
      setRemoteFollows({ followerIds: [], followingIds: [] });
      setRemoteBookmarkedIds([]);
      setRemoteGiftNotifs([]);
      return;
    }

    let cancelled = false;
    Promise.all([
      fetchUserFollowConnections(targetUserId),
      fetchUserBookmarks(targetUserId),
      fetchUserReceivedGiftNotifications(targetUserId),
    ])
      .then(([connections, bookmarks, giftNotifs]) => {
        if (cancelled) return;
        setRemoteFollows(connections);
        setRemoteBookmarkedIds(bookmarks);
        setRemoteGiftNotifs(giftNotifs);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [targetUserId]);

  const safePosts = useMemo(() => (Array.isArray(posts) ? posts : []), [posts]);

  const authoredPosts = useMemo(
    () => (targetUserId ? safePosts.filter((p) => p.authorId === targetUserId) : []),
    [safePosts, targetUserId]
  );

  const likedPosts = useMemo(
    () =>
      targetUserId
        ? safePosts.filter((p) => p.likedByIds?.includes(targetUserId))
        : [],
    [safePosts, targetUserId]
  );

  const bookmarkedPosts = useMemo(() => {
    const bookmarkSet = new Set(remoteBookmarkedIds);
    return safePosts.filter((p) => bookmarkSet.has(p.id));
  }, [safePosts, remoteBookmarkedIds]);

  const receivedGifts = useMemo(() => {
    if (!user) return [];
    return buildReceivedGiftShowcase(user, giftLogs, remoteGiftNotifs);
  }, [user, giftLogs, remoteGiftNotifs]);

  const activeStory = useMemo(
    () =>
      targetUserId
        ? (Array.isArray(stories) ? stories : []).find(
            (s) => s.userId === targetUserId && (s.mediaUrl || s.noteText)
          ) || null
        : null,
    [stories, targetUserId]
  );

  const activeUserLiveStream = useMemo(() => {
    if (!targetUserId) return null;
    const list = Array.isArray(liveStreams) ? liveStreams : [];
    const targetFullName = (user?.fullName || '').trim();
    return (
      list.find(
        (s) =>
          s.hostId === targetUserId ||
          Boolean(
            s.pkState?.active &&
              (s.pkState.rightUserId === targetUserId ||
                (targetFullName && s.pkState.rightName === targetFullName))
          )
      ) || null
    );
  }, [liveStreams, targetUserId, user?.fullName]);

  if (!user) return null;

  const effectiveFollowingCount = Math.max(
    user.followingCount || 0,
    remoteFollows.followingIds.length
  );
  const effectiveFollowersCount = Math.max(
    user.followersCount || 0,
    remoteFollows.followerIds.length
  );
  const effectiveLikesCount = Math.max(
    user.likesCount || 0,
    authoredPosts.reduce((sum, p) => sum + (p.likesCount || 0), 0)
  );

  const handleCopyUsername = () => {
    const text = `@${user.username}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedUsername(true);
    onNotify?.(`${text} kopyalandı!`, 'success');
    window.setTimeout(() => setCopiedUsername(false), 2000);
  };

  const handleOpenFollowList = async (tab: 'following' | 'followers') => {
    setFollowModalState({ isOpen: true, tab, loading: isSupabaseConfigured });
    if (isSupabaseConfigured) {
      const res = await fetchUserFollowConnections(user.id);
      setRemoteFollows(res);
      setFollowModalState((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-black/82 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${user.fullName} profili`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-lg max-h-[90dvh] rounded-t-3xl md:rounded-3xl bg-[#0B0F19] border-t md:border border-amber-400/20 flex flex-col overflow-hidden animate-sheet-up shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
      >
        {/* Top VIP Glass Bar */}
        <header className="px-4 py-3 border-b border-white/10 bg-[#0B0F19]/92 backdrop-blur-lg flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] shrink-0" />
            <span className="font-display text-sm sm:text-base font-extrabold text-white truncate">
              @{user.username}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/8 hover:bg-white/14 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 pb-[max(24px,env(safe-area-inset-bottom))] space-y-5">
          {/* 1. VIP Aurora Cover + Glowing Neon Avatar + VIP Lv + Copyable @username + Colored Bio + Links */}
          <VipProfileBannerAndIdentity
            user={user}
            isSelf={false}
            onlineUserIds={onlineUserIds}
            activeStory={activeStory}
            activeLiveStream={activeUserLiveStream}
            copiedUsername={copiedUsername}
            onCopyUsername={handleCopyUsername}
            onOpenStoryPreview={(story) => setPreviewStory(story)}
            onJoinLiveStream={
              onJoinLiveStream
                ? (streamId) => {
                    onClose();
                    onJoinLiveStream(streamId);
                  }
                : undefined
            }
          />

          {/* 2. Glassmorphism Statistics Row */}
          <VipProfileStatsRow
            followingCount={effectiveFollowingCount}
            followersCount={effectiveFollowersCount}
            likesCount={effectiveLikesCount}
            onOpenFollowList={handleOpenFollowList}
          />

          {/* 3. Action Buttons: İzlə / Mesaj Yaz / Hədiyyə Göndər + Blok / Şikayət */}
          {!isSelf && (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFollow(user.id, user.fullName)}
                  className={`min-h-[46px] px-2 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                    isFollowing
                      ? 'bg-white/10 border border-white/18 text-white hover:bg-white/16'
                      : 'bg-gradient-to-r from-rose-500 via-fuchsia-500 to-amber-400 text-slate-950 shadow-lg shadow-rose-500/20 hover:brightness-105'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>İzlənilir</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>İzlə</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSendMessage(user.id);
                  }}
                  disabled={isBlocked}
                  className="min-h-[46px] px-2 rounded-2xl bg-white/10 hover:bg-white/16 disabled:opacity-45 border border-white/15 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>Mesaj Yaz</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isBlocked) {
                      onNotify?.('Bloklanmış istifadəçiyə hədiyyə göndərilə bilməz.', 'error');
                      return;
                    }
                    setIsGiftSheetOpen(true);
                  }}
                  disabled={isBlocked}
                  className="min-h-[46px] px-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 disabled:opacity-45 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/25 hover:brightness-105 whitespace-nowrap"
                >
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>Hədiyyə</span>
                </button>
              </div>

              {(onToggleBlock || onReportUser) && (
                <div className="grid grid-cols-2 gap-2">
                  {onToggleBlock && (
                    <button
                      type="button"
                      onClick={() => onToggleBlock(user.id, user.fullName)}
                      className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isBlocked
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-rose-500/12 border-rose-500/30 text-rose-300 hover:bg-rose-500/22'
                      }`}
                    >
                      {isBlocked ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Blokdan çıxar</span>
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5 shrink-0" />
                          <span>Blok et</span>
                        </>
                      )}
                    </button>
                  )}

                  {onReportUser && (
                    <button
                      type="button"
                      onClick={() => setIsReportModalOpen(true)}
                      className="min-h-[40px] px-3 rounded-xl bg-white/8 hover:bg-amber-500/15 border border-white/12 hover:border-amber-400/35 text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Flag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>Şikayət et (Spam)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 4. 4-Tab Modern Showcase (Paylaşımlar, Bəyəndiklərim, Əlfəcinlər, Hədiyyələr) */}
          <Profile4TabShowcase
            activeTab={contentTab}
            onChangeTab={setContentTab}
            authoredPosts={authoredPosts}
            likedPosts={likedPosts}
            bookmarkedPosts={bookmarkedPosts}
            receivedGifts={receivedGifts}
            isSelf={isSelf}
            onSelectPost={(postId) => {
              onClose();
              onSelectPost(postId);
            }}
            onSendGiftClick={!isSelf ? () => setIsGiftSheetOpen(true) : undefined}
          />
        </div>
      </div>

      {/* Direct VIP Gift Sheet */}
      {!isSelf && (
        <GiftDrawerSheet
          isOpen={isGiftSheetOpen}
          recipientName={user.fullName}
          coins={currentUserCoins}
          silverCoins={currentUserSilverCoins}
          gifts={giftCatalog}
          onClose={() => setIsGiftSheetOpen(false)}
          onSendGift={async (gift, currency) => {
            if (!onSendGift) return false;
            return onSendGift(user, gift, currency);
          }}
          onOpenWallet={() => {
            setIsGiftSheetOpen(false);
            onClose();
            onOpenWallet?.();
          }}
        />
      )}

      {/* Followers / Following List Modal */}
      <FollowListModal
        isOpen={followModalState.isOpen}
        initialTab={followModalState.tab}
        targetName={user.fullName}
        followingIds={remoteFollows.followingIds}
        followerIds={remoteFollows.followerIds}
        allUsers={allUsers}
        onlineUserIds={onlineUserIds}
        myFollowingIds={myFollowingIds}
        currentUserId={currentUserId}
        loading={followModalState.loading}
        onClose={() =>
          setFollowModalState((prev) => ({ ...prev, isOpen: false }))
        }
        onSelectUser={(uid, name) => {
          onSelectUserProfile?.(uid, name);
        }}
        onToggleFollow={onToggleFollow}
      />

      {/* Active Story Preview Modal */}
      {previewStory && (
        <div
          className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewStory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#121728] overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2">
                <img
                  src={user.avatarUrl || ASSETS.vipAvatar}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-amber-300"
                />
                <span className="text-xs font-extrabold text-white">
                  {user.fullName} · Status
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewStory(null)}
                aria-label="Bağla"
                className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewStory.mediaUrl ? (
              previewStory.mediaType === 'video' ? (
                <video
                  src={previewStory.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[65dvh] object-contain bg-black"
                />
              ) : (
                <img
                  src={previewStory.mediaUrl}
                  alt={previewStory.noteText || 'Status'}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[65dvh] object-contain bg-black"
                />
              )
            ) : null}
            {previewStory.noteText && (
              <p className="p-4 text-xs sm:text-sm font-semibold text-amber-100 text-center">
                {previewStory.noteText}
              </p>
            )}
          </div>
        </div>
      )}
      {/* Report User Modal */}
      {!isSelf && onReportUser && (
        <ReportUserModal
          isOpen={isReportModalOpen}
          targetUserId={user.id}
          targetUserName={user.fullName}
          targetUsername={user.username}
          onClose={() => setIsReportModalOpen(false)}
          onSubmitReport={(payload) => {
            onReportUser(payload);
            setIsReportModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
