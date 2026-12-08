import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  SwitchCamera,
  Video,
  VideoOff,
  Wallet,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  buildOneOnOneCallRoomId,
  isZegoCloudConfigured,
  resolveZegoCredentials,
} from '../lib/zegocloud';
import type {
  ActiveCallSession,
  CallType,
  UserProfile,
  ZegoCloudConfig,
} from '../types/pultok';
import { ZegoRoomContainer } from './ZegoRoomContainer';

interface CallModalProps {
  session: ActiveCallSession | null;
  profile: UserProfile;
  zegoConfig: ZegoCloudConfig;
  onAcceptCall?: (callId: string) => void;
  onBillCallMinute: (
    peerId: string,
    peerName: string,
    callType: CallType,
    minuteNumber: number
  ) => { ok: boolean; message?: string };
  onOpenWallet: () => void;
  onEndCall: (reason?: string) => void;
}

interface ConnectedCallBillingBarProps {
  callId: string;
  role: 'caller' | 'callee';
  peerId: string;
  peerName: string;
  callType: CallType;
  ratePerMinute: number;
  userCoins: number;
  onBillCallMinute: CallModalProps['onBillCallMinute'];
  onOpenWallet: () => void;
  onInsufficientBalance: () => void;
}

function formatDuration(secs: number): string {
  const mins = Math.floor(secs / 60)
    .toString()
    .padStart(2, '0');
  const rem = (secs % 60).toString().padStart(2, '0');
  return `${mins}:${rem}`;
}

/**
 * Isolated timer & per-minute coin billing widget.
 * Re-renders itself every second without ever re-rendering <ZegoRoomContainer />.
 */
const ConnectedCallBillingBar: React.FC<ConnectedCallBillingBarProps> = ({
  callId,
  role,
  peerId,
  peerName,
  callType,
  ratePerMinute,
  userCoins,
  onBillCallMinute,
  onOpenWallet,
  onInsufficientBalance,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalCoinsSpent, setTotalCoinsSpent] = useState(0);

  const firstMinuteBilledRef = useRef<string | null>(null);
  const lastBilledMinuteRef = useRef<number>(0);

  const onBillRef = useRef(onBillCallMinute);
  onBillRef.current = onBillCallMinute;
  const onInsufficientRef = useRef(onInsufficientBalance);
  onInsufficientRef.current = onInsufficientBalance;

  // Immediate Minute 1 charge upon entering 'connected'
  useEffect(() => {
    setElapsedSeconds(0);
    setTotalCoinsSpent(0);
    lastBilledMinuteRef.current = 0;

    if (role !== 'caller') return;
    if (firstMinuteBilledRef.current === callId) return;

    firstMinuteBilledRef.current = callId;
    lastBilledMinuteRef.current = 1;

    const res = onBillRef.current(peerId, peerName, callType, 1);
    if (!res.ok) {
      onInsufficientRef.current();
      return;
    }
    setTotalCoinsSpent(ratePerMinute);
  }, [callId, role, peerId, peerName, callType, ratePerMinute]);

  // Separate 1-second timer & every-minute coin deduction
  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (role === 'caller') {
          const targetMinute = Math.floor(next / 60) + 1;
          if (targetMinute > lastBilledMinuteRef.current) {
            lastBilledMinuteRef.current = targetMinute;
            const res = onBillRef.current(peerId, peerName, callType, targetMinute);
            if (!res.ok) {
              onInsufficientRef.current();
            } else {
              setTotalCoinsSpent((c) => c + ratePerMinute);
            }
          }
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [callId, role, peerId, peerName, callType, ratePerMinute]);

  const secondsUntilNextCharge = 60 - (elapsedSeconds % 60);
  const secInMinute = elapsedSeconds % 60;
  const showNextMinuteWarning = role === 'caller' && secInMinute >= 52 && secInMinute <= 59;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/70 border border-white/10 text-[11px] backdrop-blur-md pointer-events-auto">
        <span className="font-mono-num font-bold text-emerald-400">
          Müddət: {formatDuration(elapsedSeconds)}
        </span>
        {role === 'caller' ? (
          <span className="font-mono-num text-slate-200">
            Xərclənən: <strong className="text-amber-300">{totalCoinsSpent}</strong> Sikkə · Növbəti
            dəq: <strong>{secondsUntilNextCharge}s</strong>
          </span>
        ) : (
          <span className="text-emerald-300 font-semibold">
            Qazanc: Yaradıcı gəliri aktivdir
          </span>
        )}
      </div>

      {showNextMinuteWarning && (
        <div className="rounded-xl border border-amber-400/45 bg-amber-500/25 backdrop-blur-md px-3 py-2 text-[11px] font-semibold text-amber-100 flex items-center justify-between gap-2 pointer-events-auto">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              Növbəti dəqiqə ({secondsUntilNextCharge}s) üçün {ratePerMinute} sikkə balansdan
              çıxılacaq.
            </span>
          </span>
          {userCoins < ratePerMinute && (
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold shrink-0 cursor-pointer"
            >
              Sikkə Al
            </button>
          )}
        </div>
      )}
    </>
  );
};

