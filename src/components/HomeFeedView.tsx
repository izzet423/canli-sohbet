import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Disc3,
  Download,
  Flag,
  Gamepad2,
  Heart,
  Loader2,
  LogIn,
  Megaphone,
  MessageCircle,
  Mic,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Share2,
  Smartphone,
  Smile,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  FeedPost,
  InboxFriend,
  StoryItem,
  UserProfile,
} from '../types/pultok';
import { ASSETS } from '../data/seedData';
import { getApkDownloadUrl, isApkOrStandalone } from '../lib/apkMode';
import { uploadVoiceMessageToChatMedia } from '../lib/supabaseSync';
import { ApkDownloadButton } from './ApkDownloadButton';
import type { OriginalSoundPreset } from './CreatePostModal';
import { EmojiPicker } from './EmojiPicker';

const COMMENT_GIFS: Array<{ id: string; label: string; tags: string; url: string }> = [
  { id: 'g1', label: 'Alqış', tags: 'alqis super ela bravo clap', url: 'https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif' },
  { id: 'g2', label: 'Ürək', tags: 'urek sevgi ask love heart', url: 'https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif' },
  { id: 'g3', label: 'Gülüş', tags: 'gulus haha lol komik laugh', url: 'https://media.giphy.com/media/3o7TKr3nzbh5WgCFxe/giphy.gif' },
  { id: 'g4', label: 'Şok / Vau', tags: 'sok vau wow heyret', url: 'https://media.giphy.com/media/xT0xeJpnrWC4XWblEk/giphy.gif' },
  { id: 'g5', label: 'Alov', tags: 'alov od fire super', url: 'https://media.giphy.com/media/3oz8xIsloV7zOmt81G/giphy.gif' },
  { id: 'g6', label: 'Əla', tags: 'ela super ok thumb like', url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif' },
  { id: 'g7', label: 'Rəqs', tags: 'reqs party dance eylence', url: 'https://media.giphy.com/media/l0amJzVHIAfl7jMDos/giphy.gif' },
  { id: 'g8', label: 'Pul / Sikkə', tags: 'pul sikke money rich vip', url: 'https://media.giphy.com/media/LdOyjZ7io5Msw/giphy.gif' },
  { id: 'g9', label: 'Təbrik', tags: 'tebrik bayram party qutlama', url: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/giphy.gif' },
  { id: 'g10', label: 'Kral / VIP', tags: 'kral vip tac crown king', url: 'https://media.giphy.com/media/26u4cqiYI30juCOGY/giphy.gif' },
  { id: 'g11', label: 'Bravo', tags: 'bravo super best', url: 'https://media.giphy.com/media/yoJC2El7xJkYCadlWE/giphy.gif' },
  { id: 'g12', label: 'Möhtəşəm', tags: 'mohtesem ela perfect', url: 'https://media.giphy.com/media/yJFeycRK2DB4c/giphy.gif' },
];

interface HomeFeedViewProps {
  posts: FeedPost[];
  followingIds: string[];
  friends?: InboxFriend[];
  stories?: StoryItem[];
  onlineUserIds?: Set<string>;
  currentUser?: UserProfile;
  coins: number;
  silverCoins?: number;
  isGuest?: boolean;
  unreadNotificationsCount?: number;
  announcementBanner?: string;
  apkDownloadUrl?: string;
  adSenseClientId?: string;
  hideAds?: boolean;
  isFeedPaused?: boolean;
  initialPostId?: string | null;
  onOpenCreateStory?: () => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onAddComment: (
    postId: string,
    text: string,
    extras?: { audioUrl?: string; gifUrl?: string; audioDurationSec?: number }
  ) => boolean | void;
  onSharePost: (postId: string) => void;
  onSharePostToFriend?: (post: FeedPost, friendId: string) => void;
  onReportPost?: (post: FeedPost, reason: string) => void;
  onToggleFollow: (authorId: string, authorName: string) => void;
  onOpenWallet: () => void;
  onOpenNotifications?: () => void;
  onOpenSearch?: () => void;
  onOpenAuthPrompt?: () => void;
  onOpenPublicProfile?: (userId: string, fallbackName?: string) => void;
  onOpenCreatorChat: (authorId: string) => void;
  onUseOriginalSound?: (sound: OriginalSoundPreset) => void;
  onOpenGames?: () => void;
}

function formatCompactCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export const HomeFeedView: React.FC<HomeFeedViewProps> = ({
  posts,
  followingIds,
  friends = [],
  stories = [],
  onlineUserIds,
  currentUser,
  coins,
  silverCoins = 0,
  isGuest = false,
  unreadNotificationsCount = 0,
  announcementBanner,
  apkDownloadUrl,
  adSenseClientId = '',
  hideAds = false,
  isFeedPaused = false,
  initialPostId = null,
  onOpenCreateStory,
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onSharePost,
  onSharePostToFriend,
  onReportPost,
  onToggleFollow,
  onOpenWallet,
  onOpenNotifications,
  onOpenSearch,
  onOpenAuthPrompt,
  onOpenPublicProfile,
  onOpenCreatorChat,
  onUseOriginalSound,
  onOpenGames,
}) => {
  const [feedFilter, setFeedFilter] = useState<'for_you' | 'following'>('for_you');
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [shareMenuPost, setShareMenuPost] = useState<FeedPost | null>(null);
  const [reportTargetPost, setReportTargetPost] = useState<FeedPost | null>(null);
  const [sentFriendIds, setSentFriendIds] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [activeVideoIndex, setActiveVideoIndex] = useState<number>(0);
  const [pausedPostIds, setPausedPostIds] = useState<Record<string, boolean>>({});
  const [isMuted, setIsMuted] = useState(false);
  const [heartBurstPostId, setHeartBurstPostId] = useState<string | null>(null);
  const [expandedCaptionIds, setExpandedCaptionIds] = useState<Record<string, boolean>>({});
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [apkBannerDismissed, setApkBannerDismissed] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem('pultok_apk_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [activeStoryViewer, setActiveStoryViewer] = useState<StoryItem | null>(null);
  const [storyLiked, setStoryLiked] = useState(false);
  const [storyProgress, setStoryProgress] = useState(0);
  const [isStoryPaused, setIsStoryPaused] = useState(false);
  const [storyReplyText, setStoryReplyText] = useState('');
  const [watermarkCorner, setWatermarkCorner] = useState<'tl' | 'br'>('tl');
  const [downloadingPostId, setDownloadingPostId] = useState<string | null>(null);
  const [isCommentEmojiOpen, setIsCommentEmojiOpen] = useState(false);
  const [isCommentGifOpen, setIsCommentGifOpen] = useState(false);
  const [gifSearchQuery, setGifSearchQuery] = useState('');
  const [isRecordingVoiceComment, setIsRecordingVoiceComment] = useState(false);
  const [voiceCommentSeconds, setVoiceCommentSeconds] = useState(0);
  const [isUploadingVoiceComment, setIsUploadingVoiceComment] = useState(false);
  const [voiceCommentError, setVoiceCommentError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const singleTapTimerRef = useRef<number | null>(null);
  const commentRecorderRef = useRef<MediaRecorder | null>(null);
  const commentAudioChunksRef = useRef<Blob[]>([]);
  const commentRecordStartRef = useRef<number>(0);
  const commentPointerDownRef = useRef<number>(0);
  const commentCancelRecordRef = useRef<boolean>(false);

  // Comment voice recording timer & cleanup when comment modal closes
  useEffect(() => {
    if (!activeCommentPostId) {
      setIsCommentEmojiOpen(false);
      setIsCommentGifOpen(false);
      setVoiceCommentError(null);
      if (commentRecorderRef.current && commentRecorderRef.current.state !== 'inactive') {
        commentCancelRecordRef.current = true;
        try {
          commentRecorderRef.current.stop();
        } catch {
          // Ignore cleanup error
        }
      }
      setIsRecordingVoiceComment(false);
    }
  }, [activeCommentPostId]);

  useEffect(() => {
    if (!isRecordingVoiceComment) {
      setVoiceCommentSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setVoiceCommentSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecordingVoiceComment]);

  // TikTok style: alternate watermark between top-left and bottom-right every 4 seconds
  useEffect(() => {
    const watermarkTimer = window.setInterval(() => {
      setWatermarkCorner((prev) => (prev === 'tl' ? 'br' : 'tl'));
    }, 4000);
    return () => window.clearInterval(watermarkTimer);
  }, []);

  const handleDownloadMedia = async (post: FeedPost) => {
    if (downloadingPostId) return;
    setDownloadingPostId(post.id);

    try {
      const cleanUsername = (post.authorUsername || 'user').replace(/[^a-zA-Z0-9_]/g, '');

      if (post.mediaType === 'image') {
        const img = new Image();
        img.crossOrigin = 'anonymous';

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Şəkil yüklənə bilmədi.'));
          img.src = post.mediaUrl;
        });

        const canvas = document.createElement('canvas');
        const width = img.naturalWidth || 1080;
        const height = img.naturalHeight || 1920;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas konteksti yaradıla bilmədi.');

        // 1. Draw original photo
        ctx.drawImage(img, 0, 0, width, height);

        // 2. Watermark stamp on bottom-right corner
        const scale = Math.max(0.6, width / 1080);
        const padX = 40 * scale;
        const padY = 56 * scale;
        const boxW = 260 * scale;
        const boxH = 74 * scale;
        const boxX = width - boxW - padX;
        const boxY = height - boxH - padY;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(boxX, boxY, boxW, boxH, 18 * scale);
        } else {
          ctx.rect(boxX, boxY, boxW, boxH);
        }
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.5 * scale;
        ctx.stroke();

        // PulTok logo icon
        const iconSize = 46 * scale;
        const iconX = boxX + 14 * scale;
        const iconY = boxY + (boxH - iconSize) / 2;
        const grad = ctx.createLinearGradient(iconX, iconY, iconX + iconSize, iconY + iconSize);
        grad.addColorStop(0, '#F59E0B');
        grad.addColorStop(0.5, '#EC4899');
        grad.addColorStop(1, '#8B5CF6');
        ctx.fillStyle = grad;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(iconX, iconY, iconSize, iconSize, 12 * scale);
        } else {
          ctx.rect(iconX, iconY, iconSize, iconSize);
        }
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${24 * scale}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', iconX + iconSize / 2, iconY + iconSize / 2 + 1);

        // PulTok title and @username text
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 ${21 * scale}px sans-serif`;
        ctx.fillText('PulTok', iconX + iconSize + 12 * scale, boxY + 30 * scale);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = `700 ${15 * scale}px sans-serif`;
        ctx.fillText(`@${cleanUsername}`, iconX + iconSize + 12 * scale, boxY + 54 * scale);
        ctx.restore();

        canvas.toBlob((blob) => {
          if (!blob) return;
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = `PulTok_${cleanUsername}.jpg`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(blobUrl);
        }, 'image/jpeg', 0.95);
      } else {
        // Video download as PulTok_username.mp4
        try {
          const res = await fetch(post.mediaUrl);
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = `PulTok_${cleanUsername}.mp4`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(blobUrl);
        } catch {
          const a = document.createElement('a');
          a.href = post.mediaUrl;
          a.target = '_blank';
          a.download = `PulTok_${cleanUsername}.mp4`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      }
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloadingPostId(null);
    }
  };

  const safePosts = Array.isArray(posts) ? posts : [];
  const safeFollowingIds = Array.isArray(followingIds) ? followingIds : [];
  const safeFriends = Array.isArray(friends) ? friends : [];
  const safeStories = Array.isArray(stories) ? stories : [];

  const visiblePosts =
    feedFilter === 'following'
      ? safePosts.filter((p) => safeFollowingIds.includes(p.authorId))
      : safePosts;

  const effectiveFeedPaused =
    isFeedPaused ||
    activeStoryViewer !== null ||
    activeCommentPostId !== null ||
    shareMenuPost !== null ||
    reportTargetPost !== null;

  useEffect(() => {
    setActiveVideoIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [feedFilter]);

  useEffect(() => {
    if (!initialPostId || !containerRef.current) return;
    const target = containerRef.current.querySelector(
      `[data-post-id="${initialPostId}"]`
    ) as HTMLElement | null;
    if (target) {
      const idxAttr = target.dataset.feedIndex;
      if (idxAttr !== undefined) {
        const parsedIdx = Number(idxAttr);
        if (Number.isFinite(parsedIdx)) {
          setActiveVideoIndex(parsedIdx);
        }
      }
      target.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
    }
  }, [initialPostId]);

  // Track which vertical snap item occupies >= 70% of the feed viewport
  useEffect(() => {
    const root = containerRef.current;
    if (!root || visiblePosts.length === 0) return;

    const cards = Array.from(
      root.querySelectorAll<HTMLElement>('[data-feed-index]')
    );
    if (cards.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.7) {
            if (
              !bestEntry ||
              entry.intersectionRatio > bestEntry.intersectionRatio
            ) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const idxStr = (bestEntry.target as HTMLElement).dataset.feedIndex;
          if (idxStr !== undefined) {
            const parsed = Number(idxStr);
            if (Number.isFinite(parsed)) {
              setActiveVideoIndex(parsed);
            }
          }
        }
      },
      {
        root,
        threshold: [0.7, 0.85, 1.0],
      }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [visiblePosts, feedFilter, hideAds]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  const activeCommentPost =
    safePosts.find((p) => p.id === activeCommentPostId) || null;

  const handleMediaTap = (post: FeedPost) => {
    const now = Date.now();
    if (lastTapRef.current.id === post.id && now - lastTapRef.current.time < 280) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (!post.isLiked) {
        onToggleLike(post.id);
      }
      setHeartBurstPostId(post.id);
      window.setTimeout(() => {
        setHeartBurstPostId((prev) => (prev === post.id ? null : prev));
      }, 750);
      lastTapRef.current = { id: '', time: 0 };
      return;
    }

    lastTapRef.current = { id: post.id, time: now };
    if (post.mediaType === 'video') {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
      singleTapTimerRef.current = window.setTimeout(() => {
        setPausedPostIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }));
        singleTapTimerRef.current = null;
      }, 210);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentPost || !commentText.trim()) return;
    const result = onAddComment(activeCommentPost.id, commentText.trim());
    if (result === false) return;
    setCommentText('');
    setIsCommentEmojiOpen(false);
    setIsCommentGifOpen(false);
  };

  const handleSelectCommentGif = (gifUrl: string) => {
    if (!activeCommentPost) return;
    const result = onAddComment(activeCommentPost.id, 'GIF', { gifUrl });
    if (result === false) return;
    setIsCommentGifOpen(false);
    setIsCommentEmojiOpen(false);
    setGifSearchQuery('');
  };

  const stopCommentVoiceRecording = (cancel = false) => {
    commentCancelRecordRef.current = cancel;
    if (commentRecorderRef.current && commentRecorderRef.current.state !== 'inactive') {
      try {
        commentRecorderRef.current.stop();
      } catch {
        // Ignore stop error
      }
    }
    setIsRecordingVoiceComment(false);
  };

  const startCommentVoiceRecording = async () => {
    if (!activeCommentPost) return;
    if (isGuest && onOpenAuthPrompt) {
      onOpenAuthPrompt();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceCommentError('Bu cihazda səs yazma dəstəklənmir.');
      return;
    }
    setVoiceCommentError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const supportedTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/mpeg',
      ];
      const mimeType =
        supportedTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      commentAudioChunksRef.current = [];
      commentCancelRecordRef.current = false;
      commentRecordStartRef.current = Date.now();
      const targetPostId = activeCommentPost.id;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          commentAudioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const wasCancelled = commentCancelRecordRef.current;
        commentCancelRecordRef.current = false;
        if (wasCancelled) {
          commentAudioChunksRef.current = [];
          return;
        }

        const duration = Math.max(
          1,
          Math.round((Date.now() - commentRecordStartRef.current) / 1000)
        );
        const resolvedMime = (recorder.mimeType || mimeType || 'audio/webm')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const ext: 'webm' | 'mp4' | 'mp3' | 'ogg' = resolvedMime.includes('mp4')
          ? 'mp4'
          : resolvedMime.includes('mpeg')
          ? 'mp3'
          : resolvedMime.includes('ogg')
          ? 'ogg'
          : 'webm';
        const blob = new Blob(commentAudioChunksRef.current, {
          type: resolvedMime || 'audio/webm',
        });
        commentAudioChunksRef.current = [];

        if (blob.size < 100) {
          setVoiceCommentError('Səs qeydə alınmadı. Yenidən cəhd edin.');
          return;
        }

        setIsUploadingVoiceComment(true);
        try {
          const audioFile = new File([blob], `comment_voice_${Date.now()}.${ext}`, {
            type: resolvedMime || 'audio/webm',
          });
          const audioUrl = await uploadVoiceMessageToChatMedia(audioFile, ext);
          if (!audioUrl || !/^https?:\/\//i.test(audioUrl) || audioUrl.startsWith('blob:')) {
            throw new Error('Etibarlı səs linki alına bilmədi.');
          }
          setVoiceCommentError(null);
          onAddComment(targetPostId, 'Səsli şərh', {
            audioUrl,
            audioDurationSec: duration,
          });
        } catch (err) {
          setVoiceCommentError(
            err instanceof Error && err.message
              ? err.message
              : 'Səsli şərh yüklənə bilmədi.'
          );
        } finally {
          setIsUploadingVoiceComment(false);
        }
      };

      commentRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecordingVoiceComment(true);
      setIsCommentEmojiOpen(false);
      setIsCommentGifOpen(false);
    } catch {
      commentRecorderRef.current = null;
      setIsRecordingVoiceComment(false);
      setVoiceCommentError('Səsli şərh üçün mikrofon icazəsi tələb olunur.');
    }
  };

  const handleCommentMicPointerDown = () => {
    if (isRecordingVoiceComment || isUploadingVoiceComment) return;
    commentPointerDownRef.current = Date.now();
    void startCommentVoiceRecording();
  };

  const handleCommentMicPointerUp = () => {
    if (!isRecordingVoiceComment) return;
    const heldMs = Date.now() - commentPointerDownRef.current;
    if (heldMs >= 450) {
      stopCommentVoiceRecording(false);
    }
  };

  const openCreatorProfile = (userId: string, fallbackName?: string) => {
    if (onOpenPublicProfile) {
      onOpenPublicProfile(userId, fallbackName);
    } else {
      onOpenCreatorChat(userId);
    }
  };

  const buildPostShareUrl = (post: FeedPost) =>
    `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;

  const copyTextSafely = async (value: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  const handleCopyPostLink = (post: FeedPost) => {
    const url = buildPostShareUrl(post);
    void copyTextSafely(url);
    setCopiedLink(true);
    onSharePost(post.id);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const handleSystemShare = async (post: FeedPost) => {
    const url = buildPostShareUrl(post);
    const shareText = post.caption
      ? `PulTok-da bu paylaşıma bax (@${post.authorUsername}): ${post.caption}`
      : `PulTok-da @${post.authorUsername} paylaşımına bax`;
    onSharePost(post.id);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'PulTok',
          text: shareText,
          url,
        });
        setShareMenuPost(null);
        return;
      } catch {
        // User cancelled or native share failed
        return;
      }
    }
    await copyTextSafely(url);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const resolveSoundLabel = (post: FeedPost) => {
    const raw = (post.audioTitle || '').trim();
    if (!raw || raw === 'Orijinal Səs' || raw === 'Orijinal Səs · PulTok') {
      return `Orijinal Səs - @${post.authorUsername}`;
    }
    return raw;
  };

  const handleUsePostSound = (post: FeedPost) => {
    const soundUrl =
      post.originalAudioUrl || (post.mediaType === 'video' ? post.mediaUrl : '');
    if (!soundUrl) return;
    if (isGuest && onOpenAuthPrompt) {
      onOpenAuthPrompt();
      return;
    }
    onUseOriginalSound?.({
      audioUrl: soundUrl,
      audioTitle: resolveSoundLabel(post),
      sourceAuthorUsername: post.authorUsername,
    });
  };

  const handleNextStory = () => {
    if (!activeStoryViewer) return;
    const currentIndex = safeStories.findIndex((s) => s.id === activeStoryViewer.id);
    if (currentIndex >= 0 && currentIndex < safeStories.length - 1) {
      setActiveStoryViewer(safeStories[currentIndex + 1]);
      setStoryProgress(0);
      setStoryLiked(false);
    } else {
      setActiveStoryViewer(null);
    }
  };

  const handlePrevStory = () => {
    if (!activeStoryViewer) return;
    const currentIndex = safeStories.findIndex((s) => s.id === activeStoryViewer.id);
    if (currentIndex > 0) {
      setActiveStoryViewer(safeStories[currentIndex - 1]);
      setStoryProgress(0);
      setStoryLiked(false);
    }
  };

  const handleStoryReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStoryViewer || !storyReplyText.trim()) return;
    const targetUserId = activeStoryViewer.userId;
    setActiveStoryViewer(null);
    onOpenCreatorChat(targetUserId);
    setStoryReplyText('');
  };

  useEffect(() => {
    if (!activeStoryViewer || isStoryPaused) return;
    setStoryProgress(0);
    const interval = setInterval(() => {
      setStoryProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          handleNextStory();
          return 100;
        }
        return prev + 1.25;
      });
    }, 60);
    return () => clearInterval(interval);
  }, [activeStoryViewer?.id, isStoryPaused]);

  const resolvedApkDownloadUrl = getApkDownloadUrl(apkDownloadUrl);
  const showBrowserApkBanner =
    !hideAds && !isApkOrStandalone() && !apkBannerDismissed;

  return (
    <div className="relative w-full h-[var(--app-height,100dvh)] bg-black overflow-hidden flex flex-col touch-pan-y">
      {/* Browser-Only Top Android APK Download Banner (Automatically hidden inside Capacitor/WebView APK) */}
      {showBrowserApkBanner && (
        <div className="relative z-30 w-full shrink-0 pt-[env(safe-area-inset-top)] bg-gradient-to-r from-[#1A102E] via-[#26123B] to-[#121728] border-b border-amber-400/30 px-3 py-2 flex items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center shrink-0 shadow">
              <Smartphone className="w-4 h-4" />
            </span>
            <p className="text-[11px] sm:text-xs font-extrabold text-white truncate">
              PulTok Tətbiqini Yüklə (Android)
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={resolvedApkDownloadUrl}
              download="PULTOK.apk"
              rel="noopener noreferrer"
              className="min-h-[30px] px-3 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 shadow cursor-pointer whitespace-nowrap hover:brightness-105 active:scale-95 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Yüklə (APK)</span>
            </a>
            <button
              type="button"
              aria-label="APK bannerini bağla"
              onClick={() => {
                setApkBannerDismissed(true);
                try {
                  window.sessionStorage.setItem('pultok_apk_banner_dismissed', '1');
                } catch {
                  // Ignore storage errors
                }
              }}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="relative flex-1 min-h-0 w-full bg-black overflow-hidden flex flex-col items-center">
      {/* Top Floating Feed Switcher + Wallet / Login Pill + APK Download */}
      <div
        className={`absolute top-0 left-0 right-0 z-30 px-2 sm:px-4 pb-2 bg-gradient-to-b from-black/90 via-black/55 to-transparent pointer-events-none ${
          showBrowserApkBanner ? 'pt-2' : 'pt-[max(10px,env(safe-area-inset-top))]'
        }`}
      >
        {/* MOBILE 2-ROW HEADER (Prevents any overlap or squeezing on narrow screens) */}
        <div className="flex md:hidden flex-col gap-1.5 w-full">
          {/* Row 1: Left (Logo + ⚡ Yüklə), Right (Coin/Diamond Balance + 🔔 Notification) */}
          <div className="flex items-center justify-between gap-2 w-full pointer-events-auto">
            {/* Left: PulTok logo + ⚡ Yüklə */}
            <div className="flex items-center gap-1.5 shrink-0 min-w-0">
              <span className="text-sm font-black tracking-tight bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent drop-shadow-sm whitespace-nowrap shrink-0">
                PulTok
              </span>
              <ApkDownloadButton
                compact={true}
                label="⚡ Yüklə"
                apkDownloadUrl={apkDownloadUrl}
                className="whitespace-nowrap shrink-0"
              />
            </div>

            {/* Right: Coin / Diamond balance and Bell */}
            <div className="flex items-center gap-1.5 shrink-0">
              {isGuest && onOpenAuthPrompt ? (
                <button
                  type="button"
                  onClick={onOpenAuthPrompt}
                  className="min-h-[30px] px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-md shrink-0 whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">Daxil Ol</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenWallet}
                  className="min-h-[30px] px-2 py-1 rounded-full bg-black/60 backdrop-blur-md border border-amber-400/40 text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/80 transition-colors tabular-nums shrink-0 whitespace-nowrap shadow-sm"
                >
                  <span className="inline-flex items-center gap-0.5 text-amber-300 shrink-0 whitespace-nowrap">
                    <span>🪙</span>
                    <span>{coins}</span>
                  </span>
                  <span className="w-px h-3 bg-white/20 shrink-0" />
                  <span className="inline-flex items-center gap-0.5 text-cyan-200 shrink-0 whitespace-nowrap">
                    <span>🥈</span>
                    <span>{silverCoins}</span>
                  </span>
                </button>
              )}

              {onOpenNotifications && !isGuest && (
                <button
                  type="button"
                  onClick={onOpenNotifications}
                  aria-label="Bildirişlər"
                  className="relative min-w-[32px] min-h-[32px] rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer shrink-0 whitespace-nowrap shadow-sm"
                >
                  <Bell className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                      {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Centered "İzlədiklərim" and "Sənin Üçün" tabs */}
          <div className="flex items-center justify-center gap-6 py-0.5 w-full pointer-events-auto">
            <button
              type="button"
              onClick={() => setFeedFilter('following')}
              className={`relative py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                feedFilter === 'following'
                  ? 'text-white'
                  : 'text-white/60 hover:text-white/85'
              }`}
            >
              <span className="whitespace-nowrap">İzlədiklərim</span>
              {feedFilter === 'following' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setFeedFilter('for_you')}
              className={`relative py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                feedFilter === 'for_you'
                  ? 'text-white'
                  : 'text-white/60 hover:text-white/85'
              }`}
            >
              <span className="whitespace-nowrap">Sənin Üçün</span>
              {feedFilter === 'for_you' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400" />
              )}
            </button>

            {onOpenGames && (
              <button
                type="button"
                onClick={onOpenGames}
                className="min-h-[26px] px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 shadow-sm active:scale-95 transition-transform"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Oyunlar</span>
              </button>
            )}
          </div>
        </div>

        {/* DESKTOP HEADER (Single row) */}
        <div className="hidden md:flex items-center justify-between gap-4 w-full pointer-events-auto">
          {/* Left: PulTok logo + APK Download */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-base font-black tracking-tight bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent whitespace-nowrap shrink-0">
              PulTok
            </span>
            <ApkDownloadButton compact={true} apkDownloadUrl={apkDownloadUrl} className="whitespace-nowrap shrink-0" />
          </div>

          {/* Center: Tabs */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setFeedFilter('following')}
              className={`relative py-1.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                feedFilter === 'following' ? 'text-white' : 'text-white/60 hover:text-white/85'
              }`}
            >
              <span className="whitespace-nowrap">İzlədiklərim</span>
              {feedFilter === 'following' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setFeedFilter('for_you')}
              className={`relative py-1.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                feedFilter === 'for_you' ? 'text-white' : 'text-white/60 hover:text-white/85'
              }`}
            >
              <span className="whitespace-nowrap">Sənin Üçün</span>
              {feedFilter === 'for_you' && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-400" />
              )}
            </button>

            {onOpenGames && (
              <button
                type="button"
                onClick={onOpenGames}
                className="min-h-[30px] px-3 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Oyunlar</span>
              </button>
            )}
          </div>

          {/* Right: Wallet / Login + Notification Bell */}
          <div className="flex items-center gap-2 shrink-0">
            {isGuest && onOpenAuthPrompt ? (
              <button
                type="button"
                onClick={onOpenAuthPrompt}
                className="min-h-[36px] px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-lg shrink-0 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">Daxil Ol</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWallet}
                className="min-h-[36px] px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-amber-400/40 text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer hover:bg-black/75 transition-colors tabular-nums shrink-0 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1 text-amber-300 shrink-0 whitespace-nowrap">
                  <span>🪙</span>
                  <span>{coins}</span>
                </span>
                <span className="w-px h-3 bg-white/20 shrink-0" />
                <span className="inline-flex items-center gap-1 text-cyan-200 shrink-0 whitespace-nowrap">
                  <span>🥈</span>
                  <span>{silverCoins}</span>
                </span>
              </button>
            )}

            {onOpenNotifications && !isGuest && (
              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label="Bildirişlər"
                className="relative min-w-[36px] min-h-[36px] rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Bell className="w-4 h-4 text-amber-300 shrink-0" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Top Floating 24h Circular Status (Story) Strip */}
      <div
        className={`absolute left-0 right-0 z-20 px-3 py-1.5 flex items-center gap-3 overflow-x-auto no-scrollbar pointer-events-auto bg-gradient-to-b from-black/85 via-black/45 to-transparent ${
          showBrowserApkBanner
            ? 'top-[78px] md:top-[46px]'
            : 'top-[calc(76px+env(safe-area-inset-top))] md:top-[calc(50px+env(safe-area-inset-top))]'
        }`}
      >
        {/* Add My Status Button */}
        <button
          type="button"
          onClick={() => {
            if (onOpenCreateStory) {
              onOpenCreateStory();
            }
          }}
          className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer focus:outline-none"
        >
          <div className="relative w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 shadow-md group-hover:scale-105 transition-transform">
            <img
              src={currentUser?.avatarUrl || ASSETS.vipAvatar}
              alt="Status Paylaş"
              className="w-full h-full rounded-full object-cover border-2 border-black"
            />
            <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs shadow-md border-2 border-black">
              <Plus className="w-3 h-3 stroke-[3]" />
            </span>
          </div>
          <span className="text-[10px] font-bold text-white/90 truncate max-w-[62px]">
            Status Paylaş
          </span>
        </button>

        {/* Stories from creators */}
        {safeStories.map((story) => {
          const storyOnline = onlineUserIds
            ? onlineUserIds.has(story.userId)
            : Boolean(story.isOnline);
          return (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                setActiveStoryViewer(story);
                setStoryLiked(false);
                setStoryProgress(0);
              }}
              className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer focus:outline-none"
            >
              <div className="relative w-14 h-14 rounded-full p-[2.5px] bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-600 shadow-md group-hover:scale-105 transition-transform">
                <img
                  src={story.avatarUrl || ASSETS.vipAvatar}
                  alt={story.userName}
                  className="w-full h-full rounded-full object-cover border-2 border-black"
                />
                <span
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-black ${
                    storyOnline ? 'bg-emerald-500' : 'bg-slate-500'
                  }`}
                />
              </div>
              <span className="text-[10px] font-bold text-white/90 truncate max-w-[62px]">
                {story.userName || `@${story.username}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Slim Admin Announcement Strip (Hidden inside APK/standalone mode) */}
      {!hideAds && announcementBanner?.trim() && !bannerDismissed && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 z-20 w-[min(92vw,420px)] rounded-xl bg-black/65 backdrop-blur-md border border-amber-400/35 px-3 py-1.5 flex items-center gap-2 text-[11px] text-amber-100 shadow-lg ${
            showBrowserApkBanner
              ? 'top-[162px] md:top-[134px]'
              : 'top-[calc(160px+env(safe-area-inset-top))] md:top-[calc(138px+env(safe-area-inset-top))]'
          }`}
        >
          <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate flex-1">{announcementBanner}</span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Elanı gizlət"
            className="text-slate-300 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Vertical Snap Scrolling Feed */}
      {visiblePosts.length === 0 ? (
        <div className="flex-1 w-full flex flex-col items-center justify-center p-6 text-center text-slate-200">
          {feedFilter === 'following' ? (
            <>
              <p className="font-display text-lg font-bold text-white">
                {isGuest
                  ? 'İzlədiklərini görmək üçün daxil ol'
                  : 'Hələ izlədiyiniz yaradıcı yoxdur'}
              </p>
              <p className="text-xs text-slate-400 mt-1.5 max-w-xs">
                "Sənin Üçün" bölməsində yaradıcıların profilindəki + işarəsinə toxunaraq onları izləyin.
              </p>
              <button
                type="button"
                onClick={() => setFeedFilter('for_you')}
                className="mt-4 min-h-[44px] px-5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Sənin Üçün Bölməsinə Qayıt
              </button>
            </>
          ) : (
            <>
              <p className="font-display text-lg font-bold text-white">
                Hələ paylaşım yoxdur
              </p>
              <p className="text-xs text-slate-400 mt-1.5 max-w-xs">
                Aşağıdakı "+" düyməsinə toxunaraq ilk foto və ya videonu paylaşın!
              </p>
            </>
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          className="flex-1 min-h-0 h-full w-full overflow-y-auto touch-pan-y snap-y snap-mandatory no-scrollbar"
        >
          {visiblePosts.map((post, index) => {
            const isFollowing = safeFollowingIds.includes(post.authorId);
            const isActiveSlide = index === activeVideoIndex;
            const isPaused = Boolean(pausedPostIds[post.id]);
            const isExpanded = Boolean(expandedCaptionIds[post.id]);
            const postComments = Array.isArray(post.comments) ? post.comments : [];
            const hasAttachedOriginalAudio = Boolean(
              post.originalAudioUrl && post.originalAudioUrl !== post.mediaUrl
            );
            const canUseSound = Boolean(
              post.originalAudioUrl || post.mediaType === 'video'
            );
            const soundLabel = resolveSoundLabel(post);

            return (
              <React.Fragment key={post.id}>
                <article
                  data-post-id={post.id}
                  data-feed-index={index}
                  className="relative h-full min-h-full w-full snap-start snap-always flex items-center justify-center bg-[#060911] overflow-hidden touch-pan-y"
                >
                  {/* Theatre container */}
                  <div
                    onClick={() => handleMediaTap(post)}
                    className="relative w-full h-full md:max-w-[460px] md:h-[calc(100dvh-24px)] md:rounded-3xl overflow-hidden bg-black cursor-pointer select-none shadow-2xl touch-pan-y"
                  >
                    {post.mediaType === 'video' ? (
                      <VideoSlide
                        src={post.mediaUrl}
                        posterUrl={post.posterUrl}
                        fallbackPosterUrl={post.authorAvatarUrl || ASSETS.coverBaku}
                        isActive={isActiveSlide}
                        isFeedPaused={effectiveFeedPaused}
                        isPaused={isPaused}
                        isMuted={isMuted}
                        forceMuted={hasAttachedOriginalAudio}
                        onAutoplayMutedFallback={() => setIsMuted(true)}
                      />
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover bg-black"
                      />
                    )}

                    {hasAttachedOriginalAudio && post.originalAudioUrl && (
                      <SyncedAudioTrack
                        src={post.originalAudioUrl}
                        isActive={isActiveSlide}
                        isFeedPaused={effectiveFeedPaused}
                        isPaused={isPaused}
                        isMuted={isMuted}
                        onAutoplayMutedFallback={() => setIsMuted(true)}
                      />
                    )}

                    {/* Contrast Scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35 pointer-events-none" />

                    {/* TikTok-Style Oscillating Watermark (alternates corners every 4s) */}
                    <div
                      className={`absolute z-20 pointer-events-none select-none transition-all duration-700 ease-in-out ${
                        watermarkCorner === 'tl'
                          ? 'top-[calc(64px+env(safe-area-inset-top))] left-3.5'
                          : 'bottom-[calc(140px+env(safe-area-inset-bottom))] right-20'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/50 backdrop-blur-xs border border-white/20 text-white shadow-xl opacity-85">
                        <span className="w-5 h-5 rounded-lg bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-600 flex items-center justify-center text-white text-[10px] font-black shadow-xs">
                          P
                        </span>
                        <div className="flex flex-col text-left leading-none">
                          <span className="text-[11px] font-black tracking-wider text-white drop-shadow">
                            PulTok
                          </span>
                          <span className="text-[9px] font-bold text-white/80 drop-shadow">
                            @{post.authorUsername}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Play/Pause Center Indicator for Video */}
                    {post.mediaType === 'video' && isPaused && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white">
                          <Play className="w-8 h-8 fill-white ml-1" />
                        </div>
                      </div>
                    )}

                    {/* Double-tap Heart Burst */}
                    {heartBurstPostId === post.id && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                        <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping" />
                      </div>
                    )}

                    {/* Sound Toggle Button for Video or Photo with Original Sound */}
                    {(post.mediaType === 'video' || hasAttachedOriginalAudio) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsMuted((prev) => !prev);
                        }}
                        aria-label={isMuted ? 'Səsi aç' : 'Səsi bağla'}
                        className={`absolute top-[146px] sm:top-[154px] left-3 z-20 min-w-[36px] h-8 sm:h-9 px-2.5 rounded-full backdrop-blur-md border text-white flex items-center justify-center gap-1.5 cursor-pointer ${
                          isMuted
                            ? 'bg-rose-500/80 border-rose-300/60 animate-pulse'
                            : 'bg-black/45 border-white/15'
                        }`}
                      >
                        {isMuted ? (
                          <>
                            <VolumeX className="w-4 h-4" />
                            <span className="text-[10px] font-bold">Səsi aç</span>
                          </>
                        ) : (
                          <Volume2 className="w-4 h-4 text-emerald-300" />
                        )}
                      </button>
                    )}

                    {/* Right Vertical Action Bar (positioned cleanly below header/coin balance & stories) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-2 sm:right-3 bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-5 z-20 flex flex-col items-center gap-1.5 sm:gap-2.5"
                    >
                      {/* Creator Avatar + Follow (+) */}
                      <div className="relative mb-0.5 sm:mb-1">
                        <button
                          type="button"
                          onClick={() => openCreatorProfile(post.authorId, post.authorName)}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-rose-500 cursor-pointer block"
                          aria-label={`${post.authorName} profilinə bax`}
                        >
                          <img
                            src={post.authorAvatarUrl}
                            alt={post.authorName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full rounded-full object-cover border-2 border-black"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFollow(post.authorId, post.authorName)}
                          aria-label={isFollowing ? 'İzlənilir' : 'İzlə'}
                          className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border-2 border-black shadow cursor-pointer transition-colors ${
                            isFollowing
                              ? 'bg-emerald-500 text-white'
                              : 'bg-rose-500 text-white hover:bg-rose-400'
                          }`}
                        >
                          {isFollowing ? (
                            <Check className="w-3 h-3 stroke-[3]" />
                          ) : (
                            <Plus className="w-3 h-3 stroke-[3]" />
                          )}
                        </button>
                      </div>

                      {/* Bəyən (Heart) */}
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        className="min-w-[38px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                          <Heart
                            className={`w-5 h-5 sm:w-7 sm:h-7 transition-colors ${
                              post.isLiked
                                ? 'text-rose-500 fill-rose-500'
                                : 'text-white'
                            }`}
                          />
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-white tabular-nums drop-shadow leading-none">
                          {formatCompactCount(post.likesCount)}
                        </span>
                      </button>

                      {/* Şərh (Comment) */}
                      <button
                        type="button"
                        onClick={() => setActiveCommentPostId(post.id)}
                        className="min-w-[38px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                          <MessageCircle className="w-5 h-5 sm:w-7 sm:h-7 text-white" />
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-white tabular-nums drop-shadow leading-none">
                          {formatCompactCount(postComments.length)}
                        </span>
                      </button>

                      {/* Əlfəcin (Bookmark) */}
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(post.id)}
                        className="min-w-[38px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                          <Bookmark
                            className={`w-5 h-5 sm:w-7 sm:h-7 transition-colors ${
                              post.isBookmarked
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-white'
                            }`}
                          />
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-white tabular-nums drop-shadow leading-none">
                          {formatCompactCount(post.bookmarksCount)}
                        </span>
                      </button>

                      {/* Paylaş (Share Menu) */}
                      <button
                        type="button"
                        onClick={() => {
                          setSentFriendIds({});
                          setCopiedLink(false);
                          setShareMenuPost(post);
                        }}
                        className="min-w-[38px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                          <Share2 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-white tabular-nums drop-shadow leading-none">
                          {formatCompactCount(post.sharesCount)}
                        </span>
                      </button>

                      {/* Yüklə (Download with Watermark) */}
                      <button
                        type="button"
                        disabled={downloadingPostId === post.id}
                        onClick={() => handleDownloadMedia(post)}
                        aria-label="Yüklə"
                        className="min-w-[38px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-90 transition-transform disabled:opacity-60"
                      >
                        <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-white/15 transition-colors">
                          {downloadingPostId === post.id ? (
                            <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300 animate-spin" />
                          ) : (
                            <Download className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                          )}
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold text-white drop-shadow leading-none">
                          {downloadingPostId === post.id ? 'Yüklənir' : 'Yüklə'}
                        </span>
                      </button>

                      {/* Şikayət (Report) */}
                      {onReportPost && (
                        <button
                          type="button"
                          onClick={() => setReportTargetPost(post)}
                          aria-label="Paylaşımdan şikayət et"
                          className="min-w-[38px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                        >
                          <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-rose-500/35 transition-colors">
                            <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-white/90" />
                          </span>
                          <span className="text-[9px] sm:text-[10px] font-bold text-white/85 drop-shadow leading-none">
                            Şikayət
                          </span>
                        </button>
                      )}

                      {/* Spinning Music Disc Icon (Click to use this original sound) */}
                      <button
                        type="button"
                        onClick={() => handleUsePostSound(post)}
                        disabled={!canUseSound}
                        aria-label="Bu səsi istifadə et"
                        title={canUseSound ? 'Bu səslə video paylaş' : soundLabel}
                        className="mt-0.5 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-gradient-to-tr from-zinc-900 via-zinc-700 to-zinc-900 border-2 border-amber-300/45 flex items-center justify-center shadow-lg animate-[spin_5s_linear_infinite] cursor-pointer disabled:opacity-60 disabled:cursor-default hover:scale-105 transition-transform"
                      >
                        <Disc3 className="w-5 h-5 sm:w-6 sm:h-6 text-amber-300" />
                      </button>
                    </div>

                    {/* Bottom Left Author, Caption & Audio Info */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-3.5 right-20 bottom-[calc(82px+env(safe-area-inset-bottom))] md:bottom-6 z-20 space-y-2 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCreatorProfile(post.authorId, post.authorName)}
                          className="font-display text-[15px] font-extrabold text-white drop-shadow hover:underline cursor-pointer"
                        >
                          @{post.authorUsername}
                        </button>
                        <span className="text-xs text-white/75">· {post.authorName}</span>
                      </div>

                      <p
                        onClick={() =>
                          setExpandedCaptionIds((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className={`text-[13px] leading-snug text-white/95 drop-shadow cursor-pointer ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {post.caption}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleUsePostSound(post)}
                        disabled={!canUseSound}
                        className="inline-flex max-w-full items-center gap-2 rounded-full bg-black/50 hover:bg-black/70 border border-white/15 px-2.5 py-1 text-xs text-white/95 backdrop-blur-sm transition-colors cursor-pointer disabled:opacity-75 disabled:cursor-default"
                      >
                        <Disc3 className="w-3.5 h-3.5 text-amber-300 shrink-0 animate-[spin_4s_linear_infinite]" />
                        <span className="truncate font-semibold">
                          🎵 {soundLabel}
                        </span>
                        {canUseSound && (
                          <span className="text-[10px] font-extrabold text-amber-300 shrink-0">
                            · İstifadə et
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* Share Menu Bottom Sheet */}
      {shareMenuPost && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end md:items-center justify-center"
          onClick={() => setShareMenuPost(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[#121728] border-t md:border border-white/15 p-4 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 animate-sheet-up shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-white">
                Paylaş
              </h3>
              <button
                type="button"
                onClick={() => setShareMenuPost(null)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Dostlara göndər */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-300">Dostlara göndər</p>
              {safeFriends.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Hələ dost siyahısı boşdur.
                </p>
              ) : (
                <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1">
                  {safeFriends.slice(0, 12).map((friend) => {
                    const alreadySent = Boolean(sentFriendIds[friend.id]);
                    return (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => {
                          if (isGuest && onOpenAuthPrompt) {
                            setShareMenuPost(null);
                            onOpenAuthPrompt();
                            return;
                          }
                          if (alreadySent) return;
                          onSharePostToFriend?.(shareMenuPost, friend.id);
                          onSharePost(shareMenuPost.id);
                          setSentFriendIds((prev) => ({ ...prev, [friend.id]: true }));
                        }}
                        className="flex flex-col items-center gap-1.5 w-16 shrink-0 cursor-pointer"
                      >
                        <div className="relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-violet-500">
                          <img
                            src={friend.avatarUrl}
                            alt={friend.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full rounded-full object-cover border-2 border-[#121728]"
                          />
                          {alreadySent && (
                            <span className="absolute inset-0 rounded-full bg-emerald-500/80 flex items-center justify-center text-white">
                              <Check className="w-5 h-5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-200 truncate max-w-full">
                          {alreadySent ? 'Göndərildi' : friend.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 4 External & System Share Buttons */}
            {(() => {
              const shareUrl = buildPostShareUrl(shareMenuPost);
              const whatsappHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(
                `PulTok-da bu paylaşıma bax: ${shareUrl}`
              )}`;
              const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(
                shareUrl
              )}&text=${encodeURIComponent('PulTok-da buna bax')}`;

              return (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSharePost(shareMenuPost.id)}
                    className="min-h-[48px] px-3 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-extrabold text-emerald-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="truncate">WhatsApp-da Paylaş</span>
                  </a>

                  <a
                    href={telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onSharePost(shareMenuPost.id)}
                    className="min-h-[48px] px-3 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-extrabold text-sky-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Send className="w-4 h-4 text-sky-400 shrink-0" />
                    <span className="truncate">Telegram-da Paylaş</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyPostLink(shareMenuPost)}
                    className="min-h-[48px] px-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="text-emerald-300 truncate">Link kopyalandı!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="truncate">Linki Kopyala</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSystemShare(shareMenuPost)}
                    className="min-h-[48px] px-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 text-slate-950 text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all text-center leading-tight"
                  >
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span>Digər Tətbiqlər (Telefon Menyusu)</span>
                  </button>
                </div>
              );
            })()}

            {onReportPost && (
              <button
                type="button"
                onClick={() => {
                  const target = shareMenuPost;
                  setShareMenuPost(null);
                  setReportTargetPost(target);
                }}
                className="w-full min-h-[42px] rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Flag className="w-4 h-4" />
                <span>Bu Paylaşımdan Şikayət Et</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Report Post Modal (3 reports -> auto-hide) */}
      {reportTargetPost && onReportPost && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-xs flex items-end md:items-center justify-center"
          onClick={() => setReportTargetPost(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-sm rounded-t-3xl md:rounded-3xl bg-[#121728] border-t md:border border-white/15 p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-3 animate-sheet-up shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
                <Flag className="w-4 h-4 text-rose-400" />
                <span>Şikayət Səbəbini Seçin</span>
              </h3>
              <button
                type="button"
                onClick={() => setReportTargetPost(null)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              3 şikayət toplayan paylaşımlar platformadan avtomatik gizlədilir.
            </p>

            <div className="space-y-2">
              {[
                '18+ / Açıq-saçıq məzmun',
                'Söyüş və ya təhqir',
                'Spam / Aldadıcı paylaşım',
                'Zorakılıq və ya qanunsuz məzmun',
              ].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => {
                    onReportPost(reportTargetPost, reason);
                    setReportTargetPost(null);
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl bg-white/6 hover:bg-rose-500/20 border border-white/10 hover:border-rose-400/40 text-left text-xs sm:text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Comments Bottom Sheet Drawer */}
      {activeCommentPost && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end md:items-center justify-center"
          onClick={() => setActiveCommentPostId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md h-[68dvh] md:h-[540px] rounded-t-3xl md:rounded-3xl bg-[#111625] border-t md:border border-white/15 flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
          >
            <div className="pt-2.5 pb-3 px-4 border-b border-white/10 flex items-center justify-between">
              <div className="w-8" />
              <div className="text-center">
                <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-2 md:hidden" />
                <h3 className="text-sm font-bold text-white tabular-nums">
                  {(Array.isArray(activeCommentPost.comments)
                    ? activeCommentPost.comments
                    : []
                  ).length}{' '}
                  Şərh
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCommentPostId(null)}
                aria-label="Bağla"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {(Array.isArray(activeCommentPost.comments)
                ? activeCommentPost.comments
                : []
              ).length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                  <MessageCircle className="w-8 h-8 mb-2 opacity-50" />
                  <p className="text-xs">Hələ şərh yoxdur. İlk şərhi sən yaz!</p>
                </div>
              ) : (
                (Array.isArray(activeCommentPost.comments)
                  ? activeCommentPost.comments
                  : []
                ).map((c) => (
                  <div key={c.id} className="flex items-start gap-3">
                    <img
                      src={c.authorAvatarUrl}
                      alt={c.authorName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/10"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-white">{c.authorName}</span>
                        <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                      </div>

                      {c.audioUrl ? (
                        <div className="mt-1.5">
                          <CommentVoicePlayer
                            audioUrl={c.audioUrl}
                            fallbackDurationSec={c.audioDurationSec || 4}
                          />
                        </div>
                      ) : c.gifUrl ? (
                        <div className="mt-1.5">
                          <img
                            src={c.gifUrl}
                            alt="GIF şərh"
                            loading="lazy"
                            className="max-w-[180px] max-h-40 rounded-xl border border-white/15 object-cover shadow-md"
                          />
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-200 mt-0.5 leading-relaxed">
                          {c.text}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Voice Comment Error Alert */}
            {voiceCommentError && (
              <div className="mx-3 mb-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-[11px] text-rose-200 flex items-center justify-between gap-2">
                <span>{voiceCommentError}</span>
                <button
                  type="button"
                  onClick={() => setVoiceCommentError(null)}
                  className="text-rose-200 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Emoji Picker Panel for Comments */}
            {isCommentEmojiOpen && (
              <div className="px-3 pb-2 border-t border-white/10 bg-[#0D1322] flex justify-center">
                <EmojiPicker
                  onSelectEmoji={(em) => setCommentText((prev) => `${prev}${em}`)}
                  onClose={() => setIsCommentEmojiOpen(false)}
                  className="w-full max-w-none border-white/10"
                />
              </div>
            )}

            {/* GIF Picker Panel for Comments */}
            {isCommentGifOpen && (
              <div className="p-3 border-t border-white/10 bg-[#0D1322] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={gifSearchQuery}
                    onChange={(e) => setGifSearchQuery(e.target.value)}
                    placeholder="GIF axtar (məs: alqış, ürək, gülüş)..."
                    className="flex-1 min-h-[34px] rounded-xl bg-white/8 border border-white/15 px-3 text-xs text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setIsCommentGifOpen(false)}
                    aria-label="GIF panelini bağla"
                    className="w-8 h-8 rounded-lg bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto">
                  {COMMENT_GIFS.filter((g) => {
                    const q = gifSearchQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      g.label.toLowerCase().includes(q) ||
                      g.tags.toLowerCase().includes(q)
                    );
                  }).map((gif) => (
                    <button
                      key={gif.id}
                      type="button"
                      onClick={() => handleSelectCommentGif(gif.url)}
                      className="group relative h-20 rounded-xl overflow-hidden border border-white/15 hover:border-amber-400 bg-black/50 cursor-pointer"
                    >
                      <img
                        src={gif.url}
                        alt={gif.label}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/65 text-[9px] font-bold text-white px-1 py-0.5 truncate">
                        {gif.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={handleCommentSubmit}
              className="p-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0B0F19] flex items-center gap-1.5"
            >
              {isRecordingVoiceComment ? (
                <div className="flex-1 min-h-[44px] rounded-full bg-rose-500/15 border border-rose-400/45 px-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    <span className="text-xs font-bold text-rose-200 tabular-nums">
                      Səs yazılır: {Math.floor(voiceCommentSeconds / 60)}:
                      {String(voiceCommentSeconds % 60).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stopCommentVoiceRecording(true)}
                      aria-label="Ləğv et"
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stopCommentVoiceRecording(false)}
                      aria-label="Səsli şərhi göndər"
                      className="min-w-[36px] h-8 px-2.5 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>Göndər</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex-1 min-h-[44px] rounded-full bg-white/8 border border-white/10 pl-3.5 pr-1.5 flex items-center gap-1 focus-within:border-amber-400">
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Şərh əlavə et..."
                      className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsCommentGifOpen(false);
                        setIsCommentEmojiOpen((prev) => !prev);
                      }}
                      title="Smaylik"
                      aria-label="Smaylik seç"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        isCommentEmojiOpen
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-amber-300 hover:bg-white/10'
                      }`}
                    >
                      <Smile className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCommentEmojiOpen(false);
                        setIsCommentGifOpen((prev) => !prev);
                      }}
                      title="GIF"
                      aria-label="GIF seç"
                      className={`h-7 px-2 rounded-full text-[10px] font-black tracking-tight flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        isCommentGifOpen
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/10 text-amber-300 hover:bg-white/20'
                      }`}
                    >
                      GIF
                    </button>
                    <button
                      type="button"
                      disabled={isUploadingVoiceComment}
                      onPointerDown={handleCommentMicPointerDown}
                      onPointerUp={handleCommentMicPointerUp}
                      onPointerCancel={() => stopCommentVoiceRecording(true)}
                      title="Səsli şərh (basıb saxla və ya toxun)"
                      aria-label="Səsli şərh yaz"
                      className="w-8 h-8 rounded-full text-slate-300 hover:text-rose-300 hover:bg-white/10 disabled:opacity-45 flex items-center justify-center transition-colors cursor-pointer shrink-0 touch-none"
                    >
                      {isUploadingVoiceComment ? (
                        <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={!commentText.trim() || isUploadingVoiceComment}
                    aria-label="Şərh göndər"
                    className="min-w-[44px] min-h-[44px] rounded-full bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </>
              )}
            </form>
          </div>
        </div>
      )}
      {/* Full-Screen 24-Hour Story Player Modal */}
      {activeStoryViewer && (
        <div
          className="fixed inset-0 z-[120] bg-black/95 flex flex-col justify-between select-none"
          role="dialog"
          aria-modal="true"
        >
          {/* Top Progress & Header Bar */}
          <div className="pt-[max(14px,env(safe-area-inset-top))] px-4 space-y-2 z-20 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
            {/* Story Progress Bar */}
            <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all duration-75 ease-linear rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, storyProgress))}%` }}
              />
            </div>

            {/* Author info & Close button */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div
                onClick={() => {
                  const uid = activeStoryViewer.userId;
                  setActiveStoryViewer(null);
                  openCreatorProfile(uid, activeStoryViewer.userName);
                }}
                className="flex items-center gap-2.5 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-tr from-amber-400 to-yellow-300">
                  <img
                    src={activeStoryViewer.avatarUrl || ASSETS.vipAvatar}
                    alt={activeStoryViewer.userName}
                    className="w-full h-full rounded-full object-cover border border-black"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-white">
                      {activeStoryViewer.userName}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30">
                      24s Status
                    </span>
                  </div>
                  <span className="text-[11px] text-white/70">
                    @{activeStoryViewer.username}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStoryViewer(null)}
                  className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer hover:bg-black/75 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Center Story Content & Tap Navigation */}
          <div
            className="relative flex-1 w-full max-w-lg mx-auto flex items-center justify-center overflow-hidden my-auto"
            onMouseDown={() => setIsStoryPaused(true)}
            onMouseUp={() => setIsStoryPaused(false)}
            onTouchStart={() => setIsStoryPaused(true)}
            onTouchEnd={() => setIsStoryPaused(false)}
          >
            {/* Left/Right navigation tap zones */}
            <button
              type="button"
              onClick={handlePrevStory}
              aria-label="Əvvəlki status"
              className="absolute left-0 inset-y-0 w-1/3 z-10 cursor-pointer focus:outline-none"
            />
            <button
              type="button"
              onClick={handleNextStory}
              aria-label="Növbəti status"
              className="absolute right-0 inset-y-0 w-1/3 z-10 cursor-pointer focus:outline-none"
            />

            {/* Media rendering */}
            {activeStoryViewer.mediaType === 'video' ||
            activeStoryViewer.mediaUrl?.match(/\.(mp4|webm|mov|mkv|m4v)(\?.*)?$/i) ? (
              <video
                src={activeStoryViewer.mediaUrl}
                autoPlay
                playsInline
                preload="auto"
                crossOrigin="anonymous"
                loop
                {...({
                  'webkit-playsinline': 'true',
                } as React.VideoHTMLAttributes<HTMLVideoElement>)}
                onError={(e) => {
                  const el = e.currentTarget;
                  if (el.getAttribute('crossorigin')) {
                    el.removeAttribute('crossorigin');
                    el.load();
                    void el.play().catch(() => {});
                  }
                }}
                className="w-full h-full max-h-[75dvh] object-contain bg-black"
              />
            ) : activeStoryViewer.mediaUrl ? (
              <img
                src={activeStoryViewer.mediaUrl}
                alt={activeStoryViewer.userName}
                className="w-full h-full max-h-[75dvh] object-contain rounded-xl"
              />
            ) : (
              /* Text note card when no media */
              <div className="w-[88%] aspect-[9/16] max-h-[65dvh] rounded-3xl bg-gradient-to-br from-amber-600/30 via-purple-900/40 to-slate-900 border border-amber-400/30 p-8 flex flex-col items-center justify-center text-center shadow-2xl backdrop-blur-md">
                <Sparkles className="w-10 h-10 text-amber-400 mb-4 animate-bounce" />
                <p className="font-display text-xl sm:text-2xl font-black text-white leading-relaxed">
                  "{activeStoryViewer.noteText}"
                </p>
                <span className="mt-4 text-xs text-amber-300 font-bold uppercase tracking-wider">
                  PulTok 24s Status
                </span>
              </div>
            )}

            {/* Text Note Banner Overlay if media + text */}
            {activeStoryViewer.mediaUrl && activeStoryViewer.noteText && (
              <div className="absolute bottom-4 left-4 right-4 z-20 mx-auto max-w-sm rounded-2xl bg-black/75 backdrop-blur-md border border-white/15 px-4 py-2.5 text-center text-white text-xs sm:text-sm font-semibold shadow-2xl">
                {activeStoryViewer.noteText}
              </div>
            )}
          </div>

          {/* Bottom Interactive Reply Bar */}
          <div className="pb-[max(16px,env(safe-area-inset-bottom))] px-4 pt-2 bg-gradient-to-t from-black via-black/70 to-transparent z-20">
            <div className="max-w-md mx-auto flex items-center gap-2">
              <form
                onSubmit={handleStoryReplySubmit}
                className="flex-1 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={storyReplyText}
                  onChange={(e) => setStoryReplyText(e.target.value)}
                  placeholder="Statusa cavab yaz..."
                  className="flex-1 min-h-[44px] rounded-full bg-white/10 border border-white/20 px-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!storyReplyText.trim()}
                  className="min-w-[44px] min-h-[44px] rounded-full bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer transition-colors shadow-lg"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              {/* Like / Heart Reaction */}
              <button
                type="button"
                onClick={() => setStoryLiked((prev) => !prev)}
                className={`min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center cursor-pointer transition-transform active:scale-125 ${
                  storyLiked
                    ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                    : 'bg-white/10 border-white/20 text-white hover:text-rose-400'
                }`}
              >
                <Heart
                  className={`w-5 h-5 ${storyLiked ? 'fill-rose-500 text-rose-500 animate-ping-once' : ''}`}
                />
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};


const VideoSlide: React.FC<{
  src: string;
  posterUrl?: string;
  fallbackPosterUrl?: string;
  isActive: boolean;
  isFeedPaused: boolean;
  isPaused: boolean;
  isMuted: boolean;
  forceMuted?: boolean;
  onAutoplayMutedFallback: () => void;
}> = ({
  src,
  posterUrl,
  fallbackPosterUrl,
  isActive,
  isFeedPaused,
  isPaused,
  isMuted,
  forceMuted = false,
  onAutoplayMutedFallback,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [useCrossOrigin, setUseCrossOrigin] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [codecFallback, setCodecFallback] = useState(false);
  const [capturedPoster, setCapturedPoster] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    setUseCrossOrigin(true);
    setRetryCount(0);
    setCodecFallback(false);
    setCapturedPoster(undefined);
  }, [src]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.setAttribute('playsinline', 'true');
    vid.setAttribute('webkit-playsinline', 'true');
  }, [src, useCrossOrigin, codecFallback]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || codecFallback) return;

    const effectiveMuted = forceMuted || isMuted;

    if (!isActive) {
      vid.pause();
      try {
        vid.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata is loaded
      }
      vid.muted = true;
      return;
    }

    if (isFeedPaused || isPaused) {
      vid.pause();
      vid.muted = true;
      return;
    }

    vid.muted = effectiveMuted;
    vid.play().catch(() => {
      // Browsers may block unmuted autoplay before first interaction
      if (!vid.muted) {
        vid.muted = true;
        onAutoplayMutedFallback();
        void vid.play().catch(() => {});
      }
    });
  }, [
    isActive,
    isFeedPaused,
    isPaused,
    isMuted,
    forceMuted,
    codecFallback,
    useCrossOrigin,
    onAutoplayMutedFallback,
  ]);

  const effectivePoster = posterUrl || capturedPoster || fallbackPosterUrl;

  const handleLoadedData = () => {
    if (posterUrl || capturedPoster) return;
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || !vid.videoHeight) return;
    try {
      const maxW = 480;
      const scale = vid.videoWidth > maxW ? maxW / vid.videoWidth : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(vid.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(vid.videoHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
      setCapturedPoster(canvas.toDataURL('image/jpeg', 0.72));
    } catch {
      // Cross-origin canvas tainting is expected for third-party CDNs without CORS
    }
  };

  const handleVideoError = () => {
    const vid = videoRef.current;
    if (useCrossOrigin) {
      setUseCrossOrigin(false);
      window.setTimeout(() => {
        try {
          vid?.load();
          if (isActive && !isFeedPaused && !isPaused) {
            void vid?.play().catch(() => {});
          }
        } catch {
          // Ignore reload error
        }
      }, 150);
      return;
    }

    if (retryCount < 2) {
      const nextRetry = retryCount + 1;
      setRetryCount(nextRetry);
      window.setTimeout(() => {
        try {
          vid?.load();
          if (isActive && !isFeedPaused && !isPaused) {
            void vid?.play().catch(() => {});
          }
        } catch {
          // Ignore reload error
        }
      }, 450 * nextRetry);
      return;
    }

    setCodecFallback(true);
  };

  if (codecFallback) {
    return (
      <div className="relative w-full h-full bg-black">
        <img
          src={effectivePoster || ASSETS.coverBaku}
          alt="Video önizləmə"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover bg-black"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setCodecFallback(false);
            setRetryCount(0);
            setUseCrossOrigin(true);
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
          <span>Videonu yenidən yüklə</span>
        </button>
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      src={src}
      poster={effectivePoster}
      loop
      playsInline
      preload="auto"
      crossOrigin={useCrossOrigin ? 'anonymous' : undefined}
      muted={forceMuted || !isActive || isFeedPaused || isPaused || isMuted}
      onLoadedData={handleLoadedData}
      onError={handleVideoError}
      {...({
        'webkit-playsinline': 'true',
      } as React.VideoHTMLAttributes<HTMLVideoElement>)}
      className="w-full h-full object-cover bg-black"
    />
  );
};

const SyncedAudioTrack: React.FC<{
  src: string;
  isActive: boolean;
  isFeedPaused: boolean;
  isPaused: boolean;
  isMuted: boolean;
  onAutoplayMutedFallback: () => void;
}> = ({ src, isActive, isFeedPaused, isPaused, isMuted, onAutoplayMutedFallback }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [useCrossOrigin, setUseCrossOrigin] = useState(true);

  useEffect(() => {
    setUseCrossOrigin(true);
  }, [src]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isActive) {
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek error
      }
      audio.muted = true;
      return;
    }

    if (isFeedPaused || isPaused || isMuted) {
      audio.pause();
      audio.muted = true;
      return;
    }

    audio.muted = false;
    audio.play().catch(() => {
      audio.muted = true;
      onAutoplayMutedFallback();
    });
  }, [isActive, isFeedPaused, isPaused, isMuted, useCrossOrigin, onAutoplayMutedFallback]);

  return (
    <audio
      ref={audioRef}
      src={src}
      loop
      playsInline
      preload="auto"
      crossOrigin={useCrossOrigin ? 'anonymous' : undefined}
      onError={() => {
        if (useCrossOrigin) {
          setUseCrossOrigin(false);
        }
      }}
      className="hidden"
    />
  );
};

interface CommentVoicePlayerProps {
  audioUrl: string;
  fallbackDurationSec: number;
}

const CommentVoicePlayer: React.FC<CommentVoicePlayerProps> = ({
  audioUrl,
  fallbackDurationSec,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(
    Math.max(1, Math.round(fallbackDurationSec || 1))
  );

  const formatTime = (sec: number) => {
    const safe = Math.max(0, Math.floor(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      document.querySelectorAll<HTMLAudioElement>('audio').forEach((el) => {
        if (el !== audio) {
          try {
            el.pause();
          } catch {
            // Ignore pause errors
          }
        }
      });
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const ratio = durationSec > 0 ? Math.min(1, Math.max(0, currentSec / durationSec)) : 0;

  return (
    <div className="inline-flex items-center gap-2.5 rounded-2xl border border-amber-400/30 bg-white/8 px-3 py-2 min-w-[195px] max-w-[250px]">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={() => {
          const d = audioRef.current?.duration;
          if (d && Number.isFinite(d) && d > 0) {
            setDurationSec(Math.max(1, Math.round(d)));
          }
        }}
        onTimeUpdate={() => {
          const c = audioRef.current?.currentTime;
          if (typeof c === 'number' && Number.isFinite(c)) {
            setCurrentSec(c);
          }
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentSec(0);
        }}
        className="hidden"
      />
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'Səsi dayandır' : 'Səsi dinlə'}
        className="w-8 h-8 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer"
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        )}
      </button>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-amber-400 rounded-full transition-all duration-100"
            style={{ width: `${Math.round(ratio * 100)}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-300">
          <span>
            {isPlaying || currentSec > 0 ? formatTime(currentSec) : formatTime(durationSec)}
          </span>
          <span className="text-amber-300/90">🎤 Səs</span>
        </div>
      </div>
    </div>
  );
};
