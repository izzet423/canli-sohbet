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

const POST_PRESET_IMAGES = [
  { label: 'Bakı Gecəsi', url: ASSETS.feedNightDrive },
  { label: 'Musiqi Səhnəsi', url: ASSETS.feedMusicStage },
  { label: 'Gaming', url: ASSETS.postGaming },
  { label: 'Studio', url: ASSETS.postStream },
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

  // Post form
  const [postCaption, setPostCaption] = useState('');
  const [postAudio, setPostAudio] = useState('Orijinal Səs · PulTok');
  const [postMediaType, setPostMediaType] = useState<'image' | 'video'>('image');
  const [postMediaUrl, setPostMediaUrl] = useState(ASSETS.feedNightDrive);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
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
      audioTitle: postAudio.trim() || 'Orijinal Səs · PulTok',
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

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end md:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[#121728] border-t md:border border-white/15 p-5 pb-[max(20px,env(safe-area-inset-bottom))] space-y-5 animate-sheet-up shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step !== 'menu' && (
              <button
                type="button"
                onClick={() => setStep('menu')}
                aria-label="Geri"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-base sm:text-lg font-extrabold text-white">
              {step === 'menu'
                ? 'Yeni Paylaşım / Canlı Aç'
                : step === 'post'
                ? 'Video / Post Paylaş'
                : step === 'voice'
                ? 'Səsli Otaq Yarat'
                : 'Canlı Yayım Başlat'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 0: 3-Choice Action Menu */}
        {step === 'menu' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setStep('post')}
              className="w-full min-h-[68px] rounded-2xl border border-white/10 bg-[#0A0F1D] hover:border-amber-400/50 p-4 flex items-center gap-3.5 text-left transition-all cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                <Film className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white">Video / Post Paylaş</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ana səhifə axınına şaquli video və ya foto paylaş
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStep('voice')}
              className="w-full min-h-[68px] rounded-2xl border border-white/10 bg-[#0A0F1D] hover:border-violet-400/50 p-4 flex items-center gap-3.5 text-left transition-all cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/35 text-violet-300 flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white">Səsli Otaq Yarat</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  8 nəfərlik mikrofon masası aç və dostları dəvət et
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStep('live')}
              className="w-full min-h-[68px] rounded-2xl border border-white/10 bg-[#0A0F1D] hover:border-rose-400/50 p-4 flex items-center gap-3.5 text-left transition-all cursor-pointer"
            >
              <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0">
                <Video className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white">Canlı Yayım Başlat</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tam ekran video yayımı aç və hədiyyələr topla
                </p>
              </div>
            </button>
          </div>
        )}

        {/* Step 1: Create Video / Post */}
        {step === 'post' && (
          <form onSubmit={handlePostSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-20 h-28 rounded-xl overflow-hidden bg-black border border-white/15 shrink-0">
                {postMediaType === 'video' ? (
                  <video
                    src={postMediaUrl}
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={postMediaUrl}
                    alt="Önizləmə"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <label className="w-full min-h-[44px] px-3 rounded-xl border border-dashed border-amber-400/45 bg-amber-400/10 text-amber-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-amber-400/15">
                  <Upload className="w-4 h-4" />
                  <span>Cihazdan Video / Şəkil Seç</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  {POST_PRESET_IMAGES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setUploadError(null);
                        setPostMediaType('image');
                        setPostMediaUrl(item.url);
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer truncate ${
                        postMediaUrl === item.url && !selectedFile
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-[#0A0F1D] text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {uploadError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
              >
                {uploadError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Açıqlama
              </label>
              <textarea
                rows={3}
                required
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                placeholder="Videonuz və ya paylaşımınız haqqında yazın..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0F1D] p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Musiqi / Səs Adı
              </label>
              <div className="relative">
                <Music2 className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={postAudio}
                  onChange={(e) => setPostAudio(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0F1D] pl-9 pr-3 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isUploading}
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 disabled:opacity-60 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Yüklənir...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="w-4 h-4" />
                  <span>Paylaş</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Step 2: Create Voice Room */}
        {step === 'voice' && (
          <form onSubmit={handleVoiceSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Otağın Adı
              </label>
              <input
                type="text"
                required
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Məs: Bakı Gecə Söhbəti"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Ölkə & Otaq Fonu
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_COUNTRIES.map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setRoomCountryIdx(idx)}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer ${
                      roomCountryIdx === idx
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-white/10 bg-[#0A0F1D] text-slate-300'
                    }`}
                  >
                    <span className="text-base">{c.flag}</span>
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Kateqoriya
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Söhbət', 'Musiqi', 'Oyun'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRoomCategory(cat)}
                    className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                      roomCategory === cat
                        ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                        : 'border-white/10 bg-[#0A0F1D] text-slate-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-violet-500 to-amber-400 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Səsli Otağı Aç (8 Yer)</span>
            </button>
          </form>
        )}

        {/* Step 3: Start Live Stream */}
        {step === 'live' && (
          <form onSubmit={handleLiveSubmit} className="space-y-4">
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#0A0F1D] p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <Radio className="w-6 h-6" />
              </div>
              <div className="text-xs text-slate-300 leading-relaxed">
                Canlı yayım tam ekran rejimdə açılacaq. İzləyicilər canlı çatda yaza və sizə virtual hədiyyələr göndərə bilərlər.
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Yayım Başlığı
              </label>
              <input
                type="text"
                required
                value={liveTitle}
                onChange={(e) => setLiveTitle(e.target.value)}
                placeholder="Canlı yayımınız üçün başlıq..."
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0F1D] px-3.5 text-sm text-white focus:border-rose-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-rose-500/25"
            >
              <Video className="w-4 h-4" />
              <span>Canlı Yayıma Başla</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
