import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Lock, Mic, Radio, Video, X } from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { inspectMediaFileForNsfw } from '../lib/security';
import { uploadImageToPultokServer } from '../lib/supabaseSync';

export type RoomCreateMode = 'voice' | 'live';

interface CreateRoomModalProps {
  isOpen: boolean;
  mode: RoomCreateMode;
  onClose: () => void;
  onCreateVoiceRoom: (payload: {
    title: string;
    countryFlag: string;
    countryName: string;
    category: string;
    coverUrl: string;
    isPrivate?: boolean;
    roomPin?: string;
  }) => void;
  onStartLiveStream: (payload: {
    title: string;
    coverUrl: string;
  }) => void;
  onValidateText?: (text: string, contextLabel: string) => boolean;
}

const ROOM_COUNTRIES = [
  { flag: '🇦🇿', name: 'Azərbaycan', cover: ASSETS.roomBakuNight },
  { flag: '🇹🇷', name: 'Türkiyə', cover: ASSETS.roomVipLounge },
  { flag: '🇬🇪', name: 'Gürcüstan', cover: ASSETS.roomRomanticCoast },
  { flag: '🌍', name: 'Qlobal', cover: ASSETS.roomNeonParty },
];

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  mode,
  onClose,
  onCreateVoiceRoom,
  onStartLiveStream,
  onValidateText,
}) => {
  const [roomTitle, setRoomTitle] = useState('Bakı Axşam Söhbəti');
  const [roomCountryIdx, setRoomCountryIdx] = useState(0);
  const [roomCategory, setRoomCategory] = useState('Söhbət');
  const [roomCoverUrl, setRoomCoverUrl] = useState('');
  const [roomPin, setRoomPin] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [liveTitle, setLiveTitle] = useState('Canlı Yayım · Xoş Gəlmisiniz ✨');
  const [errorText, setErrorText] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      setErrorText(check.reason || '18+ və ya uyğunsuz şəkil bloklandı.');
      return;
    }

    setUploadingCover(true);
    setErrorText(null);
    try {
      const url = await uploadImageToPultokServer(file);
      setRoomCoverUrl(url);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Otaq örtüyü yüklənmədi.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleVoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomTitle.trim()) return;
    if (onValidateText && !onValidateText(roomTitle.trim(), 'Səsli otaq adı')) {
      return;
    }
    const cleanPin = roomPin.replace(/\D/g, '').slice(0, 6);
    if (cleanPin.length > 0 && cleanPin.length < 4) {
      setErrorText('Şəxsi kod 4–6 rəqəm olmalıdır (və ya boş buraxın).');
      return;
    }
    const country = ROOM_COUNTRIES[roomCountryIdx] || ROOM_COUNTRIES[0];
    onCreateVoiceRoom({
      title: roomTitle.trim(),
      countryFlag: country.flag,
      countryName: country.name,
      category: roomCategory,
      coverUrl: roomCoverUrl || country.cover,
      isPrivate: cleanPin.length >= 4,
      roomPin: cleanPin.length >= 4 ? cleanPin : undefined,
    });
    setRoomPin('');
    onClose();
  };

  const handleLiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveTitle.trim()) return;
    if (onValidateText && !onValidateText(liveTitle.trim(), 'Canlı yayım başlığı')) {
      return;
    }
    onStartLiveStream({
      title: liveTitle.trim(),
      coverUrl: ASSETS.coverBaku,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#0F0B1E] border border-white/15 shadow-2xl overflow-hidden text-white">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {mode === 'voice' ? (
              <Mic className="w-5 h-5 text-violet-400" />
            ) : (
              <Video className="w-5 h-5 text-rose-400" />
            )}
            <h2 className="text-sm sm:text-base font-extrabold">
              {mode === 'voice' ? 'Səsli Otaq Aç' : 'Canlı Yayım Aç'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorText && (
          <div
            role="alert"
            className="mx-5 mt-4 rounded-xl border border-rose-500/40 bg-rose-950/70 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {errorText}
          </div>
        )}

        {mode === 'voice' ? (
          <form onSubmit={handleVoiceSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Otağın Adı
              </label>
              <input
                type="text"
                required
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Məs: Bakı Gecə Söhbəti"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white focus:border-violet-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Ölkə &amp; Tema
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_COUNTRIES.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setRoomCountryIdx(idx)}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                      roomCountryIdx === idx
                        ? 'border-violet-400 bg-violet-600/25 text-violet-200'
                        : 'border-white/10 bg-black/40 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="text-base">{c.flag}</span>
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Otaq Örtüyü (İstəyə bağlı)
              </label>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/50 px-3.5 text-xs font-bold text-slate-200 flex items-center justify-center gap-2 cursor-pointer hover:border-violet-400 transition"
              >
                {uploadingCover ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>Yüklənir...</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-4 h-4 text-violet-400" />
                    <span>
                      {roomCoverUrl
                        ? 'Örtük Şəkli Seçildi (Dəyiş)'
                        : 'Qalereyadan Örtük Şəkli Yüklə'}
                    </span>
                  </>
                )}
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Kateqoriya
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Söhbət', 'Musiqi', 'Oyun'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRoomCategory(cat)}
                    className={`min-h-[44px] rounded-xl border text-xs font-bold cursor-pointer transition ${
                      roomCategory === cat
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-black/40 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="pultok-room-pin-input"
                className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mb-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Şəxsi kod qoy (4–6 rəqəm)</span>
                <span className="text-[11px] font-medium text-slate-500">
                  (İstəyə bağlı)
                </span>
              </label>
              <input
                id="pultok-room-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={6}
                value={roomPin}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setRoomPin(digits);
                  if (errorText) setErrorText(null);
                }}
                placeholder="Məs: 1234"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white tracking-[0.25em] placeholder:tracking-normal focus:border-amber-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer shadow-xl"
            >
              <Mic className="w-5 h-5" />
              <span>Səsli Otağı Başlat</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleLiveSubmit} className="p-5 space-y-4">
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center gap-3">
              <Radio className="w-5 h-5 text-rose-400 shrink-0 animate-pulse" />
              <p className="text-xs text-rose-200">
                Canlı video yayımı birbaşa ön kameranız və mikrofonunuzla açılacaq.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Yayım Başlığı
              </label>
              <input
                type="text"
                required
                value={liveTitle}
                onChange={(e) => setLiveTitle(e.target.value)}
                placeholder="Canlı yayımınız üçün başlıq yazın..."
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white focus:border-rose-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer shadow-xl"
            >
              <Video className="w-5 h-5" />
              <span>Canlı Yayıma Başla</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
