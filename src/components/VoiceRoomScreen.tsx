import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Ban,
  Camera,
  CameraOff,
  Check,
  Coins,
  Crown,
  Dices,
  Flag,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  Mic,
  MicOff,
  Music2,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  Smile,
  Sparkles,
  Swords,
  UserX,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useZegoVoiceRoom } from '../hooks/useZegoVoiceRoom';
import { sanitizeSafeUrl, sanitizeText } from '../lib/security';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchRoomMessages,
  fetchRoomSeats,
  mapRoomMessageFromRow,
  normalizeVoiceRoomTheme,
  parsePkStateFromRow,
  syncInsertRoomMessage,
  type RoomSeatRow,
} from '../lib/supabaseSync';
import { cleanZegoUserId } from '../lib/zegocloud';
import type {
  GiftCategory,
  GiftDefinition,
  PkBattleState,
  RoomChatMessage,
  UserProfile,
  VoiceRoom,
  VoiceRoomTheme,
} from '../types/pultok';
import { CameraPaywallModal, CameraTrialCountdownBadge } from './CameraPaywallModal';
import { GiftDrawerSheet, type GiftCurrencyType, type GiftRecipientOption } from './GiftDrawerSheet';
import { LuxuryGiftIcon3D } from './LuxuryGiftIcon3D';
import { PkArenaHud, type PkComboBannerState } from './PkArenaHud';
import { PkResultModal, type PkResultBannerState } from './PkResultModal';
import { ReportUserModal } from './ReportUserModal';
import { GameHubModal, QuizModal } from './RoomExtrasModals';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';

interface ThemePaletteConfig {
  label: string;
  subtitle: string;
  swatchClass: string;
  baseBg: string;
  auroraPrimary: string;
  auroraSecondary: string;
  glassPanel: string;
  seatRing: string;
  seatFloorGlow: string;
  throneRing: string;
  particleColors: string[];
}

const LUXURY_THEMES: Record<VoiceRoomTheme, ThemePaletteConfig> = {
  gold_palace: {
    label: 'Qızıl Saray',
    subtitle: 'Qızılı-qara kral sarayı',
    swatchClass: 'from-amber-400 via-yellow-500 to-stone-900',
    baseBg: 'from-[#1B0E24] via-[#0E0815] to-[#06040A]',
    auroraPrimary: 'from-amber-500/30 via-yellow-400/15 to-transparent',
    auroraSecondary: 'from-purple-600/25 via-amber-500/15 to-transparent',
    glassPanel: 'bg-[#120B1C]/50 border-amber-400/25 backdrop-blur-xl',
    seatRing: 'from-amber-300 via-yellow-500 to-amber-700',
    seatFloorGlow: 'shadow-[0_6px_22px_rgba(251,191,36,0.42)] border-amber-400/45',
    throneRing: 'from-amber-200 via-amber-400 to-yellow-600',
    particleColors: ['#FDE047', '#F59E0B', '#FEF9C3', '#C084FC'],
  },
  neon_night: {
    label: 'Neon Gecə',
    subtitle: 'Kiber bənövşəyi-mavi',
    swatchClass: 'from-cyan-400 via-indigo-500 to-fuchsia-600',
    baseBg: 'from-[#0C1038] via-[#070B24] to-[#040612]',
    auroraPrimary: 'from-fuchsia-500/30 via-indigo-500/20 to-transparent',
    auroraSecondary: 'from-cyan-400/28 via-blue-600/18 to-transparent',
    glassPanel: 'bg-[#0B102E]/50 border-cyan-400/25 backdrop-blur-xl',
    seatRing: 'from-cyan-300 via-indigo-400 to-fuchsia-500',
    seatFloorGlow: 'shadow-[0_6px_22px_rgba(56,189,248,0.45)] border-cyan-400/45',
    throneRing: 'from-cyan-300 via-violet-400 to-fuchsia-500',
    particleColors: ['#38BDF8', '#E879F9', '#818CF8', '#FFFFFF'],
  },
  ruby_vip: {
    label: 'Yaqut VIP',
    subtitle: 'Tünd qırmızı-qızılı',
    swatchClass: 'from-rose-600 via-red-700 to-amber-400',
    baseBg: 'from-[#2E0916] via-[#18050D] to-[#0A0307]',
    auroraPrimary: 'from-rose-600/32 via-red-500/18 to-transparent',
    auroraSecondary: 'from-amber-400/25 via-rose-500/15 to-transparent',
    glassPanel: 'bg-[#210812]/50 border-rose-400/25 backdrop-blur-xl',
    seatRing: 'from-rose-400 via-red-500 to-amber-400',
    seatFloorGlow: 'shadow-[0_6px_22px_rgba(244,63,94,0.45)] border-rose-400/45',
    throneRing: 'from-amber-300 via-rose-500 to-red-700',
    particleColors: ['#FB7185', '#FBBF24', '#FDA4AF', '#FDE047'],
  },
  emerald_night: {
    label: 'Zümrüd Gecə',
    subtitle: 'Zümrüd yaşılı və qızıl',
    swatchClass: 'from-emerald-400 via-teal-600 to-amber-300',
    baseBg: 'from-[#06241B] via-[#041511] to-[#030A08]',
    auroraPrimary: 'from-emerald-500/28 via-teal-400/18 to-transparent',
    auroraSecondary: 'from-amber-400/20 via-emerald-400/15 to-transparent',
    glassPanel: 'bg-[#061D17]/50 border-emerald-400/25 backdrop-blur-xl',
    seatRing: 'from-emerald-300 via-teal-400 to-amber-300',
    seatFloorGlow: 'shadow-[0_6px_22px_rgba(16,185,129,0.45)] border-emerald-400/45',
    throneRing: 'from-amber-200 via-emerald-400 to-teal-600',
    particleColors: ['#34D399', '#FDE047', '#2DD4BF', '#A7F3D0'],
  },
};

interface RadioPreset {
  id: string;
  lang: 'az' | 'tr' | 'ru';
  langLabel: string;
  flag: string;
  title: string;
  genre: string;
  url: string;
}

const RADIO_PRESETS: RadioPreset[] = [
  {
    id: 'az_xezer',
    lang: 'az',
    langLabel: 'Azəri',
    flag: '🇦🇿',
    title: 'Xəzər FM · Bakı Hit',
    genre: 'Azəri Pop & Hitlər',
    url: 'https://s40.myradiostream.com/:22546/listen.mp3?',
  },
  {
    id: 'az_asan',
    lang: 'az',
    langLabel: 'Azəri',
    flag: '🇦🇿',
    title: 'ASAN Radio 100.0 FM',
    genre: 'Azərbaycan 24/7',
    url: 'https://play.asanradio.az/',
  },
  {
    id: 'az_autolife',
    lang: 'az',
    langLabel: 'Azəri',
    flag: '🇦🇿',
    title: 'AutoLife Baku Mix',
    genre: 'Bakı Klub & Pop',
    url: 'https://radio.autoliferadio.com:8005/radio',
  },
  {
    id: 'tr_joy',
    lang: 'tr',
    langLabel: 'Türk',
    flag: '🇹🇷',
    title: 'Joy Türk FM',
    genre: 'Türkçə Pop & Akustik',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JOY_TURK_SC?/',
  },
  {
    id: 'tr_super',
    lang: 'tr',
    langLabel: 'Türk',
    flag: '🇹🇷',
    title: 'Süper FM Türkiyə',
    genre: 'Türkçə Hit Musiqi',
    url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/SUPER2_SC?/',
  },
  {
    id: 'tr_alem',
    lang: 'tr',
    langLabel: 'Türk',
    flag: '🇹🇷',
    title: 'Alem FM Canlı',
    genre: 'Türk Pop & Arabesk',
    url: 'https://turkmedya.radyotvonline.net/alemfmaac',
  },
  {
    id: 'ru_europa',
    lang: 'ru',
    langLabel: 'Rus',
    flag: '🇷🇺',
    title: 'Europa Plus Hit',
    genre: 'Rus & Dünya Hitləri',
    url: 'https://europaplus.hostingradio.ru:8030/ep128',
  },
  {
    id: 'ru_rusradio',
    lang: 'ru',
    langLabel: 'Rus',
    flag: '🇷🇺',
    title: 'Русское Радио',
    genre: 'Rus Pop Klassika',
    url: 'https://rusradio.hostingradio.ru/rusradio96.aacp',
  },
  {
    id: 'ru_dfm',
    lang: 'ru',
    langLabel: 'Rus',
    flag: '🇷🇺',
    title: 'DFM Dance Club',
    genre: 'Rus Rəqs & Remix',
    url: 'https://dfm.hostingradio.ru/dfm128.mp3',
  },
];

const CHAT_EMOJIS = [
  '😊',
  '❤️',
  '🔥',
  '👑',
  '💎',
  '🎉',
  '🌹',
  '👏',
  '😍',
  '🤣',
  '🥳',
  '✨',
  '🎶',
  '🥂',
  '💃',
  '🕺',
  '🚀',
  '🏆',
  '🙌',
  '💯',
];

const PK_DURATION_SEC = 180;
const CHEST_DURATION_SEC = 180;
const SPIN_WHEEL_COST = 50;

export interface SpinWheelPrize {
  id: string;
  type: 'coins' | 'gift';
  label: string;
  emoji: string;
  amountCoins: number;
  giftId?: string;
}

const SPIN_WHEEL_PRIZES: SpinWheelPrize[] = [
  { id: 'spin_c25', type: 'coins', label: '+25 Sikkə', emoji: '🪙', amountCoins: 25 },
  { id: 'spin_g_rose', type: 'gift', label: 'Qızılgül', emoji: '🌹', amountCoins: 10, giftId: 'flower' },
  { id: 'spin_c50', type: 'coins', label: '+50 Sikkə', emoji: '💰', amountCoins: 50 },
  { id: 'spin_g_heart', type: 'gift', label: 'Ürək', emoji: '💖', amountCoins: 50, giftId: 'heart' },
  { id: 'spin_c100', type: 'coins', label: '+100 Sikkə', emoji: '✨', amountCoins: 100 },
  { id: 'spin_g_mic', type: 'gift', label: 'Mikrofon', emoji: '🎤', amountCoins: 100, giftId: 'mic' },
  { id: 'spin_c200', type: 'coins', label: '+200 Sikkə', emoji: '💎', amountCoins: 200 },
  { id: 'spin_g_tower', type: 'gift', label: 'Alov Qülləsi', emoji: '🌆', amountCoins: 300, giftId: 'baku_towers' },
  { id: 'spin_c500', type: 'coins', label: '+500 Cekpot', emoji: '🏎️', amountCoins: 500 },
];

interface VoiceRoomScreenProps {
  room: VoiceRoom;
  currentUser: UserProfile;
  giftCatalog?: GiftDefinition[];
  onExit: () => void;
  onEndRoom?: (roomId: string) => void;
  onSyncRoomSeats?: (roomId: string, rows: RoomSeatRow[]) => void;
  onSitInSeat: (roomId: string, seatNumber: number) => void;
  onLeaveSeat: (roomId: string) => void;
  onToggleSeatMute: (roomId: string) => void;
  onToggleSeatCamera?: (roomId: string, isCameraOn: boolean) => void;
  onHostToggleSeatMute?: (roomId: string, seatNumber: number, mute: boolean) => void;
  onHostKickUser?: (
    roomId: string,
    seatNumber: number,
    userId: string,
    userName: string
  ) => void;
  onHostReportOrBlockUser?: (
    roomId: string,
    userId: string,
    userName: string,
    action: 'report' | 'block'
  ) => void;
  onSpinLuckyWheel?: (
    roomId: string,
    prize: SpinWheelPrize
  ) => Promise<boolean> | boolean;
  onSendMessage: (roomId: string, text: string) => boolean | void;
  onSendGift: (
    roomId: string,
    gift: GiftDefinition,
    recipientOverride?: { userId?: string; userName: string },
    currency?: GiftCurrencyType
  ) => boolean | Promise<boolean>;
  onUpdateRoomSettings?: (
    roomId: string,
    updates: {
      theme?: VoiceRoomTheme;
      musicUrl?: string;
      musicTitle?: string;
    }
  ) => void;
  onUpdateRoomPkState?: (roomId: string, pkState: PkBattleState | null) => void;
  onClaimTreasureChest?: () => void;
  onOpenPublicProfile?: (userId: string, fallbackName?: string) => void;
  onRemoteGiftReceived?: (payload: {
    id: string;
    senderName: string;
    recipientName?: string;
    giftId?: string;
    giftName?: string;
    giftEmoji?: string;
    giftCost?: number;
    giftCategory?: GiftCategory;
    text: string;
  }) => void;
  onOpenWallet: () => void;
  onPayForVideoAccess?: (cost?: number) => Promise<boolean> | boolean;
  onReportUser?: (payload: {
    reportedUserId: string;
    reportedUserName: string;
    reportedUserUsername?: string;
    reason: string;
    details?: string;
  }) => void;
  onQuizRewardClaimed?: (newCoins?: number, added?: number) => void;
}

