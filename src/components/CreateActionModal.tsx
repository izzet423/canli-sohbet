import React, { useState, useRef } from 'react';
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
  Sliders,
  Smile,
  MessageSquare,
  Clock,
  Type,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import {
  canPublishWithinDailyQuota,
  inspectMediaFileForNsfw,
} from '../lib/security';
import { isSupabaseConfigured } from '../lib/supabase';
import { uploadImageToPultokServer } from '../lib/supabaseSync';
import { EmojiPicker } from './EmojiPicker';

export type CreateModalStep = 'menu' | 'post' | 'story' | 'voice' | 'live';

interface CreateActionModalProps {
  isOpen: boolean;
  initialStep?: CreateModalStep;
  currentUserId?: string;
  myActiveStoriesCount24h?: number;
  onClose: () => void;
  onCreatePost: (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    audioTitle: string;
  }) => boolean | void;
  onCreateStory?: (payload: {
    noteText: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
  }) => boolean | void;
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
  { label: 'Gaming Room', url: ASSETS.postGaming, type: 'image' as const },
];

const PULTOK_FILTERS = [
  { id: 'normal', name: 'Normal', filterClass: '' },
  { id: 'vivid', name: 'Canlı (Vivid)', filterClass: 'contrast-125 saturate-150' },
  { id: 'warm', name: 'İsti (Warm)', filterClass: 'sepia-[0.3] brightness-105 saturate-140' },
  { id: 'cool', name: 'Soyuq (Cool)', filterClass: 'brightness-105 contrast-110 -hue-rotate-30 saturate-125' },
  { id: 'bw', name: 'Ağ-Qara (B&W)', filterClass: 'grayscale contrast-130 brightness-105' },
];

const STICKER_STYLES = [
  { id: 'neon', name: 'Neon Bənövşəyi', class: 'bg-fuchsia-600/85 text-white border-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.7)]' },
  { id: 'gold', name: 'Qızılı VIP', class: 'bg-amber-500/90 text-black border-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.7)]' },
  { id: 'fire', name: 'Alov Gradient', class: 'bg-gradient-to-r from-red-600 to-amber-500 text-white border-amber-300 shadow-[0_0_15px_rgba(239,68,68,0.7)]' },
  { id: 'glass', name: 'Qara Şüşə', class: 'bg-black/75 backdrop-blur-md text-white border-white/30 shadow-lg' },
];

const ROOM_COUNTRIES = [
  { flag: '🇦🇿', name: 'Azərbaycan', cover: ASSETS.roomBakuNight },
  { flag: '🇹🇷', name: 'Türkiyə', cover: ASSETS.roomVipLounge },
  { flag: '🇬🇪', name: 'Gürcüstan', cover: ASSETS.roomRomanticCoast },
  { flag: '🌍', name: 'Qlobal', cover: ASSETS.roomNeonParty },
];

