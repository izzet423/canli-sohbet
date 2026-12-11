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
  Plus,
  Send,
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
  RoomChatMessage,
  UserProfile,
  VoiceRoom,
} from '../types/pultok';
import { GiftDrawerSheet } from './GiftDrawerSheet';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';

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
  onSendMessage: (roomId: string, text: string) => void;
  onSendGift: (roomId: string, gift: GiftDefinition) => boolean;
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
  onRemoteGiftReceived,
  onOpenWallet,
}) => {
  const [chatInput, setChatInput] = useState('');
  const [isGiftOpen, setIsGiftOpen] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [dbRoomMessages, setDbRoomMessages] = useState<RoomChatMessage[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const safeSeats = Array.isArray(room?.seats) ? room.seats : [];
  const mySeat = safeSeats.find((s) => s.occupantId === currentUser.id) || null;
  const isSeated = Boolean(mySeat);
  const isMicActive = Boolean(mySeat && !mySeat.isMuted);

  // Invisible background ZEGOCLOUD audio/video bridge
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

  const onSyncRoomSeatsRef = useRef(onSyncRoomSeats);
  onSyncRoomSeatsRef.current = onSyncRoomSeats;
  const onRemoteGiftReceivedRef = useRef(onRemoteGiftReceived);
  onRemoteGiftReceivedRef.current = onRemoteGiftReceived;
  const seenGiftIdsRef = useRef<Set<string>>(new Set());
  const initialMessagesLoadedRef = useRef(false);

  // Load room_seats and room_messages from Supabase and subscribe to Realtime updates for this room_id
  useEffect(() => {
    seenGiftIdsRef.current = new Set();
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
        if (!m?.id || seenIds.has(m.id)) continue;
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

  const handleSeatClick = (seatNumber: number, occupantId?: string) => {
    if (!occupantId) {
      onSitInSeat(room.id, seatNumber);
      return;
    }
    if (occupantId === currentUser.id) {
      setIsCameraOn(false);
      onToggleSeatCamera?.(room.id, false);
      onLeaveSeat(room.id);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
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

    onSendMessage(room.id, trimmed);
    setChatInput('');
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

  return (
    <div
      onClick={() => {
        if (audioBlocked) unlockRemoteAudio();
      }}
      className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#100B24] text-white flex flex-col overflow-hidden"
    >
      {/* Background audio players for all remote room speakers (never display:none for mobile compatibility) */}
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
              {zegoStatus === 'connected' && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300 font-semibold">Canlı Səs</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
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
            className="min-h-[38px] px-3 rounded-full bg-amber-400/15 border border-amber-400/45 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0 tabular-nums"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>{currentUser.coins}</span>
          </button>
        </div>
      </header>

      {/* 8 Circular Microphone Seats Grid */}
      <section className="relative z-10 px-3.5 py-4 shrink-0">
        <div className="max-w-lg mx-auto grid grid-cols-4 gap-x-2.5 gap-y-4">
          {safeSeats.map((seat) => {
            const isOccupied = Boolean(seat.occupantId);
            const isSelf = seat.occupantId === currentUser.id;
            const isSpeaking = isOccupied && !seat.isMuted;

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
