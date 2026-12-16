import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Disc3,
  ImagePlus,
  Loader2,
  Mic,
  Music2,
  Pause,
  Play,
  Radio,
  Video,
  VolumeX,
  X,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import {
  canPublishWithinDailyQuota,
  inspectMediaFileForNsfw,
  MAX_VIDEO_UPLOAD_BYTES,
} from '../lib/security';
import { uploadMediaToR2 } from '../lib/supabaseSync';

export type CreatePostModalMode = 'post' | 'story' | 'live';

export interface OriginalSoundPreset {
  audioUrl: string;
  audioTitle: string;
  sourceAuthorUsername?: string;
}

function captureVideoPosterFile(file: File): Promise<File | null> {
  return new Promise((resolve) => {
    try {
      const objectUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      let settled = false;
      const finish = (poster: File | null) => {
        if (settled) return;
        settled = true;
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(objectUrl);
        resolve(poster);
      };
      const timer = window.setTimeout(() => finish(null), 4500);
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = objectUrl;
      video.onloadeddata = () => {
        try {
          if (video.currentTime === 0 && video.duration > 0.2) {
            video.currentTime = 0.1;
            return;
          }
          const maxW = 540;
          const vw = video.videoWidth || 540;
          const vh = video.videoHeight || 960;
          const scale = vw > maxW ? maxW / vw : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            window.clearTimeout(timer);
            finish(null);
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              window.clearTimeout(timer);
              if (!blob) {
                finish(null);
                return;
              }
              finish(
                new File([blob], `poster_${Date.now()}.jpg`, {
                  type: 'image/jpeg',
                })
              );
            },
            'image/jpeg',
            0.78
          );
        } catch {
          window.clearTimeout(timer);
          finish(null);
        }
      };
      video.onseeked = () => {
        try {
          const maxW = 540;
          const vw = video.videoWidth || 540;
          const vh = video.videoHeight || 960;
          const scale = vw > maxW ? maxW / vw : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            window.clearTimeout(timer);
            finish(null);
            return;
          }
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              window.clearTimeout(timer);
              if (!blob) {
                finish(null);
                return;
              }
              finish(
                new File([blob], `poster_${Date.now()}.jpg`, {
                  type: 'image/jpeg',
                })
              );
            },
            'image/jpeg',
            0.78
          );
        } catch {
          window.clearTimeout(timer);
          finish(null);
        }
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        finish(null);
      };
    } catch {
      resolve(null);
    }
  });
}

function readVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    let settled = false;
    const finish = (seconds: number) => {
      if (settled) return;
      settled = true;
      probe.removeAttribute('src');
      probe.load();
      URL.revokeObjectURL(objectUrl);
      resolve(Number.isFinite(seconds) && seconds > 0 ? seconds : 0);
    };
    const timer = window.setTimeout(() => finish(0), 6000);
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      window.clearTimeout(timer);
      finish(probe.duration);
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      finish(0);
    };
    probe.src = objectUrl;
  });
}