export const CreateActionModal: React.FC<CreateActionModalProps> = ({
  isOpen,
  initialStep = 'post',
  currentUserId,
  myActiveStoriesCount24h = 0,
  onClose,
  onCreatePost,
  onCreateStory,
  onCreateVoiceRoom,
  onStartLiveStream,
  onValidateText,
  onError,
}) => {
  const [step, setStep] = useState<CreateModalStep>(initialStep);

  // Post form state
  const [postCaption, setPostCaption] = useState('');
  const [postAudio, setPostAudio] = useState('Orijinal Səs · PulTok');
  const [postMediaType, setPostMediaType] = useState<'image' | 'video'>('image');
  const [postMediaUrl, setPostMediaUrl] = useState(ASSETS.feedNightDrive);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFilter, setSelectedFilter] = useState('normal');
  const [overlayText, setOverlayText] = useState('');
  const [stickerStyle, setStickerStyle] = useState('neon');
  const [allowComments, setAllowComments] = useState(true);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Story (Status) form state
  const [storyNote, setStoryNote] = useState('');
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyPreviewUrl, setStoryPreviewUrl] = useState<string>(ASSETS.feedNightDrive);
  const [storyMediaType, setStoryMediaType] = useState<'image' | 'video'>('image');
  const [storyFilter, setStoryFilter] = useState('normal');
  const [isStoryEmojiOpen, setIsStoryEmojiOpen] = useState(false);
  const [isStoryUploading, setIsStoryUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const storyFileInputRef = useRef<HTMLInputElement | null>(null);

  // Voice Room form
  const [roomTitle, setRoomTitle] = useState('Bakı Axşam Söhbəti');
  const [roomCountryIdx, setRoomCountryIdx] = useState(0);
  const [roomCategory, setRoomCategory] = useState('Söhbət');
  const [roomCoverUrl, setRoomCoverUrl] = useState('');
  const [uploadingRoomCover, setUploadingRoomCover] = useState(false);
  const roomCoverInputRef = useRef<HTMLInputElement | null>(null);

  const handleRoomCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = await inspectMediaFileForNsfw(file);
    if (!check.safe) {
      setUploadError(check.reason || '18+ və ya uyğunsuz şəkil bloklandı.');
      return;
    }

    setUploadingRoomCover(true);
    setUploadError(null);
    try {
      const url = await uploadImageToPultokServer(file);
      setRoomCoverUrl(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Otaq örtüyü yüklənmədi.');
    } finally {
      setUploadingRoomCover(false);
    }
  };

  // Live Stream form
  const [liveTitle, setLiveTitle] = useState('Canlı Yayım · Xoş Gəlmisiniz ✨');

  React.useEffect(() => {
    if (isOpen) {
      setStep(initialStep || 'post');
      setUploadError(null);
      setIsUploading(false);
      setIsStoryUploading(false);
      setIsEmojiPickerOpen(false);
      setIsStoryEmojiOpen(false);
    }
  }, [isOpen, initialStep]);

  if (!isOpen) return null;

  const handlePostFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleStoryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setStoryFile(file);
    setUploadError(null);
    setStoryMediaType(isVideo ? 'video' : 'image');
    setStoryPreviewUrl(previewUrl);
  };

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postCaption.trim() || isUploading) return;

    if (postMediaType === 'video' && currentUserId) {
      const quota = canPublishWithinDailyQuota(currentUserId, 'video_post');
      if (!quota.allowed) {
        const msg =
          quota.reason ||
          'Gündəlik limit dolub: 24 saat ərzində maksimum 3 video paylaşa bilərsiniz.';
        setUploadError(msg);
        onError?.(msg);
        return;
      }
    }

    if (onValidateText) {
      if (!onValidateText(postCaption.trim(), 'Paylaşım açıqlaması')) return;
      if (postAudio.trim() && !onValidateText(postAudio.trim(), 'Musiqi adı')) return;
      if (overlayText.trim() && !onValidateText(overlayText.trim(), 'Video mətni')) return;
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
        finalMediaUrl = await uploadImageToPultokServer(selectedFile);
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

    const combinedCaption = overlayText.trim()
      ? `${postCaption.trim()} [${overlayText.trim()}]`
      : postCaption.trim();

    const created = onCreatePost({
      caption: combinedCaption,
      mediaType: postMediaType,
      mediaUrl: finalMediaUrl,
      audioTitle: postAudio.trim() || 'Orijinal Səs · PulTok',
    });
    if (created === false) return;

    setPostCaption('');
    setOverlayText('');
    setSelectedFile(null);
    setPostMediaType('image');
    setPostMediaUrl(ASSETS.feedNightDrive);
    onClose();
  };

  const handleStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!storyNote.trim() && !storyFile) || isStoryUploading) return;

    if (currentUserId) {
      const quota = canPublishWithinDailyQuota(
        currentUserId,
        'story',
        myActiveStoriesCount24h
      );
      if (!quota.allowed) {
        const msg =
          quota.reason ||
          'Gündəlik limit dolub: 24 saat ərzində maksimum 5 hekayə (status) paylaşa bilərsiniz.';
        setUploadError(msg);
        onError?.(msg);
        return;
      }
    }

    if (storyNote.trim() && onValidateText) {
      if (!onValidateText(storyNote.trim(), 'Status mətni')) return;
    }

    let finalMediaUrl = storyPreviewUrl;
    if (storyFile) {
      const nsfwCheck = await inspectMediaFileForNsfw(storyFile);
      if (!nsfwCheck.safe) {
        const msg = nsfwCheck.reason || '18+ məzmunlu fayl bloklandı.';
        setUploadError(msg);
        onError?.(msg);
        return;
      }
      if (isSupabaseConfigured) {
        setIsStoryUploading(true);
        setUploadError(null);
        try {
          finalMediaUrl = await uploadImageToPultokServer(storyFile);
        } catch (err) {
          setIsStoryUploading(false);
          const msg =
            err instanceof Error
              ? err.message
              : 'Fayl Supabase Storage-ə yüklənmədi.';
          setUploadError(msg);
          onError?.(msg);
          return;
        }
        setIsStoryUploading(false);
      }
    }

    const created = onCreateStory?.({
      noteText: storyNote.trim() || 'Yeni PulTok Statusu ✨',
      mediaUrl: finalMediaUrl,
      mediaType: storyMediaType,
    });
    if (created === false) return;

    setStoryNote('');
    setStoryFile(null);
    setStoryMediaType('image');
    setStoryPreviewUrl(ASSETS.feedNightDrive);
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
      coverUrl: roomCoverUrl || country.cover,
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

  const activePostFilterMeta = PULTOK_FILTERS.find((f) => f.id === selectedFilter) || PULTOK_FILTERS[0];
  const activeStoryFilterMeta = PULTOK_FILTERS.find((f) => f.id === storyFilter) || PULTOK_FILTERS[0];
  const activeStickerMeta = STICKER_STYLES.find((s) => s.id === stickerStyle) || STICKER_STYLES[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#060812]/90 backdrop-blur-2xl flex flex-col items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-5xl rounded-3xl bg-[#0B0F1E]/95 border border-purple-500/30 shadow-[0_20px_70px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden my-auto max-h-[96vh]"
      >
        {/* Top Bar: Tabs & Close */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-purple-500/20 bg-purple-950/25 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-400 to-rose-500 flex items-center justify-center text-slate-950 font-black text-xs shadow-md">
              PT
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-black text-white tracking-wide">
                  PulTok Studio
                </h2>
                <span className="text-[10px] bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-extrabold px-2 py-0.5 rounded-full">
                  VIP
                </span>
              </div>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="hidden sm:flex items-center gap-1.5 p-1 rounded-2xl bg-black/50 border border-white/10">
            <button
              type="button"
              onClick={() => setStep('post')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                step === 'post'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Paylaşım (Video / Şəkil)</span>
            </button>
            <button
              type="button"
              onClick={() => setStep('story')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                step === 'story'
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Status (24s Video / Şəkil)</span>
            </button>
            <button
              type="button"
              onClick={() => setStep('voice')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                step === 'voice'
                  ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Səsli Otaq</span>
            </button>
            <button
              type="button"
              onClick={() => setStep('live')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                step === 'live'
                  ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Canlı Yayım</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Tab Bar */}
        <div className="flex sm:hidden items-center justify-around p-2 border-b border-purple-500/20 bg-black/40 overflow-x-auto no-scrollbar gap-1">
          <button
            type="button"
            onClick={() => setStep('post')}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
              step === 'post' ? 'bg-purple-600 text-white' : 'text-slate-400'
            }`}
          >
            Paylaşım
          </button>
          <button
            type="button"
            onClick={() => setStep('story')}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
              step === 'story' ? 'bg-amber-500 text-white' : 'text-slate-400'
            }`}
          >
            Status (24s)
          </button>
          <button
            type="button"
            onClick={() => setStep('voice')}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
              step === 'voice' ? 'bg-violet-600 text-white' : 'text-slate-400'
            }`}
          >
            Səsli Otaq
          </button>
          <button
            type="button"
            onClick={() => setStep('live')}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
              step === 'live' ? 'bg-rose-600 text-white' : 'text-slate-400'
            }`}
          >
            Canlı
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto">
          {/* STEP 1: POST CREATOR */}
          {step === 'post' && (
            <form onSubmit={handlePostSubmit} className="p-4 sm:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 5 Cols: Big 9:16 Vertical Preview */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="relative w-full max-w-[280px] sm:max-w-[320px] aspect-[9/16] rounded-3xl overflow-hidden bg-black border-2 border-purple-500/40 shadow-2xl flex items-center justify-center group">
                    {postMediaType === 'video' ? (
                      <video
                        src={postMediaUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className={`w-full h-full object-cover transition-all duration-300 ${activePostFilterMeta.filterClass}`}
                      />
                    ) : (
                      <img
                        src={postMediaUrl}
                        alt="Reels Preview"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover transition-all duration-300 ${activePostFilterMeta.filterClass}`}
                      />
                    )}

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />

                    {/* Top Watermark Badge */}
                    <div className="pointer-events-none absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-black text-amber-300 border border-amber-400/30 flex items-center gap-1 shadow-lg">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>9:16 PULTOK CANLI ÖNİZLƏMƏ</span>
                    </div>

                    {/* Overlay Text / Sticker Label */}
                    {overlayText.trim() && (
                      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-[85%] text-center">
                        <div
                          className={`px-3.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-black tracking-wide ${activeStickerMeta.class}`}
                        >
                          {overlayText.trim()}
                        </div>
                      </div>
                    )}

                    {/* Bottom Preview Meta info */}
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 text-white space-y-1">
                      <p className="text-xs font-black drop-shadow-md truncate">
                        {postCaption.trim() || 'Açıqlama burda görünəcək...'}
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] text-amber-300 drop-shadow">
                        <Music2 className="w-3 h-3" />
                        <span className="truncate">{postAudio || 'Orijinal Səs'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity cursor-pointer text-white font-bold text-xs"
                    >
                      <Upload className="w-6 h-6 text-amber-400 animate-bounce" />
                      <span>Faylı Dəyişdir</span>
                    </button>
                  </div>

                  {/* Preset Quick Media Selectors */}
                  <div className="w-full max-w-[320px] mt-3">
                    <p className="text-[11px] font-bold text-slate-400 mb-1.5 text-center">
                      Və ya hazır şablondan seçin:
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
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
                          className={`py-1.5 px-1 rounded-xl text-[10px] font-bold border truncate cursor-pointer transition ${
                            postMediaUrl === item.url && !selectedFile
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                              : 'border-white/10 bg-black/40 text-slate-400 hover:text-white'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right 7 Cols: Controls, Filters, Overlay, Caption & Publish */}
                <div className="lg:col-span-7 space-y-4">
                  {/* File Picker Button */}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/*,image/*"
                      onChange={handlePostFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full min-h-[52px] rounded-2xl border-2 border-dashed border-purple-500/50 bg-gradient-to-r from-purple-900/20 via-indigo-950/30 to-purple-900/20 hover:border-amber-400 p-3 flex items-center justify-center gap-2.5 text-amber-300 font-black text-xs sm:text-sm cursor-pointer transition group shadow-md"
                    >
                      <Upload className="w-5 h-5 group-hover:scale-110 transition text-amber-400" />
                      <span>
                        {selectedFile
                          ? `Seçildi: ${selectedFile.name}`
                          : 'Qalereyadan Video və ya Şəkil Seç (HD Yükləmə)'}
                      </span>
                    </button>
                  </div>

                  {uploadError && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200 font-bold"
                    >
                      {uploadError}
                    </div>
                  )}

                  {/* 1. PulTok Color Filters */}
                  <div>
                    <label className="block text-xs font-black text-purple-200 mb-1.5 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-amber-400" />
                      <span>PulTok Rəng Filtrləri</span>
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {PULTOK_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setSelectedFilter(f.id)}
                          className={`py-2 px-1 rounded-xl text-xs font-black border text-center transition-all cursor-pointer ${
                            selectedFilter === f.id
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow-md scale-105'
                              : 'border-white/10 bg-black/40 text-slate-400 hover:text-white'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 2. Text / Sticker on Video Overlay */}
                  <div>
                    <label className="block text-xs font-black text-purple-200 mb-1.5 flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5 text-pink-400" />
                      <span>Videonun Üzərinə Yazı / Etiket Əlavə Et</span>
                    </label>
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={overlayText}
                        onChange={(e) => setOverlayText(e.target.value)}
                        placeholder="Məs: #BakıGecələri, VIP Qazanc, Yeni Trend..."
                        maxLength={50}
                        className="w-full min-h-[42px] rounded-xl border border-purple-500/30 bg-black/50 px-3.5 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                      />
                      {overlayText.trim() && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-slate-400 mr-1">Stil:</span>
                          {STICKER_STYLES.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setStickerStyle(st.id)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer transition ${
                                stickerStyle === st.id
                                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                                  : 'border-white/10 bg-black/30 text-slate-400'
                              }`}
                            >
                              {st.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Caption Textarea with PulTok EmojiPicker */}
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-black text-purple-200">
                        Paylaşım Mətni (Caption)
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {postCaption.length}/500
                      </span>
                    </div>

                    <div className="relative rounded-2xl border border-purple-500/30 bg-black/60 focus-within:border-amber-400 transition shadow-inner">
                      <textarea
                        rows={3}
                        required
                        value={postCaption}
                        onChange={(e) => setPostCaption(e.target.value)}
                        placeholder="Videonuz və ya paylaşımınız haqqında yazın... #pultok #azerbaycan"
                        maxLength={500}
                        className="w-full p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 bg-transparent resize-none focus:outline-none"
                      />

                      <div className="flex items-center justify-between px-3 py-1.5 border-t border-white/10 bg-black/40 rounded-b-2xl">
                        <button
                          type="button"
                          onClick={() => setIsEmojiPickerOpen((prev) => !prev)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                            isEmojiPickerOpen
                              ? 'bg-amber-400 text-slate-950 font-black'
                              : 'bg-white/10 text-amber-300 hover:bg-white/20'
                          }`}
                        >
                          <Smile className="w-4 h-4" />
                          <span>PulTok Smayliklər</span>
                        </button>
                        <span className="text-[10px] text-slate-400">100+ Emojilər</span>
                      </div>
                    </div>

                    {isEmojiPickerOpen && (
                      <div className="absolute right-0 bottom-12 z-50">
                        <EmojiPicker
                          onSelectEmoji={(em) => {
                            setPostCaption((prev) => `${prev}${em}`);
                          }}
                          onClose={() => setIsEmojiPickerOpen(false)}
                        />
                      </div>
                    )}
                  </div>

                  {/* 4. Audio Title */}
                  <div>
                    <label className="block text-xs font-black text-purple-200 mb-1">
                      Musiqi / Səs Adı
                    </label>
                    <div className="relative">
                      <Music2 className="w-4 h-4 text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={postAudio}
                        onChange={(e) => setPostAudio(e.target.value)}
                        className="w-full min-h-[42px] rounded-xl border border-purple-500/30 bg-black/50 pl-10 pr-3.5 text-xs sm:text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 5. Allow Comments Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-black/40 border border-white/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-purple-600/20 text-purple-300 flex items-center justify-center">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-white">Şərhlərə icazə ver</p>
                        <p className="text-[11px] text-slate-400">İzləyicilər bu paylaşıma rəy yaza bilərlər</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllowComments((prev) => !prev)}
                      className={`w-12 h-6 rounded-full transition-colors p-1 flex items-center cursor-pointer ${
                        allowComments ? 'bg-gradient-to-r from-purple-600 to-indigo-600 justify-end' : 'bg-white/20 justify-start'
                      }`}
                    >
                      <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                    </button>
                  </div>

                  {/* 6. Big Gradient "İndi Paylaş" Button */}
                  <button
                    type="submit"
                    disabled={isUploading || !postCaption.trim()}
                    className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600 hover:brightness-110 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-2xl shadow-purple-900/50 transition active:scale-[0.99]"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-white" />
                        <span>Supabase Storage-ə Yüklənir...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-5 h-5" />
                        <span>Paylaşımı Dərc Et (Publish)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 2: 24-HOUR STORY (STATUS) CREATOR */}
          {step === 'story' && (
            <form onSubmit={handleStorySubmit} className="p-4 sm:p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* 9:16 Story Preview */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="relative w-full max-w-[280px] sm:max-w-[320px] aspect-[9/16] rounded-3xl overflow-hidden bg-black border-2 border-amber-400/40 shadow-2xl flex items-center justify-center group">
                    {storyMediaType === 'video' ? (
                      <video
                        src={storyPreviewUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className={`w-full h-full object-cover transition-all duration-300 ${activeStoryFilterMeta.filterClass}`}
                      />
                    ) : (
                      <img
                        src={storyPreviewUrl}
                        alt="Story Preview"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover transition-all duration-300 ${activeStoryFilterMeta.filterClass}`}
                      />
                    )}

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />

                    <div className="pointer-events-none absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-black text-amber-300 border border-amber-400/30 flex items-center gap-1 shadow-lg">
                      <Clock className="w-3 h-3 text-amber-400" />
                      <span>24 SAATLIQ STATUS ÖNİZLƏMƏ</span>
                    </div>

                    {storyNote.trim() && (
                      <div className="pointer-events-none absolute bottom-4 inset-x-4">
                        <div className="p-3 rounded-2xl bg-black/75 backdrop-blur-md border border-white/20 text-white text-xs font-bold text-center shadow-lg">
                          {storyNote.trim()}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => storyFileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-opacity cursor-pointer text-white font-bold text-xs"
                    >
                      <Upload className="w-6 h-6 text-amber-400 animate-bounce" />
                      <span>Status Faylını Dəyişdir</span>
                    </button>
                  </div>
                </div>

                {/* Story Controls */}
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <input
                      ref={storyFileInputRef}
                      type="file"
                      accept="video/*,image/*"
                      onChange={handleStoryFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => storyFileInputRef.current?.click()}
                      className="w-full min-h-[52px] rounded-2xl border-2 border-dashed border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-purple-900/20 to-amber-500/15 hover:border-amber-400 p-3 flex items-center justify-center gap-2.5 text-amber-300 font-black text-xs sm:text-sm cursor-pointer transition group shadow-md"
                    >
                      <Upload className="w-5 h-5 group-hover:scale-110 transition text-amber-400" />
                      <span>
                        {storyFile
                          ? `Status Seçildi: ${storyFile.name}`
                          : 'Status üçün Video və ya Şəkil Seç (Qalereya)'}
                      </span>
                    </button>
                  </div>

                  {uploadError && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-200 font-bold"
                    >
                      {uploadError}
                    </div>
                  )}

                  {/* Filter Selector for Story */}
                  <div>
                    <label className="block text-xs font-black text-amber-200 mb-1.5 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-amber-400" />
                      <span>Status Rəng Filtri</span>
                    </label>
                    <div className="grid grid-cols-5 gap-2">
                      {PULTOK_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStoryFilter(f.id)}
                          className={`py-2 px-1 rounded-xl text-xs font-black border text-center transition-all cursor-pointer ${
                            storyFilter === f.id
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200 shadow-md scale-105'
                              : 'border-white/10 bg-black/40 text-slate-400 hover:text-white'
                          }`}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Status Note input */}
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-black text-amber-200">
                        Status Qeydi / Mətni (24 saatlıq)
                      </label>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {storyNote.length}/140
                      </span>
                    </div>

                    <div className="relative rounded-2xl border border-amber-400/30 bg-black/60 focus-within:border-amber-400 transition shadow-inner">
                      <textarea
                        rows={3}
                        value={storyNote}
                        onChange={(e) => setStoryNote(e.target.value)}
                        placeholder="Statusunuz üçün maraqlı qeyd yazın... (Məs: Gözəl bir gün! ✨)"
                        maxLength={140}
                        className="w-full p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 bg-transparent resize-none focus:outline-none"
                      />

                      <div className="flex items-center justify-between px-3 py-1.5 border-t border-white/10 bg-black/40 rounded-b-2xl">
                        <button
                          type="button"
                          onClick={() => setIsStoryEmojiOpen((prev) => !prev)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                            isStoryEmojiOpen
                              ? 'bg-amber-400 text-slate-950 font-black'
                              : 'bg-white/10 text-amber-300 hover:bg-white/20'
                          }`}
                        >
                          <Smile className="w-4 h-4" />
                          <span>PulTok Smayliklər</span>
                        </button>
                        <span className="text-[10px] text-slate-400">140 simvol</span>
                      </div>
                    </div>

                    {isStoryEmojiOpen && (
                      <div className="absolute right-0 bottom-12 z-50">
                        <EmojiPicker
                          onSelectEmoji={(em) => {
                            setStoryNote((prev) => `${prev}${em}`);
                          }}
                          onClose={() => setIsStoryEmojiOpen(false)}
                        />
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-amber-400/10 border border-amber-400/25 flex items-start gap-2.5 text-xs text-amber-200">
                    <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>
                      Bu status ana səhifədə dairəvi lentdə yerləşəcək və 24 saat sonra avtomatik olaraq silinəcəkdir.
                    </span>
                  </div>

                  {/* Submit Story Button */}
                  <button
                    type="submit"
                    disabled={isStoryUploading || (!storyNote.trim() && !storyFile)}
                    className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 hover:brightness-110 disabled:opacity-50 text-white font-black text-sm flex items-center justify-center gap-2 cursor-pointer shadow-2xl shadow-amber-500/30 transition active:scale-[0.99]"
                  >
                    {isStoryUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-white" />
                        <span>Status Storage-ə Yüklənir...</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-5 h-5" />
                        <span>Statusu İndi Paylaş (24 Saat)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 3: Voice Room */}
          {step === 'voice' && (
            <form onSubmit={handleVoiceSubmit} className="p-4 sm:p-6 space-y-4 max-w-xl mx-auto">
              <div>
                <label className="block text-xs font-black text-purple-200 mb-1.5">
                  Otağın Adı
                </label>
                <input
                  type="text"
                  required
                  value={roomTitle}
                  onChange={(e) => setRoomTitle(e.target.value)}
                  placeholder="Məs: Bakı Gecə Söhbəti"
                  className="w-full min-h-[46px] rounded-xl border border-purple-500/30 bg-black/50 px-3.5 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-purple-200 mb-1.5">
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
                <label className="block text-xs font-black text-purple-200 mb-1.5">
                  Xüsusi Otaq Örtüyü (Şəkil)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  ref={roomCoverInputRef}
                  onChange={handleRoomCoverFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => roomCoverInputRef.current?.click()}
                  disabled={uploadingRoomCover}
                  className="w-full min-h-[46px] rounded-xl border border-purple-500/30 bg-black/50 px-3.5 text-xs font-bold text-purple-200 flex items-center justify-center gap-2 cursor-pointer hover:border-violet-400 transition"
                >
                  {uploadingRoomCover ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Yüklənir...</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-4 h-4 text-violet-400" />
                      <span>{roomCoverUrl ? 'Örtük Şəkli Seçildi (Dəyiş)' : 'Qalereyadan Örtük Şəkli Yüklə'}</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-xs font-black text-purple-200 mb-1.5">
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
                <span>Səsli Otağı İndi Başlat (10 Yer)</span>
              </button>
            </form>
          )}

          {/* STEP 4: Live Stream */}
          {step === 'live' && (
            <form onSubmit={handleLiveSubmit} className="p-4 sm:p-6 space-y-4 max-w-xl mx-auto">
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                  <Radio className="w-6 h-6 animate-pulse" />
                </div>
                <div className="text-xs text-rose-200 leading-relaxed font-semibold">
                  Canlı video yayımı birbaşa ön kameranız və mikrofonunuzla açılacaq. PulTok AR maskaları və PK döyüşü aktivdir!
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-purple-200 mb-1.5">
                  Yayım Başlığı
                </label>
                <input
                  type="text"
                  required
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  placeholder="Canlı yayımınız üçün başlıq yazın..."
                  className="w-full min-h-[46px] rounded-xl border border-rose-500/30 bg-black/50 px-3.5 text-sm text-white focus:border-rose-400 focus:outline-none"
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
    </div>
  );
};
