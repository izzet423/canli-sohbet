import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react';
import {
  canPublishWithinDailyQuota,
  inspectMediaFileForNsfw,
} from '../lib/security';
import { uploadMediaToR2 } from '../lib/supabaseSync';

export type CreatePostModalMode = 'post' | 'story';

interface CreatePostModalProps {
  isOpen: boolean;
  initialMode?: CreatePostModalMode;
  currentUserId?: string;
  myActiveStoriesCount24h?: number;
  onClose: () => void;
  onPublishPost: (payload: {
    caption: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onPublishStory: (payload: {
    noteText: string;
    mediaUrl: string;
    mediaType: 'image' | 'video';
  }) => Promise<{ ok: boolean; error?: string }>;
}

export const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  initialMode = 'post',
  currentUserId,
  myActiveStoriesCount24h = 0,
  onClose,
  onPublishPost,
  onPublishStory,
}) => {
  const [mode, setMode] = useState<CreatePostModalMode>(initialMode);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [caption, setCaption] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [technicalError, setTechnicalError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setTechnicalError(null);
      setIsUploading(false);
    } else {
      setSelectedFile(null);
      setCaption('');
      setTechnicalError(null);
      setIsUploading(false);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [isOpen, initialMode]);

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
      /\.(mp4|webm|mov|m4v|avi|mkv)$/i.test(file.name);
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
      const publicUrl = await uploadMediaToR2(
        selectedFile,
        mode === 'story' ? 'stories' : 'posts'
      );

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

  return (
    <div
      className="fixed inset-0 z-[100] bg-black text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'story' ? 'Status (24s)' : 'Yeni Post'}
    >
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

          <h2 className="text-sm font-bold tracking-wide text-white/95">
            {mode === 'story' ? 'Status (24s)' : 'Post'}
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

        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Stage 1: Media Selection */}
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

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[220px] rounded-3xl border border-white/15 bg-zinc-900/90 hover:bg-zinc-900 hover:border-white/30 px-6 py-8 flex flex-col items-center justify-center gap-4 text-center cursor-pointer transition active:scale-[0.99]"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 flex items-center justify-center shadow-lg shadow-rose-500/25">
                  <ImagePlus className="w-8 h-8 text-white" />
                </div>
                <span className="text-base font-bold text-white">
                  Qalereyadan Şəkil və ya Video Seç
                </span>
              </button>
            </div>

            {/* Bottom 2 Simple Tabs: Post & Status (24s) */}
            <footer className="pb-[max(20px,env(safe-area-inset-bottom))] pt-3 px-6 border-t border-white/10 bg-black shrink-0">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode('post');
                    setTechnicalError(null);
                  }}
                  className={`min-h-[44px] rounded-xl text-sm font-bold transition cursor-pointer ${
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
                  className={`min-h-[44px] rounded-xl text-sm font-bold transition cursor-pointer ${
                    mode === 'story'
                      ? 'bg-white text-black'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                >
                  Status (24s)
                </button>
              </div>
            </footer>
          </>
        ) : (
          /* Stage 2: Preview & Publish */
          <form onSubmit={handlePublish} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 px-4 py-2 flex items-center justify-center">
              <div className="w-full h-full rounded-2xl bg-zinc-950 border border-white/10 overflow-hidden flex items-center justify-center">
                {previewUrl &&
                  (mediaType === 'video' ? (
                    <video
                      src={previewUrl}
                      controls
                      autoPlay
                      loop
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Önizləmə"
                      className="w-full h-full object-contain"
                    />
                  ))}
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
