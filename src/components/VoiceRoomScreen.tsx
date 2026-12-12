import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Coins,
  Crown,
  Gift,
  Mic,
  MicOff,
  Palette,
  Plus,
  Send,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import { useZegoVoiceRoom } from '../hooks/useZegoVoiceRoom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchRoomMessages,
  fetchRoomSeats,
  mapRoomMessageFromRow,
  syncInsertRoomMessage,
  type RoomSeatRow,
} from '../lib/supabaseSync';
import { cleanZegoUserId } from '../lib/zegocloud';
import type {
  GiftDefinition,
  PkBattleState,
  RoomChatMessage,
  UserProfile,
  VoiceRoom,
  VoiceRoomTheme,
} from '../types/pultok';
import { GiftDrawerSheet, type GiftRecipientOption } from './GiftDrawerSheet';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';

const LUXURY_THEMES: Record<
  VoiceRoomTheme,
  {
    label: string;
    bgGradient: string;
    glassCard: string;
    badge: string;
    glow: string;
  }
> = {
  gold_palace: {
    label: 'Qızıl Saray',
    bgGradient: 'from-[#281337]/92 via-[#180C29]/90 to-[#0B0714]/96',
    glassCard: 'bg-amber-950/25 border-amber-400/25 backdrop-blur-xl',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-400/45',
    glow: 'from-amber-500/20 via-purple-600/15 to-transparent',
  },
  neon_night: {
    label: 'Neon Gecə',
    bgGradient: 'from-[#101038]/92 via-[#0A132F]/90 to-[#070914]/96',
    glassCard: 'bg-indigo-950/30 border-fuchsia-400/25 backdrop-blur-xl',
    badge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/45',
    glow: 'from-cyan-500/20 via-fuchsia-600/15 to-transparent',
  },
  royal_hall: {
    label: 'Kral Otağı',
    bgGradient: 'from-[#2C0E24]/92 via-[#1A091E]/90 to-[#0C0612]/96',
    glassCard: 'bg-rose-950/25 border-rose-300/25 backdrop-blur-xl',
    badge: 'bg-rose-500/20 text-amber-200 border-rose-400/45',
    glow: 'from-rose-500/20 via-amber-500/15 to-transparent',
  },
};

const PK_DURATION_SEC = 180; // 3 minutes
const CHEST_DURATION_SEC = 180; // 3 minutes -> +20 free coins

interface VoiceRoomScreenProps {
  room: VoiceRoom;
  currentUser: UserProfile;
  giftCatalog?: GiftDefinition[];
  onExit: () => void;
  onSyncRoomSeats?: (roomId: string, rows: RoomSeatRow[]) => void;
  onSitInSeat: (roomId: string, seatNumber: number) => void;
  onLeaveSeat: (roomId: string) => void;
  onToggleSeatMute: (roomId: string) => void;
  onToggleSeatCamera?: (roomId: string, isCameraOn: boolean) => void;
  onSendMessage: (roomId: string, text: string) => boolean | void;
  onSendGift: (
    roomId: string,
    gift: GiftDefinition,
    recipientOverride?: { userId?: string; userName: string }
  ) => boolean | Promise<boolean>;
  onClaimTreasureChest?: () => void;
  onOpenPublicProfile?: (userId: string, fallbackName?: string) => void;
  onRemoteGiftReceived?: (payload: {
    id: string;
    senderName: string;
    giftEmoji?: string;
    text: string;
  }) => void;
  onOpenWallet: () => void;
}

