import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  Coins,
  Crown,
  Gift,
  Mic,
  MicOff,
  Plus,
  Radio,
  Send,
  Users,
} from 'lucide-react';
import { isZegoCloudConfigured } from '../lib/zegocloud';
import type {
  GiftDefinition,
  UserProfile,
  VoiceRoom,
} from '../types/pultok';
import { GiftDrawerSheet } from './GiftDrawerSheet';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';
import { ZegoPrebuiltStage } from './ZegoPrebuiltStage';

interface VoiceRoomScreenProps {
  room: VoiceRoom;
  currentUser: UserProfile;
  giftCatalog?: GiftDefinition[];
  onExit: () => void;
  onSitInSeat: (roomId: string, seatNumber: number) => void;
  onLeaveSeat: (roomId: string) => void;
  onToggleSeatMute: (roomId: string) => void;
  onSendMessage: (roomId: string, text: string) => void;
  onSendGift: (roomId: string, gift: GiftDefinition) => boolean;
  onOpenWallet: () => void;
}

export const VoiceRoomScreen: React.FC<VoiceRoomScreenProps> = ({
  room,
  currentUser,
  giftCatalog,
  onExit,
  onSitInSeat,
  onLeaveSeat,
  onToggleSeatMute,
  onSendMessage,
  onSendGift,
  onOpenWallet,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isSimulatedCam, setIsSimulatedCam] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [zegoFailed, setZegoFailed] = useState(false);
  const [isZegoDockExpanded, setIsZegoDockExpanded] = useState(true);
  const micStreamRef = useRef<MediaStream | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const mySeat = room.seats.find((s) => s.occupantId === currentUser.id) || null;
  const isSeated = Boolean(mySeat);
  const isMicActive = Boolean(mySeat && !mySeat.isMuted);
  const useZegoVoice = isZegoCloudConfigured() && !zegoFailed;

  // Safely manage real browser microphone stream when user sits and unmutes
  useEffect(() => {
    let cancelled = false;

    const stopStream = () => {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
    };

    if (!isMicActive) {
      stopStream();
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          micStreamRef.current = stream;
        })
        .catch(() => {
          // Graceful fallback if mic permission is declined in sandbox
        });
    }

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isMicActive]);

  // Safely manage circular seat camera stream when seated & camera enabled
  useEffect(() => {
    let cancelled = false;

    const stopCam = () => {
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
        camStreamRef.current = null;
      }
      setCameraStream(null);
    };

    if (!isSeated || !isCameraOn) {
      stopCam();
      setIsSimulatedCam(false);
      if (!isSeated && isCameraOn) {
        setIsCameraOn(false);
      }
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'user' } })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          camStreamRef.current = stream;
          setCameraStream(stream);
          setIsSimulatedCam(false);
        })
        .catch(() => {
          if (!cancelled) {
            setCameraStream(null);
            setIsSimulatedCam(true);
          }
        });
    } else {
      setCameraStream(null);
      setIsSimulatedCam(true);
    }

    return () => {
      cancelled = true;
      stopCam();
    };
  }, [isSeated, isCameraOn]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [room.messages.length]);

  const handleToggleSeatCamera = () => {
    if (!isSeated) {
      const firstEmpty = room.seats.find((s) => !s.occupantId);
      if (firstEmpty) {
        onSitInSeat(room.id, firstEmpty.seatNumber);
        setIsCameraOn(true);
      }
      return;
    }
    setIsCameraOn((prev) => !prev);
  };

  const handleSeatClick = (seatNumber: number, occupantId?: string) => {
    if (!occupantId) {
      onSitInSeat(room.id, seatNumber);
      return;
    }
    if (occupantId === currentUser.id) {
      onLeaveSeat(room.id);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(room.id, chatInput.trim());
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#100B24] text-white flex flex-col overflow-hidden">
      {/* Ambient Background Cover (Guaranteed never black) */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={room.coverUrl}
          alt={room.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-30 blur-sm scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#170F2E]/85 via-[#130C26]/85 to-[#0B0816]/95" />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 pt-[max(12px,env(safe-area-inset-top))] px-3.5 pb-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Otaqdan çıx"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-extrabold text-white truncate flex items-center gap-1.5">
              <span>{room.countryFlag}</span>
              <span className="truncate">{room.title}</span>
            </h2>
            <p className="text-[11px] text-amber-200/90 flex items-center gap-2 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3 h-3" />
                {room.participantCount} nəfər
              </span>
              <span>·</span>
              <span>{room.category}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWallet}
          className="min-h-[38px] px-3 rounded-full bg-amber-400/15 border border-amber-400/45 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 tabular-nums"
        >
          <Coins className="w-3.5 h-3.5 text-amber-400" />
          <span>{currentUser.coins}</span>
        </button>
      </header>

      {/* 8 Circular Microphone Seats Grid */}
      <section className="relative z-10 px-3.5 py-4 shrink-0">
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-x-2.5 gap-y-4">
          {room.seats.map((seat) => {
            const isOccupied = Boolean(seat.occupantId);
            const isSelf = seat.occupantId === currentUser.id;
            const isSpeaking = isOccupied && !seat.isMuted;

            return (
              <div key={seat.seatNumber} className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSeatClick(seat.seatNumber, seat.occupantId)}
                  aria-label={
                    isOccupied
                      ? `${seat.occupantName} (${seat.seatNumber}-ci yer)`
                      : `${seat.seatNumber}-ci boş yerə otur`
                  }
                  className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                >
                  {/* Animated Voice Halo when mic is open */}
                  {isSpeaking && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border-2 border-amber-400 animate-voice-ring"
                    />
                  )}

                  {isOccupied ? (
                    <div
                      className={`relative w-full h-full rounded-full p-0.5 ${
                        seat.isHost
                          ? 'bg-gradient-to-tr from-amber-400 via-yellow-300 to-rose-400'
                          : isSelf
                          ? 'bg-gradient-to-tr from-emerald-400 to-amber-300'
                          : 'bg-white/25'
                      }`}
                    >
                      {isSelf && isCameraOn && cameraStream ? (
                        <SeatCircularVideo
                          stream={cameraStream}
                          label={seat.occupantName || 'Sən'}
                        />
                      ) : isSelf && isCameraOn && isSimulatedCam ? (
                        <SimulatedCameraFeed
                          avatarUrl={currentUser.avatarUrl}
                          name={currentUser.fullName}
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
                      {seat.isHost && (
                        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-extrabold flex items-center gap-0.5 shadow">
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
                    <div className="w-full h-full rounded-full border border-dashed border-white/25 bg-white/8 hover:bg-white/15 hover:border-amber-300/60 flex flex-col items-center justify-center transition-colors">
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

        {/* Camera Button directly below the 8 circular seats */}
        <div className="mt-3 flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSeatCamera}
            className={`min-h-[38px] px-4 rounded-full border text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-all shadow ${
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
              Simulyasiya edilmiş kamera aktivdir (Real kamera əsas domen/APK-da açılacaq)
            </p>
          )}
        </div>

        {/* Real Multi-Device ZEGOCLOUD Audio/Video Bridge */}
        {useZegoVoice && (
          <div className="max-w-lg mx-auto mt-3 rounded-2xl border border-white/15 bg-black/45 overflow-hidden">
            <div className="px-3 py-1.5 flex items-center justify-between border-b border-white/10">
              <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1.5">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>ZEGOCLOUD Canlı Səs / Video</span>
              </span>
              <button
                type="button"
                onClick={() => setIsZegoDockExpanded((prev) => !prev)}
                className="text-[11px] font-semibold text-amber-300 cursor-pointer"
              >
                {isZegoDockExpanded ? 'Kiçilt' : 'Göstər'}
              </button>
            </div>
            <div
              className={
                isZegoDockExpanded
                  ? 'h-40 sm:h-44 w-full'
                  : 'h-0 w-full opacity-0 pointer-events-none overflow-hidden'
              }
            >
              <ZegoPrebuiltStage
                mode="voice"
                roomId={room.id}
                userId={currentUser.id}
                userName={currentUser.fullName}
                userAvatarUrl={currentUser.avatarUrl}
                initialMicOn={isMicActive}
                initialCameraOn={false}
                showBottomControls={true}
                onFallback={() => setZegoFailed(true)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Open Live Chat Area */}
      <section className="relative z-10 flex-1 min-h-0 px-3.5 pb-2 flex flex-col max-w-lg w-full mx-auto">
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 no-scrollbar">
          {room.messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl px-3 py-2 text-xs max-w-[92%] ${
                msg.type === 'gift'
                  ? 'bg-gradient-to-r from-amber-500/25 to-rose-500/25 border border-amber-400/40 text-amber-100'
                  : msg.type === 'system'
                  ? 'bg-white/8 text-slate-300'
                  : 'bg-black/35 backdrop-blur-sm border border-white/8 text-white'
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
          {/* Mic Toggle or Sit Prompt */}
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
                const firstEmpty = room.seats.find((s) => !s.occupantId);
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
        recipientName={room.ownerName}
        coins={currentUser.coins}
        gifts={giftCatalog}
        onClose={() => setIsGiftOpen(false)}
        onSendGift={(gift) => onSendGift(room.id, gift)}
        onOpenWallet={() => {
          setIsGiftOpen(false);
          onOpenWallet();
        }}
      />
    </div>
  );
};

const SeatCircularVideo: React.FC<{ stream: MediaStream; label: string }> = ({
  stream,
  label,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      aria-label={label}
      className="w-full h-full rounded-full object-cover scale-x-[-1] border-2 border-[#130C26]"
    />
  );
};