export const VoiceRoomScreen: React.FC<VoiceRoomScreenProps> = ({
  room,
  currentUser,
  giftCatalog,
  onExit,
  onEndRoom,
  onSyncRoomSeats,
  onSitInSeat,
  onLeaveSeat,
  onToggleSeatMute,
  onToggleSeatCamera,
  onHostToggleSeatMute,
  onHostKickUser,
  onHostReportOrBlockUser,
  onSpinLuckyWheel,
  onSendMessage,
  onSendGift,
  onUpdateRoomSettings,
  onUpdateRoomPkState,
  onClaimTreasureChest,
  onOpenPublicProfile,
  onRemoteGiftReceived,
  onOpenWallet,
  onPayForVideoAccess,
  onReportUser,
  onQuizRewardClaimed,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [dbRoomMessages, setDbRoomMessages] = useState<RoomChatMessage[]>([]);

  // 20s Free Seat Camera Trial & 50 Gold Coins Paywall (Microphone audio is always 100% free)
  const [cameraTrialSec, setCameraTrialSec] = useState(20);
  const [isVideoPaid, setIsVideoPaid] = useState(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const [moderationTarget, setModerationTarget] = useState<{
    seatNumber: number;
    userId: string;
    userName: string;
    avatarUrl?: string;
    isMuted: boolean;
  } | null>(null);

  const [isSpinWheelOpen, setIsSpinWheelOpen] = useState(false);
  const [spinActiveIndex, setSpinActiveIndex] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState<{
    label: string;
    emoji: string;
    subtext: string;
  } | null>(null);

  const [roomTheme, setRoomTheme] = useState<VoiceRoomTheme>(() =>
    normalizeVoiceRoomTheme(room.theme)
  );
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);

  // 24/7 Online Music Player State
  const [musicUrl, setMusicUrl] = useState<string>(room.musicUrl || '');
  const [musicTitle, setMusicTitle] = useState<string>(room.musicTitle || '');
  const [isMusicMutedLocal, setIsMusicMutedLocal] = useState(false);
  const [musicAutoplayBlocked, setMusicAutoplayBlocked] = useState(false);
  const [musicStreamError, setMusicStreamError] = useState('');
  const [isMusicModalOpen, setIsMusicModalOpen] = useState(false);
  const [musicLangTab, setMusicLangTab] = useState<'az' | 'tr' | 'ru'>('az');

  // VIP Entrance Ribbon State
  const [vipEntranceBanner, setVipEntranceBanner] = useState<{
    id: string;
    name: string;
    isVip: boolean;
  } | null>(null);

  // PK State
  const [pkState, setPkState] = useState<PkBattleState | null>(
    room.pkState || null
  );
  const [pkNowMs, setPkNowMs] = useState(() => Date.now());
  const [pkComboBanner, setPkComboBanner] = useState<PkComboBannerState | null>(
    null
  );
  const [pkWinnerBanner, setPkWinnerBanner] =
    useState<PkResultBannerState | null>(null);
  const [seatNotice, setSeatNotice] = useState<string | null>(null);
  const [selectedGiftTargetId, setSelectedGiftTargetId] = useState<string>(
    () => room.ownerId || 'host'
  );

  // Treasure Chest (+20 coins after 3 minutes in room)
  const [chestSeconds, setChestSeconds] = useState(0);
  const [chestJustClaimed, setChestJustClaimed] = useState(false);

  const [isGameHubOpen, setIsGameHubOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isReportRoomOpen, setIsReportRoomOpen] = useState(false);
  const [translatedRoomMsgs, setTranslatedRoomMsgs] = useState<Record<string, string>>({});
  const [translateLang, setTranslateLang] = useState<'az' | 'tr' | 'en' | 'ru' | 'ar'>('az');

  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const hasScrolledInitRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const stardustCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const roomChannelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(
    null
  );
  const seatNoticeTimerRef = useRef<number | null>(null);
  const entranceTimerRef = useRef<number | null>(null);
  const spinTimersRef = useRef<number[]>([]);
  const pkComboTrackerRef = useRef<{
    side: 'red' | 'blue' | null;
    count: number;
    lastAtMs: number;
  }>({ side: null, count: 0, lastAtMs: 0 });
  const pkComboHideTimerRef = useRef<number | null>(null);
  const pkResultHideTimerRef = useRef<number | null>(null);

  const isRoomHost = currentUser.id === room.ownerId;
  const rawSeats = Array.isArray(room?.seats) ? room.seats : [];
  const safeSeats = useMemo(
    () =>
      Array.from({ length: 10 }, (_, idx) => {
        const found = rawSeats.find((s) => s.seatNumber === idx + 1) || rawSeats[idx];
        return (
          found || {
            seatNumber: idx + 1,
            isMuted: true,
            isCameraOn: false,
            isHost: false,
          }
        );
      }),
    [rawSeats]
  );
  const mySeat = safeSeats.find((s) => s.occupantId === currentUser.id) || null;
  const isSeated = Boolean(mySeat);
  const isMicActive = Boolean(mySeat && !mySeat.isMuted);
  const ownerSeat = safeSeats.find((s) => s.occupantId === room.ownerId) || null;
  const isOwnerSpeaking = Boolean(ownerSeat && !ownerSeat.isMuted);

  const seat1 = safeSeats[0];
  const seat2 = safeSeats[1];

  // Sync incoming room props (theme & music from live_rooms Realtime)
  useEffect(() => {
    if (room.theme) {
      setRoomTheme(normalizeVoiceRoomTheme(room.theme));
    }
  }, [room.theme]);

  useEffect(() => {
    if (room.musicUrl !== undefined) {
      setMusicUrl(room.musicUrl || '');
      setMusicStreamError('');
    }
    if (room.musicTitle !== undefined) {
      setMusicTitle(room.musicTitle || '');
    }
  }, [room.musicUrl, room.musicTitle]);

  useEffect(() => {
    if (room.pkState?.active) {
      setPkState(room.pkState);
    }
  }, [room.pkState]);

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
    cameraFacing,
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

  // Stardust Canvas Particle Field matching active luxury theme
  useEffect(() => {
    const canvas = stardustCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const palette = LUXURY_THEMES[roomTheme].particleColors;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 42 }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.15 + Math.random() * 0.35),
      phase: Math.random() * Math.PI * 2,
      color: palette[idx % palette.length],
    }));

    let raf = 0;
    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        m.phase += 0.03;
        if (m.y < -10) {
          m.y = window.innerHeight + 10;
          m.x = Math.random() * window.innerWidth;
        }
        if (m.x < -10) m.x = window.innerWidth + 10;
        if (m.x > window.innerWidth + 10) m.x = -10;

        const alpha = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color;
        ctx.shadowColor = m.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, [roomTheme]);

  // 24/7 Room Music Playback Effect
  useEffect(() => {
    const audioEl = musicAudioRef.current;
    if (!audioEl) return;

    if (!musicUrl) {
      audioEl.pause();
      audioEl.removeAttribute('src');
      setMusicAutoplayBlocked(false);
      return;
    }

    audioEl.src = musicUrl;
    audioEl.muted = isMusicMutedLocal;
    audioEl.volume = isMusicMutedLocal ? 0 : 0.48;
    setMusicStreamError('');

    if (isMusicMutedLocal) {
      audioEl.pause();
      setMusicAutoplayBlocked(false);
      return;
    }

    audioEl
      .play()
      .then(() => {
        setMusicAutoplayBlocked(false);
      })
      .catch(() => {
        setMusicAutoplayBlocked(true);
      });
  }, [musicUrl, isMusicMutedLocal]);

  const pkRemainingSec = useMemo(() => {
    if (!pkState?.active) return 0;
    const elapsed = Math.floor((pkNowMs - pkState.startedAtMs) / 1000);
    return Math.max(0, pkState.durationSec - elapsed);
  }, [pkState, pkNowMs]);

  const triggerPkCombo = (
    side: 'red' | 'blue',
    senderName: string,
    emoji = '🎁'
  ) => {
    const now = Date.now();
    const prev = pkComboTrackerRef.current;
    const withinStreak = prev.side === side && now - prev.lastAtMs <= 12000;
    const nextCount = withinStreak ? prev.count + 1 : 1;
    pkComboTrackerRef.current = { side, count: nextCount, lastAtMs: now };

    if (nextCount >= 2) {
      if (pkComboHideTimerRef.current) {
        window.clearTimeout(pkComboHideTimerRef.current);
      }
      setPkComboBanner({
        id: `combo_${now}_${nextCount}`,
        count: nextCount,
        side,
        senderName,
        emoji,
      });
      pkComboHideTimerRef.current = window.setTimeout(() => {
        setPkComboBanner(null);
      }, 2800);
    }
  };

  const finalizePkBattle = (
    overrideScores?: { s1: number; s2: number },
    shouldBroadcast = true
  ) => {
    if (!pkState?.active) return;
    const s1 =
      typeof overrideScores?.s1 === 'number'
        ? overrideScores.s1
        : pkState.seat1Score;
    const s2 =
      typeof overrideScores?.s2 === 'number'
        ? overrideScores.s2
        : pkState.seat2Score;
    const seat1Label = seat1?.occupantName || room.ownerName || '1-ci Yer';
    const seat2Label = seat2?.occupantName || '2-ci Yer';
    const winnerSide: 'red' | 'blue' | 'draw' =
      s1 > s2 ? 'red' : s2 > s1 ? 'blue' : 'draw';
    const winnerName =
      winnerSide === 'red'
        ? seat1Label
        : winnerSide === 'blue'
        ? seat2Label
        : 'Bərabərlik!';
    const endedAt = Date.now();
    const pkApi = (
      window as unknown as {
        PulTokPkControl?: {
          endPk?: (roomId: string, state: PkBattleState, scores?: { s1: number; s2: number }) => PkBattleState;
        };
      }
    ).PulTokPkControl;
    const endedPk: PkBattleState = pkApi?.endPk
      ? pkApi.endPk(room.id, pkState, { s1, s2 })
      : {
          ...pkState,
          active: false,
          seat1Score: s1,
          seat2Score: s2,
          winnerSide,
          winnerName,
          endedAtMs: endedAt,
        };

    setPkState(endedPk);
    setPkComboBanner(null);
    setPkWinnerBanner({
      winnerName,
      winnerSide,
      leftName: seat1Label,
      rightName: seat2Label,
      leftAvatar: seat1?.occupantAvatarUrl || room.ownerAvatarUrl,
      rightAvatar: seat2?.occupantAvatarUrl || '',
      leftScore: s1,
      rightScore: s2,
    });

    if (pkResultHideTimerRef.current) {
      window.clearTimeout(pkResultHideTimerRef.current);
    }
    pkResultHideTimerRef.current = window.setTimeout(() => {
      setPkWinnerBanner(null);
      setPkState(null);
    }, 5000);

    onUpdateRoomPkState?.(room.id, endedPk);

    if (shouldBroadcast && isSupabaseConfigured) {
      const endControlId = `pk_end_${endedAt}`;
      processedControlIdsRef.current.add(endControlId);
      void syncInsertRoomMessage({
        id: endControlId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__PK_END__:${endedAt}:${s1}:${s2}`,
      });
      void syncInsertRoomMessage({
        id: `pk_res_${endedAt}`,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: 'PK Nəticə',
        msg_type: 'system',
        text:
          winnerSide === 'draw'
            ? `⚔️ PK Yarışı bərabərliklə bitdi! (${s1} - ${s2})`
            : `👑 PK Qalibi: ${winnerName}! (${s1} - ${s2})`,
      });
      try {
        roomChannelRef.current?.send({
          type: 'broadcast',
          event: 'pk_ended',
          payload: { s1, s2, winnerName, winnerSide, endedAt },
        });
      } catch {
        // broadcast fallback
      }
    }
  };

  useEffect(() => {
    if (!pkState?.active || pkRemainingSec > 0) return;
    finalizePkBattle(undefined, isRoomHost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkState?.active, pkRemainingSec]);

  const onSyncRoomSeatsRef = useRef(onSyncRoomSeats);
  onSyncRoomSeatsRef.current = onSyncRoomSeats;
  const onRemoteGiftReceivedRef = useRef(onRemoteGiftReceived);
  onRemoteGiftReceivedRef.current = onRemoteGiftReceived;
  const seenGiftIdsRef = useRef<Set<string>>(new Set());
  const processedControlIdsRef = useRef<Set<string>>(new Set());
  const initialMessagesLoadedRef = useRef(false);

  const showVipEntrance = (id: string, name: string, isVip = true) => {
    if (entranceTimerRef.current) {
      window.clearTimeout(entranceTimerRef.current);
    }
    setVipEntranceBanner({ id, name, isVip });
    entranceTimerRef.current = window.setTimeout(() => {
      setVipEntranceBanner(null);
    }, 4300);
  };

  useEffect(() => {
    return () => {
      if (seatNoticeTimerRef.current) {
        window.clearTimeout(seatNoticeTimerRef.current);
      }
      if (entranceTimerRef.current) {
        window.clearTimeout(entranceTimerRef.current);
      }
      if (pkComboHideTimerRef.current) {
        window.clearTimeout(pkComboHideTimerRef.current);
      }
      if (pkResultHideTimerRef.current) {
        window.clearTimeout(pkResultHideTimerRef.current);
      }
      spinTimersRef.current.forEach((id) => window.clearTimeout(id));
      spinTimersRef.current = [];
    };
  }, []);

  const applyControlProtocolFromMessages = (
    msgs: RoomChatMessage[],
    isInitialBatch: boolean
  ) => {
    for (const m of msgs) {
      if (!m?.id || !m.text) continue;
      if (m.text.startsWith('__PK_START__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        const parts = m.text.split(':');
        const startedAtMs = Number(parts[1]) || Date.now();
        const mode = parts[2] === 'video' ? 'video' : 'voice';
        if (Date.now() - startedAtMs < PK_DURATION_SEC * 1000) {
          pkComboTrackerRef.current = { side: null, count: 0, lastAtMs: 0 };
          setPkComboBanner(null);
          setPkWinnerBanner(null);
          setPkState({
            active: true,
            mode,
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
        const side = parts[1] === 'blue' ? 'blue' : 'red';
        const pts = Number(parts[2]) || 0;
        const emoji = parts[3] ? decodeURIComponent(parts[3]) : '🎁';
        if (pts > 0) {
          setPkState((prev) => {
            if (!prev || !prev.active) return prev;
            return side === 'red'
              ? { ...prev, seat1Score: prev.seat1Score + pts }
              : { ...prev, seat2Score: prev.seat2Score + pts };
          });
          if (!isInitialBatch) {
            triggerPkCombo(side, m.senderName || 'VIP', emoji);
          }
        }
      } else if (m.text.startsWith('__PK_END__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        if (!isInitialBatch) {
          const parts = m.text.split(':');
          const s1 = Number(parts[2]);
          const s2 = Number(parts[3]);
          finalizePkBattle(
            Number.isFinite(s1) && Number.isFinite(s2) ? { s1, s2 } : undefined,
            false
          );
        } else {
          setPkState(null);
        }
      } else if (m.text.startsWith('__THEME__:')) {
        const rawTheme = m.text.replace('__THEME__:', '').trim();
        setRoomTheme(normalizeVoiceRoomTheme(rawTheme));
      } else if (m.text.startsWith('__MUSIC__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        try {
          const parsed = JSON.parse(m.text.replace('__MUSIC__:', ''));
          if (parsed && typeof parsed === 'object') {
            const safeUrl = sanitizeSafeUrl(String(parsed.url || ''));
            const safeTitle = sanitizeText(String(parsed.title || ''), 100);
            setMusicUrl(safeUrl);
            setMusicTitle(safeTitle);
            setMusicStreamError('');
          }
        } catch {
          // Ignore malformed music payload
        }
      } else if (m.text.startsWith('__JOIN__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        if (!isInitialBatch) {
          const parts = m.text.split(':');
          const joinedName = sanitizeText(parts[1] || m.senderName || 'Qonaq', 60);
          const vipFlag = parts[2] === '1';
          if (joinedName) {
            showVipEntrance(m.id, joinedName, vipFlag);
          }
        }
      } else if (m.text.startsWith('__KICK__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        if (!isInitialBatch) {
          const kickedUserId = m.text.replace('__KICK__:', '').trim();
          if (kickedUserId && kickedUserId === currentUser.id) {
            onExit();
          }
        }
      }
    }
  };

  // Announce current user entrance locally + broadcast via room_messages
  useEffect(() => {
    const enterId = `join_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    processedControlIdsRef.current.add(enterId);
    showVipEntrance(
      enterId,
      currentUser.fullName,
      Boolean(currentUser.isVip || currentUser.id === room.ownerId)
    );

    if (isSupabaseConfigured) {
      void syncInsertRoomMessage({
        id: enterId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__JOIN__:${sanitizeText(currentUser.fullName, 60)}:${
          currentUser.isVip || currentUser.id === room.ownerId ? '1' : '0'
        }`,
      });
    }
  }, [room.id, currentUser.id, currentUser.fullName, currentUser.isVip, room.ownerId]);

  // Load room_seats, room_messages & live_rooms updates from Supabase + Realtime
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
      const isInitial = !initialMessagesLoadedRef.current;
      applyControlProtocolFromMessages(rows, isInitial);
      if (isInitial) {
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
          applyControlProtocolFromMessages([incoming], false);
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
      .on('broadcast', { event: 'gift_show' }, (msg) => {
        if (!active || !msg?.payload) return;
        const p = msg.payload as {
          id?: string;
          senderId?: string;
          senderName?: string;
          recipientName?: string;
          giftId?: string;
          giftName?: string;
          giftEmoji?: string;
          giftCost?: number;
          giftCategory?: GiftCategory;
          text?: string;
        };
        if (!p.id || seenGiftIdsRef.current.has(p.id)) return;
        seenGiftIdsRef.current.add(p.id);
        if (p.senderId && p.senderId !== currentUser.id) {
          onRemoteGiftReceivedRef.current?.({
            id: p.id,
            senderName: p.senderName || 'VIP İstifadəçi',
            recipientName: p.recipientName,
            giftId: p.giftId,
            giftName: p.giftName,
            giftEmoji: p.giftEmoji,
            giftCost: p.giftCost,
            giftCategory: p.giftCategory,
            text: p.text || '',
          });
        }
      })
      .on('broadcast', { event: 'pk_ended' }, (msg) => {
        if (!active || !msg?.payload) return;
        const p = msg.payload as { s1?: number; s2?: number };
        finalizePkBattle(
          typeof p.s1 === 'number' && typeof p.s2 === 'number'
            ? { s1: p.s1, s2: p.s2 }
            : undefined,
          false
        );
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_rooms',
          filter: `id=eq.${room.id}`,
        },
        (payload) => {
          if (!active || !payload.new) return;
          const row = payload.new as Record<string, unknown>;
          if (row.room_theme !== undefined) {
            setRoomTheme(normalizeVoiceRoomTheme(row.room_theme));
          }
          if (row.music_url !== undefined) {
            const safeUrl = sanitizeSafeUrl(String(row.music_url || ''));
            setMusicUrl(safeUrl);
            setMusicStreamError('');
          }
          if (row.music_title !== undefined) {
            setMusicTitle(sanitizeText(String(row.music_title || ''), 100));
          }
          if (row.pk_state !== undefined) {
            const parsedPk = parsePkStateFromRow(row);
            if (parsedPk?.active) {
              setPkState(parsedPk);
            } else if (parsedPk && !parsedPk.active && parsedPk.endedAtMs) {
              finalizePkBattle(
                { s1: parsedPk.seat1Score, s2: parsedPk.seat2Score },
                false
              );
            }
          }
        }
      )
      .subscribe();

    roomChannelRef.current = channel;

    return () => {
      active = false;
      roomChannelRef.current = null;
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
          m.text.startsWith('__PK_END__:') ||
          m.text.startsWith('__THEME__:') ||
          m.text.startsWith('__MUSIC__:') ||
          m.text.startsWith('__JOIN__:') ||
          m.text.startsWith('__KICK__:')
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
    const container = chatContainerRef.current;
    if (!container) return;
    const dist = container.scrollHeight - container.scrollTop - container.clientHeight;
    if (!hasScrolledInitRef.current || dist <= 120) {
      hasScrolledInitRef.current = true;
      window.requestAnimationFrame(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
      });
    }
  }, [combinedMessages.length]);

  // 20s Free Seat Camera Countdown Timer (turns off camera and shows paywall when expired)
  useEffect(() => {
    if (!isCameraOn || isVideoPaid) return;
    if (cameraTrialSec <= 0) {
      setIsCameraOn(false);
      onToggleSeatCamera?.(room.id, false);
      setShowPaywallModal(true);
      return;
    }
    const timer = window.setInterval(() => {
      setCameraTrialSec((prev) => {
        if (prev <= 1) {
          setIsCameraOn(false);
          onToggleSeatCamera?.(room.id, false);
          setShowPaywallModal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCameraOn, isVideoPaid, cameraTrialSec, room.id, onToggleSeatCamera]);

  const handleToggleSeatCamera = () => {
    if (!isCameraOn) {
      if (!isVideoPaid && cameraTrialSec <= 0) {
        setShowPaywallModal(true);
        return;
      }
      if (!isSeated) {
        const firstEmpty = safeSeats.find((s) => !s.occupantId);
        if (firstEmpty) {
          onSitInSeat(room.id, firstEmpty.seatNumber);
          setIsCameraOn(true);
          onToggleSeatCamera?.(room.id, true);
        }
        return;
      }
      setIsCameraOn(true);
      onToggleSeatCamera?.(room.id, true);
    } else {
      setIsCameraOn(false);
      onToggleSeatCamera?.(room.id, false);
    }
  };

  const handlePayForVideo = async () => {
    if (isPaying) return;
    setIsPaying(true);
    try {
      let success = false;
      if (onPayForVideoAccess) {
        success = await onPayForVideoAccess(50);
      }
      if (success) {
        setIsVideoPaid(true);
        setShowPaywallModal(false);
        setIsCameraOn(true);
        onToggleSeatCamera?.(room.id, true);
      }
    } finally {
      setIsPaying(false);
    }
  };

  const showSeatNotice = (msg: string) => {
    setSeatNotice(msg);
    if (seatNoticeTimerRef.current) {
      window.clearTimeout(seatNoticeTimerRef.current);
    }
    seatNoticeTimerRef.current = window.setTimeout(() => {
      setSeatNotice(null);
    }, 2600);
  };

  const handleSeatClick = (
    seatNumber: number,
    occupantId?: string,
    occupantName?: string
  ) => {
    if (!occupantId) {
      if (isSeated) {
        showSeatNotice('Artıq yerdəsiniz');
        return;
      }
      onSitInSeat(room.id, seatNumber);
      return;
    }
    if (occupantId === currentUser.id) {
      setIsCameraOn(false);
      onToggleSeatCamera?.(room.id, false);
      onLeaveSeat(room.id);
      return;
    }
    const targetSeat = safeSeats.find((s) => s.seatNumber === seatNumber);
    setModerationTarget({
      seatNumber,
      userId: occupantId,
      userName: occupantName || 'İstifadəçi',
      avatarUrl: targetSeat?.occupantAvatarUrl,
      isMuted: Boolean(targetSeat?.isMuted),
    });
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
    setIsEmojiOpen(false);
  };

  const handleStartPk = () => {
    const startMs = Date.now();
    const controlId = `pk_start_${startMs}`;
    processedControlIdsRef.current.add(controlId);
    pkComboTrackerRef.current = { side: null, count: 0, lastAtMs: 0 };
    if (pkResultHideTimerRef.current) {
      window.clearTimeout(pkResultHideTimerRef.current);
    }
    setPkComboBanner(null);
    setPkWinnerBanner(null);

    const hasVideoParticipant =
      isCameraOn || Boolean(seat1?.isCameraOn || seat2?.isCameraOn);
    const mode: 'voice' | 'video' = hasVideoParticipant ? 'video' : 'voice';

    const pkApi = (
      window as unknown as {
        PulTokPkControl?: {
          startPk?: (
            roomId: string,
            opts: Record<string, unknown>
          ) => PkBattleState;
        };
      }
    ).PulTokPkControl;

    const nextPk: PkBattleState = pkApi?.startPk
      ? pkApi.startPk(room.id, {
          mode,
          startedAtMs: startMs,
          durationSec: PK_DURATION_SEC,
          leftName: seat1?.occupantName || room.ownerName || '1-ci Yer',
          rightName: seat2?.occupantName || '2-ci Yer',
          leftAvatar: seat1?.occupantAvatarUrl || room.ownerAvatarUrl,
          rightAvatar: seat2?.occupantAvatarUrl || '',
        })
      : {
          active: true,
          mode,
          startedAtMs: startMs,
          durationSec: PK_DURATION_SEC,
          seat1Score: 0,
          seat2Score: 0,
          leftName: seat1?.occupantName || room.ownerName || '1-ci Yer',
          rightName: seat2?.occupantName || '2-ci Yer',
          leftAvatar: seat1?.occupantAvatarUrl || room.ownerAvatarUrl,
          rightAvatar: seat2?.occupantAvatarUrl || '',
        };

    setPkState(nextPk);
    setSelectedGiftTargetId('red');
    onUpdateRoomPkState?.(room.id, nextPk);

    if (isSupabaseConfigured) {
      void syncInsertRoomMessage({
        id: controlId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__PK_START__:${startMs}:${mode}`,
      });
      void syncInsertRoomMessage({
        id: `pk_ann_${startMs}`,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: 'PK Yarışı',
        msg_type: 'system',
        text: '⚔️ 1v1 PK Yarışı başladı! Sol və Sağ Komandaya hədiyyə göndərərək xal qazandırın!',
      });
    }
  };

  const canControlVoicePk = Boolean(
    isRoomHost ||
      seat1?.occupantId === currentUser.id ||
      seat2?.occupantId === currentUser.id
  );

  const handleEndPkEarly = () => {
    if (!canControlVoicePk || !pkState?.active) return;
    finalizePkBattle(undefined, true);
  };

  const handleChangeTheme = (themeKey: VoiceRoomTheme) => {
    if (!isRoomHost) return;
    setRoomTheme(themeKey);
    setIsThemeMenuOpen(false);
    onUpdateRoomSettings?.(room.id, { theme: themeKey });

    if (isSupabaseConfigured) {
      const themeMsgId = `theme_${Date.now()}`;
      processedControlIdsRef.current.add(themeMsgId);
      void syncInsertRoomMessage({
        id: themeMsgId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__THEME__:${themeKey}`,
      });
    }
  };

  const handleHostApplyMusic = (nextUrl: string, nextTitle: string) => {
    if (!isRoomHost) return;
    const safeUrl = nextUrl ? sanitizeSafeUrl(nextUrl) : '';
    const safeTitle = nextUrl ? sanitizeText(nextTitle || 'Canlı Radio', 100) : '';
    if (nextUrl && !safeUrl) {
      setMusicStreamError('Yalnız etibarlı https:// audio stream linki daxil edin.');
      return;
    }

    setMusicUrl(safeUrl);
    setMusicTitle(safeTitle);
    setIsMusicMutedLocal(false);
    setMusicStreamError('');
    setIsMusicModalOpen(false);
    onUpdateRoomSettings?.(room.id, {
      musicUrl: safeUrl,
      musicTitle: safeTitle,
    });

    if (isSupabaseConfigured) {
      const musicMsgId = `music_${Date.now()}`;
      processedControlIdsRef.current.add(musicMsgId);
      void syncInsertRoomMessage({
        id: musicMsgId,
        room_id: room.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__MUSIC__:${JSON.stringify({ url: safeUrl, title: safeTitle })}`,
      });
    }
  };

  const handleUnlockMusicPlayback = () => {
    setIsMusicMutedLocal(false);
    const el = musicAudioRef.current;
    if (!el) return;
    el.muted = false;
    el.volume = 0.48;
    void el
      .play()
      .then(() => setMusicAutoplayBlocked(false))
      .catch(() => setMusicAutoplayBlocked(true));
  };

  const handleClaimChest = () => {
    if (chestSeconds < CHEST_DURATION_SEC) return;
    onClaimTreasureChest?.();
    setChestSeconds(0);
    setChestJustClaimed(true);
    window.setTimeout(() => setChestJustClaimed(false), 3500);
  };

  const handleStartLuckySpin = async () => {
    if (isSpinning) return;
    const totalAvailable =
      (currentUser.coins || 0) >= SPIN_WHEEL_COST ||
      (currentUser.silverCoins ?? 0) >= SPIN_WHEEL_COST;
    if (!totalAvailable) {
      setSpinResult({
        emoji: '🪙',
        label: 'Balans kifayət deyil',
        subtext: `Fırlatmaq üçün ${SPIN_WHEEL_COST} sikkə lazımdır.`,
      });
      return;
    }

    // Small prizes (+25 Sikkə 35%, Qızılgül 30%, Ürək 20%) = 85%
    // Big jackpots (+100 0.8%, +200 0.7%, +500 Cekpot 0.5%) = 2%
    // Medium prizes (+50 7%, Mikrofon 4%, Alov Qülləsi 2%) = 13%
    const SPIN_WEIGHTS = [35, 30, 7, 20, 0.8, 4, 0.7, 2, 0.5];
    const pickWeightedPrizeIndex = (): number => {
      const rand = Math.random() * 100;
      let cumulative = 0;
      for (let i = 0; i < SPIN_WEIGHTS.length; i++) {
        cumulative += SPIN_WEIGHTS[i];
        if (rand < cumulative) return i;
      }
      return 0;
    };

    const winIndex = pickWeightedPrizeIndex();
    const winningPrize = SPIN_WHEEL_PRIZES[winIndex];
    const ok = onSpinLuckyWheel ? await onSpinLuckyWheel(room.id, winningPrize) : true;
    if (!ok) return;

    spinTimersRef.current.forEach((id) => window.clearTimeout(id));
    spinTimersRef.current = [];
    setSpinResult(null);
    setIsSpinning(true);

    // 9-cell clockwise ring order around the 3x3 grid + center finish
    const totalSteps = 18 + winIndex;
    let accumulatedDelay = 0;
    for (let step = 0; step <= totalSteps; step++) {
      const idx = step === totalSteps ? winIndex : step % 9;
      const progress = step / totalSteps;
      const stepDelay = 60 + Math.round(progress * progress * 165);
      accumulatedDelay += stepDelay;
      const timerId = window.setTimeout(() => {
        setSpinActiveIndex(idx);
        if (step === totalSteps) {
          setIsSpinning(false);
          setSpinResult({
            emoji: winningPrize.emoji,
            label: `Təbriklər! ${winningPrize.label} qazandınız!`,
            subtext:
              winningPrize.type === 'coins'
                ? `${winningPrize.amountCoins} sikkə balansınıza əlavə edildi`
                : `${winningPrize.label} hədiyyəsi otaqda qeyd edildi!`,
          });
        }
      }, accumulatedDelay);
      spinTimersRef.current.push(timerId);
    }
  };

  const unlockRemoteAudio = () => {
    setAudioBlocked(false);
    const els = document.querySelectorAll<HTMLAudioElement>(
      '[data-pultok-remote-audio="1"]'
    );
    els.forEach((el) => {
      el.muted = false;
      el.volume = 1;
      void el.play().catch(() => {});
    });
  };

  const giftOptions: GiftRecipientOption[] = useMemo(() => {
    const opts: GiftRecipientOption[] = [];
    const seenUserIds = new Set<string>();

    if (pkState?.active) {
      opts.push({
        id: 'red',
        userId: seat1?.occupantId || room.ownerId,
        label: seat1?.occupantName || '1-ci Yer',
        avatarUrl: seat1?.occupantAvatarUrl || room.ownerAvatarUrl,
        badgeText: '1-ci Yer',
        side: 'red',
      });
      opts.push({
        id: 'blue',
        userId: seat2?.occupantId || room.ownerId,
        label: seat2?.occupantName || '2-ci Yer',
        avatarUrl: seat2?.occupantAvatarUrl || '',
        badgeText: '2-ci Yer',
        side: 'blue',
      });
    }

    const hostKey = room.ownerId || 'host';
    seenUserIds.add(hostKey);
    opts.push({
      id: hostKey,
      userId: room.ownerId,
      label: room.ownerName,
      avatarUrl: room.ownerAvatarUrl,
      badgeText: 'Sahib',
      side: 'host',
    });

    safeSeats.forEach((seat) => {
      if (!seat.occupantId || seenUserIds.has(seat.occupantId)) return;
      seenUserIds.add(seat.occupantId);
      opts.push({
        id: seat.occupantId,
        userId: seat.occupantId,
        label: seat.occupantName || `${seat.seatNumber}-ci yer`,
        avatarUrl: seat.occupantAvatarUrl,
        badgeText: `${seat.seatNumber}-ci`,
        side: 'seat',
      });
    });

    return opts;
  }, [
    pkState?.active,
    seat1?.occupantId,
    seat1?.occupantName,
    seat1?.occupantAvatarUrl,
    seat2?.occupantId,
    seat2?.occupantName,
    seat2?.occupantAvatarUrl,
    room.ownerId,
    room.ownerName,
    room.ownerAvatarUrl,
    safeSeats,
  ]);

  const activeRecipientOption =
    giftOptions.find(
      (o) => o.id === selectedGiftTargetId || o.userId === selectedGiftTargetId
    ) ||
    giftOptions.find((o) => o.side === 'host') ||
    giftOptions[0];

  const handleRoomGiftSubmit = async (
    gift: GiftDefinition,
    currency: GiftCurrencyType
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
        : activeRecipientOption
        ? {
            userId: activeRecipientOption.userId || room.ownerId,
            userName: activeRecipientOption.label || room.ownerName,
          }
        : {
            userId: room.ownerId,
            userName: room.ownerName,
          };

    const ok = await onSendGift(room.id, gift, recipientOverride, currency);
    if (!ok) return false;

    const broadcastId = `bcast_g_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    seenGiftIdsRef.current.add(broadcastId);
    if (roomChannelRef.current) {
      void roomChannelRef.current.send({
        type: 'broadcast',
        event: 'gift_show',
        payload: {
          id: broadcastId,
          senderId: currentUser.id,
          senderName: currentUser.fullName,
          recipientName: recipientOverride.userName,
          giftId: gift.id,
          giftName: gift.name,
          giftEmoji: gift.emoji,
          giftCost: gift.cost,
          giftCategory: gift.category,
          text: `${currentUser.fullName} ➡️ ${recipientOverride.userName} üçün ${gift.name} göndərdi!`,
        },
      });
    }

    if (pkState?.active && (side === 'red' || side === 'blue')) {
      const scoreMsgId = `pk_pts_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      processedControlIdsRef.current.add(scoreMsgId);
      const nextPk: PkBattleState =
        side === 'red'
          ? { ...pkState, seat1Score: pkState.seat1Score + gift.cost }
          : { ...pkState, seat2Score: pkState.seat2Score + gift.cost };
      setPkState(nextPk);
      onUpdateRoomPkState?.(room.id, nextPk);
      triggerPkCombo(side, currentUser.fullName, gift.emoji);
      if (isSupabaseConfigured) {
        void syncInsertRoomMessage({
          id: scoreMsgId,
          room_id: room.id,
          sender_id: currentUser.id,
          sender_name: currentUser.fullName,
          msg_type: 'system',
          text: `__PK_SCORE__:${side}:${gift.cost}:${encodeURIComponent(
            gift.emoji || '🎁'
          )}`,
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

  const isVideoPkStage = Boolean(
    pkState?.active &&
      (pkState.mode === 'video' ||
        isCameraOn ||
        seat1?.isCameraOn ||
        seat2?.isCameraOn)
  );

  const isMusicActivelySpinning =
    Boolean(musicUrl) && !isMusicMutedLocal && !musicAutoplayBlocked && !musicStreamError;

  const renderSeatMedia = (
    seat: (typeof safeSeats)[number],
    sizeClass: string,
    isSelf: boolean,
    shape: 'circle' | 'rect' = 'circle'
  ) => {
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

    const hasLocalVideo = Boolean(
      localCameraStream &&
        localCameraStream
          .getVideoTracks()
          .some((t) => t.enabled && t.readyState !== 'ended')
    );

    if (isSelf && isCameraOn && localCameraStream && hasLocalVideo) {
      return (
        <SeatCircularVideo
          key={localCameraStream.id}
          stream={localCameraStream}
          label={seat.occupantName || 'Sən'}
          avatarUrl={seat.occupantAvatarUrl || currentUser.avatarUrl}
          mirrored={cameraFacing === 'user'}
          muted={true}
          shape={shape}
        />
      );
    }
    if (!isSelf && remoteStream && hasRemoteVideo) {
      return (
        <SeatCircularVideo
          key={remoteStream.id}
          stream={remoteStream}
          label={seat.occupantName || 'İştirakçı'}
          avatarUrl={seat.occupantAvatarUrl}
          mirrored={false}
          muted={true}
          shape={shape}
        />
      );
    }
    if (shape === 'rect') {
      return seat.occupantAvatarUrl ? (
        <img
          src={seat.occupantAvatarUrl}
          alt={seat.occupantName || 'İştirakçı'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-slate-800 via-purple-900/70 to-slate-950 flex items-center justify-center font-display font-bold text-white text-3xl">
          {(seat.occupantName || 'P').slice(0, 1).toUpperCase()}
        </div>
      );
    }
    return seat.occupantAvatarUrl ? (
      <img
        src={seat.occupantAvatarUrl}
        alt={seat.occupantName || 'İştirakçı'}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover border-2 border-[#0B0613]`}
      />
    ) : (
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br from-amber-500/30 to-purple-800/60 border-2 border-[#0B0613] flex items-center justify-center font-display font-bold text-white text-lg`}
      >
        {(seat.occupantName || 'P').slice(0, 1).toUpperCase()}
      </div>
    );
  };

  return (
    <div
      onClick={() => {
        if (audioBlocked) unlockRemoteAudio();
      }}
      className="fixed inset-0 z-50 h-[var(--app-height,100dvh)] w-full bg-[#06040C] palace-stage-bg text-white flex flex-col overflow-hidden select-none"
    >
      {/* Hidden 24/7 Online Music Audio Element */}
      <audio
        ref={musicAudioRef}
        playsInline
        onError={() => {
          if (musicUrl) {
            setMusicStreamError('Kanal müvəqqəti əlçatan deyil.');
          }
        }}
      />

      {/* Background audio players for all remote ZEGOCLOUD speakers */}
      <div className="sr-only pointer-events-none" aria-hidden="true">
        {(Array.isArray(remoteAudioStreams) ? remoteAudioStreams : []).map(
          (entry) => (
            <RemoteAudioPlayer
              key={entry.key}
              stream={entry.stream}
              onBlocked={() => setAudioBlocked(true)}
              onPlayed={() => setAudioBlocked(false)}
            />
          )
        )}
      </div>

      {/* Animated Luxury Aurora & Stardust Canvas Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {room.coverUrl && (
          <img
            src={room.coverUrl}
            alt={room.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-20 blur-xl scale-110"
          />
        )}
        <div
          className={`absolute inset-0 bg-gradient-to-b ${theme.baseBg} transition-colors duration-700`}
        />
        {/* Aurora Light Wave 1 */}
        <div
          className={`absolute -top-36 -left-24 w-[620px] h-[420px] rounded-full bg-gradient-to-br ${theme.auroraPrimary} blur-3xl animate-aurora-a`}
        />
        {/* Aurora Light Wave 2 */}
        <div
          className={`absolute top-1/3 -right-28 w-[540px] h-[460px] rounded-full bg-gradient-to-tl ${theme.auroraSecondary} blur-3xl animate-aurora-b`}
        />
        {/* Subtle Stage Spotlights */}
        <div
          className="absolute -top-12 left-1/4 w-48 h-80 bg-gradient-to-b from-amber-300/12 via-white/5 to-transparent blur-2xl animate-spotlight-left"
        />
        <div
          className="absolute -top-12 right-1/4 w-48 h-80 bg-gradient-to-b from-amber-300/12 via-white/5 to-transparent blur-2xl animate-spotlight-right"
        />
        {/* Shimmering Stardust Motes */}
        <canvas
          ref={stardustCanvasRef}
          className="absolute inset-0 pointer-events-none"
        />
      </div>

      {/* Top Glass Header */}
      <header className="relative z-30 pt-[max(10px,env(safe-area-inset-top))] px-2.5 sm:px-5 pb-2 border-b border-white/10 bg-black/25 backdrop-blur-xl shrink-0">
        <div className="max-w-6xl mx-auto space-y-1.5">
          {/* Row 1: Room Title + Coins + Critical "Yayımı Bitir" (always pinned right, never clipped on mobile) */}
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={onExit}
                aria-label="Otaqdan çıx"
                className="min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xs sm:text-base font-extrabold text-white truncate flex items-center gap-1.5">
                  <span className="shrink-0">{room.countryFlag}</span>
                  <span className="truncate">{room.title}</span>
                </h2>
                <p className="text-[10px] sm:text-[11px] text-amber-200/90 flex items-center gap-x-1.5 tabular-nums leading-tight mt-0.5 truncate">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    <Users className="w-3 h-3 shrink-0" />
                    <span>{room.participantCount}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{theme.label}</span>
                  {zegoStatus === 'connected' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 font-semibold whitespace-nowrap">
                        Canlı
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onOpenWallet}
                className={`min-h-[32px] sm:min-h-[38px] px-2 sm:px-3 rounded-full bg-amber-400/15 border border-amber-400/45 text-amber-200 text-[11px] sm:text-xs font-extrabold items-center gap-1 cursor-pointer tabular-nums whitespace-nowrap shrink-0 ${
                  pkState?.active && canControlVoicePk
                    ? 'hidden sm:inline-flex'
                    : 'inline-flex'
                }`}
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>{currentUser.coins}</span>
              </button>

              {pkState?.active && canControlVoicePk && (
                <button
                  type="button"
                  onClick={handleEndPkEarly}
                  aria-label="PK-nı Bitir"
                  title="PK-nı Bitir"
                  className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-3 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 border border-red-300/80 text-white text-[10px] sm:text-[11px] font-black inline-flex items-center gap-1 shadow-lg shadow-red-600/45 cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-transform"
                >
                  <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>PK-nı Bitir</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (localCameraStream) {
                    try {
                      localCameraStream.getTracks().forEach((t) => t.stop());
                    } catch {
                      // Ignore track stop errors
                    }
                  }
                  if (musicAudioRef.current) {
                    try {
                      musicAudioRef.current.pause();
                      musicAudioRef.current.src = '';
                    } catch {
                      // Ignore audio stop errors
                    }
                  }
                  setIsCameraOn(false);
                  if (isRoomHost && onEndRoom) {
                    onEndRoom(room.id);
                  } else {
                    onExit();
                  }
                }}
                aria-label="Yayımı Bitir"
                title="Yayımı Bitir"
                className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-3 rounded-full bg-rose-600 hover:bg-rose-500 border border-rose-300/70 text-white text-[10px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 shadow-lg shadow-rose-600/40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Yayımı Bitir</span>
                <X className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />
              </button>
            </div>
          </div>

          {/* Row 2: Room Controls (Tema, Musiqi, PK Başlat, Səsi aç) - wraps cleanly on small screens */}
          <div className="flex items-center justify-end sm:justify-start gap-1.5 flex-wrap">
            {isRoomHost && (
              <button
                type="button"
                onClick={() => setIsThemeMenuOpen((p) => !p)}
                aria-label="Tema seç"
                className={`min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0 ${
                  isThemeMenuOpen
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-white/10 hover:bg-white/15 border-white/15 text-amber-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Tema</span>
              </button>
            )}

            {isRoomHost && (
              <button
                type="button"
                onClick={() => setIsMusicModalOpen(true)}
                aria-label="Musiqi kanalı"
                className="min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Music2 className="w-3.5 h-3.5" />
                <span>Musiqi</span>
              </button>
            )}

            {!pkState?.active && (
              <button
                type="button"
                onClick={handleStartPk}
                className="min-h-[32px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-lg cursor-pointer whitespace-nowrap shrink-0"
              >
                <Swords className="w-3.5 h-3.5" />
                <span>PK Başlat</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsGameHubOpen(true)}
              className="min-h-[32px] sm:min-h-[36px] px-2.5 rounded-full bg-violet-500/25 hover:bg-violet-500/40 border border-violet-300/35 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Oyun</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQuizOpen(true)}
              className="min-h-[32px] sm:min-h-[36px] px-2.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/40 text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Viktorina</span>
            </button>

            {onReportUser && (
              <button
                type="button"
                onClick={() => setIsReportRoomOpen(true)}
                aria-label="Şikayət et"
                className="min-h-[32px] sm:min-h-[36px] px-2.5 rounded-full bg-rose-500/15 hover:bg-rose-500/30 border border-rose-400/35 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Şikayət et</span>
              </button>
            )}

            {audioBlocked && (
              <button
                type="button"
                onClick={unlockRemoteAudio}
                className="min-h-[32px] sm:min-h-[36px] px-2.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Səsi aç</span>
              </button>
            )}
          </div>
        </div>

        {/* 24/7 Mini Spinning Vinyl Music Player Strip */}
        <div className="max-w-6xl mx-auto mt-2 flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-black/35 backdrop-blur-xl px-3 py-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Spinning Vinyl Disc */}
            <div
              className={`relative w-8 h-8 rounded-full shrink-0 border border-amber-300/50 bg-[radial-gradient(circle_at_center,#FBBF24_0%,#F59E0B_20%,#111827_22%,#030712_65%,#1F2937_100%)] shadow-md flex items-center justify-center ${
                isMusicActivelySpinning ? 'animate-vinyl-spin' : ''
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-100 border border-slate-900" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white truncate">
                  {musicTitle || '24/7 Canlı Musiqi Pleyeri'}
                </p>
                {isMusicActivelySpinning && (
                  <span
                    className="inline-flex items-end gap-0.5 h-3 shrink-0"
                    aria-hidden="true"
                  >
                    <span className="w-0.5 h-full bg-amber-400 rounded-full animate-eq-bar" />
                    <span
                      style={{ animationDelay: '0.2s' }}
                      className="w-0.5 h-full bg-amber-300 rounded-full animate-eq-bar"
                    />
                    <span
                      style={{ animationDelay: '0.4s' }}
                      className="w-0.5 h-full bg-emerald-400 rounded-full animate-eq-bar"
                    />
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-300/80 truncate">
                {musicStreamError
                  ? musicStreamError
                  : musicUrl
                  ? isMusicMutedLocal
                    ? 'Səs cihazınızda bağlıdır'
                    : musicAutoplayBlocked
                    ? 'Dinləmək üçün "Səsi aç" basın'
                    : '24/7 Onlayn Yayım aktivdir'
                  : isRoomHost
                  ? 'Kanal seçmək üçün "Musiqi" düyməsinə basın'
                  : 'Otaq sahibi hələ musiqi açmayıb'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {musicUrl && musicAutoplayBlocked && !isMusicMutedLocal && (
              <button
                type="button"
                onClick={handleUnlockMusicPlayback}
                className="min-h-[32px] px-2.5 rounded-full bg-amber-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Radio className="w-3 h-3" />
                <span>Dinlə</span>
              </button>
            )}

            {musicUrl && (
              <button
                type="button"
                onClick={() => {
                  if (isMusicMutedLocal) {
                    handleUnlockMusicPlayback();
                  } else {
                    setIsMusicMutedLocal(true);
                  }
                }}
                aria-label={
                  isMusicMutedLocal ? 'Musiqi səsini aç' : 'Musiqi səsini bağla'
                }
                className={`min-h-[32px] px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                  isMusicMutedLocal
                    ? 'bg-white/10 border-white/15 text-slate-300'
                    : 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                }`}
              >
                {isMusicMutedLocal ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Səssiz</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Musiqi Səsi</span>
                  </>
                )}
              </button>
            )}

            {isRoomHost && (
              <button
                type="button"
                onClick={() => setIsMusicModalOpen(true)}
                className="min-h-[32px] px-2.5 rounded-full bg-amber-400/20 border border-amber-400/45 text-amber-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                Kanal Dəyiş
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Host-only Theme Picker Bar */}
      {isThemeMenuOpen && isRoomHost && (
        <div className="relative z-30 px-4 py-2.5 bg-black/60 backdrop-blur-2xl border-b border-white/15 shrink-0">
          <div className="max-w-6xl mx-auto flex items-center justify-center flex-wrap gap-2">
            {(Object.keys(LUXURY_THEMES) as VoiceRoomTheme[]).map((key) => {
              const t = LUXURY_THEMES[key];
              const active = roomTheme === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleChangeTheme(key)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold border inline-flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg shadow-amber-500/30'
                      : 'bg-white/10 text-slate-100 border-white/15 hover:bg-white/15'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full bg-gradient-to-tr ${t.swatchClass} border border-white/40`}
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Already-Seated Notice Toast */}
      {seatNotice && (
        <div className="pointer-events-none fixed top-28 left-0 right-0 z-50 flex justify-center px-4">
          <div className="px-4 py-2 rounded-full border border-amber-300/70 bg-[#1B0D2E]/95 backdrop-blur-xl text-amber-200 text-xs font-extrabold shadow-xl">
            {seatNotice}
          </div>
        </div>
      )}

      {/* VIP Entrance Ribbon ("✨ [Adı] otağa qoşuldu!") */}
      {vipEntranceBanner && (
        <div className="pointer-events-none fixed top-28 sm:top-32 left-0 right-0 z-40 flex justify-center px-4">
          <div
            key={vipEntranceBanner.id}
            className="animate-vip-ribbon max-w-md w-auto px-5 py-2 rounded-full border border-amber-300/75 bg-gradient-to-r from-amber-500/90 via-yellow-400/90 to-rose-500/90 backdrop-blur-xl shadow-[0_8px_32px_rgba(251,191,36,0.55)] flex items-center gap-2"
          >
            <Crown className="w-4 h-4 text-slate-950 shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-slate-950 whitespace-nowrap">
              ✨ {vipEntranceBanner.name} otağa qoşuldu!
            </span>
          </div>
        </div>
      )}

      {/* 20s Free Seat Camera Countdown Badge */}
      {isCameraOn && !isVideoPaid && cameraTrialSec > 0 && (
        <CameraTrialCountdownBadge remainingSec={cameraTrialSec} />
      )}

      {/* 50 Gold Coins Camera Paywall Modal */}
      <CameraPaywallModal
        isOpen={showPaywallModal}
        currentUserCoins={currentUser.coins ?? 0}
        cost={50}
        isProcessing={isPaying}
        onPayAndEnable={handlePayForVideo}
        onContinueAudioOnly={() => setShowPaywallModal(false)}
        onOpenWallet={() => {
          setShowPaywallModal(false);
          onOpenWallet();
        }}
      />

      {/* Main Responsive Stage: Mobile Stacked / Desktop Two-Column VIP Lounge */}
      <div className="relative z-10 flex-1 min-h-0 max-w-6xl w-full mx-auto flex flex-col lg:grid lg:grid-cols-12 lg:gap-5 lg:px-5 lg:py-4 overflow-hidden">
        {/* LEFT / TOP STAGE: Chest, PK, Kral Taxtı & 7 VIP Seats */}
        <div className="lg:col-span-7 flex flex-col justify-start lg:justify-between shrink-0 lg:min-h-0 lg:overflow-y-auto no-scrollbar">
          {/* Treasure Chest & PK Bar */}
          <div className="px-3.5 lg:px-0 pt-2 lg:pt-0 space-y-2 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleClaimChest}
                  disabled={!chestReady}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-full border text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-all ${
                    chestReady
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 border-amber-200 shadow-lg shadow-amber-500/30 animate-bounce cursor-pointer'
                      : `${theme.glassPanel} text-amber-200 cursor-default`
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
                  <span className="px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>+20 Sikkə qazandın!</span>
                  </span>
                )}
              </div>

              {/* Corner Lucky Spin Wheel Trigger */}
              <button
                type="button"
                onClick={() => {
                  setSpinResult(null);
                  setIsSpinWheelOpen(true);
                }}
                aria-label="Şans Çarxı (Spin)"
                className="min-h-[36px] px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-600 via-fuchsia-600 to-amber-500 border border-amber-300/70 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-[0_0_20px_rgba(251,191,36,0.4)] hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Dices className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
                <span>Şans Çarxı</span>
              </button>
            </div>

            {pkState?.active && (
              <PkArenaHud
                leftName={seat1?.occupantName || room.ownerName || '1-ci Yer'}
                rightName={seat2?.occupantName || '2-ci Yer'}
                leftScore={pkState.seat1Score}
                rightScore={pkState.seat2Score}
                remainingSec={pkRemainingSec}
                comboBanner={pkComboBanner}
                canEndPk={canControlVoicePk}
                onEndPk={() => finalizePkBattle(undefined, true)}
              />
            )}
          </div>

          {/* LUXURY GOLD-PURPLE VIP STAGE */}
          <section className="px-3.5 lg:px-0 py-2.5 lg:py-3 shrink-0">
            <div className="relative rounded-3xl border border-amber-300/35 bg-gradient-to-b from-[#2A1144]/75 via-[#170A29]/85 to-[#0C0615]/90 backdrop-blur-xl p-3.5 sm:p-5 shadow-[0_0_42px_rgba(168,85,247,0.28)]">
              {pkState?.active && isVideoPkStage ? (
                /* VIDEO PK MODE: 2 Equal Side-by-Side HD Video Panels + Electric VS Lightning + Seats 3..8 Below */
                <div className="space-y-3.5">
                  <div className="relative grid grid-cols-2 gap-1.5 sm:gap-2 rounded-2xl overflow-hidden">
                    {[
                      { seat: seat1, side: 'red' as const, teamLabel: 'Sol Komanda' },
                      { seat: seat2, side: 'blue' as const, teamLabel: 'Sağ Komanda' },
                    ].map(({ seat, side, teamLabel }) => {
                      const isOccupied = Boolean(seat?.occupantId);
                      const isSelf = seat?.occupantId === currentUser.id;
                      const isRed = side === 'red';
                      return (
                        <button
                          key={side}
                          type="button"
                          onClick={() =>
                            seat &&
                            handleSeatClick(
                              seat.seatNumber,
                              seat.occupantId,
                              seat.occupantName
                            )
                          }
                          className={`relative aspect-[3/4] sm:aspect-[4/4.3] w-full rounded-2xl overflow-hidden border-2 cursor-pointer text-left transition-all ${
                            isRed
                              ? 'border-rose-500/85 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
                              : 'border-cyan-400/85 shadow-[0_0_24px_rgba(34,211,238,0.45)]'
                          }`}
                        >
                          {seat && isOccupied ? (
                            renderSeatMedia(seat, 'w-full h-full', isSelf, 'rect')
                          ) : (
                            <div
                              className={`w-full h-full flex flex-col items-center justify-center gap-1.5 ${
                                isRed
                                  ? 'bg-gradient-to-b from-rose-950/90 to-slate-950'
                                  : 'bg-gradient-to-b from-sky-950/90 to-slate-950'
                              }`}
                            >
                              <Plus className="w-7 h-7 text-amber-300" />
                              <span className="text-xs font-extrabold text-white">
                                + Əyləş
                              </span>
                            </div>
                          )}

                          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

                          {/* Top Team Tag */}
                          <span
                            className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white border backdrop-blur-md ${
                              isRed
                                ? 'bg-rose-600/80 border-rose-300/70'
                                : 'bg-sky-600/80 border-cyan-300/70'
                            }`}
                          >
                            {teamLabel}
                          </span>

                          {/* Bottom Name + Score + Mic */}
                          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5">
                            <span className="text-[11px] font-bold text-white truncate">
                              {isOccupied
                                ? isSelf
                                  ? 'Sən'
                                  : seat?.occupantName
                                : `${seat?.seatNumber || (isRed ? 1 : 2)}-ci yer`}
                            </span>
                            {seat && isOccupied && (
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                                  seat.isMuted
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-emerald-500 text-white'
                                }`}
                              >
                                {seat.isMuted ? (
                                  <MicOff className="w-2.5 h-2.5" />
                                ) : (
                                  <Mic className="w-2.5 h-2.5" />
                                )}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}

                    {/* Centered Electric Neon VS Lightning Seam */}
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 flex items-center justify-center z-20">
                      <div className="px-2.5 py-1.5 rounded-full bg-black/80 border-2 border-amber-300/80 shadow-[0_0_26px_rgba(251,191,36,0.9)] flex items-center gap-0.5 animate-pk-lightning">
                        <Zap className="w-3.5 h-3.5 text-rose-400" />
                        <span className="font-display text-sm sm:text-base font-black italic bg-gradient-to-r from-rose-400 via-amber-200 to-cyan-400 bg-clip-text text-transparent">
                          VS
                        </span>
                        <Zap className="w-3.5 h-3.5 text-cyan-300" />
                      </div>
                    </div>
                  </div>

                  {/* Remaining Seats 3..10 below Video PK panels */}
                  <div className="flex flex-wrap items-start justify-center gap-x-2.5 sm:gap-x-4 gap-y-2.5 pt-1">
                    {safeSeats.slice(2, 10).map((seat) => {
                      const isOccupied = Boolean(seat.occupantId);
                      const isSelf = seat.occupantId === currentUser.id;
                      const isSpeaking = isOccupied && !seat.isMuted;
                      return (
                        <div
                          key={seat.seatNumber}
                          className="w-[54px] sm:w-[64px] flex flex-col items-center"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleSeatClick(
                                seat.seatNumber,
                                seat.occupantId,
                                seat.occupantName
                              )
                            }
                            className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center cursor-pointer active:scale-95"
                          >
                            {isSpeaking && (
                              <span
                                aria-hidden="true"
                                className="absolute -inset-1 rounded-full border-2 border-amber-300/95 animate-voice-wave-1"
                              />
                            )}
                            {isOccupied ? (
                              <div className={`relative w-full h-full rounded-full p-0.5 bg-gradient-to-tr ${theme.seatRing}`}>
                                {renderSeatMedia(seat, 'w-full h-full', isSelf)}
                              </div>
                            ) : (
                              <div className="w-full h-full rounded-full border border-dashed border-white/35 bg-white/8 flex items-center justify-center">
                                <Plus className="w-3.5 h-3.5 text-amber-200" />
                              </div>
                            )}
                          </button>
                          <span className="mt-1 text-[10px] font-semibold text-slate-200 truncate max-w-[58px]">
                            {isOccupied
                              ? isSelf
                                ? 'Sən'
                                : seat.occupantName
                              : `${seat.seatNumber}-ci`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : pkState?.active ? (
                /* VOICE PK MODE: Seat 1 (Sol Komanda) vs Seat 2 (Sağ Komanda) Neon Frames + Seats 3..8 Below */
                <div className="space-y-4">
                  <div className="relative grid grid-cols-2 gap-3 items-center">
                    {[
                      { seat: seat1, side: 'red' as const, label: '🔴 Sol Komanda' },
                      { seat: seat2, side: 'blue' as const, label: '🔵 Sağ Komanda' },
                    ].map(({ seat, side, label }) => {
                      const isOccupied = Boolean(seat?.occupantId);
                      const isSelf = seat?.occupantId === currentUser.id;
                      const isSpeaking = isOccupied && !seat?.isMuted;
                      const isRed = side === 'red';
                      return (
                        <div
                          key={side}
                          className={`rounded-2xl border-2 p-3 flex flex-col items-center gap-2 transition-all ${
                            isRed
                              ? 'border-rose-500/80 bg-gradient-to-b from-rose-500/20 to-black/40 shadow-[0_0_26px_rgba(244,63,94,0.35)]'
                              : 'border-cyan-400/80 bg-gradient-to-b from-sky-500/20 to-black/40 shadow-[0_0_26px_rgba(34,211,238,0.35)]'
                          }`}
                        >
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isRed
                                ? 'bg-rose-500/30 text-rose-200 border border-rose-400/50'
                                : 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/50'
                            }`}
                          >
                            {label}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              seat &&
                              handleSeatClick(
                                seat.seatNumber,
                                seat.occupantId,
                                seat.occupantName
                              )
                            }
                            className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center cursor-pointer active:scale-95"
                          >
                            {isSpeaking && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className={`absolute -inset-1.5 rounded-full border-2 animate-voice-wave-1 ${
                                    isRed ? 'border-rose-400/90' : 'border-cyan-300/90'
                                  }`}
                                />
                                <span
                                  aria-hidden="true"
                                  className={`absolute -inset-3 rounded-full border animate-voice-wave-2 ${
                                    isRed ? 'border-amber-300/65' : 'border-sky-400/65'
                                  }`}
                                />
                              </>
                            )}
                            {seat && isOccupied ? (
                              <div
                                className={`relative w-full h-full rounded-full p-[3px] bg-gradient-to-tr ${
                                  isRed
                                    ? 'from-rose-500 via-pink-400 to-amber-300'
                                    : 'from-sky-400 via-cyan-300 to-indigo-500'
                                }`}
                              >
                                {renderSeatMedia(seat, 'w-full h-full', isSelf)}
                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-[#0B0613] flex items-center justify-center ${
                                    seat.isMuted
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-emerald-500 text-white'
                                  }`}
                                >
                                  {seat.isMuted ? (
                                    <MicOff className="w-2.5 h-2.5" />
                                  ) : (
                                    <Mic className="w-2.5 h-2.5" />
                                  )}
                                </span>
                              </div>
                            ) : (
                              <div className="w-full h-full rounded-full border-2 border-dashed border-white/40 bg-white/10 flex flex-col items-center justify-center">
                                <Plus className="w-5 h-5 text-amber-200" />
                                <span className="text-[9px] font-bold text-white/80">
                                  Əyləş
                                </span>
                              </div>
                            )}
                          </button>

                          <p className="text-xs font-extrabold text-white truncate max-w-full">
                            {seat && isOccupied
                              ? isSelf
                                ? 'Sən'
                                : seat.occupantName
                              : `${seat?.seatNumber || (isRed ? 1 : 2)}-ci yer`}
                          </p>
                        </div>
                      );
                    })}

                    {/* Center Electric Neon VS Clash */}
                    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
                      <div className="px-2.5 py-1.5 rounded-full bg-black/85 border-2 border-amber-300/80 shadow-[0_0_24px_rgba(251,191,36,0.9)] flex items-center gap-0.5 animate-pk-lightning">
                        <Zap className="w-3.5 h-3.5 text-rose-400" />
                        <span className="font-display text-sm font-black italic bg-gradient-to-r from-rose-400 via-amber-200 to-cyan-400 bg-clip-text text-transparent">
                          VS
                        </span>
                        <Zap className="w-3.5 h-3.5 text-cyan-300" />
                      </div>
                    </div>
                  </div>

                  {/* Remaining Seats 3..10 */}
                  <div className="flex flex-wrap items-start justify-center gap-x-3 sm:gap-x-4 gap-y-2.5 pt-1">
                    {safeSeats.slice(2, 10).map((seat) => {
                      const isOccupied = Boolean(seat.occupantId);
                      const isSelf = seat.occupantId === currentUser.id;
                      const isSpeaking = isOccupied && !seat.isMuted;
                      return (
                        <div
                          key={seat.seatNumber}
                          className="w-[62px] sm:w-[70px] flex flex-col items-center"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleSeatClick(
                                seat.seatNumber,
                                seat.occupantId,
                                seat.occupantName
                              )
                            }
                            className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          >
                            {isSpeaking && (
                              <span
                                aria-hidden="true"
                                className="absolute -inset-1 rounded-full border-2 border-amber-300/95 animate-voice-wave-1"
                              />
                            )}
                            {isOccupied ? (
                              <div className={`relative w-full h-full rounded-full p-0.5 bg-gradient-to-tr ${theme.seatRing}`}>
                                {renderSeatMedia(seat, 'w-full h-full', isSelf)}
                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border border-[#0B0613] flex items-center justify-center ${
                                    seat.isMuted ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950'
                                  }`}
                                >
                                  {seat.isMuted ? (
                                    <MicOff className="w-2.5 h-2.5" />
                                  ) : (
                                    <Mic className="w-2.5 h-2.5" />
                                  )}
                                </span>
                              </div>
                            ) : (
                              <div className="w-full h-full rounded-full border border-dashed border-amber-200/35 bg-purple-950/35 hover:bg-purple-900/50 flex flex-col items-center justify-center">
                                <Plus className="w-3.5 h-3.5 text-amber-200" />
                              </div>
                            )}
                          </button>
                          <div
                            aria-hidden="true"
                            className={`w-10 h-1 -mt-0.5 rounded-full border ${theme.seatFloorGlow} bg-amber-300/10`}
                          />
                          <span className="mt-1 text-[10px] font-semibold text-slate-100 truncate max-w-[66px] text-center">
                            {isOccupied
                              ? isSelf
                                ? 'Sən'
                                : seat.occupantName
                              : `${seat.seatNumber}-ci yer`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {/* TOP CENTER: CROWNED ROOM OWNER PROFILE */}
                  <div className="flex flex-col items-center mb-3.5 sm:mb-4">
                    <div className="relative flex items-center justify-center">
                      {/* Left Golden Royal Wing SVG */}
                      <svg
                        viewBox="0 0 64 56"
                        className="w-11 h-10 sm:w-14 sm:h-12 -mr-2 text-amber-300/90 drop-shadow-[0_0_14px_rgba(251,191,36,0.65)] pointer-events-none"
                        aria-hidden="true"
                      >
                        <path
                          fill="currentColor"
                          d="M58 46C42 46 28 38 14 22c6 12 16 18 28 20-16 0-28-6-38-18 8 14 20 22 36 24-12 2-22 0-32-6 10 8 24 12 40 10l10-6z"
                        />
                      </svg>

                      <button
                        type="button"
                        onClick={() => {
                          if (room.ownerId !== currentUser.id) {
                            setModerationTarget({
                              seatNumber: 0,
                              userId: room.ownerId,
                              userName: room.ownerName,
                              avatarUrl: room.ownerAvatarUrl,
                              isMuted: !isOwnerSpeaking,
                            });
                          } else {
                            onOpenPublicProfile?.(room.ownerId, room.ownerName);
                          }
                        }}
                        aria-label={`Otaq sahibi ${room.ownerName}`}
                        className="relative w-[76px] h-[76px] sm:w-[88px] sm:h-[88px] rounded-full flex items-center justify-center cursor-pointer animate-throne-3d active:scale-95 transition-transform"
                      >
                        {/* Golden Sound Waves when Owner is Speaking */}
                        {isOwnerSpeaking && (
                          <>
                            <span
                              aria-hidden="true"
                              className="absolute -inset-1.5 rounded-full border-2 border-amber-300/95 animate-voice-wave-1"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute -inset-3 rounded-full border-2 border-yellow-400/70 animate-voice-wave-2"
                            />
                            <span
                              aria-hidden="true"
                              className="absolute -inset-4 rounded-full border border-purple-300/50 animate-voice-wave-3"
                            />
                          </>
                        )}

                        {/* Crown Above Host */}
                        <span
                          aria-hidden="true"
                          className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.85)] border border-white/70 flex items-center gap-1 text-[10px] font-black whitespace-nowrap"
                        >
                          <Crown className="w-3 h-3" />
                          <span>VIP Sahib</span>
                        </span>

                        <div className="relative w-full h-full rounded-full p-[3px] bg-gradient-to-tr from-amber-300 via-purple-400 to-yellow-500 shadow-[0_0_28px_rgba(251,191,36,0.55)]">
                          {(() => {
                            const isOwnerSelf = room.ownerId === currentUser.id;
                            const ownerRemoteStream = !isOwnerSelf
                              ? remoteStreamsByUserId[cleanZegoUserId(room.ownerId)]
                              : undefined;
                            const ownerHasRemoteVideo = Boolean(
                              ownerRemoteStream &&
                                ownerRemoteStream
                                  .getVideoTracks()
                                  .some((t) => t.enabled && t.readyState !== 'ended')
                            );
                            const ownerHasLocalVideo = Boolean(
                              isOwnerSelf &&
                                isCameraOn &&
                                localCameraStream &&
                                localCameraStream
                                  .getVideoTracks()
                                  .some((t) => t.enabled && t.readyState !== 'ended')
                            );

                            if (ownerHasLocalVideo && localCameraStream) {
                              return (
                                <SeatCircularVideo
                                  key={localCameraStream.id}
                                  stream={localCameraStream}
                                  label={room.ownerName}
                                  avatarUrl={room.ownerAvatarUrl}
                                  mirrored={cameraFacing === 'user'}
                                  muted={true}
                                  shape="circle"
                                />
                              );
                            }
                            if (ownerHasRemoteVideo && ownerRemoteStream) {
                              return (
                                <SeatCircularVideo
                                  key={ownerRemoteStream.id}
                                  stream={ownerRemoteStream}
                                  label={room.ownerName}
                                  avatarUrl={room.ownerAvatarUrl}
                                  mirrored={false}
                                  muted={true}
                                  shape="circle"
                                />
                              );
                            }
                            return room.ownerAvatarUrl ? (
                              <img
                                src={room.ownerAvatarUrl}
                                alt={room.ownerName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full rounded-full object-cover border-2 border-[#120720]"
                              />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gradient-to-br from-purple-700 to-amber-500 border-2 border-[#120720] flex items-center justify-center font-display font-bold text-white text-xl">
                                {(room.ownerName || 'P').slice(0, 1).toUpperCase()}
                              </div>
                            );
                          })()}

                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full border-2 border-[#120720] flex items-center justify-center ${
                              isOwnerSpeaking
                                ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.8)]'
                                : 'bg-purple-900 text-amber-200'
                            }`}
                          >
                            {isOwnerSpeaking ? (
                              <Mic className="w-3 h-3" />
                            ) : (
                              <Crown className="w-3 h-3" />
                            )}
                          </span>
                        </div>
                      </button>

                      {/* Right Golden Royal Wing SVG */}
                      <svg
                        viewBox="0 0 64 56"
                        className="w-11 h-10 sm:w-14 sm:h-12 -ml-2 text-amber-300/90 drop-shadow-[0_0_14px_rgba(251,191,36,0.65)] -scale-x-100 pointer-events-none"
                        aria-hidden="true"
                      >
                        <path
                          fill="currentColor"
                          d="M58 46C42 46 28 38 14 22c6 12 16 18 28 20-16 0-28-6-38-18 8 14 20 22 36 24-12 2-22 0-32-6 10 8 24 12 40 10l10-6z"
                        />
                      </svg>
                    </div>

                    <div
                      aria-hidden="true"
                      className="w-24 h-2 -mt-1 rounded-full border border-amber-300/50 bg-gradient-to-r from-purple-500/20 via-amber-300/35 to-purple-500/20 shadow-[0_6px_22px_rgba(251,191,36,0.45)]"
                    />

                    <span className="mt-1 text-xs font-extrabold text-amber-200 max-w-[200px] truncate text-center">
                      {room.ownerId === currentUser.id
                        ? `${room.ownerName} (Sən)`
                        : room.ownerName}
                    </span>
                  </div>

                  {/* 10 MICROPHONE SEATS (2 Rows x 5 Seats) with Golden Sound Waves */}
                  <div className="grid grid-cols-5 gap-x-1.5 sm:gap-x-3 gap-y-3 justify-items-center">
                    {safeSeats.map((seat) => {
                      const isOccupied = Boolean(seat.occupantId);
                      const isSelf = seat.occupantId === currentUser.id;
                      const isSpeaking = isOccupied && !seat.isMuted;
                      const isOwnerHere =
                        Boolean(seat.occupantId) && seat.occupantId === room.ownerId;

                      return (
                        <div
                          key={seat.seatNumber}
                          className="w-full max-w-[68px] flex flex-col items-center"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleSeatClick(
                                seat.seatNumber,
                                seat.occupantId,
                                seat.occupantName
                              )
                            }
                            aria-label={
                              isOccupied
                                ? `${seat.occupantName} (${seat.seatNumber}-ci mikrofon)`
                                : `${seat.seatNumber}-ci boş mikrofona otur`
                            }
                            className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          >
                            {/* 3-Layer Golden Sound Wave Glow when Speaking */}
                            {isSpeaking && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="absolute -inset-1 rounded-full border-2 border-amber-300/95 animate-voice-wave-1 shadow-[0_0_16px_rgba(251,191,36,0.65)]"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute -inset-2 rounded-full border border-yellow-400/75 animate-voice-wave-2"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute -inset-3 rounded-full border border-amber-200/45 animate-voice-wave-3"
                                />
                              </>
                            )}

                            {isOccupied ? (
                              <div
                                className={`relative w-full h-full rounded-full p-0.5 bg-gradient-to-tr ${
                                  isSpeaking
                                    ? 'from-amber-200 via-yellow-400 to-amber-500 shadow-[0_0_18px_rgba(251,191,36,0.55)]'
                                    : isSelf
                                    ? 'from-purple-400 to-amber-300'
                                    : 'from-amber-400/80 via-purple-500/80 to-amber-500/80'
                                }`}
                              >
                                {renderSeatMedia(seat, 'w-full h-full', isSelf)}

                                {isOwnerHere && (
                                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1 py-0.5 rounded-full bg-amber-300 text-slate-950 shadow">
                                    <Crown className="w-2.5 h-2.5" />
                                  </span>
                                )}

                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-[#120720] flex items-center justify-center ${
                                    seat.isMuted
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-amber-400 text-slate-950'
                                  }`}
                                >
                                  {seat.isMuted ? (
                                    <MicOff className="w-2.5 h-2.5" />
                                  ) : (
                                    <Mic className="w-2.5 h-2.5" />
                                  )}
                                </span>
                              </div>
                            ) : (
                              <div className="w-full h-full rounded-full border border-dashed border-amber-300/40 bg-gradient-to-b from-purple-900/45 to-black/45 hover:border-amber-300/80 hover:from-purple-800/55 flex flex-col items-center justify-center transition-colors shadow-[inset_0_0_14px_rgba(168,85,247,0.28)]">
                                <Mic className="w-3.5 h-3.5 text-amber-300/90" />
                                <span className="text-[9px] text-amber-100/80 font-bold leading-none mt-0.5">
                                  {seat.seatNumber}
                                </span>
                              </div>
                            )}
                          </button>

                          <div
                            aria-hidden="true"
                            className="w-10 h-1 -mt-0.5 rounded-full border border-amber-400/35 bg-purple-400/15 shadow-[0_4px_14px_rgba(251,191,36,0.25)]"
                          />

                          <span className="mt-1 text-[10px] sm:text-[11px] font-semibold text-amber-100/95 truncate max-w-full text-center px-0.5">
                            {isOccupied
                              ? isSelf
                                ? 'Sən'
                                : seat.occupantName
                              : `${seat.seatNumber}-ci yer`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Camera Toggle & Flip Controls */}
              <div className="mt-3 flex flex-col items-center gap-1.5">
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleSeatCamera}
                    className={`min-h-[38px] px-4 rounded-full border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-all shadow ${
                      isSeated && isCameraOn
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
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

                  {isSeated && isCameraOn && (
                    <button
                      type="button"
                      onClick={() =>
                        setCameraFacing((prev) =>
                          prev === 'user' ? 'environment' : 'user'
                        )
                      }
                      aria-label="Kameranı çevir"
                      title="Kameranı çevir"
                      className="min-h-[38px] px-3 rounded-full border border-white/20 bg-white/12 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all shadow"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
                      <span>Çevir</span>
                    </button>
                  )}
                </div>

                {isSeated && isCameraOn && isSimulatedCam && (
                  <p className="text-[10px] text-sky-200/90 text-center px-3">
                    Kamera tapılmadı — səs aktivdir
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT / BOTTOM SECTION: Transparent Glass Chat + Emoji Panel + Controls */}
        <div className="lg:col-span-5 flex-1 min-h-0 flex flex-col lg:rounded-3xl lg:border lg:border-white/12 lg:bg-black/25 lg:backdrop-blur-xl overflow-hidden">
          <div className="px-3.5 lg:px-4 pt-1.5 flex items-center justify-between text-[10px] text-amber-200/80 shrink-0">
            <span>Otaq Söhbəti</span>
            <label className="inline-flex items-center gap-1">
              <Globe className="w-3 h-3 text-amber-300" />
              <select
                value={translateLang}
                onChange={(e) => setTranslateLang(e.target.value as 'az' | 'tr' | 'en' | 'ru' | 'ar')}
                aria-label="Otaq tərcümə dili"
                className="bg-black/50 border border-white/15 rounded px-1 py-0.5 text-[10px] text-white focus:outline-none cursor-pointer"
              >
                <option value="az">AZ</option>
                <option value="tr">TR</option>
                <option value="en">EN</option>
                <option value="ru">RU</option>
                <option value="ar">AR</option>
              </select>
            </label>
          </div>
          {/* Open Transparent Glass Live Chat */}
          <section className="flex-1 min-h-0 px-3.5 lg:px-4 pt-1.5 pb-2 flex flex-col overflow-hidden">
            <div
              ref={chatContainerRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2 pr-1 no-scrollbar"
            >
              {combinedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-3.5 py-2 text-xs max-w-[92%] backdrop-blur-md transition-colors ${
                    msg.type === 'gift'
                      ? 'bg-gradient-to-r from-amber-500/30 via-rose-500/25 to-purple-500/25 border border-amber-300/45 text-amber-50 shadow-lg'
                      : msg.type === 'system'
                      ? 'bg-white/10 border border-white/12 text-amber-200'
                      : 'bg-black/25 border border-white/12 text-white'
                  }`}
                >
                  {msg.type === 'system' ? (
                    <span>{msg.text}</span>
                  ) : msg.type === 'gift' && msg.text.includes('➡️') ? (
                    <p className="leading-relaxed font-semibold text-amber-100">
                      <span className="mr-1.5">{msg.giftEmoji || '🎁'}</span>
                      <span>{msg.text}</span>
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="leading-relaxed">
                          <span className="font-bold text-amber-300 mr-1.5">
                            {msg.senderName}:
                          </span>
                          <span>
                            {msg.giftEmoji ? `${msg.giftEmoji} ` : ''}
                            {msg.text}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const w = window as unknown as {
                                pultokTranslate?: (t: string, l?: string) => Promise<string>;
                                PulTokLiveTools?: {
                                  translateText?: (t: string, l: string) => Promise<string>;
                                };
                              };
                              const fn = w.pultokTranslate || w.PulTokLiveTools?.translateText;
                              if (!fn) {
                                setTranslatedRoomMsgs((prev) => ({
                                  ...prev,
                                  [msg.id]: 'Tərcümə xidməti əlçatan deyil.',
                                }));
                                return;
                              }
                              const tr = await fn(msg.text, translateLang);
                              const tag = translateLang.toUpperCase();
                              setTranslatedRoomMsgs((prev) => ({
                                ...prev,
                                [msg.id]: `[${tag}] ${tr}`,
                              }));
                            } catch {
                              setTranslatedRoomMsgs((prev) => ({
                                ...prev,
                                [msg.id]: 'Tərcümə alınmadı. Yenidən cəhd edin.',
                              }));
                            }
                          }}
                          title="Tərcümə et"
                          aria-label="Mesajı tərcümə et"
                          className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-sky-300 hover:text-sky-100 cursor-pointer"
                        >
                          <Globe className="w-2.5 h-2.5" />
                          <span>Tərcümə</span>
                        </button>
                      </div>
                      {translatedRoomMsgs[msg.id] && (
                        <p className="text-[11px] text-amber-200/90 italic border-t border-white/10 pt-1">
                          {translatedRoomMsgs[msg.id]}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
          </section>

          {/* Inline Glass Emoji Picker Drawer */}
          {isEmojiOpen && (
            <div className="mx-3.5 mb-2 p-2.5 rounded-2xl border border-white/15 bg-black/55 backdrop-blur-2xl shadow-2xl shrink-0">
              <div className="grid grid-cols-10 gap-1">
                {CHAT_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setChatInput((prev) => `${prev}${emoji}`)}
                    className="min-h-[34px] rounded-lg hover:bg-white/15 text-lg flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Transparent Glass Interactive Bar */}
          <footer className="px-2.5 sm:px-3.5 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] lg:pb-3.5 border-t border-white/12 bg-black/35 backdrop-blur-2xl shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {isSeated ? (
                <button
                  type="button"
                  onClick={() => onToggleSeatMute(room.id)}
                  aria-label={isMicActive ? 'Mikrofonu bağla' : 'Mikrofonu aç'}
                  className={`min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    isMicActive
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                      : 'bg-rose-500/90 text-white'
                  }`}
                >
                  {isMicActive ? (
                    <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
                  ) : (
                    <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />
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
                  className="min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-full bg-white/12 hover:bg-white/20 border border-white/15 text-[11px] sm:text-xs font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Otur</span>
                </button>
              )}

              {/* Open Chat Glass Input + Smaylik Button */}
              <form
                onSubmit={handleChatSubmit}
                className="flex-1 min-w-0 flex items-center gap-1 sm:gap-1.5"
              >
                <div className="flex-1 min-w-0 flex items-center rounded-full bg-white/10 border border-white/15 focus-within:border-amber-300/75 px-2.5 sm:px-3 min-h-[40px] sm:min-h-[44px]">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Şəffaf çatda yaz..."
                    className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-white placeholder:text-slate-300/65 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setIsEmojiOpen((p) => !p)}
                    aria-label="Smaylik seç"
                    className={`min-w-[30px] min-h-[30px] sm:min-w-[34px] sm:min-h-[34px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                      isEmojiOpen
                        ? 'text-amber-300 bg-white/15'
                        : 'text-slate-300 hover:text-amber-200'
                    }`}
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                </div>

                {chatInput.trim() && (
                  <button
                    type="submit"
                    aria-label="Mesaj göndər"
                    className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 disabled:opacity-45 text-slate-950 flex items-center justify-center cursor-pointer shrink-0 shadow-lg"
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
                className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-gradient-to-tr from-rose-500 via-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-500/30 cursor-pointer shrink-0 active:scale-95 transition-transform"
              >
                <Gift className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </footer>
        </div>
      </div>

      {/* Host-only 24/7 Music Channel Picker Modal */}
      {isMusicModalOpen && isRoomHost && (
        <div
          onClick={() => setIsMusicModalOpen(false)}
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-amber-400/30 bg-[#120B20]/95 backdrop-blur-2xl p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 shadow-2xl animate-sheet-up max-h-[88dvh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center">
                  <Music2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-white">
                    24/7 Onlayn Musiqi Kanalları
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Yalnız otaq sahibi dəyişə bilər
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMusicModalOpen(false)}
                aria-label="Bağla"
                className="min-w-[38px] min-h-[38px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Language Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/8 border border-white/10">
              {(
                [
                  { id: 'az', label: '🇦🇿 Azəri' },
                  { id: 'tr', label: '🇹🇷 Türk' },
                  { id: 'ru', label: '🇷🇺 Rus' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMusicLangTab(tab.id)}
                  className={`min-h-[38px] rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                    musicLangTab === tab.id
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Preset Channels */}
            <div className="space-y-2">
              {RADIO_PRESETS.filter((p) => p.lang === musicLangTab).map(
                (preset) => {
                  const isActive = musicUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        handleHostApplyMusic(preset.url, preset.title)
                      }
                      className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-all ${
                        isActive
                          ? 'bg-amber-400/20 border-amber-400 text-white'
                          : 'bg-white/6 hover:bg-white/12 border-white/10 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl shrink-0">{preset.flag}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">
                            {preset.title}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {preset.genre}
                          </p>
                        </div>
                      </div>
                      {isActive && (
                        <Check className="w-4 h-4 text-amber-300 shrink-0" />
                      )}
                    </button>
                  );
                }
              )}
            </div>

            {musicUrl && (
              <button
                type="button"
                onClick={() => handleHostApplyMusic('', '')}
                className="w-full min-h-[42px] rounded-xl border border-rose-400/40 bg-rose-500/15 text-rose-200 text-xs font-bold cursor-pointer hover:bg-rose-500/25 transition-colors"
              >
                Otaq Musiqisini Dayandır
              </button>
            )}
          </div>
        </div>
      )}

      <GiftDrawerSheet
        isOpen={isGiftOpen}
        recipientName={
          activeRecipientOption?.label || room.ownerName
        }
        recipientOptions={giftOptions}
        selectedRecipientId={activeRecipientOption?.id || selectedGiftTargetId}
        onSelectRecipient={(opt) => setSelectedGiftTargetId(opt.id)}
        coins={currentUser.coins}
        silverCoins={currentUser.silverCoins ?? 0}
        gifts={giftCatalog}
        onClose={() => setIsGiftOpen(false)}
        onSendGift={handleRoomGiftSubmit}
        onOpenWallet={() => {
          setIsGiftOpen(false);
          onOpenWallet();
        }}
      />

      <PkResultModal
        result={pkWinnerBanner}
        onClose={() => setPkWinnerBanner(null)}
      />

      {/* Seat Profile, Direct Gift & Host Moderation Menu Modal */}
      {moderationTarget && (
        <div
          onClick={() => setModerationTarget(null)}
          className="fixed inset-0 z-[135] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl border border-amber-300/35 bg-[#150A24] p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-4 shadow-2xl animate-sheet-up"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {moderationTarget.avatarUrl ? (
                  <img
                    src={moderationTarget.avatarUrl}
                    alt={moderationTarget.userName}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-amber-300/50 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-purple-800 flex items-center justify-center font-bold text-white shrink-0">
                    {moderationTarget.userName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-extrabold text-white truncate">
                    {moderationTarget.userName}
                  </h3>
                  <p className="text-[11px] text-amber-200/80">
                    {moderationTarget.seatNumber > 0
                      ? `${moderationTarget.seatNumber}-ci mikrofon kürsüsü`
                      : 'Otaq Sahibi'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModerationTarget(null)}
                aria-label="Bağla"
                className="min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  const targetId = moderationTarget.userId;
                  setModerationTarget(null);
                  setSelectedGiftTargetId(targetId);
                  setIsGiftOpen(true);
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 cursor-pointer hover:brightness-105 transition-all"
              >
                <Gift className="w-4 h-4" />
                <span>🎁 Hədiyyə Göndər</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = moderationTarget;
                  setModerationTarget(null);
                  onOpenPublicProfile?.(target.userId, target.userName);
                }}
                className="w-full min-h-[42px] px-4 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/30 text-purple-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Profilinə Bax</span>
              </button>

              {isRoomHost && moderationTarget.seatNumber > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onHostToggleSeatMute?.(
                        room.id,
                        moderationTarget.seatNumber,
                        !moderationTarget.isMuted
                      );
                      setModerationTarget(null);
                    }}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-extrabold flex items-center gap-2.5 cursor-pointer"
                  >
                    {moderationTarget.isMuted ? (
                      <>
                        <Mic className="w-4 h-4 text-emerald-300" />
                        <span>Mikrofonu Aç</span>
                      </>
                    ) : (
                      <>
                        <MicOff className="w-4 h-4 text-amber-300" />
                        <span>Mikrofonu Bağla (Mute)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onHostKickUser?.(
                        room.id,
                        moderationTarget.seatNumber,
                        moderationTarget.userId,
                        moderationTarget.userName
                      );
                      setModerationTarget(null);
                    }}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-extrabold flex items-center gap-2.5 cursor-pointer"
                  >
                    <UserX className="w-4 h-4 text-rose-400" />
                    <span>Otaqdan At (Kick)</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onHostReportOrBlockUser?.(
                          room.id,
                          moderationTarget.userId,
                          moderationTarget.userName,
                          'report'
                        );
                        setModerationTarget(null);
                      }}
                      className="min-h-[42px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 text-amber-300" />
                      <span>Şikayət Et</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onHostReportOrBlockUser?.(
                          room.id,
                          moderationTarget.userId,
                          moderationTarget.userName,
                          'block'
                        );
                        setModerationTarget(null);
                      }}
                      className="min-h-[42px] px-3 rounded-xl bg-rose-950/70 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5 text-rose-400" />
                      <span>Blokla</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 9-Cell Lucky Spin Wheel (Şans Çarxı - 50 Sikkə) Modal */}
      {isSpinWheelOpen && (
        <div
          onClick={() => !isSpinning && setIsSpinWheelOpen(false)}
          className="fixed inset-0 z-[135] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-amber-300/45 bg-gradient-to-b from-[#291046] via-[#170929] to-[#0D0518] p-5 space-y-4 shadow-[0_0_50px_rgba(251,191,36,0.3)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-purple-500 text-slate-950 flex items-center justify-center shadow-lg">
                  <Dices className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-amber-200">
                    Şans Çarxı (9 Xana)
                  </h3>
                  <p className="text-[11px] text-purple-200/80">
                    1 fırlatma: {SPIN_WHEEL_COST} sikkə · Sikkə və ya Hədiyyə qazan
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSpinning}
                onClick={() => setIsSpinWheelOpen(false)}
                aria-label="Bağla"
                className="min-w-[36px] min-h-[36px] rounded-xl text-slate-400 hover:text-white disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {SPIN_WHEEL_PRIZES.map((cell, idx) => {
                const isActive = spinActiveIndex === idx;
                const isJackpot =
                  cell.id === 'spin_c100' ||
                  cell.id === 'spin_c200' ||
                  cell.id === 'spin_c500';
                return (
                  <div
                    key={cell.id}
                    className={`relative overflow-hidden rounded-2xl border p-2.5 flex flex-col items-center justify-center text-center min-h-[88px] transition-all duration-150 ${
                      isActive
                        ? 'border-amber-200 bg-gradient-to-b from-amber-400/45 via-yellow-500/25 to-purple-700/60 scale-105 shadow-[0_0_28px_rgba(251,191,36,0.85),inset_0_1px_0_rgba(255,255,255,0.45)]'
                        : isJackpot
                        ? 'border-amber-400/45 bg-gradient-to-b from-purple-900/55 via-[#1C0D33] to-[#110621] shadow-[0_8px_18px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(251,191,36,0.28)]'
                        : 'border-amber-300/25 bg-gradient-to-b from-white/[0.11] via-white/[0.04] to-black/35 shadow-[0_6px_14px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.18)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/25 to-transparent blur-[1px]"
                    />
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border shadow-inner ${
                        isActive
                          ? 'bg-gradient-to-br from-amber-300/40 to-purple-500/40 border-amber-200/70 shadow-[0_4px_14px_rgba(251,191,36,0.65)]'
                          : isJackpot
                          ? 'bg-gradient-to-br from-amber-400/25 to-rose-500/25 border-amber-300/40'
                          : 'bg-gradient-to-br from-white/15 to-purple-900/30 border-white/15'
                      }`}
                    >
                      <LuxuryGiftIcon3D
                        giftId={cell.giftId || cell.id}
                        emoji={cell.emoji}
                        size="sm"
                      />
                    </div>
                    <span className="mt-1.5 text-[11px] font-extrabold text-white leading-tight drop-shadow-sm">
                      {cell.label}
                    </span>
                    <span className="text-[9px] text-amber-200/85 font-mono-num mt-0.5">
                      {cell.type === 'gift' ? '3D Hədiyyə' : isJackpot ? 'Cekpot' : 'Sikkə'}
                    </span>
                  </div>
                );
              })}
            </div>

            {spinResult && (
              <div className="rounded-2xl border border-amber-300/45 bg-amber-400/15 px-3.5 py-2.5 text-center space-y-0.5">
                <p className="text-xs font-extrabold text-amber-200">
                  {spinResult.emoji} {spinResult.label}
                </p>
                <p className="text-[11px] text-slate-200">{spinResult.subtext}</p>
              </div>
            )}

            <button
              type="button"
              disabled={isSpinning}
              onClick={handleStartLuckySpin}
              className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-amber-500/30 hover:brightness-105 disabled:opacity-55 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isSpinning
                  ? 'Fırlanır...'
                  : `Fırlat (${SPIN_WHEEL_COST} Sikkə)`}
              </span>
            </button>
          </div>
        </div>
      )}

      <GameHubModal
        isOpen={isGameHubOpen}
        roomId={room.id}
        currentUserName={currentUser.fullName}
        currentUserId={currentUser.id}
        currentUserFlag={currentUser.countryFlag || '🇦🇿'}
        currentUserAvatarUrl={currentUser.avatarUrl || ''}
        onClose={() => setIsGameHubOpen(false)}
        onSyncRoomMessage={(txt) => onSendMessage(room.id, txt)}
      />

      <QuizModal
        isOpen={isQuizOpen}
        userId={currentUser.id}
        onClose={() => setIsQuizOpen(false)}
        onRewardClaimed={onQuizRewardClaimed}
      />

      {onReportUser && (
        <ReportUserModal
          isOpen={isReportRoomOpen}
          targetUserId={room.ownerId}
          targetUserName={room.ownerName}
          onClose={() => setIsReportRoomOpen(false)}
          onSubmitReport={onReportUser}
        />
      )}
    </div>
  );
};

const SeatCircularVideo: React.FC<{
  stream: MediaStream;
  label: string;
  avatarUrl?: string;
  mirrored?: boolean;
  muted?: boolean;
  shape?: 'circle' | 'rect';
}> = ({ stream, label, avatarUrl, mirrored = false, muted = true, shape = 'circle' }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [hasFrame, setHasFrame] = useState(false);

  useEffect(() => {
    setHasFrame(false);
    const el = videoRef.current;
    if (!el) return;
    el.srcObject = stream;
    void el.play().catch(() => {});
  }, [stream]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${
        shape === 'circle' ? 'rounded-full border-2 border-[#0B0613]' : ''
      }`}
      style={{
        borderRadius: shape === 'circle' ? '9999px' : undefined,
      }}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={label}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-amber-500/35 to-purple-800/70 flex items-center justify-center font-display font-bold text-white text-sm">
          {(label || 'P').slice(0, 1).toUpperCase()}
        </div>
      )}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        onLoadedMetadata={(e) => {
          void e.currentTarget.play().catch(() => {});
        }}
        onLoadedData={(e) => {
          if (e.currentTarget.videoWidth > 0) setHasFrame(true);
        }}
        onPlaying={() => setHasFrame(true)}
        aria-label={label}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          borderRadius: shape === 'circle' ? '9999px' : undefined,
          transform: mirrored ? 'scaleX(-1)' : undefined,
          opacity: hasFrame ? 1 : 0,
          transition: 'opacity 0.2s ease',
        }}
      />
    </div>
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