export const VoiceRoomScreen: React.FC<VoiceRoomScreenProps> = ({
  room,
  currentUser,
  giftCatalog,
  onExit,
  onSyncRoomSeats,
  onSitInSeat,
  onLeaveSeat,
  onToggleSeatMute,
  onToggleSeatCamera,
  onSendMessage,
  onSendGift,
  onClaimTreasureChest,
  onOpenPublicProfile,
  onRemoteGiftReceived,
  onOpenWallet,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [dbRoomMessages, setDbRoomMessages] = useState<RoomChatMessage[]>([]);
  const [roomTheme, setRoomTheme] = useState<VoiceRoomTheme>(
    room.theme || 'gold_palace'
  );
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [pkState, setPkState] = useState<PkBattleState | null>(
    room.pkState || null
  );
  const [pkNowMs, setPkNowMs] = useState(() => Date.now());
  const [pkWinnerBanner, setPkWinnerBanner] = useState<{
    winnerName: string;
    winnerSide: 'red' | 'blue' | 'draw';
    seat1Score: number;
    seat2Score: number;
  } | null>(null);
  const [selectedGiftTargetId, setSelectedGiftTargetId] = useState<string>('host');

  // Treasure Chest (+20 coins after 3 minutes in room)
  const [chestSeconds, setChestSeconds] = useState(0);
  const [chestJustClaimed, setChestJustClaimed] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const safeSeats = Array.isArray(room?.seats) ? room.seats : [];
  const mySeat = safeSeats.find((s) => s.occupantId === currentUser.id) || null;
  const isSeated = Boolean(mySeat);
  const isMicActive = Boolean(mySeat && !mySeat.isMuted);

  const seat1 = safeSeats[0];
  const seat2 = safeSeats[1];

  // Background ZEGOCLOUD audio/video bridge
  const {
    localCameraStream,
    isSimulatedCam,
    remoteStreamsByUserId,
    remoteAudioStreams,
    zegoStatus,
  } = useZegoVoiceRoom({
    roomId: room.id,
    userId: currentUser.id,
    userName: currentUser.fullName,
    isSeated,
    isMicActive,
    isCameraOn,
  });

  useEffect(() => {
    if (!isSeated && isCameraOn) {
      setIsCameraOn(false);
    }
  }, [isSeated, isCameraOn]);

  // 1-second timer for Treasure Chest & PK Countdown
  useEffect(() => {
    const interval = window.setInterval(() => {
      setPkNowMs(Date.now());
      setChestSeconds((prev) => (prev < CHEST_DURATION_SEC ? prev + 1 : prev));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const pkRemainingSec = useMemo(() => {
    if (!pkState?.active) return 0;
    const elapsed = Math.floor((pkNowMs - pkState.startedAtMs) / 1000);
    return Math.max(0, pkState.durationSec - elapsed);
  }, [pkState, pkNowMs]);

  useEffect(() => {
    if (!pkState?.active || pkRemainingSec > 0) return;
    const s1 = pkState.seat1Score;
    const s2 = pkState.seat2Score;
    const seat1Label = seat1?.occupantName || '1-ci Yer (Qırmızı)';
    const seat2Label = seat2?.occupantName || '2-ci Yer (Mavi)';
    const winnerSide: 'red' | 'blue' | 'draw' =
      s1 > s2 ? 'red' : s2 > s1 ? 'blue' : 'draw';
    const winnerName =
      winnerSide === 'red'
        ? seat1Label
        : winnerSide === 'blue'
        ? seat2Label
        : 'Bərabərlik!';

    setPkState((prev) =>
      prev
        ? {
            ...prev,
            active: false,
            winnerSide,
            winnerName,
            endedAtMs: Date.now(),
          }
        : null
    );
    setPkWinnerBanner({
      winnerName,
      winnerSide,
      seat1Score: s1,
      seat2Score: s2,
    });
    const hideTimer = window.setTimeout(() => {
      setPkWinnerBanner(null);
    }, 6000);
    return () => window.clearTimeout(hideTimer);
  }, [pkState, pkRemainingSec, seat1?.occupantName, seat2?.occupantName]);

  const onSyncRoomSeatsRef = useRef(onSyncRoomSeats);
  onSyncRoomSeatsRef.current = onSyncRoomSeats;
  const onRemoteGiftReceivedRef = useRef(onRemoteGiftReceived);
  onRemoteGiftReceivedRef.current = onRemoteGiftReceived;
  const seenGiftIdsRef = useRef<Set<string>>(new Set());
  const processedControlIdsRef = useRef<Set<string>>(new Set());
  const initialMessagesLoadedRef = useRef(false);

  const applyControlProtocolFromMessages = (msgs: RoomChatMessage[]) => {
    for (const m of msgs) {
      if (!m?.id || !m.text) continue;
      if (m.text.startsWith('__PK_START__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        const parts = m.text.split(':');
        const startedAtMs = Number(parts[1]) || Date.now();
        if (Date.now() - startedAtMs < PK_DURATION_SEC * 1000) {
          setPkState({
            active: true,
            startedAtMs,
            durationSec: PK_DURATION_SEC,
            seat1Score: 0,
            seat2Score: 0,
          });
        }
      } else if (m.text.startsWith('__PK_SCORE__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        const parts = m.text.split(':');
        const side = parts[1];
        const pts = Number(parts[2]) || 0;
        if (pts > 0) {
          setPkState((prev) => {
            if (!prev || !prev.active) return prev;
            return side === 'red'
              ? { ...prev, seat1Score: prev.seat1Score + pts }
              : { ...prev, seat2Score: prev.seat2Score + pts };
          });
        }
      } else if (m.text.startsWith('__THEME__:')) {
        const t = m.text.replace('__THEME__:', '').trim() as VoiceRoomTheme;
        if (t === 'gold_palace' || t === 'neon_night' || t === 'royal_hall') {
          setRoomTheme(t);
        }
      }
    }
  };

  // Load room_seats and room_messages from Supabase and subscribe to Realtime updates
  useEffect(() => {
    seenGiftIdsRef.current = new Set();
    processedControlIdsRef.current = new Set();
    initialMessagesLoadedRef.current = false;

    if (!isSupabaseConfigured || !supabase) {
      setDbRoomMessages([]);
      return;
    }
    const client = supabase;
    let active = true;

    const refreshSeats = async () => {
      const seatRows = await fetchRoomSeats(room.id);
      if (active) {
        onSyncRoomSeatsRef.current?.(room.id, seatRows);
      }
    };

    const syncMessages = async () => {
      const rows = await fetchRoomMessages(room.id);
      if (!active || !Array.isArray(rows)) return;
      applyControlProtocolFromMessages(rows);
      if (!initialMessagesLoadedRef.current) {
        rows.forEach((m) => {
          if (m?.id) seenGiftIdsRef.current.add(m.id);
        });
        initialMessagesLoadedRef.current = true;
      } else {
        rows.forEach((m) => {
          if (
            m?.id &&
            m.type === 'gift' &&
            !seenGiftIdsRef.current.has(m.id)
          ) {
            seenGiftIdsRef.current.add(m.id);
            if (m.senderName !== currentUser.fullName) {
              onRemoteGiftReceivedRef.current?.({
                id: m.id,
                senderName: m.senderName,
                giftEmoji: m.giftEmoji,
                text: m.text,
              });
            }
          }
        });
      }
      if (rows.length === 0) return;
      setDbRoomMessages((prev) => {
        if (prev.length === 0) return rows;
        const existingIds = new Set(prev.map((m) => m.id));
        const additions = rows.filter((m) => m?.id && !existingIds.has(m.id));
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
    };

    void refreshSeats();
    void syncMessages();

    const syncInterval = window.setInterval(() => {
      if (!active || document.hidden) return;
      void refreshSeats();
      void syncMessages();
    }, 5000);

    const channel = client
      .channel(`room_live_sync_${room.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'room_messages',
          filter: `room_id=eq.${room.id}`,
        },
        (payload) => {
          if (!active || !payload.new) return;
          const rawRow = payload.new as Record<string, unknown>;
          const incoming = mapRoomMessageFromRow(rawRow);
          applyControlProtocolFromMessages([incoming]);
          setDbRoomMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );

          const senderId = String(rawRow.sender_id || '');
          if (
            incoming.type === 'gift' &&
            incoming.id &&
            !seenGiftIdsRef.current.has(incoming.id)
          ) {
            seenGiftIdsRef.current.add(incoming.id);
            if (senderId !== currentUser.id) {
              onRemoteGiftReceivedRef.current?.({
                id: incoming.id,
                senderName: incoming.senderName,
                giftEmoji: incoming.giftEmoji,
                text: incoming.text,
              });
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_seats',
          filter: `room_id=eq.${room.id}`,
        },
        () => {
          if (active) {
            void refreshSeats();
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      window.clearInterval(syncInterval);
      void client.removeChannel(channel);
    };
  }, [room.id, currentUser.id, currentUser.fullName]);

  const combinedMessages = useMemo(() => {
    const merged: RoomChatMessage[] = [];
    const seenIds = new Set<string>();
    const addUnique = (list: RoomChatMessage[]) => {
      if (!Array.isArray(list)) return;
      for (const m of list) {
        if (
          !m?.id ||
          seenIds.has(m.id) ||
          m.text.startsWith('__PK_START__:') ||
          m.text.startsWith('__PK_SCORE__:') ||
          m.text.startsWith('__THEME__:')
        ) {
          continue;
        }
        seenIds.add(m.id);
        merged.push(m);
      }
    };
    addUnique(dbRoomMessages);
    addUnique(Array.isArray(room?.messages) ? room.messages : []);
    return merged;
  }, [room?.messages, dbRoomMessages]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [combinedMessages.length]);

  const handleToggleSeatCamera = () => {
    if (!isSeated) {
      const firstEmpty = safeSeats.find((s) => !s.occupantId);
      if (firstEmpty) {
        onSitInSeat(room.id, firstEmpty.seatNumber);
        setIsCameraOn(true);
        onToggleSeatCamera?.(room.id, true);
      }
      return;
    }
    const nextCameraOn = !isCameraOn;
    setIsCameraOn(nextCameraOn);
    onToggleSeatCamera?.(room.id, nextCameraOn);
  };

  const handleSeatClick = (seatNumber: number, occupantId?: string, occupantName?: string) => {
    if (!occupantId) {
      onSitInSeat(room.id, seatNumber);
      return;
    }
    if (occupantId === currentUser.id) {
      setIsCameraOn(false);
      onToggleSeatCamera?.(room.id, false);
      onLeaveSeat(room.id);
      return;
    }
    onOpenPublicProfile?.(occupantId, occupantName);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const allowed = onSendMessage(room.id, trimmed);
    if (allowed === false) return;

    const msgId = `rm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    if (isSupabaseConfigured) {
      const localMsg: RoomChatMessage = {
        id: msgId,
        senderName: currentUser.fullName,
        senderAvatarUrl: currentUser.avatarUrl,
        text: trimmed,
        type: 'chat',
        createdAt: new Date().toLocaleTimeString('az-AZ', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      setDbRoomMessages((prev) =>
        prev.some((m) => m.id === msgId) ? prev : [...prev, localMsg]
      );
      void syncInsertRoomMessage({
        id: msgId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        sender_avatar: currentUser.avatarUrl,
        msg_type: 'chat',
        text: trimmed,
      });
    }

    setChatInput('');
  };

  const handleStartPk = () => {
    const startMs = Date.now();
    const controlId = `pk_start_${startMs}`;
    processedControlIdsRef.current.add(controlId);
    setPkWinnerBanner(null);
    setPkState({
      active: true,
      startedAtMs: startMs,
      durationSec: PK_DURATION_SEC,
      seat1Score: 0,
      seat2Score: 0,
    });
    setSelectedGiftTargetId('red');

    if (isSupabaseConfigured) {
      void syncInsertRoomMessage({
        id: controlId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__PK_START__:${startMs}`,
      });
      void syncInsertRoomMessage({
        id: `pk_ann_${startMs}`,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: 'PK Yarışı',
        msg_type: 'system',
        text: '⚔️ 1v1 PK Yarışı başladı! 1-ci və 2-ci yerə hədiyyə göndərərək xal qazandırın!',
      });
    }
  };

  const handleChangeTheme = (themeKey: VoiceRoomTheme) => {
    setRoomTheme(themeKey);
    setIsThemeMenuOpen(false);
    if (isSupabaseConfigured) {
      void syncInsertRoomMessage({
        id: `theme_${Date.now()}`,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__THEME__:${themeKey}`,
      });
    }
  };

  const handleClaimChest = () => {
    if (chestSeconds < CHEST_DURATION_SEC) return;
    onClaimTreasureChest?.();
    setChestSeconds(0);
    setChestJustClaimed(true);
    window.setTimeout(() => setChestJustClaimed(false), 3500);
  };

  const unlockRemoteAudio = () => {
    setAudioBlocked(false);
    const els = document.querySelectorAll<HTMLAudioElement>('[data-pultok-remote-audio="1"]');
    els.forEach((el) => {
      el.muted = false;
      el.volume = 1;
      void el.play().catch(() => {});
    });
  };

  const giftOptions: GiftRecipientOption[] = useMemo(() => {
    const opts: GiftRecipientOption[] = [];
    if (pkState?.active) {
      opts.push({
        id: 'red',
        label: `🔴 1-ci Yer (${seat1?.occupantName || 'Qırmızı'})`,
        side: 'red',
      });
      opts.push({
        id: 'blue',
        label: `🔵 2-ci Yer (${seat2?.occupantName || 'Mavi'})`,
        side: 'blue',
      });
    }
    opts.push({
      id: 'host',
      label: `👑 ${room.ownerName}`,
      side: 'host',
    });
    return opts;
  }, [pkState?.active, seat1?.occupantName, seat2?.occupantName, room.ownerName]);

  const activeRecipientOption =
    giftOptions.find((o) => o.id === selectedGiftTargetId) || giftOptions[0];

  const handleRoomGiftSubmit = async (
    gift: GiftDefinition
  ): Promise<boolean> => {
    const side = activeRecipientOption?.side;
    const recipientOverride =
      side === 'red'
        ? {
            userId: seat1?.occupantId || room.ownerId,
            userName: seat1?.occupantName || room.ownerName,
          }
        : side === 'blue'
        ? {
            userId: seat2?.occupantId || room.ownerId,
            userName: seat2?.occupantName || room.ownerName,
          }
        : {
            userId: room.ownerId,
            userName: room.ownerName,
          };

    const ok = await onSendGift(room.id, gift, recipientOverride);
    if (!ok) return false;

    if (pkState?.active && (side === 'red' || side === 'blue')) {
      const scoreMsgId = `pk_pts_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      processedControlIdsRef.current.add(scoreMsgId);
      setPkState((prev) =>
        prev
          ? side === 'red'
            ? { ...prev, seat1Score: prev.seat1Score + gift.cost }
            : { ...prev, seat2Score: prev.seat2Score + gift.cost }
          : null
      );
      if (isSupabaseConfigured) {
        void syncInsertRoomMessage({
          id: scoreMsgId,
          room_id: room.id,
          sender_id: currentUser.id,
          sender_name: currentUser.fullName,
          msg_type: 'system',
          text: `__PK_SCORE__:${side}:${gift.cost}`,
        });
      }
    }
    return true;
  };

  const theme = LUXURY_THEMES[roomTheme];
  const chestRemainingSec = Math.max(0, CHEST_DURATION_SEC - chestSeconds);
  const chestReady = chestRemainingSec === 0;
  const chestMins = String(Math.floor(chestRemainingSec / 60)).padStart(2, '0');
  const chestSecs = String(chestRemainingSec % 60).padStart(2, '0');

  const pkTotal = (pkState?.seat1Score || 0) + (pkState?.seat2Score || 0);
  const pkRedPct =
    pkTotal === 0
      ? 50
      : Math.min(88, Math.max(12, Math.round(((pkState?.seat1Score || 0) / pkTotal) * 100)));
  const pkMins = String(Math.floor(pkRemainingSec / 60)).padStart(2, '0');
  const pkSecs = String(pkRemainingSec % 60).padStart(2, '0');

  return (
    <div
      onClick={() => {
        if (audioBlocked) unlockRemoteAudio();
      }}
      className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#100B24] text-white flex flex-col overflow-hidden"
    >
      {/* Background audio players for all remote room speakers */}
      <div className="sr-only pointer-events-none" aria-hidden="true">
        {(Array.isArray(remoteAudioStreams) ? remoteAudioStreams : []).map((entry) => (
          <RemoteAudioPlayer
            key={entry.key}
            stream={entry.stream}
            onBlocked={() => setAudioBlocked(true)}
            onPlayed={() => setAudioBlocked(false)}
          />
        ))}
      </div>

      {/* Luxury Theme Backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={room.coverUrl}
          alt={room.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-25 blur-md scale-105"
        />
        <div className={`absolute inset-0 bg-gradient-to-b ${theme.bgGradient}`} />
        <div
          className={`absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-72 rounded-full bg-gradient-to-b ${theme.glow} blur-3xl`}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-20 pt-[max(12px,env(safe-area-inset-top))] px-3.5 pb-2.5 border-b border-white/10 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Otaqdan çıx"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-extrabold text-white truncate flex items-center gap-1.5">
              <span>{room.countryFlag}</span>
              <span className="truncate">{room.title}</span>
            </h2>
            <p className="text-[11px] text-amber-200/90 flex items-center gap-1.5 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" />
                {room.participantCount} nəfər
              </span>
              <span>·</span>
              <span>{theme.label}</span>
              {zegoStatus === 'connected' && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300 font-semibold">Canlı</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Theme Switcher */}
          <button
            type="button"
            onClick={() => setIsThemeMenuOpen((p) => !p)}
            aria-label="Otaq teması"
            className="min-w-[36px] min-h-[36px] rounded-full bg-white/10 border border-white/15 text-amber-200 flex items-center justify-center cursor-pointer"
          >
            <Palette className="w-4 h-4" />
          </button>

          {/* PK Start Button */}
          {!pkState?.active && (
            <button
              type="button"
              onClick={handleStartPk}
              className="min-h-[36px] px-2.5 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-lg cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>PK Başlat</span>
            </button>
          )}

          {audioBlocked && (
            <button
              type="button"
              onClick={unlockRemoteAudio}
              className="min-h-[36px] px-2.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 animate-pulse cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Səsi aç</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenWallet}
            className="min-h-[36px] px-2.5 rounded-full bg-amber-400/15 border border-amber-400/45 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer tabular-nums"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{currentUser.coins}</span>
          </button>
        </div>
      </header>

      {/* Theme Picker Bar */}
      {isThemeMenuOpen && (
        <div className="relative z-20 px-4 py-2 bg-black/55 backdrop-blur-lg border-b border-white/10 flex items-center justify-center gap-2">
          {(Object.keys(LUXURY_THEMES) as VoiceRoomTheme[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleChangeTheme(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-all ${
                roomTheme === key
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/15'
              }`}
            >
              {LUXURY_THEMES[key].label}
            </button>
          ))}
        </div>
      )}

      {/* Treasure Chest & 1v1 PK Live Strip */}
      <div className="relative z-10 px-3.5 pt-2.5 space-y-2 max-w-lg w-full mx-auto shrink-0">
        {/* Surprise Treasure Chest (+20 coins after 3 min) */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleClaimChest}
            disabled={!chestReady}
            className={`px-3 py-1.5 rounded-full border text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all ${
              chestReady
                ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-amber-200 shadow-lg shadow-amber-500/30 animate-bounce cursor-pointer'
                : `${theme.glassCard} text-amber-200 cursor-default`
            }`}
          >
            <span>🎁</span>
            {chestReady ? (
              <span>Sandığı Aç (+20 Sikkə)</span>
            ) : (
              <span className="font-mono-num">
                Sürpriz Sandıq · {chestMins}:{chestSecs}
              </span>
            )}
          </button>

          {chestJustClaimed && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>+20 Sikkə qazandın!</span>
            </span>
          )}
        </div>

        {/* 1v1 PK Red vs Blue Live Score Bar */}
        {pkState?.active && (
          <div className={`rounded-2xl border p-2.5 space-y-1.5 shadow-xl ${theme.glassCard}`}>
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-rose-300 truncate max-w-[36%]">
                🔴 {seat1?.occupantName || '1-ci Yer'} ({pkState.seat1Score})
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/50 border border-amber-400/40 text-amber-300 font-mono-num inline-flex items-center gap-1">
                <Timer className="w-3 h-3" />
                {pkMins}:{pkSecs}
              </span>
              <span className="text-sky-300 truncate max-w-[36%] text-right">
                ({pkState.seat2Score}) {seat2?.occupantName || '2-ci Yer'} 🔵
              </span>
            </div>

            <div className="h-3 w-full rounded-full overflow-hidden bg-sky-500 flex border border-white/20">
              <div
                style={{ width: `${pkRedPct}%` }}
                className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all duration-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* 8 Circular Luxury Microphone Seats Grid */}
      <section className="relative z-10 px-3.5 py-3 shrink-0">
        <div
          className={`max-w-lg mx-auto rounded-3xl border p-3.5 shadow-2xl ${theme.glassCard}`}
        >
          <div className="grid grid-cols-4 gap-x-2.5 gap-y-3.5">
            {safeSeats.map((seat) => {
              const isOccupied = Boolean(seat.occupantId);
              const isSelf = seat.occupantId === currentUser.id;
              const isSpeaking = isOccupied && !seat.isMuted;
              const isPkRed = pkState?.active && seat.seatNumber === 1;
              const isPkBlue = pkState?.active && seat.seatNumber === 2;

              const remoteStream =
                !isSelf && seat.occupantId
                  ? remoteStreamsByUserId[cleanZegoUserId(seat.occupantId)]
                  : undefined;
              const hasRemoteVideo = Boolean(
                remoteStream &&
                  remoteStream
                    .getVideoTracks()
                    .some((t) => t.enabled && t.readyState !== 'ended')
              );

              return (
                <div key={seat.seatNumber} className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleSeatClick(seat.seatNumber, seat.occupantId, seat.occupantName)
                    }
                    aria-label={
                      isOccupied
                        ? `${seat.occupantName} (${seat.seatNumber}-ci yer)`
                        : `${seat.seatNumber}-ci boş yerə otur`
                    }
                    className="relative w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                  >
                    {/* Multi-ring Sound Wave Aura when Speaking */}
                    {isSpeaking && (
                      <>
                        <span
                          aria-hidden="true"
                          className="absolute -inset-1 rounded-full border-2 border-amber-400/80 animate-voice-ring"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute -inset-2 rounded-full border border-emerald-400/50 animate-ping"
                        />
                      </>
                    )}

                    {isOccupied ? (
                      <div
                        className={`relative w-full h-full rounded-full p-0.5 ${
                          isPkRed
                            ? 'bg-gradient-to-tr from-rose-500 to-amber-400 shadow-lg shadow-rose-500/35'
                            : isPkBlue
                            ? 'bg-gradient-to-tr from-sky-500 to-violet-400 shadow-lg shadow-sky-500/35'
                            : seat.isHost
                            ? 'bg-gradient-to-tr from-amber-400 via-yellow-300 to-rose-400'
                            : isSelf
                            ? 'bg-gradient-to-tr from-emerald-400 to-amber-300'
                            : 'bg-white/30'
                        }`}
                      >
                        {isSelf && isCameraOn && localCameraStream ? (
                          <SeatCircularVideo
                            key={localCameraStream.id}
                            stream={localCameraStream}
                            label={seat.occupantName || 'Sən'}
                            mirrored={true}
                          />
                        ) : isSelf && isCameraOn && isSimulatedCam ? (
                          <SimulatedCameraFeed
                            avatarUrl={currentUser.avatarUrl}
                            name={currentUser.fullName}
                            variant="circular"
                          />
                        ) : !isSelf && remoteStream && hasRemoteVideo ? (
                          <SeatCircularVideo
                            key={remoteStream.id}
                            stream={remoteStream}
                            label={seat.occupantName || 'İştirakçı'}
                            mirrored={false}
                          />
                        ) : !isSelf && seat.isCameraOn ? (
                          <SimulatedCameraFeed
                            avatarUrl={seat.occupantAvatarUrl || ''}
                            name={seat.occupantName || 'İştirakçı'}
                            variant="circular"
                          />
                        ) : (
                          <img
                            src={seat.occupantAvatarUrl}
                            alt={seat.occupantName || 'İştirakçı'}
                            referrerPolicy="no-referrer"
                            className="w-full h-full rounded-full object-cover border-2 border-[#130C26]"
                          />
                        )}

                        {(seat.isHost || (isSelf && currentUser.isVip)) && (
                          <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[9px] font-extrabold flex items-center gap-0.5 shadow-md">
                            <Crown className="w-2.5 h-2.5" />
                          </span>
                        )}

                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full border-2 border-[#130C26] flex items-center justify-center ${
                            seat.isMuted
                              ? 'bg-rose-500 text-white'
                              : 'bg-emerald-500 text-white'
                          }`}
                        >
                          {seat.isMuted ? (
                            <MicOff className="w-3 h-3" />
                          ) : (
                            <Mic className="w-3 h-3" />
                          )}
                        </span>
                      </div>
                    ) : (
                      <div className="w-full h-full rounded-full border border-dashed border-white/30 bg-white/8 hover:bg-white/15 hover:border-amber-300/60 flex flex-col items-center justify-center transition-colors">
                        <Plus className="w-5 h-5 text-white/75" />
                        <span className="text-[9px] text-white/60 font-bold mt-0.5 tabular-nums">
                          {seat.seatNumber}
                        </span>
                      </div>
                    )}
                  </button>

                  <span className="text-[11px] font-semibold text-slate-200 truncate max-w-[74px] text-center">
                    {isOccupied
                      ? isSelf
                        ? 'Sən'
                        : seat.occupantName
                      : 'Boş yer'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Camera Toggle Button */}
          <div className="mt-3 flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={handleToggleSeatCamera}
              className={`min-h-[36px] px-4 rounded-full border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-all shadow ${
                isSeated && isCameraOn
                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
              }`}
            >
              {isSeated && isCameraOn ? (
                <>
                  <Camera className="w-4 h-4 text-sky-300" />
                  <span>Kameranı Bağla</span>
                </>
              ) : (
                <>
                  <CameraOff className="w-4 h-4 text-amber-300" />
                  <span>Kamera (Dairəvi Video)</span>
                </>
              )}
            </button>

            {isSeated && isCameraOn && isSimulatedCam && (
              <p className="text-[10px] text-sky-200/90 text-center px-3">
                Kamera tapılmadı — səs aktivdir
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Open Live Chat Area */}
      <section className="relative z-10 flex-1 min-h-0 px-3.5 pb-2 flex flex-col max-w-lg w-full mx-auto">
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 no-scrollbar">
          {combinedMessages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl px-3 py-2 text-xs max-w-[92%] ${
                msg.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/25 to-rose-500/25 border border-amber-400/40 text-amber-100'
                  : msg.type === 'system'
                  ? 'bg-white/10 backdrop-blur-sm text-amber-200 border border-white/10'
                  : 'bg-black/35 backdrop-blur-md border border-white/10 text-white'
              }`}
            >
              {msg.type === 'system' ? (
                <span>{msg.text}</span>
              ) : (
                <p className="leading-relaxed">
                  <span className="font-bold text-amber-300 mr-1.5">
                    {msg.senderName}:
                  </span>
                  <span>
                    {msg.giftEmoji ? `${msg.giftEmoji} ` : ''}
                    {msg.text}
                  </span>
                </p>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
      </section>

      {/* Bottom Interactive Controls */}
      <footer className="relative z-10 px-3.5 pt-2 pb-[max(14px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#0B0816]/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto flex items-center gap-2">
          {isSeated ? (
            <button
              type="button"
              onClick={() => onToggleSeatMute(room.id)}
              aria-label={isMicActive ? 'Mikrofonu bağla' : 'Mikrofonu aç'}
              className={`min-w-[46px] min-h-[46px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                isMicActive
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-rose-500/90 text-white'
              }`}
            >
              {isMicActive ? (
                <Mic className="w-5 h-5" />
              ) : (
                <MicOff className="w-5 h-5" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const firstEmpty = safeSeats.find((s) => !s.occupantId);
                if (firstEmpty) {
                  onSitInSeat(room.id, firstEmpty.seatNumber);
                }
              }}
              className="min-h-[46px] px-3 rounded-full bg-white/12 hover:bg-white/20 text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Mic className="w-4 h-4" />
              <span>Otur</span>
            </button>
          )}

          {/* Open Chat Form */}
          <form onSubmit={handleChatSubmit} className="flex-1 flex items-center gap-1.5">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Açıq çatda yaz..."
              className="w-full min-h-[46px] rounded-full bg-white/10 border border-white/12 px-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
            />
            {chatInput.trim() && (
              <button
                type="submit"
                aria-label="Mesaj göndər"
                className="min-w-[46px] min-h-[46px] rounded-full bg-amber-400 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Gift Button */}
          <button
            type="button"
            onClick={() => setIsGiftOpen(true)}
            aria-label="Hədiyyə göndər"
            className="min-w-[46px] min-h-[46px] rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 text-white flex items-center justify-center shadow-lg shadow-rose-500/25 cursor-pointer shrink-0 active:scale-95 transition-transform"
          >
            <Gift className="w-5 h-5" />
          </button>
        </div>
      </footer>

      <GiftDrawerSheet
        isOpen={isGiftOpen}
        recipientName={
          activeRecipientOption?.side === 'red'
            ? seat1?.occupantName || '1-ci Yer'
            : activeRecipientOption?.side === 'blue'
            ? seat2?.occupantName || '2-ci Yer'
            : room.ownerName
        }
        recipientOptions={pkState?.active ? giftOptions : undefined}
        selectedRecipientId={selectedGiftTargetId}
        onSelectRecipient={(opt) => setSelectedGiftTargetId(opt.id)}
        coins={currentUser.coins}
        gifts={giftCatalog}
        onClose={() => setIsGiftOpen(false)}
        onSendGift={handleRoomGiftSubmit}
        onOpenWallet={() => {
          setIsGiftOpen(false);
          onOpenWallet();
        }}
      />

      {/* PK Winner Victory Overlay */}
      {pkWinnerBanner && (
        <div
          onClick={() => setPkWinnerBanner(null)}
          className="fixed inset-0 z-[135] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="rounded-3xl border border-amber-400/60 bg-gradient-to-br from-[#2C1542] via-[#1B102E] to-[#0D0A1B] p-6 max-w-xs w-full text-center space-y-3 shadow-2xl animate-bounce">
            <div className="w-16 h-16 rounded-full bg-amber-400/20 border-2 border-amber-400 text-amber-300 flex items-center justify-center mx-auto">
              <Trophy className="w-9 h-9" />
            </div>
            <h3 className="font-display text-2xl font-extrabold text-amber-300">
              {pkWinnerBanner.winnerSide === 'draw' ? 'BƏRABƏRLİK!' : 'QALİB!'}
            </h3>
            <p className="text-base font-bold text-white">
              {pkWinnerBanner.winnerName}
            </p>
            <p className="text-xs font-mono-num text-slate-300">
              🔴 {pkWinnerBanner.seat1Score} — {pkWinnerBanner.seat2Score} 🔵
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const SeatCircularVideo: React.FC<{
  stream: MediaStream;
  label: string;
  mirrored?: boolean;
}> = ({ stream, label, mirrored = false }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => {});
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      onLoadedMetadata={(e) => {
        void e.currentTarget.play().catch(() => {});
      }}
      aria-label={label}
      className={`w-full h-full rounded-full object-cover border-2 border-[#130C26] ${
        mirrored ? 'scale-x-[-1]' : ''
      }`}
    />
  );
};

const RemoteAudioPlayer: React.FC<{
  stream: MediaStream;
  onBlocked: () => void;
  onPlayed: () => void;
}> = ({ stream, onBlocked, onPlayed }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.srcObject = stream;
    el.muted = false;
    el.volume = 1;
    el.play()
      .then(() => {
        onPlayed();
      })
      .catch(() => {
        onBlocked();
      });

    return () => {
      el.srcObject = null;
    };
  }, [stream, onBlocked, onPlayed]);

  return (
    <audio
      ref={audioRef}
      data-pultok-remote-audio="1"
      autoPlay
      playsInline
    />
  );
};
