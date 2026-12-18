import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Bell,
  Check,
  CheckCheck,
  Clock,
  Edit3,
  Film,
  Flag,
  Gift,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mic,
  MoreVertical,
  Pause,
  Phone,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Smile,
  Square,
  Trash2,
  Video,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  canPublishWithinDailyQuota,
  inspectMediaFileForNsfw,
  isWithinLast24Hours,
  MAX_VIDEO_UPLOAD_BYTES,
} from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  isMessageWithin7Days,
  uploadMediaToR2,
  uploadMediaToSupabaseStorage,
  uploadVoiceMessageToChatMedia,
} from '../lib/supabaseSync';
import type {
  ChatThread,
  DirectChatMessage,
  GiftDefinition,
  InboxFriend,
  StoryItem,
  UserProfile,
} from '../types/pultok';
import { GiftDrawerSheet, type GiftCurrencyType } from './GiftDrawerSheet';
import { EmojiPicker } from './EmojiPicker';
import { ReportUserModal } from './ReportUserModal';

const DM_EMOJIS = [
  '❤️',
  '😂',
  '😍',
  '🔥',
  '👏',
  '🎉',
  '👍',
  '🥺',
  '💎',
  '🎁',
  '👑',
  '🥳',
  '😎',
  '🤩',
  '💯',
  '✨',
  '💐',
  '🌹',
];

interface InboxViewProps {
  currentUser: UserProfile;
  friends: InboxFriend[];
  unreadNotificationsCount?: number;
  threads: ChatThread[];
  activeFriendId: string | null;
  onSelectFriend: (friendId: string | null) => void;
  onOpenNotifications?: () => void;
  onOpenPublicProfile?: (userId: string) => void;
  onOpenSharedPost?: (postId: string) => void;
  onSendMessage: (
    friendId: string,
    payload: {
      text: string;
      mediaType: DirectChatMessage['mediaType'];
      mediaUrl?: string;
      audioDurationSec?: number;
    }
  ) => boolean | void;
  onEditMessage?: (friendId: string, msgId: string, newText: string) => boolean | void;
  onDeleteMessage?: (friendId: string, msgId: string) => void;
  onClearConversation?: (friendId: string) => void;
  blockedByMeIds?: string[];
  blockedMeIds?: string[];
  onToggleBlockUser?: (userId: string, userName: string) => void;
  onReportUser?: (payload: {
    reportedUserId: string;
    reportedUserName: string;
    reportedUserUsername?: string;
    reason: string;
    details?: string;
  }) => void;
  onSendChatGift: (
    friendId: string,
    gift: GiftDefinition,
    currency: GiftCurrencyType
  ) => boolean | Promise<boolean>;
  onOpenWallet: () => void;
  stories?: StoryItem[];
  onUpdateMyStory?: (payload: {
    noteText: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
  }) => boolean | void;
  onNotify?: (message: string, type?: 'success' | 'error' | 'info') => void;
  giftCatalog?: GiftDefinition[];
  onlineUserIds?: Set<string>;
  followingIds?: string[];
  followerIds?: string[];
  onStartCall?: (friendId: string, callMode: 'audio' | 'video') => void;
}

