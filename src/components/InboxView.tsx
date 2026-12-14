import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Bell,
  Check,
  CheckCheck,
  Edit3,
  Film,
  Flag,
  Gift,
  Image as ImageIcon,
  Loader2,
  Mic,
  MoreVertical,
  Phone,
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
  checkRateLimit,
  inspectMediaFileForNsfw,
  isWithinLast24Hours,
  MAX_VIDEO_UPLOAD_BYTES,
} from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  uploadMediaToR2,
  uploadMediaToSupabaseStorage,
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
  onStartCall,
}) => {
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
  const [isSendCooldown, setIsSendCooldown] = useState(false);
  const [isChatMenuOpen, setIsChatMenuOpen] = useState(false);
  const [confirmClearChat, setConfirmClearChat] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Story Editor & Viewer state
  const [isStoryEditorOpen, setIsStoryEditorOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState('');
  const [storyMediaFile, setStoryMediaFile] = useState<File | null>(null);
  const [storyPreviewUrl, setStoryPreviewUrl] = useState<string | undefined>(undefined);
  const [storyMediaType, setStoryMediaType] = useState<'image' | 'video' | undefined>(undefined);
  const [uploadingStory, setUploadingStory] = useState(false);
  const [activeStoryViewer, setActiveStoryViewer] = useState<StoryItem | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordStartMsRef = useRef<number>(0);
  const cancelVoiceRecordRef = useRef<boolean>(false);
  const longPressTimerRef = useRef<number | null>(null);

  const safeFriends = Array.isArray(friends) ? friends : [];
  const safeThreads = Array.isArray(threads) ? threads : [];
  const safeStories = Array.isArray(stories) ? stories : [];

  const activeFriend =
    safeFriends.find((f) => f.id === activeFriendId) || null;
  const activeThread =
    (activeFriendId && safeThreads.find((t) => t.friendId === activeFriendId)) ||
    (activeFriend ? { friendId: activeFriend.id, unreadCount: 0, messages: [] } : null);
  const activeMessages = Array.isArray(activeThread?.messages)
    ? activeThread.messages
    : [];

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
  }, [activeFriendId]);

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
    if (activeFriendId) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeFriendId, activeThread?.messages.length]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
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
    if (!activeFriend || !messageText.trim() || isSendCooldown) return;
    const rl = checkRateLimit('dm_btn_send', 1000);
    if (!rl.allowed) {
      onNotify?.('Zəhmət olmasa 1 saniyə gözləyin.', 'info');
      return;
    }
    const allowed = onSendMessage(activeFriend.id, {
      text: messageText.trim(),
      mediaType: 'text',
    });
    if (allowed === false) return;
    setIsSendCooldown(true);
    window.setTimeout(() => setIsSendCooldown(false), 1000);
    setMessageText('');
    setIsEmojiOpen(false);
  };

  const handleToggleVoiceRecord = async () => {
    if (!activeFriend) return;
    if (isChatBlocked) {
      onNotify?.('Bloklanmış istifadəçiyə səsli mesaj göndərmək mümkün deyil.', 'error');
      return;
    }
    if (!isRecordingVoice) {
      setVoiceErrorAlert(null);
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
          'audio/mpeg',
          'audio/mp4',
          'audio/ogg;codecs=opus',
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
          const resolvedMime = recorder.mimeType || mimeType || 'audio/webm';
          const ext = resolvedMime.includes('mpeg') ? 'mp3' : 'webm';
          const blob = new Blob(audioChunksRef.current, {
            type: resolvedMime,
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
              type: resolvedMime,
            });
            const audioUrl = await uploadMediaToR2(audioFile, 'voice', ext);
            if (!audioUrl || !/^https?:\/\//i.test(audioUrl) || audioUrl.startsWith('blob:')) {
              throw new Error('Etibarlı R2 səs linki alına bilmədi.');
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
                : 'Səsli mesaj R2 yaddaşına yüklənə bilmədi.';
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
      return;
    }

    setIsRecordingVoice(false);
    const activeRecorder = mediaRecorderRef.current;
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      mediaRecorderRef.current = null;
      activeRecorder.stop();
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
      onNotify?.('Video ölçüsü maksimum 50 MB ola bilər.', 'error');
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
    return (
      <div className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#0B0F19] text-white flex flex-col overflow-hidden md:static md:h-[100dvh]">
        {/* Chat Header */}
        <header className="pt-[max(12px,env(safe-area-inset-top))] px-3.5 pb-3 border-b border-white/10 bg-[#101626] flex items-center justify-between gap-3 shrink-0">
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
                {activeFriend.isOnline && (
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#101626]" />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                  {activeFriend.name}
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {activeFriend.isOnline ? 'İndi aktivdir' : activeFriend.lastSeen}
                </p>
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

        {/* Chat Bubbles Area */}
        <div
          onClick={() => {
            setActiveActionMsgId(null);
            setIsChatMenuOpen(false);
          }}
          className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
        >
          {activeMessages.map((msg) => {
            const isMine = msg.senderId === currentUser.id;
            const isMenuOpen = activeActionMsgId === msg.id;
            const isEditing = editingMsgId === msg.id;

            const startLongPress = () => {
              if (!isMine) return;
              if (longPressTimerRef.current) {
                window.clearTimeout(longPressTimerRef.current);
              }
              longPressTimerRef.current = window.setTimeout(() => {
                setActiveActionMsgId(msg.id);
              }, 450);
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
                onTouchStart={startLongPress}
                onTouchEnd={cancelLongPress}
                onTouchMove={cancelLongPress}
                onContextMenu={(e) => {
                  if (!isMine) return;
                  e.preventDefault();
                  setActiveActionMsgId((prev) => (prev === msg.id ? null : msg.id));
                }}
                className={`group relative flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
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
                      {msg.text}
                    </div>
                  )}

                  {/* Quick Hover / Long-Press Delete (Trash) + Options for own messages */}
                  {isMine && !isEditing && (
                    <div
                      className={`flex items-center gap-1 shrink-0 transition-opacity ${
                        isMenuOpen
                          ? 'opacity-100'
                          : 'opacity-80 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100'
                      }`}
                    >
                      {onDeleteMessage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMessage(activeFriend.id, msg.id);
                            setActiveActionMsgId(null);
                          }}
                          title="Mesajı sil"
                          aria-label="Sil"
                          className="w-7 h-7 rounded-full bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/30 text-rose-300 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {msg.mediaType === 'text' && onEditMessage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveActionMsgId((prev) => (prev === msg.id ? null : msg.id));
                          }}
                          aria-label="Mesaj əməliyyatları"
                          className="w-6 h-6 rounded-full text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Edit / Delete Popover */}
                {isMine && isMenuOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 rounded-xl border border-white/15 bg-[#151C2F] shadow-xl p-1 flex items-center gap-1 z-20"
                  >
                    {msg.mediaType === 'text' && onEditMessage && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingText(msg.text);
                          setActiveActionMsgId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-[11px] font-bold text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Redaktə et</span>
                      </button>
                    )}
                    {onDeleteMessage && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMessage(activeFriend.id, msg.id);
                          setActiveActionMsgId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg hover:bg-rose-500/20 text-[11px] font-bold text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Sil</span>
                      </button>
                    )}
                  </div>
                )}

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
        <footer className="px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#101626] shrink-0">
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
                <div className="mb-2 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs flex items-center justify-between">
                  <span className="font-semibold">
                    Səs yazılır · 0:{String(recordSeconds).padStart(2, '0')}
                  </span>
                  <span className="text-[11px]">Göndərmək üçün yenidən toxunun</span>
                </div>
              )}

              {isUploadingMedia && (
                <div className="mb-2 px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-200 text-xs flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Media R2 yaddaşına yüklənir...</span>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                {/* Voice Message Icon */}
                <button
                  type="button"
                  onClick={handleToggleVoiceRecord}
                  aria-label={isRecordingVoice ? 'Səsli mesajı göndər' : 'Səsli mesaj yaz'}
                  className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    isRecordingVoice
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-white/8 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  {isRecordingVoice ? (
                    <Square className="w-4 h-4 fill-white" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                {/* Image & Video Picker Icon (max 50MB) */}
                <label
                  title="Şəkil və ya Video göndər (Maks 50MB)"
                  aria-label="Şəkil və ya video göndər (maksimum 50MB)"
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

                {/* Text Input */}
                <form onSubmit={handleSendText} className="flex-1 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Mesaj yaz..."
                    className="w-full min-h-[42px] rounded-full bg-[#0A0E19] border border-white/10 px-3.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!messageText.trim() || isSendCooldown}
                    aria-label="Göndər"
                    className="min-w-[42px] min-h-[42px] rounded-full bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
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

            {safeStories
              .filter((s) => s.userId !== currentUser.id && !safeFriends.some((f) => f.id === s.userId))
              .map((story) => (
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
                    <div className="w-14 h-14 mx-auto rounded-full p-0.5 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500">
                      <img
                        src={story.avatarUrl}
                        alt={story.userName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                      />
                    </div>
                    {story.isOnline && (
                      <span className="absolute bottom-0 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0B0F19]" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-200 truncate max-w-full group-hover:text-white">
                    {story.userName.split(' ')[0]}
                  </span>
                </button>
              ))}

            {safeFriends.map((friend) => {
              const liveStory = safeStories.find((s) => s.userId === friend.id);
              return (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => {
                    if (liveStory?.mediaUrl) {
                      setActiveStoryViewer(liveStory);
                    } else {
                      onSelectFriend(friend.id);
                    }
                  }}
                  className="flex flex-col items-center gap-1.5 w-[72px] shrink-0 cursor-pointer group"
                >
                  <div className="relative">
                    <div className="mb-1 px-2 py-0.5 rounded-xl bg-[#182034] border border-white/10 text-[10px] text-slate-200 truncate max-w-[74px] text-center shadow">
                      {liveStory?.noteText || friend.noteText}
                    </div>
                    <div
                      className={`w-14 h-14 mx-auto rounded-full p-0.5 ${
                        liveStory?.mediaUrl
                          ? 'bg-gradient-to-tr from-emerald-400 via-amber-400 to-rose-500'
                          : 'bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500'
                      }`}
                    >
                      <img
                        src={friend.avatarUrl}
                        alt={friend.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                      />
                    </div>
                    {friend.isOnline && (
                      <span className="absolute bottom-0 right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0B0F19]" />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-slate-200 truncate max-w-full group-hover:text-white">
                    {friend.name.split(' ')[0]}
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

        {/* 2. Direct Chat Threads List with Unread Badge */}
        <section className="px-4 space-y-2" aria-label="Söhbətlər">
          <h2 className="text-xs font-bold text-slate-400">Söhbətlər</h2>

          <div className="space-y-1.5">
            {safeFriends.map((friend) => {
              const thread = safeThreads.find((t) => t.friendId === friend.id);
              const threadMsgs = Array.isArray(thread?.messages) ? thread.messages : [];
              const lastMsg = threadMsgs[threadMsgs.length - 1];
              const unread = thread?.unreadCount || 0;

              return (
                <div
                  key={friend.id}
                  onClick={() => onSelectFriend(friend.id)}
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
                    {friend.isOnline && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#121728]" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-white truncate">
                        {friend.name}
                      </p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {lastMsg?.createdAt || friend.lastSeen}
                      </span>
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

                      {unread > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums shrink-0">
                          {unread}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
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

const VoiceMessagePlayer: React.FC<VoiceMessagePlayerProps> = ({
  mediaUrl,
  fallbackDurationSec,
  isMine,
}) => {
  const formatSec = (sec: number) => {
    const safe = Math.max(1, Math.floor(sec));
    const mins = Math.floor(safe / 60);
    const rem = safe % 60;
    return `${mins}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div
      className={`min-w-[235px] max-w-[300px] rounded-2xl px-3 py-2.5 space-y-1.5 shadow-md ${
        isMine
          ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-br-sm'
          : 'bg-[#171E31] border border-white/12 text-slate-100 rounded-bl-sm'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1">
          <Mic className="w-3.5 h-3.5 text-amber-300" />
          <span>Səsli mesaj</span>
        </span>
        <span className="font-mono-num opacity-80">
          {formatSec(fallbackDurationSec)}
        </span>
      </div>

      {mediaUrl ? (
        <audio
          src={mediaUrl}
          controls
          preload="metadata"
          className="w-full h-9 rounded-lg accent-amber-400"
        />
      ) : (
        <p className="text-[11px] text-rose-200">Səs faylı mövcud deyil.</p>
      )}
    </div>
  );
};

