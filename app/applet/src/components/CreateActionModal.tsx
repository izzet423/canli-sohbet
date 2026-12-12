import React, { useState } from 'react';
import {
  ArrowLeft,
  Film,
  ImagePlus,
  Loader2,
  Mic,
  Music2,
  Radio,
  Upload,
  Video,
  X,
  Sparkles,
  Camera,
  Sliders,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import { inspectMediaFileForNsfw } from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import { uploadMediaToSupabaseStorage } from '../lib/supabaseSync';

export type CreateModalStep = 'menu' | 'post' | 'voice' | 'live';

interface CreateActionModalProps {
  isOpen: boolean;
  initialStep?: CreateModalStep;
  onClose: () => void;
  onCreatePost: (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    audioTitle: string;
  }) => void;
  onCreateVoiceRoom: (payload: {
    title: string;
    countryFlag: string;
    countryName: string;
    category: string;
    coverUrl: string;
  }) => void;
  onStartLiveStream: (payload: {
    title: string;
    coverUrl: string;
  }) => void;
  onValidateText?: (text: string, contextLabel: string) => boolean;
  onError?: (message: string) => void;
}

const POST_PRESET_MEDIA = [
  { label: 'Bakı Gecəsi', url: ASSETS.feedNightDrive, type: 'image' as const },
  { label: 'Musiqi Səhnəsi', url: ASSETS.feedMusicStage, type: 'image' as const },
  { label: 'Studio VIP', url: ASSETS.postStream, type: 'image' as const },
  { label: 'Gaming', url: ASSETS.postGaming, type: 'image' as const },
];

const COLOR_FILTERS = [
  { id: 'normal', name: 'Normal', filterClass: '' },
  { id: 'vivid', name: 'Canlı (Vivid)', filterClass: 'contrast-125 saturate-150' },
  { id: 'cinematic', name: 'Kino (Cinematic)', filterClass: 'sepia-[0.25] contrast-110 brightness-95' },
  { id: 'retro', name: 'Retro 90s', filterClass: 'grayscale-[0.3] contrast-125 sepia-[0.35]' },
  { id: 'cyber', name: 'Kiber Neon', filterClass: 'hue-rotate-30 saturate-200 contrast-110' },
];

const ROOM_COUNTRIES = [
  { flag: '🇦🇿', name: 'Azərbaycan', cover: ASSETS.roomBakuNight },
  { flag: '🇹🇷', name: 'Türkiyə', cover: ASSETS.roomVipLounge },
  { flag: '🇬🇪', name: 'Gürcüstan', cover: ASSETS.roomRomanticCoast },
  { flag: '🌍', name: 'Qlobal', cover: ASSETS.roomNeonParty },
];

