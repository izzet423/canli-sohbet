import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Crown,
  Dices,
  Disc3,
  Gamepad2,
  Gift,
  Lock,
  LogOut,
  MessageCircle,
  Mic,
  MicOff,
  Music2,
  Palette,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCw,
  Send,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Swords,
  Trophy,
  Unlock,
  Upload,
  UserMinus,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { getUserVipLevel } from '../lib/vipLevels';
import { playGiftSound, playRoomSoundEffect, playVipSeatChime } from '../lib/giftAudio';
import {
  ONLINE_MUSIC_STREAMS,
  ROOM_QUICK_STICKERS,
  ROOM_SIGNATURE_GIFTS,
  ROOM_SOUND_EFFECTS,
  ROOM_THEME_LIST,
  ROOM_WHEEL_SLICES,
  getRoomTheme,
  type OnlineMusicStation,
  type RoomSoundEffectId,
} from '../lib/roomThemes';
import { supabase } from '../lib/supabase';
import {
  cleanZegoRoomId,
  cleanZegoUserId,
  isZegoCloudConfigured,
  resolveZegoCredentials,
} from '../lib/zegocloud';
import type {
  GiftDefinition,
  GiftLogItem,
  GiftType,
  LiveRoom,
  RoomThemeId,
  UserProfile,
  ZegoCloudConfig,
} from '../types/pultok';
import { GiftPickerModal } from './GiftPickerModal';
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

interface RoomInteriorViewProps {
  room: LiveRoom;
  profile: UserProfile;
  platformUsers: UserProfile[];
  giftLogs: GiftLogItem[];
  zegoConfig?: ZegoCloudConfig;
  isAdmin: boolean;
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
  onExitRoom: () => void;
  onCloseRoom?: (roomId: string) => void;
  onJoinLeaveSeat: (roomId: string, seatNumber: number) => void;
  onToggleSeatMute: (roomId: string) => void;
  onToggleSeatLock?: (roomId: string, seatNumber?: number) => void;
  onToggleRoomSeatCount?: (roomId: string) => void;
  onToggleRoomPkBattle?: (roomId: string, durationSeconds?: number) => void;
  onUpdateRoomEntryPrice?: (roomId: string, entryPrice: number) => void;
  onUpdateRoomTheme?: (roomId: string, themeId: RoomThemeId) => void;
  onUpdateRoomMusic?: (
    roomId: string,
    music: { musicUrl: string; musicTitle: string; isMusicPlaying: boolean }
  ) => void;
  onSendRoomMessage: (
    roomId: string,
    text: string,
    msgType?: 'chat' | 'game' | 'sfx'
  ) => boolean | void;
  onSendRoomGift: (
    roomId: string,
    recipientId: string,
    recipientName: string,
    giftId: GiftType,
    pkTeam?: 'blue' | 'pink'
  ) => { ok: boolean; message: string };
  onPreviewGift: (gift: GiftDefinition, creatorName: string) => void;
  onOpenGamesHub?: () => void;
  onOpenUserProfile?: (userOrPartial: Partial<UserProfile> & { id?: string; username?: string; fullName?: string; avatarUrl?: string }) => void;
  onOpenWallet?: (tab?: 'buy' | 'withdraw') => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const CHAT_NAME_COLORS = [
  'text-amber-300',
  'text-emerald-300',
  'text-sky-300',
  'text-rose-300',
  'text-violet-300',
];

function getUsernameColorClass(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return CHAT_NAME_COLORS[Math.abs(hash) % CHAT_NAME_COLORS.length];
}

function formatShortRoomId(roomId: string): string {
  let hash = 0;
  for (let i = 0; i < roomId.length; i += 1) {
    hash = (hash * 33 + roomId.charCodeAt(i)) | 0;
  }
  const num = 100000 + (Math.abs(hash) % 899999);
  return `#${num}`;
}

const LiveEqualizer: React.FC<{ bars?: number }> = ({ bars = 5 }) => (
  <span aria-hidden="true" className="inline-flex items-end gap-[3px] h-4 shrink-0">
    {Array.from({ length: bars }, (_, idx) => (
      <span
        key={idx}
        style={{
          animationDelay: `${idx * 0.12}s`,
          animationDuration: `${0.7 + (idx % 3) * 0.16}s`,
        }}
        className="w-[3px] h-full rounded-full bg-gradient-to-t from-amber-500 via-yellow-300 to-emerald-300 animate-eq-bar"
      />
    ))}
  </span>
);

const StarDustCanvas: React.FC<{ colors: string[] }> = ({ colors }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animId = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random() * (canvas.width || 600),
      y: Math.random() * (canvas.height || 700),
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.18 + Math.random() * 0.48),
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      color: colors[i % colors.length] || '#FDE68A',
    }));

    const render = (ts: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const m of motes) {
        m.x += m.vx + Math.sin(ts * 0.001 + m.phase) * 0.15;
        m.y += m.vy;
        if (m.y < -10) {
          m.y = canvas.height + 10;
          m.x = Math.random() * canvas.width;
        }
        if (m.x < -10) m.x = canvas.width + 10;
        if (m.x > canvas.width + 10) m.x = -10;

        const twinkle = 0.55 + 0.45 * Math.sin(ts * 0.003 + m.phase);
        ctx.save();
        ctx.globalAlpha = m.alpha * twinkle;
        ctx.fillStyle = m.color;
        ctx.shadowColor = m.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animId);
    };
  }, [colors]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};

function formatTrackDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const RoomInteriorView: React.FC<RoomInteriorViewProps> = ({
  room,
  profile,
  platformUsers,
  giftLogs,
  zegoConfig,
  isAdmin,
  giftSoundEnabled,
  onToggleGiftSound,
  onExitRoom,
  onCloseRoom,
  onJoinLeaveSeat,
  onToggleSeatMute,
  onToggleSeatLock,
  onToggleRoomSeatCount,
  onToggleRoomPkBattle,
  onUpdateRoomEntryPrice,
  onUpdateRoomTheme,
  onUpdateRoomMusic,
  onSendRoomMessage,
  onSendRoomGift,
  onPreviewGift,
  onOpenGamesHub,
  onOpenUserProfile,
  onOpenWallet: _onOpenWallet,
  onNotify,
}) => {
  const theme = getRoomTheme(room);
  const isHostOrAdmin = room.ownerId === profile.id || isAdmin;
  const mySeat = room.seats.find((s) => s.occupantId === profile.id);
  const occupiedSeats = room.seats.filter((s) => Boolean(s.occupantId));
  const hostMuted = Boolean(room.hostMuted);
  const micActive = mySeat ? !mySeat.isMuted : room.ownerId === profile.id ? !hostMuted : false;

  const [bgFailed, setBgFailed] = useState(false);
  const [selectedGiftRecipientId, setSelectedGiftRecipientId] = useState<string>('');
  const [selectedPkTeam, setSelectedPkTeam] = useState<'blue' | 'pink' | undefined>(undefined);
  const [pkNowMs, setPkNowMs] = useState<number>(() => Date.now());
  const [chatDraft, setChatDraft] = useState('');
  const [justSatSeat, setJustSatSeat] = useState<number | null>(null);

  // Floating glass panels / popovers
  const [isThemePickerOpen, setIsThemePickerOpen] = useState(false);
  const [isEntryFeeOpen, setIsEntryFeeOpen] = useState(false);
  const [entryFeeDraft, setEntryFeeDraft] = useState<number>(room.entryPrice || 20);
  const [isStickerTrayOpen, setIsStickerTrayOpen] = useState(false);
  const [isSfxTrayOpen, setIsSfxTrayOpen] = useState(false);
  const [isGiftSheetOpen, setIsGiftSheetOpen] = useState(false);
  const [isFullGiftModalOpen, setIsFullGiftModalOpen] = useState(false);

  useEffect(() => {
    if (!room.pkBattle?.isActive) return;
    setPkNowMs(Date.now());
    const timer = window.setInterval(() => {
      setPkNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [room.pkBattle?.isActive, room.pkBattle?.endsAt]);

  // Real ZEGOCLOUD Room Container + Web Audio Mic Level Detection + Virtual Gift System
  const zegoLeaveRef = useRef<(() => void) | null>(null);
  const zegoMicControlRef = useRef<((open: boolean) => void) | null>(null);
  const zegoCamControlRef = useRef<((open: boolean) => void) | null>(null);
  const zegoCommandRef = useRef<((command: string) => Promise<boolean>) | null>(null);
  const seenGiftIdsRef = useRef<Set<string>>(new Set());
  const [zegoConnected, setZegoConnected] = useState(false);
  const [zegoMicOn, setZegoMicOn] = useState(true);
  const [zegoCamOn, setZegoCamOn] = useState(true);
  const [mediaPermissionReady, setMediaPermissionReady] = useState(false);
  const [micVolumeLevel, setMicVolumeLevel] = useState(0);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [localCamStream, setLocalCamStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  // Mobile-First Drawers (Chat + Participants/Tools) & Unread Counter
  const [isChatDrawerOpen, setIsChatDrawerOpen] = useState(false);
  const [isParticipantsDrawerOpen, setIsParticipantsDrawerOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const seenMsgCountRef = useRef<number>(room.messages.length);

  // Wallet (initial 1000 Sikkə), Host Diamond counter & Zego Gift Drawer / Animation
  const [roomCoins, setRoomCoins] = useState<number>(() =>
    typeof profile.coins === 'number' && profile.coins >= 1000 ? profile.coins : 1000
  );
  const [hostDiamonds, setHostDiamonds] = useState<number>(() => room.hostCoinsEarned || 0);
  const [isZegoGiftDrawerOpen, setIsZegoGiftDrawerOpen] = useState(false);
  const [activeGiftOverlay, setActiveGiftOverlay] = useState<ZegoGiftEvent | null>(null);

  // PK Winner celebration overlay state
  const [pkWinnerOverlay, setPkWinnerOverlay] = useState<{
    winner: 'blue' | 'pink' | 'draw';
    blueScore: number;
    pinkScore: number;
  } | null>(null);

  // Host moderation target user state
  const [moderationTargetUser, setModerationTargetUser] = useState<{
    id: string;
    name: string;
    avatarUrl?: string;
  } | null>(null);
  const prevPkLiveRef = useRef<boolean>(false);

  // Real 24/7 Synced Online Music Streams & Optional Local MP3 Player
  const djAudioRef = useRef<HTMLAudioElement | null>(null);
  const djFileInputRef = useRef<HTMLInputElement | null>(null);
  const djObjectUrlRef = useRef<string | null>(null);
  const triedFallbackRef = useRef<Record<string, boolean>>({});
  const [localTrackName, setLocalTrackName] = useState<string>('');
  const [localTrackUrl, setLocalTrackUrl] = useState<string>('');
  const [localPlaying, setLocalPlaying] = useState(false);
  const [localMutedByListener, setLocalMutedByListener] = useState(false);
  const [streamStatus, setStreamStatus] = useState<
    'idle' | 'loading' | 'playing' | 'autoplay_blocked' | 'error'
  >('idle');
  const [djVolume, setDjVolume] = useState(0.75);
  const [djCurrentTime, setDjCurrentTime] = useState(0);
  const [djDuration, setDjDuration] = useState(0);

  // Center VIP entrance golden ribbon state
  const [vipRibbon, setVipRibbon] = useState<{ id: string; name: string } | null>(null);
  const lastVipMsgIdRef = useRef<string | null>(null);

  // Mini-game (Bəxt Çarxı / Zar) modal state
  const [isMiniGameOpen, setIsMiniGameOpen] = useState(false);
  const [miniGameTab, setMiniGameTab] = useState<'wheel' | 'dice'>('wheel');
  const [wheelRotation, setWheelRotation] = useState(0);
  const [isWheelSpinning, setIsWheelSpinning] = useState(false);
  const [wheelOutcome, setWheelOutcome] = useState<string | null>(null);
  const [diceValues, setDiceValues] = useState<[number, number]>([6, 6]);
  const [isDiceRolling, setIsDiceRolling] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const latestMicActiveRef = useRef<boolean>(micActive);
  useEffect(() => {
    latestMicActiveRef.current = micActive;
  }, [micActive]);

  const zegoCreds = useMemo(() => resolveZegoCredentials(zegoConfig), [zegoConfig]);
  const zegoReady = isZegoCloudConfigured(zegoConfig);

  // Request camera & microphone permission via getUserMedia when entering the room
  useEffect(() => {
    let active = true;
    const requestRoomMediaPermission = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) setMediaPermissionReady(true);
        return;
      }
      try {
        const probe = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true,
        });
        probe.getTracks().forEach((t) => t.stop());
      } catch {
        // Fallback to audio-only permission if camera is unavailable
        try {
          const audioProbe = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioProbe.getTracks().forEach((t) => t.stop());
        } catch {
          if (active) {
            onNotify(
              'Mikrofon və ya kamera icazəsi alınmadı — otağa dinləyici kimi qoşuldunuz.',
              'error'
            );
          }
        }
      } finally {
        if (active) setMediaPermissionReady(true);
      }
    };

    void requestRoomMediaPermission();
    return () => {
      active = false;
    };
  }, [room.id, onNotify]);

  const handleZegoJoined = useCallback(() => {
    setZegoConnected(true);
  }, []);

  const handleZegoLeft = useCallback(() => {
    setZegoConnected(false);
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
      // 1. Process host moderation actions
      try {
        const parsed = JSON.parse(rawCommand);
        if (parsed && parsed.type === 'MODERATION') {
          const myId = profile.id;
          const myCleanId = cleanZegoUserId(profile.id);
          const isTargetMe =
            parsed.targetUserId === myId ||
            parsed.cleanTargetUserId === myCleanId ||
            parsed.targetUserId === myCleanId;

          if (isTargetMe) {
            if (parsed.action === 'mute') {
              zegoMicControlRef.current?.(false);
              setZegoMicOn(false);
              onNotify('Otaq sahibi mikrofonunuzu bağladı.', 'error');
            } else if (parsed.action === 'invite_cohost') {
              zegoMicControlRef.current?.(true);
              setZegoMicOn(true);
              onNotify(
                `🎙️ ${parsed.hostName || 'Otaq sahibi'} sizi səhnəyə (mikrofona) dəvət etdi!`,
                'success'
              );
              // Auto-join an available seat
              const freeSeat = room.seats.find((s) => !s.occupantId && !s.isLocked);
              if (freeSeat) {
                onJoinLeaveSeat(room.id, freeSeat.seatNumber);
              }
            } else if (parsed.action === 'kick') {
              onNotify('🚫 Otaq sahibi sizi otaqdan çıxardı.', 'error');
              zegoLeaveRef.current?.();
              onExitRoom();
            }
            return;
          }
        }
      } catch {
        // Not a JSON command, continue to gift parsing
      }

      // 2. Process virtual gift broadcasts
      const parsedGift = parseZegoGiftCommand(rawCommand);
      if (parsedGift) {
        triggerGiftCelebration(parsedGift);
      }
    },
    [profile.id, onNotify, room.seats, room.id, onJoinLeaveSeat, onExitRoom, triggerGiftCelebration]
  );

  const handleAddTestCoins = useCallback(() => {
    setRoomCoins((prev) => prev + 500);
    onNotify('+500 test sikkəsi balansa əlavə edildi!', 'success');
  }, [onNotify]);

  const handleExecuteModeration = useCallback(
    (action: 'mute' | 'invite_cohost' | 'kick') => {
      if (!moderationTargetUser) return;
      const target = moderationTargetUser;
      setModerationTargetUser(null);

      const payload = {
        type: 'MODERATION',
        action,
        targetUserId: target.id,
        cleanTargetUserId: cleanZegoUserId(target.id),
        hostName: profile.fullName || profile.username || 'Otaq Sahibi',
      };

      void zegoCommandRef.current?.(JSON.stringify(payload));

      if (action === 'mute') {
        onNotify(`${target.name} istifadəçisinin səsi bağlandı.`);
      } else if (action === 'invite_cohost') {
        onNotify(`${target.name} səhnəyə və mikrofona dəvət edildi.`, 'success');
      } else if (action === 'kick') {
        onNotify(`${target.name} otaqdan çıxarıldı.`, 'error');
      }
    },
    [moderationTargetUser, profile.fullName, profile.username, onNotify]
  );

  const handleSendZegoGift = useCallback(
    (gift: ZegoRoomGiftItem) => {
      if (roomCoins < gift.cost) {
        onNotify(
          `Balansınızda kifayət qədər sikkə yoxdur. Yuxarıdakı "+" düyməsi ilə +500 sikkə əlavə edin.`,
          'error'
        );
        return;
      }

      setRoomCoins((prev) => Math.max(0, prev - gift.cost));

      if (profile.coins >= gift.cost) {
        onSendRoomGift(
          room.id,
          room.ownerId,
          room.ownerName,
          gift.id,
          selectedPkTeam
        );
      } else {
        onSendRoomMessage(
          room.id,
          `${profile.fullName || profile.username} bir ${gift.name} göndərdi! (${gift.emoji} +${gift.cost} Almaz)`,
          'gift' as 'chat'
        );
      }

      const giftEvent: ZegoGiftEvent = {
        __pultokGift: true,
        id: `zg-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        senderName: profile.fullName || profile.username || 'İstifadəçi',
        giftId: gift.id,
        giftName: gift.name,
        giftEmoji: gift.emoji,
        giftCost: gift.cost,
      };

      void zegoCommandRef.current?.(serializeZegoGiftCommand(giftEvent));
      triggerGiftCelebration(giftEvent);
      setIsZegoGiftDrawerOpen(false);
    },
    [
      roomCoins,
      profile.coins,
      profile.fullName,
      profile.username,
      room.id,
      room.ownerId,
      room.ownerName,
      selectedPkTeam,
      onSendRoomGift,
      onSendRoomMessage,
      onNotify,
      triggerGiftCelebration,
    ]
  );

  const getRemoteStreamForUser = useCallback(
    (userId?: string | null): MediaStream | null => {
      if (!userId) return null;
      return remoteStreams[userId] || remoteStreams[cleanZegoUserId(userId)] || null;
    },
    [remoteStreams]
  );

  // Real Microphone Voice Activity Detection (skip when ZEGOCLOUD manages the mic so hardware isn't double-locked)
  useEffect(() => {
    if (!micActive || zegoReady || !navigator.mediaDevices?.getUserMedia) {
      setMicVolumeLevel(0);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let rafId = 0;

    const startAnalyser = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        let lastUiTick = 0;

        const measure = (now: number) => {
          if (cancelled) return;
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i += 1) {
            const norm = (data[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / data.length);
          if (now - lastUiTick > 90) {
            lastUiTick = now;
            setMicVolumeLevel(Math.min(1, rms * 3.2));
          }
          rafId = window.requestAnimationFrame(measure);
        };
        rafId = window.requestAnimationFrame(measure);
      } catch {
        setMicVolumeLevel(0);
      }
    };

    void startAnalyser();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      setMicVolumeLevel(0);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
      }
    };
  }, [micActive, zegoReady]);

  // Local Camera Preview + Supabase Broadcast WebRTC Audio/Video Fallback (when Zego is unavailable)
  useEffect(() => {
    const canBroadcastMedia = Boolean(mySeat) || room.ownerId === profile.id;
    const wantsCamera = isCameraOn && canBroadcastMedia && !zegoReady;
    const wantsP2pMic = micActive && canBroadcastMedia && !zegoReady;

    if (!wantsCamera && !wantsP2pMic) {
      setLocalCamStream((prev) => {
        prev?.getTracks().forEach((t) => t.stop());
        return null;
      });
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) return;
    let cancelled = false;
    let captured: MediaStream | null = null;

    const openMedia = async () => {
      try {
        captured = await navigator.mediaDevices.getUserMedia({
          audio: wantsP2pMic,
          video: wantsCamera ? { facingMode: 'user', width: 480, height: 480 } : false,
        });
        if (cancelled) {
          captured.getTracks().forEach((t) => t.stop());
          return;
        }
        setLocalCamStream(wantsCamera ? captured : null);
      } catch {
        if (!cancelled) {
          setLocalCamStream(null);
          if (wantsCamera) {
            setIsCameraOn(false);
            onNotify('Kamera icazəsi verilmədi və ya cihaz tapılmadı.', 'error');
          }
        }
      }
    };

    void openMedia();

    return () => {
      cancelled = true;
      if (captured) {
        captured.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isCameraOn, micActive, zegoReady, Boolean(mySeat), room.ownerId, profile.id, onNotify]);

  useEffect(() => {
    const shouldUseP2p =
      profile.id !== 'guest' &&
      (!zegoConfig || !isZegoCloudConfigured(zegoConfig));
    if (!shouldUseP2p) {
      setRemoteStreams({});
      return;
    }

    const peers = new Map<string, RTCPeerConnection>();
    const channel = supabase.channel(`pultok_room_rtc_${room.id}`);

    const getOrCreatePeer = (remoteId: string): RTCPeerConnection => {
      const existing = peers.get(remoteId);
      if (existing) return existing;

      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      });

      if (localCamStream) {
        localCamStream.getTracks().forEach((track) => {
          pc.addTrack(track, localCamStream);
        });
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          void channel.send({
            type: 'broadcast',
            event: 'rtc',
            payload: {
              kind: 'ice',
              from: profile.id,
              to: remoteId,
              candidate: ev.candidate,
            },
          });
        }
      };

      pc.ontrack = (ev) => {
        const stream = ev.streams?.[0];
        if (!stream) return;
        setRemoteStreams((prev) => ({ ...prev, [remoteId]: stream }));
      };

      peers.set(remoteId, pc);
      return pc;
    };

    channel
      .on('broadcast', { event: 'rtc' }, async ({ payload }: { payload: unknown }) => {
        const data = payload as {
          kind: 'join' | 'offer' | 'answer' | 'ice';
          from: string;
          to?: string;
          sdp?: RTCSessionDescriptionInit;
          candidate?: RTCIceCandidateInit;
        };
        if (!data || data.from === profile.id) return;
        if (data.to && data.to !== profile.id) return;

        try {
          if (data.kind === 'join') {
            const pc = getOrCreatePeer(data.from);
            if (profile.id < data.from && pc.signalingState === 'stable') {
              const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true,
              });
              await pc.setLocalDescription(offer);
              await channel.send({
                type: 'broadcast',
                event: 'rtc',
                payload: { kind: 'offer', from: profile.id, to: data.from, sdp: offer },
              });
            }
          } else if (data.kind === 'offer' && data.sdp) {
            const pc = getOrCreatePeer(data.from);
            await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await channel.send({
              type: 'broadcast',
              event: 'rtc',
              payload: { kind: 'answer', from: profile.id, to: data.from, sdp: answer },
            });
          } else if (data.kind === 'answer' && data.sdp) {
            const pc = peers.get(data.from);
            if (pc && pc.signalingState !== 'stable') {
              await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
            }
          } else if (data.kind === 'ice' && data.candidate) {
            const pc = getOrCreatePeer(data.from);
            await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
          }
        } catch {
          // Ignore transient WebRTC negotiation mismatch
        }
      })
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          void channel.send({
            type: 'broadcast',
            event: 'rtc',
            payload: { kind: 'join', from: profile.id },
          });
        }
      });

    return () => {
      peers.forEach((pc) => pc.close());
      peers.clear();
      setRemoteStreams({});
      void supabase.removeChannel(channel);
    };
  }, [room.id, profile.id, zegoConfig, localCamStream]);

  // Cleanup local audio object URL on unmount
  useEffect(() => {
    return () => {
      if (djObjectUrlRef.current) {
        URL.revokeObjectURL(djObjectUrlRef.current);
        djObjectUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (djAudioRef.current) {
      djAudioRef.current.volume = djVolume;
    }
  }, [djVolume]);

  // Synchronize 24/7 online music stream from Supabase room state across all devices in the room
  useEffect(() => {
    if (localTrackUrl) return;
    const audioEl = djAudioRef.current;
    if (!audioEl) return;

    const remoteUrl = room.musicUrl?.trim() || '';
    const shouldPlay = Boolean(remoteUrl && room.isMusicPlaying && !localMutedByListener);

    if (!shouldPlay) {
      if (!audioEl.paused) {
        audioEl.pause();
      }
      setStreamStatus('idle');
      return;
    }

    const currentSrc = audioEl.getAttribute('data-stream-url') || '';
    if (currentSrc !== remoteUrl) {
      audioEl.setAttribute('data-stream-url', remoteUrl);
      audioEl.src = remoteUrl;
      triedFallbackRef.current[remoteUrl] = false;
    }

    audioEl.volume = djVolume;
    setStreamStatus('loading');
    void audioEl
      .play()
      .then(() => {
        setStreamStatus('playing');
      })
      .catch((err: unknown) => {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError') {
          setStreamStatus('autoplay_blocked');
        } else {
          setStreamStatus('error');
        }
      });
  }, [room.musicUrl, room.isMusicPlaying, localTrackUrl, localMutedByListener, djVolume]);

  useEffect(() => {
    setBgFailed(false);
  }, [theme.imageUrl]);

  useEffect(() => {
    if (isChatDrawerOpen) {
      seenMsgCountRef.current = room.messages.length;
      setUnreadChatCount(0);
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else if (room.messages.length > seenMsgCountRef.current) {
      setUnreadChatCount((prev) => prev + (room.messages.length - seenMsgCountRef.current));
      seenMsgCountRef.current = room.messages.length;
    }
  }, [room.messages.length, isChatDrawerOpen]);

  // Show center golden ribbon immediately on entry or whenever a vip_entry message lands
  useEffect(() => {
    const latestVip = [...room.messages].reverse().find((m) => m.type === 'vip_entry');
    if (latestVip && latestVip.id !== lastVipMsgIdRef.current) {
      lastVipMsgIdRef.current = latestVip.id;
      setVipRibbon({ id: latestVip.id, name: latestVip.senderName || profile.fullName });
      const t = window.setTimeout(() => {
        setVipRibbon((prev) => (prev?.id === latestVip.id ? null : prev));
      }, 4200);
      return () => window.clearTimeout(t);
    }
  }, [room.messages, profile.fullName]);

  // Show immediate entrance ribbon on mount if user entered
  useEffect(() => {
    if (profile.id === 'guest') return;
    const localId = `entry-${room.id}-${Date.now()}`;
    setVipRibbon({ id: localId, name: profile.fullName });
    const t = window.setTimeout(() => {
      setVipRibbon((prev) => (prev?.id === localId ? null : prev));
    }, 4200);
    return () => window.clearTimeout(t);
  }, [room.id, profile.id, profile.fullName]);

  // Compute Top 3 Real Gifters (Gold, Silver, Bronze crowned avatars — no fake fillers)
  const topThreeGifters = useMemo(() => {
    const bySender = new Map<
      string,
      { id: string; name: string; avatarUrl: string; coins: number }
    >();

    const lookupAvatar = (uid: string, fallbackName: string): string => {
      if (uid === profile.id) return profile.avatarUrl;
      if (uid === room.ownerId) return room.ownerAvatarUrl;
      const seated = room.seats.find((s) => s.occupantId === uid);
      if (seated?.occupantAvatarUrl) return seated.occupantAvatarUrl;
      const user = platformUsers.find(
        (u) => u.id === uid || u.fullName === fallbackName
      );
      return user?.avatarUrl || room.ownerAvatarUrl || profile.avatarUrl;
    };

    giftLogs
      .filter((log) => log.postId === room.id || log.postTitle.includes(room.title))
      .forEach((log) => {
        const key = log.senderId || log.senderName;
        const prev = bySender.get(key);
        bySender.set(key, {
          id: key,
          name: log.senderName,
          avatarUrl: lookupAvatar(log.senderId, log.senderName),
          coins: (prev?.coins || 0) + log.coins,
        });
      });

    return Array.from(bySender.values())
      .sort((a, b) => b.coins - a.coins)
      .slice(0, 3);
  }, [giftLogs, room.id, room.title, room.ownerId, room.ownerAvatarUrl, room.seats, platformUsers, profile.id, profile.avatarUrl]);

  const selectedGuest = occupiedSeats.find((s) => s.occupantId === selectedGiftRecipientId);
  const giftRecipientId = selectedGuest?.occupantId || room.ownerId;
  const giftRecipientName = selectedGuest?.occupantName || room.ownerName;

  const activeSeatCount: 8 | 12 =
    room.seatCount === 12 || room.seats.length >= 12 ? 12 : 8;

  const eightSeats = Array.from({ length: activeSeatCount }, (_, idx) => {
    const seatNumber = idx + 1;
    const existing = room.seats.find((s) => s.seatNumber === seatNumber);
    return (
      existing || {
        seatNumber,
        isMuted: false,
        isLocked: Boolean(room.seatsLocked),
        coinsEarned: 0,
      }
    );
  });

  const pkBattle = room.pkBattle;
  const pkRemainingSec = pkBattle?.isActive
    ? Math.max(0, Math.floor((pkBattle.endsAt - pkNowMs) / 1000))
    : 0;
  const pkIsLive = Boolean(pkBattle?.isActive && pkRemainingSec > 0);
  const pkBlueScore = pkBattle?.blueScore ?? 0;
  const pkPinkScore = pkBattle?.pinkScore ?? 0;
  const pkTotalScore = pkBlueScore + pkPinkScore;
  const pkBluePercent = pkTotalScore > 0 ? Math.round((pkBlueScore / pkTotalScore) * 100) : 50;
  const pkCountdownLabel = `${Math.floor(pkRemainingSec / 60)
    .toString()
    .padStart(2, '0')}:${(pkRemainingSec % 60).toString().padStart(2, '0')}`;

  // Automatically trigger PK Winner celebration when battle countdown expires
  useEffect(() => {
    if (prevPkLiveRef.current && !pkIsLive && pkBattle) {
      const winner: 'blue' | 'pink' | 'draw' =
        pkBlueScore > pkPinkScore ? 'blue' : pkPinkScore > pkBlueScore ? 'pink' : 'draw';
      setPkWinnerOverlay({ winner, blueScore: pkBlueScore, pinkScore: pkPinkScore });
      playGiftSound('luxury', giftSoundEnabled);
    }
    prevPkLiveRef.current = pkIsLive;
  }, [pkIsLive, pkBattle, pkBlueScore, pkPinkScore, giftSoundEnabled]);

  // User spent map for VIP Level calculation
  const userSpentMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of giftLogs) {
      if (log.senderId) {
        map.set(log.senderId, (map.get(log.senderId) || 0) + (log.coins || 0));
      }
    }
    if (profile.id) {
      map.set(profile.id, Math.max(map.get(profile.id) || 0, profile.totalCoinsSpent || 0));
    }
    return map;
  }, [giftLogs, profile]);

  // Complete list of room participants for Host Moderation
  const roomParticipantsList = useMemo(() => {
    const list: Array<{ id: string; name: string; avatarUrl: string; isHost?: boolean; inSeat?: number }> = [];
    const seen = new Set<string>();

    if (room.ownerId) {
      seen.add(room.ownerId);
      list.push({
        id: room.ownerId,
        name: room.ownerName || 'Otaq Sahibi',
        avatarUrl: room.ownerAvatarUrl || profile.avatarUrl,
        isHost: true,
      });
    }

    for (const s of eightSeats) {
      if (s.occupantId && !seen.has(s.occupantId)) {
        seen.add(s.occupantId);
        list.push({
          id: s.occupantId,
          name: s.occupantName || 'İştirakçı',
          avatarUrl: s.occupantAvatarUrl || profile.avatarUrl,
          inSeat: s.seatNumber,
        });
      }
    }

    if (profile.id && !seen.has(profile.id)) {
      seen.add(profile.id);
      list.push({
        id: profile.id,
        name: profile.fullName || profile.username || 'Mən',
        avatarUrl: profile.avatarUrl,
      });
    }

    for (const msg of room.messages) {
      if (msg.senderId && !seen.has(msg.senderId)) {
        seen.add(msg.senderId);
        list.push({
          id: msg.senderId,
          name: msg.senderName,
          avatarUrl: msg.senderAvatarUrl || profile.avatarUrl,
        });
      }
    }

    for (const u of platformUsers) {
      if (!seen.has(u.id) && list.length < Math.max(room.participantCount, 6)) {
        seen.add(u.id);
        list.push({
          id: u.id,
          name: u.fullName || u.username,
          avatarUrl: u.avatarUrl,
        });
      }
    }

    return list;
  }, [room.ownerId, room.ownerName, room.ownerAvatarUrl, room.messages, room.participantCount, eightSeats, profile, platformUsers]);

  // Host Moderation Action Executor (Mute, Invite, Kick via Zego command)
  const handleHostModerationAction = async (
    targetUserId: string,
    targetUserName: string,
    action: 'mute' | 'invite_cohost' | 'kick'
  ) => {
    if (!isHostOrAdmin) return;
    const cleanTarget = cleanZegoUserId(targetUserId);

    const payload = {
      type: 'MODERATION',
      action,
      targetUserId,
      cleanTargetUserId: cleanTarget,
      targetUserName,
      hostName: profile.fullName || profile.username || 'Otaq Sahibi',
      timestamp: Date.now(),
    };

    try {
      await zegoCommandRef.current?.(JSON.stringify(payload));
    } catch {
      // ignore
    }

    if (action === 'kick') {
      const occupiedSeat = eightSeats.find((s) => s.occupantId === targetUserId);
      if (occupiedSeat) {
        onJoinLeaveSeat(room.id, occupiedSeat.seatNumber);
      }
      onNotify(`${targetUserName} otaqdan çıxarıldı.`, 'success');
    } else if (action === 'mute') {
      onNotify(`${targetUserName} üçün səs bağlandı.`, 'success');
    } else if (action === 'invite_cohost') {
      onNotify(`${targetUserName} səhnəyə (mikrofona) dəvət edildi.`, 'success');
    }
    setModerationTargetUser(null);
  };

  const shortRoomId = formatShortRoomId(room.id);

  const handleSeatPress = (seatNumber: number) => {
    const seat = eightSeats.find((s) => s.seatNumber === seatNumber);
    if (!seat) return;
    const isOccupied = Boolean(seat.occupantId);
    const isMine = seat.occupantId === profile.id;
    const isLocked = Boolean(seat.isLocked || room.seatsLocked) && !isOccupied;

    if (!isOccupied) {
      if (isLocked && isHostOrAdmin && onToggleSeatLock) {
        onToggleSeatLock(room.id, seatNumber);
        return;
      }
      if (!isLocked) {
        setJustSatSeat(seatNumber);
        playVipSeatChime(giftSoundEnabled);
        window.setTimeout(() => {
          setJustSatSeat((prev) => (prev === seatNumber ? null : prev));
        }, 480);
      }
      onJoinLeaveSeat(room.id, seatNumber);
    } else if (isMine) {
      onToggleSeatMute(room.id);
    } else if (seat.occupantId) {
      setSelectedGiftRecipientId(seat.occupantId);
      onNotify(`${seat.occupantName} hədiyyə alıcısı seçildi.`, 'success');
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    const ok = onSendRoomMessage(room.id, chatDraft.trim(), 'chat');
    if (ok !== false) {
      setChatDraft('');
    }
  };

  const handleTriggerSoundEffect = (sfxId: RoomSoundEffectId) => {
    const def = ROOM_SOUND_EFFECTS.find((s) => s.id === sfxId);
    if (!def) return;
    playRoomSoundEffect(sfxId, giftSoundEnabled);
    onSendRoomMessage(room.id, def.chatText, 'sfx');
    setIsSfxTrayOpen(false);
  };

  const handleSpinWheel = () => {
    if (isWheelSpinning) return;
    setIsWheelSpinning(true);
    setWheelOutcome(null);
    const sliceCount = ROOM_WHEEL_SLICES.length;
    const winningIndex = Math.floor(Math.random() * sliceCount);
    const sliceAngle = 360 / sliceCount;
    const extraSpins = 360 * (4 + Math.floor(Math.random() * 2));
    const targetOffset = 360 - (winningIndex * sliceAngle + sliceAngle / 2);
    setWheelRotation((prev) => prev - (prev % 360) + extraSpins + targetOffset);

    window.setTimeout(() => {
      const winner = ROOM_WHEEL_SLICES[winningIndex];
      setIsWheelSpinning(false);
      setWheelOutcome(`${winner.emoji} ${winner.label}`);
      onSendRoomMessage(
        room.id,
        `🎡 Bəxt Çarxı: ${profile.fullName} — "${winner.label}" (${winner.outcomeText})`,
        'game'
      );
    }, 2650);
  };

  const handleRollDice = () => {
    if (isDiceRolling) return;
    setIsDiceRolling(true);
    window.setTimeout(() => {
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      setDiceValues([d1, d2]);
      setIsDiceRolling(false);
      const total = d1 + d2;
      const bonusNote = d1 === d2 ? ' (Qoşa Uğur!)' : '';
      onSendRoomMessage(
        room.id,
        `🎲 Zar Oyunu: ${profile.fullName} zar atdı → [${d1}] + [${d2}] = ${total}${bonusNote}`,
        'game'
      );
    }, 650);
  };

  const handleSelectDjFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (djObjectUrlRef.current) {
      URL.revokeObjectURL(djObjectUrlRef.current);
      djObjectUrlRef.current = null;
    }
    const url = URL.createObjectURL(file);
    djObjectUrlRef.current = url;
    setLocalTrackUrl(url);
    setLocalTrackName(file.name.replace(/\.[^/.]+$/, ''));
    setDjCurrentTime(0);
    setDjDuration(0);
    window.setTimeout(() => {
      const audioEl = djAudioRef.current;
      if (audioEl) {
        audioEl.removeAttribute('data-stream-url');
        audioEl.src = url;
        audioEl.volume = djVolume;
        void audioEl
          .play()
          .then(() => {
            setLocalPlaying(true);
            setStreamStatus('playing');
            onNotify(`🎵 Şəxsi MP3: "${file.name}" səsləndirilir.`, 'success');
          })
          .catch(() => {
            setLocalPlaying(false);
          });
      }
    }, 30);
    e.target.value = '';
  };

  const handleSelectOnlineStation = (station: OnlineMusicStation) => {
    if (!isHostOrAdmin) {
      onNotify('Otaq musiqisini yalnız otaq sahibi və ya admin idarə edə bilər.', 'error');
      return;
    }

    if (djObjectUrlRef.current) {
      URL.revokeObjectURL(djObjectUrlRef.current);
      djObjectUrlRef.current = null;
    }
    setLocalTrackUrl('');
    setLocalTrackName('');
    setLocalPlaying(false);
    setLocalMutedByListener(false);

    const isSameStation =
      room.musicUrl === station.streamUrl || room.musicUrl === station.fallbackUrl;
    const nextPlaying = isSameStation ? !room.isMusicPlaying : true;

    const audioEl = djAudioRef.current;
    if (audioEl) {
      if (nextPlaying) {
        audioEl.setAttribute('data-stream-url', station.streamUrl);
        audioEl.src = station.streamUrl;
        audioEl.volume = djVolume;
        triedFallbackRef.current[station.streamUrl] = false;
        setStreamStatus('loading');
        void audioEl
          .play()
          .then(() => setStreamStatus('playing'))
          .catch(() => setStreamStatus('autoplay_blocked'));
      } else {
        audioEl.pause();
        setStreamStatus('idle');
      }
    }

    onUpdateRoomMusic?.(room.id, {
      musicUrl: station.streamUrl,
      musicTitle: station.title,
      isMusicPlaying: nextPlaying,
    });

    if (nextPlaying) {
      onSendRoomMessage(room.id, `🎵 Onlayn Musiqi: "${station.title}" canlı yayıma qoşuldu!`, 'sfx');
    } else {
      onNotify('Otaq musiqisi dayandırıldı.', 'success');
    }
  };

  const handleToggleSyncPlayPause = () => {
    const audioEl = djAudioRef.current;
    if (localTrackUrl && audioEl) {
      if (localPlaying) {
        audioEl.pause();
        setLocalPlaying(false);
      } else {
        void audioEl
          .play()
          .then(() => setLocalPlaying(true))
          .catch(() => onNotify('Mahnını başlatmaq mümkün olmadı.', 'error'));
      }
      return;
    }

    if (!room.musicUrl) {
      if (isHostOrAdmin) {
        handleSelectOnlineStation(ONLINE_MUSIC_STREAMS[0]);
      } else {
        onNotify('Otaq sahibi hələ musiqi seçməyib.', 'error');
      }
      return;
    }

    if (isHostOrAdmin) {
      const nextPlaying = !room.isMusicPlaying;
      if (audioEl) {
        if (nextPlaying) {
          if (audioEl.getAttribute('data-stream-url') !== room.musicUrl) {
            audioEl.setAttribute('data-stream-url', room.musicUrl);
            audioEl.src = room.musicUrl;
          }
          audioEl.volume = djVolume;
          void audioEl
            .play()
            .then(() => setStreamStatus('playing'))
            .catch(() => setStreamStatus('autoplay_blocked'));
        } else {
          audioEl.pause();
          setStreamStatus('idle');
        }
      }
      onUpdateRoomMusic?.(room.id, {
        musicUrl: room.musicUrl,
        musicTitle: room.musicTitle || 'Onlayn Canlı Musiqi',
        isMusicPlaying: nextPlaying,
      });
    } else {
      // Listener toggles local playback without overriding host's room music
      const nextMuted = !localMutedByListener;
      setLocalMutedByListener(nextMuted);
      if (!nextMuted && audioEl && room.musicUrl) {
        if (audioEl.getAttribute('data-stream-url') !== room.musicUrl) {
          audioEl.setAttribute('data-stream-url', room.musicUrl);
          audioEl.src = room.musicUrl;
        }
        audioEl.volume = djVolume;
        void audioEl
          .play()
          .then(() => setStreamStatus('playing'))
          .catch(() => setStreamStatus('autoplay_blocked'));
      } else if (nextMuted && audioEl) {
        audioEl.pause();
        setStreamStatus('idle');
      }
    }
  };

  const handleResumeAutoplayStream = () => {
    const audioEl = djAudioRef.current;
    if (!audioEl || !room.musicUrl) return;
    setLocalMutedByListener(false);
    if (audioEl.getAttribute('data-stream-url') !== room.musicUrl) {
      audioEl.setAttribute('data-stream-url', room.musicUrl);
      audioEl.src = room.musicUrl;
    }
    audioEl.volume = djVolume;
    setStreamStatus('loading');
    void audioEl
      .play()
      .then(() => setStreamStatus('playing'))
      .catch(() => {
        setStreamStatus('error');
        onNotify('Bu kanalın səs axınına qoşulmaq mümkün olmadı.', 'error');
      });
  };

  const isLocalVoiceDetected = micActive && micVolumeLevel > 0.08;
  const isAnyMusicActive =
    localPlaying || (Boolean(room.musicUrl && room.isMusicPlaying) && !localMutedByListener);
  const hostRawStream = room.ownerId !== profile.id ? getRemoteStreamForUser(room.ownerId) : null;
  const hostRemoteVideo =
    hostRawStream && hostRawStream.getVideoTracks().length > 0 ? hostRawStream : null;
  const zegoActive = zegoReady && mediaPermissionReady && profile.id !== 'guest';
  const effectiveMicOn = zegoActive ? zegoMicOn : micActive;
  const effectiveCamOn = zegoActive ? zegoCamOn : isCameraOn;

  const handleToggleBottomMic = () => {
    if (zegoActive) {
      const next = !zegoMicOn;
      setZegoMicOn(next);
      zegoMicControlRef.current?.(next);
    } else {
      onToggleSeatMute(room.id);
    }
  };

  const handleToggleBottomCam = () => {
    if (zegoActive) {
      const next = !zegoCamOn;
      setZegoCamOn(next);
      zegoCamControlRef.current?.(next);
    } else {
      setIsCameraOn((prev) => !prev);
    }
  };

  const latestRoomMessage = room.messages[room.messages.length - 1];

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#120726] via-[#1B0E36] to-[#080513] flex flex-col">

      {Object.entries(remoteStreams).map(([peerId, stream]) => (
        <audio
          key={peerId}
          autoPlay
          playsInline
          muted={zegoConnected}
          ref={(el) => {
            if (el && el.srcObject !== stream) {
              el.srcObject = stream;
            }
          }}
          className="hidden"
        />
      ))}
      <audio
        ref={djAudioRef}
        preload="none"
        loop={Boolean(localTrackUrl)}
        onPlaying={() => {
          if (!localTrackUrl) setStreamStatus('playing');
        }}
        onWaiting={() => {
          if (!localTrackUrl && room.isMusicPlaying) setStreamStatus('loading');
        }}
        onTimeUpdate={(e) => {
          if (localTrackUrl) setDjCurrentTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          if (localTrackUrl) setDjDuration(e.currentTarget.duration || 0);
        }}
        onEnded={() => {
          if (localTrackUrl) setLocalPlaying(false);
        }}
        onError={() => {
          if (localTrackUrl) return;
          const activeUrl = room.musicUrl?.trim() || '';
          const station = ONLINE_MUSIC_STREAMS.find(
            (s) => s.streamUrl === activeUrl || s.fallbackUrl === activeUrl
          );
          const audioEl = djAudioRef.current;
          if (
            station &&
            audioEl &&
            activeUrl === station.streamUrl &&
            !triedFallbackRef.current[activeUrl]
          ) {
            triedFallbackRef.current[activeUrl] = true;
            audioEl.setAttribute('data-stream-url', station.fallbackUrl);
            audioEl.src = station.fallbackUrl;
            void audioEl
              .play()
              .then(() => setStreamStatus('playing'))
              .catch(() => setStreamStatus('error'));
            return;
          }
          setStreamStatus('error');
        }}
        className="hidden"
      />
      <input
        ref={djFileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.m4a"
        onChange={handleSelectDjFile}
        className="hidden"
      />
      {/* 1. ANIMATED LUXURY STAGE BACKDROP, SPOTLIGHTS & STARDUST PARTICLES */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        {!bgFailed ? (
          <img
            src={theme.imageUrl}
            alt={theme.label}
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="w-full h-full object-cover opacity-40 scale-[1.03] transition-opacity duration-500"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${theme.fallbackGradient}`} />
        )}

        {/* Hina/Sugo Dark Purple & Gold Neon Velvet Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#130728]/90 via-[#1D0F38]/76 to-[#080513]/96" />

        {/* Dual Animated Stage Spotlights */}
        <div
          style={{
            background: `conic-gradient(from 165deg at 50% 0%, transparent 0deg, ${theme.spotlightPrimary} 22deg, transparent 48deg)`,
          }}
          className="absolute -top-8 left-[18%] w-72 sm:w-96 h-[78%] blur-2xl animate-spotlight-left"
        />
        <div
          style={{
            background: `conic-gradient(from 165deg at 50% 0%, transparent 0deg, ${theme.spotlightSecondary} 22deg, transparent 48deg)`,
          }}
          className="absolute -top-8 right-[18%] w-72 sm:w-96 h-[78%] blur-2xl animate-spotlight-right"
        />

        {/* Ambient Center Stage Aura */}
        <div
          className={`absolute inset-x-0 top-12 h-64 bg-gradient-to-b ${theme.stageGlow} blur-2xl`}
        />

        {/* Animated Star-Dust & Sparkle Canvas */}
        <StarDustCanvas colors={theme.particleColors} />
      </div>

      {/* 3. CENTER-SCREEN SWEEPING VIP ENTRANCE GOLDEN RIBBON */}
      {vipRibbon && (
        <div
          key={vipRibbon.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed sm:absolute inset-x-3 top-1/2 -translate-y-1/2 z-40 flex justify-center animate-vip-ribbon"
        >
          <div className="max-w-lg w-full rounded-2xl border-2 border-amber-200/90 bg-gradient-to-r from-amber-500/95 via-yellow-200/95 to-amber-500/95 text-slate-950 px-5 py-3 shadow-[0_0_45px_rgba(251,191,36,0.75)] flex items-center justify-center gap-2.5 text-xs sm:text-sm font-extrabold">
            <Sparkles className="w-4 h-4 shrink-0 text-amber-900" />
            <span className="truncate">👑 {vipRibbon.name} qızıl avtomobillə otağa daxil oldu!</span>
            <Crown className="w-4 h-4 shrink-0 text-amber-900" />
          </div>
        </div>
      )}

      {/* TOP COMPACT RESPONSIVE BAR: Room Name, Wallet (Coins + Almaz), Participants & Exit */}
      <header className="relative z-20 shrink-0 px-3 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 border-b border-white/10 bg-black/55 backdrop-blur-2xl space-y-1.5">
        {/* Row 1: Back + Title + Viewers Pill + Exit */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => {
                zegoLeaveRef.current?.();
                onExitRoom();
              }}
              className="w-9 h-9 rounded-xl border border-white/15 bg-white/[0.08] text-white hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              aria-label="Otaqlara qayıt"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
                  {room.title}
                </h1>
                <LiveEqualizer bars={4} />
              </div>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-slate-300 truncate">
                <span className="font-mono-num text-amber-300 font-semibold shrink-0">
                  {shortRoomId}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{theme.shortLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsParticipantsDrawerOpen(true)}
              className="h-9 px-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              aria-label="İştirakçılar və otaq ayarları"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="font-mono-num">{room.participantCount}</span>
            </button>

            {isHostOrAdmin && onCloseRoom && (
              <button
                type="button"
                onClick={() => {
                  zegoLeaveRef.current?.();
                  onCloseRoom(room.id);
                  onExitRoom();
                }}
                className="hidden sm:inline-flex h-9 px-3 rounded-xl border border-rose-500/60 bg-rose-600/85 text-white hover:bg-rose-600 text-xs font-bold items-center gap-1 cursor-pointer"
                title="Otağı tamamilə bağla"
              >
                <X className="w-3.5 h-3.5" />
                <span>Otağı Bağla</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                zegoLeaveRef.current?.();
                onExitRoom();
              }}
              className="h-9 px-2.5 sm:px-3 rounded-xl border border-white/15 bg-white/[0.08] text-slate-100 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              title="Çıx"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Çıx</span>
            </button>
          </div>
        </div>

        {/* Row 2: Coin Wallet + Host Almaz + Quick Room Tools */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <ZegoWalletHeaderPill
            coins={roomCoins}
            hostDiamonds={hostDiamonds}
            isHost={room.ownerId === profile.id}
            onAddTestCoins={handleAddTestCoins}
          />

          <div className="flex items-center gap-1.5 shrink-0">
            {isHostOrAdmin && onToggleRoomPkBattle && (
              <button
                type="button"
                onClick={() => onToggleRoomPkBattle(room.id, 180)}
                className={`h-7 px-2 rounded-full border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                  pkIsLive
                    ? 'border-rose-400 bg-rose-600 text-white'
                    : 'border-amber-400/50 bg-purple-600/35 text-amber-200'
                }`}
              >
                <Swords className="w-3 h-3" />
                <span>{pkIsLive ? pkCountdownLabel : 'PK'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsParticipantsDrawerOpen(true)}
              className="h-7 px-2.5 rounded-full border border-white/15 bg-white/[0.07] text-slate-200 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3 text-amber-300" />
              <span>Panel</span>
            </button>
          </div>
        </div>
      </header>

      {/* PK / TAÇ SAVAŞI LIVE BATTLE PROGRESS BAR */}
      {pkBattle && (pkIsLive || pkBattle.winner) && (
        <div className="relative z-20 shrink-0 mx-3 sm:mx-5 mt-2 rounded-2xl border border-amber-400/45 bg-gradient-to-r from-sky-950/90 via-[#1c0c3a]/95 to-rose-950/90 backdrop-blur-xl px-3 py-2 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold text-sky-300 font-mono-num truncate">
              🔵 {pkBlueScore}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[10px]">
              <Swords className="w-3 h-3" />
              <span>
                {pkIsLive
                  ? `PK · ${pkCountdownLabel}`
                  : pkBattle.winner === 'blue'
                  ? '🏆 MAVI QALİB!'
                  : pkBattle.winner === 'pink'
                  ? '🏆 ÇƏHRAYI QALİB!'
                  : '🤝 BƏRABƏR'}
              </span>
            </span>
            <span className="font-extrabold text-pink-300 font-mono-num truncate">
              {pkPinkScore} 🔴
            </span>
          </div>
          <div className="relative h-2.5 w-full rounded-full overflow-hidden bg-gradient-to-r from-pink-600 to-rose-500 border border-white/15">
            <div
              style={{ width: `${pkBluePercent}%` }}
              className="h-full bg-gradient-to-r from-sky-400 via-blue-500 to-cyan-400 transition-all duration-300"
            />
          </div>
        </div>
      )}

      {/* MAIN FULLSCREEN ZEGOCLOUD VIDEO/AUDIO STAGE (flex-1 min-h-0 so it fits 100dvh without overflow) */}
      {zegoActive ? (
        <section
          aria-label="Canlı Video və Səs Otağı"
          className="relative z-10 flex-1 min-h-0 w-full overflow-hidden bg-[#070B16]/70"
        >
          <ZegoRoomContainer
            roomID={cleanZegoRoomId(room.id, 'pultok1')}
            userID={profile.id}
            userName={profile.fullName || profile.username || 'İstifadəçi'}
            isVideo={true}
            scenarioMode="live_room"
            role={room.ownerId === profile.id ? 'host' : 'cohost'}
            micOnWhenJoining={true}
            appID={zegoCreds.appId}
            serverSecret={zegoCreds.serverSecret}
            leaveControlRef={zegoLeaveRef}
            micControlRef={zegoMicControlRef}
            camControlRef={zegoCamControlRef}
            commandControlRef={zegoCommandRef}
            onInRoomCommand={handleZegoInRoomCommand}
            onJoined={handleZegoJoined}
            onLeave={handleZegoLeft}
            suppressErrorAlert={true}
            onError={(msg) => onNotify(msg, 'error')}
            className="w-full h-full relative overflow-hidden"
          />

          {/* Compact floating last-message preview pill (tap to open Chat Drawer) */}
          {latestRoomMessage && !isChatDrawerOpen && (
            <button
              type="button"
              onClick={() => setIsChatDrawerOpen(true)}
              className="absolute left-3 bottom-3 z-20 max-w-[78%] sm:max-w-sm rounded-full border border-white/15 bg-black/65 backdrop-blur-md px-3 py-1.5 text-left text-[11px] text-slate-100 flex items-center gap-1.5 shadow-lg cursor-pointer hover:bg-black/80"
            >
              <MessageCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                <strong className="text-amber-300 mr-1">{latestRoomMessage.senderName}:</strong>
                {latestRoomMessage.text}
              </span>
            </button>
          )}
        </section>
      ) : (
        /* FALLBACK THRONE & SEATS WHEN GUEST OR ZEGO NOT READY */
        <section
          aria-label="3D Qızıl Qanadlı Kral Taxtı və VIP Mikrofon Oturacaqları"
          className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 pt-4 pb-4 space-y-5"
        >
        {/* HOST 3D GOLDEN WINGED ROYAL THRONE */}
        <div className="flex flex-col items-center">
          <div className="relative flex items-center justify-center w-full max-w-sm">
            {/* Custom Inline SVG 3D Golden Wings Behind Throne */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 140"
              className="w-[300px] sm:w-[340px] h-auto pointer-events-none select-none drop-shadow-[0_0_24px_rgba(251,191,36,0.55)] animate-throne-3d"
            >
              <defs>
                <linearGradient id="wingGoldLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="50%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#92400E" />
                </linearGradient>
                <linearGradient id="wingGoldRight" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="50%" stopColor="#F59E0B" />
                  <stop offset="100%" stopColor="#92400E" />
                </linearGradient>
              </defs>
              {/* Left Wing Feathers */}
              <path
                d="M145 78 C105 32, 42 16, 12 24 C36 44, 62 56, 98 72 C58 58, 30 56, 22 62 C52 76, 86 84, 118 90 C84 86, 56 88, 44 96 C78 104, 118 104, 148 98 Z"
                fill="url(#wingGoldLeft)"
                opacity="0.9"
              />
              {/* Right Wing Feathers */}
              <path
                d="M215 78 C255 32, 318 16, 348 24 C324 44, 298 56, 262 72 C302 58, 330 56, 338 62 C308 76, 274 84, 242 90 C276 86, 304 88, 316 96 C282 104, 242 104, 212 98 Z"
                fill="url(#wingGoldRight)"
                opacity="0.9"
              />
              {/* 3D Golden Pedestal Arc */}
              <ellipse
                cx="180"
                cy="118"
                rx="78"
                ry="12"
                fill="rgba(251, 191, 36, 0.22)"
                stroke="#FBBF24"
                strokeWidth="1.5"
              />
            </svg>

            {/* Centered Host Crowned Avatar Pedestal */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  if (room.ownerId === profile.id) {
                    onToggleSeatMute(room.id);
                  } else {
                    setSelectedGiftRecipientId(room.ownerId);
                    onNotify(
                      `Otaq sahibi ${room.ownerName} hədiyyə alıcısı seçildi.`,
                      'success'
                    );
                  }
                }}
                className="relative w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-full p-[3px] bg-gradient-to-tr from-amber-500 via-yellow-200 to-amber-400 shadow-[0_0_34px_rgba(251,191,36,0.75)] cursor-pointer transition-transform hover:scale-105"
                aria-label={`Otaq sahibi ${room.ownerName}`}
              >
                {!hostMuted &&
                  (room.ownerId !== profile.id || isLocalVoiceDetected || zegoConnected) && (
                    <>
                      <span
                        aria-hidden="true"
                        style={
                          room.ownerId === profile.id && micVolumeLevel > 0
                            ? { transform: `scale(${1 + micVolumeLevel * 0.22})` }
                            : undefined
                        }
                        className="absolute -inset-2.5 rounded-full border-2 border-amber-300/80 animate-voice-ring pointer-events-none transition-transform"
                      />
                      <span
                        aria-hidden="true"
                        style={{ animationDelay: '0.65s' }}
                        className="absolute -inset-2.5 rounded-full border border-emerald-300/60 animate-voice-ring pointer-events-none"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -top-2 -left-4 text-xs animate-seat-sparkle pointer-events-none"
                      >
                        ✨
                      </span>
                      <span
                        aria-hidden="true"
                        style={{ animationDelay: '0.8s' }}
                        className="absolute -top-2 -right-4 text-xs animate-seat-sparkle pointer-events-none"
                      >
                        💖
                      </span>
                    </>
                  )}

                {room.ownerId === profile.id &&
                localCamStream &&
                localCamStream.getVideoTracks().length > 0 &&
                isCameraOn ? (
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(el) => {
                      if (el && el.srcObject !== localCamStream) {
                        el.srcObject = localCamStream;
                      }
                    }}
                    className="w-full h-full rounded-full object-cover scale-x-[-1] border-2 border-[#060913]"
                  />
                ) : hostRemoteVideo ? (
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(el) => {
                      if (el && el.srcObject !== hostRemoteVideo) {
                        el.srcObject = hostRemoteVideo;
                      }
                    }}
                    className="w-full h-full rounded-full object-cover border-2 border-[#060913]"
                  />
                ) : (
                  <img
                    src={room.ownerAvatarUrl || profile.avatarUrl}
                    alt={room.ownerName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover border-2 border-[#060913]"
                  />
                )}

                <span
                  className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-200 text-slate-950 flex items-center justify-center shadow-lg border-2 border-[#060913]"
                  title="Qızıl Qanadlı Kral Taxtı"
                >
                  <Crown className="w-4 h-4" />
                </span>

                <span
                  className={`absolute -bottom-1 -right-1 w-7 h-7 rounded-full border-2 border-[#060913] flex items-center justify-center shadow ${
                    hostMuted
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-400 text-slate-950'
                  }`}
                >
                  {hostMuted ? (
                    <MicOff className="w-3.5 h-3.5" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>
            </div>
          </div>

          <div className="text-center -mt-1">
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
              className="text-sm sm:text-base font-extrabold text-white hover:text-amber-300 tracking-tight cursor-pointer transition-colors"
            >
              {room.ownerName}
            </button>
            <p className="text-[11px] font-semibold text-amber-300/95">
              Qızıl Qanadlı Kral Taxtı ·{' '}
              {giftRecipientId === room.ownerId
                ? 'Hədiyyə Alıcısı'
                : 'Hədiyyə üçün toxun'}
            </p>
            <span className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/45 text-[11px] font-mono-num font-bold text-amber-300">
              🪙 {room.hostCoinsEarned || 0} Sikkə
            </span>
          </div>
        </div>

        {/* 8 OR 12 GLOWING VIP MICROPHONE SEATS IN 4-COLUMN GRID */}
        <div className="max-w-xl mx-auto">
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {eightSeats.map((seat) => {
              const isMine = seat.occupantId === profile.id;
              const isOccupied = Boolean(seat.occupantId);
              const isLocked = Boolean(seat.isLocked || room.seatsLocked) && !isOccupied;
              const isGiftTarget = isOccupied && seat.occupantId === giftRecipientId;
              const isSpeaking =
                isOccupied &&
                !seat.isMuted &&
                (!isMine || isLocalVoiceDetected || zegoConnected);
              const popActive = justSatSeat === seat.seatNumber;

              return (
                <div
                  key={seat.seatNumber}
                  className="min-w-0 flex flex-col items-center gap-1.5"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => handleSeatPress(seat.seatNumber)}
                      className={`relative w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        popActive ? 'animate-seat-pop' : ''
                      } ${
                        isOccupied
                          ? isGiftTarget
                            ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-[#060913] bg-[#151E35] shadow-[0_0_26px_rgba(251,191,36,0.55)]'
                            : seat.isMuted
                            ? 'border-2 border-slate-500/75 bg-[#101728]'
                            : 'border-2 border-amber-300 bg-[#151E35] shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                          : isLocked
                          ? 'border border-amber-400/45 bg-black/55 text-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.12)] hover:border-amber-300'
                          : 'border border-amber-300/45 bg-white/[0.06] backdrop-blur-md text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.18)] hover:border-emerald-300 hover:text-emerald-300 hover:bg-emerald-500/15'
                      }`}
                      aria-label={
                        isOccupied
                          ? `${seat.occupantName} - VIP Taxt #${seat.seatNumber}`
                          : isLocked
                          ? `Kilidli VIP Taxt #${seat.seatNumber}`
                          : `Boş VIP Taxt #${seat.seatNumber}`
                      }
                    >
                      {/* Pulsing Neon Voice Rings & Floating Heart/Star Sparkles when real speech / live audio active */}
                      {isSpeaking && (
                        <>
                          <span
                            aria-hidden="true"
                            style={
                              isMine && micVolumeLevel > 0
                                ? { transform: `scale(${1 + micVolumeLevel * 0.24})` }
                                : undefined
                            }
                            className="absolute -inset-2 rounded-full border-2 border-amber-300/80 animate-voice-ring pointer-events-none transition-transform"
                          />
                          <span
                            aria-hidden="true"
                            style={{ animationDelay: '0.55s' }}
                            className="absolute -inset-2 rounded-full border border-emerald-400/70 animate-voice-ring pointer-events-none"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute -top-2 -left-2 text-[11px] animate-seat-sparkle pointer-events-none"
                          >
                            💖
                          </span>
                          <span
                            aria-hidden="true"
                            style={{ animationDelay: '0.75s' }}
                            className="absolute -top-2 -right-2 text-[11px] animate-seat-sparkle pointer-events-none"
                          >
                            ⭐
                          </span>
                        </>
                      )}

                      {isOccupied ? (
                        <>
                          {isMine &&
                          localCamStream &&
                          localCamStream.getVideoTracks().length > 0 &&
                          isCameraOn ? (
                            <video
                              autoPlay
                              muted
                              playsInline
                              ref={(el) => {
                                if (el && el.srcObject !== localCamStream) {
                                  el.srcObject = localCamStream;
                                }
                              }}
                              className="w-full h-full rounded-full object-cover scale-x-[-1]"
                            />
                          ) : (() => {
                            const seatRemoteStream = getRemoteStreamForUser(seat.occupantId);
                            const seatHasVideo =
                              seatRemoteStream && seatRemoteStream.getVideoTracks().length > 0;
                            return seatHasVideo ? (
                              <video
                                autoPlay
                                muted
                                playsInline
                                ref={(el) => {
                                  if (el && el.srcObject !== seatRemoteStream) {
                                    el.srcObject = seatRemoteStream;
                                  }
                                }}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <img
                                src={seat.occupantAvatarUrl || profile.avatarUrl}
                                alt={seat.occupantName || 'İştirakçı'}
                                referrerPolicy="no-referrer"
                                className="w-full h-full rounded-full object-cover"
                              />
                            );
                          })()}
                          {seat.occupantIsVip && (
                            <span
                              title="VIP Üzv"
                              className="absolute -top-1.5 -left-1 w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-200 text-slate-950 flex items-center justify-center shadow border border-[#060913]"
                            >
                              <Crown className="w-2.5 h-2.5" />
                            </span>
                          )}
                          <span
                            className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-[#060913] flex items-center justify-center ${
                              seat.isMuted
                                ? 'bg-rose-500 text-white'
                                : 'bg-emerald-400 text-slate-950'
                            }`}
                          >
                            {seat.isMuted ? (
                              <MicOff className="w-2.5 h-2.5" />
                            ) : (
                              <Mic className="w-2.5 h-2.5" />
                            )}
                          </span>
                        </>
                      ) : isLocked ? (
                        <Lock className="w-4 h-4 text-amber-300" />
                      ) : (
                        <Plus className="w-5 h-5" />
                      )}
                    </button>

                    {/* Host/Admin quick lock/unlock corner toggle on unoccupied seat */}
                    {isHostOrAdmin && !isOccupied && onToggleSeatLock && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSeatLock(room.id, seat.seatNumber);
                        }}
                        title={isLocked ? 'Oturacağı aç' : 'Oturacağı kilidlə'}
                        aria-label={isLocked ? 'Oturacağı aç' : 'Oturacağı kilidlə'}
                        className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#060913] border border-amber-300/40 text-amber-300 flex items-center justify-center hover:bg-amber-400 hover:text-slate-950 cursor-pointer"
                      >
                        {isLocked ? (
                          <Unlock className="w-2.5 h-2.5" />
                        ) : (
                          <Lock className="w-2.5 h-2.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Seat Number, Occupant Label & Live Coin Counter */}
                  <div className="flex flex-col items-center gap-0.5 max-w-[88px]">
                    <div className="flex items-center gap-1 max-w-full">
                      <span className="font-mono-num text-[10px] font-bold text-amber-300 shrink-0">
                        #{seat.seatNumber}
                      </span>
                      {isOccupied ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenUserProfile?.({
                              id: seat.occupantId,
                              fullName: seat.occupantName,
                              avatarUrl: seat.occupantAvatarUrl,
                              isVip: seat.occupantIsVip,
                            })
                          }
                          className="text-[11px] font-medium text-slate-200 hover:text-amber-300 truncate cursor-pointer transition-colors"
                        >
                          {isMine ? 'Siz' : seat.occupantName?.split(' ')[0]}
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-200 truncate">
                          {isLocked ? 'Kilidli' : 'Boş'}
                        </span>
                      )}
                    </div>
                    {isOccupied && (
                      <span className="font-mono-num text-[10px] font-bold text-amber-300 bg-purple-950/80 border border-amber-400/30 rounded-full px-1.5 py-0.2">
                        🪙 {seat.coinsEarned || 0}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        </section>
      )}

      {/* MOBILE-FIRST SAFE-AREA BOTTOM ACTION BAR (Mikrofon, Kamera, Çat, PK, İştirakçılar, Hədiyyə) */}
      <footer className="relative z-30 shrink-0 w-full px-2 sm:px-4 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-black/85 backdrop-blur-2xl">
        <div className="grid grid-cols-6 sm:flex sm:items-center sm:justify-center gap-1 sm:gap-2.5 max-w-2xl mx-auto">
          {/* Mikrofon */}
          <button
            type="button"
            onClick={handleToggleBottomMic}
            aria-label={effectiveMicOn ? 'Mikrofonu söndür' : 'Mikrofonu aç'}
            className={`min-h-[46px] px-1 sm:px-3 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95 ${
              effectiveMicOn
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-rose-400/60 bg-rose-600/80 text-white'
            }`}
          >
            {effectiveMicOn ? <Mic className="w-4 h-4 shrink-0" /> : <MicOff className="w-4 h-4 shrink-0" />}
            <span className="text-[9px] sm:text-xs font-bold leading-none">
              {effectiveMicOn ? 'Mikrofon' : 'Səssiz'}
            </span>
          </button>

          {/* Kamera */}
          <button
            type="button"
            onClick={handleToggleBottomCam}
            aria-label={effectiveCamOn ? 'Kameranı söndür' : 'Kameranı aç'}
            className={`min-h-[46px] px-1 sm:px-3 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95 ${
              effectiveCamOn
                ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                : 'border-white/15 bg-white/[0.08] text-slate-300 hover:bg-white/15'
            }`}
          >
            {effectiveCamOn ? <Video className="w-4 h-4 shrink-0" /> : <VideoOff className="w-4 h-4 shrink-0" />}
            <span className="text-[9px] sm:text-xs font-bold leading-none">
              Kamera
            </span>
          </button>

          {/* Çat (Drawer Toggle + Unread Badge) */}
          <button
            type="button"
            onClick={() => setIsChatDrawerOpen(true)}
            aria-label="Canlı Çatı Aç"
            className="relative min-h-[46px] px-1 sm:px-3 rounded-2xl border border-white/15 bg-white/[0.08] text-slate-100 hover:bg-white/15 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <MessageCircle className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-[9px] sm:text-xs font-bold leading-none">Çat</span>
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center shadow">
                {unreadChatCount > 9 ? '9+' : unreadChatCount}
              </span>
            )}
          </button>

          {/* PK Savaşı (1v1 Battle) */}
          <button
            type="button"
            onClick={() => {
              if (isHostOrAdmin) {
                onToggleRoomPkBattle?.(room.id, 180);
              } else {
                onNotify(
                  pkIsLive
                    ? `PK Savaşı gedir! Qalan vaxt: ${pkCountdownLabel}`
                    : 'PK döyüşünü yalnız otaq sahibi başlada bilər.'
                );
              }
            }}
            aria-label={pkIsLive ? 'PK Döyüşü Aktivdir' : 'PK Başlat'}
            className={`min-h-[46px] px-1 sm:px-3 rounded-2xl border flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95 ${
              pkIsLive
                ? 'border-rose-400 bg-rose-600/90 text-white animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.6)]'
                : 'border-amber-400/40 bg-gradient-to-br from-indigo-950/90 via-purple-950/80 to-slate-900 text-amber-300 hover:border-amber-400/70'
            }`}
          >
            <Swords className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="text-[9px] sm:text-xs font-black leading-none">
              {pkIsLive ? pkCountdownLabel : 'PK'}
            </span>
          </button>

          {/* İştirakçılar / Alətlər Drawer */}
          <button
            type="button"
            onClick={() => setIsParticipantsDrawerOpen(true)}
            aria-label="İştirakçılar və Otaq Paneli"
            className="min-h-[46px] px-1 sm:px-3 rounded-2xl border border-white/15 bg-white/[0.08] text-slate-100 hover:bg-white/15 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <Users className="w-4 h-4 text-purple-300 shrink-0" />
            <span className="text-[9px] sm:text-xs font-bold leading-none truncate max-w-full">
              İştirakçı
            </span>
          </button>

          {/* Hədiyyə (Opens Mobile Bottom Sheet Gift Drawer) */}
          <button
            type="button"
            onClick={() => setIsZegoGiftDrawerOpen(true)}
            aria-label="Hədiyyə Göndər"
            className="min-h-[46px] px-1 sm:px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 cursor-pointer transition-all hover:brightness-105 active:scale-95 shadow-[0_0_20px_rgba(251,191,36,0.45)]"
          >
            <Gift className="w-4 h-4 shrink-0 stroke-[2.3]" />
            <span className="text-[9px] sm:text-xs font-extrabold leading-none">Hədiyyə</span>
          </button>
        </div>
      </footer>

      {/* TOGGLEABLE MOBILE-FIRST CHAT DRAWER / MODAL */}
      {isChatDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm flex items-end sm:items-stretch sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Otaq Çatı"
          onClick={() => setIsChatDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[400px] h-[74dvh] sm:h-full rounded-t-3xl sm:rounded-none sm:border-l border-t sm:border-t-0 border-white/15 bg-[#0A0F20]/95 backdrop-blur-2xl flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mt-2.5 sm:hidden shrink-0" />

            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-amber-300" />
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  Canlı Söhbət
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsStickerTrayOpen((v) => !v);
                    setIsSfxTrayOpen(false);
                  }}
                  aria-label="Emoji və Stiker"
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${
                    isStickerTrayOpen
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-white/15 bg-white/[0.06] text-amber-200'
                  }`}
                >
                  <Smile className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsChatDrawerOpen(false)}
                  aria-label="Çatı bağla"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Messages */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2 no-scrollbar">
              {room.messages.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  İlk mesajı göndər və söhbətə başla!
                </p>
              ) : (
                room.messages.map((msg) => {
                  if (msg.type === 'vip_entry') {
                    return (
                      <div
                        key={msg.id}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-amber-300/45 bg-gradient-to-r from-amber-500/30 via-yellow-400/20 to-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-200"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="break-words">{msg.text}</span>
                      </div>
                    );
                  }
                  if (msg.type === 'gift') {
                    return (
                      <div
                        key={msg.id}
                        className="inline-flex max-w-full items-center gap-2 rounded-xl border border-rose-400/45 bg-gradient-to-r from-rose-500/25 via-amber-500/20 to-emerald-500/20 px-3 py-1.5 text-xs font-bold text-amber-100"
                      >
                        <span className="text-base shrink-0">{msg.giftEmoji || '🎁'}</span>
                        <span className="break-words">{msg.text}</span>
                      </div>
                    );
                  }
                  if (msg.type === 'game' || msg.type === 'sfx') {
                    return (
                      <div
                        key={msg.id}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                      >
                        <span className="break-words">{msg.text}</span>
                      </div>
                    );
                  }
                  if (msg.type === 'system') {
                    return (
                      <p
                        key={msg.id}
                        className="text-[11px] text-slate-300/85 bg-white/[0.06] rounded-lg px-2.5 py-1 inline-block"
                      >
                        {msg.text}
                      </p>
                    );
                  }
                  const nameColor = getUsernameColorClass(msg.senderId || msg.senderName);
                  const senderSpent = userSpentMap.get(msg.senderId) || 0;
                  const vipLvl = getUserVipLevel(senderSpent);
                  return (
                    <div key={msg.id} className="flex items-start">
                      <div className="max-w-full rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs sm:text-[13px] text-slate-100 leading-snug">
                        <span className="inline-flex items-center gap-1 mr-1.5 align-baseline">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-black border ${vipLvl.badgeClass} inline-flex items-center gap-0.5`}
                          >
                            <span>{vipLvl.icon}</span>
                            <span>{vipLvl.label}</span>
                          </span>
                          {msg.senderIsVip && (
                            <span className="inline-flex items-center gap-0.5 text-amber-300 font-extrabold text-[10px]">
                              <Crown className="w-3 h-3 text-amber-300" />
                              <span>VIP</span>
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onOpenUserProfile?.({
                                id: msg.senderId,
                                fullName: msg.senderName,
                                isVip: msg.senderIsVip,
                              })
                            }
                            className={`font-bold hover:underline cursor-pointer ${nameColor}`}
                          >
                            {msg.senderName}:
                          </button>
                        </span>
                        <span className="text-white/95 break-words">{msg.text}</span>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {isStickerTrayOpen && (
              <div className="px-3 py-2 border-t border-white/10 bg-black/50 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                {ROOM_QUICK_STICKERS.map((sticker) => (
                  <button
                    key={sticker}
                    type="button"
                    onClick={() => {
                      onSendRoomMessage(room.id, `${sticker} ${sticker}`, 'chat');
                      setIsStickerTrayOpen(false);
                    }}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-amber-400/20 border border-white/10 text-lg flex items-center justify-center cursor-pointer shrink-0"
                    aria-label={`Stiker ${sticker}`}
                  >
                    {sticker}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleChatSubmit}
              className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-black/60 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Mesaj yaz..."
                className="min-w-0 flex-1 h-11 rounded-full border border-white/15 bg-white/[0.08] px-4 text-xs sm:text-sm text-white placeholder:text-slate-300/75 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!chatDraft.trim()}
                aria-label="Mesaj göndər"
                className="w-11 h-11 rounded-full bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-45 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TOGGLEABLE MOBILE-FIRST PARTICIPANTS, SEATS, MUSIC & HOST CONTROLS DRAWER */}
      {isParticipantsDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm flex items-end sm:items-stretch sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="İştirakçılar və Otaq Paneli"
          onClick={() => setIsParticipantsDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[420px] max-h-[84dvh] sm:max-h-full sm:h-full rounded-t-3xl sm:rounded-none sm:border-l border-t sm:border-t-0 border-white/15 bg-[#0A0F20]/96 backdrop-blur-2xl flex flex-col overflow-hidden animate-sheet-up shadow-2xl"
          >
            <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mt-2.5 sm:hidden shrink-0" />

            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-300" />
                <h2 className="font-display text-sm sm:text-base font-bold text-white">
                  İştirakçılar &amp; Otaq Alətləri ({room.participantCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsParticipantsDrawerOpen(false)}
                aria-label="Paneli bağla"
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
              {/* Host & Top 3 Gifters */}
              <div className="rounded-2xl border border-amber-400/30 bg-white/[0.04] p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={room.ownerAvatarUrl || profile.avatarUrl}
                    alt={room.ownerName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-full object-cover border-2 border-amber-400 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white truncate">{room.ownerName}</p>
                    <p className="text-[11px] text-amber-300 font-semibold">
                      Otaq Sahibi · 💎 {hostDiamonds} Almaz
                    </p>
                  </div>
                </div>
                {topThreeGifters.length > 0 && (
                  <div className="flex items-center -space-x-1.5 shrink-0">
                    {topThreeGifters.map((gifter) => (
                      <img
                        key={gifter.id}
                        src={gifter.avatarUrl}
                        alt={gifter.name}
                        title={`${gifter.name} (${gifter.coins} Sikkə)`}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-full object-cover border border-amber-300"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Occupied & Available Seats List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">
                    Kürsülər ({occupiedSeats.length}/{activeSeatCount})
                  </span>
                  {mySeat && (
                    <button
                      type="button"
                      onClick={() => onJoinLeaveSeat(room.id, mySeat.seatNumber)}
                      className="text-[11px] font-bold text-rose-300 hover:underline cursor-pointer"
                    >
                      Kürsüdən En
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {eightSeats.map((seat) => {
                    const isOccupied = Boolean(seat.occupantId);
                    const isMine = seat.occupantId === profile.id;
                    const isLocked = Boolean(seat.isLocked || room.seatsLocked) && !isOccupied;
                    return (
                      <button
                        key={seat.seatNumber}
                        type="button"
                        onClick={() => handleSeatPress(seat.seatNumber)}
                        className={`rounded-xl border p-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                          isMine
                            ? 'border-amber-400 bg-amber-400/15'
                            : isOccupied
                            ? 'border-white/20 bg-white/[0.06]'
                            : 'border-white/10 bg-white/[0.03] hover:border-amber-400/40'
                        }`}
                      >
                        {isOccupied ? (
                          <img
                            src={seat.occupantAvatarUrl || profile.avatarUrl}
                            alt={seat.occupantName || 'Üzv'}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover border border-amber-300"
                          />
                        ) : isLocked ? (
                          <Lock className="w-4 h-4 text-amber-300 my-2" />
                        ) : (
                          <Plus className="w-4 h-4 text-emerald-300 my-2" />
                        )}
                        <span className="text-[10px] font-semibold text-slate-200 truncate w-full text-center">
                          {isOccupied ? (isMine ? 'Siz' : seat.occupantName?.split(' ')[0]) : `#${seat.seatNumber}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Participants List with Host Moderation */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200">
                    Otaq İştirakçıları ({roomParticipantsList.length})
                  </span>
                  {isHostOrAdmin && (
                    <span className="text-[10px] text-amber-300 font-semibold">
                      İdarə etmək üçün toxunun
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {roomParticipantsList.map((p) => {
                    const isMe = p.id === profile.id;
                    const spent = userSpentMap.get(p.id) || 0;
                    const vipLvl = getUserVipLevel(spent);

                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          if (isHostOrAdmin && !isMe && !p.isHost) {
                            setModerationTargetUser(p);
                          }
                        }}
                        className={`rounded-xl border p-2 flex items-center justify-between gap-2 transition-colors ${
                          isHostOrAdmin && !isMe && !p.isHost
                            ? 'border-white/10 bg-white/[0.04] hover:border-amber-400/40 hover:bg-white/[0.08] cursor-pointer'
                            : 'border-white/5 bg-white/[0.02]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={p.avatarUrl}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover border border-white/20 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-bold text-white truncate">{p.name}</p>
                              {p.isHost && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 text-[9px] font-black border border-amber-400/40">
                                  HOST
                                </span>
                              )}
                              {p.inSeat && (
                                <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[9px] font-bold border border-purple-400/30">
                                  #{p.inSeat} Kürsü
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span
                                className={`px-1.5 py-0.2 rounded text-[9px] font-black border ${vipLvl.badgeClass} inline-flex items-center gap-0.5`}
                              >
                                <span>{vipLvl.icon}</span>
                                <span>{vipLvl.label}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {isHostOrAdmin && !isMe && !p.isHost && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setModerationTargetUser(p);
                            }}
                            className="px-2 py-1 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-bold hover:bg-amber-400/25 shrink-0 cursor-pointer"
                          >
                            İdarə Et
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Entertainment: Music / Sound Effects & Mini Games */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsSfxTrayOpen((v) => !v)}
                  className="py-2.5 px-3 rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Music2 className="w-4 h-4" />
                  <span>{isSfxTrayOpen ? 'Musiqini Bağla' : '24/7 Musiqi'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsParticipantsDrawerOpen(false);
                    setIsMiniGameOpen(true);
                  }}
                  className="py-2.5 px-3 rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  <span>Bəxt Çarxı / Zar</span>
                </button>
              </div>

              {onOpenGamesHub && (
                <button
                  type="button"
                  onClick={() => {
                    setIsParticipantsDrawerOpen(false);
                    onOpenGamesHub();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Oyunlar Mərkəzinə Keç</span>
                </button>
              )}

              {/* Embedded Music Player inside Drawer */}
              {isSfxTrayOpen && (
                <div className="rounded-2xl border border-amber-400/35 bg-black/50 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Disc3 className={`w-5 h-5 text-amber-300 shrink-0 ${isAnyMusicActive ? 'animate-spin' : ''}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {localTrackUrl ? localTrackName : room.musicTitle || 'Onlayn Musiqi'}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {localTrackUrl
                            ? `${formatTrackDuration(djCurrentTime)} / ${formatTrackDuration(djDuration)}`
                            : streamStatus === 'autoplay_blocked'
                            ? 'Səsi açmaq üçün Oxut basın'
                            : isAnyMusicActive
                            ? 'Canlı yayımdadır'
                            : 'Kanal seçin'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleSyncPlayPause}
                        className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 flex items-center justify-center cursor-pointer"
                      >
                        {isAnyMusicActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => djFileInputRef.current?.click()}
                        className="px-2 h-8 rounded-lg bg-white/10 text-xs font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>MP3</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={djVolume}
                      onChange={(e) => setDjVolume(Number(e.target.value))}
                      className="flex-1 accent-emerald-400"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {ONLINE_MUSIC_STREAMS.map((station) => (
                      <button
                        key={station.id}
                        type="button"
                        onClick={() => handleSelectOnlineStation(station)}
                        className="px-2.5 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:border-amber-400/40 text-left text-xs font-semibold text-slate-200 flex items-center justify-between cursor-pointer"
                      >
                        <span className="truncate">{station.label}</span>
                        <span className="text-[10px] text-amber-300">{station.badge}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ROOM_SOUND_EFFECTS.map((sfx) => (
                      <button
                        key={sfx.id}
                        type="button"
                        onClick={() => handleTriggerSoundEffect(sfx.id)}
                        className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-bold text-white cursor-pointer"
                      >
                        {sfx.emoji} {sfx.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Host Management Controls */}
              {isHostOrAdmin && (
                <div className="space-y-2.5 pt-2 border-t border-white/10">
                  <p className="text-xs font-bold text-amber-300">Otaq İdarəetməsi</p>
                  <div className="grid grid-cols-2 gap-2">
                    {onToggleRoomPkBattle && (
                      <button
                        type="button"
                        onClick={() => onToggleRoomPkBattle(room.id, 180)}
                        className="py-2 px-3 rounded-xl border border-amber-400/40 bg-purple-600/25 text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>{pkIsLive ? 'PK Bitir' : 'PK Başlat'}</span>
                      </button>
                    )}
                    {onToggleRoomSeatCount && (
                      <button
                        type="button"
                        onClick={() => onToggleRoomSeatCount(room.id)}
                        className="py-2 px-3 rounded-xl border border-purple-400/40 bg-purple-500/15 text-purple-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{activeSeatCount} Yer</span>
                      </button>
                    )}
                    {onUpdateRoomTheme && (
                      <button
                        type="button"
                        onClick={() => setIsThemePickerOpen((v) => !v)}
                        className="py-2 px-3 rounded-xl border border-white/15 bg-white/[0.06] text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Palette className="w-3.5 h-3.5" />
                        <span>Səhnə Teması</span>
                      </button>
                    )}
                    {onToggleSeatLock && (
                      <button
                        type="button"
                        onClick={() => onToggleSeatLock(room.id)}
                        className="py-2 px-3 rounded-xl border border-white/15 bg-white/[0.06] text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {room.seatsLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        <span>{room.seatsLocked ? 'Kilidi Aç' : 'Kilidlə'}</span>
                      </button>
                    )}
                  </div>

                  {isThemePickerOpen && onUpdateRoomTheme && (
                    <div className="grid grid-cols-2 gap-2">
                      {ROOM_THEME_LIST.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            onUpdateRoomTheme(room.id, t.id);
                            setIsThemePickerOpen(false);
                          }}
                          className={`relative rounded-xl overflow-hidden border h-14 p-2 text-left flex flex-col justify-end cursor-pointer ${
                            theme.id === t.id ? 'border-amber-300 ring-2 ring-amber-400/60' : 'border-white/15'
                          }`}
                        >
                          <img src={t.imageUrl} alt={t.label} referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/60" />
                          <span className="relative z-10 text-[10px] font-bold text-white truncate">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {onUpdateRoomEntryPrice && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[0, 10, 20, 50].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setEntryFeeDraft(preset)}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                            entryFeeDraft === preset
                              ? 'border-amber-400 bg-amber-400 text-slate-950'
                              : 'border-white/15 bg-white/5 text-slate-200'
                          }`}
                        >
                          {preset === 0 ? 'Pulsuz' : `${preset}`}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onUpdateRoomEntryPrice(room.id, entryFeeDraft)}
                        className="ml-auto px-3 py-1 rounded-lg bg-emerald-400 text-slate-950 text-[11px] font-extrabold cursor-pointer"
                      >
                        Qiyməti Saxla
                      </button>
                    </div>
                  )}

                  {onCloseRoom && (
                    <button
                      type="button"
                      onClick={() => {
                        zegoLeaveRef.current?.();
                        onCloseRoom(room.id);
                        onExitRoom();
                      }}
                      className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Otağı Tamamilə Bağla</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Autoplay Unlock Banner if music is blocked */}
      {streamStatus === 'autoplay_blocked' && room.isMusicPlaying && room.musicUrl && (
        <button
          type="button"
          onClick={handleResumeAutoplayStream}
          className="fixed top-24 left-1/2 -translate-x-1/2 z-30 rounded-full border border-emerald-400/60 bg-emerald-600/90 text-white px-4 py-1.5 text-xs font-bold shadow-lg cursor-pointer"
        >
          🎵 Canlı Musiqini Dinlə
        </button>
      )}

      {/* 3. BOTTOM FROSTED-GLASS GIFT PANEL (Gül 10, Ürək 50, Qızıl Tac 200, Lüks Superkar / Alov Qüllələri 1000) */}
      {isGiftSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="VIP Hədiyyə Paneli"
          onClick={() => setIsGiftSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-amber-400/40 bg-[#0B1121]/92 backdrop-blur-2xl p-5 space-y-4 shadow-[0_-10px_60px_rgba(0,0,0,0.75)]"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />

            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2">
                  <span>🎁 VIP Hədiyyə Göndər</span>
                </h2>
                <p className="text-xs text-slate-300">
                  Balans:{' '}
                  <span className="font-mono-num font-bold text-amber-300">
                    {profile.coins} Sikkə
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsGiftSheetOpen(false)}
                aria-label="Bağla"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Recipient selector */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
              <span className="text-xs text-slate-300 shrink-0">Alıcı:</span>
              <select
                value={giftRecipientId}
                onChange={(e) => setSelectedGiftRecipientId(e.target.value)}
                aria-label="Hədiyyə alıcısı"
                className="min-w-0 flex-1 bg-transparent text-xs font-bold text-amber-200 focus:outline-none text-right"
              >
                <option value={room.ownerId} className="bg-[#0B1121] text-white">
                  👑 Otaq Sahibi: {room.ownerName}
                </option>
                {occupiedSeats
                  .filter((s) => s.occupantId !== room.ownerId)
                  .map((s) => (
                    <option
                      key={s.seatNumber}
                      value={s.occupantId}
                      className="bg-[#0B1121] text-white"
                    >
                      🎤 Taxt #{s.seatNumber}: {s.occupantName}
                    </option>
                  ))}
              </select>
            </div>

            {/* PK Team Support Selector when PK is Live */}
            {pkIsLive && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPkTeam('blue')}
                  className={`py-2 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                    (selectedPkTeam || 'blue') === 'blue'
                      ? 'border-sky-400 bg-sky-500/25 text-sky-200 shadow-[0_0_14px_rgba(56,189,248,0.35)]'
                      : 'border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  🔵 Mavi Komanda ({pkBlueScore} 🪙)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPkTeam('pink')}
                  className={`py-2 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                    selectedPkTeam === 'pink'
                      ? 'border-pink-400 bg-pink-500/25 text-pink-200 shadow-[0_0_14px_rgba(244,63,94,0.35)]'
                      : 'border-white/10 bg-white/[0.04] text-slate-300'
                  }`}
                >
                  🔴 Çəhrayı Komanda ({pkPinkScore} 🪙)
                </button>
              </div>
            )}

            {/* 3D-Style Featured Luxury Trio: Golden Car, Crown, Rocket */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                ✨ 3D Lüks Hədiyyələr
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'supercar',
                    emoji: '🏎️',
                    label: 'Qızıl Avtomobil',
                    cost: 180,
                    gradient: 'from-amber-500/35 via-yellow-500/20 to-orange-600/30 border-amber-300/60',
                  },
                  {
                    id: 'crown',
                    emoji: '👑',
                    label: 'Kral Tacı',
                    cost: 200,
                    gradient: 'from-purple-500/35 via-amber-400/25 to-pink-500/30 border-amber-400/70',
                  },
                  {
                    id: 'rocket',
                    emoji: '🚀',
                    label: 'Qızıl Raket',
                    cost: 420,
                    gradient: 'from-sky-500/30 via-purple-600/30 to-rose-500/30 border-cyan-300/60',
                  },
                ].map((vipGift) => (
                  <button
                    key={vipGift.id}
                    type="button"
                    onClick={() => {
                      const res = onSendRoomGift(
                        room.id,
                        giftRecipientId,
                        giftRecipientName,
                        vipGift.id,
                        selectedPkTeam
                      );
                      if (res.ok) setIsGiftSheetOpen(false);
                    }}
                    className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br ${vipGift.gradient} p-3 text-center shadow-[0_10px_25px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer`}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-white/15 blur-xl group-hover:bg-amber-300/25 transition-colors"
                    />
                    <div className="relative text-3xl sm:text-4xl drop-shadow-[0_6px_14px_rgba(251,191,36,0.65)] group-hover:scale-110 transition-transform">
                      {vipGift.emoji}
                    </div>
                    <p className="relative text-[11px] font-extrabold text-white mt-1.5 truncate">
                      {vipGift.label}
                    </p>
                    <p className="relative font-mono-num text-[11px] font-black text-amber-300 mt-0.5">
                      {vipGift.cost} Sikkə
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Signature Luxury Gifts Grid */}
            <div className="grid grid-cols-2 gap-3">
              {ROOM_SIGNATURE_GIFTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const res = onSendRoomGift(
                      room.id,
                      giftRecipientId,
                      giftRecipientName,
                      item.id,
                      selectedPkTeam
                    );
                    if (res.ok) {
                      setIsGiftSheetOpen(false);
                    }
                  }}
                  className={`rounded-2xl border bg-gradient-to-br ${item.glowClass} p-3.5 text-left hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer flex items-center gap-3`}
                >
                  <span className="text-3xl sm:text-4xl drop-shadow">{item.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white leading-tight line-clamp-2">
                      {item.label}
                    </p>
                    <p className="font-mono-num text-xs font-extrabold text-amber-300 mt-1">
                      {item.cost} Sikkə
                    </p>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsGiftSheetOpen(false);
                setIsFullGiftModalOpen(true);
              }}
              className="w-full py-3 rounded-xl border border-amber-400/40 bg-white/[0.05] hover:bg-amber-400/15 text-xs font-bold text-amber-200 cursor-pointer transition-colors"
            >
              Bütün 45 Animasiyalı Hədiyyə Kataloqunu Aç
            </button>
          </div>
        </div>
      )}

      {/* Stage 2: Virtual Gift Drawer (4 Gifts + Göndər) & Real-Time Burst Animation */}
      <ZegoGiftDrawerModal
        isOpen={isZegoGiftDrawerOpen}
        coins={roomCoins}
        onAddTestCoins={handleAddTestCoins}
        onSendGift={handleSendZegoGift}
        onClose={() => setIsZegoGiftDrawerOpen(false)}
      />

      <ZegoGiftBurstOverlay giftEvent={activeGiftOverlay} />

      {/* Full 45-Gift Catalog Modal */}
      <GiftPickerModal
        isOpen={isFullGiftModalOpen}
        targetCreatorName={giftRecipientName}
        targetPostTitle={`VIP Otaq: ${room.title}`}
        userCoins={profile.coins}
        soundEnabled={giftSoundEnabled}
        onToggleSound={onToggleGiftSound}
        onSelectGift={(giftId) => {
          const res = onSendRoomGift(
            room.id,
            giftRecipientId,
            giftRecipientName,
            giftId,
            selectedPkTeam
          );
          if (res.ok) setIsFullGiftModalOpen(false);
        }}
        onPreviewGift={(gift) => onPreviewGift(gift, giftRecipientName)}
        onClose={() => setIsFullGiftModalOpen(false)}
      />

      {/* In-Room Mini-Game Modal: Bəxt Çarxı & Zar Oyunu */}
      {isMiniGameOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Otaq Daxili Mini Oyun"
        >
          <div className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-[#0D1325] overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-white/10 bg-[#070B16] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Dices className="w-5 h-5 text-amber-400" />
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  Bəxt Çarxı &amp; Zar Oyunu
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsMiniGameOpen(false)}
                aria-label="Bağla"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070B16] border border-white/10">
                <button
                  type="button"
                  onClick={() => setMiniGameTab('wheel')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    miniGameTab === 'wheel'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🎡 Bəxt Çarxı
                </button>
                <button
                  type="button"
                  onClick={() => setMiniGameTab('dice')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    miniGameTab === 'dice'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🎲 Zar Oyunu
                </button>
              </div>

              {miniGameTab === 'wheel' ? (
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute -top-3 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow"
                    />
                    <div
                      style={{
                        transform: `rotate(${wheelRotation}deg)`,
                        transition: 'transform 2.6s cubic-bezier(0.16, 1, 0.3, 1)',
                        background: `conic-gradient(${ROOM_WHEEL_SLICES.map(
                          (s, i) =>
                            `${s.color} ${(i * 100) / ROOM_WHEEL_SLICES.length}% ${
                              ((i + 1) * 100) / ROOM_WHEEL_SLICES.length
                            }%`
                        ).join(', ')})`,
                      }}
                      className="w-52 h-52 rounded-full border-4 border-amber-300 shadow-[0_0_35px_rgba(251,191,36,0.35)] relative flex items-center justify-center"
                    >
                      <div className="w-14 h-14 rounded-full bg-[#070B16] border-2 border-amber-300 flex items-center justify-center text-amber-300 shadow-lg">
                        <Crown className="w-6 h-6" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 w-full text-[11px] text-slate-300">
                    {ROOM_WHEEL_SLICES.map((slice) => (
                      <div
                        key={slice.label}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.04]"
                      >
                        <span>{slice.emoji}</span>
                        <span className="truncate">{slice.label}</span>
                      </div>
                    ))}
                  </div>

                  {wheelOutcome && (
                    <p className="text-sm font-bold text-amber-300 text-center">
                      Nəticə: {wheelOutcome} — otaq çatına göndərildi!
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleSpinWheel}
                    disabled={isWheelSpinning}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-sm font-extrabold hover:brightness-105 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <RotateCw className={`w-4 h-4 ${isWheelSpinning ? 'animate-spin' : ''}`} />
                    <span>{isWheelSpinning ? 'Fırlanır...' : 'Çarxı Fırlat'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-5 py-2">
                  <div className="flex items-center justify-center gap-5">
                    {diceValues.map((val, i) => (
                      <div
                        key={i}
                        className={`w-20 h-20 rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-[#1C2438] to-[#070B16] shadow-[0_0_24px_rgba(251,191,36,0.22)] flex items-center justify-center font-mono-num text-4xl font-extrabold text-amber-300 transition-transform ${
                          isDiceRolling ? 'scale-110 rotate-12' : 'scale-100 rotate-0'
                        }`}
                      >
                        {val}
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-slate-300 text-center">
                    Cəm:{' '}
                    <span className="font-mono-num font-bold text-emerald-300">
                      {diceValues[0] + diceValues[1]}
                    </span>{' '}
                    {diceValues[0] === diceValues[1] && '· Qoşa!'} · Nəticə bütün otaq
                    iştirakçıları üçün paylaşılar.
                  </p>

                  <button
                    type="button"
                    onClick={handleRollDice}
                    disabled={isDiceRolling}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 text-sm font-extrabold hover:brightness-105 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Dices className="w-4 h-4" />
                    <span>{isDiceRolling ? 'Atılır...' : 'Zar At'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CANLI PK QALİBİ POPUP ANIMASIYASI */}
      {pkWinnerOverlay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-sm rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-[#1C1236] via-[#0E0720] to-[#070B16] p-6 text-center shadow-[0_0_50px_rgba(251,191,36,0.5)] overflow-hidden">
            <div className="absolute -top-12 -left-12 w-36 h-36 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-12 -right-12 w-36 h-36 rounded-full bg-rose-500/20 blur-2xl pointer-events-none" />

            <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center text-slate-950 shadow-2xl mb-4 animate-bounce">
              <Trophy className="w-10 h-10" />
            </div>

            <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-black uppercase tracking-wider inline-block mb-2">
              🏆 Canlı PK Nəticəsi
            </span>

            <h3 className="font-display text-xl sm:text-2xl font-black text-white mb-2">
              {pkWinnerOverlay.winner === 'blue'
                ? '🔵 MAVİ KOMANDA QALİB GƏLDİ!'
                : pkWinnerOverlay.winner === 'pink'
                ? '🔴 ÇƏHRAYI KOMANDA QALİB GƏLDİ!'
                : '🤝 BƏRABƏRƏ BİTDİ!'}
            </h3>

            <div className="flex items-center justify-center gap-4 my-4 py-2 px-4 rounded-2xl bg-white/[0.06] border border-white/10 font-mono-num text-lg font-black">
              <span className="text-sky-400">🔵 {pkWinnerOverlay.blueScore}</span>
              <span className="text-slate-500">VS</span>
              <span className="text-rose-400">{pkWinnerOverlay.pinkScore} 🔴</span>
            </div>

            <p className="text-xs text-slate-300 mb-5">
              Təbriklər! Bütün hədiyyə göndərən və dəstək olan iştirakçılara təşəkkür edirik!
            </p>

            <button
              type="button"
              onClick={() => setPkWinnerOverlay(null)}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-sm font-black hover:brightness-105 active:scale-95 shadow-[0_0_20px_rgba(251,191,36,0.4)] cursor-pointer"
            >
              Əla, Davam Et!
            </button>
          </div>
        </div>
      )}

      {/* HOST MODERATION ACTION MODAL (Mute, Səhnəyə Dəvət, Otaqdan Çıxar) */}
      {moderationTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setModerationTargetUser(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-white/15 bg-gradient-to-b from-[#151B2E] to-[#0A0F20] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl animate-sheet-up space-y-4"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={moderationTargetUser.avatarUrl || profile.avatarUrl}
                  alt={moderationTargetUser.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-amber-400"
                />
                <div>
                  <h4 className="text-base font-bold text-white">{moderationTargetUser.name}</h4>
                  <p className="text-xs text-amber-300 font-semibold">Otaq İştirakçısı İdarəetməsi</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModerationTargetUser(null)}
                className="w-8 h-8 rounded-full bg-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-2">
              {/* Co-host / Mikrofon ver */}
              <button
                type="button"
                onClick={() => handleExecuteModeration('invite_cohost')}
                className="min-h-[48px] px-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-sm font-bold flex items-center gap-3 hover:bg-emerald-500/25 active:scale-98 cursor-pointer"
              >
                <Mic className="w-5 h-5 text-emerald-400 shrink-0" />
                <div className="text-left">
                  <div>Səhnəyə Dəvət Et (Co-Host / Mikrofon ver)</div>
                  <div className="text-[11px] text-emerald-300/80 font-normal">
                    İştirakçıya sərbəst danışmaq icazəsi ver
                  </div>
                </div>
              </button>

              {/* Səsi bağla (Mute) */}
              <button
                type="button"
                onClick={() => handleExecuteModeration('mute')}
                className="min-h-[48px] px-4 rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-200 text-sm font-bold flex items-center gap-3 hover:bg-amber-500/25 active:scale-98 cursor-pointer"
              >
                <MicOff className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="text-left">
                  <div>Səsi Bağla (Mute)</div>
                  <div className="text-[11px] text-amber-300/80 font-normal">
                    İştirakçının mikrofonunu dərhal səssizə al
                  </div>
                </div>
              </button>

              {/* Otaqdan çıxar (Kick) */}
              <button
                type="button"
                onClick={() => handleExecuteModeration('kick')}
                className="min-h-[48px] px-4 rounded-xl border border-rose-500/40 bg-rose-600/20 text-rose-200 text-sm font-bold flex items-center gap-3 hover:bg-rose-600/30 active:scale-98 cursor-pointer"
              >
                <UserMinus className="w-5 h-5 text-rose-400 shrink-0" />
                <div className="text-left">
                  <div>Otaqdan Çıxar (Kick)</div>
                  <div className="text-[11px] text-rose-300/80 font-normal">
                    İştirakçını otaqdan kənarlaşdır və çıxar
                  </div>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModerationTargetUser(null)}
              className="w-full py-2.5 rounded-xl bg-white/[0.08] text-slate-300 hover:text-white text-xs font-semibold cursor-pointer"
            >
              Ləğv et
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
