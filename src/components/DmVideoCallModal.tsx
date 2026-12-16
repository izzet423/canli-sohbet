import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  RefreshCw,
  Video,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import {
  buildOneOnOneCallRoomId,
  isZegoCloudConfigured,
} from '../lib/zegocloud';
import type { InboxFriend } from '../types/pultok';
import { CameraPaywallModal, CameraTrialCountdownBadge } from './CameraPaywallModal';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';
import { ZegoPrebuiltStage } from './ZegoPrebuiltStage';

interface DmVideoCallModalProps {
  isOpen: boolean;
  friend: InboxFriend | null;
  callMode?: 'audio' | 'video';
  currentUserId?: string;
  currentUserAvatarUrl?: string;
  currentUserName?: string;
  currentUserCoins?: number;
  roomId?: string;
  callStatus?: 'ringing' | 'accepted';
  onClose: () => void;
  onOpenWallet?: () => void;
  onPayForVideoAccess?: (cost?: number) => Promise<boolean> | boolean;
}

export const DmVideoCallModal: React.FC<DmVideoCallModalProps> = ({
  isOpen,
  friend,
  callMode = 'video',
  currentUserId = 'self',
  currentUserAvatarUrl = ASSETS.vipAvatar,
  currentUserName = 'Sən',
  currentUserCoins = 0,
  roomId,
  callStatus = 'accepted',
  onClose,
  onOpenWallet,
  onPayForVideoAccess,
}) => {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(callMode === 'video');
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [isSimulatedMode, setIsSimulatedMode] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [zegoFailed, setZegoFailed] = useState(false);
  const [mediaProbeDone, setMediaProbeDone] = useState(false);
  const [probedHasCam, setProbedHasCam] = useState(false);
  const [probedHasMic, setProbedHasMic] = useState(true);

  // 20-second Free Camera Trial & 50 Gold Coins Paywall (Microphone audio is always 100% free)
  const [cameraTrialSec, setCameraTrialSec] = useState(20);
  const [isVideoPaid, setIsVideoPaid] = useState(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const micOnRef = useRef(micOn);
  const camOnRef = useRef(camOn);
  micOnRef.current = micOn;
  camOnRef.current = camOn;

  const useZegoRealCall = isZegoCloudConfigured() && !zegoFailed;

  // Probe camera/microphone capabilities before mounting ZegoUIKitPrebuilt so missing/denied camera falls back cleanly to audio-only without "Equipment authorization" error
  useEffect(() => {
    if (!isOpen || !friend || !useZegoRealCall) {
      setMediaProbeDone(false);
      setProbedHasCam(false);
      setProbedHasMic(true);
      return;
    }

    let cancelled = false;
    setMediaProbeDone(false);

    const runProbe = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setProbedHasCam(false);
          setProbedHasMic(false);
          setMediaProbeDone(true);
        }
        return;
      }

      if (callMode === 'video') {
        try {
          const media = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
          media.getTracks().forEach((t) => t.stop());
          if (!cancelled) {
            setProbedHasCam(true);
            setProbedHasMic(true);
            setMediaProbeDone(true);
          }
          return;
        } catch {
          // Camera unavailable or blocked — fall back smoothly to audio-only
        }
      }

      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        audioOnly.getTracks().forEach((t) => t.stop());
        if (!cancelled) {
          setProbedHasCam(false);
          setProbedHasMic(true);
          setMediaProbeDone(true);
        }
      } catch {
        if (!cancelled) {
          setProbedHasCam(false);
          setProbedHasMic(false);
          setMediaProbeDone(true);
        }
      }
    };

    void runProbe();

    return () => {
      cancelled = true;
    };
  }, [isOpen, friend, callMode, useZegoRealCall]);

  // Call duration timer & state reset on open/close
  useEffect(() => {
    if (!isOpen || !friend) {
      setCallSeconds(0);
      setZegoFailed(false);
      setCameraFacing('user');
      return;
    }

    setMicOn(true);
    setCamOn(callMode === 'video');
    setCallSeconds(0);
    setCameraTrialSec(20);
    setIsVideoPaid(false);
    setShowPaywallModal(false);

    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [isOpen, friend, callMode]);

  // Soft WhatsApp-style outgoing dialing tone while waiting for recipient to answer
  useEffect(() => {
    if (!isOpen || !friend || callStatus !== 'ringing') return;
    let disposed = false;
    let ctx: AudioContext | null = null;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) ctx = new Ctx();
    } catch {
      ctx = null;
    }

    const playDialRingback = () => {
      if (disposed || !ctx) return;
      try {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        for (const freq of [425, 440]) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.055, now + 0.05);
          gain.gain.setValueAtTime(0.055, now + 0.75);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.92);
        }
      } catch {
        // Ignore dial tone errors
      }
    };

    playDialRingback();
    const interval = window.setInterval(playDialRingback, 2800);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      if (ctx) void ctx.close().catch(() => {});
    };
  }, [isOpen, friend, callStatus]);

  // 20s Free Camera Countdown Timer (turns off camera automatically when expired, showing paywall)
  useEffect(() => {
    if (!isOpen || !friend || !camOn || isVideoPaid) return;
    if (cameraTrialSec <= 0) {
      setCamOn(false);
      setShowPaywallModal(true);
      return;
    }
    const timer = window.setInterval(() => {
      setCameraTrialSec((prev) => {
        if (prev <= 1) {
          setCamOn(false);
          setShowPaywallModal(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, friend, camOn, isVideoPaid, cameraTrialSec]);

  // Fallback local getUserMedia stream (supports front/back camera flip without resetting timer)
  useEffect(() => {
    if (!isOpen || !friend || useZegoRealCall) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setHasCameraStream(false);
      setIsSimulatedMode(false);
      return;
    }

    let cancelled = false;
    setIsSimulatedMode(false);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    const constraints: MediaStreamConstraints =
      callMode === 'audio'
        ? { audio: true, video: false }
        : { video: { facingMode: cameraFacing }, audio: true };

    if (navigator.mediaDevices?.getUserMedia) {
      const acquireMedia = async () => {
        try {
          return await navigator.mediaDevices.getUserMedia(constraints);
        } catch {
          if (callMode === 'video') {
            try {
              return await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
              });
            } catch {
              return await navigator.mediaDevices.getUserMedia({
                video: false,
                audio: true,
              });
            }
          }
          throw new Error('Audio permission denied');
        }
      };

      acquireMedia()
        .then((media) => {
          if (cancelled) {
            media.getTracks().forEach((t) => t.stop());
            return;
          }
          media.getAudioTracks().forEach((t) => {
            t.enabled = micOnRef.current;
          });
          media.getVideoTracks().forEach((t) => {
            t.enabled = camOnRef.current;
          });
          streamRef.current = media;
          if (
            callMode === 'video' &&
            localVideoRef.current &&
            media.getVideoTracks().length > 0
          ) {
            localVideoRef.current.srcObject = media;
            void localVideoRef.current.play().catch(() => {});
          }
          setHasCameraStream(
            callMode === 'video' && media.getVideoTracks().length > 0
          );
          setIsSimulatedMode(false);
        })
        .catch(() => {
          if (!cancelled) {
            setHasCameraStream(false);
            setIsSimulatedMode(callMode === 'video');
          }
        });
    } else {
      setHasCameraStream(false);
      setIsSimulatedMode(callMode === 'video');
    }

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, friend, callMode, useZegoRealCall, cameraFacing]);

  useEffect(() => {
    if (!isOpen || useZegoRealCall || !camOn || !hasCameraStream) return;
    const el = localVideoRef.current;
    const stream = streamRef.current;
    if (el && stream) {
      el.srcObject = stream;
      void el.play().catch(() => {});
    }
  }, [isOpen, useZegoRealCall, camOn, hasCameraStream]);

  useEffect(() => {
    const stream = streamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = micOn;
    });
  }, [micOn]);

  useEffect(() => {
    const stream = streamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = camOn;
    });
  }, [camOn]);

  if (!isOpen || !friend) return null;

  const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
  const secs = String(callSeconds % 60).padStart(2, '0');
  const sharedRoomId = roomId || buildOneOnOneCallRoomId(currentUserId, friend.id);

  const toggleCameraFacing = () => {
    setCameraFacing((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleToggleCam = () => {
    if (!camOn) {
      if (!isVideoPaid && cameraTrialSec <= 0) {
        setShowPaywallModal(true);
        return;
      }
      setCamOn(true);
    } else {
      setCamOn(false);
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
        setCamOn(true);
      }
    } finally {
      setIsPaying(false);
    }
  };

  if (useZegoRealCall) {
    return (
      <div
        className="fixed inset-0 z-[90] h-[100dvh] w-full bg-[#090D18] text-white flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`${friend.name} ilə canlı zəng`}
      >
        {/* 20s Free Camera Countdown Badge */}
        {callMode === 'video' && probedHasCam && !isVideoPaid && cameraTrialSec > 0 && (
          <CameraTrialCountdownBadge remainingSec={cameraTrialSec} />
        )}

        {/* 50 Coin Paywall Modal */}
        <CameraPaywallModal
          isOpen={showPaywallModal}
          currentUserCoins={currentUserCoins}
          cost={50}
          isProcessing={isPaying}
          onPayAndEnable={handlePayForVideo}
          onContinueAudioOnly={() => setShowPaywallModal(false)}
          onOpenWallet={() => {
            setShowPaywallModal(false);
            onOpenWallet?.();
          }}
        />

        <header className="relative z-30 pt-[max(12px,env(safe-area-inset-top))] px-4 pb-2.5 bg-[#090D18]/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={friend.avatarUrl}
              alt={friend.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-amber-400/50 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white truncate">
                {friend.name}
              </p>
              <p className="text-[11px] text-emerald-300 flex items-center gap-1 font-mono-num">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>
                  {callStatus === 'ringing'
                    ? 'Zəng edilir...'
                    : callMode === 'audio' || !probedHasCam
                    ? 'Səsli Zəng'
                    : 'Video Zəng'}{' '}
                  · {mins}:{secs}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {callMode === 'video' && probedHasCam && (
              <button
                type="button"
                onClick={toggleCameraFacing}
                aria-label="Kameranı çevir"
                title="Kameranı çevir"
                className="min-h-[40px] px-3 rounded-full bg-white/12 hover:bg-white/20 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Kameranı çevir</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Zəngi bitir"
              className="min-h-[40px] px-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 shadow"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Bitir</span>
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 relative">
          {mediaProbeDone ? (
            <ZegoPrebuiltStage
              mode="call"
              roomId={sharedRoomId}
              userId={currentUserId}
              userName={currentUserName}
              userAvatarUrl={currentUserAvatarUrl}
              initialMicOn={probedHasMic}
              initialCameraOn={callMode === 'video' && probedHasCam}
              cameraFacing={cameraFacing}
              showBottomControls={true}
              onLeaveRoom={onClose}
              onFallback={() => setZegoFailed(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center px-6">
              <img
                src={friend.avatarUrl}
                alt={friend.name}
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-full object-cover border-2 border-amber-400/60 shadow-xl"
              />
              <p className="text-sm font-bold text-white">{friend.name}</p>
              <p className="text-xs text-slate-400">Mikrofon və kamera yoxlanılır...</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[90] h-[100dvh] w-full bg-[#090D18] text-white flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${friend.name} ilə video zəng`}
    >
      {/* 20s Free Camera Countdown Badge */}
      {camOn && !isVideoPaid && cameraTrialSec > 0 && (
        <CameraTrialCountdownBadge remainingSec={cameraTrialSec} />
      )}

      {/* 50 Gold Coins Camera Paywall Modal */}
      <CameraPaywallModal
        isOpen={showPaywallModal}
        currentUserCoins={currentUserCoins}
        cost={50}
        isProcessing={isPaying}
        onPayAndEnable={handlePayForVideo}
        onContinueAudioOnly={() => setShowPaywallModal(false)}
        onOpenWallet={() => {
          setShowPaywallModal(false);
          onOpenWallet?.();
        }}
      />

      {/* Full-Screen Remote / Backdrop Layer */}
      <div className="relative flex-1 w-full overflow-hidden flex items-center justify-center">
        <img
          src={friend.avatarUrl}
          alt={friend.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 blur-md scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-[#0B0F19]/45 to-black/85" />

        {/* Center Peer Card */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-3">
          <div className="relative w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500 shadow-2xl">
            {callMode === 'audio' && micOn && (
              <span
                aria-hidden="true"
                className="absolute -inset-2 rounded-full border-2 border-emerald-400/60 animate-voice-ring"
              />
            )}
            <img
              src={friend.avatarUrl}
              alt={friend.name}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover border-2 border-[#090D18]"
            />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              {friend.name}
            </h2>
            <p className="text-xs sm:text-sm text-amber-300 font-mono-num mt-1">
              {callSeconds < 2
                ? 'Zəng edilir...'
                : `${callMode === 'audio' ? 'Səsli Zəng' : 'Video Zəng'} · ${mins}:${secs}`}
            </p>
            {callMode === 'video' && isSimulatedMode && (
              <p className="mt-2 px-3 py-1 rounded-xl bg-black/55 border border-sky-400/30 text-[11px] text-sky-200 max-w-xs mx-auto">
                Simulyasiya edilmiş kamera aktivdir (Real kamera əsas domen/APK-da açılacaq)
              </p>
            )}
          </div>
        </div>

        {/* Local Camera Picture-in-Picture Preview */}
        {callMode === 'video' && (
          <div className="absolute top-[max(18px,env(safe-area-inset-top))] right-4 z-20 w-28 h-40 sm:w-36 sm:h-52 rounded-2xl overflow-hidden border border-white/25 bg-[#121728] shadow-2xl flex items-center justify-center">
            {camOn && hasCameraStream ? (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  cameraFacing === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />
            ) : camOn && isSimulatedMode ? (
              <SimulatedCameraFeed
                avatarUrl={currentUserAvatarUrl}
                name={currentUserName}
                variant="pip"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-slate-400">
                <Video className="w-6 h-6 opacity-60" />
                <span className="text-[10px] font-semibold">Kamera bağlı</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls: Mic, Hang Up, Camera, Camera Flip */}
      <footer className="relative z-20 px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] bg-black/75 backdrop-blur-lg border-t border-white/10 flex items-center justify-center gap-4 sm:gap-5">
        <button
          type="button"
          onClick={() => setMicOn((prev) => !prev)}
          aria-label={micOn ? 'Mikrofonu bağla' : 'Mikrofonu aç'}
          className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            micOn
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : 'bg-white text-slate-950'
          }`}
        >
          {micOn ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Zəngi bitir"
          className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-xl shadow-rose-600/40 cursor-pointer active:scale-95 transition-transform"
        >
          <PhoneOff className="w-7 h-7" />
        </button>

        <button
          type="button"
          onClick={handleToggleCam}
          aria-label={camOn ? 'Kameranı bağla' : 'Kameranı aç'}
          className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            camOn
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : 'bg-white text-slate-950'
          }`}
        >
          {camOn ? <Camera className="w-6 h-6" /> : <CameraOff className="w-6 h-6" />}
        </button>

        {callMode === 'video' && (
          <button
            type="button"
            onClick={toggleCameraFacing}
            aria-label="Kameranı çevir"
            title="Kameranı çevir"
            className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white/15 hover:bg-white/25 text-amber-300 flex items-center justify-center cursor-pointer transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        )}
      </footer>
    </div>
  );
};