export const InboxView: React.FC<InboxViewProps> = ({
  currentUser,
  friends,
  unreadNotificationsCount = 0,
  threads,
  activeFriendId,
  onSelectFriend,
  onOpenNotifications,
  onOpenPublicProfile,
  onOpenSharedPost,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onClearConversation,
  blockedByMeIds = [],
  blockedMeIds = [],
  onToggleBlockUser,
  onReportUser,
  onSendChatGift,
  onOpenWallet,
  stories = [],
  onUpdateMyStory,
  onNotify,
  giftCatalog,
  onlineUserIds,
  followingIds = [],
  followerIds = [],
  onStartCall,
}) => {
  const followingIdSet = useMemo(
    () => new Set(Array.isArray(followingIds) ? followingIds : []),
    [followingIds]
  );
  const followerIdSet = useMemo(
    () => new Set(Array.isArray(followerIds) ? followerIds : []),
    [followerIds]
  );
  const isMutualFollow = (userId: string) =>
    followingIdSet.has(userId) && followerIdSet.has(userId);
  const isUserOnline = (userId: string, fallback?: boolean) => {
    if (!isMutualFollow(userId)) return false;
    return onlineUserIds ? onlineUserIds.has(userId) : Boolean(fallback);
  };
  const [messageText, setMessageText] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [voiceErrorAlert, setVoiceErrorAlert] = useState<string | null>(null);
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [activeActionMsgId, setActiveActionMsgId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isChatMenuOpen, setIsChatMenuOpen] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [deleteConfirmFriend, setDeleteConfirmFriend] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [hiddenFriendIds, setHiddenFriendIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(
        `pultok_hidden_chats_${currentUser.id || 'guest'}`
      );
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, boolean>)
        : {};
    } catch {
      return {};
    }
  });

  // Story Editor & Viewer state
  const [isStoryEditorOpen, setIsStoryEditorOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState('');
  const [storyMediaFile, setStoryMediaFile] = useState<File | null>(null);
  const [storyPreviewUrl, setStoryPreviewUrl] = useState<string | undefined>(undefined);
  const [storyMediaType, setStoryMediaType] = useState<'image' | 'video' | undefined>(undefined);
  const [uploadingStory, setUploadingStory] = useState(false);
  const [activeStoryViewer, setActiveStoryViewer] = useState<StoryItem | null>(null);

  const [translatedMessages, setTranslatedMessages] = useState<Record<string, string>>({});
  const [translatingMsgId, setTranslatingMsgId] = useState<string | null>(null);
  const [translateTargetLang, setTranslateTargetLang] = useState<'az' | 'tr' | 'en' | 'ru' | 'ar'>('az');

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const prevFriendIdRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordStartMsRef = useRef<number>(0);
  const pointerDownMsRef = useRef<number>(0);
  const cancelVoiceRecordRef = useRef<boolean>(false);
  const longPressTimerRef = useRef<number | null>(null);

  const safeFriends = Array.isArray(friends) ? friends : [];
  const safeThreads = Array.isArray(threads) ? threads : [];
  const safeStories = Array.isArray(stories) ? stories : [];

  const messagedFriendIdSet = useMemo(() => {
    const ids = new Set<string>();
    for (const thread of safeThreads) {
      if (!thread?.friendId) continue;
      const validMsgs = (
        Array.isArray(thread.messages) ? thread.messages : []
      ).filter(isMessageWithin7Days);
      if (validMsgs.length > 0) {
        ids.add(thread.friendId);
      }
    }
    return ids;
  }, [safeThreads]);

  const visibleChatFriends = useMemo(() => {
    return safeFriends.filter((friend) => {
      if (!friend?.id || hiddenFriendIds[friend.id]) return false;
      return messagedFriendIdSet.has(friend.id) || followingIdSet.has(friend.id);
    });
  }, [safeFriends, hiddenFriendIds, messagedFriendIdSet, followingIdSet]);

  const followedUserStories = useMemo(() => {
    return safeStories.filter(
      (s) => s.userId !== currentUser.id && followingIdSet.has(s.userId)
    );
  }, [safeStories, currentUser.id, followingIdSet]);

  const activeFriend =
    safeFriends.find((f) => f.id === activeFriendId) || null;
  const activeThread =
    (activeFriendId && safeThreads.find((t) => t.friendId === activeFriendId)) ||
    (activeFriend ? { friendId: activeFriend.id, unreadCount: 0, messages: [] } : null);
  const activeMessages = (
    Array.isArray(activeThread?.messages) ? activeThread.messages : []
  ).filter(isMessageWithin7Days);

  const isBlockedByMe = Boolean(
    activeFriend && blockedByMeIds.includes(activeFriend.id)
  );
  const hasBlockedMe = Boolean(
    activeFriend && blockedMeIds.includes(activeFriend.id)
  );
  const isChatBlocked = isBlockedByMe || hasBlockedMe;

  useEffect(() => {
    setIsChatMenuOpen(false);
    setConfirmClearChat(false);
    setActiveActionMsgId(null);
    if (activeFriendId && hiddenFriendIds[activeFriendId]) {
      setHiddenFriendIds((prev) => {
        const next = { ...prev };
        delete next[activeFriendId];
        try {
          window.localStorage.setItem(
            `pultok_hidden_chats_${currentUser.id || 'guest'}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage error
        }
        return next;
      });
    }
  }, [activeFriendId, hiddenFriendIds, currentUser.id]);

  // Unhide friend card automatically if a new message arrives for a previously deleted thread
  useEffect(() => {
    const friendsWithMessages = safeThreads
      .filter((t) => Array.isArray(t.messages) && t.messages.filter(isMessageWithin7Days).length > 0)
      .map((t) => t.friendId);
    if (friendsWithMessages.some((fid) => hiddenFriendIds[fid])) {
      setHiddenFriendIds((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const fid of friendsWithMessages) {
          if (next[fid]) {
            delete next[fid];
            changed = true;
          }
        }
        if (!changed) return prev;
        try {
          window.localStorage.setItem(
            `pultok_hidden_chats_${currentUser.id || 'guest'}`,
            JSON.stringify(next)
          );
        } catch {
          // Ignore storage error
        }
        return next;
      });
    }
  }, [safeThreads, hiddenFriendIds, currentUser.id]);

  useEffect(() => {
    if (!isRecordingVoice) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecordingVoice]);

  useEffect(() => {
    if (!activeFriendId) {
      prevFriendIdRef.current = null;
      return;
    }
    const container = messagesContainerRef.current;
    if (!container) return;
    const switchedFriend = prevFriendIdRef.current !== activeFriendId;
    prevFriendIdRef.current = activeFriendId;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (switchedFriend || distanceFromBottom <= 120) {
      window.requestAnimationFrame(() => {
        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop =
            messagesContainerRef.current.scrollHeight;
        }
      });
    }
  }, [activeFriendId, activeThread?.messages.length]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
      const voiceApi = (window as unknown as { PulTokVoice?: { cancelRecording?: () => void } }).PulTokVoice;
      voiceApi?.cancelRecording?.();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        cancelVoiceRecordRef.current = true;
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore recorder stop cleanup error
        }
      }
    };
  }, []);

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFriend || !messageText.trim()) return;
    const allowed = onSendMessage(activeFriend.id, {
      text: messageText.trim(),
      mediaType: 'text',
    });
    if (allowed === false) return;
    setMessageText('');
    setIsEmojiOpen(false);
    window.requestAnimationFrame(() => {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop =
          messagesContainerRef.current.scrollHeight;
      }
    });
  };

  const handleTranslateMessage = async (msgId: string, text: string) => {
    const clean = (text || '').trim();
    if (!clean) return;
    setTranslatingMsgId(msgId);
    try {
      const liveTools = (
        window as unknown as {
          PulTokLiveTools?: {
            translateText?: (t: string, lang: string) => Promise<string>;
          };
        }
      ).PulTokLiveTools;
      const result = liveTools?.translateText
        ? await liveTools.translateText(clean, translateTargetLang)
        : clean;
      setTranslatedMessages((prev) => ({
        ...prev,
        [msgId]: result || clean,
      }));
    } catch {
      onNotify?.('Tərcümə zamanı şəbəkə xətası oldu.', 'info');
    } finally {
      setTranslatingMsgId(null);
    }
  };

  const stopVoiceRecording = (cancel = false) => {
    cancelVoiceRecordRef.current = cancel;
    setIsRecordingVoice(false);
    const voiceApi = (
      window as unknown as {
        PulTokVoice?: {
          isRecording?: () => boolean;
          stopRecording?: (cancel?: boolean) => void;
        };
      }
    ).PulTokVoice;
    if (voiceApi?.isRecording?.()) {
      voiceApi.stopRecording?.(cancel);
    }
    const activeRecorder = mediaRecorderRef.current;
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      mediaRecorderRef.current = null;
      try {
        activeRecorder.requestData?.();
      } catch {
        // Ignore requestData unsupported error
      }
      activeRecorder.stop();
    }
  };

  const startVoiceRecording = async () => {
    if (!activeFriend || isRecordingVoice || mediaRecorderRef.current) return;
    if (isChatBlocked) {
      onNotify?.('Bloklanmış istifadəçiyə səsli mesaj göndərmək mümkün deyil.', 'error');
      return;
    }

    setVoiceErrorAlert(null);
    const voiceApi = (
      window as unknown as {
        PulTokVoice?: {
          startRecording?: (opts: {
            onComplete?: (res: {
              file: File;
              ext: 'webm' | 'mp4' | 'mp3' | 'ogg';
              durationSec: number;
            }) => void;
            onError?: (msg: string) => void;
            onCancel?: () => void;
          }) => Promise<unknown>;
        };
      }
    ).PulTokVoice;

    if (voiceApi?.startRecording) {
      const targetFriendId = activeFriend.id;
      try {
        await voiceApi.startRecording({
          onComplete: async ({ file, ext, durationSec }) => {
            setIsUploadingMedia(true);
            try {
              const audioUrl = await uploadVoiceMessageToChatMedia(file, ext);
              if (!audioUrl || !/^https?:\/\//i.test(audioUrl) || audioUrl.startsWith('blob:')) {
                throw new Error('Etibarlı səs linki alına bilmədi.');
              }
              setVoiceErrorAlert(null);
              onSendMessage(targetFriendId, {
                text: 'Səsli mesaj',
                mediaType: 'audio',
                mediaUrl: audioUrl,
                audioDurationSec: durationSec,
              });
            } catch (err) {
              const errMsg =
                err instanceof Error && err.message
                  ? err.message
                  : 'Səsli mesaj yüklənə bilmədi.';
              setVoiceErrorAlert(errMsg);
              onNotify?.(errMsg, 'error');
            } finally {
              setIsUploadingMedia(false);
            }
          },
          onError: (msg) => {
            setVoiceErrorAlert(msg);
            onNotify?.(msg, 'error');
          },
        });
        setIsRecordingVoice(true);
        return;
      } catch {
        setIsRecordingVoice(false);
        const msg = 'Səsli mesaj üçün mikrofon icazəsi tələb olunur.';
        setVoiceErrorAlert(msg);
        onNotify?.(msg, 'error');
        return;
      }
    }

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      const msg = 'Bu brauzerdə səsli mesaj yazma dəstəklənmir.';
      setVoiceErrorAlert(msg);
      onNotify?.(msg, 'error');
      return;
    }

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
        supportedTypes.find((type) => MediaRecorder.isTypeSupported(type)) ||
        '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      cancelVoiceRecordRef.current = false;
      recordStartMsRef.current = Date.now();
      const targetFriendId = activeFriend.id;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const wasCancelled = cancelVoiceRecordRef.current;
        cancelVoiceRecordRef.current = false;
        if (wasCancelled) {
          audioChunksRef.current = [];
          return;
        }

        const duration = Math.max(
          1,
          Math.round((Date.now() - recordStartMsRef.current) / 1000)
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
        const blob = new Blob(audioChunksRef.current, {
          type: resolvedMime || 'audio/webm',
        });
        audioChunksRef.current = [];

        if (blob.size < 100) {
          const msg = 'Səs qeydə alınmadı. Mikrofonu yoxlayıb yenidən cəhd edin.';
          setVoiceErrorAlert(msg);
          onNotify?.(msg, 'error');
          return;
        }

        setIsUploadingMedia(true);
        try {
          const audioFile = new File([blob], `voice_${Date.now()}.${ext}`, {
            type: resolvedMime || 'audio/webm',
          });
          const audioUrl = await uploadVoiceMessageToChatMedia(audioFile, ext);
          if (!audioUrl || !/^https?:\/\//i.test(audioUrl) || audioUrl.startsWith('blob:')) {
            throw new Error('Etibarlı səs linki alına bilmədi.');
          }
          setVoiceErrorAlert(null);
          onSendMessage(targetFriendId, {
            text: 'Səsli mesaj',
            mediaType: 'audio',
            mediaUrl: audioUrl,
            audioDurationSec: duration,
          });
        } catch (err) {
          const errMsg =
            err instanceof Error && err.message
              ? err.message
              : 'Səsli mesaj yüklənə bilmədi.';
          setVoiceErrorAlert(errMsg);
          onNotify?.(errMsg, 'error');
        } finally {
          setIsUploadingMedia(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecordingVoice(true);
    } catch {
      mediaRecorderRef.current = null;
      setIsRecordingVoice(false);
      const msg = 'Səsli mesaj üçün mikrofon icazəsi tələb olunur.';
      setVoiceErrorAlert(msg);
      onNotify?.(msg, 'error');
    }
  };

  const handleMicPointerDown = () => {
    if (isRecordingVoice || isUploadingMedia) return;
    pointerDownMsRef.current = Date.now();
    void startVoiceRecording();
  };

  const handleMicPointerUp = () => {
    if (!isRecordingVoice) return;
    const heldMs = Date.now() - pointerDownMsRef.current;
    // If pressed and held >= 450ms (WhatsApp hold-to-record), release sends automatically.
    // If tapped quickly (< 450ms), keep recording until user taps Send/Stop or Cancel.
    if (heldMs >= 450) {
      stopVoiceRecording(false);
    }
  };

  const handleMediaPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeFriend) return;
    if (isChatBlocked) {
      onNotify?.('Bloklanmış istifadəçiyə media göndərmək mümkün deyil.', 'error');
      return;
    }

    const ext = (file.name || '').split('.').pop()?.toLowerCase() || '';
    const isVideo =
      file.type.startsWith('video/') ||
      ['mp4', 'webm', 'mov', 'm4v', 'avi', 'mkv'].includes(ext);

    if (isVideo && file.size > MAX_VIDEO_UPLOAD_BYTES) {
      onNotify?.('Video ölçüsü maksimum 100 MB ola bilər.', 'error');
      return;
    }

    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      onNotify?.(check.reason || '18+ və ya uyğunsuz fayl bloklandı.', 'error');
      return;
    }

    const mediaType: DirectChatMessage['mediaType'] = isVideo ? 'video' : 'image';
    const labelText = isVideo ? 'Video göndərdi' : 'Şəkil göndərdi';

    setIsUploadingMedia(true);
    try {
      const publicUrl = await uploadMediaToR2(file, 'direct_messages');
      if (!publicUrl || !/^https?:\/\//i.test(publicUrl) || publicUrl.startsWith('blob:')) {
        throw new Error('Etibarlı R2 media linki alına bilmədi.');
      }
      onSendMessage(activeFriend.id, {
        text: labelText,
        mediaType,
        mediaUrl: publicUrl,
      });
    } catch (err) {
      const errMsg =
        err instanceof Error && err.message
          ? err.message
          : 'Media faylı R2 yaddaşına yüklənə bilmədi.';
      onNotify?.(errMsg, 'error');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleStoryMediaPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      onNotify?.(check.reason || '18+ və ya uyğunsuz fayl bloklandı.', 'error');
      return;
    }

    const isVideo = file.type.startsWith('video/');
    setStoryMediaFile(file);
    setStoryMediaType(isVideo ? 'video' : 'image');
    setStoryPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmitStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!storyDraft.trim() && !storyMediaFile) || !onUpdateMyStory || uploadingStory) {
      return;
    }

    const myStories24hCount = safeStories.filter(
      (s) => s.userId === currentUser.id && isWithinLast24Hours(s.createdAt)
    ).length;
    const quota = canPublishWithinDailyQuota(
      currentUser.id,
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

    if (storyMediaFile) {
      const check = await inspectMediaFileForNsfw(storyMediaFile);
      if (!check.safe) {
        onNotify?.(check.reason || '18+ və ya uyğunsuz fayl bloklandı.', 'error');
        return;
      }
    }

    let finalUrl = storyPreviewUrl;
    if (storyMediaFile && isSupabaseConfigured) {
      setUploadingStory(true);
      try {
        finalUrl = await uploadMediaToSupabaseStorage(storyMediaFile, 'stories');
      } catch {
        setUploadingStory(false);
        return;
      }
      setUploadingStory(false);
    }

    const allowed = onUpdateMyStory({
      noteText: storyDraft.trim() || (storyMediaType === 'video' ? 'Video status' : 'Şəkil status'),
      mediaUrl: storyMediaFile ? finalUrl : undefined,
      mediaType: storyMediaFile ? storyMediaType : undefined,
    });
    if (allowed === false) return;

    setIsStoryEditorOpen(false);
    setStoryDraft('');
    setStoryMediaFile(null);
    setStoryPreviewUrl(undefined);
    setStoryMediaType(undefined);
  };

  // Thread Chat View
  if (activeFriend && activeThread) {
    const activeFriendMutual = isMutualFollow(activeFriend.id);
    const activeFriendOnline = isUserOnline(activeFriend.id, activeFriend.isOnline);
    const friendCountryFlag =
      activeFriend.countryFlag ||
      (
        window as unknown as {
          PulTokLiveTools?: { getCountryFlag?: (c?: string) => string };
        }
      ).PulTokLiveTools?.getCountryFlag?.('AZ') ||
      '🇦🇿';

    return (
      <div className="fixed inset-0 z-50 h-[var(--app-height,100dvh)] w-full bg-[#0B0F19] text-white flex flex-col overflow-hidden md:static md:h-[var(--app-height,100dvh)]">
        {/* Chat Header */}
        <header className="pt-[max(12px,env(safe-area-inset-top))] px-3.5 pb-3 border-b border-white/10 bg-[#101626] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (
                  mediaRecorderRef.current &&
                  mediaRecorderRef.current.state !== 'inactive'
                ) {
                  cancelVoiceRecordRef.current = true;
                  mediaRecorderRef.current.stop();
                  mediaRecorderRef.current = null;
                }
                setIsRecordingVoice(false);
                onSelectFriend(null);
              }}
              aria-label="Söhbətlərə qayıt"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/8 hover:bg-white/12 flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => onOpenPublicProfile?.(activeFriend.id)}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <div className="relative shrink-0">
                <img
                  src={activeFriend.avatarUrl}
                  alt={activeFriend.name}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-white/15 group-hover:border-amber-400 transition-colors"
                />
                {activeFriendMutual && (
                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#101626] ${
                      activeFriendOnline ? 'bg-emerald-500' : 'bg-slate-500'
                    }`}
                  />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-white truncate group-hover:text-amber-300 transition-colors flex items-center gap-1">
                  <span className="truncate">{activeFriend.name}</span>
                  <span className="text-xs shrink-0" title="Ölkə">{friendCountryFlag}</span>
                </h2>
                {activeFriendMutual ? (
                  <p
                    className={`text-[11px] font-medium inline-flex items-center gap-1.5 truncate ${
                      activeFriendOnline ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        activeFriendOnline ? 'bg-emerald-500' : 'bg-slate-500'
                      }`}
                    />
                    <span>{activeFriendOnline ? 'Onlayn' : 'Oflayn'}</span>
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 truncate">
                    @{activeFriend.username || 'pultok'}
                  </p>
                )}
              </div>
            </button>
          </div>

          <div className="relative flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartCall?.(activeFriend.id, 'audio')}
              disabled={isChatBlocked}
              aria-label="Səsli zəng"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 border border-emerald-400/35 text-emerald-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Phone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onStartCall?.(activeFriend.id, 'video')}
              disabled={isChatBlocked}
              aria-label="Video zəng"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 border border-white/15 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <Video className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (isChatBlocked) {
                  onNotify?.('Bloklanmış istifadəçiyə hədiyyə göndərmək mümkün deyil.', 'error');
                  return;
                }
                setIsGiftOpen(true);
              }}
              disabled={isChatBlocked}
              className="min-h-[40px] px-3 rounded-xl bg-amber-400/15 border border-amber-400/40 disabled:opacity-40 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Gift className="w-4 h-4" />
              <span className="hidden sm:inline">Hədiyyə</span>
            </button>

            {/* Top-Right Chat Actions Menu (Söhbəti təmizlə, Blok et, Şikayət et) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmClearChat(false);
                setIsChatMenuOpen((prev) => !prev);
              }}
              aria-label="Söhbət menyusu"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isChatMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-12 right-0 z-50 w-56 rounded-2xl border border-white/15 bg-[#141B2F] shadow-2xl p-1.5 space-y-1 animate-sheet-up"
              >
                {onClearConversation && (
                  confirmClearChat ? (
                    <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-2 space-y-1.5">
                      <p className="text-[11px] font-bold text-rose-200">
                        Bütün mesajlar silinsin?
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onClearConversation(activeFriend.id);
                            setConfirmClearChat(false);
                            setIsChatMenuOpen(false);
                          }}
                          className="flex-1 min-h-[32px] rounded-lg bg-rose-500 text-white text-[11px] font-extrabold cursor-pointer"
                        >
                          Bəli, Təmizlə
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearChat(false)}
                          className="flex-1 min-h-[32px] rounded-lg bg-white/10 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Ləğv et
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearChat(true)}
                      className="w-full min-h-[40px] px-3 rounded-xl hover:bg-white/8 text-left text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-rose-300 shrink-0" />
                      <span>Söhbəti təmizlə</span>
                    </button>
                  )
                )}

                {onToggleBlockUser && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleBlockUser(activeFriend.id, activeFriend.name);
                      setIsChatMenuOpen(false);
                    }}
                    className={`w-full min-h-[40px] px-3 rounded-xl hover:bg-white/8 text-left text-xs font-bold flex items-center gap-2 cursor-pointer ${
                      isBlockedByMe ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {isBlockedByMe ? (
                      <>
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>Blokdan çıxar</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-4 h-4 shrink-0" />
                        <span>Blok et</span>
                      </>
                    )}
                  </button>
                )}

                {onReportUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsChatMenuOpen(false);
                      setIsReportModalOpen(true);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl hover:bg-rose-500/15 text-left text-xs font-bold text-rose-300 flex items-center gap-2 cursor-pointer"
                  >
                    <Flag className="w-4 h-4 shrink-0" />
                    <span>Şikayət et (Spam)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {/* 7-Day Auto-Cleanup Privacy Notice + AI Translation Target Selector */}
        <div className="px-4 py-1.5 bg-[#0D1322] border-b border-white/5 flex items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Clock className="w-3 h-3 text-amber-300/80 shrink-0" />
            <span className="truncate">Mesajlar 7 gün sonra avtomatik silinir.</span>
          </div>
          <label className="inline-flex items-center gap-1 shrink-0 text-[10px] font-bold text-amber-200">
            <Globe className="w-3 h-3 text-amber-300" />
            <select
              value={translateTargetLang}
              onChange={(e) => setTranslateTargetLang(e.target.value as 'az' | 'tr' | 'en' | 'ru' | 'ar')}
              aria-label="Tərcümə dili"
              className="bg-[#161F36] border border-white/15 rounded-md px-1.5 py-0.5 text-[10px] text-white focus:outline-none cursor-pointer"
            >
              <option value="az">AZ</option>
              <option value="tr">TR</option>
              <option value="en">EN</option>
              <option value="ru">RU</option>
              <option value="ar">AR</option>
            </select>
          </label>
        </div>

        {/* Chat Bubbles Area */}
        <div
          ref={messagesContainerRef}
          onClick={() => {
            setActiveActionMsgId(null);
            setIsChatMenuOpen(false);
          }}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3"
        >
          {activeMessages.map((msg) => {
            const isMine = msg.senderId === currentUser.id;
            const isMenuOpen = activeActionMsgId === msg.id;
            const isEditing = editingMsgId === msg.id;

            const startLongPress = () => {
              if (longPressTimerRef.current) {
                window.clearTimeout(longPressTimerRef.current);
              }
              longPressTimerRef.current = window.setTimeout(() => {
                setActiveActionMsgId(msg.id);
              }, 400);
            };
            const cancelLongPress = () => {
              if (longPressTimerRef.current) {
                window.clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
              }
            };

            return (
              <div
                key={msg.id}
                onClick={() => {
                  setActiveActionMsgId((prev) => (prev === msg.id ? null : msg.id));
                }}
                onTouchStart={startLongPress}
                onTouchEnd={cancelLongPress}
                onTouchMove={cancelLongPress}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setActiveActionMsgId((prev) => (prev === msg.id ? null : msg.id));
                }}
                className={`group relative flex flex-col ${isMine ? 'items-end' : 'items-start'} cursor-pointer`}
              >
                <div className={`flex items-end gap-1.5 max-w-[88%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                  {msg.mediaType === 'gift' ? (
                    <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-500/25 via-rose-500/20 to-violet-600/25 px-4 py-3 text-center shadow-lg">
                      <div className="text-3xl leading-none mb-1">{msg.giftEmoji}</div>
                      <p className="text-xs font-extrabold text-amber-200">
                        {msg.giftName} göndərdi
                      </p>
                      <p className="text-[11px] text-amber-300/80 font-mono-num mt-0.5">
                        {msg.giftCost} Sikkə
                      </p>
                    </div>
                  ) : msg.mediaType === 'post_share' && msg.sharedPostPreview ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (msg.sharedPostId && onOpenSharedPost) {
                          onOpenSharedPost(msg.sharedPostId);
                        }
                      }}
                      className="w-56 rounded-2xl overflow-hidden border border-white/15 bg-[#151C2E] text-left cursor-pointer hover:border-amber-400/50 transition-colors shadow-lg"
                    >
                      <div className="relative h-40 bg-black">
                        {msg.sharedPostPreview.mediaType === 'video' ? (
                          <video
                            src={msg.sharedPostPreview.mediaUrl}
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={msg.sharedPostPreview.mediaUrl}
                            alt={msg.sharedPostPreview.caption}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-[10px] font-bold text-amber-300">
                          Paylaşılan Post
                        </span>
                      </div>
                      <div className="p-2.5 space-y-0.5">
                        <p className="text-[11px] font-bold text-amber-300 truncate">
                          @{msg.sharedPostPreview.authorName}
                        </p>
                        <p className="text-xs text-slate-200 line-clamp-2">
                          {msg.sharedPostPreview.caption}
                        </p>
                      </div>
                    </button>
                  ) : msg.mediaType === 'video' && msg.mediaUrl ? (
                    <div
                      className={`max-w-[280px] rounded-2xl overflow-hidden border bg-black shadow-lg ${
                        isMine ? 'border-violet-400/40' : 'border-white/15'
                      }`}
                    >
                      <video
                        src={msg.mediaUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full max-h-64 rounded-2xl"
                      />
                    </div>
                  ) : msg.mediaType === 'image' && msg.mediaUrl ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightboxZoomed(false);
                        setLightboxImageUrl(msg.mediaUrl || null);
                      }}
                      className={`relative group max-w-[260px] rounded-2xl overflow-hidden border cursor-pointer ${
                        isMine ? 'border-violet-400/40' : 'border-white/10'
                      }`}
                    >
                      <img
                        src={msg.mediaUrl}
                        alt="Göndərilmiş şəkil"
                        className="w-full max-h-60 object-cover"
                      />
                      <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ) : msg.mediaType === 'audio' ? (
                    <VoiceMessagePlayer
                      mediaUrl={msg.mediaUrl}
                      fallbackDurationSec={msg.audioDurationSec || 4}
                      isMine={isMine}
                    />
                  ) : isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingText.trim() && onEditMessage) {
                          const ok = onEditMessage(
                            activeFriend.id,
                            msg.id,
                            editingText.trim()
                          );
                          if (ok === false) return;
                        }
                        setEditingMsgId(null);
                      }}
                      className="flex items-center gap-1.5 bg-[#161D31] border border-amber-400/50 rounded-2xl p-1.5"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="min-w-[160px] bg-[#0B0F19] rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMsgId(null)}
                        className="w-7 h-7 rounded-lg bg-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                        isMine
                          ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-br-sm'
                          : 'bg-[#171E31] border border-white/10 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                      {translatedMessages[msg.id] && (
                        <p className="mt-1.5 pt-1.5 border-t border-white/15 text-[11px] text-amber-200/95 italic">
                          🌐 {translatedMessages[msg.id]}
                        </p>
                      )}
                      {msg.text && msg.mediaType === 'text' && (
                        <div className="mt-1 flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleTranslateMessage(msg.id, msg.text);
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-200/85 hover:text-sky-100 cursor-pointer"
                          >
                            <Globe className="w-2.5 h-2.5" />
                            <span>
                              {translatingMsgId === msg.id ? 'Tərcümə edilir...' : 'Tərcümə et'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* WhatsApp-Style Tap / Long-Press Action Menu (Copy, Translate, Edit, Delete) */}
                  {!isEditing && isMenuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className={`absolute top-full ${
                        isMine ? 'right-0' : 'left-0'
                      } mt-1.5 rounded-2xl border border-white/15 bg-[#141A2D] shadow-2xl p-1.5 flex flex-col min-w-[160px] z-30 animate-in fade-in zoom-in-95 duration-150`}
                    >
                      {msg.mediaType === 'text' && msg.text && (
                        <button
                          type="button"
                          onClick={() => {
                            void handleTranslateMessage(msg.id, msg.text);
                            setActiveActionMsgId(null);
                          }}
                          className="w-full px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-bold text-sky-300 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Globe className="w-4 h-4" />
                          <span>
                            {translatingMsgId === msg.id ? 'Tərcümə edilir...' : 'Tərcümə et'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          try {
                            void navigator.clipboard.writeText(msg.text || '');
                            if (onNotify) onNotify('Kopyalandı', 'success');
                          } catch {
                            // ignore clipboard errors
                          }
                          setActiveActionMsgId(null);
                        }}
                        className="w-full px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-bold text-slate-100 flex items-center gap-2 cursor-pointer transition-colors text-left"
                      >
                        <span className="text-sm">📋</span>
                        <span>Kopyala</span>
                      </button>

                      {isMine && msg.mediaType === 'text' && onEditMessage && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMsgId(msg.id);
                            setEditingText(msg.text);
                            setActiveActionMsgId(null);
                          }}
                          className="w-full px-3 py-2 rounded-xl hover:bg-white/10 text-xs font-bold text-amber-300 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Edit3 className="w-4 h-4" />
                          <span>Redaktə et</span>
                        </button>
                      )}

                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={() => {
                            // Show Delete confirmation / choice (Hamı üçün sil / Məndən sil)
                            if (window.confirm('Bu mesajı silmək istədiyinizdən əminsiniz?')) {
                              onDeleteMessage(activeFriend.id, msg.id);
                            }
                            setActiveActionMsgId(null);
                          }}
                          className="w-full px-3 py-2 rounded-xl hover:bg-rose-500/20 text-xs font-bold text-rose-300 flex items-center gap-2 cursor-pointer transition-colors text-left"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Sil</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 mt-1 px-1 text-[10px] text-slate-500">
                  <span>{msg.createdAt}</span>
                  {isMine && <CheckCheck className="w-3 h-3 text-sky-400" />}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Emoji Picker Panel */}
        {isEmojiOpen && (
          <div className="absolute bottom-20 left-4 z-50">
            <EmojiPicker
              onSelectEmoji={(em) => setMessageText((prev) => `${prev}${em}`)}
              onClose={() => setIsEmojiOpen(false)}
            />
          </div>
        )}

        {/* Bottom Composer: Mic + Image/Video (max 50MB) + Emoji + Gift + Input + Send */}
        <footer
          className="px-3 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#101626] shrink-0 transition-all duration-200"
          style={{ paddingBottom: 'calc(max(16px, env(safe-area-inset-bottom)) + env(keyboard-inset-height, 0px))' }}
        >
          {isChatBlocked ? (
            <div className="px-3 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-rose-200 flex items-center gap-1.5">
                <Ban className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {isBlockedByMe
                    ? 'Bu istifadəçini bloklamısınız. Mesaj və zənglər deaktivdir.'
                    : 'Bu istifadəçi ilə əlaqə bloklanıb.'}
                </span>
              </span>
              {isBlockedByMe && onToggleBlockUser && (
                <button
                  type="button"
                  onClick={() => onToggleBlockUser(activeFriend.id, activeFriend.name)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold cursor-pointer"
                >
                  Blokdan çıxar
                </button>
              )}
            </div>
          ) : (
            <>
              {voiceErrorAlert && (
                <div className="mb-2 px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-xs flex items-center justify-between gap-2">
                  <span className="font-semibold">{voiceErrorAlert}</span>
                  <button
                    type="button"
                    onClick={() => setVoiceErrorAlert(null)}
                    aria-label="Xətanı bağla"
                    className="text-rose-200 hover:text-white cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {isRecordingVoice && (
                <div className="mb-2 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                    <span className="font-mono-num font-bold shrink-0">
                      0:{String(recordSeconds).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-0.5 h-4">
                      {[45, 85, 60, 95, 50, 80, 65, 90, 55, 75].map((h, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${h}%` }}
                          className="w-1 rounded-full bg-rose-400/85 animate-pulse"
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => stopVoiceRecording(true)}
                      aria-label="Səsi ləğv et"
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-slate-200 cursor-pointer"
                    >
                      Ləğv et
                    </button>
                    <button
                      type="button"
                      onClick={() => stopVoiceRecording(false)}
                      aria-label="Səsli mesajı göndər"
                      className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[11px] font-extrabold text-slate-950 cursor-pointer"
                    >
                      Göndər
                    </button>
                  </div>
                </div>
              )}

              {isUploadingMedia && (
                <div className="mb-2 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-200 text-xs flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Media yüklənir...</span>
                </div>
              )}

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 relative z-20">
                <div className="flex items-center gap-1.5 shrink-0 order-2 sm:order-1">
                  {/* Voice Message Icon (Press-and-hold OR tap to record) */}
                  {isRecordingVoice ? (
                    <button
                      type="button"
                      onClick={() => stopVoiceRecording(false)}
                      aria-label="Səsli mesajı göndər"
                      className="min-w-[40px] min-h-[40px] rounded-full bg-rose-500 text-white animate-pulse flex items-center justify-center cursor-pointer transition-colors shrink-0"
                    >
                      <Square className="w-4 h-4 fill-white" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onPointerDown={handleMicPointerDown}
                      onPointerUp={handleMicPointerUp}
                      onPointerCancel={handleMicPointerUp}
                      title="Basıb saxla və ya toxunaraq səs yaz"
                      aria-label="Səsli mesaj yaz"
                      className="min-w-[40px] min-h-[40px] rounded-full bg-white/8 text-slate-200 hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0 touch-none"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  )}

                  {/* Image & Video Picker Icon (max 100MB) */}
                  <label
                    title="Şəkil və ya Video göndər (Maks 100MB)"
                    aria-label="Şəkil və ya video göndər (maksimum 100MB)"
                    className="min-w-[40px] min-h-[40px] rounded-full bg-white/8 text-slate-200 hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleMediaPick}
                      className="hidden"
                    />
                  </label>

                  {/* Emoji Button */}
                  <button
                    type="button"
                    onClick={() => setIsEmojiOpen((prev) => !prev)}
                    aria-label="Smayliklər"
                    className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer shrink-0 ${
                      isEmojiOpen
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/8 text-slate-200 hover:bg-white/15'
                    }`}
                  >
                    <Smile className="w-4 h-4" />
                  </button>

                  {/* Gift Icon */}
                  <button
                    type="button"
                    onClick={() => setIsGiftOpen(true)}
                    aria-label="Hədiyyə göndər"
                    className="min-w-[40px] min-h-[40px] rounded-full bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Gift className="w-4 h-4" />
                  </button>
                </div>

                {/* Text Input */}
                <form
                  onSubmit={handleSendText}
                  className="w-full sm:flex-1 flex items-center gap-2 min-w-0 order-1 sm:order-2 relative z-20"
                >
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onFocus={() => {
                      window.setTimeout(() => {
                        const container = messagesContainerRef.current;
                        if (container) {
                          const dist =
                            container.scrollHeight -
                            container.scrollTop -
                            container.clientHeight;
                          if (dist <= 160) {
                            container.scrollTop = container.scrollHeight;
                          }
                        }
                      }, 180);
                    }}
                    placeholder="Mesaj yaz..."
                    className="w-full flex-1 min-w-0 rounded-2xl bg-slate-800 border border-white/15 px-4 py-3 text-base text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none relative z-20"
                  />
                  <button
                    type="submit"
                    disabled={!messageText.trim()}
                    aria-label="Göndər"
                    className="min-w-[46px] min-h-[46px] rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer shrink-0 relative z-20"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </footer>

        <GiftDrawerSheet
          isOpen={isGiftOpen}
          recipientName={activeFriend.name}
          coins={currentUser.coins}
          silverCoins={currentUser.silverCoins ?? 0}
          gifts={giftCatalog}
          onClose={() => setIsGiftOpen(false)}
          onSendGift={(gift, currency) =>
            onSendChatGift(activeFriend.id, gift, currency)
          }
          onOpenWallet={() => {
            setIsGiftOpen(false);
            onOpenWallet();
          }}
        />

        {onReportUser && (
          <ReportUserModal
            isOpen={isReportModalOpen}
            targetUserId={activeFriend.id}
            targetUserName={activeFriend.name}
            targetUsername={activeFriend.username}
            onClose={() => setIsReportModalOpen(false)}
            onSubmitReport={onReportUser}
          />
        )}

        {/* PulTok Fullscreen Image Lightbox */}
        {lightboxImageUrl && (
          <div
            onClick={() => setLightboxImageUrl(null)}
            className="fixed inset-0 z-[130] bg-black/95 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Şəkli böyüt"
          >
            <button
              type="button"
              onClick={() => setLightboxImageUrl(null)}
              aria-label="Bağla"
              className="fixed top-[max(16px,env(safe-area-inset-top))] right-4 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <img
              src={lightboxImageUrl}
              alt="Böyüdülmüş şəkil"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxZoomed((prev) => !prev);
              }}
              className={`max-w-full max-h-[88dvh] rounded-2xl object-contain transition-transform duration-200 cursor-zoom-in ${
                lightboxZoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
              }`}
            />
          </div>
        )}
      </div>
    );
  }

  // PulTok Direct Messages List View
  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-white pb-24 md:pb-8">
      <header className="sticky top-0 z-20 bg-[#0B0F19]/92 backdrop-blur-lg border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <h1 className="font-display text-xl font-extrabold text-white">
            Mesajlar
          </h1>
          {onOpenNotifications && (
            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative min-h-[38px] px-3.5 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-4 h-4 text-amber-300" />
              <span>Bildirişlər</span>
              {unreadNotificationsCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      <div className="max-w-3xl mx-auto space-y-5 pt-4">
        {/* 1. Top Horizontal Active Friends / Notes & Stories Strip */}
        <section aria-label="Aktiv dostlar və hekayələr" className="space-y-2.5">
          <div className="flex items-start gap-4 overflow-x-auto no-scrollbar px-4 pb-1">
            {onUpdateMyStory && (
              <button
                type="button"
                onClick={() => {
                  const myExisting = safeStories.find((s) => s.userId === currentUser.id);
                  setStoryDraft(myExisting?.noteText || '');
                  setIsStoryEditorOpen((prev) => !prev);
                }}
                className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
              >
                <div className="relative">
                  <div className="mb-1 px-2 py-0.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-[10px] text-amber-200 truncate max-w-[74px] text-center shadow">
                    {safeStories.find((s) => s.userId === currentUser.id)?.noteText ||
                      'Status yaz'}
                  </div>
                  <div className="w-14 h-14 mx-auto rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-violet-500">
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.fullName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                    />
                  </div>
                  <span className="absolute bottom-0 right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 border-2 border-[#0B0F19] flex items-center justify-center">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </span>
                </div>
                <span className="text-[11px] font-medium text-amber-200 truncate max-w-full">
                  Hekayəm
                </span>
              </button>
            )}

            {followedUserStories.map((story) => {
              const storyMutual = isMutualFollow(story.userId);
              const storyOnline = isUserOnline(story.userId, story.isOnline);
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() =>
                    story.mediaUrl ? setActiveStoryViewer(story) : onSelectFriend(story.userId)
                  }
                  className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
                >
                  <div className="relative">
                    <div className="mb-1 px-2 py-0.5 rounded-xl bg-[#182034] border border-white/10 text-[10px] text-slate-200 truncate max-w-[74px] text-center shadow">
                      {story.noteText}
                    </div>
                    <div
                      className={`w-14 h-14 mx-auto rounded-full p-0.5 ${
                        story.mediaUrl
                          ? 'bg-gradient-to-tr from-emerald-400 via-amber-400 to-rose-500'
                          : 'bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500'
                      }`}
                    >
                      <img
                        src={story.avatarUrl}
                        alt={story.userName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                      />
                    </div>
                    {storyMutual && (
                      <span
                        className={`absolute bottom-0 right-1 w-3.5 h-3.5 rounded-full border-2 border-[#0B0F19] ${
                          storyOnline ? 'bg-emerald-500' : 'bg-slate-500'
                        }`}
                      />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-200 truncate max-w-full group-hover:text-white">
                    {story.userName.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {isStoryEditorOpen && onUpdateMyStory && (
            <form
              onSubmit={handleSubmitStory}
              className="mx-4 p-3 rounded-2xl bg-[#121728] border border-amber-400/35 space-y-2.5"
            >
              {storyPreviewUrl && (
                <div className="relative w-24 h-32 rounded-xl overflow-hidden bg-black border border-white/15">
                  {storyMediaType === 'video' ? (
                    <video
                      src={storyPreviewUrl}
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={storyPreviewUrl}
                      alt="Hekayə önizləməsi"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setStoryMediaFile(null);
                      setStoryPreviewUrl(undefined);
                      setStoryMediaType(undefined);
                    }}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="min-w-[40px] min-h-[40px] rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-amber-300 flex items-center justify-center cursor-pointer shrink-0">
                  <Film className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleStoryMediaPick}
                    className="hidden"
                  />
                </label>

                <input
                  type="text"
                  maxLength={50}
                  value={storyDraft}
                  onChange={(e) => setStoryDraft(e.target.value)}
                  placeholder="Status qeydi və ya foto/video əlavə et..."
                  className="flex-1 min-h-[40px] rounded-xl bg-[#0A0F1D] border border-white/10 px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={uploadingStory || (!storyDraft.trim() && !storyMediaFile)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold disabled:opacity-45 cursor-pointer inline-flex items-center gap-1"
                >
                  {uploadingStory && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Paylaş</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsStoryEditorOpen(false)}
                  aria-label="Bağla"
                  className="min-w-[36px] min-h-[36px] rounded-xl bg-white/8 text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </section>

        {/* 2. Direct Chat Threads List with Unread Badge & Permanent Delete Button */}
        <section className="px-4 space-y-2" aria-label="Söhbətlər">
          <h2 className="text-xs font-bold text-slate-400">Söhbətlər</h2>

          <div className="space-y-1.5">
            {visibleChatFriends.map((friend) => {
                const thread = safeThreads.find((t) => t.friendId === friend.id);
                const threadMsgs = (
                  Array.isArray(thread?.messages) ? thread.messages : []
                ).filter(isMessageWithin7Days);
                const lastMsg = threadMsgs[threadMsgs.length - 1];
                const unread = thread?.unreadCount || 0;
                const friendMutual = isMutualFollow(friend.id);
                const friendOnline = isUserOnline(friend.id, friend.isOnline);

                const startCardLongPress = () => {
                  if (longPressTimerRef.current) {
                    window.clearTimeout(longPressTimerRef.current);
                  }
                  longPressTimerRef.current = window.setTimeout(() => {
                    setDeleteConfirmFriend({ id: friend.id, name: friend.name });
                  }, 550);
                };
                const cancelCardLongPress = () => {
                  if (longPressTimerRef.current) {
                    window.clearTimeout(longPressTimerRef.current);
                    longPressTimerRef.current = null;
                  }
                };

                return (
                  <div
                    key={friend.id}
                    onClick={() => onSelectFriend(friend.id)}
                    onTouchStart={startCardLongPress}
                    onTouchEnd={cancelCardLongPress}
                    onTouchMove={cancelCardLongPress}
                    className="w-full min-h-[68px] rounded-2xl border border-white/8 bg-[#121728] hover:border-white/20 px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPublicProfile?.(friend.id);
                      }}
                      className="relative shrink-0 cursor-pointer"
                      aria-label={`${friend.name} profili`}
                    >
                      <img
                        src={friend.avatarUrl}
                        alt={friend.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border border-white/10"
                      />
                      {friendMutual && (
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#121728] ${
                            friendOnline ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-white truncate">
                          {friend.name}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {friendMutual && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                                friendOnline
                                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                                  : 'bg-slate-500/15 border-slate-500/30 text-slate-400'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  friendOnline ? 'bg-emerald-500' : 'bg-slate-500'
                                }`}
                              />
                              <span>{friendOnline ? 'Onlayn' : 'Oflayn'}</span>
                            </span>
                          )}
                          {onClearConversation && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmFriend({ id: friend.id, name: friend.name });
                              }}
                              title="Söhbəti birdəfəlik sil"
                              aria-label={`${friend.name} söhbətini sil`}
                              className="w-7 h-7 rounded-full bg-rose-500/20 hover:bg-rose-500 text-rose-200 hover:text-white border border-rose-400/35 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            unread > 0 ? 'text-white font-semibold' : 'text-slate-400'
                          }`}
                        >
                          {lastMsg
                            ? lastMsg.mediaType === 'gift'
                              ? `${lastMsg.giftEmoji || '🎁'} ${lastMsg.giftName}`
                              : lastMsg.mediaType === 'audio'
                              ? '🎤 Səsli mesaj'
                              : lastMsg.mediaType === 'video'
                              ? '🎬 Video'
                              : lastMsg.mediaType === 'image'
                              ? '🖼️ Şəkil'
                              : lastMsg.mediaType === 'post_share'
                              ? '🔗 Paylaşım göndərdi'
                              : lastMsg.text
                            : 'Yeni söhbətə başla'}
                        </p>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {lastMsg?.createdAt && (
                            <span className="text-[10px] text-slate-500">
                              {lastMsg.createdAt}
                            </span>
                          )}
                          {unread > 0 && (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

            {visibleChatFriends.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#121728]/70 p-6 text-center text-xs text-slate-400">
                Hələ mesajınız yoxdur
              </div>
            )}
          </div>
        </section>

        {/* Delete Conversation Confirmation Modal */}
        {deleteConfirmFriend && (
          <div
            onClick={() => setDeleteConfirmFriend(null)}
            className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Söhbəti birdəfəlik sil"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl border border-rose-500/35 bg-[#121728] p-5 space-y-4 shadow-2xl animate-sheet-up"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white truncate">
                    {deleteConfirmFriend.name}
                  </h3>
                  <p className="text-[11px] text-rose-300 font-semibold">
                    Söhbəti birdəfəlik sil
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                Bu söhbəti və bütün mesajları (oxunmamış mesajlar daxil) bazadan birdəfəlik silmək istəyirsiniz?
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmFriend(null)}
                  className="min-h-[42px] rounded-xl border border-white/12 bg-white/8 hover:bg-white/15 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Ləğv Et
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetId = deleteConfirmFriend.id;
                    onClearConversation?.(targetId);
                    setHiddenFriendIds((prev) => {
                      const next = { ...prev, [targetId]: true };
                      try {
                        window.localStorage.setItem(
                          `pultok_hidden_chats_${currentUser.id || 'guest'}`,
                          JSON.stringify(next)
                        );
                      } catch {
                        // Ignore storage error
                      }
                      return next;
                    });
                    setDeleteConfirmFriend(null);
                  }}
                  className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer shadow-lg"
                >
                  Bəli, Sil
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Story Media Viewer Modal */}
      {activeStoryViewer && (
        <div
          onClick={() => setActiveStoryViewer(null)}
          className="fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl overflow-hidden border border-white/15 bg-[#121728] shadow-2xl"
          >
            <div className="p-3.5 flex items-center justify-between border-b border-white/10">
              <button
                type="button"
                onClick={() => {
                  const uid = activeStoryViewer.userId;
                  setActiveStoryViewer(null);
                  onOpenPublicProfile?.(uid);
                }}
                className="flex items-center gap-2.5 cursor-pointer"
              >
                <img
                  src={activeStoryViewer.avatarUrl}
                  alt={activeStoryViewer.userName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover border border-amber-400/50"
                />
                <div className="text-left">
                  <p className="text-xs font-extrabold text-white">
                    {activeStoryViewer.userName}
                  </p>
                  <p className="text-[11px] text-amber-300">
                    {activeStoryViewer.noteText}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setActiveStoryViewer(null)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/10 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black max-h-[65dvh] flex items-center justify-center">
              {activeStoryViewer.mediaType === 'video' && activeStoryViewer.mediaUrl ? (
                <video
                  src={activeStoryViewer.mediaUrl}
                  controls
                  autoPlay
                  playsInline
                  className="w-full max-h-[65dvh] object-contain"
                />
              ) : activeStoryViewer.mediaUrl ? (
                <img
                  src={activeStoryViewer.mediaUrl}
                  alt={activeStoryViewer.noteText}
                  className="w-full max-h-[65dvh] object-contain"
                />
              ) : (
                <p className="py-16 px-6 text-center text-sm text-white">
                  {activeStoryViewer.noteText}
                </p>
              )}
            </div>

            <div className="p-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const uid = activeStoryViewer.userId;
                  setActiveStoryViewer(null);
                  onSelectFriend(uid);
                }}
                className="flex-1 min-h-[42px] rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Mesaj Yaz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface VoiceMessagePlayerProps {
  mediaUrl?: string;
  fallbackDurationSec: number;
  isMine: boolean;
}

const VOICE_WAVEFORM_BARS = [
  32, 58, 80, 46, 92, 68, 40, 86, 62, 48, 95, 72,
  54, 88, 60, 38, 82, 66, 44, 90, 56, 74, 48, 36,
];

const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  mediaUrl,
  fallbackDurationSec,
  isMine,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(
    Math.max(1, Math.round(fallbackDurationSec || 1))
  );
  const [loadFailed, setLoadFailed] = useState(false);

  const formatSec = (sec: number) => {
    const safe = Math.max(0, Math.floor(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${mins}:${String(rem).padStart(2, '0')}`;
  };

  useEffect(() => {
    setIsPlaying(false);
    setCurrentSec(0);
    setLoadFailed(false);
    setDurationSec(Math.max(1, Math.round(fallbackDurationSec || 1)));
  }, [mediaUrl, fallbackDurationSec]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !mediaUrl) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    try {
      // Pause other active audio elements cleanly before playing this voice note
      document.querySelectorAll<HTMLAudioElement>('audio').forEach((el) => {
        if (el !== audio) {
          try {
            el.pause();
          } catch {
            // Ignore pause error
          }
        }
      });
      await audio.play();
      setIsPlaying(true);
    } catch {
      setLoadFailed(true);
      setIsPlaying(false);
    }
  };

  const handleSeek = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || durationSec <= 0) return;
    const nextSec = Math.max(0, Math.min(durationSec, ratio * durationSec));
    try {
      audio.currentTime = nextSec;
    } catch {
      // Ignore seek errors on streaming metadata
    }
    setCurrentSec(nextSec);
  };

  const progressRatio =
    durationSec > 0 ? Math.min(1, Math.max(0, currentSec / durationSec)) : 0;

  return (
    <div
      className={`min-w-[235px] max-w-[300px] rounded-2xl px-3 py-2.5 shadow-md ${
        isMine
          ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-br-sm'
          : 'bg-[#171E31] border border-white/12 text-slate-100 rounded-bl-sm'
      }`}
    >
      {mediaUrl ? (
        <>
          <audio
            ref={audioRef}
            src={mediaUrl}
            preload="metadata"
            onLoadedMetadata={() => {
              const d = audioRef.current?.duration;
              if (d && Number.isFinite(d) && d > 0) {
                setDurationSec(Math.max(1, Math.round(d)));
              }
            }}
            onTimeUpdate={() => {
              const cur = audioRef.current?.currentTime;
              if (typeof cur === 'number' && Number.isFinite(cur)) {
                setCurrentSec(cur);
              }
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentSec(0);
            }}
            onError={() => {
              setIsPlaying(false);
              setLoadFailed(true);
            }}
            className="hidden"
          />

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Dayandır' : 'Dinlə'}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition active:scale-95 ${
                isMine
                  ? 'bg-white text-violet-700 hover:bg-amber-200'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <div className="flex-1 min-w-0 space-y-1">
              <div
                className="flex items-center gap-[2px] h-7 cursor-pointer"
                role="slider"
                aria-label="Səsli mesaj irəliləyişi"
                aria-valuemin={0}
                aria-valuemax={durationSec}
                aria-valuenow={Math.round(currentSec)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
                  handleSeek(ratio);
                }}
              >
                {VOICE_WAVEFORM_BARS.map((heightPct, idx) => {
                  const barRatio = (idx + 1) / VOICE_WAVEFORM_BARS.length;
                  const isFilled = barRatio <= progressRatio;
                  return (
                    <span
                      key={idx}
                      style={{ height: `${heightPct}%` }}
                      className={`flex-1 rounded-full transition-colors ${
                        isFilled
                          ? isMine
                            ? 'bg-amber-300'
                            : 'bg-amber-400'
                          : isMine
                          ? 'bg-white/35'
                          : 'bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono-num opacity-85">
                <span>
                  {isPlaying || currentSec > 0
                    ? formatSec(currentSec)
                    : formatSec(durationSec)}
                </span>
                <span>{loadFailed ? 'Yüklənmə xətası' : 'Səsli mesaj'}</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <p className="text-[11px] text-rose-200">Səs faylı mövcud deyil.</p>
      )}
    </div>
  );
};

