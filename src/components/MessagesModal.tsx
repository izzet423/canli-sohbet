import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Coins,
  Film,
  ImagePlus,
  Lock,
  MessageCircle,
  Mic,
  Phone,
  Plus,
  Search,
  Send,
  Smile,
  Square,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { CALL_RATES, LOCKED_MESSAGE_MEDIA_COST } from '../data/mockData';
import { supabase, uploadMessageMediaToSupabase } from '../lib/supabase';
import type {
  CallType,
  DirectMessage,
  GroupChat,
  UserProfile,
} from '../types/pultok';

interface MessagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  users: UserProfile[];
  messages: DirectMessage[];
  groupChats: GroupChat[];
  followingIds: string[];
  followerIds: string[];
  initialChatUserId?: string | null;
  onSendMessage: (
    receiverId: string,
    text: string,
    options?: {
      groupId?: string;
      mediaType?: 'image' | 'video' | 'audio';
      mediaUrl?: string;
      unlockCostCoins?: number;
    }
  ) => boolean | void;
  onCreateGroupChat: (name: string, memberIds: string[]) => string | null;
  onUnlockMessageMedia: (messageId: string) => { ok: boolean; message?: string };
  onMarkMessagesRead?: (messageIds: string[]) => void;
  onToggleFollow: (targetUserId: string) => void;
  onStartCall?: (peer: UserProfile, callType: CallType) => void;
  onOpenUserProfile?: (user: UserProfile) => void;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
}

const QUICK_EMOJIS = [
  '😀', '😂', '😍', '🥰', '😘', '😎', '🤩', '🥳',
  '🔥', '💎', '👑', '❤️', '💖', '🌹', '👏', '🙌',
  '🎉', '✨', '💰', '🪙', '🎵', '🎤', '👍', '🤝',
];

function formatRecordingDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const MessagesModal: React.FC<MessagesModalProps> = ({
  isOpen,
  onClose,
  profile,
  users,
  messages,
  groupChats,
  followingIds,
  followerIds,
  initialChatUserId,
  onSendMessage,
  onCreateGroupChat,
  onUnlockMessageMedia,
  onMarkMessagesRead,
  onToggleFollow,
  onStartCall,
  onOpenUserProfile,
  onNotify,
}) => {
  const otherUsers = useMemo(
    () => users.filter((u) => u.id !== profile.id),
    [users, profile.id]
  );

  const [chatTab, setChatTab] = useState<'direct' | 'groups'>('direct');
  const [selectedUserId, setSelectedUserId] = useState<string>(
    initialChatUserId || otherUsers[0]?.id || ''
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    groupChats[0]?.id || ''
  );
  const [mobileView, setMobileView] = useState<'list' | 'thread'>(
    initialChatUserId ? 'thread' : 'list'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Group creation state
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  // Private 50-Coin locked photo/video attachment state
  const [attachedMedia, setAttachedMedia] = useState<{
    mediaType: 'image' | 'video';
    mediaUrl: string;
    label: string;
  } | null>(null);
  const [lockAttachedMedia, setLockAttachedMedia] = useState(true);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  // Voice message recording state
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [isUploadingVoice, setIsUploadingVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceTimerRef = useRef<number | null>(null);
  const discardVoiceRef = useRef(false);

  // Real-time typing indicator map: key -> { senderName, expiresAt }
  const [typingIndicators, setTypingIndicators] = useState<
    Record<string, { senderId: string; senderName: string; groupId?: string; expiresAt: number }>
  >({});
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lastTypingEmitRef = useRef<number>(0);
  const typingStopTimerRef = useRef<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialChatUserId && otherUsers.some((u) => u.id === initialChatUserId)) {
      setChatTab('direct');
      setSelectedUserId(initialChatUserId);
      setMobileView('thread');
      setShowCreateGroup(false);
    } else if (!selectedUserId && otherUsers[0]) {
      setSelectedUserId(otherUsers[0].id);
    }
  }, [initialChatUserId, otherUsers, selectedUserId]);

  useEffect(() => {
    if (!selectedGroupId && groupChats[0]) {
      setSelectedGroupId(groupChats[0].id);
    }
  }, [groupChats, selectedGroupId]);

  const stopVoiceRecordingCleanup = useCallback(() => {
    if (voiceTimerRef.current !== null) {
      window.clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    voiceChunksRef.current = [];
    setIsRecordingVoice(false);
    setVoiceSeconds(0);
  }, []);

  // Subscribe to real-time typing broadcast channel while modal is open
  useEffect(() => {
    if (!isOpen || !profile.id || profile.id === 'guest') return;

    const channel = supabase.channel('pultok_dm_presence');
    typingChannelRef.current = channel;

    channel
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (!payload || typeof payload !== 'object') return;
        const p = payload as {
          senderId?: string;
          senderName?: string;
          targetId?: string;
          groupId?: string;
          isTyping?: boolean;
        };
        if (!p.senderId || p.senderId === profile.id) return;

        const isRelevant = p.groupId
          ? true
          : p.targetId === profile.id;
        if (!isRelevant) return;

        const key = p.groupId ? `group:${p.groupId}:${p.senderId}` : `dm:${p.senderId}`;
        setTypingIndicators((prev) => {
          const next = { ...prev };
          if (p.isTyping) {
            next[key] = {
              senderId: p.senderId!,
              senderName: p.senderName || 'İstifadəçi',
              groupId: p.groupId,
              expiresAt: Date.now() + 3500,
            };
          } else {
            delete next[key];
          }
          return next;
        });
      })
      .subscribe();

    const pruneInterval = window.setInterval(() => {
      const now = Date.now();
      setTypingIndicators((prev) => {
        let changed = false;
        const next: typeof prev = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v.expiresAt > now) {
            next[k] = v;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1000);

    return () => {
      window.clearInterval(pruneInterval);
      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      typingChannelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [isOpen, profile.id]);

  useEffect(() => {
    if (!isOpen) {
      discardVoiceRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop race
        }
      }
      stopVoiceRecordingCleanup();
      setShowEmojiPicker(false);
    }
  }, [isOpen, stopVoiceRecordingCleanup]);

  const isMutualFollow = useCallback(
    (userId: string) =>
      followingIds.includes(userId) && followerIds.includes(userId),
    [followingIds, followerIds]
  );

  const activePeer =
    chatTab === 'direct'
      ? otherUsers.find((u) => u.id === selectedUserId) || otherUsers[0]
      : undefined;
  const activeGroup =
    chatTab === 'groups'
      ? groupChats.find((g) => g.id === selectedGroupId) || groupChats[0]
      : undefined;

  const threadMessages = useMemo(() => {
    if (chatTab === 'groups' && activeGroup) {
      return messages.filter((m) => m.groupId === activeGroup.id);
    }
    if (activePeer) {
      return messages.filter(
        (m) =>
          !m.groupId &&
          ((m.senderId === profile.id && m.receiverId === activePeer.id) ||
            (m.senderId === activePeer.id && m.receiverId === profile.id))
      );
    }
    return [];
  }, [chatTab, activeGroup, activePeer, messages, profile.id]);

  // Mark incoming messages in active thread as read in Supabase + state
  useEffect(() => {
    if (!isOpen || !onMarkMessagesRead) return;
    if (chatTab === 'direct' && !activePeer) return;
    if (chatTab === 'groups' && !activeGroup) return;

    const unreadIds = threadMessages
      .filter((m) => m.senderId !== profile.id && !m.isRead)
      .map((m) => m.id);
    if (unreadIds.length > 0) {
      onMarkMessagesRead(unreadIds);
    }
  }, [isOpen, chatTab, activePeer, activeGroup, threadMessages, profile.id, onMarkMessagesRead]);

  // Smooth auto-scroll to newest message or typing indicator
  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen, threadMessages.length, selectedUserId, selectedGroupId, chatTab, typingIndicators]);

  const emitTypingStatus = useCallback(
    (isTyping: boolean) => {
      const ch = typingChannelRef.current;
      if (!ch) return;
      const targetId = chatTab === 'direct' ? activePeer?.id : undefined;
      const groupId = chatTab === 'groups' ? activeGroup?.id : undefined;
      if (!targetId && !groupId) return;

      void ch
        .send({
          type: 'broadcast',
          event: 'typing',
          payload: {
            senderId: profile.id,
            senderName: profile.fullName,
            targetId,
            groupId,
            isTyping,
          },
        })
        .catch(() => {
          // Ignore transient typing broadcast errors
        });
    },
    [activeGroup?.id, activePeer?.id, chatTab, profile.fullName, profile.id]
  );

  const handleDraftChange = (val: string) => {
    setDraft(val);
    const now = Date.now();
    if (val.trim().length > 0) {
      if (now - lastTypingEmitRef.current > 1200) {
        lastTypingEmitRef.current = now;
        emitTypingStatus(true);
      }
      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
      }
      typingStopTimerRef.current = window.setTimeout(() => {
        emitTypingStatus(false);
      }, 2200);
    } else {
      emitTypingStatus(false);
    }
  };

  if (!isOpen) return null;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredUsers = otherUsers.filter((u) => {
    if (!normalizedQuery) return true;
    return (
      u.fullName.toLowerCase().includes(normalizedQuery) ||
      u.username.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredGroups = groupChats.filter((g) => {
    if (!normalizedQuery) return true;
    return g.name.toLowerCase().includes(normalizedQuery);
  });

  const activeStoryUsers = useMemo(() => {
    const sorted = [...otherUsers].sort((a, b) => {
      const aScore = (a.isOnline ? 2 : 0) + (isMutualFollow(a.id) ? 1 : 0);
      const bScore = (b.isOnline ? 2 : 0) + (isMutualFollow(b.id) ? 1 : 0);
      return bScore - aScore;
    });
    const onlineOnes = sorted.filter((u) => u.isOnline || isMutualFollow(u.id));
    return (onlineOnes.length > 0 ? onlineOnes : sorted).slice(0, 15);
  }, [otherUsers, isMutualFollow]);

  const activeTypingLabel = (() => {
    if (chatTab === 'direct' && activePeer) {
      const entry = typingIndicators[`dm:${activePeer.id}`];
      return entry ? 'yazır...' : null;
    }
    if (chatTab === 'groups' && activeGroup) {
      const prefix = `group:${activeGroup.id}:`;
      const typers = Object.entries(typingIndicators)
        .filter(([k]) => k.startsWith(prefix))
        .map(([, v]) => v.senderName);
      if (typers.length > 0) {
        return `${typers[0]} yazır...`;
      }
    }
    return null;
  })();

  const handleMediaFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      onNotify?.('Yalnız foto və ya video faylı seçə bilərsiniz.', 'error');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      onNotify?.('Fayl ölçüsü 25MB-dan kiçik olmalıdır.', 'error');
      return;
    }

    setIsUploadingMedia(true);
    const uploadRes = await uploadMessageMediaToSupabase(file, profile.id);
    setIsUploadingMedia(false);

    if (
      !uploadRes.publicUrl ||
      (uploadRes.mediaType !== 'image' && uploadRes.mediaType !== 'video')
    ) {
      onNotify?.(
        uploadRes.error || 'Media yüklənərkən xəta baş verdi.',
        'error'
      );
      return;
    }

    setAttachedMedia({
      mediaType: uploadRes.mediaType,
      mediaUrl: uploadRes.publicUrl,
      label: file.name,
    });
    setLockAttachedMedia(true);
    onNotify?.('Media Supabase Storage-a yükləndi! İndi göndərə bilərsiniz.', 'success');
  };

  const handleStartVoiceRecording = async () => {
    if (isRecordingVoice || isUploadingVoice) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onNotify?.('Brauzeriniz səsli mesaj yazmağı dəstəkləmir.', 'error');
      return;
    }

    const targetId =
      chatTab === 'groups' ? activeGroup?.id || '' : activePeer?.id || '';
    if (!targetId) {
      onNotify?.('Əvvəlcə söhbət seçin.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      voiceChunksRef.current = [];
      discardVoiceRef.current = false;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          voiceChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const shouldDiscard = discardVoiceRef.current;
        const chunks = [...voiceChunksRef.current];
        const mimeType = recorder.mimeType || 'audio/webm';
        stopVoiceRecordingCleanup();

        if (shouldDiscard || chunks.length === 0) return;

        const audioBlob = new Blob(chunks, { type: mimeType });
        if (audioBlob.size < 400) {
          onNotify?.('Səsli mesaj çox qısadır.', 'error');
          return;
        }

        setIsUploadingVoice(true);
        const ext = mimeType.includes('mp4') ? 'm4a' : 'webm';
        const uploadRes = await uploadMessageMediaToSupabase(
          audioBlob,
          profile.id,
          `voice_${Date.now()}.${ext}`
        );
        setIsUploadingVoice(false);

        if (!uploadRes.publicUrl) {
          onNotify?.(
            uploadRes.error || 'Səsli mesaj yüklənə bilmədi.',
            'error'
          );
          return;
        }

        onSendMessage(targetId, '🎙️ Səsli mesaj', {
          groupId: chatTab === 'groups' ? activeGroup?.id : undefined,
          mediaType: 'audio',
          mediaUrl: uploadRes.publicUrl,
          unlockCostCoins: 0,
        });
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecordingVoice(true);
      setVoiceSeconds(0);
      voiceTimerRef.current = window.setInterval(() => {
        setVoiceSeconds((prev) => {
          if (prev >= 119) {
            if (mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      stopVoiceRecordingCleanup();
      onNotify?.('Mikrofon icazəsi verilmədi.', 'error');
    }
  };

  const handleStopAndSendVoice = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      stopVoiceRecordingCleanup();
      return;
    }
    discardVoiceRef.current = false;
    mediaRecorderRef.current.stop();
  };

  const handleCancelVoiceRecording = () => {
    discardVoiceRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopVoiceRecordingCleanup();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId =
      chatTab === 'groups' ? activeGroup?.id || '' : activePeer?.id || '';
    if (!targetId) return;
    if (!draft.trim() && !attachedMedia) return;

    const defaultMediaText = attachedMedia
      ? lockAttachedMedia
        ? `🔒 Özəl kilidli ${attachedMedia.mediaType === 'video' ? 'video' : 'foto'} (${LOCKED_MESSAGE_MEDIA_COST} Sikkə)`
        : attachedMedia.mediaType === 'video'
        ? '🎬 Video göndərdi'
        : '📷 Foto göndərdi'
      : '';

    const allowed = onSendMessage(
      targetId,
      draft.trim() || defaultMediaText,
      {
        groupId: chatTab === 'groups' ? activeGroup?.id : undefined,
        mediaType: attachedMedia?.mediaType,
        mediaUrl: attachedMedia?.mediaUrl,
        unlockCostCoins:
          attachedMedia && lockAttachedMedia ? LOCKED_MESSAGE_MEDIA_COST : 0,
      }
    );
    if (allowed !== false) {
      setDraft('');
      setAttachedMedia(null);
      setShowEmojiPicker(false);
      emitTypingStatus(false);
    }
  };

  const handleSelectEmoji = (emoji: string) => {
    setDraft((prev) => `${prev}${emoji}`);
    setShowEmojiPicker(false);
    inputRef.current?.focus();
  };

  const handleToggleMember = (userId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const createdId = onCreateGroupChat(newGroupName, selectedMemberIds);
    if (createdId) {
      setNewGroupName('');
      setSelectedMemberIds([]);
      setShowCreateGroup(false);
      setChatTab('groups');
      setSelectedGroupId(createdId);
      setMobileView('thread');
    }
  };

  const renderMessageBubble = (msg: DirectMessage) => {
    const isMine = msg.senderId === profile.id;
    const isLocked =
      Boolean(msg.mediaUrl) &&
      (msg.unlockCostCoins ?? 0) > 0 &&
      !isMine &&
      !(msg.unlockedByIds || []).includes(profile.id);
    const unlockCost = msg.unlockCostCoins || LOCKED_MESSAGE_MEDIA_COST;

    return (
      <div
        key={msg.id}
        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
      >
        {chatTab === 'groups' && !isMine && (
          <button
            type="button"
            onClick={() => {
              const matched = users.find((u) => u.id === msg.senderId);
              if (matched) {
                onOpenUserProfile?.(matched);
              } else {
                onOpenUserProfile?.({
                  ...profile,
                  id: msg.senderId,
                  fullName: msg.senderName,
                  username: msg.senderUsername,
                  bio: 'PulTok sosial şəbəkəsi istifadəçisi.',
                  email: '',
                  coins: 0,
                  isVip: false,
                  isOnline: false,
                });
              }
            }}
            className="text-[11px] font-semibold text-sky-300 hover:text-amber-300 mb-1 px-1.5 cursor-pointer text-left transition-colors"
          >
            {msg.senderName} (@{msg.senderUsername})
          </button>
        )}

        <div
          className={`max-w-[85%] sm:max-w-[76%] rounded-3xl px-4 py-2.5 text-xs sm:text-sm space-y-2 shadow-md ${
            isMine
              ? 'bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-500 text-white font-medium rounded-br-md shadow-indigo-500/20'
              : 'bg-zinc-800/95 border border-white/10 text-slate-100 rounded-bl-md'
          }`}
        >
          {msg.mediaUrl && msg.mediaType === 'audio' ? (
            <div
              className={`rounded-2xl px-2.5 py-2 flex flex-col gap-1.5 min-w-[205px] sm:min-w-[245px] ${
                isMine
                  ? 'bg-black/25 border border-white/20'
                  : 'bg-zinc-900/90 border border-white/10'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <Mic className="w-3.5 h-3.5 shrink-0" />
                <span>Səsli Mesaj</span>
              </div>
              <audio
                controls
                preload="metadata"
                src={msg.mediaUrl}
                className="w-full h-8 max-w-[260px]"
              />
            </div>
          ) : (
            msg.mediaUrl && (
              <div className="relative rounded-xl overflow-hidden border border-white/15 bg-black min-w-[200px] sm:min-w-[240px]">
                {isLocked ? (
                  <div className="relative h-44 w-full flex flex-col items-center justify-center p-4 text-center overflow-hidden">
                    {msg.mediaType === 'image' ? (
                      <img
                        src={msg.mediaUrl}
                        alt="Kilidli özəl foto"
                        className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-45 pointer-events-none"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-indigo-950 to-amber-950 opacity-85" />
                    )}
                    <div className="relative z-10 flex flex-col items-center gap-2">
                      <span className="w-10 h-10 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 flex items-center justify-center">
                        <Lock className="w-5 h-5" />
                      </span>
                      <p className="text-xs font-bold text-white">
                        Özəl Kilidli {msg.mediaType === 'video' ? 'Video' : 'Foto'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onUnlockMessageMedia(msg.id)}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>{unlockCost} Sikkə ilə Aç</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    {msg.mediaType === 'video' ? (
                      <video
                        src={msg.mediaUrl}
                        controls
                        playsInline
                        className="w-full max-h-56 object-contain bg-black"
                      />
                    ) : (
                      <img
                        src={msg.mediaUrl}
                        alt="Mesaj fotosu"
                        className="w-full max-h-56 object-cover"
                      />
                    )}
                    {(msg.unlockCostCoins ?? 0) > 0 && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 border border-amber-400/40 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
                        {isMine ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Kilidli ({unlockCost} Sikkə)</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-300">Açılıb</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          )}

          {msg.text && msg.mediaType !== 'audio' && (
            <p className="break-words leading-relaxed">{msg.text}</p>
          )}
        </div>

        <div className="flex items-center gap-1 mt-1 px-1.5 text-[10px] text-slate-400">
          <span>{msg.createdAt}</span>
          {isMine && (
            <span
              title={msg.isRead ? 'Oxundu' : 'Göndərildi'}
              className="inline-flex items-center"
            >
              {msg.isRead ? (
                <CheckCheck className="w-3.5 h-3.5 text-sky-400" />
              ) : (
                <Check className="w-3 h-3 text-slate-500" />
              )}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Şəxsi Mesajlar və Qruplar"
    >
      <div className="w-full max-w-5xl rounded-none sm:rounded-3xl border-0 sm:border border-white/15 bg-[#090B12] overflow-hidden shadow-[0_25px_70px_rgba(0,0,0,0.8)] flex flex-col h-[100dvh] sm:h-[min(92dvh,760px)]">
        {/* Top Modal Header (Instagram Direct / TikTok DM Header) */}
        <div className="px-3.5 sm:px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-white/10 flex items-center justify-between gap-3 bg-[#0C0F1A] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-500 to-amber-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Mesajlar
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                @{profile.username} · Səsli mesaj &amp; özəl media
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num px-2.5 py-1 rounded-full border border-purple-400/35 bg-purple-500/15 text-xs font-bold text-purple-200 inline-flex items-center gap-1 whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 text-amber-300" />
              <span>{profile.coins}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Bağla"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Sidebar (Conversations & Instagram Active Story Strip) */}
          <div
            className={`${
              mobileView === 'thread' ? 'hidden md:flex' : 'flex'
            } md:col-span-4 border-r border-white/10 bg-[#0A0D16] flex-col min-h-0 overflow-hidden`}
          >
            <div className="p-3 border-b border-white/10 space-y-2.5 shrink-0">
              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Axtar..."
                  className="w-full min-h-[40px] rounded-full border border-white/10 bg-zinc-900 pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
                />
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 gap-1 bg-zinc-900/90 p-1 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setChatTab('direct');
                    setShowCreateGroup(false);
                  }}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    chatTab === 'direct'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Mesajlar ({otherUsers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setChatTab('groups')}
                  className={`min-h-[38px] px-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    chatTab === 'groups'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Qruplar ({groupChats.length})
                </button>
              </div>

              {chatTab === 'groups' && (
                <button
                  type="button"
                  onClick={() => {
                    setChatTab('groups');
                    setShowCreateGroup((v) => !v);
                    setMobileView('thread');
                  }}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-purple-400/35 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Yeni Qrup Söhbəti Yarat</span>
                </button>
              )}
            </div>

            {/* Active Friends Circular Story Strip (Instagram Direct Style) */}
            {chatTab === 'direct' && activeStoryUsers.length > 0 && (
              <div className="px-3 py-2.5 border-b border-white/10 shrink-0 bg-[#0B0E18]">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-bold text-slate-300">
                    Aktiv Dostlar
                  </p>
                  <span className="text-[10px] text-emerald-400 font-semibold">
                    {activeStoryUsers.filter((u) => u.isOnline).length} onlayn
                  </span>
                </div>
                <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-0.5">
                  {activeStoryUsers.map((u) => {
                    const isSelected = selectedUserId === u.id;
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(u.id);
                          setShowCreateGroup(false);
                          setMobileView('thread');
                        }}
                        className="flex flex-col items-center gap-1 shrink-0 w-14 cursor-pointer group"
                      >
                        <div
                          className={`relative p-[2px] rounded-full transition-transform group-hover:scale-105 ${
                            u.isOnline || isSelected
                              ? 'bg-gradient-to-tr from-fuchsia-500 via-rose-500 to-amber-400'
                              : 'bg-white/20'
                          }`}
                        >
                          <img
                            src={u.avatarUrl}
                            alt={u.fullName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-[#0B0E18]"
                          />
                          {u.isOnline && (
                            <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#0B0E18]" />
                          )}
                        </div>
                        <span className="text-[10px] font-medium text-slate-200 truncate w-full text-center">
                          {u.fullName.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05]">
              {chatTab === 'direct' ? (
                filteredUsers.length === 0 ? (
                  <p className="p-5 text-center text-xs text-slate-500">
                    Axtarışa uyğun istifadəçi tapılmadı.
                  </p>
                ) : (
                  filteredUsers.map((peer) => {
                    const active = activePeer?.id === peer.id;
                    const isTyping = Boolean(typingIndicators[`dm:${peer.id}`]);
                    const unreadCount = messages.filter(
                      (m) =>
                        !m.groupId &&
                        m.senderId === peer.id &&
                        m.receiverId === profile.id &&
                        !m.isRead
                    ).length;
                    const lastMsg = [...messages]
                      .reverse()
                      .find(
                        (m) =>
                          !m.groupId &&
                          ((m.senderId === profile.id && m.receiverId === peer.id) ||
                            (m.senderId === peer.id && m.receiverId === profile.id))
                      );

                    return (
                      <button
                        key={peer.id}
                        type="button"
                        onClick={() => {
                          setSelectedUserId(peer.id);
                          setShowCreateGroup(false);
                          setMobileView('thread');
                        }}
                        className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer flex items-center gap-3 ${
                          active
                            ? 'bg-purple-500/15 border-l-2 border-purple-400'
                            : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <div
                          role="button"
                          tabIndex={0}
                          title="Profilə bax"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenUserProfile?.(peer);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              onOpenUserProfile?.(peer);
                            }
                          }}
                          className={`relative shrink-0 p-[2px] rounded-full ${
                            peer.isOnline
                              ? 'bg-gradient-to-tr from-fuchsia-500 via-purple-500 to-blue-400'
                              : 'bg-white/10'
                          }`}
                        >
                          <img
                            src={peer.avatarUrl}
                            alt={peer.fullName}
                            className="w-11 h-11 rounded-full object-cover border-2 border-[#0A0D16]"
                          />
                          <span
                            title={peer.isOnline ? 'Onlayn' : 'Oflayn'}
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#0A0D16] ${
                              peer.isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p
                              className={`text-xs sm:text-sm truncate ${
                                unreadCount > 0 ? 'font-extrabold text-white' : 'font-semibold text-white'
                              }`}
                            >
                              {peer.fullName}
                            </p>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {lastMsg?.createdAt || (peer.isOnline ? 'İndi' : '')}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p
                              className={`text-[11px] truncate ${
                                isTyping
                                  ? 'text-emerald-400 font-semibold'
                                  : unreadCount > 0
                                  ? 'text-slate-100 font-semibold'
                                  : 'text-slate-400'
                              }`}
                            >
                              {isTyping
                                ? 'yazır...'
                                : lastMsg
                                ? lastMsg.text
                                : peer.isOnline
                                ? 'Onlayn · Söhbətə başla'
                                : `@${peer.username}`}
                            </p>
                            {unreadCount > 0 && (
                              <span className="font-mono-num min-w-[20px] h-[20px] px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 shadow shadow-rose-500/40">
                                {unreadCount > 99 ? '99+' : unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )
              ) : filteredGroups.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <Users className="w-6 h-6 text-slate-500 mx-auto" />
                  <p className="text-xs text-slate-400">
                    Hələ qrup söhbəti yoxdur. Yuxarıdakı düymədən qrup yaradın.
                  </p>
                </div>
              ) : (
                filteredGroups.map((grp) => {
                  const active = activeGroup?.id === grp.id;
                  const lastGrpMsg = [...messages]
                    .reverse()
                    .find((m) => m.groupId === grp.id);
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setSelectedGroupId(grp.id);
                        setShowCreateGroup(false);
                        setMobileView('thread');
                      }}
                      className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer flex items-center gap-3 ${
                        active
                          ? 'bg-purple-500/15 border-l-2 border-purple-400'
                          : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-purple-600/35 to-blue-500/35 border border-purple-400/40 text-purple-200 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <p className="text-xs sm:text-sm font-semibold text-white truncate">
                            {grp.name}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {lastGrpMsg?.createdAt || `${grp.memberIds.length} üzv`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {lastGrpMsg ? lastGrpMsg.text : grp.createdAt}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Pane: Create Group Form OR Active Thread */}
          <div
            className={`${
              mobileView === 'list' ? 'hidden md:flex' : 'flex'
            } md:col-span-8 flex-col min-h-0 flex-1 overflow-hidden bg-[#070B14]/60`}
          >
            {showCreateGroup ? (
              <form
                onSubmit={handleCreateGroupSubmit}
                className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateGroup(false);
                        setMobileView('list');
                      }}
                      className="md:hidden min-w-[38px] min-h-[38px] rounded-lg border border-white/10 text-slate-300 inline-flex items-center justify-center"
                      aria-label="Geri"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        Yeni Qrup Söhbəti Yarat
                      </h3>
                      <p className="text-xs text-slate-400">
                        Qrup adını yazın və üzv olacaq istifadəçiləri seçin.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateGroup(false);
                      setMobileView('list');
                    }}
                    className="text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    Ləğv et
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Qrupun Adı
                  </label>
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    required
                    placeholder="Məs: Bakı Dostları / Oyun Klubu"
                    className="w-full rounded-xl border border-white/10 bg-[#0D1322] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-300">
                    Üzvləri Seçin ({selectedMemberIds.length} seçilib)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                    {otherUsers.map((u) => {
                      const picked = selectedMemberIds.includes(u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleToggleMember(u.id)}
                          className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            picked
                              ? 'border-amber-400/60 bg-amber-400/15 text-white'
                              : 'border-white/10 bg-[#0D1322] text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={u.avatarUrl}
                              alt={u.fullName}
                              className="w-8 h-8 rounded-full object-cover shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{u.fullName}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                @{u.username}
                              </p>
                            </div>
                          </div>
                          {picked && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!newGroupName.trim() || selectedMemberIds.length === 0}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-300 disabled:opacity-45 cursor-pointer"
                >
                  Qrup Söhbətini Yarat
                </button>
              </form>
            ) : (chatTab === 'direct' && activePeer) ||
              (chatTab === 'groups' && activeGroup) ? (
              <>
                {/* Thread Header */}
                <div className="px-3 sm:px-4 py-2.5 border-b border-white/10 bg-[#0C0F1A]/90 backdrop-blur-xl flex flex-wrap items-center justify-between gap-2 shrink-0">
                  {chatTab === 'groups' && activeGroup ? (
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobileView('list')}
                        className="md:hidden min-w-[44px] min-h-[44px] rounded-xl border border-white/10 bg-white/5 text-slate-200 inline-flex items-center justify-center shrink-0"
                        aria-label="Söhbətlərə qayıt"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600/35 to-blue-500/35 border border-purple-400/35 text-purple-200 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {activeGroup.name}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {activeTypingLabel ? (
                            <span className="text-emerald-400 font-semibold animate-pulse">
                              {activeTypingLabel}
                            </span>
                          ) : (
                            `${activeGroup.memberIds.length} üzv · Qrup söhbəti`
                          )}
                        </p>
                      </div>
                    </div>
                  ) : (
                    activePeer && (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => setMobileView('list')}
                            className="md:hidden min-w-[44px] min-h-[44px] rounded-xl border border-white/10 bg-white/5 text-slate-200 inline-flex items-center justify-center shrink-0"
                            aria-label="Söhbətlərə qayıt"
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenUserProfile?.(activePeer)}
                            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                            title="İstifadəçi profilinə bax"
                          >
                            <div
                              className={`relative shrink-0 p-[2px] rounded-full ${
                                activePeer.isOnline
                                  ? 'bg-gradient-to-tr from-fuchsia-500 via-purple-500 to-blue-400'
                                  : 'bg-white/15'
                              }`}
                            >
                              <img
                                src={activePeer.avatarUrl}
                                alt={activePeer.fullName}
                                className="w-9 h-9 rounded-full object-cover border-2 border-[#0C0F1A]"
                              />
                              <span
                                className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#0C0F1A] ${
                                  activePeer.isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                                }`}
                              />
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-white group-hover:text-purple-300 truncate transition-colors">
                                  {activePeer.fullName}
                                </p>
                                {activeTypingLabel ? (
                                  <span className="text-[11px] font-semibold text-emerald-400 whitespace-nowrap animate-pulse">
                                    {activeTypingLabel}
                                  </span>
                                ) : (
                                  <span
                                    className={`text-[11px] font-semibold whitespace-nowrap ${
                                      activePeer.isOnline ? 'text-emerald-400' : 'text-slate-400'
                                    }`}
                                  >
                                    {activePeer.isOnline ? 'Aktivdir' : 'Oflayn'}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">
                                @{activePeer.username} · {activePeer.city}
                              </p>
                            </div>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {onStartCall && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onStartCall(activePeer, 'voice');
                                }}
                                title={`Səsli Zəng (${CALL_RATES.voice} Sikkə/dəq)`}
                                className="min-h-[40px] px-2.5 py-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>Səsli ({CALL_RATES.voice})</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onStartCall(activePeer, 'video');
                                }}
                                title={`Görüntülü Zəng (${CALL_RATES.video} Sikkə/dəq)`}
                                className="min-h-[40px] px-2.5 py-1.5 rounded-full border border-rose-400/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                              >
                                <Video className="w-3.5 h-3.5" />
                                <span>Video ({CALL_RATES.video})</span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => onToggleFollow(activePeer.id)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                              followingIds.includes(activePeer.id)
                                ? 'border-purple-400/45 bg-purple-500/15 text-purple-200'
                                : 'border-white/15 bg-white/5 text-slate-200 hover:border-purple-400/50'
                            }`}
                          >
                            {followingIds.includes(activePeer.id) ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>İzlənilir</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>İzlə</span>
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )
                  )}
                </div>

                {/* Messages Scroll Area */}
                <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 min-h-0">
                  {threadMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4 space-y-2">
                      <MessageCircle className="w-8 h-8 text-amber-400/50" />
                      <p className="text-xs sm:text-sm text-slate-400 max-w-xs">
                        Hələ yazışma yoxdur. İlk mesajı, səsli qeydi və ya {LOCKED_MESSAGE_MEDIA_COST} Sikkəlik kilidli özəl foto/videonu göndərin.
                      </p>
                    </div>
                  ) : (
                    threadMessages.map(renderMessageBubble)
                  )}

                  {activeTypingLabel && (
                    <div className="flex items-start">
                      <div className="rounded-2xl rounded-bl-sm bg-white/[0.06] border border-white/10 px-3.5 py-2 text-xs text-slate-300 inline-flex items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
                            style={{ animationDelay: '120ms' }}
                          />
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce"
                            style={{ animationDelay: '240ms' }}
                          />
                        </span>
                        <span>{activeTypingLabel}</span>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Attached Media Preview Strip */}
                {attachedMedia && (
                  <div className="px-3.5 py-2 border-t border-amber-400/30 bg-amber-400/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      {attachedMedia.mediaType === 'video' ? (
                        <Film className="w-4 h-4 text-amber-300 shrink-0" />
                      ) : (
                        <img
                          src={attachedMedia.mediaUrl}
                          alt="Seçilmiş foto"
                          className="w-9 h-9 rounded-lg object-cover border border-amber-400/40 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {attachedMedia.label}
                        </p>
                        <button
                          type="button"
                          onClick={() => setLockAttachedMedia((v) => !v)}
                          className={`text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            lockAttachedMedia ? 'text-amber-300' : 'text-emerald-300'
                          }`}
                        >
                          {lockAttachedMedia ? (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>
                                {LOCKED_MESSAGE_MEDIA_COST} Sikkə ilə kilidli (dəyişmək üçün kliklə)
                              </span>
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3 h-3" />
                              <span>Pulsuz (kilidsiz) · kilidləmək üçün kliklə</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setAttachedMedia(null)}
                      aria-label="Medianı sil"
                      className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Expandable Full Emoji Picker Popover */}
                {showEmojiPicker && (
                  <div className="px-3.5 py-2.5 border-t border-white/10 bg-[#0D1322] shrink-0">
                    <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
                      {QUICK_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleSelectEmoji(emoji)}
                          className="h-9 rounded-lg hover:bg-white/10 text-lg flex items-center justify-center cursor-pointer transition-colors"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Modern Inline Emoji Bar */}
                {!isRecordingVoice && (
                  <div className="px-3 py-1.5 border-t border-white/[0.06] bg-[#0A101D]/90 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
                    {QUICK_EMOJIS.slice(0, 10).map((emoji) => (
                      <button
                        key={`bar-${emoji}`}
                        type="button"
                        onClick={() => handleSelectEmoji(emoji)}
                        className="min-w-[32px] h-8 rounded-full hover:bg-white/10 text-base flex items-center justify-center cursor-pointer transition-transform active:scale-90 shrink-0"
                        aria-label={`Emoji ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* Composer */}
                {isRecordingVoice ? (
                  <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-rose-400/30 bg-rose-950/25 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-3 h-3 rounded-full bg-rose-500 animate-pulse shrink-0" />
                      <span className="text-xs sm:text-sm font-semibold text-white whitespace-nowrap">
                        Səs yazılır · {formatRecordingDuration(voiceSeconds)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleCancelVoiceRecording}
                        className="min-h-[44px] px-3 rounded-full border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        <span>Ləğv et</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStopAndSendVoice}
                        className="min-h-[44px] px-3.5 rounded-full bg-gradient-to-r from-purple-600 to-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>Bitir və Göndər</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="p-2.5 sm:p-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0B0E17] flex items-center gap-1.5 sm:gap-2 shrink-0"
                  >
                    <label
                      title={`Foto/Video əlavə et (${LOCKED_MESSAGE_MEDIA_COST} Sikkəlik kilidli özəl media göndərə bilərsiniz)`}
                      className={`min-w-[42px] min-h-[42px] px-2.5 rounded-full border border-purple-400/35 bg-purple-500/15 text-purple-300 hover:bg-purple-500/25 shrink-0 inline-flex items-center justify-center gap-1 ${
                        isUploadingMedia || isUploadingVoice
                          ? 'opacity-60 pointer-events-none'
                          : 'cursor-pointer'
                      }`}
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span className="hidden lg:inline text-[11px] font-bold">
                        {isUploadingMedia ? 'Yüklənir...' : `${LOCKED_MESSAGE_MEDIA_COST}🔒`}
                      </span>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        disabled={isUploadingMedia || isUploadingVoice}
                        onChange={handleMediaFileChange}
                        className="sr-only"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((v) => !v)}
                      title="Bütün emojilər"
                      className={`min-w-[42px] min-h-[42px] rounded-full border inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        showEmojiPicker
                          ? 'border-purple-400 bg-purple-500/25 text-purple-200'
                          : 'border-white/10 bg-zinc-900 text-slate-300 hover:text-white'
                      }`}
                      aria-label="Emoji seç"
                    >
                      <Smile className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={handleStartVoiceRecording}
                      disabled={isUploadingVoice || isUploadingMedia}
                      title="Səsli mesaj göndər"
                      className="min-w-[42px] min-h-[42px] rounded-full border border-blue-400/30 bg-blue-500/15 text-blue-300 hover:bg-blue-500/25 inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors disabled:opacity-50"
                      aria-label="Səsli mesaj yaz"
                    >
                      <Mic className="w-4 h-4" />
                    </button>

                    <input
                      ref={inputRef}
                      type="text"
                      value={draft}
                      onChange={(e) => handleDraftChange(e.target.value)}
                      placeholder={
                        isUploadingVoice
                          ? 'Səsli mesaj yüklənir...'
                          : chatTab === 'groups' && activeGroup
                          ? `${activeGroup.name} qrupuna mesaj yazın...`
                          : activePeer
                          ? 'Mesaj yaz...'
                          : 'Mesaj yazın...'
                      }
                      disabled={isUploadingVoice}
                      className="min-w-0 flex-1 min-h-[44px] rounded-full border border-white/12 bg-zinc-900 px-4 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-purple-500 focus:outline-none"
                    />

                    <button
                      type="submit"
                      disabled={
                        isUploadingMedia ||
                        isUploadingVoice ||
                        (!draft.trim() && !attachedMedia)
                      }
                      className="min-w-[44px] min-h-[44px] px-3.5 sm:px-4 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-500 text-white text-xs font-bold hover:brightness-110 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0 shadow-md shadow-indigo-500/30"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Göndər</span>
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="p-8 text-center text-xs text-slate-400 flex-1 flex flex-col items-center justify-center gap-2">
                <Users className="w-7 h-7 text-slate-500" />
                <p>Yazışmaq üçün istifadəçi seçin və ya yeni Qrup Söhbəti yaradın.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
