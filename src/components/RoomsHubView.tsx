import React, { useEffect, useRef, useState } from 'react';
import { Eye, Megaphone, Mic, Plus, Radio, Users, Video } from 'lucide-react';
import type { LiveStreamRoom, VoiceRoom } from '../types/pultok';

interface RoomsHubViewProps {
  voiceRooms: VoiceRoom[];
  liveStreams: LiveStreamRoom[];
  coins: number;
  silverCoins?: number;
  adSenseClientId?: string;
  hideAds?: boolean;
  onJoinVoiceRoom: (roomId: string) => void;
  onJoinLiveStream: (streamId: string) => void;
  onOpenCreateVoiceRoom: () => void;
  onOpenCreateLiveStream: () => void;
  onOpenWallet: () => void;
}

export const RoomsHubView: React.FC<RoomsHubViewProps> = ({
  voiceRooms,
  liveStreams,
  coins,
  silverCoins = 0,
  adSenseClientId = 'ca-pub-7306555788309091',
  hideAds = false,
  onJoinVoiceRoom,
  onJoinLiveStream,
  onOpenCreateVoiceRoom,
  onOpenCreateLiveStream,
  onOpenWallet,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'voice' | 'live'>('voice');
  const safeVoiceRooms = Array.isArray(voiceRooms) ? voiceRooms : [];
  const safeLiveStreams = Array.isArray(liveStreams) ? liveStreams : [];

  return (
    <div className="min-h-[100dvh] w-full bg-[#0B0F19] text-slate-100 pb-24 md:pb-8">
      {/* Sticky Compact Header + 2-Tab Segmented Switch */}
      <header className="sticky top-0 z-20 bg-[#0B0F19]/92 backdrop-blur-lg border-b border-white/10 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-display text-xl font-extrabold text-white tracking-tight">
              Otaqlar
            </h1>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={
                  activeSubTab === 'voice'
                    ? onOpenCreateVoiceRoom
                    : onOpenCreateLiveStream
                }
                className="min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>{activeSubTab === 'voice' ? 'Otaq Yarat' : 'Canlı Aç'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenWallet}
                className="min-h-[38px] px-3 rounded-xl bg-white/8 border border-amber-400/35 text-xs font-bold inline-flex items-center gap-2 cursor-pointer tabular-nums"
              >
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <span>🪙</span>
                  <span>{coins}</span>
                </span>
                <span className="w-px h-3 bg-white/20" />
                <span className="inline-flex items-center gap-1 text-cyan-200">
                  <span>🥈</span>
                  <span>{silverCoins}</span>
                </span>
              </button>
            </div>
          </div>

          {/* 2 Tabs: Səsli Otaqlar & Canlı Yayım */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#131928] border border-white/10">
            <button
              type="button"
              onClick={() => setActiveSubTab('voice')}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeSubTab === 'voice'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>Səsli Otaqlar</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('live')}
              className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeSubTab === 'live'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>Canlı Yayım</span>
            </button>
          </div>
        </div>
      </header>

      {/* Tab Body */}
      <div className="max-w-5xl mx-auto p-4 space-y-4">
        {activeSubTab === 'voice' ? (
          safeVoiceRooms.length === 0 ? (
            <>
              <div className="rounded-2xl border border-white/10 bg-[#131A2A] p-8 text-center space-y-3 max-w-md mx-auto mt-6">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center mx-auto">
                  <Mic className="w-6 h-6" />
                </div>
                <h2 className="font-display text-base font-extrabold text-white">
                  Aktiv səsli otaq yoxdur
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  İlk 10 nəfərlik səsli söhbət otağını yaradın və dostları dəvət edin.
                </p>
                <button
                  type="button"
                  onClick={onOpenCreateVoiceRoom}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Otaq Yarat</span>
                </button>
              </div>
              {!hideAds && <RoomsAdBannerCard clientId={adSenseClientId} slotIndex={0} />}
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {safeVoiceRooms.map((room, index) => {
                const safeSeats = Array.isArray(room?.seats) ? room.seats : [];
                const occupiedSeats = safeSeats.filter((s) => Boolean(s?.occupantId));
                const showAdAfter =
                  !hideAds &&
                  ((safeVoiceRooms.length >= 2 && index === 1) ||
                    (safeVoiceRooms.length === 1 && index === 0) ||
                    (index > 2 && (index + 1) % 6 === 0));
                return (
                  <React.Fragment key={room.id}>
                    <button
                      type="button"
                      onClick={() => onJoinVoiceRoom(room.id)}
                      className="group relative rounded-2xl overflow-hidden border border-white/10 bg-[#131A2A] text-left hover:border-amber-400/50 transition-all cursor-pointer active:scale-[0.99] shadow-lg"
                    >
                      {/* Cover Strip */}
                      <div className="relative h-36 w-full overflow-hidden bg-[#192033]">
                        <img
                          src={room.coverUrl}
                          alt={room.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#131A2A] via-black/35 to-black/20" />

                        {/* Country Flag + Live Audio Indicator */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-md text-xs font-bold text-white inline-flex items-center gap-1.5">
                            <span>{room.countryFlag}</span>
                            <span>{room.countryName}</span>
                          </span>

                          <span className="px-2 py-0.5 rounded-lg bg-black/60 backdrop-blur-md text-xs font-bold text-amber-300 inline-flex items-center gap-1 tabular-nums">
                            <Users className="w-3.5 h-3.5" />
                            <span>{room.participantCount}</span>
                          </span>
                        </div>
                      </div>

                      {/* Card Details */}
                      <div className="p-3.5 -mt-4 relative z-10 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-display text-sm sm:text-base font-bold text-white line-clamp-1">
                            {room.title}
                          </h2>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={room.ownerAvatarUrl}
                              alt={room.ownerName}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded-full object-cover border border-amber-400/50 shrink-0"
                            />
                            <span className="text-xs text-slate-300 truncate">
                              {room.ownerName} · {room.category}
                            </span>
                          </div>

                          {/* Mini Seat Avatars Preview */}
                          <div className="flex items-center -space-x-1.5 shrink-0">
                            {occupiedSeats.slice(0, 3).map((seat) => (
                              <img
                                key={seat.seatNumber}
                                src={seat.occupantAvatarUrl}
                                alt={seat.occupantName || 'İştirakçı'}
                                referrerPolicy="no-referrer"
                                className="w-6 h-6 rounded-full object-cover border border-[#131A2A]"
                              />
                            ))}
                            <span className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold flex items-center justify-center">
                              10
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>

                    {showAdAfter && (
                      <div className="sm:col-span-2 lg:col-span-3">
                        <RoomsAdBannerCard clientId={adSenseClientId} slotIndex={index + 1} />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          )
        ) : safeLiveStreams.length === 0 ? (
          <>
            <div className="rounded-2xl border border-white/10 bg-[#131A2A] p-8 text-center space-y-3 max-w-md mx-auto mt-6">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-300 flex items-center justify-center mx-auto">
                <Video className="w-6 h-6" />
              </div>
              <h2 className="font-display text-base font-extrabold text-white">
                Hazırda canlı yayım yoxdur
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Öz canlı video yayımınızı başladın və izləyicilərlə görüşün.
              </p>
              <button
                type="button"
                onClick={onOpenCreateLiveStream}
                className="min-h-[42px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Radio className="w-4 h-4" />
                <span>Canlı Aç</span>
              </button>
            </div>
            {!hideAds && <RoomsAdBannerCard clientId={adSenseClientId} slotIndex={99} />}
          </>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {safeLiveStreams.map((stream, index) => {
              const showLiveAdAfter =
                !hideAds &&
                ((safeLiveStreams.length >= 2 && index === 1) ||
                  (safeLiveStreams.length === 1 && index === 0) ||
                  (index > 2 && (index + 1) % 8 === 0));
              return (
                <React.Fragment key={stream.id}>
                  <button
                    type="button"
                    onClick={() => onJoinLiveStream(stream.id)}
                    className="group relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/10 bg-[#131A2A] text-left hover:border-rose-400/60 transition-all cursor-pointer active:scale-[0.98] shadow-lg"
                  >
                    <img
                      src={stream.coverUrl}
                      alt={stream.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/35" />

                    {/* Top Live Status + Viewer Count */}
                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold tracking-wide inline-flex items-center gap-1">
                        <Radio className="w-3 h-3" />
                        <span>CANLI</span>
                      </span>

                      <span className="px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-md text-white text-[11px] font-bold inline-flex items-center gap-1 tabular-nums">
                        <Eye className="w-3 h-3 text-slate-200" />
                        <span>{stream.viewerCount}</span>
                      </span>
                    </div>

                    {/* Bottom Stream Info */}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 space-y-1.5">
                      <p className="text-xs sm:text-sm font-bold text-white line-clamp-2 leading-snug">
                        {stream.title}
                      </p>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <img
                          src={stream.hostAvatarUrl}
                          alt={stream.hostName}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded-full object-cover border border-white/40 shrink-0"
                        />
                        <span className="text-[11px] font-medium text-slate-200 truncate">
                          {stream.hostName}
                        </span>
                      </div>
                    </div>
                  </button>

                  {showLiveAdAfter && (
                    <div className="col-span-2 sm:col-span-3 lg:col-span-4">
                      <RoomsAdBannerCard clientId={adSenseClientId} slotIndex={200 + index} />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// Audio-safe display ad banner slot for AdSense / Adsterra between rooms (never interrupts voice audio)
const RoomsAdBannerCard: React.FC<{ clientId: string; slotIndex: number }> = ({
  clientId,
  slotIndex,
}) => {
  const adPushedRef = useRef(false);

  useEffect(() => {
    if (adPushedRef.current) return;
    adPushedRef.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Ignore AdSense / Adsterra blocker errors silently
    }
  }, [slotIndex]);

  return (
    <aside
      aria-label="Sponsorlu Reklam Bölməsi"
      data-ad-placement="pultok-rooms-list-banner"
      className="w-full rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#131A2D] via-[#17122B] to-[#131A2D] p-3.5 space-y-2 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 font-bold">
          <Megaphone className="w-3 h-3" />
          <span>Sponsorlu Tərəfdaş</span>
        </span>
        <span className="text-slate-400 font-semibold">PulTok Reklam · Səssiz Banner</span>
      </div>

      <div className="min-h-[96px] rounded-xl bg-[#0A0E19]/90 border border-white/10 flex items-center justify-center overflow-hidden p-2">
        <ins
          className="adsbygoogle"
          style={{ display: 'block', width: '100%', minHeight: '90px' }}
          data-ad-client={clientId || 'ca-pub-7306555788309091'}
          data-ad-slot="auto"
          data-ad-format="horizontal"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
