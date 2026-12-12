import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  Coins,
  Eye,
  Gift,
  Heart,
  Mic,
  MicOff,
  Plus,
  Radio,
  Send,
  X,
} from 'lucide-react';
import { isZegoCloudConfigured } from '../lib/zegocloud';
import type {
  GiftDefinition,
  LiveStreamRoom,
  UserProfile,
} from '../types/pultok';
import { GiftDrawerSheet } from './GiftDrawerSheet';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';
import { ZegoPrebuiltStage } from './ZegoPrebuiltStage';

interface LiveStreamScreenProps {
  stream: LiveStreamRoom;
  currentUser: UserProfile;
  giftCatalog?: GiftDefinition[];
  isFollowingHost: boolean;
  onExit: () => void;
  onToggleFollowHost: () => void;
  onSendMessage: (streamId: string, text: string) => boolean | void;
  onSendGift: (streamId: string, gift: GiftDefinition) => boolean | Promise<boolean>;
  onOpenWallet: () => void;
}

interface FloatingHeart {
  id: string;
  offsetX: number;
}

export const LiveStreamScreen: React.FC<LiveStreamScreenProps> = ({
  stream,
  currentUser,
  giftCatalog,
  isFollowingHost,
  onExit,
  onToggleFollowHost,
  onSendMessage,
  onSendGift,
  onOpenWallet,
}) => {
  const [chatText, setChatText] = useState('');
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const [cameraOn, setCameraOn] = useState(Boolean(stream.isHostSelf));
  const [micOn, setMicOn] = useState(Boolean(stream.isHostSelf));
  const [cameraReady, setCameraReady] = useState(false);
  const [isSimulatedCam, setIsSimulatedCam] = useState(false);
  const [zegoFailed, setZegoFailed] = useState(false);
  const [zegoHostProbeDone, setZegoHostProbeDone] = useState(false);
  const [zegoHostHasCam, setZegoHostHasCam] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const canToggleBroadcastCam = Boolean(
    stream.isHostSelf ||
      stream.hostId === currentUser.id ||
      currentUser.role === 'owner' ||
      currentUser.role === 'superadmin' ||
      currentUser.role === 'admin'
  );
  const useZegoLive = isZegoCloudConfigured() && !zegoFailed;

  useEffect(() => {
    if (!useZegoLive || !canToggleBroadcastCam) {
      setZegoHostHasCam(false);
      setZegoHostProbeDone(true);
      return;
    }
    let cancelled = false;
    setZegoHostProbeDone(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setZegoHostHasCam(false);
      setZegoHostProbeDone(true);
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((media) => {
        media.getTracks().forEach((t) => t.stop());
        if (!cancelled) {
          setZegoHostHasCam(true);
          setZegoHostProbeDone(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setZegoHostHasCam(false);
          setZegoHostProbeDone(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [useZegoLive, canToggleBroadcastCam]);

  // Start fallback camera preview only when ZegoPrebuiltStage is unavailable
  useEffect(() => {
    if (useZegoLive || !canToggleBroadcastCam || !cameraOn) {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
      setCameraReady(false);
      setIsSimulatedCam(false);
      return;
    }

    let cancelled = false;
    const isMobileDevice =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (navigator.mediaDevices?.getUserMedia) {
      const acquireStream = async () => {
        try {
          return await navigator.mediaDevices.getUserMedia({
            video: isMobileDevice ? { facingMode: 'user' } : true,
            audio: micOn,
          });
        } catch {
          return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        }
      };

      acquireStream()
        .then((media) => {
          if (cancelled) {
            media.getTracks().forEach((t) => t.stop());
            return;
          }
          mediaStreamRef.current = media;
          if (videoRef.current) {
            videoRef.current.srcObject = media;
            void videoRef.current.play().catch(() => {});
          }
          setCameraReady(true);
          setIsSimulatedCam(false);
        })
        .catch(() => {
          if (!cancelled) {
            setCameraReady(false);
            setIsSimulatedCam(true);
          }
        });
    } else {
      setCameraReady(false);
      setIsSimulatedCam(true);
    }

    return () => {
      cancelled = true;
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, [useZegoLive, canToggleBroadcastCam, cameraOn, micOn]);

  useEffect(() => {
    if (useZegoLive || !canToggleBroadcastCam || !cameraOn || !cameraReady) return;
    const el = videoRef.current;
    const stream = mediaStreamRef.current;
    if (el && stream) {
      el.srcObject = stream;
      void el.play().catch(() => {});
    }
  }, [useZegoLive, canToggleBroadcastCam, cameraOn, cameraReady]);

  const safeStreamMessages = Array.isArray(stream?.messages)
    ? stream.messages
    : [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [safeStreamMessages.length]);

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
    if (!chatText.trim()) return;
    const allowed = onSendMessage(stream.id, chatText.trim());
    if (allowed === false) return;
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#090D18] text-white overflow-hidden flex flex-col">
      {/* Full-Screen Live Video or Rich Broadcaster Stage Backdrop */}
      <div className="absolute inset-0 z-0">
        {useZegoLive ? (
          zegoHostProbeDone ? (
            <ZegoPrebuiltStage
              mode="live"
              roomId={stream.id}
              userId={currentUser.id}
              userName={currentUser.fullName}
              userAvatarUrl={currentUser.avatarUrl}
              isHost={canToggleBroadcastCam}
              initialMicOn={canToggleBroadcastCam}
              initialCameraOn={canToggleBroadcastCam && zegoHostHasCam}
              showBottomControls={canToggleBroadcastCam}
              onLeaveRoom={onExit}
              onFallback={() => setZegoFailed(true)}
            />
          ) : (
            <img
              src={stream.coverUrl}
              alt={stream.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-50"
            />
          )
        ) : canToggleBroadcastCam && cameraOn && cameraReady ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
        ) : canToggleBroadcastCam && cameraOn && isSimulatedCam ? (
          <SimulatedCameraFeed
            avatarUrl={stream.isHostSelf ? currentUser.avatarUrl : stream.hostAvatarUrl}
            name={stream.isHostSelf ? currentUser.fullName : stream.hostName}
            variant="fullscreen"
          />
        ) : (
          <img
            src={stream.coverUrl}
            alt={stream.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 pointer-events-none" />
      </div>

      {/* Top Overlay: Left = Broadcaster Profile & Live Viewers, Right = Coins & Exit */}
      <header className="relative z-20 pt-[max(12px,env(safe-area-inset-top))] px-3.5 pb-3 flex items-center justify-between gap-2 shrink-0 pointer-events-none">
        {/* Top-Left Broadcaster Pill + Live Viewer Count */}
        <div className="pointer-events-auto flex items-center gap-2 bg-black/45 backdrop-blur-md border border-white/15 rounded-full p-1 pr-3 max-w-[65%]">
          <img
            src={stream.hostAvatarUrl}
            alt={stream.hostName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-rose-400 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{stream.hostName}</p>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-200 tabular-nums">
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
              className={`ml-1 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                isFollowingHost
                  ? 'bg-emerald-500 text-white'
                  : 'bg-rose-500 text-white hover:bg-rose-400'
              }`}
              aria-label={isFollowingHost ? 'İzlənilir' : 'İzlə'}
            >
              {isFollowingHost ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Top-Right Coin Pill + Close */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenWallet}
            className="min-h-[38px] px-3 rounded-full bg-black/50 backdrop-blur-md border border-amber-400/45 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer tabular-nums"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{currentUser.coins}</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            aria-label="Yayımı bağla"
            className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer hover:bg-black/75"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Stream Title Banner */}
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

      {/* Spacer (keeps Zego stage interactive in middle) */}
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

        {/* Floating Chat Stream (Bottom-Left) */}
        <div
          className="w-[78%] max-w-sm max-h-48 overflow-y-auto no-scrollbar space-y-1.5 pr-2"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 24%, black 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 24%, black 100%)',
          }}
        >
          {safeStreamMessages.map((m) => (
            <div
              key={m.id}
              className={`inline-block rounded-2xl px-3 py-1.5 text-xs backdrop-blur-sm max-w-full ${
                m.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/45 to-rose-500/45 border border-amber-300/50 text-white'
                  : m.type === 'system'
                  ? 'bg-black/40 text-amber-200'
                  : 'bg-black/45 text-white'
              }`}
            >
              {m.type === 'system' ? (
                <span>{m.text}</span>
              ) : (
                <p className="leading-snug">
                  <span className="font-bold text-amber-300 mr-1.5">
                    {m.senderName}:
                  </span>
                  <span>
                    {m.giftEmoji ? `${m.giftEmoji} ` : ''}
                    {m.text}
                  </span>
                </p>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Bottom Controls Row: Chat Input + Host Camera/Mic + Heart + Gift */}
        <div className="pointer-events-auto flex items-center gap-2">
          <form onSubmit={handleChatSubmit} className="flex-1 flex items-center gap-1.5">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Canlı şərhlər yaz..."
              className="w-full min-h-[44px] rounded-full bg-black/50 backdrop-blur-md border border-white/15 px-4 text-xs sm:text-sm text-white placeholder:text-slate-300 focus:border-amber-400 focus:outline-none"
            />
            {chatText.trim() && (
              <button
                type="submit"
                aria-label="Göndər"
                className="min-w-[44px] min-h-[44px] rounded-full bg-amber-400 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>

          {!useZegoLive && canToggleBroadcastCam && (
            <>
              <button
                type="button"
                onClick={() => setMicOn((prev) => !prev)}
                aria-label={micOn ? 'Mikrofonu bağla' : 'Mikrofonu aç'}
                className={`min-w-[44px] min-h-[44px] rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shrink-0 ${
                  micOn
                    ? 'bg-emerald-500/80 border-emerald-400 text-white'
                    : 'bg-black/55 border-white/20 text-white'
                }`}
              >
                {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={() => setCameraOn((prev) => !prev)}
                aria-label={cameraOn ? 'Kameranı bağla' : 'Kameranı aç'}
                className={`min-w-[44px] min-h-[44px] rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer shrink-0 ${
                  cameraOn
                    ? 'bg-sky-500/80 border-sky-400 text-white'
                    : 'bg-black/55 border-white/20 text-white'
                }`}
              >
                {cameraOn ? (
                  <Camera className="w-5 h-5" />
                ) : (
                  <CameraOff className="w-5 h-5" />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={spawnHeart}
            aria-label="Bəyənmə ürəyi göndər"
            className="min-w-[44px] min-h-[44px] rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-rose-400 flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
          >
            <Heart className="w-5 h-5 fill-rose-500" />
          </button>

          <button
            type="button"
            onClick={() => setIsGiftOpen(true)}
            aria-label="Hədiyyə göndər"
            className="min-w-[46px] min-h-[46px] rounded-full bg-gradient-to-tr from-rose-500 to-amber-400 text-white flex items-center justify-center shadow-lg shadow-rose-500/30 cursor-pointer active:scale-95 transition-transform shrink-0"
          >
            <Gift className="w-5 h-5" />
          </button>
        </div>
      </div>

      <GiftDrawerSheet
        isOpen={isGiftOpen}
        recipientName={stream.hostName}
        coins={currentUser.coins}
        gifts={giftCatalog}
        onClose={() => setIsGiftOpen(false)}
        onSendGift={(gift) => onSendGift(stream.id, gift)}
        onOpenWallet={() => {
          setIsGiftOpen(false);
          onOpenWallet();
        }}
      />
    </div>
  );
};