export const CallModal: React.FC<CallModalProps> = ({
  session,
  profile,
  zegoConfig,
  onBillCallMinute,
  onOpenWallet,
  onEndCall,
}) => {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localMediaRef = useRef<MediaStream | null>(null);

  const zegoLeaveRef = useRef<(() => void) | null>(null);
  const zegoDestroyOnlyRef = useRef<(() => void) | null>(null);

  const onEndCallRef = useRef(onEndCall);
  onEndCallRef.current = onEndCall;

  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [mediaWarning, setMediaWarning] = useState('');

  const zegoReady = isZegoCloudConfigured(zegoConfig);
  const zegoCreds = useMemo(() => resolveZegoCredentials(zegoConfig), [zegoConfig]);

  const stopLocalFallbackMedia = useCallback(() => {
    if (localMediaRef.current) {
      localMediaRef.current.getTracks().forEach((t) => t.stop());
      localMediaRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, []);

  // Tear down Zego ONLY when call status explicitly transitions to 'ended' or session clears
  useEffect(() => {
    if (!session || session.status === 'ended') {
      zegoDestroyOnlyRef.current?.();
      stopLocalFallbackMedia();
      if (!session) {
        setHasRemoteVideo(false);
        setMediaWarning('');
        setIsMicMuted(false);
        setIsCameraOff(false);
      }
    }
  }, [session, stopLocalFallbackMedia]);

  // WebRTC P2P Fallback ONLY when connected AND Zego is disabled/unconfigured
  useEffect(() => {
    if (!session || session.status !== 'connected' || zegoReady) return;
    let active = true;

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    });
    const channel = supabase.channel(`pultok_call_rtc_${session.callId}`);

    const setupFallback = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: session.callType === 'video' ? { facingMode } : false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localMediaRef.current = stream;
        if (localVideoRef.current && session.callType === 'video') {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      } catch {
        if (active) {
          setMediaWarning('Mikrofon/kamera icazəsi verilmədi.');
        }
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0];
      if (!stream || !active) return;
      if (session.callType === 'video' && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
        remoteVideoRef.current.play().catch(() => {});
        setHasRemoteVideo(stream.getVideoTracks().length > 0);
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = stream;
        remoteAudioRef.current.play().catch(() => {});
      }
    };

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        void channel.send({
          type: 'broadcast',
          event: 'rtc',
          payload: { kind: 'ice', from: profile.id, candidate: ev.candidate },
        });
      }
    };

    channel
      .on('broadcast', { event: 'rtc' }, async ({ payload }) => {
        const msg = payload as {
          kind: 'ready' | 'offer' | 'answer' | 'ice';
          from: string;
          sdp?: RTCSessionDescriptionInit;
          candidate?: RTCIceCandidateInit;
        };
        if (!msg || msg.from === profile.id || !active) return;
        try {
          if (msg.kind === 'ready' && session.role === 'caller') {
            const offer = await pc.createOffer({
              offerToReceiveAudio: true,
              offerToReceiveVideo: session.callType === 'video',
            });
            await pc.setLocalDescription(offer);
            await channel.send({
              type: 'broadcast',
              event: 'rtc',
              payload: { kind: 'offer', from: profile.id, sdp: offer },
            });
          } else if (msg.kind === 'offer' && msg.sdp) {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await channel.send({
              type: 'broadcast',
              event: 'rtc',
              payload: { kind: 'answer', from: profile.id, sdp: answer },
            });
          } else if (msg.kind === 'answer' && msg.sdp && pc.signalingState !== 'stable') {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          } else if (msg.kind === 'ice' && msg.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          }
        } catch {
          // Ignore transient negotiation errors
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          void channel.send({
            type: 'broadcast',
            event: 'rtc',
            payload: { kind: 'ready', from: profile.id },
          });
        }
      });

    void setupFallback();

    return () => {
      active = false;
      pc.close();
      stopLocalFallbackMedia();
      void supabase.removeChannel(channel);
    };
  }, [
    session?.callId,
    session?.status,
    session?.callType,
    session?.role,
    zegoReady,
    facingMode,
    profile.id,
    stopLocalFallbackMedia,
  ]);

  // Explicit hangup handler: destroys Zego cleanly and closes modal
  const handleExplicitHangup = useCallback(() => {
    zegoDestroyOnlyRef.current?.();
    stopLocalFallbackMedia();
    onEndCallRef.current();
  }, [stopLocalFallbackMedia]);

  // Insufficient balance auto-stop handler
  const handleInsufficientBalance = useCallback(() => {
    zegoDestroyOnlyRef.current?.();
    stopLocalFallbackMedia();
    onEndCallRef.current('Balansınız bitdiyi üçün zəng avtomatik dayandırıldı.');
  }, [stopLocalFallbackMedia]);

  const handleZegoError = useCallback((msg: string) => {
    setMediaWarning(msg);
  }, []);

  if (!session) return null;

  const isConnected = session.status === 'connected';
  const showZegoOneOnOneLayer = isConnected && zegoReady;

  const callerKey =
    session.role === 'caller'
      ? profile.email || profile.id
      : session.peerEmail || session.peerId;
  const receiverKey =
    session.role === 'caller'
      ? session.peerEmail || session.peerId
      : profile.email || profile.id;

  const callRoomID = buildOneOnOneCallRoomId(callerKey, receiverKey) || 'callpultok1';

  const toggleMic = () => {
    const next = !isMicMuted;
    setIsMicMuted(next);
    localMediaRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const toggleCamera = () => {
    const next = !isCameraOff;
    setIsCameraOff(next);
    localMediaRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sikkə ilə Görüntülü / Səsli Zəng"
    >
      <div className="relative w-full h-[100dvh] sm:h-[min(90dvh,720px)] sm:max-w-lg sm:rounded-3xl border-0 sm:border border-white/15 bg-[#0B0F19] overflow-hidden flex flex-col justify-between shadow-2xl">
        <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

        {/* Dedicated Isolated ZegoRoomContainer — NEVER re-renders on coin/timer ticks */}
        {showZegoOneOnOneLayer && (
          <ZegoRoomContainer
            roomID={callRoomID}
            userID={profile.email || profile.id}
            userName={profile.fullName || profile.username || 'Istifadeci'}
            isVideo={session.callType === 'video'}
            scenarioMode="one_on_one"
            micOnWhenJoining={true}
            appID={zegoCreds.appId}
            serverSecret={zegoCreds.serverSecret}
            showHangUpButton={false}
            leaveControlRef={zegoLeaveRef}
            destroyOnlyRef={zegoDestroyOnlyRef}
            onLeave={handleExplicitHangup}
            onError={handleZegoError}
            className="absolute inset-0 w-full h-full z-10 bg-[#0B0F19]"
          />
        )}

        {/* Ringing or Non-Zego Fallback Backdrop */}
        {!showZegoOneOnOneLayer && (
          <>
            {isConnected && session.callType === 'video' && (
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className={`absolute inset-0 w-full h-full object-cover ${
                    hasRemoteVideo ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
                <div className="absolute top-20 right-4 z-20 w-24 h-36 sm:w-28 sm:h-40 rounded-2xl overflow-hidden border-2 border-white/25 bg-black shadow-xl">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className={`w-full h-full object-cover ${
                      facingMode === 'user' ? '-scale-x-100' : ''
                    } ${isCameraOff ? 'opacity-0' : 'opacity-100'}`}
                  />
                  {isCameraOff && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900 text-slate-400">
                      <VideoOff className="w-6 h-6" />
                    </div>
                  )}
                </div>
              </>
            )}

            {!hasRemoteVideo && (
              <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-[#0B0F19] to-black flex flex-col items-center justify-center p-6 text-center">
                <div className="relative">
                  <div
                    className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-tr ${
                      session.callType === 'video'
                        ? 'from-amber-400 via-rose-500 to-indigo-400'
                        : 'from-emerald-400 via-cyan-400 to-amber-400'
                    } ${session.status === 'ringing' ? 'animate-pulse' : ''}`}
                  >
                    <img
                      src={session.peerAvatarUrl}
                      alt={session.peerName}
                      className="w-full h-full rounded-full object-cover border-4 border-[#0B0F19]"
                    />
                  </div>
                </div>
                <h2 className="font-display text-2xl font-bold text-white mt-5">
                  {session.peerName}
                </h2>
                <p className="text-xs text-slate-400 mt-1">@{session.peerUsername}</p>
              </div>
            )}
          </>
        )}

        {/* Top Bar: Call Type, Coins, Hang Up Button, & Isolated Billing Timer */}
        <div className="relative z-20 p-4 pt-[max(1rem,env(safe-area-inset-top))] bg-gradient-to-b from-black/80 via-black/40 to-transparent space-y-2 pointer-events-none">
          <div className="flex items-center justify-between gap-2 pointer-events-auto">
            <span className="px-3 py-1 rounded-full bg-black/70 border border-white/15 text-xs font-bold text-white inline-flex items-center gap-1.5 backdrop-blur-md">
              {session.callType === 'video' ? (
                <Video className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>
                {session.callType === 'video' ? 'Görüntülü Zəng' : 'Səsli Zəng'} ·{' '}
                {session.ratePerMinute} Sikkə/dəq
              </span>
            </span>

            <div className="flex items-center gap-1.5">
              <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-xs font-mono-num font-bold text-amber-300 inline-flex items-center gap-1 backdrop-blur-md">
                <Coins className="w-3.5 h-3.5" />
                <span>{profile.coins}</span>
              </span>
              {session.status !== 'ended' && (
                <button
                  type="button"
                  onClick={handleExplicitHangup}
                  aria-label="Zəngi bitir"
                  className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shadow-lg"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  <span>Bitir</span>
                </button>
              )}
            </div>
          </div>

          {isConnected && (
            <ConnectedCallBillingBar
              callId={session.callId}
              role={session.role}
              peerId={session.peerId}
              peerName={session.peerName}
              callType={session.callType}
              ratePerMinute={session.ratePerMinute}
              userCoins={profile.coins}
              onBillCallMinute={onBillCallMinute}
              onOpenWallet={onOpenWallet}
              onInsufficientBalance={handleInsufficientBalance}
            />
          )}

          {mediaWarning && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/20 backdrop-blur-md px-3 py-1.5 text-[11px] text-rose-200 pointer-events-auto">
              {mediaWarning}
            </div>
          )}
        </div>

        {/* Center Status Card (ONLY when Ringing or Ended) */}
        <div className="relative z-20 flex-1 flex flex-col items-center justify-center px-6 text-center pointer-events-none">
          {session.status === 'ringing' && (
            <div className="rounded-2xl border border-white/15 bg-black/75 backdrop-blur-md px-5 py-4 space-y-2 pointer-events-auto max-w-sm">
              <div className="inline-flex items-center gap-2 text-amber-300 text-sm font-bold">
                <PhoneCall className="w-4 h-4 animate-bounce" />
                <span>
                  {session.role === 'caller'
                    ? 'Zəng edilir... Cavab gözlənilir'
                    : 'Qoşulur...'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Zəng qəbul edildiyi an ilk dəqiqə üçün{' '}
                <strong className="text-amber-300">{session.ratePerMinute} Sikkə</strong>{' '}
                hesablanacaq.
              </p>
            </div>
          )}

          {session.status === 'ended' && (
            <div className="rounded-2xl border border-rose-500/40 bg-black/85 backdrop-blur-md p-5 space-y-3 max-w-sm pointer-events-auto">
              <p className="font-display text-base font-bold text-rose-300">
                Zəng Dayandırıldı
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">
                {session.endedReason || 'Balansınız bitdiyi üçün zəng avtomatik dayandırıldı.'}
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onEndCall();
                    onOpenWallet();
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Sikkə Al / Balans Artır</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEndCall()}
                  className="px-4 py-2 rounded-xl border border-white/15 bg-[#131A2A] text-white text-xs font-semibold cursor-pointer"
                >
                  Bağla
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Controls (Shown during Ringing or Non-Zego fallback) */}
        {!showZegoOneOnOneLayer && session.status !== 'ended' && (
          <div className="relative z-20 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/90 via-black/60 to-transparent">
            <div className="flex items-center justify-center gap-4">
              {isConnected && (
                <>
                  <button
                    type="button"
                    onClick={toggleMic}
                    aria-label={isMicMuted ? 'Mikrofonu aç' : 'Mikrofonu bağla'}
                    className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                      isMicMuted
                        ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                        : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {isMicMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>

                  {session.callType === 'video' && (
                    <>
                      <button
                        type="button"
                        onClick={toggleCamera}
                        aria-label={isCameraOff ? 'Kameranı aç' : 'Kameranı bağla'}
                        className={`w-12 h-12 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                          isCameraOff
                            ? 'border-rose-400/50 bg-rose-500/25 text-rose-200'
                            : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        {isCameraOff ? (
                          <VideoOff className="w-5 h-5" />
                        ) : (
                          <Video className="w-5 h-5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))
                        }
                        aria-label="Kameranı çevir"
                        className="w-12 h-12 rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <SwitchCamera className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={handleExplicitHangup}
                aria-label="Zəngi bitir"
                className="w-14 h-14 rounded-full bg-rose-600 text-white hover:bg-rose-500 flex items-center justify-center shadow-lg shadow-rose-600/35 transition-colors cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
