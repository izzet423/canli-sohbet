import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Eye,
  FlipHorizontal2,
  Gift,
  Heart,
  MessageCircle,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GIFT_CATALOG } from '../data/mockData';
import { playGiftSound } from '../lib/giftAudio';
import { sanitizeUserText } from '../lib/securityShield';
import { STUDIO_FILTERS, getStudioFilterCss } from '../lib/studioPresets';
import { supabase } from '../lib/supabase';
import {
  cleanZegoRoomId,
  isZegoCloudConfigured,
  resolveZegoCredentials,
} from '../lib/zegocloud';
import type {
  GiftDefinition,
  GiftLogItem,
  GiftType,
  LiveRoom,
  StudioFilterId,
  UserProfile,
  ZegoCloudConfig,
} from '../types/pultok';
import {
  ZegoGiftBurstOverlay,
  ZegoGiftDrawerModal,
  ZegoWalletHeaderPill,
  parseZegoGiftCommand,
  serializeZegoGiftCommand,
  type ZegoGiftEvent,
  type ZegoRoomGiftItem,
} from './ZegoGiftSystem';
import { ZegoRoomContainer } from './ZegoRoomContainer';

interface LiveStreamModalProps {
  room: LiveRoom;
  profile: UserProfile;
  giftLogs?: GiftLogItem[];
  zegoConfig: ZegoCloudConfig;
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
  onSendRoomMessage: (roomId: string, text: string) => boolean | void;
  onSendRoomGift: (
    roomId: string,
    recipientId: string,
    recipientName: string,
    giftId: GiftType
  ) => { ok: boolean; message: string };
  onPreviewGift: (gift: GiftDefinition, creatorName: string) => void;
  onOpenUserProfile?: (userOrPartial: Partial<UserProfile> & { id?: string; username?: string; fullName?: string; avatarUrl?: string }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onClose: (endedByHost?: boolean) => void;
}

interface FloatingHeart {
  id: string;
  color: string;
  offsetRight: number;
}

interface LiveFeedItem {
  id: string;
  senderUsername: string;
  senderName: string;
  text: string;
  kind: 'join' | 'vip_join' | 'chat' | 'gift';
  giftEmoji?: string;
}

interface DonorSummary {
  username: string;
  fullName: string;
  totalCoins: number;
}

const QUICK_LIVE_GIFT_IDS = ['flower', 'gold_heart', 'crown', 'supercar', 'flame_rocket'] as const;

const HEART_COLORS = [
  'text-rose-500 fill-rose-500',
  'text-amber-400 fill-amber-400',
  'text-cyan-400 fill-cyan-400',
  'text-pink-400 fill-pink-400',
  'text-emerald-400 fill-emerald-400',
];

export const LiveStreamModal: React.FC<LiveStreamModalProps> = ({
  room,
  profile,
  giftLogs = [],
  zegoConfig,
  giftSoundEnabled,
  onToggleGiftSound: _onToggleGiftSound,
  onSendRoomMessage,
  onSendRoomGift,
  onPreviewGift: _onPreviewGift,
  onOpenUserProfile,
  onNotify,
  onClose,
}) => {
  const isHost = room.ownerId === profile.id;
  const zegoCreds = useMemo(() => resolveZegoCredentials(zegoConfig), [zegoConfig]);
  const zegoEnabled = useMemo(() => isZegoCloudConfigured(zegoConfig), [zegoConfig]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const localMediaStreamRef = useRef<MediaStream | null>(null);
  const zegoLeaveRef = useRef<(() => void) | null>(null);
  const zegoMicControlRef = useRef<((open: boolean) => void) | null>(null);
  const zegoCamControlRef = useRef<((open: boolean) => void) | null>(null);
  const zegoCommandRef = useRef<((command: string) => Promise<boolean>) | null>(null);
  const seenGiftIdsRef = useRef<Set<string>>(new Set());
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const realtimeChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState<boolean>(room.initialMirrored ?? true);
  const [filterId, setFilterId] = useState<StudioFilterId>(room.initialFilterId ?? 'natural');
  const [lightBoost, setLightBoost] = useState<boolean>(room.initialLightBoost ?? false);
  const [micMuted, setMicMuted] = useState(false);
  const [zegoMicOn, setZegoMicOn] = useState(true);
  const [zegoCamOn, setZegoCamOn] = useState(true);
  const [viewerMuted, setViewerMuted] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [zegoConnected, setZegoConnected] = useState(false);
  const [zegoStatusText, setZegoStatusText] = useState<string>('');
  const [viewerCount, setViewerCount] = useState<number>(Math.max(1, room.participantCount || 1));
  const [heartCount, setHeartCount] = useState<number>(0);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const [liveFeed, setLiveFeed] = useState<LiveFeedItem[]>(() => {
    const initial: LiveFeedItem[] = room.messages.slice(-20).map((m) => ({
      id: m.id,
      senderUsername: m.senderUsername,
      senderName: m.senderName,
      text: m.text,
      kind: m.type === 'gift' ? 'gift' : m.type === 'system' ? 'join' : 'chat',
      giftEmoji: m.giftEmoji,
    }));
    return initial;
  });
  const [commentDraft, setCommentDraft] = useState('');
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(false);
  const [unreadFeedCount, setUnreadFeedCount] = useState(0);
  const seenFeedLenRef = useRef<number>(liveFeed.length);
  const [roomCoins, setRoomCoins] = useState<number>(() =>
    typeof profile.coins === 'number' && profile.coins >= 1000 ? profile.coins : 1000
  );
  const [hostDiamonds, setHostDiamonds] = useState<number>(() => room.hostCoinsEarned || 0);
  const [isZegoGiftDrawerOpen, setIsZegoGiftDrawerOpen] = useState(false);
  const [activeGiftOverlay, setActiveGiftOverlay] = useState<ZegoGiftEvent | null>(null);
  const [vipEntranceBanner, setVipEntranceBanner] = useState<{
    username: string;
    fullName: string;
    isTopDonor?: boolean;
  } | null>(null);
  const [liveDonorExtras, setLiveDonorExtras] = useState<Record<string, DonorSummary>>({});

  const quickGifts = useMemo(
    () =>
      QUICK_LIVE_GIFT_IDS.map((id) => GIFT_CATALOG.find((g) => g.id === id)).filter(
        (g): g is GiftDefinition => Boolean(g)
      ),
    []
  );

  const topDonors = useMemo(() => {
    const map = new Map<string, DonorSummary>();
    for (const log of giftLogs) {
      if (log.postId !== room.id) continue;
      const key = log.senderName.trim().toLowerCase();
      const existing = map.get(key);
      map.set(key, {
        username: existing?.username || log.senderName.toLowerCase().replace(/\s+/g, '_'),
        fullName: log.senderName,
        totalCoins: (existing?.totalCoins || 0) + log.coins,
      });
    }
    for (const extra of Object.values(liveDonorExtras)) {
      const key = extra.username.trim().toLowerCase();
      const existing = map.get(key);
      if (existing) {
        map.set(key, {
          ...existing,
          username: extra.username,
          totalCoins: Math.max(existing.totalCoins, extra.totalCoins),
        });
      } else {
        map.set(key, extra);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.totalCoins - a.totalCoins)
      .slice(0, 3);
  }, [giftLogs, liveDonorExtras, room.id]);

  const topDonorRankByUsername = useMemo(() => {
    const rankMap: Record<string, number> = {};
    topDonors.forEach((d, idx) => {
      rankMap[d.username.toLowerCase()] = idx + 1;
      rankMap[d.fullName.toLowerCase()] = idx + 1;
    });
    return rankMap;
  }, [topDonors]);

  const triggerVipEntrance = useCallback(
    (username: string, fullName: string, isTopDonor = false) => {
      setVipEntranceBanner({ username, fullName, isTopDonor });
      window.setTimeout(() => {
        setVipEntranceBanner((cur) => (cur?.username === username ? null : cur));
      }, 4200);
    },
    []
  );

  const recordDonorCoins = useCallback(
    (username: string, fullName: string, coins: number) => {
      if (!coins || coins <= 0) return;
      const key = username.trim().toLowerCase();
      setLiveDonorExtras((prev) => {
        const current = prev[key];
        return {
          ...prev,
          [key]: {
            username,
            fullName,
            totalCoins: (current?.totalCoins || 0) + coins,
          },
        };
      });
    },
    []
  );

  const appendFeedItem = useCallback((item: LiveFeedItem) => {
    const safeItem: LiveFeedItem = {
      ...item,
      senderUsername: sanitizeUserText(item.senderUsername || '') || 'user',
      senderName: sanitizeUserText(item.senderName || '') || 'İstifadəçi',
      text: sanitizeUserText(item.text || ''),
    };
    if (!safeItem.text) return;
    setLiveFeed((prev) => {
      if (prev.some((existing) => existing.id === safeItem.id)) return prev;
      return [...prev.slice(-60), safeItem];
    });
  }, []);

  const spawnFloatingHeart = useCallback((count = 1) => {
    const items: FloatingHeart[] = Array.from({ length: count }, (_, idx) => ({
      id: `heart-${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${idx}`,
      color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      offsetRight: Math.floor(Math.random() * 28),
    }));
    setFloatingHearts((prev) => [...prev.slice(-24), ...items]);
    window.setTimeout(() => {
      const ids = new Set(items.map((h) => h.id));
      setFloatingHearts((prev) => prev.filter((h) => !ids.has(h.id)));
    }, 2300);
  }, []);

  // Auto-scroll live chat & track unread count when chat drawer is closed
  useEffect(() => {
    if (isChatDrawerOpen) {
      seenFeedLenRef.current = liveFeed.length;
      setUnreadFeedCount(0);
      const el = chatScrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    } else if (liveFeed.length > seenFeedLenRef.current) {
      setUnreadFeedCount((prev) => prev + (liveFeed.length - seenFeedLenRef.current));
      seenFeedLenRef.current = liveFeed.length;
    }
  }, [liveFeed.length, isChatDrawerOpen]);

  // 1. Local WebRTC Camera Fallback ONLY when ZEGOCLOUD is disabled/unconfigured
  const startLocalCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      if (!isHost || zegoEnabled) return null;
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Bu brauzer kamera və mikrofon yayımını (WebRTC) dəstəkləmir.');
        return null;
      }

      try {
        const previous = localMediaStreamRef.current;
        if (previous) {
          previous.getTracks().forEach((t) => t.stop());
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1080 },
            height: { ideal: 1920 },
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        });

        stream.getAudioTracks().forEach((t) => {
          t.enabled = !micMuted;
        });

        localMediaStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
        return stream;
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Kamera və mikrofon icazəsi verilmədi. Zəhmət olmasa brauzer icazəsini açın.'
            : 'Kamera və ya mikrofon cihazı tapılmadı / istifadədədir.';
        setCameraError(msg);
        setCameraReady(false);
        return null;
      }
    },
    [isHost, micMuted, zegoEnabled]
  );

  // Initialize local camera fallback ONLY when ZEGOCLOUD is disabled
  useEffect(() => {
    if (!isHost || zegoEnabled) return;
    startLocalCamera(facingMode);

    return () => {
      if (localMediaStreamRef.current) {
        localMediaStreamRef.current.getTracks().forEach((t) => t.stop());
        localMediaStreamRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, zegoEnabled]);

  // 2. Supabase Realtime Room Channel (Join alerts, Comments, Hearts, Gifts, Presence)
  useEffect(() => {
    const channelName = `pultok_live_room_${cleanZegoRoomId(room.id)}`;
    const channel = supabase.channel(channelName, {
      config: {
        presence: { key: profile.id },
        broadcast: { self: false },
      },
    });

    realtimeChannelRef.current = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        const onlineKeys = Object.keys(state);
        if (onlineKeys.length > 0) {
          setViewerCount((prev) => Math.max(onlineKeys.length, prev > 1 && zegoConnected ? prev : onlineKeys.length));
        }
      })
      .on('broadcast', { event: 'live_event' }, ({ payload }) => {
        if (!payload) return;
        if (payload.type === 'comment') {
          appendFeedItem({
            id: payload.id || `c-${Date.now()}`,
            senderUsername: payload.senderUsername,
            senderName: payload.senderName,
            text: payload.text,
            kind: 'chat',
          });
        } else if (payload.type === 'join') {
          const isVipViewer = Boolean(payload.isVip);
          appendFeedItem({
            id: payload.id || `j-${Date.now()}`,
            senderUsername: payload.senderUsername,
            senderName: payload.senderName,
            text: isVipViewer
              ? `VIP İzləyici qoşuldu: @${payload.senderUsername}`
              : `@${payload.senderUsername} qoşuldu`,
            kind: isVipViewer ? 'vip_join' : 'join',
          });
          if (isVipViewer) {
            triggerVipEntrance(
              String(payload.senderUsername || 'vip'),
              String(payload.senderName || 'VIP İzləyici'),
              Boolean(payload.isTopDonor)
            );
          }
        } else if (payload.type === 'gift') {
          const giftCost = Number(payload.giftCost || 0);
          if (giftCost > 0 && payload.senderUsername) {
            recordDonorCoins(
              String(payload.senderUsername),
              String(payload.senderName || payload.senderUsername),
              giftCost
            );
          }
          if (payload.zegoGiftEvent) {
            triggerGiftCelebration(payload.zegoGiftEvent as ZegoGiftEvent);
          }
          appendFeedItem({
            id: payload.id || `g-${Date.now()}`,
            senderUsername: payload.senderUsername,
            senderName: payload.senderName,
            text: payload.text,
            kind: 'gift',
            giftEmoji: payload.giftEmoji,
          });
          spawnFloatingHeart(3);
        } else if (payload.type === 'heart') {
          setHeartCount((c) => c + 1);
          spawnFloatingHeart(1);
        } else if (payload.type === 'end_stream' && !isHost) {
          onNotify('Yayımçı canlı yayımı bitirdi.', 'success');
          onClose(false);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: profile.id,
            username: profile.username,
            full_name: profile.fullName,
            is_vip: profile.isVip,
          });

          const joinId = `join-${profile.id}-${Date.now()}`;
          const isVipOrTop =
            profile.isVip || Boolean(topDonorRankByUsername[profile.username.toLowerCase()]);
          const joinText = isVipOrTop
            ? `VIP İzləyici qoşuldu: @${profile.username}`
            : `@${profile.username} qoşuldu`;
          appendFeedItem({
            id: joinId,
            senderUsername: profile.username,
            senderName: profile.fullName,
            text: joinText,
            kind: isVipOrTop ? 'vip_join' : 'join',
          });
          if (isVipOrTop && !isHost) {
            triggerVipEntrance(profile.username, profile.fullName, false);
          }

          await channel.send({
            type: 'broadcast',
            event: 'live_event',
            payload: {
              type: 'join',
              id: joinId,
              senderUsername: profile.username,
              senderName: profile.fullName,
              isVip: isVipOrTop,
            },
          });
        }
      });

    return () => {
      realtimeChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [
    appendFeedItem,
    isHost,
    onClose,
    onNotify,
    profile.fullName,
    profile.id,
    profile.isVip,
    profile.username,
    recordDonorCoins,
    room.id,
    spawnFloatingHeart,
    triggerVipEntrance,
    zegoConnected,
  ]);

  // 3. ZEGOCLOUD Callbacks for ZegoRoomContainer (no auto-destroy on re-render!)
  const handleZegoLiveJoined = useCallback(() => {
    setZegoConnected(true);
    setZegoStatusText('Canlı Bağlantı Aktivdir');
    setRemoteVideoReady(true);
    setCameraReady(true);
  }, []);

  const handleZegoLiveLeave = useCallback(() => {
    setZegoConnected(false);
    setRemoteVideoReady(false);
  }, []);

  const handleZegoLiveError = useCallback((msg: string) => {
    setZegoConnected(false);
    setZegoStatusText(msg);
  }, []);

  const triggerGiftCelebration = useCallback(
    (event: ZegoGiftEvent) => {
      if (seenGiftIdsRef.current.has(event.id)) return;
      seenGiftIdsRef.current.add(event.id);
      if (seenGiftIdsRef.current.size > 100) {
        const first = seenGiftIdsRef.current.values().next().value;
        if (first) seenGiftIdsRef.current.delete(first);
      }

      playGiftSound(event.giftCost >= 200 ? 'luxury' : 'daily', giftSoundEnabled);
      setHostDiamonds((prev) => prev + event.giftCost);
      setActiveGiftOverlay(event);
    },
    [giftSoundEnabled]
  );

  const handleZegoInRoomCommand = useCallback(
    (_fromUser: { userID: string; userName?: string }, rawCommand: string) => {
      const parsedGift = parseZegoGiftCommand(rawCommand);
      if (parsedGift) {
        triggerGiftCelebration(parsedGift);
      }
    },
    [triggerGiftCelebration]
  );

  const handleAddTestCoins = useCallback(() => {
    setRoomCoins((prev) => prev + 500);
    onNotify('+500 test sikkəsi balansa əlavə edildi!', 'success');
  }, [onNotify]);

  const handleSendZegoGift = useCallback(
    (gift: ZegoRoomGiftItem) => {
      if (roomCoins < gift.cost) {
        onNotify(
          'Balansınızda kifayət qədər sikkə yoxdur. Yuxarıdakı "+" düyməsi ilə +500 sikkə əlavə edin.',
          'error'
        );
        return;
      }

      setRoomCoins((prev) => Math.max(0, prev - gift.cost));

      if (profile.coins >= gift.cost) {
        onSendRoomGift(room.id, room.ownerId, room.ownerName, gift.id);
      }

      const senderLabel = profile.fullName || profile.username || 'İstifadəçi';
      recordDonorCoins(profile.username, senderLabel, gift.cost);

      const giftEvent: ZegoGiftEvent = {
        __pultokGift: true,
        id: `zg-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        senderName: senderLabel,
        giftId: gift.id,
        giftName: gift.name,
        giftEmoji: gift.emoji,
        giftCost: gift.cost,
      };

      const giftPayload = {
        id: giftEvent.id,
        senderUsername: profile.username,
        senderName: senderLabel,
        text: `${senderLabel} bir ${gift.name} göndərdi! (${gift.emoji} +${gift.cost} Almaz)`,
        kind: 'gift' as const,
        giftEmoji: gift.emoji,
        giftCost: gift.cost,
        zegoGiftEvent: giftEvent,
      };

      appendFeedItem(giftPayload);
      spawnFloatingHeart(4);

      void zegoCommandRef.current?.(serializeZegoGiftCommand(giftEvent));

      if (realtimeChannelRef.current) {
        realtimeChannelRef.current.send({
          type: 'broadcast',
          event: 'live_event',
          payload: { type: 'gift', ...giftPayload },
        });
      }

      triggerGiftCelebration(giftEvent);
      setIsZegoGiftDrawerOpen(false);
    },
    [
      appendFeedItem,
      onNotify,
      onSendRoomGift,
      profile.coins,
      profile.fullName,
      profile.username,
      recordDonorCoins,
      room.id,
      room.ownerId,
      room.ownerName,
      roomCoins,
      spawnFloatingHeart,
      triggerGiftCelebration,
    ]
  );

  // Sync viewer audio mute
  useEffect(() => {
    if (!isHost && videoRef.current) {
      videoRef.current.muted = viewerMuted;
    }
  }, [isHost, viewerMuted]);

  const handleToggleMic = () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);

    if (localMediaStreamRef.current) {
      localMediaStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }
    onNotify(nextMuted ? 'Mikrofon söndürüldü.' : 'Mikrofon açıldı.', 'success');
  };

  const handleFlipCamera = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
    setMirrored(nextMode === 'user');
    await startLocalCamera(nextMode);
    onNotify(
      nextMode === 'environment' ? 'Arxa kamera aktiv edildi.' : 'Ön kamera aktiv edildi.',
      'success'
    );
  };

  const handleCycleFilter = () => {
    const idx = STUDIO_FILTERS.findIndex((f) => f.id === filterId);
    const next = STUDIO_FILTERS[(idx + 1) % STUDIO_FILTERS.length];
    setFilterId(next.id);
    onNotify(`Kamera filtri: ${next.label}`, 'success');
  };

  const handleSendHeart = async () => {
    setHeartCount((c) => c + 1);
    spawnFloatingHeart(2);

    if (realtimeChannelRef.current) {
      realtimeChannelRef.current.send({
        type: 'broadcast',
        event: 'live_event',
        payload: { type: 'heart' },
      });
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentDraft.trim();
    if (!clean) return;

    const allowed = onSendRoomMessage(room.id, clean);
    if (allowed === false) return;
    setCommentDraft('');

    const sanitizedText = sanitizeUserText(clean);
    if (!sanitizedText) return;

    const item: LiveFeedItem = {
      id: `lc-${Date.now()}`,
      senderUsername: profile.username,
      senderName: profile.fullName,
      text: sanitizedText,
      kind: 'chat',
    };
    appendFeedItem(item);

    if (realtimeChannelRef.current) {
      realtimeChannelRef.current.send({
        type: 'broadcast',
        event: 'live_event',
        payload: {
          type: 'comment',
          ...item,
        },
      });
    }
  };

  const handleEndOrLeave = async () => {
    if (isHost && realtimeChannelRef.current) {
      try {
        await realtimeChannelRef.current.send({
          type: 'broadcast',
          event: 'live_event',
          payload: { type: 'end_stream' },
        });
      } catch {
        // Ignore
      }
    }
    zegoLeaveRef.current?.();
    onClose(isHost);
  };

  const showVideoFeed = zegoEnabled
    ? zegoConnected
    : isHost
    ? cameraReady
    : remoteVideoReady;

  const effectiveMicOn = zegoEnabled ? zegoMicOn : !micMuted;
  const effectiveCamOn = zegoEnabled ? zegoCamOn : cameraReady;
  const latestFeedItem = liveFeed[liveFeed.length - 1];

  const handleBottomMicToggle = () => {
    if (zegoEnabled) {
      const next = !zegoMicOn;
      setZegoMicOn(next);
      zegoMicControlRef.current?.(next);
    } else {
      handleToggleMic();
    }
  };

  const handleBottomCamToggle = () => {
    if (zegoEnabled) {
      const next = !zegoCamOn;
      setZegoCamOn(next);
      zegoCamControlRef.current?.(next);
    } else if (isHost) {
      void startLocalCamera(facingMode);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center md:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Canlı Yayım"
    >
      {/* Fullscreen 100dvh Flex Column Container (No Overflow) */}
      <div className="relative w-full h-[100dvh] md:w-[min(96vw,1120px)] md:h-[92dvh] md:rounded-3xl md:border md:border-white/15 overflow-hidden bg-[#0B0F19] shadow-2xl flex flex-col">
        {/* TOP RESPONSIVE HEADER: Broadcaster, CANLI, Viewers, Wallet (Coins + Almaz), Exit */}
        <header className="relative z-20 shrink-0 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 border-b border-white/10 bg-black/70 backdrop-blur-xl space-y-1.5">
          <div className="flex items-center justify-between gap-2 min-w-0">
            {/* Left Broadcaster + CANLI + Viewers */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={() =>
                  onOpenUserProfile?.({
                    id: room.ownerId,
                    fullName: room.ownerName,
                    username: room.ownerUsername,
                    avatarUrl: room.ownerAvatarUrl,
                  })
                }
                className="flex items-center gap-2 rounded-full bg-white/[0.08] hover:bg-white/15 border border-white/15 pl-1 pr-2.5 py-1 min-w-0 max-w-[175px] sm:max-w-xs text-left cursor-pointer transition-colors"
              >
                <img
                  src={room.ownerAvatarUrl || profile.avatarUrl}
                  alt={room.ownerName}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-amber-400/70 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate leading-tight">
                    {room.ownerName}
                  </p>
                  <p className="text-[10px] text-slate-300 truncate leading-tight">
                    {room.title}
                  </p>
                </div>
              </button>

              <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold tracking-wider inline-flex items-center gap-1 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                <span>CANLI</span>
              </span>

              <span className="px-2 py-0.5 rounded-full bg-white/[0.08] border border-white/15 text-white text-[11px] font-mono-num font-semibold inline-flex items-center gap-1 shrink-0">
                <Eye className="w-3 h-3 text-cyan-300" />
                <span>{viewerCount}</span>
              </span>
            </div>

            {/* Right Exit / Close */}
            <div className="flex items-center gap-1.5 shrink-0">
              {isHost && (
                <button
                  type="button"
                  onClick={() => {
                    zegoLeaveRef.current?.();
                    onClose(false);
                  }}
                  title="Otağı bağlamadan müvəqqəti çıx"
                  className="px-2.5 py-1.5 rounded-full bg-white/[0.08] border border-white/15 text-slate-200 hover:text-white text-xs font-semibold cursor-pointer"
                >
                  Çıx
                </button>
              )}
              <button
                type="button"
                onClick={handleEndOrLeave}
                aria-label={isHost ? 'Otağı Bağla' : 'Çıx'}
                className="px-2.5 sm:px-3 py-1.5 rounded-full bg-rose-600/90 border border-rose-400/50 text-white hover:bg-rose-600 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isHost ? 'Otağı Bağla' : 'Çıx'}</span>
              </button>
            </div>
          </div>

          {/* Row 2: Coin Balance + Test +500 + Host Almaz */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <ZegoWalletHeaderPill
              coins={roomCoins}
              hostDiamonds={hostDiamonds}
              isHost={isHost}
              onAddTestCoins={handleAddTestCoins}
            />
            {topDonors.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
                {topDonors.slice(0, 2).map((donor, idx) => (
                  <button
                    key={donor.username}
                    type="button"
                    onClick={() =>
                      onOpenUserProfile?.({
                        fullName: donor.fullName,
                        username: donor.username,
                      })
                    }
                    className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-[10px] font-semibold text-amber-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Crown className="w-2.5 h-2.5 text-amber-300 fill-amber-300" />
                    <span>#{idx + 1}</span>
                    <span className="truncate max-w-[65px]">@{donor.username}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {vipEntranceBanner && (
            <div className="mx-auto w-fit max-w-full rounded-xl bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-slate-950 px-3 py-1.5 shadow flex items-center gap-1.5 animate-vip-ribbon">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[11px] font-extrabold truncate">
                👑 {vipEntranceBanner.fullName || vipEntranceBanner.username} otağa daxil oldu!
              </span>
            </div>
          )}
        </header>

        {/* CENTER VIDEO STAGE (flex-1 min-h-0 so it fills available height cleanly above bottom bar) */}
        <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#070B16]">
          {zegoEnabled ? (
            <ZegoRoomContainer
              roomID={cleanZegoRoomId(room.id, 'pultok1')}
              userID={profile.id}
              userName={profile.fullName || profile.username || 'Istifadeci'}
              isVideo={room.roomType === 'video' || isHost}
              scenarioMode="live_room"
              role="host"
              micOnWhenJoining={true}
              appID={zegoCreds.appId}
              serverSecret={zegoCreds.serverSecret}
              showHangUpButton={false}
              leaveControlRef={zegoLeaveRef}
              micControlRef={zegoMicControlRef}
              camControlRef={zegoCamControlRef}
              commandControlRef={zegoCommandRef}
              onInRoomCommand={handleZegoInRoomCommand}
              onJoined={handleZegoLiveJoined}
              onLeave={handleZegoLiveLeave}
              onError={handleZegoLiveError}
              suppressErrorAlert={true}
              className="w-full h-full relative overflow-hidden"
            />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted={isHost || viewerMuted}
              style={isHost ? { filter: getStudioFilterCss(filterId, lightBoost) } : undefined}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                showVideoFeed ? 'opacity-100' : 'opacity-0'
              } ${isHost && mirrored ? 'scale-x-[-1]' : ''}`}
            />
          )}

          {!showVideoFeed && (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0B0F19] via-[#171E35] to-[#0B0F19] flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full p-[3px] bg-gradient-to-tr from-rose-500 via-amber-400 to-cyan-400 animate-pulse">
                  <img
                    src={room.ownerAvatarUrl || profile.avatarUrl}
                    alt={room.ownerName}
                    className="w-full h-full rounded-full object-cover border-2 border-[#0B0F19]"
                  />
                </div>
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold tracking-wider shadow">
                  CANLI
                </span>
              </div>
              {isHost ? (
                <div className="space-y-3 max-w-xs">
                  <p className="text-sm font-semibold text-white">
                    {cameraError || 'Kamera və mikrofon açılır...'}
                  </p>
                  {cameraError && (
                    <button
                      type="button"
                      onClick={() => startLocalCamera(facingMode)}
                      className="pointer-events-auto px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Kameranı Yenidən Aç</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-1 max-w-xs">
                  <p className="font-display text-base font-bold text-white">{room.title}</p>
                  <p className="text-xs text-slate-300">
                    {zegoEnabled
                      ? zegoStatusText || 'Yayımçının video axınına qoşulur...'
                      : `${room.ownerName} canlı yayım otağındadır.`}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Fallback non-Zego camera tools when Zego disabled */}
          {!zegoEnabled && (
            <div className="absolute right-3 bottom-4 flex flex-col items-center gap-2.5 z-20">
              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    className="w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Kameranı Çevir"
                  >
                    <SwitchCamera className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMirrored((m) => !m)}
                    className="w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Güzgü Effekti"
                  >
                    <FlipHorizontal2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCycleFilter}
                    className="w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Kamera Filtri"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightBoost((l) => !l)}
                    className="w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    aria-label="İşıq"
                  >
                    <Sun className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setViewerMuted((v) => !v)}
                  className="w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Səsi aç/bağla"
                >
                  {viewerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
            </div>
          )}

          {/* Floating Animated Hearts */}
          <div className="pointer-events-none absolute right-4 bottom-4 w-16 h-56 z-10 overflow-visible">
            {floatingHearts.map((heart) => (
              <div
                key={heart.id}
                style={{ right: `${heart.offsetRight}px` }}
                className="absolute bottom-0 animate-live-heart"
              >
                <Heart className={`w-7 h-7 drop-shadow-lg ${heart.color}`} />
              </div>
            ))}
          </div>

          {/* Unobtrusive latest comment preview pill (tap to open Chat Drawer) */}
          {latestFeedItem && !isChatDrawerOpen && (
            <button
              type="button"
              onClick={() => setIsChatDrawerOpen(true)}
              className="absolute left-3 bottom-3 z-20 max-w-[78%] sm:max-w-sm rounded-full border border-white/15 bg-black/65 backdrop-blur-md px-3 py-1.5 text-left text-[11px] text-slate-100 flex items-center gap-1.5 shadow-lg cursor-pointer hover:bg-black/80"
            >
              <MessageCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                <strong className="text-amber-300 mr-1">@{latestFeedItem.senderUsername}:</strong>
                {latestFeedItem.text}
              </span>
            </button>
          )}
        </div>

        {/* MOBILE-FIRST SAFE-AREA BOTTOM ACTION BAR (Mikrofon, Kamera, Çat, Bəyən, Hədiyyə) */}
        <footer className="relative z-30 shrink-0 w-full px-2.5 sm:px-5 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-black/85 backdrop-blur-2xl">
          <div className="grid grid-cols-5 sm:flex sm:items-center sm:justify-center gap-1.5 sm:gap-3 max-w-2xl mx-auto">
            <button
              type="button"
              onClick={handleBottomMicToggle}
              aria-label={effectiveMicOn ? 'Mikrofonu söndür' : 'Mikrofonu aç'}
              className={`min-h-[46px] px-2 sm:px-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95 ${
                effectiveMicOn
                  ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                  : 'border-rose-400/60 bg-rose-600/80 text-white'
              }`}
            >
              {effectiveMicOn ? <Mic className="w-4 h-4 shrink-0" /> : <MicOff className="w-4 h-4 shrink-0" />}
              <span className="text-[10px] sm:text-xs font-bold leading-none">
                {effectiveMicOn ? 'Mikrofon' : 'Səssiz'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBottomCamToggle}
              aria-label={effectiveCamOn ? 'Kameranı söndür' : 'Kameranı aç'}
              className={`min-h-[46px] px-2 sm:px-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95 ${
                effectiveCamOn
                  ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/15 bg-white/[0.08] text-slate-300'
              }`}
            >
              {effectiveCamOn ? <Video className="w-4 h-4 shrink-0" /> : <VideoOff className="w-4 h-4 shrink-0" />}
              <span className="text-[10px] sm:text-xs font-bold leading-none">Kamera</span>
            </button>

            <button
              type="button"
              onClick={() => setIsChatDrawerOpen(true)}
              aria-label="Canlı Çatı Aç"
              className="relative min-h-[46px] px-2 sm:px-4 rounded-2xl border border-white/15 bg-white/[0.08] text-slate-100 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95"
            >
              <MessageCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="text-[10px] sm:text-xs font-bold leading-none">Çat</span>
              {unreadFeedCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
                  {unreadFeedCount > 9 ? '9+' : unreadFeedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleSendHeart}
              aria-label="Bəyən"
              className="min-h-[46px] px-2 sm:px-4 rounded-2xl border border-rose-400/40 bg-rose-500/15 text-rose-300 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-90"
            >
              <Heart className="w-4 h-4 fill-current shrink-0" />
              <span className="font-mono-num text-[10px] sm:text-xs font-bold leading-none">
                {heartCount > 0 ? heartCount : 'Bəyən'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsZegoGiftDrawerOpen(true)}
              aria-label="Hədiyyə Göndər"
              className="min-h-[46px] px-2 sm:px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95 shadow-[0_0_20px_rgba(251,191,36,0.45)]"
            >
              <Gift className="w-4 h-4 shrink-0 stroke-[2.3]" />
              <span className="text-[10px] sm:text-xs font-extrabold leading-none">Hədiyyə</span>
            </button>
          </div>
        </footer>
      </div>

      {/* TOGGLEABLE MOBILE-FIRST LIVE CHAT DRAWER / SIDEBAR */}
      {isChatDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-stretch sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Canlı Yayım Çatı"
          onClick={() => setIsChatDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[400px] h-[74dvh] sm:h-full rounded-t-3xl sm:rounded-none sm:border-l border-t sm:border-t-0 border-white/15 bg-[#0B1020]/96 backdrop-blur-2xl flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mt-2.5 sm:hidden shrink-0" />

            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-amber-300" />
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  Canlı Şərhlər
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsChatDrawerOpen(false)}
                aria-label="Çatı bağla"
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={chatScrollRef}
              className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2 no-scrollbar"
            >
              {liveFeed.map((item) => {
                const donorRank =
                  topDonorRankByUsername[item.senderUsername.toLowerCase()] ||
                  topDonorRankByUsername[item.senderName.toLowerCase()];

                if (item.kind === 'vip_join') {
                  return (
                    <div
                      key={item.id}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500/40 to-yellow-400/25 border border-amber-300/60 px-3 py-1 text-xs font-bold text-amber-100"
                    >
                      <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-300 shrink-0" />
                      <span className="truncate">{item.text}</span>
                    </div>
                  );
                }

                if (item.kind === 'join') {
                  return (
                    <div
                      key={item.id}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/25 px-3 py-1 text-xs font-medium text-cyan-200"
                    >
                      <span className="truncate">{item.text}</span>
                    </div>
                  );
                }

                if (item.kind === 'gift') {
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-gradient-to-r from-amber-500/35 to-rose-500/30 border border-amber-400/45 px-3 py-1.5 text-xs font-semibold text-amber-100 flex items-center gap-1.5"
                    >
                      <span className="text-base shrink-0">{item.giftEmoji || '🎁'}</span>
                      <span className="break-words">{item.text}</span>
                    </div>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white/[0.06] border border-white/10 px-3 py-1.5 text-xs sm:text-sm text-white break-words"
                  >
                    {donorRank && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 mr-1.5 rounded-md bg-amber-400/25 border border-amber-400/50 text-[10px] font-extrabold text-amber-300 align-middle">
                        <Crown className="w-2.5 h-2.5 fill-amber-300" />
                        <span>#{donorRank}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onOpenUserProfile?.({
                          fullName: item.senderName,
                          username: item.senderUsername,
                        })
                      }
                      className="font-bold text-amber-300 hover:underline mr-1.5 cursor-pointer"
                    >
                      @{item.senderUsername}
                    </button>
                    <span className="text-slate-100">{item.text}</span>
                  </div>
                );
              })}
            </div>

            {/* Quick Gift Strip inside Chat Drawer */}
            <div className="px-3 py-2 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickGifts.map((gift) => (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => {
                    if (roomCoins < gift.cost) {
                      onNotify(
                        'Balansınızda kifayət qədər sikkə yoxdur. Yuxarıdakı "+" düyməsi ilə +500 sikkə əlavə edin.',
                        'error'
                      );
                      return;
                    }
                    setRoomCoins((prev) => Math.max(0, prev - gift.cost));
                    if (profile.coins >= gift.cost) {
                      onSendRoomGift(room.id, room.ownerId, room.ownerName, gift.id);
                    }
                    const senderLabel = profile.fullName || profile.username || 'İstifadəçi';
                    recordDonorCoins(profile.username, senderLabel, gift.cost);
                    const mappedGiftId: ZegoRoomGiftItem['id'] =
                      gift.id === 'flower' ||
                      gift.id === 'heart' ||
                      gift.id === 'crown' ||
                      gift.id === 'supercar'
                        ? gift.id
                        : 'heart';
                    const giftEvent: ZegoGiftEvent = {
                      __pultokGift: true,
                      id: `lgift-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
                      senderName: senderLabel,
                      giftId: mappedGiftId,
                      giftName: gift.name,
                      giftEmoji: gift.emoji,
                      giftCost: gift.cost,
                    };
                    const giftPayload = {
                      id: giftEvent.id,
                      senderUsername: profile.username,
                      senderName: senderLabel,
                      text: `${senderLabel} bir ${gift.name} göndərdi! (${gift.emoji} +${gift.cost} Almaz)`,
                      kind: 'gift' as const,
                      giftEmoji: gift.emoji,
                      giftCost: gift.cost,
                      zegoGiftEvent: giftEvent,
                    };
                    appendFeedItem(giftPayload);
                    spawnFloatingHeart(4);
                    void zegoCommandRef.current?.(serializeZegoGiftCommand(giftEvent));
                    triggerGiftCelebration(giftEvent);
                    if (realtimeChannelRef.current) {
                      realtimeChannelRef.current.send({
                        type: 'broadcast',
                        event: 'live_event',
                        payload: { type: 'gift', ...giftPayload },
                      });
                    }
                  }}
                  className="shrink-0 px-2.5 py-1 rounded-full bg-white/[0.08] border border-amber-400/35 hover:border-amber-300 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{gift.emoji}</span>
                  <span>{gift.name}</span>
                  <span className="font-mono-num text-amber-300 font-bold">{gift.cost}</span>
                </button>
              ))}
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-black/60 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Şərh yaz..."
                className="flex-1 min-w-0 h-11 rounded-full border border-white/20 bg-white/[0.08] px-4 text-xs sm:text-sm text-white placeholder:text-slate-300/75 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentDraft.trim()}
                aria-label="Şərhi göndər"
                className="w-11 h-11 rounded-full bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-45 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 4-Gift Live Room Mobile Bottom Sheet Drawer */}
      <ZegoGiftDrawerModal
        isOpen={isZegoGiftDrawerOpen}
        coins={roomCoins}
        onAddTestCoins={handleAddTestCoins}
        onSendGift={handleSendZegoGift}
        onClose={() => setIsZegoGiftDrawerOpen(false)}
      />

      {/* Real-Time Gift Burst Celebration Overlay */}
      <ZegoGiftBurstOverlay giftEvent={activeGiftOverlay} />
    </div>
  );
};