interface CreatePostModalProps {
  isOpen: boolean;
  initialMode?: CreatePostModalMode;
  initialSound?: OriginalSoundPreset | null;
  currentUserId?: string;
  myActiveStoriesCount24h?: number;
  onClose: () => void;
  onPublishPost: (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    posterUrl?: string;
    audioTitle?: string;
    originalAudioUrl?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onPublishStory: (payload: {
    noteText: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
  }) => Promise<{ ok: boolean; error?: string }>;
  onStartLiveStream?: (payload: {
    title: string;
    coverUrl: string;
  }) => void;
  onOpenVoiceRoomModal?: () => void;
  onValidateText?: (text: string, contextLabel: string) => boolean;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  initialMode = 'post',
  initialSound = null,
  currentUserId,
  myActiveStoriesCount24h = 0,
  onClose,
  onPublishPost,
  onPublishStory,
  onStartLiveStream,
  onOpenVoiceRoomModal,
  onValidateText,
}) => {
  const [mode, setMode] = useState<CreatePostModalMode>(initialMode);
  const [selectedSound, setSelectedSound] =
    useState<OriginalSoundPreset | null>(initialSound);
  const [isSoundPreviewPlaying, setIsSoundPreviewPlaying] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [videoDurationSec, setVideoDurationSec] = useState<number | null>(null);
  const [caption, setCaption] = useState('');
  const [liveTitle, setLiveTitle] = useState('Canlı Yayım · Xoş Gəlmisiniz ✨');
  const [isUploading, setIsUploading] = useState(false);
  const [technicalError, setTechnicalError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const soundAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialSound ? 'post' : initialMode);
      setSelectedSound(initialSound || null);
      setIsSoundPreviewPlaying(false);
      setTechnicalError(null);
      setIsUploading(false);

      // Pause and mute all background <video> and <audio> elements immediately when modal opens
      const mediaElements = document.querySelectorAll<
        HTMLVideoElement | HTMLAudioElement
      >('video, audio');
      mediaElements.forEach((el) => {
        if (el.dataset.createModalPreview === 'true') return;
        try {
          el.pause();
          el.muted = true;
        } catch {
          // Ignore playback interruption errors
        }
      });
    } else {
      setSelectedFile(null);
      setSelectedSound(null);
      setIsSoundPreviewPlaying(false);
      setVideoDurationSec(null);
      setCaption('');
      setTechnicalError(null);
      setIsUploading(false);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [isOpen, initialMode, initialSound]);

  useEffect(() => {
    const audio = soundAudioRef.current;
    if (!audio) return;
    if (!isOpen || !selectedSound || mode !== 'post') {
      audio.pause();
      setIsSoundPreviewPlaying(false);
      return;
    }
    if (selectedFile || isSoundPreviewPlaying) {
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setIsSoundPreviewPlaying(true))
        .catch(() => setIsSoundPreviewPlaying(false));
    } else {
      audio.pause();
    }
  }, [isOpen, mode, selectedSound, selectedFile, isSoundPreviewPlaying]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const handleClearSelection = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setVideoDurationSec(null);
    setTechnicalError(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setTechnicalError(null);

    const nsfw = await inspectMediaFileForNsfw(file);
    if (!nsfw.safe) {
      setTechnicalError(nsfw.reason || '18+ və ya uyğunsuz media faylı bloklandı.');
      return;
    }

    const isVideo =
      file.type.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|avi|mkv|3gp)$/i.test(file.name);

    if (isVideo) {
      if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
        setTechnicalError('Fayl ölçüsü çox böyükdür! Video maksimum 100 MB ola bilər.');
        return;
      }
      const durationSec = await readVideoDurationSeconds(file);
      if (mode === 'story' && durationSec > 60) {
        setTechnicalError('Status üçün video maksimum 1 dəqiqə ola bilər');
        return;
      }
      setVideoDurationSec(durationSec > 0 ? durationSec : null);
    } else {
      setVideoDurationSec(null);
    }

    const nextPreview = URL.createObjectURL(file);

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextPreview;
    });
    setSelectedFile(file);
    setMediaType(isVideo ? 'video' : 'image');
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || isUploading) return;

    setTechnicalError(null);

    if (
      mode === 'story' &&
      mediaType === 'video' &&
      videoDurationSec !== null &&
      videoDurationSec > 60
    ) {
      setTechnicalError('Status üçün video maksimum 1 dəqiqə ola bilər');
      return;
    }

    if (currentUserId) {
      if (mode === 'post' && mediaType === 'video') {
        const quota = canPublishWithinDailyQuota(currentUserId, 'video_post');
        if (!quota.allowed) {
          setTechnicalError(
            quota.reason ||
              'Gündəlik limit dolub: 24 saat ərzində maksimum 3 video paylaşa bilərsiniz.'
          );
          return;
        }
      }
      if (mode === 'story') {
        const quota = canPublishWithinDailyQuota(
          currentUserId,
          'story',
          myActiveStoriesCount24h
        );
        if (!quota.allowed) {
          setTechnicalError(
            quota.reason ||
              'Gündəlik limit dolub: 24 saat ərzində maksimum 5 status paylaşa bilərsiniz.'
          );
          return;
        }
      }
    }

    setIsUploading(true);
    try {
      const [publicUrl, posterFile] = await Promise.all([
        uploadMediaToR2(
          selectedFile,
          mode === 'story' ? 'stories' : 'posts'
        ),
        mode === 'post' && mediaType === 'video'
          ? captureVideoPosterFile(selectedFile)
          : Promise.resolve(null),
      ]);

      let uploadedPosterUrl: string | undefined;
      if (posterFile) {
        try {
          uploadedPosterUrl = await uploadMediaToR2(posterFile, 'posts', 'jpg');
        } catch {
          uploadedPosterUrl = undefined;
        }
      }

      const res =
        mode === 'story'
          ? await onPublishStory({
              noteText: caption.trim(),
              mediaUrl: publicUrl,
              mediaType,
            })
          : await onPublishPost({
              caption: caption.trim(),
              mediaType,
              mediaUrl: publicUrl,
              posterUrl: uploadedPosterUrl,
              audioTitle: selectedSound?.audioTitle,
              originalAudioUrl: selectedSound?.audioUrl,
            });

      if (!res.ok) {
        setTechnicalError(
          res.error || 'Supabase bazasına yazılarkən xəta baş verdi.'
        );
        return;
      }

      handleClearSelection();
      setCaption('');
      onClose();
    } catch (err) {
      setTechnicalError(
        err instanceof Error
          ? err.message
          : typeof err === 'string'
          ? err
          : 'Media yüklənərkən naməlum xəta baş verdi.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleLiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = liveTitle.trim();
    if (!trimmed) {
      setTechnicalError('Zəhmət olmasa yayım başlığı yazın.');
      return;
    }
    if (onValidateText && !onValidateText(trimmed, 'Canlı yayım başlığı')) {
      return;
    }
    onStartLiveStream?.({
      title: trimmed,
      coverUrl: ASSETS.coverBaku,
    });
    onClose();
  };

  const headerTitle =
    mode === 'story'
      ? 'Status (24s)'
      : mode === 'live'
      ? 'Canlı Yayım'
      : selectedSound
      ? 'Bu Səslə Video Paylaş'
      : 'Post';

  const toggleSoundPreview = () => {
    const audio = soundAudioRef.current;
    if (!audio) return;
    if (isSoundPreviewPlaying) {
      audio.pause();
      setIsSoundPreviewPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsSoundPreviewPlaying(true))
        .catch(() => setIsSoundPreviewPlaying(false));
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
    >
      {selectedSound && (
        <audio
          ref={soundAudioRef}
          src={selectedSound.audioUrl}
          data-create-modal-preview="true"
          loop
          playsInline
          preload="auto"
          crossOrigin="anonymous"
          className="hidden"
        />
      )}

      <div className="w-full max-w-md mx-auto h-full flex flex-col">
        {/* Top Bar */}
        <header className="pt-[max(12px,env(safe-area-inset-top))] px-4 pb-3 flex items-center justify-between shrink-0">
          {selectedFile ? (
            <button
              type="button"
              onClick={handleClearSelection}
              disabled={isUploading}
              aria-label="Geri"
              className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-40 flex items-center justify-center cursor-pointer transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-11 h-11" />
          )}

          <h2 className="text-sm font-bold tracking-wide text-white/95 truncate px-2">
            {headerTitle}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            aria-label="Bağla"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-40 flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {selectedSound && mode === 'post' && (
          <div className="mx-4 mb-2 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-violet-500/15 px-3.5 py-2.5 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleSoundPreview}
              aria-label={isSoundPreviewPlaying ? 'Səsi saxla' : 'Səsi dinlə'}
              className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer shadow"
            >
              {isSoundPreviewPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1">
                <Disc3 className="w-3.5 h-3.5 animate-[spin_4s_linear_infinite]" />
                <span>Seçilmiş Orijinal Səs</span>
              </p>
              <p className="text-xs font-bold text-white truncate">
                🎵 {selectedSound.audioTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isUploading) return;
                setSelectedSound(null);
              }}
              aria-label="Səsi ləğv et"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.mkv,.m4v,image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Stage 1: Media Selection or Live Stream Launch */}
        {!selectedFile ? (
          <>
            <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4">
              {technicalError && (
                <div
                  role="alert"
                  className="w-full rounded-2xl border border-rose-500/40 bg-rose-950/70 px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5 break-words"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{technicalError}</span>
                </div>
              )}

              {mode === 'live' ? (
                <form
                  onSubmit={handleLiveSubmit}
                  className="w-full rounded-3xl border border-white/15 bg-zinc-900/90 p-6 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-rose-600 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-500/25 shrink-0">
                      <Radio className="w-6 h-6 text-white animate-pulse" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">
                        Canlı Yayım Başlat
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Kamera və ya səsli otaq ilə canlı efirə qoşulun
                      </p>
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                    placeholder="Yayım başlığı..."
                    maxLength={100}
                    className="w-full min-h-[48px] rounded-xl bg-black/70 border border-white/15 px-4 text-sm text-white placeholder:text-zinc-400 focus:border-rose-400 focus:outline-none"
                  />

                  <button
                    type="submit"
                    className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-rose-600 via-pink-500 to-rose-500 hover:brightness-110 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-rose-500/25 cursor-pointer transition active:scale-[0.99]"
                  >
                    <Video className="w-5 h-5" />
                    <span>Canlı Yayıma Başla</span>
                  </button>

                  {onOpenVoiceRoomModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenVoiceRoomModal();
                      }}
                      className="w-full min-h-[46px] rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-zinc-200 flex items-center justify-center gap-2 cursor-pointer transition"
                    >
                      <Mic className="w-4 h-4 text-violet-400" />
                      <span>Səsli Otaq Aç (10 Yer)</span>
                    </button>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[220px] rounded-3xl border border-white/15 bg-zinc-900/90 hover:bg-zinc-900 hover:border-white/30 px-6 py-8 flex flex-col items-center justify-center gap-4 text-center cursor-pointer transition active:scale-[0.99]"
                >
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 flex items-center justify-center shadow-lg shadow-rose-500/25">
                    {selectedSound ? (
                      <Music2 className="w-8 h-8 text-white" />
                    ) : (
                      <ImagePlus className="w-8 h-8 text-white" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <span className="block text-base font-bold text-white">
                      {selectedSound
                        ? 'Bu Səslə Qalereyadan Video / Şəkil Seç'
                        : 'Qalereyadan Şəkil və ya Video Seç'}
                    </span>
                    <span className="block text-xs text-zinc-400">
                      {selectedSound
                        ? 'Seçdiyiniz videonun öz səsi susdurulub bu orijinal səs əlavə ediləcək'
                        : 'MP4, MOV, WebM, MKV və bütün telefon formatları dəstəklənir'}
                    </span>
                  </div>
                </button>
              )}
            </div>

            {/* Bottom 3-Tab Switcher: Post | Status (24s) | Canlı Yayım */}
            <footer className="pb-[max(20px,env(safe-area-inset-bottom))] pt-3 px-4 border-t border-white/10 bg-black shrink-0">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('post');
                    setTechnicalError(null);
                  }}
                  className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    mode === 'post'
                      ? 'bg-white text-black'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  Post
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('story');
                    setTechnicalError(null);
                  }}
                  className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                    mode === 'story'
                      ? 'bg-white text-black'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  Status (24s)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('live');
                    setTechnicalError(null);
                  }}
                  className={`min-h-[44px] px-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    mode === 'live'
                      ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      mode === 'live' ? 'bg-white animate-pulse' : 'bg-rose-500'
                    }`}
                  />
                  <span>Canlı Yayım</span>
                </button>
              </div>
            </footer>
          </>
        ) : (
          /* Stage 2: Preview & Publish */
          <form onSubmit={handlePublish} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 px-4 py-2 flex items-center justify-center">
              <div className="relative w-full h-full rounded-2xl bg-black border border-white/10 overflow-hidden flex items-center justify-center">
                {previewUrl &&
                  (mediaType === 'video' ? (
                    <video
                      src={previewUrl}
                      data-create-modal-preview="true"
                      controls={!selectedSound}
                      autoPlay
                      loop
                      muted={Boolean(selectedSound)}
                      playsInline
                      preload="auto"
                      crossOrigin="anonymous"
                      {...({
                        'webkit-playsinline': 'true',
                      } as React.VideoHTMLAttributes<HTMLVideoElement>)}
                      className="w-full h-full object-cover bg-black"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Önizləmə"
                      className="w-full h-full object-cover bg-black"
                    />
                  ))}
                {selectedSound && mediaType === 'video' && (
                  <div className="absolute top-3 left-3 right-3 rounded-xl bg-black/70 backdrop-blur-md border border-amber-400/35 px-3 py-1.5 flex items-center gap-2 text-[11px] font-bold text-amber-200 pointer-events-none">
                    <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="truncate">
                      Videonun öz səsi susduruldu · Orijinal səs əlavə edildi
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 pt-3 pb-[max(18px,env(safe-area-inset-bottom))] space-y-3 bg-black shrink-0">
              {technicalError && (
                <div
                  role="alert"
                  className="w-full rounded-xl border border-rose-500/45 bg-rose-950/80 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2 break-words"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{technicalError}</span>
                </div>
              )}

              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Açıqlama yaz..."
                maxLength={500}
                disabled={isUploading}
                className="w-full min-h-[48px] rounded-xl bg-zinc-900 border border-white/15 px-4 text-sm text-white placeholder:text-zinc-400 focus:border-rose-400 focus:outline-none disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={isUploading}
                className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 hover:brightness-110 disabled:opacity-60 text-white font-black text-base flex items-center justify-center gap-2 shadow-xl shadow-rose-500/25 cursor-pointer transition active:scale-[0.99]"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Paylaşılır...</span>
                  </>
                ) : (
                  <span>Paylaş</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
