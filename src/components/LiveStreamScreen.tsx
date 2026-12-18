import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  CameraOff,
  Check,
  Coins,
  Crown,
  Eye,
  Flag,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  Heart,
  Mic,
  MicOff,
  Plus,
  Radio,
  RefreshCw,
  Send,
  Smile,
  Sparkles,
  Swords,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { sanitizeText } from '../lib/security';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  fetchRoomMessages,
  mapRoomMessageFromRow,
  parsePkStateFromRow,
  syncInsertRoomMessage,
} from '../lib/supabaseSync';
import { isZegoCloudConfigured } from '../lib/zegocloud';
import type {
  GiftCategory,
  GiftDefinition,
  LiveStreamRoom,
  PkBattleState,
  RoomChatMessage,
  UserProfile,
} from '../types/pultok';
import { EmojiPicker } from './EmojiPicker';
import {
  GiftDrawerSheet,
  type GiftCurrencyType,
  type GiftRecipientOption,
} from './GiftDrawerSheet';
import { PkArenaHud, type PkComboBannerState } from './PkArenaHud';
import { PkResultModal, type PkResultBannerState } from './PkResultModal';
import { ReportUserModal } from './ReportUserModal';
import { GameHubModal, QuizModal } from './RoomExtrasModals';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';
import { ZegoPrebuiltStage } from './ZegoPrebuiltStage';

const LIVE_PK_DURATION_SEC = 300;

const LIVE_CHAT_EMOJIS = [
  '❤️',
  '🔥',
  '😂',
  '😍',
  '👏',
  '🌹',
  '👑',
  '💎',
  '🎉',
  '😘',
  '😎',
  '🥰',
];

export type LiveColorFilterId =
  | 'none'
  | 'natural_beauty'
  | 'golden_sun'
  | 'cyber_neon'
  | 'vintage'
  | 'bw'
  | 'cool_blue';

export type LiveMaskEffectId =
  | 'none'
  | 'crown'
  | 'hearts'
  | 'wings'
  | 'stars'
  | 'fire';

const LIVE_COLOR_FILTERS: ReadonlyArray<{
  id: LiveColorFilterId;
  label: string;
  badge: string;
  filterClass: string;
  swatchClass: string;
}> = [
  {
    id: 'none',
    label: 'Normal',
    badge: '○',
    filterClass: '',
    swatchClass: 'from-slate-600 to-slate-800',
  },
  {
    id: 'natural_beauty',
    label: 'Təbii Gözəllik',
    badge: '✨',
    filterClass: 'brightness-110 contrast-[1.03] saturate-110 blur-[0.25px]',
    swatchClass: 'from-rose-300 via-pink-200 to-amber-200',
  },
  {
    id: 'golden_sun',
    label: 'Qızılı Günəş',
    badge: '☀️',
    filterClass: 'brightness-110 sepia-[0.32] saturate-160 contrast-105',
    swatchClass: 'from-amber-400 via-orange-400 to-yellow-300',
  },
  {
    id: 'cyber_neon',
    label: 'Kiber Neon',
    badge: '⚡',
    filterClass: 'brightness-110 contrast-125 saturate-180 hue-rotate-15',
    swatchClass: 'from-fuchsia-500 via-violet-500 to-cyan-400',
  },
  {
    id: 'vintage',
    label: 'Vintage',
    badge: '🎞️',
    filterClass: 'sepia-[0.45] contrast-115 brightness-95 saturate-110',
    swatchClass: 'from-amber-700 via-yellow-600 to-stone-800',
  },
  {
    id: 'bw',
    label: 'Ağ-Qara',
    badge: '🖤',
    filterClass: 'grayscale contrast-130 brightness-105',
    swatchClass: 'from-zinc-200 via-zinc-500 to-zinc-900',
  },
  {
    id: 'cool_blue',
    label: 'Soyuq Mavi',
    badge: '❄️',
    filterClass: 'brightness-105 contrast-110 saturate-125 -hue-rotate-30',
    swatchClass: 'from-sky-400 via-cyan-500 to-blue-600',
  },
];

const LIVE_MASKS: ReadonlyArray<{
  id: LiveMaskEffectId;
  label: string;
  emoji: string;
}> = [
  { id: 'none', label: 'Maskasız', emoji: '○' },
  { id: 'crown', label: 'Qızılı Kral Tacı', emoji: '👑' },
  { id: 'hearts', label: 'Uçan Qırmızı Ürəklər', emoji: '💖' },
  { id: 'wings', label: 'Neon Qanadlar', emoji: '🪽' },
  { id: 'stars', label: 'Parıltılı Ulduz Yağışı', emoji: '✨' },
  { id: 'fire', label: 'Alov Çərçivəsi', emoji: '🔥' },
];

interface LiveStreamScreenProps {
  stream: LiveStreamRoom;
  currentUser: UserProfile;
  onlineUsers?: UserProfile[];
  giftCatalog?: GiftDefinition[];
  isFollowingHost: boolean;
  autoJoinAsChallenger?: boolean;
  onExit: () => void;
  onEndBroadcast?: (streamId: string) => void;
  onSendPkInvite?: (
    opponent: UserProfile,
    mode?: 'pk' | 'guest'
  ) => Promise<boolean> | boolean;
  onToggleFollowHost: () => void;
  onSendMessage: (streamId: string, text: string) => boolean | void;
  onSendGift: (
    streamId: string,
    gift: GiftDefinition,
    recipientOverride?: {
      side?: 'red' | 'blue';
      userId?: string;
      userName: string;
    },
    currency?: GiftCurrencyType
  ) => boolean | Promise<boolean>;
  onUpdateStreamPkState?: (
    streamId: string,
    pkState: PkBattleState | null
  ) => void;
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
  onNotify?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onReportUser?: (payload: {
    reportedUserId: string;
    reportedUserName: string;
    reportedUserUsername?: string;
    reason: string;
    details?: string;
  }) => void;
  onQuizRewardClaimed?: (newCoins?: number, added?: number) => void;
}

interface FloatingHeart {
  id: string;
  offsetX: number;
}

interface PkPanelTapHeart {
  id: string;
  side: 'red' | 'blue';
  xPct: number;
  yPct: number;
}

const PeerVideoStream: React.FC<{
  stream: MediaStream;
  className?: string;
  muted?: boolean;
  style?: React.CSSProperties;
  fallbackAvatarUrl?: string;
  fallbackAlt?: string;
}> = ({
  stream,
  className = 'w-full h-full object-cover',
  muted = false,
  style,
  fallbackAvatarUrl,
  fallbackAlt = '',
}) => {
  const elRef = useRef<HTMLVideoElement | null>(null);
  const [hasFrame, setHasFrame] = useState(false);

  useEffect(() => {
    setHasFrame(false);
    const el = elRef.current;
    if (!el || !stream) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    void el.play().catch(() => {});
  }, [stream]);

  if (fallbackAvatarUrl) {
    return (
      <div className="relative w-full h-full rounded-full overflow-hidden">
        <img
          src={fallbackAvatarUrl}
          alt={fallbackAlt}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <video
          ref={elRef}
          autoPlay
          playsInline
          muted={muted}
          onLoadedData={(e) => {
            if (e.currentTarget.videoWidth > 0) setHasFrame(true);
          }}
          onPlaying={() => setHasFrame(true)}
          style={{ ...style, position: 'relative', opacity: hasFrame ? 1 : 0, transition: 'opacity 0.2s ease' }}
          className={className}
        />
      </div>
    );
  }

  return (
    <video
      ref={elRef}
      autoPlay
      playsInline
      muted={muted}
      style={style}
      className={className}
    />
  );
};