export const CreateActionModal: React.FC<CreateActionModalProps> = ({
  isOpen,
  initialStep = 'menu',
  onClose,
  onCreatePost,
  onCreateVoiceRoom,
  onStartLiveStream,
  onValidateText,
  onError,
}) => {
  const [step, setStep] = useState<CreateModalStep>(initialStep);

  // 2026 Creator Studio Post state
  const [postCaption, setPostCaption] = useState('');
  const [postAudio, setPostAudio] = useState('Orijinal Səs · PulTok VIP 2026');
  const [postMediaType, setPostMediaType] = useState<'image' | 'video'>('image');
  const [postMediaUrl, setPostMediaUrl] = useState(ASSETS.feedNightDrive);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFilter, setSelectedFilter] = useState(COLOR_FILTERS[0].id);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1'>('9:16');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Voice Room form
  const [roomTitle, setRoomTitle] = useState('Bakı Axşam Söhbəti');
  const [roomCountryIdx, setRoomCountryIdx] = useState(0);
  const [roomCategory, setRoomCategory] = useState('Söhbət');

  // Live Stream form
  const [liveTitle, setLiveTitle] = useState('Canlı Yayım · Xoş Gəlmisiniz ✨');

  React.useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      setUploadError(null);
      setIsUploading(false);
    }
  }, [isOpen, initialStep]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      const msg = check.reason || '18+ və ya uyğunsuz fayl bloklandı.';
      setUploadError(msg);
      onError?.(msg);
      return;
    }

    const isVideo = file.type.startsWith('video/');
    const previewUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setUploadError(null);
    setPostMediaType(isVideo ? 'video' : 'image');
    setPostMediaUrl(previewUrl);
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postCaption.trim() || isUploading) return;

    if (onValidateText) {
      if (!onValidateText(postCaption.trim(), 'Paylaşım açıqlaması')) return;
      if (postAudio.trim() && !onValidateText(postAudio.trim(), 'Musiqi adı')) return;
    }

    let finalMediaUrl = postMediaUrl;
    if (selectedFile) {
      const nsfwCheck = await inspectMediaFileForNsfw(selectedFile);
      if (!nsfwCheck.safe) {
        const msg = nsfwCheck.reason || '18+ məzmunlu fayl bloklandı.';
        setUploadError(msg);
        onError?.(msg);
        return;
      }
      if (!isSupabaseConfigured) {
        const msg = 'Media yükləmək üçün Supabase bağlantısı aktiv olmalıdır.';
        setUploadError(msg);
        onError?.(msg);
        return;
      }
      setIsUploading(true);
      setUploadError(null);
      try {
        finalMediaUrl = await uploadMediaToSupabaseStorage(selectedFile, 'posts');
      } catch (err) {
        setIsUploading(false);
        const msg =
          err instanceof Error
            ? err.message
            : 'Fayl Supabase Storage-ə yüklənmədi.';
        setUploadError(msg);
        onError?.(msg);
        return;
      }
      setIsUploading(false);
    }

    onCreatePost({
      caption: postCaption.trim(),
      mediaType: postMediaType,
      mediaUrl: finalMediaUrl,
      audioTitle: postAudio.trim() || 'Orijinal Səs · PulTok 2026',
    });
    setPostCaption('');
    setSelectedFile(null);
    setPostMediaType('image');
    setPostMediaUrl(ASSETS.feedNightDrive);
    onClose();
  };

  const handleVoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = roomTitle.trim() || 'Yeni Səsli Otaq';
    if (onValidateText && !onValidateText(title, 'Otaq adı')) return;
    const country = ROOM_COUNTRIES[roomCountryIdx] || ROOM_COUNTRIES[0];
    onCreateVoiceRoom({
      title,
      countryFlag: country.flag,
      countryName: country.name,
      category: roomCategory,
      coverUrl: country.cover,
    });
    onClose();
  };

  const handleLiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = liveTitle.trim() || 'Canlı Yayım';
    if (onValidateText && !onValidateText(title, 'Canlı yayım başlığı')) return;
    onStartLiveStream({
      title,
      coverUrl: ASSETS.coverBaku,
    });
    onClose();
  };

  const activeColorFilterClass =
    COLOR_FILTERS.find((f) => f.id === selectedFilter)?.filterClass || '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-xl rounded-t-3xl md:rounded-3xl bg-[#0B0F19] border-t md:border border-purple-500/30 p-5 pb-[max(24px,env(safe-area-inset-bottom))] space-y-5 animate-sheet-up shadow-2xl max-h-[92vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-purple-500/20 pb-3">
          <div className="flex items-center gap-2.5">
            {step !== 'menu' && (
              <button
                type="button"
                onClick={() => setStep('menu')}
                aria-label="Geri"
                className="w-9 h-9 rounded-xl bg-white/10 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <h2 className="font-display text-base sm:text-lg font-black text-white">
                {step === 'menu'
                  ? 'PulTok Creator Studio 2026'
                  : step === 'post'
                  ? '✨ Yeni Video / Post Yarat'
                  : step === 'voice'
                  ? '🎙️ Səsli Otaq (8 Yer)'
                  : '🔴 Canlı Yayım Mərkəzi'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-9 h-9 rounded-xl bg-white/5 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 0: Menu */}
        {step === 'menu' && (
          <div className="space-y-3.5 py-2">
            <button
              type="button"
              onClick={() => setStep('post')}
              className="w-full min-h-[76px] rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-500/15 via-purple-600/10 to-transparent hover:border-amber-400 p-4 flex items-center gap-4 text-left transition-all cursor-pointer group shadow-lg"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-110 transition duration-300">
                <Film className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-black text-white">Video / Post Paylaş</p>
                  <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-full">2026 PRO</span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  TikTok/Instagram üslubunda qalereya seçimi, canlı rəng filtrləri və musiqi ilə paylaş
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStep('voice')}
              className="w-full min-h-[76px] rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-600/15 via-indigo-600/10 to-transparent hover:border-violet-400 p-4 flex items-center gap-4 text-left transition-all cursor-pointer group shadow-lg"
            >
              <div className="w-12 h-12 rounded-2xl bg-violet-500/20 border border-violet-400/40 text-violet-300 flex items-center justify-center shrink-0 group-hover:scale-110 transition duration-300">
                <Mic className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-white">Səsli Otaq Aç (8 Yer)</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Lüks neon temalar, musiqi pleyeri və PK yarış dəstəkli səsli otaq qur
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStep('live')}
              className="w-full min-h-[76px] rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-600/15 via-pink-600/10 to-transparent hover:border-rose-400 p-4 flex items-center gap-4 text-left transition-all cursor-pointer group shadow-lg"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0 group-hover:scale-110 transition duration-300">
                <Video className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-white">Canlı Yayım Başlat</p>
                <p className="text-xs text-slate-300 mt-0.5">
                  HD video axını, ön/arxa kamera çevirmə, AR gözəllik filtrləri və PK döyüşü aç
                </p>
              </div>
            </button>
          </div>
        )}

        {/* Step 1: 2026 Creator Studio Post Creator */}
        {step === 'post' && (
          <form onSubmit={handlePostSubmit} className="space-y-4">
            {/* Live Preview & Media Picker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative rounded-2xl overflow-hidden bg-black border border-purple-500/30 aspect-[9/16] max-h-[320px] flex items-center justify-center shadow-xl">
                {postMediaType === 'video' ? (
                  <video
                    src={postMediaUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className={`w-full h-full object-cover transition duration-300 ${activeColorFilterClass}`}
                  />
                ) : (
                  <img
                    src={postMediaUrl}
                    alt="Önizləmə"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition duration-300 ${activeColorFilterClass}`}
                  />
                )}
                <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-amber-300 border border-amber-400/30 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" />
                  <span>2026 Studio Preview</span>
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-purple-200">
                    Fayl / Şəkil / Video Seçimi
                  </label>
                  <label className="w-full min-h-[50px] px-4 rounded-xl border border-dashed border-amber-400/50 bg-amber-400/10 text-amber-300 text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:bg-amber-400/20 transition">
                    <Upload className="w-4 h-4" />
                    <span>Cihazdan Yüklə (Video / Foto)</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-300">Hazır Şablonlar</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {POST_PRESET_MEDIA.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setSelectedFile(null);
                          setUploadError(null);
                          setPostMediaType(item.type);
                          setPostMediaUrl(item.url);
                        }}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border cursor-pointer truncate transition ${
                          postMediaUrl === item.url && !selectedFile
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow-md'
                            : 'border-white/10 bg-slate-900/80 text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-purple-400" />
                    <span>Canlı Rəng Filtrləri</span>
                  </p>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {COLOR_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFilter(f.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 border transition ${
                          selectedFilter === f.id
                            ? 'border-purple-400 bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
                            : 'border-white/10 bg-slate-900/80 text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 font-semibold"
              >
                {uploadError}
              </div>
            )}

            {/* Caption & Audio */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-purple-200 mb-1">
                  Paylaşım Açıqlaması (Caption)
                </label>
                <textarea
                  rows={3}
                  required
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  placeholder="Videonuza və ya şəklinizə maraqlı açıqlama yazın... #pultok #vip"
                  className="w-full rounded-xl border border-purple-500/30 bg-black/50 p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none transition shadow-inner"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-purple-200 mb-1">
                  Musiqi / Səs Audio Adı
                </label>
                <div className="relative">
                  <Music2 className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={postAudio}
                    onChange={(e) => setPostAudio(e.target.value)}
                    placeholder="Orijinal Səs · PulTok VIP"
                    className="w-full min-h-[46px] rounded-xl border border-purple-500/30 bg-black/50 pl-10 pr-3.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none transition"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isUploading}
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 disabled:opacity-60 text-slate-950 text-sm font-black flex items-center justify-center gap-2.5 cursor-pointer shadow-xl shadow-amber-500/35 hover:scale-[1.01] active:scale-[0.99] transition"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Supabase Storage-ə Yüklənir...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-5 h-5" />
                  <span>Paylaşımı Dərc Et (Publish)</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Step 2: Voice Room */}
        {step === 'voice' && (
          <form onSubmit={handleVoiceSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Otağın Adı
              </label>
              <input
                type="text"
                required
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Məs: Bakı Gecə Söhbəti"
                className="w-full min-h-[46px] rounded-xl border border-purple-500/30 bg-black/50 px-3.5 text-sm text-white focus:border-violet-400 focus:outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Ölkə & Lüks Tema
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_COUNTRIES.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setRoomCountryIdx(idx)}
                    className={`min-h-[46px] px-3.5 rounded-xl border text-xs font-bold flex items-center gap-2.5 cursor-pointer transition ${
                      roomCountryIdx === idx
                        ? 'border-violet-400 bg-violet-600/25 text-violet-200 shadow-lg'
                        : 'border-white/10 bg-black/40 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <span className="text-lg">{c.flag}</span>
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Kateqoriya
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Söhbət', 'Musiqi', 'Oyun'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRoomCategory(cat)}
                    className={`min-h-[44px] rounded-xl border text-xs font-black cursor-pointer transition ${
                      roomCategory === cat
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow-lg'
                        : 'border-white/10 bg-black/40 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-600 text-white text-sm font-black flex items-center justify-center gap-2.5 cursor-pointer shadow-xl shadow-violet-600/30 hover:scale-[1.01] transition"
            >
              <Mic className="w-5 h-5" />
              <span>Səsli Otağı İndi Başlat (8 Yer)</span>
            </button>
          </form>
        )}

        {/* Step 3: Live Stream */}
        {step === 'live' && (
          <form onSubmit={handleLiveSubmit} className="space-y-4">
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <div className="text-xs text-rose-200 leading-relaxed font-semibold">
                Canlı video yayımı birbaşa ön kameranız və mikrofonunuzla açılacaq. 6-9 nəfərlik şəbəkə oturacaqları və PK yarışları aktivdir!
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-purple-200 mb-1">
                Yayım Başlığı
              </label>
              <input
                type="text"
                required
                value={liveTitle}
                onChange={(e) => setLiveTitle(e.target.value)}
                placeholder="Canlı yayımınız üçün başlıq yazın..."
                className="w-full min-h-[46px] rounded-xl border border-rose-500/30 bg-black/50 px-3.5 text-sm text-white focus:border-rose-400 focus:outline-none transition"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-500 text-white text-sm font-black flex items-center justify-center gap-2.5 cursor-pointer shadow-xl shadow-rose-600/35 hover:scale-[1.01] transition"
            >
              <Video className="w-5 h-5" />
              <span>HD Canlı Yayıma Başla</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
