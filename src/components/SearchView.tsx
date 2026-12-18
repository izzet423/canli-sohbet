import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Eye,
  Flame,
  Hash,
  Loader2,
  Mic,
  Play,
  Radio,
  Search,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import type {
  FeedPost,
  LiveStreamRoom,
  UserProfile,
  VoiceRoom,
} from '../types/pultok';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchPopularProfilesFromSupabase,
  searchPlatformLive,
} from '../lib/supabaseSync';
import { computePostViews } from './ProfileSocialShared';

export type SearchCategoryTab = 'all' | 'users' | 'videos' | 'rooms';

interface SearchViewProps {
  currentUserId?: string;
  platformUsers: UserProfile[];
  posts: FeedPost[];
  voiceRooms: VoiceRoom[];
  liveStreams: LiveStreamRoom[];
  followingIds: string[];
  onlineUserIds?: Set<string>;
  blockedByMeIds?: string[];
  blockedMeIds?: string[];
  onSelectPost: (postId: string) => void;
  onOpenPublicProfile: (userId: string, fallbackName?: string) => void;
  onToggleFollow: (userId: string, fullName: string) => void;
  onJoinVoiceRoom: (roomId: string) => void;
  onJoinLiveStream: (streamId: string) => void;
}

const DEFAULT_TREND_HASHTAGS = [
  '#Bakı',
  '#PulTok',
  '#Canlı',
  '#Musiqi',
  '#Viktorina',
  '#Söhbət',
  '#Remix',
  '#Trend',
];

function formatCompactCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export const SearchView: React.FC<SearchViewProps> = ({
  currentUserId = '',
  platformUsers,
  posts,
  voiceRooms,
  liveStreams,
  followingIds,
  onlineUserIds,
  blockedByMeIds = [],
  blockedMeIds = [],
  onSelectPost,
  onOpenPublicProfile,
  onToggleFollow,
  onJoinVoiceRoom,
  onJoinLiveStream,
}) => {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<SearchCategoryTab>('all');
  const [isSearching, setIsSearching] = useState(false);
  const [remoteUsers, setRemoteUsers] = useState<UserProfile[] | null>(null);
  const [remotePosts, setRemotePosts] = useState<FeedPost[] | null>(null);
  const [remoteVoiceRooms, setRemoteVoiceRooms] = useState<VoiceRoom[] | null>(null);
  const [remoteLiveStreams, setRemoteLiveStreams] = useState<LiveStreamRoom[] | null>(
    null
  );
  const [popularRemoteUsers, setPopularRemoteUsers] = useState<UserProfile[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchSeqRef = useRef(0);

  const blockedSet = useMemo(
    () => new Set([...blockedByMeIds, ...blockedMeIds]),
    [blockedByMeIds, blockedMeIds]
  );

  // Load popular profiles when SearchView mounts (for empty-state recommendations)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    void fetchPopularProfilesFromSupabase(18).then((rows) => {
      if (active && rows.length > 0) {
        setPopularRemoteUsers(rows);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const executeSearch = async (rawTerm?: string) => {
    const trimmed = String(rawTerm !== undefined ? rawTerm : query).trim();
    if (!trimmed) {
      searchSeqRef.current += 1;
      setIsSearching(false);
      setRemoteUsers(null);
      setRemotePosts(null);
      setRemoteVoiceRooms(null);
      setRemoteLiveStreams(null);
      return;
    }

    const requestId = ++searchSeqRef.current;
    if (!isSupabaseConfigured) {
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    try {
      const res = await searchPlatformLive(trimmed, currentUserId);
      if (searchSeqRef.current !== requestId) return;

      if (res) {
        setRemoteUsers(res.users);
        setRemotePosts(res.posts);
        setRemoteVoiceRooms(res.voiceRooms);
        setRemoteLiveStreams(res.liveStreams);
      } else {
        setRemoteUsers(null);
        setRemotePosts(null);
        setRemoteVoiceRooms(null);
        setRemoteLiveStreams(null);
      }
    } finally {
      if (searchSeqRef.current === requestId) {
        setIsSearching(false);
      }
    }
  };

  useEffect(() => {
    if (!query.trim()) {
      searchSeqRef.current += 1;
      setIsSearching(false);
      setRemoteUsers(null);
      setRemotePosts(null);
      setRemoteVoiceRooms(null);
      setRemoteLiveStreams(null);
    }
  }, [query]);

  const normalizedQuery = query.trim().toLowerCase();
  const hasQuery = normalizedQuery.length > 0;

  // Compute local fallback + merge with live Supabase results
  const matchedUsers = useMemo(() => {
    if (!hasQuery) return [];
    const localMatches = (Array.isArray(platformUsers) ? platformUsers : []).filter(
      (u) =>
        !u.isBanned &&
        !blockedSet.has(u.id) &&
        (u.username.toLowerCase().includes(normalizedQuery) ||
          u.fullName.toLowerCase().includes(normalizedQuery))
    );
    const byId = new Map<string, UserProfile>();
    (remoteUsers || []).forEach((u) => {
      if (!u.isBanned && !blockedSet.has(u.id)) {
        byId.set(u.id, u);
      }
    });
    localMatches.forEach((u) => {
      if (!byId.has(u.id)) {
        byId.set(u.id, u);
      }
    });
    return Array.from(byId.values()).sort(
      (a, b) => (b.followersCount || 0) - (a.followersCount || 0)
    );
  }, [hasQuery, normalizedQuery, platformUsers, remoteUsers, blockedSet]);

  const matchedPosts = useMemo(() => {
    if (!hasQuery) return [];
    const localMatches = (Array.isArray(posts) ? posts : []).filter(
      (p) =>
        !blockedSet.has(p.authorId) &&
        (p.caption.toLowerCase().includes(normalizedQuery) ||
          p.audioTitle.toLowerCase().includes(normalizedQuery) ||
          p.authorUsername.toLowerCase().includes(normalizedQuery) ||
          p.authorName.toLowerCase().includes(normalizedQuery))
    );
    const byId = new Map<string, FeedPost>();
    (remotePosts || []).forEach((p) => {
      if (!blockedSet.has(p.authorId)) {
        byId.set(p.id, p);
      }
    });
    localMatches.forEach((p) => {
      if (!byId.has(p.id)) {
        byId.set(p.id, p);
      }
    });
    return Array.from(byId.values());
  }, [hasQuery, normalizedQuery, posts, remotePosts, blockedSet]);

  const matchedVoiceRooms = useMemo(() => {
    if (!hasQuery) return [];
    const localMatches = (Array.isArray(voiceRooms) ? voiceRooms : []).filter(
      (r) =>
        r.title.toLowerCase().includes(normalizedQuery) ||
        r.category.toLowerCase().includes(normalizedQuery) ||
        r.ownerName.toLowerCase().includes(normalizedQuery)
    );
    const byId = new Map<string, VoiceRoom>();
    (remoteVoiceRooms || []).forEach((r) => byId.set(r.id, r));
    localMatches.forEach((r) => {
      if (!byId.has(r.id)) byId.set(r.id, r);
    });
    return Array.from(byId.values());
  }, [hasQuery, normalizedQuery, voiceRooms, remoteVoiceRooms]);

  const matchedLiveStreams = useMemo(() => {
    if (!hasQuery) return [];
    const localMatches = (Array.isArray(liveStreams) ? liveStreams : []).filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.hostName.toLowerCase().includes(normalizedQuery) ||
        s.hostUsername.toLowerCase().includes(normalizedQuery)
    );
    const byId = new Map<string, LiveStreamRoom>();
    (remoteLiveStreams || []).forEach((s) => byId.set(s.id, s));
    localMatches.forEach((s) => {
      if (!byId.has(s.id)) byId.set(s.id, s);
    });
    return Array.from(byId.values());
  }, [hasQuery, normalizedQuery, liveStreams, remoteLiveStreams]);

  const totalRoomsCount = matchedVoiceRooms.length + matchedLiveStreams.length;

  // Popular users for empty state
  const popularUsers = useMemo(() => {
    const byId = new Map<string, UserProfile>();
    popularRemoteUsers.forEach((u) => {
      if (!u.isBanned && !blockedSet.has(u.id)) byId.set(u.id, u);
    });
    (Array.isArray(platformUsers) ? platformUsers : []).forEach((u) => {
      if (!u.isBanned && !blockedSet.has(u.id) && !byId.has(u.id)) {
        byId.set(u.id, u);
      }
    });
    return Array.from(byId.values())
      .sort((a, b) => (b.followersCount || 0) - (a.followersCount || 0))
      .slice(0, 12);
  }, [popularRemoteUsers, platformUsers, blockedSet]);

  // Trending hashtags extracted dynamically from post captions + defaults
  const trendHashtags = useMemo(() => {
    const counts = new Map<string, { label: string; score: number }>();
    const tagRe = /#([a-zA-Z0-9_əöüğıçşƏÖÜĞIÇŞ]{2,28})/g;
    (Array.isArray(posts) ? posts : []).forEach((post) => {
      const matches = (post.caption || '').match(tagRe);
      if (!matches) return;
      matches.forEach((rawTag) => {
        const key = rawTag.toLowerCase();
        const existing = counts.get(key);
        const weight = 1 + Math.min(5, Math.floor((post.likesCount || 0) / 10));
        if (existing) {
          existing.score += weight;
        } else {
          counts.set(key, { label: rawTag, score: weight });
        }
      });
    });

    const dynamicTags = Array.from(counts.values())
      .sort((a, b) => b.score - a.score)
      .map((t) => t.label);

    const seen = new Set(dynamicTags.map((t) => t.toLowerCase()));
    const merged = [...dynamicTags];
    DEFAULT_TREND_HASHTAGS.forEach((fallback) => {
      if (!seen.has(fallback.toLowerCase()) && merged.length < 10) {
        seen.add(fallback.toLowerCase());
        merged.push(fallback);
      }
    });
    return merged.slice(0, 10);
  }, [posts]);

  const showUsersSection =
    activeTab === 'all' || activeTab === 'users';
  const showVideosSection =
    activeTab === 'all' || activeTab === 'videos';
  const showRoomsSection =
    activeTab === 'all' || activeTab === 'rooms';

  const noResultsForActiveTab =
    hasQuery &&
    !isSearching &&
    ((activeTab === 'all' &&
      matchedUsers.length === 0 &&
      matchedPosts.length === 0 &&
      totalRoomsCount === 0) ||
      (activeTab === 'users' && matchedUsers.length === 0) ||
      (activeTab === 'videos' && matchedPosts.length === 0) ||
      (activeTab === 'rooms' && totalRoomsCount === 0));

  const renderUserCard = (user: UserProfile) => {
    const isSelf = Boolean(currentUserId && user.id === currentUserId);
    const isFollowing = followingIds.includes(user.id);
    const isOnline = onlineUserIds
      ? onlineUserIds.has(user.id)
      : false;

    return (
      <div
        key={user.id}
        onClick={() => onOpenPublicProfile(user.id, user.fullName)}
        className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#121728] border border-white/10 hover:border-amber-400/35 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-rose-500 shrink-0">
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover border-2 border-[#121728]"
            />
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#121728] ${
                isOnline ? 'bg-emerald-500' : 'bg-slate-500'
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-white truncate">
                {user.fullName || 'PulTok İstifadəçisi'}
              </p>
              {user.isVip && (
                <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
            </div>
            <p className="text-xs text-slate-400 truncate">
              @{user.username} ·{' '}
              <span className="text-slate-300 font-semibold tabular-nums">
                {formatCompactCount(user.followersCount || 0)} izləyici
              </span>
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-1.5 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {!isSelf && (
            <button
              type="button"
              onClick={() => onToggleFollow(user.id, user.fullName)}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                isFollowing
                  ? 'bg-white/10 text-slate-200 border border-white/15 hover:bg-white/15'
                  : 'bg-[#FACC15] hover:bg-[#eab308] text-black'
              }`}
            >
              {isFollowing ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>İzlənilir</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>İzlə</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenPublicProfile(user.id, user.fullName)}
            className="hidden sm:inline-flex min-h-[34px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-slate-200 items-center cursor-pointer"
          >
            Profilə bax
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-slate-100 pb-24 md:pb-8">
      {/* Sticky Search Bar + 4 Category Tabs */}
      <header className="sticky top-0 z-20 bg-[#0B0F19]/95 backdrop-blur-lg border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-4xl mx-auto space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void executeSearch(query);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="İstifadəçi, video, #heşteq və ya otaq axtar..."
                aria-label="PulTok axtarışı"
                className="w-full min-h-[44px] rounded-2xl bg-[#131928] border border-white/15 pl-10 pr-10 text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Axtarışı təmizlə"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isSearching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>Axtar</span>
              )}
            </button>
          </form>

          {/* 4 Category Tabs */}
          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#131928] border border-white/10">
            {(
              [
                { id: 'all', label: 'Hamısı' },
                {
                  id: 'users',
                  label: hasQuery ? `İnsanlar (${matchedUsers.length})` : 'İnsanlar',
                },
                {
                  id: 'videos',
                  label: hasQuery ? `Videolar (${matchedPosts.length})` : 'Videolar',
                },
                {
                  id: 'rooms',
                  label: hasQuery ? `Otaqlar (${totalRoomsCount})` : 'Otaqlar',
                },
              ] as Array<{ id: SearchCategoryTab; label: string }>
            ).map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer truncate ${
                    isSelected
                      ? 'bg-[#FACC15] text-black shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 pt-4 space-y-6">
        {/* Empty Query State: Trend Hashtags & Popular Users */}
        {!hasQuery ? (
          <>
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                  Trend Heşteqlər
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {trendHashtags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setQuery(tag);
                      void executeSearch(tag);
                    }}
                    className="min-h-[36px] px-3.5 rounded-full bg-[#131928] hover:bg-amber-400/15 border border-white/12 hover:border-amber-400/45 text-xs font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Hash className="w-3.5 h-3.5 text-amber-400" />
                    <span>{tag.replace(/^#/, '')}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-400" />
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white">
                    Məşhur İstifadəçilər
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">
                  {popularUsers.length} profil
                </span>
              </div>

              {popularUsers.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">
                  Hələ tövsiyə olunan istifadəçi yoxdur.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {popularUsers.map(renderUserCard)}
                </div>
              )}
            </section>
          </>
        ) : noResultsForActiveTab ? (
          <div className="py-16 text-center space-y-2">
            <Search className="w-10 h-10 text-slate-500 mx-auto" />
            <p className="font-display text-base font-bold text-white">
              "{query.trim()}" üzrə nəticə tapılmadı
            </p>
            <p className="text-xs text-slate-400">
              Başqa istifadəçi adı, heşteq və ya otaq adı yoxlayın.
            </p>
          </div>
        ) : (
          <>
            {/* a) İnsanlar / Səhifələr */}
            {showUsersSection && matchedUsers.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>İnsanlar</span>
                  </h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {matchedUsers.length} nəticə
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {matchedUsers.map(renderUserCard)}
                </div>
              </section>
            )}

            {/* b) Paylaşımlar / Videolar */}
            {showVideosSection && matchedPosts.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                    <Video className="w-4 h-4 text-rose-400" />
                    <span>Videolar və Paylaşımlar</span>
                  </h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {matchedPosts.length} nəticə
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {matchedPosts.map((post) => {
                    const viewsCount = computePostViews(post);
                    return (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onSelectPost(post.id)}
                        className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-black border border-white/10 hover:border-amber-400/50 cursor-pointer group text-left"
                      >
                        {post.mediaType === 'video' ? (
                          <video
                            src={post.mediaUrl}
                            poster={post.posterUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover bg-black group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <img
                            src={post.mediaUrl}
                            alt={post.caption}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover bg-black group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30 pointer-events-none" />

                        {post.mediaType === 'video' && (
                          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white">
                            <Play className="w-3 h-3 fill-white ml-0.5" />
                          </span>
                        )}

                        <div className="absolute bottom-2 left-2 right-2 space-y-0.5">
                          <p className="text-[11px] font-bold text-white line-clamp-2 leading-tight drop-shadow">
                            {post.caption || post.audioTitle}
                          </p>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-300">
                            <span className="truncate font-semibold">
                              @{post.authorUsername}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-amber-300 font-bold tabular-nums shrink-0">
                              <Eye className="w-3 h-3" />
                              {formatCompactCount(viewsCount)}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* c) Canlı Otaqlar */}
            {showRoomsSection && totalRoomsCount > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                    <Radio className="w-4 h-4 text-emerald-400" />
                    <span>Canlı və Səsli Otaqlar</span>
                  </h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {totalRoomsCount} otaq
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {matchedLiveStreams.map((stream) => (
                    <button
                      key={`live_${stream.id}`}
                      type="button"
                      onClick={() => onJoinLiveStream(stream.id)}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#121728] border border-rose-500/30 hover:border-rose-400 text-left cursor-pointer transition-colors"
                    >
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-black shrink-0">
                        <img
                          src={stream.coverUrl || stream.hostAvatarUrl}
                          alt={stream.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-black uppercase">
                          CANLI
                        </span>
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-white truncate">
                          {stream.title}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {stream.hostName}
                        </p>
                        <p className="text-[11px] font-bold text-rose-300 inline-flex items-center gap-1 tabular-nums">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{stream.viewerCount} izləyici</span>
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold shrink-0">
                        Qoşul
                      </span>
                    </button>
                  ))}

                  {matchedVoiceRooms.map((room) => (
                    <button
                      key={`voice_${room.id}`}
                      type="button"
                      onClick={() => onJoinVoiceRoom(room.id)}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#121728] border border-white/10 hover:border-amber-400/45 text-left cursor-pointer transition-colors"
                    >
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-black shrink-0">
                        <img
                          src={room.coverUrl || room.ownerAvatarUrl}
                          alt={room.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1 left-1 w-5 h-5 rounded-md bg-violet-600 text-white flex items-center justify-center">
                          <Mic className="w-3 h-3" />
                        </span>
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-white truncate">
                          {(room.isPrivate || Boolean(room.roomPin)) && (
                            <span className="mr-1" aria-label="Şifrəli otaq">🔒</span>
                          )}
                          {room.title}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {room.countryFlag} {room.ownerName} · {room.category}
                        </p>
                        <p className="text-[11px] font-bold text-amber-300 inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3.5 h-3.5" />
                          <span>{room.participantCount} nəfər</span>
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-[#FACC15] text-black text-xs font-extrabold shrink-0">
                        Qoşul
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};
