import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Gamepad2,
  Lock,
  Plus,
  Radio,
  Unlock,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  ROOM_CREATE_CATEGORIES,
  ROOM_LOBBY_FILTERS,
  ROOM_THEME_LIST,
  getRoomTheme,
  matchesRoomCategoryFilter,
  type RoomCategoryFilterKey,
} from '../lib/roomThemes';
import type {
  GiftDefinition,
  GiftLogItem,
  GiftType,
  LiveRoom,
  RoomThemeId,
  UserProfile,
  ZegoCloudConfig,
} from '../types/pultok';
import { RoomInteriorView } from './RoomInteriorView';

const LiveStreamModal = lazy(() =>
  import('./LiveStreamModal').then((m) => ({ default: m.LiveStreamModal }))
);

interface RoomsViewProps {
  profile: UserProfile;
  isAdmin?: boolean;
  rooms: LiveRoom[];
  platformUsers?: UserProfile[];
  giftLogs?: GiftLogItem[];
  zegoConfig: ZegoCloudConfig;
  pendingLiveRoomId?: string | null;
  onClearPendingLiveRoom?: () => void;
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
  onEnterRoom?: (roomId: string) => boolean;
  onCreateRoom: (payload: {
    title: string;
    category: string;
    themeId?: RoomThemeId;
    entryPrice?: number;
    seatsLocked?: boolean;
  }) => string;
  onStartLiveBroadcast: () => string;
  onEndLiveBroadcast?: (roomId: string) => void;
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
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const EqualizerWave: React.FC<{ bars?: number; className?: string }> = ({
  bars = 5,
  className = '',
}) => (
  <span
    aria-hidden="true"
    className={`inline-flex items-end gap-[3px] h-4 ${className}`}
  >
    {Array.from({ length: bars }, (_, idx) => (
      <span
        key={idx}
        style={{
          animationDelay: `${idx * 0.14}s`,
          animationDuration: `${0.75 + (idx % 3) * 0.18}s`,
        }}
        className="w-[3px] h-full rounded-full bg-gradient-to-t from-amber-500 to-emerald-300 animate-eq-bar"
      />
    ))}
  </span>
);

export const RoomsView: React.FC<RoomsViewProps> = ({
  profile,
  isAdmin = false,
  rooms,
  platformUsers = [],
  giftLogs = [],
  zegoConfig,
  pendingLiveRoomId,
  onClearPendingLiveRoom,
  giftSoundEnabled,
  onToggleGiftSound,
  onEnterRoom,
  onCreateRoom,
  onStartLiveBroadcast,
  onEndLiveBroadcast,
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
  onNotify,
}) => {
  const [activeRoomId, setActiveRoomId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('pultok_active_room_id');
    }
    return null;
  });

  useEffect(() => {
    if (activeRoomId) {
      sessionStorage.setItem('pultok_active_room_id', activeRoomId);
    } else {
      sessionStorage.removeItem('pultok_active_room_id');
    }
  }, [activeRoomId]);
  const startingRef = useRef(false);
  const [lobbyFilter, setLobbyFilter] = useState<RoomCategoryFilterKey>('all');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoomTitle, setNewRoomTitle] = useState('');
  const [newRoomCategory, setNewRoomCategory] = useState<string>(ROOM_CREATE_CATEGORIES[1]);
  const [newRoomThemeId, setNewRoomThemeId] = useState<RoomThemeId>('royal_palace');
  const [newRoomEntryPrice, setNewRoomEntryPrice] = useState<number>(0);
  const [newRoomSeatsLocked, setNewRoomSeatsLocked] = useState<boolean>(false);
  const [brokenBgRoomIds, setBrokenBgRoomIds] = useState<Record<string, boolean>>({});

  const visibleRooms = useMemo(
    () => rooms.filter((r) => r.isActive !== false),
    [rooms]
  );

  const filteredLobbyRooms = useMemo(
    () => visibleRooms.filter((r) => matchesRoomCategoryFilter(r, lobbyFilter)),
    [visibleRooms, lobbyFilter]
  );

  const activeRoom = visibleRooms.find((r) => r.id === activeRoomId) || null;

  useEffect(() => {
    if (pendingLiveRoomId) {
      setActiveRoomId(pendingLiveRoomId);
      onClearPendingLiveRoom?.();
    }
  }, [pendingLiveRoomId, onClearPendingLiveRoom]);

  const handleEnterSelectedRoom = (room: LiveRoom) => {
    const allowed = onEnterRoom ? onEnterRoom(room.id) : true;
    if (!allowed) return;
    setActiveRoomId(room.id);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomTitle.trim()) {
      onNotify('Otaq adını daxil edin.', 'error');
      return;
    }
    const createdId = onCreateRoom({
      title: newRoomTitle.trim(),
      category: newRoomCategory,
      themeId: newRoomThemeId,
      entryPrice: Math.max(0, Number(newRoomEntryPrice) || 0),
      seatsLocked: newRoomSeatsLocked,
    });
    setNewRoomTitle('');
    setNewRoomEntryPrice(0);
    setNewRoomSeatsLocked(false);
    setIsCreateModalOpen(false);
    if (createdId) {
      setActiveRoomId(createdId);
    }
  };

  // ==========================================
  // ACTIVE ROOM VIEW: Video Broadcast OR All-New 2026 3D VIP Room Interior
  // ==========================================
  if (activeRoom) {
    if (activeRoom.roomType === 'video' || activeRoom.isLiveVideoBroadcast) {
      return (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-black flex items-center justify-center text-white text-sm font-semibold">
              Canlı yayım otağı açılır...
            </div>
          }
        >
          <LiveStreamModal
            room={activeRoom}
            profile={profile}
            giftLogs={giftLogs}
            zegoConfig={zegoConfig}
            giftSoundEnabled={giftSoundEnabled}
            onToggleGiftSound={onToggleGiftSound}
            onSendRoomMessage={(rId, text) => onSendRoomMessage(rId, text, 'chat')}
            onSendRoomGift={onSendRoomGift}
            onPreviewGift={onPreviewGift}
            onOpenUserProfile={onOpenUserProfile}
            onNotify={onNotify}
            onClose={(endedByHost) => {
              const roomIdToEnd = activeRoom.id;
              setActiveRoomId(null);
              if (endedByHost) {
                onEndLiveBroadcast?.(roomIdToEnd);
              }
            }}
          />
        </Suspense>
      );
    }

    return (
      <RoomInteriorView
        room={activeRoom}
        profile={profile}
        platformUsers={platformUsers}
        giftLogs={giftLogs}
        zegoConfig={zegoConfig}
        isAdmin={isAdmin}
        giftSoundEnabled={giftSoundEnabled}
        onToggleGiftSound={onToggleGiftSound}
        onExitRoom={() => setActiveRoomId(null)}
        onCloseRoom={(roomIdToClose) => {
          setActiveRoomId(null);
          onEndLiveBroadcast?.(roomIdToClose);
        }}
        onJoinLeaveSeat={onJoinLeaveSeat}
        onToggleSeatMute={onToggleSeatMute}
        onToggleSeatLock={onToggleSeatLock}
        onToggleRoomSeatCount={onToggleRoomSeatCount}
        onToggleRoomPkBattle={onToggleRoomPkBattle}
        onUpdateRoomEntryPrice={onUpdateRoomEntryPrice}
        onUpdateRoomTheme={onUpdateRoomTheme}
        onUpdateRoomMusic={onUpdateRoomMusic}
        onSendRoomMessage={onSendRoomMessage}
        onSendRoomGift={onSendRoomGift}
        onPreviewGift={onPreviewGift}
        onOpenGamesHub={onOpenGamesHub}
        onOpenUserProfile={onOpenUserProfile}
        onNotify={onNotify}
      />
    );
  }

  // ==========================================
  // LUXURY ROOM LOBBY
  // ==========================================
  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-3xl border border-amber-400/20 bg-gradient-to-r from-[#12192B] via-[#151D33] to-[#12192B] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-amber-400 shrink-0" />
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
              VIP Səsli &amp; Canlı Otaqlar
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-300">
            3D Qızıl Qanadlı Kral Taxtına qoşulun, 8 VIP mikrofon kürsüsündə söhbət edin, lüks hədiyyələr və Bəxt Çarxı ilə əylənin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              if (startingRef.current) return;
              startingRef.current = true;
              const createdLiveId = onStartLiveBroadcast();
              if (createdLiveId) {
                setActiveRoomId(createdLiveId);
              }
              window.setTimeout(() => {
                startingRef.current = false;
              }, 2000);
            }}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 via-rose-500 to-pink-500 text-white text-xs sm:text-sm font-bold hover:brightness-110 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-rose-500/25 shrink-0 whitespace-nowrap"
          >
            <Video className="w-4 h-4" />
            <span>Canlı Yayım Aç</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs sm:text-sm font-extrabold hover:brightness-105 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20 shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Yeni VIP Otaq</span>
          </button>

          {onOpenGamesHub && (
            <button
              type="button"
              onClick={onOpenGamesHub}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-xs sm:text-sm font-bold hover:bg-emerald-500/25 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Oyunlar Mərkəzi</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Strip */}
      <div
        role="tablist"
        aria-label="Otaq kateqoriyaları"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {ROOM_LOBBY_FILTERS.map((cat) => {
          const isSelected = lobbyFilter === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setLobbyFilter(cat.key)}
              className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isSelected
                  ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'border-white/10 bg-[#131A2A] text-slate-300 hover:border-amber-400/40 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Luxury Room Cards Grid */}
      {filteredLobbyRooms.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-amber-400/25 bg-[#12192B] p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-white">
            Bu kateqoriyada hazırda aktiv otaq yoxdur.
          </p>
          <p className="text-xs text-slate-400">
            İlk lüks otağı öz seçdiyiniz fon və qayda ilə indi aça bilərsiniz.
          </p>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold hover:bg-amber-300 cursor-pointer"
          >
            + Yeni VIP Otaq Yarat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLobbyRooms.map((room) => {
            const theme = getRoomTheme(room);
            const seatedMembers = room.seats.filter((s) => Boolean(s.occupantId));
            const entryCoins = room.entryPrice || 0;
            const isVideoRoom = room.roomType === 'video' || Boolean(room.isLiveVideoBroadcast);
            const bgBroken = brokenBgRoomIds[room.id];

            return (
              <article
                key={room.id}
                onClick={() => handleEnterSelectedRoom(room)}
                className="group relative rounded-3xl overflow-hidden border border-white/15 hover:border-amber-400/60 bg-[#0D1322] min-h-[290px] flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 shadow-[0_14px_45px_rgba(0,0,0,0.45)] cursor-pointer min-w-0"
              >
                <div className="absolute inset-0 pointer-events-none select-none">
                  {!bgBroken ? (
                    <img
                      src={theme.imageUrl}
                      alt={theme.label}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenBgRoomIds((prev) => ({ ...prev, [room.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className={`w-full h-full bg-gradient-to-br ${theme.fallbackGradient}`} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#080D1A]/75 to-black/30" />
                </div>

                <div className="relative z-10 p-4 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-md border border-amber-400/40 text-[11px] font-bold text-amber-200">
                    {isVideoRoom ? (
                      <Video className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    ) : (
                      <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    )}
                    <span>{isVideoRoom ? 'CANLI YAYIM' : 'CANLI / VIP OTAQ'}</span>
                  </div>

                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-md border border-white/15">
                    <EqualizerWave bars={4} />
                    <span className="font-mono-num text-[11px] font-semibold text-emerald-300 inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {room.participantCount}
                    </span>
                  </div>
                </div>

                <div className="relative z-10 p-4 pt-6 space-y-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenUserProfile?.({
                          id: room.ownerId,
                          fullName: room.ownerName,
                          username: room.ownerUsername,
                          avatarUrl: room.ownerAvatarUrl,
                        });
                      }}
                      title={`${room.ownerName} profilinə bax`}
                      className="relative w-12 h-12 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-yellow-200 to-emerald-400 shrink-0 shadow-[0_0_18px_rgba(251,191,36,0.45)] hover:scale-105 transition-transform cursor-pointer"
                    >
                      <img
                        src={room.ownerAvatarUrl || profile.avatarUrl}
                        alt={room.ownerName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full rounded-full object-cover border border-[#070B14]"
                      />
                      <span className="absolute -top-1.5 -right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                        <Crown className="w-2.5 h-2.5" />
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-base font-bold text-white truncate">
                        {room.title}
                      </h2>
                      <p className="text-xs text-slate-200/90 truncate">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenUserProfile?.({
                              id: room.ownerId,
                              fullName: room.ownerName,
                              username: room.ownerUsername,
                              avatarUrl: room.ownerAvatarUrl,
                            });
                          }}
                          className="hover:text-amber-300 font-semibold cursor-pointer transition-colors"
                        >
                          {room.ownerName}
                        </button>{' '}
                        · {room.category} · {theme.shortLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center -space-x-2 min-w-0">
                      {seatedMembers.slice(0, 4).map((seat) => (
                        <img
                          key={seat.seatNumber}
                          src={seat.occupantAvatarUrl || profile.avatarUrl}
                          alt={seat.occupantName || 'İştirakçı'}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border-2 border-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.4)]"
                        />
                      ))}
                      <span className="pl-3 text-[11px] font-medium text-slate-200 truncate">
                        {seatedMembers.length}/8 kürsü
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-semibold shrink-0">
                      {room.seatsLocked && (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Lock className="w-3 h-3" />
                        </span>
                      )}
                      <span className={entryCoins > 0 ? 'text-amber-300 font-mono-num' : 'text-emerald-300'}>
                        {entryCoins > 0 ? `${entryCoins} Sikkə` : 'Pulsuz'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEnterSelectedRoom(room);
                    }}
                    className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      isVideoRoom
                        ? 'bg-gradient-to-r from-rose-600 to-pink-500 text-white hover:brightness-110'
                        : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 hover:brightness-105 shadow-md shadow-amber-500/20'
                    }`}
                  >
                    {isVideoRoom ? (
                      <>
                        <Video className="w-4 h-4" />
                        <span>{entryCoins > 0 ? `Canlı İzlə (${entryCoins} Sikkə)` : 'Canlı İzlə'}</span>
                      </>
                    ) : (
                      <>
                        <Radio className="w-4 h-4" />
                        <span>{entryCoins > 0 ? `VIP Otağa Gir (${entryCoins} Sikkə)` : 'VIP Otağa Qoşul'}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Luxury Create VIP Room Modal */}
      {isCreateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Yeni VIP Otaq Yarat"
        >
          <div className="w-full max-w-lg rounded-3xl border border-amber-400/35 bg-[#111829] overflow-hidden shadow-2xl my-auto">
            <div className="px-5 py-4 border-b border-white/10 bg-[#090D16] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <h2 className="font-display text-lg font-bold text-white">
                  Yeni Lüks VIP Otaq Yarat
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Bağla"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Otağın Adı
                </label>
                <input
                  type="text"
                  required
                  value={newRoomTitle}
                  onChange={(e) => setNewRoomTitle(e.target.value)}
                  placeholder="Məs: Gecə Bakısı · VIP Məclis"
                  className="w-full rounded-xl border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Kateqoriya
                </label>
                <div className="flex flex-wrap gap-2">
                  {ROOM_CREATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewRoomCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        newRoomCategory === cat
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-white/10 bg-[#090D16] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Canlı Səhnə Teması (4 Lüks Seçim)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ROOM_THEME_LIST.map((t) => {
                    const selected = newRoomThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setNewRoomThemeId(t.id)}
                        className={`relative rounded-xl overflow-hidden border h-16 text-left p-2 flex flex-col justify-end cursor-pointer transition-all ${
                          selected
                            ? 'border-amber-400 ring-2 ring-amber-400/50'
                            : 'border-white/15 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={t.imageUrl}
                          alt={t.label}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                        <span className="relative z-10 text-[11px] font-bold text-white truncate">
                          {t.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Giriş Sikkəsi (0 = Pulsuz)
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[0, 20, 50].map((price) => (
                      <button
                        key={price}
                        type="button"
                        onClick={() => setNewRoomEntryPrice(price)}
                        className={`flex-1 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                          newRoomEntryPrice === price
                            ? 'border-amber-400 bg-amber-400 text-slate-950'
                            : 'border-white/10 bg-[#090D16] text-slate-300'
                        }`}
                      >
                        {price === 0 ? 'Pulsuz' : `${price}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Oturacaq Kilidi (8 Yer)
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewRoomSeatsLocked((v) => !v)}
                    className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      newRoomSeatsLocked
                        ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                        : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    {newRoomSeatsLocked ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Kilidli (Dəvətli)</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Hamıya Açıq</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/5 cursor-pointer"
                >
                  Ləğv et
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold hover:brightness-105 cursor-pointer"
                >
                  VIP Otağı Aç
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