export const LiveStreamScreen: React.FC<LiveStreamScreenProps> = ({
  stream,
  currentUser,
  onlineUsers,
  giftCatalog,
  isFollowingHost,
  autoJoinAsChallenger = false,
  onExit,
  onEndBroadcast,
  onSendPkInvite,
  onToggleFollowHost,
  onSendMessage,
  onSendGift,
  onUpdateStreamPkState,
  onRemoteGiftReceived,
  onOpenWallet,
  onNotify,
  onReportUser,
  onQuizRewardClaimed,
}) => {
  const [chatText, setChatText] = useState('');
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const isInitialHost = Boolean(
    stream.isHostSelf || stream.hostId === currentUser.id
  );
  const [cameraOn, setCameraOn] = useState(isInitialHost);
  const [micOn, setMicOn] = useState(isInitialHost);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [activeColorFilter, setActiveColorFilter] =
    useState<LiveColorFilterId>('none');
  const [activeMask, setActiveMask] = useState<LiveMaskEffectId>('none');
  const [effectsDrawerTab, setEffectsDrawerTab] =
    useState<'filters' | 'masks'>('filters');
  const [isEffectsMenuOpen, setIsEffectsMenuOpen] = useState(false);
  const [isLiveEmojiOpen, setIsLiveEmojiOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isSimulatedCam, setIsSimulatedCam] = useState(false);
  const [zegoFailed, setZegoFailed] = useState(false);
  const [zegoHostProbeDone, setZegoHostProbeDone] = useState(false);
  const [zegoHostHasCam, setZegoHostHasCam] = useState(false);

  // Video PK State
  const [pkState, setPkState] = useState<PkBattleState | null>(
    stream.pkState || null
  );
  const [pkNowMs, setPkNowMs] = useState(() => Date.now());
  const [pkComboBanner, setPkComboBanner] = useState<PkComboBannerState | null>(
    null
  );
  const [pkResultBanner, setPkResultBanner] =
    useState<PkResultBannerState | null>(null);
  const [selectedGiftTargetId, setSelectedGiftTargetId] = useState<string>('red');
  const [dbLiveMessages, setDbLiveMessages] = useState<RoomChatMessage[]>([]);
  const [isChallengerJoined, setIsChallengerJoined] = useState(
    Boolean(autoJoinAsChallenger)
  );
  const [challengerCameraReady, setChallengerCameraReady] = useState(false);
  const [isPkOpponentModalOpen, setIsPkOpponentModalOpen] = useState(false);
  const [inviteMode, setInviteMode] = useState<'pk' | 'guest'>('pk');
  const [pkOpponentSearch, setPkOpponentSearch] = useState('');
  const [pendingPkOpponent, setPendingPkOpponent] = useState<UserProfile | null>(
    null
  );
  const [pkTapHearts, setPkTapHearts] = useState<PkPanelTapHeart[]>([]);
  const [remotePeerStream, setRemotePeerStream] = useState<MediaStream | null>(
    null
  );

  interface PalaceSeatItem {
    seatNumber: number;
    occupantId: string | null;
    occupantName: string;
    occupantAvatarUrl: string;
    isMuted: boolean;
    isCameraOn: boolean;
    isHost: boolean;
  }

  const [palaceSeats, setPalaceSeats] = useState<PalaceSeatItem[]>(() => {
    const palaceApi = (
      window as unknown as {
        PulTokPalaceSeats?: { createSeats?: (n: number) => PalaceSeatItem[] };
      }
    ).PulTokPalaceSeats;
    const base = palaceApi?.createSeats
      ? palaceApi.createSeats(8)
      : Array.from({ length: 8 }, (_, idx) => ({
          seatNumber: idx + 1,
          occupantId: null,
          occupantName: '',
          occupantAvatarUrl: '',
          isMuted: true,
          isCameraOn: false,
          isHost: idx === 0,
        }));
    if (base[0]) {
      base[0] = {
        ...base[0],
        occupantId: stream.hostId,
        occupantName: stream.hostName,
        occupantAvatarUrl: stream.hostAvatarUrl,
        isMuted: false,
        isCameraOn: true,
        isHost: true,
      };
    }
    return base;
  });

  const [isGameHubOpen, setIsGameHubOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isReportLiveOpen, setIsReportLiveOpen] = useState(false);
  const [translatedLiveMsgs, setTranslatedLiveMsgs] = useState<Record<string, string>>({});
  const [translateLang, setTranslateLang] = useState<'az' | 'tr' | 'en' | 'ru' | 'ar'>('az');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const challengerVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const challengerStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const hasScrolledInitRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const micOnRef = useRef(micOn);
  micOnRef.current = micOn;
  const pkPersistTimerRef = useRef<number | null>(null);
  const latestPkStateRef = useRef<PkBattleState | null>(pkState);
  latestPkStateRef.current = pkState;

  const pkComboTrackerRef = useRef<{
    side: 'red' | 'blue' | null;
    count: number;
    lastAtMs: number;
  }>({ side: null, count: 0, lastAtMs: 0 });
  const pkComboHideTimerRef = useRef<number | null>(null);
  const pkResultHideTimerRef = useRef<number | null>(null);
  const processedControlIdsRef = useRef<Set<string>>(new Set());
  const seenGiftIdsRef = useRef<Set<string>>(new Set());
  const initialMessagesLoadedRef = useRef(false);
  const liveChannelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(
    null
  );
  const onRemoteGiftReceivedRef = useRef(onRemoteGiftReceived);
  onRemoteGiftReceivedRef.current = onRemoteGiftReceived;

  const canToggleBroadcastCam = Boolean(
    stream.isHostSelf ||
      stream.hostId === currentUser.id ||
      currentUser.role === 'owner' ||
      currentUser.role === 'superadmin' ||
      currentUser.role === 'admin'
  );
  const canControlPk = Boolean(
    canToggleBroadcastCam ||
      (pkState?.active &&
        (pkState.rightUserId === currentUser.id || isChallengerJoined))
  );
  const useZegoLive = isZegoCloudConfigured() && !zegoFailed;

  // Sync incoming PK state prop (both activation and deactivation)
  useEffect(() => {
    if (stream.pkState?.active) {
      setPkState(stream.pkState);
      setPendingPkOpponent(null);
      setIsPkOpponentModalOpen(false);
      if (
        (autoJoinAsChallenger || stream.pkState.rightUserId === currentUser.id) &&
        !canToggleBroadcastCam
      ) {
        setIsChallengerJoined(true);
      }
    } else if (
      stream.pkState &&
      !stream.pkState.active &&
      stream.pkState.endedAtMs &&
      latestPkStateRef.current?.active
    ) {
      finalizeLivePk(
        {
          s1: stream.pkState.seat1Score,
          s2: stream.pkState.seat2Score,
        },
        false
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream.pkState, autoJoinAsChallenger, canToggleBroadcastCam, currentUser.id]);

  // 1-second timer for Video PK Countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPkNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (pkComboHideTimerRef.current) {
        window.clearTimeout(pkComboHideTimerRef.current);
      }
      if (pkResultHideTimerRef.current) {
        window.clearTimeout(pkResultHideTimerRef.current);
      }
      if (pkPersistTimerRef.current) {
        window.clearTimeout(pkPersistTimerRef.current);
      }
    };
  }, []);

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
        id: `live_combo_${now}_${nextCount}`,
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

  const finalizeLivePk = (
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
    const leftLabel = pkState.leftName || stream.hostName || 'Sol Komanda';
    const rightLabel = pkState.rightName || 'Rəqib VIP';
    const winnerSide: 'red' | 'blue' | 'draw' =
      s1 > s2 ? 'red' : s2 > s1 ? 'blue' : 'draw';
    const winnerName =
      winnerSide === 'red'
        ? leftLabel
        : winnerSide === 'blue'
        ? rightLabel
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
      ? pkApi.endPk(stream.id, pkState, { s1, s2 })
      : {
          ...pkState,
          active: false,
          mode: 'video',
          seat1Score: s1,
          seat2Score: s2,
          winnerSide,
          winnerName,
          endedAtMs: endedAt,
        };

    setPkState(endedPk);
    setPkComboBanner(null);
    setIsChallengerJoined(false);
    setPkResultBanner({
      winnerName,
      winnerSide,
      leftName: leftLabel,
      rightName: rightLabel,
      leftAvatar: pkState.leftAvatar || stream.hostAvatarUrl,
      rightAvatar: pkState.rightAvatar || ASSETS.vipAvatar,
      leftScore: s1,
      rightScore: s2,
    });

    if (pkResultHideTimerRef.current) {
      window.clearTimeout(pkResultHideTimerRef.current);
    }
    pkResultHideTimerRef.current = window.setTimeout(() => {
      setPkResultBanner(null);
      setPkState(null);
    }, 5000);

    onUpdateStreamPkState?.(stream.id, endedPk);

    if (shouldBroadcast && isSupabaseConfigured) {
      const endControlId = `lpk_end_${endedAt}`;
      processedControlIdsRef.current.add(endControlId);
      void syncInsertRoomMessage({
        id: endControlId,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__PK_END__:${endedAt}:${s1}:${s2}`,
      });
      void syncInsertRoomMessage({
        id: `lpk_res_${endedAt}`,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: 'Video PK Nəticə',
        msg_type: 'system',
        text:
          winnerSide === 'draw'
            ? `⚔️ Video PK bərabərliklə bitdi! (${s1} - ${s2})`
            : `👑 Video PK Qalibi: ${winnerName}! (${s1} - ${s2})`,
      });
      try {
        liveChannelRef.current?.send({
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
    finalizeLivePk(undefined, canToggleBroadcastCam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pkState?.active, pkRemainingSec]);

  const applyLivePkMessages = (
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
        const rightCandidate = parts[3]
          ? sanitizeText(decodeURIComponent(parts[3]), 60)
          : 'Rəqib VIP';
        const rightCandidateId = parts[4] ? decodeURIComponent(parts[4]) : undefined;
        if (Date.now() - startedAtMs < LIVE_PK_DURATION_SEC * 1000) {
          pkComboTrackerRef.current = { side: null, count: 0, lastAtMs: 0 };
          setPkComboBanner(null);
          setPkResultBanner(null);
          setPendingPkOpponent(null);
          setPkState({
            active: true,
            mode: 'video',
            startedAtMs,
            durationSec: LIVE_PK_DURATION_SEC,
            seat1Score: 0,
            seat2Score: 0,
            leftName: stream.hostName,
            rightName: rightCandidate,
            leftAvatar: stream.hostAvatarUrl,
            rightAvatar: ASSETS.vipAvatar,
            rightUserId: rightCandidateId,
          });
          if (rightCandidateId && rightCandidateId === currentUser.id && !canToggleBroadcastCam) {
            setIsChallengerJoined(true);
          }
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
      } else if (m.text.startsWith('__PK_CHALLENGER__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        const parts = m.text.split(':');
        const challengerName = parts[1]
          ? sanitizeText(decodeURIComponent(parts[1]), 60)
          : 'Rəqib VIP';
        const challengerAvatar = parts[2] ? decodeURIComponent(parts[2]) : '';
        const challengerId = parts[3] ? decodeURIComponent(parts[3]) : undefined;
        setPkState((prev) =>
          prev
            ? {
                ...prev,
                rightName: challengerName,
                rightAvatar: challengerAvatar || prev.rightAvatar,
                rightUserId: challengerId || prev.rightUserId,
              }
            : prev
        );
        if (challengerId && challengerId === currentUser.id && !canToggleBroadcastCam) {
          setIsChallengerJoined(true);
        }
      } else if (m.text.startsWith('__PK_END__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        if (!isInitialBatch) {
          const parts = m.text.split(':');
          const s1 = Number(parts[2]);
          const s2 = Number(parts[3]);
          finalizeLivePk(
            Number.isFinite(s1) && Number.isFinite(s2) ? { s1, s2 } : undefined,
            false
          );
        } else {
          setPkState(null);
        }
      } else if (
        m.text.startsWith('__LIVE_EFFECT__:') ||
        m.text.startsWith('__LIVE_COLOR__:')
      ) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        const rawEffect = m.text
          .replace('__LIVE_EFFECT__:', '')
          .replace('__LIVE_COLOR__:', '')
          .trim();
        const matched = LIVE_COLOR_FILTERS.find((ef) => ef.id === rawEffect);
        if (matched) {
          setActiveColorFilter(matched.id);
        }
      } else if (m.text.startsWith('__LIVE_MASK__:')) {
        if (processedControlIdsRef.current.has(m.id)) continue;
        processedControlIdsRef.current.add(m.id);
        const rawMask = m.text.replace('__LIVE_MASK__:', '').trim();
        const matched = LIVE_MASKS.find((mk) => mk.id === rawMask);
        if (matched) {
          setActiveMask(matched.id);
        }
      }
    }
  };

  // Realtime + 5s sync for Video PK live_rooms & room_messages
  useEffect(() => {
    seenGiftIdsRef.current = new Set();
    processedControlIdsRef.current = new Set();
    initialMessagesLoadedRef.current = false;

    if (!isSupabaseConfigured || !supabase) {
      setDbLiveMessages([]);
      return;
    }
    const client = supabase;
    let active = true;

    const syncMessages = async () => {
      const rows = await fetchRoomMessages(stream.id);
      if (!active || !Array.isArray(rows)) return;
      const isInitial = !initialMessagesLoadedRef.current;
      applyLivePkMessages(rows, isInitial);
      if (isInitial) {
        rows.forEach((m) => {
          if (m?.id) seenGiftIdsRef.current.add(m.id);
        });
        initialMessagesLoadedRef.current = true;
      } else {
        rows.forEach((m) => {
          if (m?.id && m.type === 'gift' && !seenGiftIdsRef.current.has(m.id)) {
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
      if (rows.length > 0) {
        setDbLiveMessages((prev) => {
          if (prev.length === 0) return rows;
          const existingIds = new Set(prev.map((m) => m.id));
          const additions = rows.filter((m) => m?.id && !existingIds.has(m.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }
    };

    void syncMessages();

    const syncInterval = window.setInterval(() => {
      if (!active || document.hidden) return;
      void syncMessages();
    }, 5000);

    const channel = client
      .channel(`live_pk_sync_${stream.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'room_messages',
          filter: `room_id=eq.${stream.id}`,
        },
        (payload) => {
          if (!active || !payload.new) return;
          const rawRow = payload.new as Record<string, unknown>;
          const incoming = mapRoomMessageFromRow(rawRow);
          applyLivePkMessages([incoming], false);
          setDbLiveMessages((prev) =>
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
      .on('broadcast', { event: 'pk_score_delta' }, (msg) => {
        if (!active || !msg?.payload) return;
        const p = msg.payload as {
          id?: string;
          side?: 'red' | 'blue';
          points?: number;
          senderId?: string;
          senderName?: string;
          emoji?: string;
          isTap?: boolean;
        };
        if (!p.id || processedControlIdsRef.current.has(p.id)) return;
        processedControlIdsRef.current.add(p.id);
        const side = p.side === 'blue' ? 'blue' : 'red';
        const pts = Math.max(0, Number(p.points) || 0);
        if (pts <= 0) return;

        setPkState((prev) => {
          if (!prev || !prev.active) return prev;
          return side === 'red'
            ? { ...prev, seat1Score: prev.seat1Score + pts }
            : { ...prev, seat2Score: prev.seat2Score + pts };
        });

        if (p.isTap) {
          spawnPkTapHeart(side, 25 + Math.random() * 50, 35 + Math.random() * 40);
        } else {
          triggerPkCombo(side, p.senderName || 'VIP', p.emoji || '🎁');
        }
      })
      .on('broadcast', { event: 'pk_ended' }, (msg) => {
        if (!active || !msg?.payload) return;
        const p = msg.payload as { s1?: number; s2?: number };
        finalizeLivePk(
          typeof p.s1 === 'number' && typeof p.s2 === 'number'
            ? { s1: p.s1, s2: p.s2 }
            : undefined,
          false
        );
      })
      .on('broadcast', { event: 'webrtc_signal' }, async (msg) => {
        if (!active || !msg?.payload || typeof RTCPeerConnection === 'undefined') return;
        const p = msg.payload as {
          senderId?: string;
          kind?: 'ready' | 'offer' | 'answer' | 'ice';
          sdp?: RTCSessionDescriptionInit;
          candidate?: RTCIceCandidateInit;
        };
        if (!p.senderId || p.senderId === currentUser.id) return;

        const createOrGetPc = (): RTCPeerConnection => {
          if (peerConnectionRef.current) return peerConnectionRef.current;
          const pc = new RTCPeerConnection({
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
            ],
          });
          pc.ontrack = (ev) => {
            const incomingStream = ev.streams?.[0];
            if (incomingStream) {
              setRemotePeerStream(incomingStream);
            }
          };
          pc.onicecandidate = (ev) => {
            if (ev.candidate && liveChannelRef.current) {
              void liveChannelRef.current.send({
                type: 'broadcast',
                event: 'webrtc_signal',
                payload: {
                  senderId: currentUser.id,
                  kind: 'ice',
                  candidate: ev.candidate.toJSON(),
                },
              });
            }
          };
          const localStream = canToggleBroadcastCam
            ? mediaStreamRef.current
            : challengerStreamRef.current;
          if (localStream) {
            localStream.getTracks().forEach((track) => {
              pc.addTrack(track, localStream);
            });
          }
          peerConnectionRef.current = pc;
          return pc;
        };

        try {
          if (p.kind === 'ready' && canToggleBroadcastCam) {
            if (peerConnectionRef.current?.connectionState === 'connected') {
              return;
            }
            if (peerConnectionRef.current) {
              peerConnectionRef.current.close();
              peerConnectionRef.current = null;
            }
            const pc = createOrGetPc();
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await liveChannelRef.current?.send({
              type: 'broadcast',
              event: 'webrtc_signal',
              payload: {
                senderId: currentUser.id,
                kind: 'offer',
                sdp: offer,
              },
            });
          } else if (p.kind === 'offer' && p.sdp && !canToggleBroadcastCam) {
            if (peerConnectionRef.current) {
              peerConnectionRef.current.close();
              peerConnectionRef.current = null;
            }
            const pc = createOrGetPc();
            await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
            for (const c of pendingIceCandidatesRef.current) {
              await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
            pendingIceCandidatesRef.current = [];
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await liveChannelRef.current?.send({
              type: 'broadcast',
              event: 'webrtc_signal',
              payload: {
                senderId: currentUser.id,
                kind: 'answer',
                sdp: answer,
              },
            });
          } else if (p.kind === 'answer' && p.sdp && canToggleBroadcastCam) {
            const pc = peerConnectionRef.current;
            if (pc && pc.signalingState !== 'stable') {
              await pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
              for (const c of pendingIceCandidatesRef.current) {
                await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
              }
              pendingIceCandidatesRef.current = [];
            }
          } else if (p.kind === 'ice' && p.candidate) {
            const pc = peerConnectionRef.current;
            if (pc && pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(p.candidate)).catch(() => {});
            } else {
              pendingIceCandidatesRef.current.push(p.candidate);
            }
          }
        } catch {
          // Ignore transient WebRTC negotiation error
        }
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_rooms',
          filter: `id=eq.${stream.id}`,
        },
        (payload) => {
          if (!active || !payload.new) return;
          const row = payload.new as Record<string, unknown>;
          if (row.pk_state !== undefined) {
            const parsedPk = parsePkStateFromRow(row);
            if (parsedPk?.active) {
              setPkState(parsedPk);
              if (
                parsedPk.rightUserId === currentUser.id &&
                !canToggleBroadcastCam
              ) {
                setIsChallengerJoined(true);
              }
            } else if (parsedPk && !parsedPk.active && parsedPk.endedAtMs) {
              finalizeLivePk(
                { s1: parsedPk.seat1Score, s2: parsedPk.seat2Score },
                false
              );
            }
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && active && !canToggleBroadcastCam) {
          void channel.send({
            type: 'broadcast',
            event: 'webrtc_signal',
            payload: {
              senderId: currentUser.id,
              kind: 'ready',
            },
          });
        }
      });

    liveChannelRef.current = channel;

    return () => {
      active = false;
      liveChannelRef.current = null;
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      pendingIceCandidatesRef.current = [];
      setRemotePeerStream(null);
      window.clearInterval(syncInterval);
      void client.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream.id, currentUser.id, currentUser.fullName]);

  // 1. Mandatory instant camera acquisition on mount and on facingMode/camera toggle
  useEffect(() => {
    if (!canToggleBroadcastCam || !cameraOn) {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      setCameraReady(false);
      return;
    }

    let isCancelled = false;

    const startDirectCamera = async () => {
      // Ensure any previous tracks are stopped before acquiring new ones (especially on flip)
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          let stream: MediaStream | null = null;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: cameraFacing },
              audio: true,
            });
          } catch {
            // Audio error or mic in use: fallback to video only
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: cameraFacing },
              audio: false,
            });
          }

          if (isCancelled) {
            stream?.getTracks().forEach((t) => t.stop());
            return;
          }

          if (stream) {
            mediaStreamRef.current = stream;
            stream.getAudioTracks().forEach((t) => {
              t.enabled = micOnRef.current;
            });

            if (videoRef.current) {
              videoRef.current.srcObject = stream;
              void videoRef.current.play().catch(() => {});
            }
            setCameraReady(true);
            setIsSimulatedCam(false);
          } else {
            setCameraReady(false);
            setIsSimulatedCam(true);
          }
        } catch {
          if (!isCancelled) {
            setCameraReady(false);
            setIsSimulatedCam(true);
          }
        }
      } else {
        setCameraReady(false);
        setIsSimulatedCam(true);
      }
    };

    void startDirectCamera();

    return () => {
      isCancelled = true;
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, [canToggleBroadcastCam, cameraOn, cameraFacing]);

  // Synchronize video element with stream when re-mounting or element becomes ready
  useEffect(() => {
    if (canToggleBroadcastCam && cameraOn && mediaStreamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== mediaStreamRef.current) {
        videoRef.current.srcObject = mediaStreamRef.current;
        void videoRef.current.play().catch(() => {});
      }
    }
  });

  // Toggle microphone audio track cleanly without restarting camera
  useEffect(() => {
    if (!mediaStreamRef.current) return;
    mediaStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = micOn;
    });
  }, [micOn]);

  // Challenger camera stream when a viewer/guest joins right PK slot + WebRTC handshake
  useEffect(() => {
    if (!pkState?.active) {
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      pendingIceCandidatesRef.current = [];
      setRemotePeerStream(null);
    }

    if (!pkState?.active || !isChallengerJoined) {
      if (challengerStreamRef.current) {
        challengerStreamRef.current.getTracks().forEach((t) => t.stop());
        challengerStreamRef.current = null;
      }
      setChallengerCameraReady(false);
      return;
    }

    let cancelled = false;
    const notifyGuestReady = () => {
      if (!liveChannelRef.current || canToggleBroadcastCam) return;
      void liveChannelRef.current.send({
        type: 'broadcast',
        event: 'webrtc_signal',
        payload: {
          senderId: currentUser.id,
          kind: 'ready',
        },
      });
    };

    const readyRetryTimer = window.setInterval(() => {
      if (!cancelled && !peerConnectionRef.current?.remoteDescription) {
        notifyGuestReady();
      }
    }, 2500);

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: true })
        .then((media) => {
          if (cancelled) {
            media.getTracks().forEach((t) => t.stop());
            return;
          }
          challengerStreamRef.current = media;
          if (challengerVideoRef.current) {
            challengerVideoRef.current.srcObject = media;
            void challengerVideoRef.current.play().catch(() => {});
          }
          setChallengerCameraReady(true);
          if (peerConnectionRef.current && peerConnectionRef.current.getSenders().length === 0) {
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
            pendingIceCandidatesRef.current = [];
          }
          notifyGuestReady();
        })
        .catch(() => {
          if (!cancelled) {
            setChallengerCameraReady(false);
            notifyGuestReady();
          }
        });
    } else {
      notifyGuestReady();
    }

    return () => {
      cancelled = true;
      window.clearInterval(readyRetryTimer);
      if (challengerStreamRef.current) {
        challengerStreamRef.current.getTracks().forEach((t) => t.stop());
        challengerStreamRef.current = null;
      }
    };
  }, [pkState?.active, isChallengerJoined, canToggleBroadcastCam, currentUser.id]);

  // Attach remote WebRTC stream to remoteVideoRef when available
  useEffect(() => {
    if (remoteVideoRef.current && remotePeerStream) {
      if (remoteVideoRef.current.srcObject !== remotePeerStream) {
        remoteVideoRef.current.srcObject = remotePeerStream;
        void remoteVideoRef.current.play().catch(() => {});
      }
    }
  }, [remotePeerStream, pkState?.active, isChallengerJoined]);

  const combinedMessages = useMemo(() => {
    const merged: RoomChatMessage[] = [];
    const seen = new Set<string>();
    const appendList = (list: RoomChatMessage[]) => {
      if (!Array.isArray(list)) return;
      for (const m of list) {
        if (
          !m?.id ||
          seen.has(m.id) ||
          m.text.startsWith('__PK_START__:') ||
          m.text.startsWith('__PK_SCORE__:') ||
          m.text.startsWith('__PK_END__:') ||
          m.text.startsWith('__PK_CHALLENGER__:') ||
          m.text.startsWith('__LIVE_EFFECT__:')
        ) {
          continue;
        }
        seen.add(m.id);
        merged.push(m);
      }
    };
    appendList(Array.isArray(stream?.messages) ? stream.messages : []);
    appendList(dbLiveMessages);
    return merged;
  }, [stream?.messages, dbLiveMessages]);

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

  const spawnHeart = () => {
    const id = `fh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const offsetX = Math.floor(Math.random() * 44) - 22;
    setFloatingHearts((prev) => [...prev.slice(-14), { id, offsetX }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((item) => item.id !== id));
    }, 2200);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    const allowed = onSendMessage(stream.id, trimmed);
    if (allowed === false) return;

    if (isSupabaseConfigured) {
      const msgId = `lm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const localMsg: RoomChatMessage = {
        id: msgId,
        senderName: currentUser.fullName,
        senderAvatarUrl: currentUser.avatarUrl,
        text: trimmed,
        type: 'chat',
        createdAt: 'İndi',
      };
      setDbLiveMessages((prev) =>
        prev.some((m) => m.id === msgId) ? prev : [...prev, localMsg]
      );
      void syncInsertRoomMessage({
        id: msgId,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        sender_avatar: currentUser.avatarUrl,
        msg_type: 'chat',
        text: trimmed,
      });
    }

    setChatText('');
  };

  const spawnPkTapHeart = (side: 'red' | 'blue', xPct: number, yPct: number) => {
    const id = `pkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setPkTapHearts((prev) => [...prev.slice(-20), { id, side, xPct, yPct }]);
    window.setTimeout(() => {
      setPkTapHearts((prev) => prev.filter((item) => item.id !== id));
    }, 1100);
  };

  const handleTapPkPanel = (
    side: 'red' | 'blue',
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    if (!pkState?.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct =
      rect.width > 0
        ? Math.min(88, Math.max(12, ((e.clientX - rect.left) / rect.width) * 100))
        : 50;
    const yPct =
      rect.height > 0
        ? Math.min(82, Math.max(18, ((e.clientY - rect.top) / rect.height) * 100))
        : 55;

    spawnPkTapHeart(side, xPct, yPct);
    spawnHeart();

    const tapId = `pk_tap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    processedControlIdsRef.current.add(tapId);

    setPkState((prev) => {
      if (!prev || !prev.active) return prev;
      const updated =
        side === 'red'
          ? { ...prev, seat1Score: prev.seat1Score + 1 }
          : { ...prev, seat2Score: prev.seat2Score + 1 };
      latestPkStateRef.current = updated;
      return updated;
    });

    if (liveChannelRef.current) {
      void liveChannelRef.current.send({
        type: 'broadcast',
        event: 'pk_score_delta',
        payload: {
          id: tapId,
          side,
          points: 1,
          senderId: currentUser.id,
          senderName: currentUser.fullName,
          emoji: '❤️',
          isTap: true,
        },
      });
    }

    if (canToggleBroadcastCam) {
      if (pkPersistTimerRef.current) {
        window.clearTimeout(pkPersistTimerRef.current);
      }
      pkPersistTimerRef.current = window.setTimeout(() => {
        if (latestPkStateRef.current?.active) {
          onUpdateStreamPkState?.(stream.id, latestPkStateRef.current);
        }
      }, 1500);
    }
  };

  const handleStartLivePk = (opponent?: {
    id?: string;
    fullName: string;
    avatarUrl?: string;
  }) => {
    const startMs = Date.now();
    const controlId = `lpk_start_${startMs}`;
    processedControlIdsRef.current.add(controlId);
    pkComboTrackerRef.current = { side: null, count: 0, lastAtMs: 0 };
    if (pkResultHideTimerRef.current) {
      window.clearTimeout(pkResultHideTimerRef.current);
    }
    setPkComboBanner(null);
    setPkResultBanner(null);
    setIsPkOpponentModalOpen(false);
    setPendingPkOpponent(null);

    const rightDefaultName = opponent?.fullName || 'Rəqib VIP';
    const rightAvatarUrl = opponent?.avatarUrl || ASSETS.vipAvatar;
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
      ? pkApi.startPk(stream.id, {
          mode: 'video',
          startedAtMs: startMs,
          durationSec: LIVE_PK_DURATION_SEC,
          leftName: stream.hostName,
          rightName: rightDefaultName,
          leftAvatar: stream.hostAvatarUrl,
          rightAvatar: rightAvatarUrl,
          rightUserId: opponent?.id,
        })
      : {
          active: true,
          mode: 'video',
          startedAtMs: startMs,
          durationSec: LIVE_PK_DURATION_SEC,
          seat1Score: 0,
          seat2Score: 0,
          leftName: stream.hostName,
          rightName: rightDefaultName,
          leftAvatar: stream.hostAvatarUrl,
          rightAvatar: rightAvatarUrl,
          rightUserId: opponent?.id,
        };

    setPkState(nextPk);
    setSelectedGiftTargetId('red');
    onUpdateStreamPkState?.(stream.id, nextPk);

    if (isSupabaseConfigured) {
      void syncInsertRoomMessage({
        id: controlId,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__PK_START__:${startMs}:video:${encodeURIComponent(rightDefaultName)}:${encodeURIComponent(opponent?.id || '')}`,
      });
      void syncInsertRoomMessage({
        id: `lpk_ann_${startMs}`,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: 'Video PK',
        msg_type: 'system',
        text: `⚔️ Canlı Video PK başladı (${rightDefaultName})! Ekrana toxunun və ya hədiyyə göndərin!`,
      });
    }
  };

  const handleInvitePkOpponent = async (opponent: UserProfile) => {
    if (onSendPkInvite) {
      const sent = await onSendPkInvite(opponent, inviteMode);
      if (sent) {
        setPendingPkOpponent(opponent);
        setIsPkOpponentModalOpen(false);
        onNotify?.(
          inviteMode === 'guest'
            ? `🎥 @${opponent.username} istifadəçisinə qonaq dəvəti göndərildi! Cavab gözlənilir...`
            : `⚔️ @${opponent.username} istifadəçisinə PK dəvəti göndərildi! Cavab gözlənilir...`,
          'info'
        );
        return;
      }
    }
    handleStartLivePk({
      id: opponent.id,
      fullName: opponent.fullName,
      avatarUrl: opponent.avatarUrl,
    });
  };

  const handleEndBroadcastAndExit = () => {
    if (peerConnectionRef.current) {
      try {
        peerConnectionRef.current.close();
      } catch {
        // Ignore RTCPeerConnection close errors
      }
      peerConnectionRef.current = null;
    }
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      } catch {
        // Ignore track stop errors
      }
      mediaStreamRef.current = null;
    }
    if (challengerStreamRef.current) {
      try {
        challengerStreamRef.current.getTracks().forEach((t) => t.stop());
      } catch {
        // Ignore track stop errors
      }
      challengerStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (challengerVideoRef.current) {
      challengerVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setMicOn(false);
    setIsChallengerJoined(false);

    if (canToggleBroadcastCam && onEndBroadcast) {
      onEndBroadcast(stream.id);
    } else {
      onExit();
    }
  };

  const handleEndLivePkEarly = () => {
    if (!canControlPk || !pkState?.active) return;
    finalizeLivePk(undefined, true);
  };

  const handleJoinAsChallenger = () => {
    if (!pkState?.active || canToggleBroadcastCam) return;
    const nextJoined = !isChallengerJoined;
    setIsChallengerJoined(nextJoined);
    if (nextJoined) {
      const nextPk: PkBattleState = {
        ...pkState,
        rightName: currentUser.fullName,
        rightAvatar: currentUser.avatarUrl,
        rightUserId: currentUser.id,
      };
      setPkState(nextPk);
      onUpdateStreamPkState?.(stream.id, nextPk);
      if (isSupabaseConfigured) {
        const chId = `lpk_ch_${Date.now()}`;
        processedControlIdsRef.current.add(chId);
        void syncInsertRoomMessage({
          id: chId,
          room_id: stream.id,
          sender_id: currentUser.id,
          sender_name: currentUser.fullName,
          msg_type: 'system',
          text: `__PK_CHALLENGER__:${encodeURIComponent(
            currentUser.fullName
          )}:${encodeURIComponent(currentUser.avatarUrl || '')}:${encodeURIComponent(
            currentUser.id
          )}`,
        });
      }
    }
  };

  const giftOptions: GiftRecipientOption[] = useMemo(() => {
    const opts: GiftRecipientOption[] = [];
    if (pkState?.active) {
      opts.push({
        id: 'red',
        userId: stream.hostId,
        label: pkState.leftName || stream.hostName,
        avatarUrl: pkState.leftAvatar || stream.hostAvatarUrl,
        badgeText: 'Sol',
        side: 'red',
      });
      opts.push({
        id: 'blue',
        userId: stream.hostId,
        label: pkState.rightName || 'Rəqib VIP',
        avatarUrl: pkState.rightAvatar || '',
        badgeText: 'Sağ',
        side: 'blue',
      });
    } else {
      opts.push({
        id: stream.hostId || 'host',
        userId: stream.hostId,
        label: stream.hostName,
        avatarUrl: stream.hostAvatarUrl,
        badgeText: 'Sahib',
        side: 'host',
      });
    }
    return opts;
  }, [
    pkState?.active,
    pkState?.leftName,
    pkState?.rightName,
    pkState?.leftAvatar,
    pkState?.rightAvatar,
    stream.hostId,
    stream.hostName,
    stream.hostAvatarUrl,
  ]);

  const activeRecipientOption =
    giftOptions.find((o) => o.id === selectedGiftTargetId) || giftOptions[0];

  const handleLiveGiftSubmit = async (
    gift: GiftDefinition,
    currency: GiftCurrencyType
  ): Promise<boolean> => {
    const side = pkState?.active
      ? activeRecipientOption?.side === 'blue'
        ? 'blue'
        : 'red'
      : undefined;

    const recipientOverride =
      side === 'blue'
        ? {
            side: 'blue' as const,
            userId: stream.hostId,
            userName: pkState?.rightName || 'Sağ Komanda',
          }
        : side === 'red'
        ? {
            side: 'red' as const,
            userId: stream.hostId,
            userName: pkState?.leftName || stream.hostName,
          }
        : undefined;

    const ok = await onSendGift(stream.id, gift, recipientOverride, currency);
    if (!ok) return false;

    const targetLabel = recipientOverride?.userName || stream.hostName;
    const broadcastId = `lbcast_g_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    seenGiftIdsRef.current.add(broadcastId);
    if (liveChannelRef.current) {
      void liveChannelRef.current.send({
        type: 'broadcast',
        event: 'gift_show',
        payload: {
          id: broadcastId,
          senderId: currentUser.id,
          senderName: currentUser.fullName,
          recipientName: targetLabel,
          giftId: gift.id,
          giftName: gift.name,
          giftEmoji: gift.emoji,
          giftCost: gift.cost,
          giftCategory: gift.category,
          text: `${currentUser.fullName} ➡️ ${targetLabel} üçün ${gift.name} göndərdi!`,
        },
      });
    }

    if (pkState?.active && side) {
      const scoreMsgId = `lpk_pts_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      processedControlIdsRef.current.add(scoreMsgId);
      const nextPk: PkBattleState =
        side === 'red'
          ? { ...pkState, seat1Score: pkState.seat1Score + gift.cost }
          : { ...pkState, seat2Score: pkState.seat2Score + gift.cost };
      setPkState(nextPk);
      onUpdateStreamPkState?.(stream.id, nextPk);
      triggerPkCombo(side, currentUser.fullName, gift.emoji);

      if (liveChannelRef.current) {
        void liveChannelRef.current.send({
          type: 'broadcast',
          event: 'pk_score_delta',
          payload: {
            id: scoreMsgId,
            side,
            points: gift.cost,
            senderId: currentUser.id,
            senderName: currentUser.fullName,
            emoji: gift.emoji || '🎁',
            isTap: false,
          },
        });
      }

      if (isSupabaseConfigured) {
        void syncInsertRoomMessage({
          id: scoreMsgId,
          room_id: stream.id,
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

  const activeColorFilterMeta =
    LIVE_COLOR_FILTERS.find((ef) => ef.id === activeColorFilter) ||
    LIVE_COLOR_FILTERS[0];

  const handleSelectColorFilter = (filterId: LiveColorFilterId) => {
    setActiveColorFilter(filterId);
    if (isSupabaseConfigured && canToggleBroadcastCam) {
      const ctrlId = `lcol_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      processedControlIdsRef.current.add(ctrlId);
      void syncInsertRoomMessage({
        id: ctrlId,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__LIVE_COLOR__:${filterId}`,
      });
    }
  };

  const handleSelectMask = (maskId: LiveMaskEffectId) => {
    setActiveMask(maskId);
    if (isSupabaseConfigured && canToggleBroadcastCam) {
      const ctrlId = `lmsk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      processedControlIdsRef.current.add(ctrlId);
      void syncInsertRoomMessage({
        id: ctrlId,
        room_id: stream.id,
        sender_id: currentUser.id,
        sender_name: currentUser.fullName,
        msg_type: 'system',
        text: `__LIVE_MASK__:${maskId}`,
      });
    }
  };

  const renderMaskOverlay = () => {
    if (activeMask === 'crown') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden flex flex-col items-center">
          <div className="relative mt-12 sm:mt-16 flex flex-col items-center animate-bounce">
            <div className="relative">
              <span className="text-6xl sm:text-7xl filter drop-shadow-[0_0_30px_rgba(251,191,36,1)] animate-pulse">
                👑
              </span>
              <span className="absolute -top-3 -right-3 text-2xl animate-spin text-amber-200">✨</span>
              <span className="absolute -bottom-2 -left-3 text-xl animate-ping text-yellow-300">⭐</span>
            </div>
            <div className="mt-1 px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-[10px] shadow-lg border border-yellow-200 uppercase tracking-widest">
              VIP KRAL TACI
            </div>
          </div>
        </div>
      );
    }

    if (activeMask === 'hearts') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '10%', delay: '0s', size: 'text-3xl' },
            { left: '25%', delay: '1.2s', size: 'text-4xl' },
            { left: '45%', delay: '0.5s', size: 'text-2xl' },
            { left: '65%', delay: '1.8s', size: 'text-5xl' },
            { left: '80%', delay: '0.8s', size: 'text-3xl' },
            { left: '92%', delay: '1.4s', size: 'text-4xl' },
          ].map((h, i) => (
            <div
              key={i}
              style={{ left: h.left, animationDelay: h.delay }}
              className={`absolute bottom-0 ${h.size} animate-mask-float-up text-rose-500 filter drop-shadow-[0_0_20px_rgba(244,63,94,0.9)]`}
            >
              💖
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-rose-600/15 via-transparent to-pink-500/10 shadow-[inset_0_0_80px_rgba(244,63,94,0.25)]" />
        </div>
      );
    }

    if (activeMask === 'wings') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-between px-3 sm:px-8">
          <div className="text-7xl sm:text-8xl scale-x-[-1] animate-pulse filter drop-shadow-[0_0_35px_rgba(217,70,239,0.95)] opacity-90">
            🪽
          </div>
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-40 bg-gradient-to-r from-fuchsia-600/15 via-cyan-400/10 to-fuchsia-600/15 blur-3xl pointer-events-none" />
          <div className="text-7xl sm:text-8xl animate-pulse filter drop-shadow-[0_0_35px_rgba(34,211,238,0.95)] opacity-90">
            🪽
          </div>
        </div>
      );
    }

    if (activeMask === 'stars') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { left: '15%', delay: '0s', em: '✨' },
            { left: '30%', delay: '0.8s', em: '⭐' },
            { left: '50%', delay: '1.5s', em: '🌟' },
            { left: '70%', delay: '0.4s', em: '✨' },
            { left: '88%', delay: '1.9s', em: '💫' },
          ].map((s, idx) => (
            <div
              key={idx}
              style={{ left: s.left, animationDelay: s.delay }}
              className="absolute -top-8 text-3xl animate-mask-fall-star filter drop-shadow-[0_0_20px_rgba(251,191,36,0.95)]"
            >
              {s.em}
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-b from-amber-300/15 via-transparent to-purple-600/15 shadow-[inset_0_0_70px_rgba(251,191,36,0.25)]" />
        </div>
      );
    }

    if (activeMask === 'fire') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden border-4 border-amber-500/80 shadow-[inset_0_0_90px_rgba(239,68,68,0.6)]">
          <div className="absolute inset-0 bg-gradient-to-t from-orange-600/25 via-transparent to-red-600/20 animate-pulse" />
          <div className="absolute bottom-3 inset-x-0 flex justify-around text-3xl sm:text-4xl animate-bounce">
            <span>🔥</span><span>⚡</span><span>🔥</span><span>⚡</span><span>🔥</span>
          </div>
          <div className="absolute top-3 inset-x-0 flex justify-around text-2xl opacity-80">
            <span>🔥</span><span>🔥</span><span>🔥</span>
          </div>
        </div>
      );
    }

    return null;
  };

  const renderLeftBroadcasterMedia = () => {
    // When current user is host broadcasting: camera is directly and immediately active via videoRef
    if (canToggleBroadcastCam) {
      return (
        <div className="relative w-full h-full overflow-hidden bg-black">
          {cameraOn && !isSimulatedCam ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              className={`w-full h-full object-cover transition-all duration-300 ${activeColorFilterMeta.filterClass} ${
                cameraFacing === 'user' ? 'scale-x-[-1]' : ''
              }`}
            />
          ) : (
            <SimulatedCameraFeed
              avatarUrl={
                stream.isHostSelf ? currentUser.avatarUrl : stream.hostAvatarUrl
              }
              name={stream.isHostSelf ? currentUser.fullName : stream.hostName}
              variant="fullscreen"
            />
          )}
          {renderMaskOverlay()}
        </div>
      );
    }

    // For viewers / invited guests watching the stream
    if (!canToggleBroadcastCam && remotePeerStream) {
      return (
        <div className="relative w-full h-full overflow-hidden bg-black">
          <PeerVideoStream
            stream={remotePeerStream}
            className={`w-full h-full object-cover transition-all duration-300 ${activeColorFilterMeta.filterClass}`}
          />
          {renderMaskOverlay()}
        </div>
      );
    }

    if (useZegoLive && !(pkState?.active && isChallengerJoined)) {
      return (
        <div className="relative w-full h-full overflow-hidden bg-black">
          <ZegoPrebuiltStage
            mode="live"
            roomId={stream.id}
            userId={currentUser.id}
            userName={currentUser.fullName}
            userAvatarUrl={currentUser.avatarUrl}
            isHost={false}
            initialMicOn={false}
            initialCameraOn={false}
            showBottomControls={false}
            onLeaveRoom={onExit}
            onFallback={() => setZegoFailed(true)}
          />
          <div className={`pointer-events-none absolute inset-0 ${activeColorFilterMeta.filterClass}`} />
          {renderMaskOverlay()}
        </div>
      );
    }

    return (
      <div className="relative w-full h-full overflow-hidden bg-black">
        <img
          src={stream.coverUrl}
          alt={stream.title}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-all duration-300 ${activeColorFilterMeta.filterClass}`}
        />
        {renderMaskOverlay()}
      </div>
    );
  };

  const renderRightChallengerMedia = () => {
    if (isChallengerJoined && challengerCameraReady) {
      return (
        <video
          ref={challengerVideoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
      );
    }
    if (isChallengerJoined) {
      return (
        <SimulatedCameraFeed
          avatarUrl={currentUser.avatarUrl}
          name={currentUser.fullName}
          variant="fullscreen"
        />
      );
    }
    if (canToggleBroadcastCam && remotePeerStream) {
      return (
        <PeerVideoStream
          stream={remotePeerStream}
          className="w-full h-full object-cover"
        />
      );
    }
    return (
      <div className="relative w-full h-full bg-gradient-to-b from-sky-950 via-[#0C142B] to-[#060914] flex flex-col items-center justify-center p-3 text-center">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] bg-gradient-to-tr from-sky-400 via-cyan-300 to-indigo-500 shadow-[0_0_28px_rgba(34,211,238,0.5)]">
          <img
            src={pkState?.rightAvatar || ASSETS.vipAvatar}
            alt={pkState?.rightName || 'Rəqib VIP'}
            referrerPolicy="no-referrer"
            className="w-full h-full rounded-full object-cover border-2 border-[#090D18]"
          />
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-500 text-slate-950 text-[9px] font-black shadow">
            HD RƏQİB
          </span>
        </div>
        <p className="mt-2.5 text-xs sm:text-sm font-extrabold text-white truncate max-w-full">
          {pkState?.rightName || 'Rəqib VIP'}
        </p>
        <p className="text-[10px] text-cyan-200/80 mt-0.5">
          Sağ Komanda · Canlı Arena
        </p>

        {!canToggleBroadcastCam && (
          <button
            type="button"
            onClick={handleJoinAsChallenger}
            className="mt-3 px-3 py-1.5 rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 shadow-lg cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Rəqib Ol</span>
          </button>
        )}
      </div>
    );
  };

  const handleTogglePalaceSeat = (seatNum: number) => {
    const palaceApi = (
      window as unknown as {
        PulTokPalaceSeats?: {
          sitInSeat?: (seats: typeof palaceSeats, num: number, user: { id: string; fullName: string; avatarUrl: string; isCameraOn: boolean }) => typeof palaceSeats;
          toggleMic?: (seats: typeof palaceSeats, uid: string) => typeof palaceSeats;
          toggleCamera?: (seats: typeof palaceSeats, uid: string) => typeof palaceSeats;
        };
      }
    ).PulTokPalaceSeats;

    setPalaceSeats((prev) => {
      const target = prev.find((s) => s.seatNumber === seatNum);
      if (target?.occupantId === currentUser.id) {
        return prev.map((s) =>
          s.seatNumber === seatNum
            ? { ...s, occupantId: null, occupantName: '', occupantAvatarUrl: '', isMuted: true, isCameraOn: false }
            : s
        );
      }
      if (target && target.occupantId) return prev;
      if (palaceApi?.sitInSeat) {
        return palaceApi.sitInSeat(prev, seatNum, {
          id: currentUser.id,
          fullName: currentUser.fullName,
          avatarUrl: currentUser.avatarUrl,
          isCameraOn: cameraOn,
        });
      }
      return prev.map((s) => {
        if (s.occupantId === currentUser.id) {
          return { ...s, occupantId: null, occupantName: '', occupantAvatarUrl: '', isMuted: true, isCameraOn: false };
        }
        if (s.seatNumber === seatNum) {
          return { ...s, occupantId: currentUser.id, occupantName: currentUser.fullName, occupantAvatarUrl: currentUser.avatarUrl, isMuted: false, isCameraOn: cameraOn };
        }
        return s;
      });
    });
  };

  const myPalaceSeat = palaceSeats.find((s) => s.occupantId === currentUser.id) || null;
  const hostCountryFlag = (
    window as unknown as { PulTokLiveTools?: { getCountryFlag?: (c?: string) => string } }
  ).PulTokLiveTools?.getCountryFlag?.('AZ') || '🇦🇿';

  return (
    <div className="fixed inset-0 z-50 h-[var(--app-height,100dvh)] w-full bg-[#090D18] text-white overflow-hidden flex flex-col">
      {/* Normal Full-Screen Video Stage (only when PK is NOT active) */}
      {!pkState?.active && (
        <div className="absolute inset-0 z-0">
          {renderLeftBroadcasterMedia()}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none" />
        </div>
      )}

      {/* Top Overlay: Responsive 2-Row Mobile-First Header so "Yayımı Bitir" is never clipped */}
      <header className="relative z-20 pt-[max(10px,env(safe-area-inset-top))] px-2.5 sm:px-3.5 pb-1.5 space-y-1.5 shrink-0 pointer-events-none">
        {/* Row 1: Host Profile Pill + Coins + Red PK-nı Bitir + Red Yayımı Bitir (compact side-by-side on mobile) */}
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 bg-black/55 backdrop-blur-md border border-white/15 rounded-full p-1 pr-2 min-w-0 flex-1">
            <img
              src={stream.hostAvatarUrl}
              alt={stream.hostName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-rose-400 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] sm:text-xs font-bold text-white truncate flex items-center gap-1">
                <span className="truncate">{stream.hostName}</span>
                <span className="shrink-0">{hostCountryFlag}</span>
              </p>
              <div className="flex items-center gap-1 text-[10px] text-slate-200 tabular-nums">
                <span className="inline-flex items-center gap-0.5 text-rose-400 font-extrabold">
                  <Radio className="w-2.5 h-2.5" />
                  CANLI
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <Eye className="w-2.5 h-2.5" />
                  {stream.viewerCount}
                </span>
              </div>
            </div>

            {!stream.isHostSelf && (
              <button
                type="button"
                onClick={onToggleFollowHost}
                className={`ml-0.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                  isFollowingHost
                    ? 'bg-emerald-500 text-white'
                    : 'bg-rose-500 text-white hover:bg-rose-400'
                }`}
                aria-label={isFollowingHost ? 'İzlənilir' : 'İzlə'}
              >
                {isFollowingHost ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Plus className="w-3 h-3" />
                )}
              </button>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenWallet}
              className={`min-h-[32px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-full bg-black/60 backdrop-blur-md border border-amber-400/45 text-amber-300 text-[11px] font-extrabold items-center gap-1 cursor-pointer tabular-nums shrink-0 ${
                pkState?.active && canControlPk
                  ? 'hidden sm:inline-flex'
                  : 'inline-flex'
              }`}
            >
              <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{currentUser.coins}</span>
            </button>

            {pkState?.active && canControlPk && (
              <button
                type="button"
                onClick={handleEndLivePkEarly}
                aria-label="PK-nı Bitir"
                title="PK-nı Bitir"
                className="min-h-[32px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 border border-red-300/80 text-white text-[10px] sm:text-[11px] font-black inline-flex items-center gap-1 shadow-lg shadow-red-600/45 cursor-pointer whitespace-nowrap shrink-0 active:scale-95 transition-transform"
              >
                <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>PK-nı Bitir</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleEndBroadcastAndExit}
              aria-label="Yayımı Bitir"
              title="Yayımı Bitir"
              className="min-h-[32px] sm:min-h-[34px] px-2 sm:px-3 rounded-full bg-rose-600 hover:bg-rose-500 border border-rose-300/75 text-white text-[10px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 shadow-lg shadow-rose-600/40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Yayımı Bitir</span>
              <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Row 2: PK Start + Guest Invite + Share Link */}
        <div className="pointer-events-auto flex items-center flex-wrap gap-1.5">
          {!pkState?.active && canToggleBroadcastCam && (
            <>
              <button
                type="button"
                onClick={() => {
                  setInviteMode('pk');
                  setIsPkOpponentModalOpen(true);
                }}
                className="min-h-[32px] px-2.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md cursor-pointer whitespace-nowrap"
              >
                <Swords className="w-3.5 h-3.5 shrink-0" />
                <span>{pendingPkOpponent ? 'PK Gözləyir...' : 'PK Başlat'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setInviteMode('guest');
                  setIsPkOpponentModalOpen(true);
                }}
                className="min-h-[32px] px-2.5 rounded-full bg-gradient-to-r from-sky-500 to-cyan-500 text-slate-950 text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md cursor-pointer whitespace-nowrap"
              >
                <Video className="w-3.5 h-3.5 shrink-0" />
                <span>Qonaq Dəvət Et</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(window.location.href).catch(() => {});
              }
              onNotify?.('Canlı yayım dəvət linki kopyalandı! Dostlarınızı dəvət edin.', 'success');
            }}
            aria-label="Dostları dəvət et"
            className="min-h-[32px] px-2.5 rounded-full bg-black/55 hover:bg-black/75 border border-white/20 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Dəvət Et</span>
          </button>

          <button
            type="button"
            onClick={() => setIsGameHubOpen(true)}
            className="min-h-[32px] px-2.5 rounded-full bg-violet-600/45 hover:bg-violet-600/65 border border-violet-300/40 text-amber-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
            <span>Oyun</span>
          </button>

          <button
            type="button"
            onClick={() => setIsQuizOpen(true)}
            className="min-h-[32px] px-2.5 rounded-full bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/45 text-amber-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span>Viktorina</span>
          </button>

          {onReportUser && (
            <button
              type="button"
              onClick={() => setIsReportLiveOpen(true)}
              aria-label="Şikayət et"
              className="min-h-[32px] px-2.5 rounded-full bg-rose-500/25 hover:bg-rose-500/45 border border-rose-400/45 text-rose-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Flag className="w-3.5 h-3.5 shrink-0" />
              <span>Şikayət et</span>
            </button>
          )}
        </div>
      </header>

      {/* Pending PK Invite Status Banner */}
      {pendingPkOpponent && !pkState?.active && (
        <div className="relative z-20 mx-3.5 mb-2 px-3.5 py-2 rounded-2xl bg-amber-500/20 border border-amber-400/50 backdrop-blur-md flex items-center justify-between gap-2 text-xs text-amber-100">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
            <span className="truncate font-semibold">
              @{pendingPkOpponent.username} cavabı gözlənilir...
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleStartLivePk({
                  id: pendingPkOpponent.id,
                  fullName: pendingPkOpponent.fullName,
                  avatarUrl: pendingPkOpponent.avatarUrl,
                })
              }
              className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-[11px] cursor-pointer"
            >
              İndi Başlat
            </button>
            <button
              type="button"
              onClick={() => setPendingPkOpponent(null)}
              className="px-2 py-1 rounded-lg bg-white/10 text-white text-[11px] cursor-pointer"
            >
              Ləğv et
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE VIDEO PK STAGE: Top Energy HUD + 2 Equal Side-by-Side Tap-to-Score HD Video Windows + Electric VS Lightning + Bottom Seats */}
      {pkState?.active ? (
        <div className="relative z-20 px-2.5 sm:px-4 space-y-2 shrink-0">
          <PkArenaHud
            leftName={pkState.leftName || stream.hostName}
            rightName={pkState.rightName || 'Rəqib VIP'}
            leftScore={pkState.seat1Score}
            rightScore={pkState.seat2Score}
            remainingSec={pkRemainingSec}
            comboBanner={pkComboBanner}
            canEndPk={canControlPk}
            onEndPk={() => finalizeLivePk(undefined, true)}
          />

          {/* 2 Equal Side-by-Side Interactive Tap-to-Score HD Video Panels */}
          <div className="relative grid grid-cols-2 gap-1.5 sm:gap-2 max-w-4xl mx-auto">
            {/* Left HD Window (Sol Komanda) — Tap to +1 */}
            <div
              role="button"
              tabIndex={0}
              onClick={(e) => handleTapPkPanel('red', e)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleTapPkPanel('red', e as unknown as React.MouseEvent<HTMLDivElement>);
                }
              }}
              className="relative h-52 sm:h-72 rounded-2xl overflow-hidden border-2 border-rose-500/85 bg-black shadow-[0_0_28px_rgba(244,63,94,0.4)] cursor-pointer select-none active:scale-[0.99] transition-transform"
            >
              {renderLeftBroadcasterMedia()}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 to-transparent pointer-events-none" />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-rose-600/85 border border-rose-300/70 text-[10px] font-extrabold text-white inline-flex items-center gap-1 pointer-events-none">
                <Crown className="w-2.5 h-2.5" />
                <span>Sol Komanda</span>
              </span>
              <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-black/55 text-[9px] font-bold text-rose-200 pointer-events-none">
                ❤️ Toxun +1
              </span>
              <p className="absolute bottom-2 left-2.5 right-2 text-[11px] font-bold text-white truncate pointer-events-none">
                {pkState.leftName || stream.hostName}
              </p>
              {/* Floating Tap Hearts (Left) */}
              {pkTapHearts
                .filter((h) => h.side === 'red')
                .map((h) => (
                  <span
                    key={h.id}
                    style={{ left: `${h.xPct}%`, top: `${h.yPct}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 animate-live-heart flex items-center gap-0.5 text-rose-400 font-black text-xs drop-shadow-[0_2px_8px_rgba(244,63,94,0.95)]"
                  >
                    <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
                    <span>+1</span>
                  </span>
                ))}
            </div>

            {/* Right HD Window (Sağ Komanda) — Tap to +1 */}
            <div
              role="button"
              tabIndex={0}
              onClick={(e) => handleTapPkPanel('blue', e)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handleTapPkPanel('blue', e as unknown as React.MouseEvent<HTMLDivElement>);
                }
              }}
              className="relative h-52 sm:h-72 rounded-2xl overflow-hidden border-2 border-cyan-400/85 bg-black shadow-[0_0_28px_rgba(34,211,238,0.4)] cursor-pointer select-none active:scale-[0.99] transition-transform"
            >
              {renderRightChallengerMedia()}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 to-transparent pointer-events-none" />
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-sky-600/85 border border-cyan-300/70 text-[10px] font-extrabold text-white pointer-events-none">
                Sağ Komanda
              </span>
              <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-full bg-black/55 text-[9px] font-bold text-cyan-200 pointer-events-none">
                ❤️ Toxun +1
              </span>
              <p className="absolute bottom-2 left-2.5 right-2 text-[11px] font-bold text-white truncate pointer-events-none">
                {pkState.rightName || 'Rəqib VIP'}
              </p>
              {/* Floating Tap Hearts (Right) */}
              {pkTapHearts
                .filter((h) => h.side === 'blue')
                .map((h) => (
                  <span
                    key={h.id}
                    style={{ left: `${h.xPct}%`, top: `${h.yPct}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 animate-live-heart flex items-center gap-0.5 text-cyan-300 font-black text-xs drop-shadow-[0_2px_8px_rgba(34,211,238,0.95)]"
                  >
                    <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
                    <span>+1</span>
                  </span>
                ))}
            </div>

            {/* Centered Electric Neon VS Lightning Bolt on Split Seam */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 flex items-center justify-center z-30">
              <div className="px-2.5 py-1.5 rounded-full bg-black/85 border-2 border-amber-300/85 shadow-[0_0_28px_rgba(251,191,36,0.95)] flex items-center gap-0.5 animate-pk-lightning">
                <Zap className="w-4 h-4 text-rose-400" />
                <span className="font-display text-sm sm:text-base font-black italic bg-gradient-to-r from-rose-400 via-amber-200 to-cyan-400 bg-clip-text text-transparent">
                  VS
                </span>
                <Zap className="w-4 h-4 text-cyan-300" />
              </div>
            </div>
          </div>

          {/* Interactive 8-Seat Video/Voice Grid Below PK Panels */}
          <div className="max-w-4xl mx-auto px-3 py-2 rounded-2xl bg-black/50 border border-amber-400/25 backdrop-blur-md space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-200">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>8 Nəfərlik Oturacaqlar</span>
              </div>
              {myPalaceSeat && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPalaceSeats((prev) =>
                        prev.map((s) =>
                          s.occupantId === currentUser.id
                            ? { ...s, isMuted: !s.isMuted }
                            : s
                        )
                      )
                    }
                    className="px-2 py-0.5 rounded-lg bg-white/10 text-[10px] font-bold cursor-pointer"
                  >
                    {myPalaceSeat.isMuted ? '🔇 Mik Aç' : '🎙️ Mik Bağla'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPalaceSeats((prev) =>
                        prev.map((s) =>
                          s.occupantId === currentUser.id
                            ? { ...s, isCameraOn: !s.isCameraOn }
                            : s
                        )
                      )
                    }
                    className="px-2 py-0.5 rounded-lg bg-white/10 text-[10px] font-bold cursor-pointer"
                  >
                    {myPalaceSeat.isCameraOn ? '📷 Kam Bağla' : '📷 Kam Aç'}
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {palaceSeats.map((s) => {
                const isMine = s.occupantId === currentUser.id;
                return (
                  <button
                    key={s.seatNumber}
                    type="button"
                    onClick={() => handleTogglePalaceSeat(s.seatNumber)}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-colors cursor-pointer ${
                      s.occupantId
                        ? isMine
                          ? 'bg-amber-400/20 border-amber-300/60'
                          : 'bg-white/10 border-white/20'
                        : 'bg-black/30 border-dashed border-white/15 hover:border-amber-300/50'
                    }`}
                  >
                    <div className="relative w-8 h-8 rounded-full border border-white/25 bg-white/10 overflow-hidden flex items-center justify-center">
                      {(() => {
                        const selfStream = isMine && s.isCameraOn && cameraOn ? mediaStreamRef.current : null;
                        const hasSelfVideo = Boolean(
                          selfStream &&
                            selfStream
                              .getVideoTracks()
                              .some((t) => t.enabled && t.readyState !== 'ended')
                        );
                        const hasRemoteSeatVideo = Boolean(
                          !isMine &&
                            s.isCameraOn &&
                            s.occupantId === stream.hostId &&
                            remotePeerStream &&
                            remotePeerStream
                              .getVideoTracks()
                              .some((t) => t.enabled && t.readyState !== 'ended')
                        );

                        if (hasSelfVideo && selfStream) {
                          return (
                            <PeerVideoStream
                              stream={selfStream}
                              muted={true}
                              fallbackAvatarUrl={s.occupantAvatarUrl}
                              fallbackAlt={s.occupantName || `${s.seatNumber}-ci yer`}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                borderRadius: '9999px',
                                transform: cameraFacing === 'user' ? 'scaleX(-1)' : undefined,
                              }}
                              className="w-full h-full object-cover rounded-full"
                            />
                          );
                        }
                        if (hasRemoteSeatVideo && remotePeerStream) {
                          return (
                            <PeerVideoStream
                              stream={remotePeerStream}
                              muted={true}
                              fallbackAvatarUrl={s.occupantAvatarUrl}
                              fallbackAlt={s.occupantName || `${s.seatNumber}-ci yer`}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                borderRadius: '9999px',
                              }}
                              className="w-full h-full object-cover rounded-full"
                            />
                          );
                        }
                        return s.occupantAvatarUrl ? (
                          <img
                            src={s.occupantAvatarUrl}
                            alt={s.occupantName || `${s.seatNumber}-ci yer`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-amber-200" />
                        );
                      })()}
                      {s.occupantId && (
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] ${
                            s.isMuted ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                          }`}
                        >
                          {s.isMuted ? '🔇' : '🎙️'}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-200 truncate max-w-full">
                      {s.occupantName ? s.occupantName.split(' ')[0] : `${s.seatNumber}-ci`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Normal Stream Title Banner */
        <div className="relative z-20 px-4 space-y-1.5 pointer-events-none">
          <p className="inline-block px-3 py-1 rounded-xl bg-black/40 backdrop-blur-md text-xs font-medium text-white/95">
            {stream.title}
          </p>
          {!useZegoLive && canToggleBroadcastCam && cameraOn && isSimulatedCam && (
            <p className="block max-w-fit px-3 py-1 rounded-xl bg-black/55 backdrop-blur-md border border-sky-400/30 text-[11px] text-sky-200">
              Simulyasiya edilmiş kamera aktivdir (Real kamera əsas domen/APK-da açılacaq)
            </p>
          )}
        </div>
      )}

      {/* Spacer (keeps Zego stage interactive in middle when not in PK) */}
      <div className="flex-1 pointer-events-none" />

      {/* Bottom Live Overlay: Floating Translucent Chat + Actions */}
      <div className="relative z-20 px-3.5 pb-[max(14px,env(safe-area-inset-bottom))] space-y-2.5 pointer-events-none">
        {/* Floating Hearts Layer */}
        <div className="pointer-events-none absolute right-5 bottom-20 w-16 h-64 overflow-visible">
          {floatingHearts.map((h) => (
            <div
              key={h.id}
              style={{ left: `calc(50% + ${h.offsetX}px)` }}
              className="absolute bottom-0 animate-live-heart"
            >
              <Heart className="w-7 h-7 text-rose-500 fill-rose-500 drop-shadow" />
            </div>
          ))}
        </div>

        {/* Floating Chat Stream (Bottom-Left) with Translation */}
        <div className="pointer-events-auto flex items-center gap-2 px-1">
          <label className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-200 bg-black/50 px-2 py-0.5 rounded-full border border-white/15">
            <Globe className="w-3 h-3 text-sky-300" />
            <select
              value={translateLang}
              onChange={(e) => setTranslateLang(e.target.value as 'az' | 'tr' | 'en' | 'ru' | 'ar')}
              aria-label="Canlı tərcümə dili"
              className="bg-transparent text-[10px] text-white focus:outline-none cursor-pointer"
            >
              <option value="az" className="bg-slate-900">AZ</option>
              <option value="tr" className="bg-slate-900">TR</option>
              <option value="en" className="bg-slate-900">EN</option>
              <option value="ru" className="bg-slate-900">RU</option>
              <option value="ar" className="bg-slate-900">AR</option>
            </select>
          </label>
        </div>

        <div
          ref={chatContainerRef}
          className="pointer-events-auto w-[82%] max-w-sm max-h-40 sm:max-h-48 overflow-y-auto overscroll-contain no-scrollbar space-y-1.5 pr-2"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 24%, black 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 24%, black 100%)',
          }}
        >
          {combinedMessages.map((m) => (
            <div
              key={m.id}
              className={`inline-block rounded-2xl px-3 py-1.5 text-xs backdrop-blur-sm max-w-full ${
                m.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/45 to-rose-500/45 border border-amber-300/50 text-white'
                  : m.type === 'system'
                  ? 'bg-black/45 text-amber-200'
                  : 'bg-black/45 text-white'
              }`}
            >
              {m.type === 'system' ? (
                <span>{m.text}</span>
              ) : m.type === 'gift' && m.text.includes('➡️') ? (
                <p className="leading-snug font-semibold text-amber-100">
                  <span className="mr-1.5">{m.giftEmoji || '🎁'}</span>
                  <span>{m.text}</span>
                </p>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-1.5">
                    <p className="leading-snug">
                      <span className="font-bold text-amber-300 mr-1.5">
                        {m.senderName}:
                      </span>
                      <span>
                        {m.giftEmoji ? `${m.giftEmoji} ` : ''}
                        {m.text}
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
                            setTranslatedLiveMsgs((prev) => ({
                              ...prev,
                              [m.id]: 'Tərcümə xidməti əlçatan deyil.',
                            }));
                            return;
                          }
                          const tr = await fn(m.text, translateLang);
                          const tag = translateLang.toUpperCase();
                          setTranslatedLiveMsgs((prev) => ({
                            ...prev,
                            [m.id]: `[${tag}] ${tr}`,
                          }));
                        } catch {
                          setTranslatedLiveMsgs((prev) => ({
                            ...prev,
                            [m.id]: 'Tərcümə alınmadı. Yenidən cəhd edin.',
                          }));
                        }
                      }}
                      title="Tərcümə et"
                      aria-label="Şərhi tərcümə et"
                      className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-sky-300 hover:text-sky-100 cursor-pointer"
                    >
                      <Globe className="w-2.5 h-2.5" />
                      <span>Tərcümə</span>
                    </button>
                  </div>
                  {translatedLiveMsgs[m.id] && (
                    <p className="text-[11px] text-amber-200/90 italic">
                      {translatedLiveMsgs[m.id]}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Live Emoji Picker Popup Drawer */}
        {isLiveEmojiOpen && (
          <div className="pointer-events-auto absolute bottom-20 left-4 z-50">
            <EmojiPicker
              onSelectEmoji={(em) => {
                setChatText((prev) => `${prev}${em}`);
                spawnHeart();
                setIsLiveEmojiOpen(false);
              }}
              onClose={() => setIsLiveEmojiOpen(false)}
            />
          </div>
        )}

        {/* Real-time PulTok Color Filters & AR Mask Selector (Host Only) */}
        {canToggleBroadcastCam && isEffectsMenuOpen && (
          <div className="pointer-events-auto rounded-3xl bg-black/85 backdrop-blur-2xl border border-amber-400/40 p-3 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between px-1">
              {/* Tab Selector: Filters vs Masks */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/10">
                <button
                  type="button"
                  onClick={() => setEffectsDrawerTab('filters')}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer ${
                    effectsDrawerTab === 'filters'
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🎨 Rəng Filtrləri
                </button>
                <button
                  type="button"
                  onClick={() => setEffectsDrawerTab('masks')}
                  className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer ${
                    effectsDrawerTab === 'masks'
                      ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🎭 Canlı Maskalar
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsEffectsMenuOpen(false)}
                aria-label="Effektləri bağla"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Tab 1: Color & Beauty Filters */}
            {effectsDrawerTab === 'filters' && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {LIVE_COLOR_FILTERS.map((ef) => {
                  const isSelected = activeColorFilter === ef.id;
                  return (
                    <button
                      key={ef.id}
                      type="button"
                      onClick={() => handleSelectColorFilter(ef.id)}
                      className={`shrink-0 flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl border text-[10px] font-black cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-amber-400/25 border-amber-400 text-amber-200 shadow-lg scale-105'
                          : 'bg-white/8 border-white/12 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full bg-gradient-to-tr ${ef.swatchClass} flex items-center justify-center text-xs shadow-inner border border-white/30`}
                      >
                        {ef.badge}
                      </span>
                      <span className="whitespace-nowrap">{ef.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tab 2: Live AR Masks & Overlays */}
            {effectsDrawerTab === 'masks' && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {LIVE_MASKS.map((mk) => {
                  const isSelected = activeMask === mk.id;
                  return (
                    <button
                      key={mk.id}
                      type="button"
                      onClick={() => handleSelectMask(mk.id)}
                      className={`shrink-0 flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl border text-[10px] font-black cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-pink-500/25 border-pink-400 text-pink-200 shadow-lg scale-105'
                          : 'bg-white/8 border-white/12 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-base shadow-inner border border-white/20">
                        {mk.emoji}
                      </span>
                      <span className="whitespace-nowrap">{mk.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Bottom Controls Row: Chat Input + Host Camera/Mic/Flip/Effects + Heart + Gift */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 min-w-0">
          <form onSubmit={handleChatSubmit} className="flex-1 min-w-0 flex items-center gap-1">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Şərh yaz..."
              className="w-full min-w-0 min-h-[38px] sm:min-h-[44px] rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 sm:px-4 text-xs sm:text-sm text-white placeholder:text-slate-300 focus:border-amber-400 focus:outline-none"
            />
            {chatText.trim() && (
              <button
                type="submit"
                aria-label="Göndər"
                className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-amber-400 disabled:opacity-45 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>

          {canToggleBroadcastCam && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (mediaStreamRef.current) {
                    mediaStreamRef.current.getTracks().forEach((t) => t.stop());
                    mediaStreamRef.current = null;
                  }
                  setCameraFacing((prev) =>
                    prev === 'user' ? 'environment' : 'user'
                  );
                }}
                aria-label="Kameranı çevir"
                title="Kameranı çevir"
                className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-black/55 backdrop-blur-md border border-white/20 hover:border-amber-300/60 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <RefreshCw className="w-4 h-4 text-amber-300" />
              </button>

              <button
                type="button"
                onClick={() => setIsEffectsMenuOpen((prev) => !prev)}
                aria-label="Effektlər"
                title="Effektlər"
                className={`min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shrink-0 ${
                  isEffectsMenuOpen ||
                  activeColorFilter !== 'none' ||
                  activeMask !== 'none'
                    ? 'bg-amber-400/25 border-amber-400 text-amber-200'
                    : 'bg-black/55 border-white/20 text-white'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsLiveEmojiOpen((prev) => !prev)}
            aria-label="Smayliklər"
            title="Smayliklər"
            className={`min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shrink-0 ${
              isLiveEmojiOpen
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-black/55 border-white/20 text-amber-300 hover:bg-black/75'
            }`}
          >
            <Smile className="w-4 h-4" />
          </button>

          {!useZegoLive && canToggleBroadcastCam && (
            <>
              <button
                type="button"
                onClick={() => setMicOn((prev) => !prev)}
                aria-label={micOn ? 'Mikrofonu bağla' : 'Mikrofonu aç'}
                className={`min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shrink-0 ${
                  micOn
                    ? 'bg-emerald-500/80 border-emerald-400 text-white'
                    : 'bg-black/55 border-white/20 text-white'
                }`}
              >
                {micOn ? <Mic className="w-4 h-4 sm:w-5 sm:h-5" /> : <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setCameraOn((prev) => !prev)}
                aria-label={cameraOn ? 'Kameranı bağla' : 'Kameranı aç'}
                className={`min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shrink-0 ${
                  cameraOn
                    ? 'bg-sky-500/80 border-sky-400 text-white'
                    : 'bg-black/55 border-white/20 text-white'
                }`}
              >
                {cameraOn ? (
                  <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
                ) : (
                  <CameraOff className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={spawnHeart}
            aria-label="Bəyənmə ürəyi göndər"
            className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-rose-400 flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
          >
            <Heart className="w-4 h-4 sm:w-5 sm:h-5 fill-rose-500" />
          </button>

          <button
            type="button"
            onClick={() => setIsGiftOpen(true)}
            aria-label="Hədiyyə göndər"
            className="min-w-[40px] min-h-[40px] sm:min-w-[46px] sm:min-h-[46px] rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 text-white flex items-center justify-center shadow-lg shadow-rose-500/30 cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            <Gift className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      <GiftDrawerSheet
        isOpen={isGiftOpen}
        recipientName={
          pkState?.active
            ? activeRecipientOption?.side === 'blue'
              ? pkState.rightName || 'Sağ Komanda'
              : pkState.leftName || stream.hostName
            : stream.hostName
        }
        recipientOptions={pkState?.active ? giftOptions : undefined}
        selectedRecipientId={selectedGiftTargetId}
        onSelectRecipient={(opt) => setSelectedGiftTargetId(opt.id)}
        coins={currentUser.coins}
        silverCoins={currentUser.silverCoins ?? 0}
        gifts={giftCatalog}
        onClose={() => setIsGiftOpen(false)}
        onSendGift={handleLiveGiftSubmit}
        onOpenWallet={() => {
          setIsGiftOpen(false);
          onOpenWallet();
        }}
      />

      <PkResultModal
        result={pkResultBanner}
        onClose={() => setPkResultBanner(null)}
      />

      {/* Online Users PK Opponent Picker Modal */}
      {isPkOpponentModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="PK Rəqib Seçimi"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#101626] shadow-2xl overflow-hidden flex flex-col max-h-[82dvh]">
            <div className="px-4 py-3.5 border-b border-white/10 bg-[#0A0F1D] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shrink-0">
                  <Swords className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-extrabold text-white truncate">
                    {inviteMode === 'guest'
                      ? 'Canlı Yayıma Qonaq Dəvət Et'
                      : 'PK Yarışı · Rəqib Seçin'}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {inviteMode === 'guest'
                      ? 'Ortaq canlı yayım ekranı · Qonaq təsdiqləyən kimi bölünmüş ekran açılır'
                      : '5 dəqiqəlik Canlı PK · Onlayn istifadəçiyə dəvət göndər'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPkOpponentModalOpen(false)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-white/10">
              <input
                type="text"
                value={pkOpponentSearch}
                onChange={(e) => setPkOpponentSearch(e.target.value)}
                placeholder="İstifadəçi adı axtar..."
                className="w-full min-h-[40px] rounded-xl bg-[#090E1A] border border-white/15 px-3 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              <button
                type="button"
                onClick={() => handleStartLivePk()}
                className="w-full rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 to-rose-500/15 hover:from-amber-500/25 hover:to-rose-500/25 p-3 flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 flex items-center justify-center text-white shrink-0">
                    <Zap className="w-5 h-5" />
                  </span>
                  <div className="text-left min-w-0">
                    <p className="text-xs font-extrabold text-amber-200 truncate">
                      Açıq PK Arenası Başlat
                    </p>
                    <p className="text-[11px] text-slate-300 truncate">
                      İstənilən izləyici &quot;Rəqib Ol&quot; ilə qoşula bilsin
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold shrink-0">
                  Başlat
                </span>
              </button>

              {(onlineUsers || [])
                .filter((u) => {
                  if (!u || u.id === currentUser.id) return false;
                  const q = pkOpponentSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    u.fullName.toLowerCase().includes(q) ||
                    u.username.toLowerCase().includes(q)
                  );
                })
                .sort((a, b) => Number(Boolean(b.isOnline)) - Number(Boolean(a.isOnline)))
                .slice(0, 30)
                .map((u) => (
                  <div
                    key={u.id}
                    className="rounded-2xl border border-white/10 bg-[#0A0F1D] p-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="relative shrink-0">
                        <img
                          src={u.avatarUrl || ASSETS.vipAvatar}
                          alt={u.fullName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-white/20"
                        />
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#0A0F1D] ${
                            u.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {u.fullName}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                          <span>@{u.username}</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              u.isOnline ? 'text-emerald-400' : 'text-slate-400'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                u.isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                              }`}
                            />
                            <span>{u.isOnline ? 'Onlayn' : 'Oflayn'}</span>
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleInvitePkOpponent(u)}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-110 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                    >
                      Dəvət Göndər
                    </button>
                  </div>
                ))}

              {(onlineUsers || []).filter((u) => u.id !== currentUser.id).length === 0 && (
                <p className="text-center text-xs text-slate-400 py-4">
                  Hazırda siyahıda başqa onlayn istifadəçi tapılmadı. Yuxarıdan Açıq PK Arenası başlada bilərsiniz.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <GameHubModal
        isOpen={isGameHubOpen}
        roomId={stream.id}
        currentUserName={currentUser.fullName}
        currentUserId={currentUser.id}
        currentUserFlag={currentUser.countryFlag || '🇦🇿'}
        currentUserAvatarUrl={currentUser.avatarUrl || ''}
        onClose={() => setIsGameHubOpen(false)}
        onSyncRoomMessage={(txt) => onSendMessage(stream.id, txt)}
      />

      <QuizModal
        isOpen={isQuizOpen}
        userId={currentUser.id}
        onClose={() => setIsQuizOpen(false)}
        onRewardClaimed={onQuizRewardClaimed}
      />

      {onReportUser && (
        <ReportUserModal
          isOpen={isReportLiveOpen}
          targetUserId={stream.hostId}
          targetUserName={stream.hostName}
          onClose={() => setIsReportLiveOpen(false)}
          onSubmitReport={onReportUser}
        />
      )}
    </div>
  );
};
