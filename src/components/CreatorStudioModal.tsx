import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  FlipHorizontal2,
  Hash,
  ImagePlus,
  Link2,
  Mic,
  MicOff,
  Music2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  SwitchCamera,
  Trash2,
  Type,
  Upload,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  LIVE_STUDIO_CATEGORIES,
  STUDIO_AUDIO_TRACKS,
  STUDIO_FILTERS,
  STUDIO_HASHTAGS,
  getStudioFilterCss,
  playAudioTrackPreview,
} from '../lib/studioPresets';
import type { StudioFilterId, UserProfile } from '../types/pultok';

export type CreatorStudioTab = 'post' | 'reels' | 'live';

interface CreatorStudioModalProps {
  isOpen: boolean;
  initialTab?: CreatorStudioTab;
  initialPublishAsStory?: boolean;
  profile: UserProfile;
  zegoAppId?: string;
  onClose: () => void;
  onPublishPost: (payload: {
    title: string;
    caption: string;
    category: string;
    mediaType: 'post' | 'short';
    mediaKind: 'image' | 'video' | 'text';
    imageUrl?: string;
    carouselImages?: string[];
    videoUrl?: string;
    filterId?: StudioFilterId;
    textOverlay?: string;
    textOverlayPos?: 'top' | 'center' | 'bottom';
    audioTrack?: string;
    hashtags?: string[];
  }) => boolean | void;
  onPublishStory: (payload: {
    mediaType: 'image' | 'video' | 'text';
    mediaUrl?: string;
    text?: string;
    bgGradient?: string;
  }) => boolean | void;
  onGoLive: (payload: {
    title: string;
    category: string;
    filterId: StudioFilterId;
    mirrored: boolean;
    lightBoost: boolean;
  }) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const STORY_GRADIENTS = [
  { id: 'from-emerald-600 via-teal-700 to-slate-950', label: 'Zümrüd' },
  { id: 'from-amber-500 via-rose-600 to-slate-950', label: 'Alov' },
  { id: 'from-cyan-600 via-sky-800 to-slate-950', label: 'Xəzər' },
  { id: 'from-fuchsia-700 via-purple-900 to-slate-950', label: 'Gecə' },
];

type ToolDrawerTab = 'filters' | 'text' | 'music' | 'tags';

export const CreatorStudioModal: React.FC<CreatorStudioModalProps> = ({
  isOpen,
  initialTab = 'reels',
  initialPublishAsStory = false,
  profile,
  zegoAppId = '1609394970',
  onClose,
  onPublishPost,
  onPublishStory,
  onGoLive,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<CreatorStudioTab>(initialTab);
  const [publishAsStory, setPublishAsStory] = useState<boolean>(initialPublishAsStory);
  const [activeTool, setActiveTool] = useState<ToolDrawerTab>('filters');

  // Shared Creative Metadata
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('Trend');
  const [selectedFilter, setSelectedFilter] = useState<StudioFilterId>('natural');
  const [lightBoost, setLightBoost] = useState(false);
  const [textOverlay, setTextOverlay] = useState('');
  const [textOverlayPos, setTextOverlayPos] = useState<'top' | 'center' | 'bottom'>('center');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('original');
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>(['#Trend']);

  // Post / Photo Carousel State
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [storyGradient, setStoryGradient] = useState(STORY_GRADIENTS[0].id);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [externalUrlDraft, setExternalUrlDraft] = useState('');

  // Reels / Video State
  const [videoUrl, setVideoUrl] = useState('');
  const [reelsMuted, setReelsMuted] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Camera & Recording State (used across Live tab + Camera Capture for Post/Reels)
  const [cameraOpenForMedia, setCameraOpenForMedia] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState(true);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  // Live Studio State
  const [liveTitle, setLiveTitle] = useState(`${profile.fullName} · Canlı Yayım`);
  const [liveCategory, setLiveCategory] = useState<string>(LIVE_STUDIO_CATEGORIES[0]);
  const [countdown, setCountdown] = useState<number | null>(null);

  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const audioStopRef = useRef<(() => void) | null>(null);
  const uploadTimerRef = useRef<number | null>(null);

  const stopAudioPreview = useCallback(() => {
    if (audioStopRef.current) {
      audioStopRef.current();
      audioStopRef.current = null;
    }
    setIsPlayingTrack(false);
  }, []);

  const stopCameraStream = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordSeconds(0);

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (cameraVideoRef.current) {
      cameraVideoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const resetAllState = useCallback(() => {
    stopAudioPreview();
    stopCameraStream();
    if (uploadTimerRef.current !== null) {
      window.clearInterval(uploadTimerRef.current);
      uploadTimerRef.current = null;
    }
    setTitle('');
    setCaption('');
    setCategory('Trend');
    setSelectedFilter('natural');
    setLightBoost(false);
    setTextOverlay('');
    setTextOverlayPos('center');
    setSelectedTrackId('original');
    setSelectedTags(['#Trend']);
    setPhotoUrls([]);
    setActiveSlideIdx(0);
    setVideoUrl('');
    setUploadProgress(null);
    setCameraOpenForMedia(false);
    setCameraError(null);
    setShowUrlInput(false);
    setExternalUrlDraft('');
    setCountdown(null);
  }, [stopAudioPreview, stopCameraStream]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setPublishAsStory(initialPublishAsStory);
      setLiveTitle(`${profile.fullName} · Canlı Yayım`);
      setCameraOpenForMedia(false);
      setCountdown(null);
    } else {
      resetAllState();
    }
  }, [initialPublishAsStory, initialTab, isOpen, profile.fullName, resetAllState]);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Bu brauzer kamera və mikrofon çəkilişini dəstəkləmir.');
        return null;
      }

      try {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1080 },
            height: { ideal: 1920 },
          },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        stream.getAudioTracks().forEach((t) => {
          t.enabled = !micMuted;
        });
        mediaStreamRef.current = stream;
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          cameraVideoRef.current.muted = true;
          await cameraVideoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
        return stream;
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Kamera icazəsi verilmədi. Brauzer ayarlarından kamera icazəsini açın.'
            : 'Kamera cihazı tapılmadı və ya başqa tətbiq tərəfindən istifadə olunur.';
        setCameraError(msg);
        setCameraReady(false);
        return null;
      }
    },
    [micMuted]
  );

  // Auto-open camera when on LIVE tab or when user taps Camera Capture in Post/Reels
  const needsCamera =
    isOpen &&
    (activeTab === 'live' ||
      (cameraOpenForMedia &&
        ((activeTab === 'post' && photoUrls.length === 0) ||
          (activeTab === 'reels' && !videoUrl))));

  useEffect(() => {
    if (needsCamera) {
      void startCamera(facingMode);
    } else {
      stopCameraStream();
    }
    return () => {
      if (!needsCamera) {
        stopCameraStream();
      }
    };
  }, [facingMode, needsCamera, startCamera, stopCameraStream]);

  // Countdown tick for Go Live (3 -> 2 -> 1 -> Live!)
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      const cleanLiveTitle = liveTitle.trim() || `${profile.fullName} · Canlı Yayım`;
      stopAudioPreview();
      stopCameraStream();
      setCountdown(null);
      onGoLive({
        title: cleanLiveTitle,
        category: liveCategory,
        filterId: selectedFilter,
        mirrored,
        lightBoost,
      });
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 950);
    return () => window.clearTimeout(timer);
  }, [
    countdown,
    lightBoost,
    liveCategory,
    liveTitle,
    mirrored,
    onGoLive,
    profile.fullName,
    selectedFilter,
    stopAudioPreview,
    stopCameraStream,
  ]);

  if (!isOpen) return null;

  const activeFilterCss = getStudioFilterCss(selectedFilter, lightBoost);
  const selectedTrack =
    STUDIO_AUDIO_TRACKS.find((t) => t.id === selectedTrackId) || STUDIO_AUDIO_TRACKS[0];

  const handleCloseStudio = () => {
    resetAllState();
    onClose();
  };

  const simulateFastUpload = (onDone: () => void) => {
    if (uploadTimerRef.current !== null) {
      window.clearInterval(uploadTimerRef.current);
    }
    setUploadProgress(15);
    let current = 15;
    uploadTimerRef.current = window.setInterval(() => {
      current = Math.min(100, current + 25);
      setUploadProgress(current);
      if (current >= 100) {
        if (uploadTimerRef.current !== null) {
          window.clearInterval(uploadTimerRef.current);
          uploadTimerRef.current = null;
        }
        window.setTimeout(() => {
          setUploadProgress(null);
          onDone();
        }, 180);
      }
    }, 70);
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    if (activeTab === 'reels') {
      const file = fileList[0];
      if (!file.type.startsWith('video/')) {
        onNotify('Reels bölməsi üçün yalnız video faylı seçin.', 'error');
        return;
      }
      setCameraOpenForMedia(false);
      simulateFastUpload(() => {
        if (file.size <= 4 * 1024 * 1024) {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              setVideoUrl(reader.result);
            }
          };
          reader.readAsDataURL(file);
        } else {
          setVideoUrl(URL.createObjectURL(file));
        }
      });
      e.target.value = '';
      return;
    }

    // POST / ŞƏKİL carousel up to 5 photos
    const validImages = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(1, 5 - photoUrls.length));

    if (validImages.length === 0) {
      onNotify('Yalnız şəkil faylları (JPG, PNG, WEBP) seçin.', 'error');
      return;
    }

    const oversized = validImages.find((f) => f.size > 4.5 * 1024 * 1024);
    if (oversized) {
      onNotify('Hər bir şəklin ölçüsü 4.5MB-dan kiçik olmalıdır.', 'error');
      return;
    }

    setCameraOpenForMedia(false);
    simulateFastUpload(() => {
      validImages.forEach((imgFile) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            const url = reader.result;
            setPhotoUrls((prev) => {
              const next = [...prev, url].slice(0, 5);
              setActiveSlideIdx(next.length - 1);
              return next;
            });
          }
        };
        reader.readAsDataURL(imgFile);
      });
    });
    e.target.value = '';
  };

  const handleCapturePhotoFromCamera = () => {
    const videoEl = cameraVideoRef.current;
    if (!videoEl || !cameraReady) {
      onNotify('Kamera hələ hazır deyil.', 'error');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth || 720;
    canvas.height = videoEl.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (mirrored && facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    if (activeFilterCss !== 'none') {
      ctx.filter = activeFilterCss;
    }
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const capturedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setPhotoUrls((prev) => {
      const next = [...prev, capturedDataUrl].slice(0, 5);
      setActiveSlideIdx(next.length - 1);
      return next;
    });
    setCameraOpenForMedia(false);
    onNotify('Şəkil çəkildi!', 'success');
  };

  const handleToggleVideoRecord = () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (recordTimerRef.current !== null) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setIsRecording(false);
      return;
    }

    const stream = mediaStreamRef.current;
    if (!stream) {
      onNotify('Kamera açılmayıb.', 'error');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      onNotify('Bu cihazda birbaşa video yazma dəstəklənmir. Qalereyadan yükləyin.', 'error');
      return;
    }

    try {
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };
      recorder.onstop = () => {
        if (recordedChunksRef.current.length === 0) return;
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const objectUrl = URL.createObjectURL(blob);
        setVideoUrl(objectUrl);
        setCameraOpenForMedia(false);
        onNotify('Reels videosu çəkildi və önizləməyə hazırdır!', 'success');
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setRecordSeconds(0);
      setIsRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      onNotify('Video çəkilişi başlada bilmədi. Zəhmət olmasa qalereyadan video seçin.', 'error');
    }
  };

  const handleFlipCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    setMirrored(next === 'user');
  };

  const handleToggleMic = () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
  };

  const handleSelectTrack = (trackId: string) => {
    if (trackId === selectedTrackId && isPlayingTrack) {
      stopAudioPreview();
      return;
    }
    stopAudioPreview();
    setSelectedTrackId(trackId);
    if (trackId !== 'original') {
      audioStopRef.current = playAudioTrackPreview(trackId);
      setIsPlayingTrack(true);
    }
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleApplyExternalUrl = () => {
    const clean = externalUrlDraft.trim();
    if (!clean) return;
    if (activeTab === 'reels') {
      setVideoUrl(clean);
      setCameraOpenForMedia(false);
    } else {
      setPhotoUrls((prev) => {
        const next = [...prev, clean].slice(0, 5);
        setActiveSlideIdx(next.length - 1);
        return next;
      });
      setCameraOpenForMedia(false);
    }
    setExternalUrlDraft('');
    setShowUrlInput(false);
  };

  const handlePublishMedia = () => {
    const cleanTitle = title.trim();
    const tagsSuffix =
      selectedTags.length > 0
        ? selectedTags.filter((t) => !caption.includes(t)).join(' ')
        : '';
    const mergedCaption = [caption.trim(), tagsSuffix].filter(Boolean).join(' ').trim();

    if (publishAsStory) {
      if (activeTab === 'reels' && !videoUrl) {
        onNotify('Status üçün video seçin və ya çəkin.', 'error');
        return;
      }
      if (activeTab === 'post' && photoUrls.length === 0 && !mergedCaption) {
        onNotify('Status üçün şəkil seçin və ya mətn yazın.', 'error');
        return;
      }

      const storyOk = onPublishStory({
        mediaType:
          activeTab === 'reels'
            ? 'video'
            : photoUrls.length > 0
            ? 'image'
            : 'text',
        mediaUrl: activeTab === 'reels' ? videoUrl : photoUrls[0],
        text: mergedCaption || cleanTitle || undefined,
        bgGradient: storyGradient,
      });
      if (storyOk !== false) {
        handleCloseStudio();
      }
      return;
    }

    if (activeTab === 'reels') {
      if (!videoUrl && !mergedCaption && !cleanTitle) {
        onNotify('Reels paylaşmaq üçün video yükləyin və ya çəkin.', 'error');
        return;
      }
      const ok = onPublishPost({
        title: cleanTitle || 'Yeni Reels Videosu',
        caption: mergedCaption,
        category,
        mediaType: videoUrl ? 'short' : 'post',
        mediaKind: videoUrl ? 'video' : 'text',
        videoUrl: videoUrl || undefined,
        filterId: selectedFilter,
        textOverlay: textOverlay.trim() || undefined,
        textOverlayPos,
        audioTrack:
          selectedTrack.id !== 'original'
            ? `${selectedTrack.label} · ${selectedTrack.artist}`
            : undefined,
        hashtags: selectedTags,
      });
      if (ok !== false) handleCloseStudio();
      return;
    }

    // POST / ŞƏKİL
    if (photoUrls.length === 0 && !mergedCaption && !cleanTitle) {
      onNotify('Paylaşım üçün ən azı bir şəkil və ya mətn əlavə edin.', 'error');
      return;
    }
    const ok = onPublishPost({
      title: cleanTitle,
      caption: mergedCaption,
      category,
      mediaType: 'post',
      mediaKind: photoUrls.length > 0 ? 'image' : 'text',
      imageUrl: photoUrls[0] || undefined,
      carouselImages: photoUrls.length > 1 ? photoUrls : undefined,
      filterId: selectedFilter,
      textOverlay: textOverlay.trim() || undefined,
      textOverlayPos,
      audioTrack:
        selectedTrack.id !== 'original'
          ? `${selectedTrack.label} · ${selectedTrack.artist}`
          : undefined,
      hashtags: selectedTags,
    });
    if (ok !== false) handleCloseStudio();
  };

  const handleStartCountdown = () => {
    if (countdown !== null) return;
    setCountdown(3);
  };

  const overlayPosClass =
    textOverlayPos === 'top'
      ? 'top-16'
      : textOverlayPos === 'bottom'
      ? 'bottom-20'
      : 'top-1/2 -translate-y-1/2';

  const currentPhoto = photoUrls[activeSlideIdx] || photoUrls[0] || '';
  const formatSeconds = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070B14] text-slate-100 flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="PulTok Yaradıcı Studiyası"
    >
      {/* Top Studio Header Bar */}
      <header className="shrink-0 h-14 px-3 sm:px-6 border-b border-white/10 bg-[#0B0F19]/90 backdrop-blur-xl flex items-center justify-between gap-3 z-20 pt-[env(safe-area-inset-top)]">
        <button
          type="button"
          onClick={handleCloseStudio}
          aria-label="Studiyanı bağla"
          className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Bağla</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
            PulTok Yaradıcı Studiyası
          </h2>
        </div>

        {activeTab === 'live' ? (
          <div className="w-8 shrink-0" aria-hidden="true" />
        ) : (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#131A2A] border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setPublishAsStory(false)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                !publishAsStory
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Axın (+5)
            </button>
            <button
              type="button"
              onClick={() => setPublishAsStory(true)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                publishAsStory
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Status
            </button>
          </div>
        )}
      </header>

      {/* Main Responsive Stage: Left Preview Viewport + Right/Bottom Controls */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_410px] overflow-hidden">
        {/* LEFT: Full-Screen Camera / Media Preview Canvas */}
        <div className="relative flex-1 min-h-[44dvh] lg:min-h-0 bg-black flex items-center justify-center overflow-hidden p-2 sm:p-5">
          {/* LIVE STUDIO STAGE */}
          {activeTab === 'live' && (
            <div className="relative w-full h-full max-w-[460px] lg:max-w-[540px] max-h-full rounded-3xl overflow-hidden border border-emerald-400/25 bg-[#0B0F19] shadow-[0_0_50px_rgba(16,185,129,0.16)] flex items-center justify-center">
              <video
                ref={cameraVideoRef}
                autoPlay
                playsInline
                muted
                style={{ filter: activeFilterCss }}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  cameraReady ? 'opacity-100' : 'opacity-0'
                } ${mirrored ? 'scale-x-[-1]' : ''}`}
              />

              {!cameraReady && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-gradient-to-br from-[#0B0F19] via-[#111E2D] to-[#0B0F19]">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-24 h-24 rounded-full object-cover border-2 border-emerald-400"
                  />
                  <p className="text-sm font-semibold text-white">
                    {cameraError || 'Canlı yayım kamerası hazırlanır...'}
                  </p>
                  {cameraError && (
                    <button
                      type="button"
                      onClick={() => void startCamera(facingMode)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold hover:bg-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Kameranı Yenidən Aç</span>
                    </button>
                  )}
                </div>
              )}

              {/* Readability Gradients */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

              {/* Top-Left Broadcaster Glass Pill */}
              <div className="absolute top-3.5 left-3.5 right-16 flex items-center gap-2.5 z-10">
                <div className="flex items-center gap-2 rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-1.5 min-w-0">
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    className="w-8 h-8 rounded-full object-cover border border-emerald-400 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{profile.fullName}</p>
                    <p className="text-[10px] text-emerald-300 truncate">
                      Kamera Önizləmə · {liveCategory}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right-Side Glassmorphism Controls (Flip, Mic, Mirror, Light/Filter) */}
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col items-center gap-3 z-20">
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span className="w-11 h-11 rounded-2xl bg-black/55 backdrop-blur-md border border-white/20 text-white group-hover:border-emerald-400 flex items-center justify-center transition-colors">
                    <SwitchCamera className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-semibold text-white">Çevir</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleMic}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className={`w-11 h-11 rounded-2xl backdrop-blur-md border flex items-center justify-center transition-colors ${
                      micMuted
                        ? 'bg-rose-600/80 border-rose-400 text-white'
                        : 'bg-black/55 border-white/20 text-white group-hover:border-emerald-400'
                    }`}
                  >
                    {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </span>
                  <span className="text-[10px] font-semibold text-white">
                    {micMuted ? 'Səssiz' : 'Mikrofon'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setMirrored((m) => !m)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className={`w-11 h-11 rounded-2xl backdrop-blur-md border flex items-center justify-center transition-colors ${
                      mirrored
                        ? 'bg-emerald-500/30 border-emerald-400 text-emerald-300'
                        : 'bg-black/55 border-white/20 text-white'
                    }`}
                  >
                    <FlipHorizontal2 className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-semibold text-white">Güzgü</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLightBoost((l) => !l)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span
                    className={`w-11 h-11 rounded-2xl backdrop-blur-md border flex items-center justify-center transition-colors ${
                      lightBoost
                        ? 'bg-amber-400/30 border-amber-300 text-amber-300'
                        : 'bg-black/55 border-white/20 text-white'
                    }`}
                  >
                    <Sun className="w-5 h-5" />
                  </span>
                  <span className="text-[10px] font-semibold text-white">İşıq</span>
                </button>
              </div>

              {/* Filter Quick Strip at bottom of mobile live view */}
              <div className="lg:hidden absolute inset-x-3 bottom-3 z-20 space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {STUDIO_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFilter(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold backdrop-blur-md border shrink-0 cursor-pointer ${
                        selectedFilter === f.id
                          ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                          : 'bg-black/55 text-slate-200 border-white/15'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3-2-1 Dramatic Go Live Countdown Overlay */}
              {countdown !== null && (
                <div className="absolute inset-0 z-30 bg-black/65 backdrop-blur-sm flex flex-col items-center justify-center space-y-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                    Canlı Yayım Başlayır
                  </span>
                  <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-emerald-400 via-teal-400 to-amber-400 text-slate-950 font-display text-6xl font-extrabold flex items-center justify-center shadow-[0_0_45px_rgba(16,185,129,0.75)] animate-pulse">
                    {countdown > 0 ? countdown : '▶'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* REELS (9:16) or POST / PHOTO STAGE */}
          {activeTab !== 'live' && (
            <div
              className={`relative w-full max-h-full rounded-3xl overflow-hidden border border-white/15 bg-[#0B0F19] shadow-2xl flex items-center justify-center ${
                activeTab === 'reels'
                  ? 'aspect-[9/16] max-w-[360px] sm:max-w-[400px]'
                  : 'max-w-[520px] aspect-[4/5] sm:aspect-square'
              }`}
            >
              {/* Upload Progress Overlay */}
              {uploadProgress !== null && (
                <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 space-y-3">
                  <Upload className="w-8 h-8 text-emerald-400 animate-bounce" />
                  <p className="text-sm font-bold text-white">
                    Media hazırlanır... {uploadProgress}%
                  </p>
                  <div className="w-56 h-2.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${uploadProgress}%` }}
                      className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-100"
                    />
                  </div>
                </div>
              )}

              {/* Camera Mode inside Post / Reels */}
              {cameraOpenForMedia &&
              ((activeTab === 'reels' && !videoUrl) ||
                (activeTab === 'post' && photoUrls.length === 0)) ? (
                <>
                  <video
                    ref={cameraVideoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ filter: activeFilterCss }}
                    className={`w-full h-full object-cover ${
                      mirrored ? 'scale-x-[-1]' : ''
                    }`}
                  />
                  {cameraError && (
                    <div className="absolute inset-0 bg-[#0B0F19]/90 flex flex-col items-center justify-center p-6 text-center space-y-3">
                      <p className="text-xs sm:text-sm text-rose-300">{cameraError}</p>
                      <button
                        type="button"
                        onClick={() => setCameraOpenForMedia(false)}
                        className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold cursor-pointer"
                      >
                        Qalereya Seçiminə Qayıt
                      </button>
                    </div>
                  )}

                  {/* Recording Timer Pill */}
                  {isRecording && (
                    <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-mono-num font-bold inline-flex items-center gap-1.5 shadow-lg">
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      <span>{formatSeconds(recordSeconds)}</span>
                    </div>
                  )}

                  {/* Top Camera Utility Bar */}
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-20">
                    <button
                      type="button"
                      onClick={handleFlipCamera}
                      aria-label="Kameranı çevir"
                      className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    >
                      <SwitchCamera className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMirrored((m) => !m)}
                      aria-label="Güzgü effekti"
                      className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer ${
                        mirrored
                          ? 'bg-emerald-500/30 border-emerald-400 text-emerald-300'
                          : 'bg-black/55 border-white/20 text-white'
                      }`}
                    >
                      <FlipHorizontal2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraOpenForMedia(false)}
                      aria-label="Kameranı bağla"
                      className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Shutter / Record Button */}
                  <div className="absolute bottom-5 inset-x-0 flex items-center justify-center z-20">
                    {activeTab === 'post' ? (
                      <button
                        type="button"
                        onClick={handleCapturePhotoFromCamera}
                        aria-label="Şəkil çək"
                        className="w-16 h-16 rounded-full border-4 border-white bg-emerald-400/90 hover:scale-105 active:scale-95 transition-transform flex items-center justify-center text-slate-950 shadow-xl cursor-pointer"
                      >
                        <Camera className="w-6 h-6" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleVideoRecord}
                        aria-label={isRecording ? 'Çəkilişi dayandır' : 'Video çəkilişə başla'}
                        className={`w-16 h-16 rounded-full border-4 border-white flex items-center justify-center transition-all shadow-xl cursor-pointer ${
                          isRecording
                            ? 'bg-rose-600 text-white scale-110'
                            : 'bg-rose-500/90 hover:scale-105 text-white'
                        }`}
                      >
                        {isRecording ? (
                          <Square className="w-6 h-6 fill-current" />
                        ) : (
                          <Video className="w-6 h-6" />
                        )}
                      </button>
                    )}
                  </div>
                </>
              ) : activeTab === 'reels' && videoUrl ? (
                /* REELS LIVE VIDEO PREVIEW */
                <div className="relative w-full h-full bg-black">
                  <video
                    src={videoUrl}
                    autoPlay
                    loop
                    playsInline
                    muted={reelsMuted}
                    style={{ filter: activeFilterCss }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-20">
                    <button
                      type="button"
                      onClick={() => setReelsMuted((m) => !m)}
                      aria-label={reelsMuted ? 'Səsi aç' : 'Səsi bağla'}
                      className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer"
                    >
                      {reelsMuted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoUrl('')}
                      aria-label="Videonu sil"
                      className="w-10 h-10 rounded-full bg-rose-600/80 backdrop-blur-md border border-rose-400/50 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : activeTab === 'post' && photoUrls.length > 0 ? (
                /* POST PHOTO / CAROUSEL PREVIEW */
                <div className="relative w-full h-full bg-black">
                  <img
                    src={currentPhoto}
                    alt="Paylaşım önizləməsi"
                    style={{ filter: activeFilterCss }}
                    className="w-full h-full object-cover"
                  />

                  {/* Carousel Navigation */}
                  {photoUrls.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlideIdx((i) =>
                            i === 0 ? photoUrls.length - 1 : i - 1
                          )
                        }
                        aria-label="Əvvəlki şəkil"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center z-20 cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlideIdx((i) => (i + 1) % photoUrls.length)
                        }
                        aria-label="Növbəti şəkil"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center z-20 cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>

                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md z-20">
                        {photoUrls.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setActiveSlideIdx(idx)}
                            aria-label={`Slayd ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === activeSlideIdx
                                ? 'w-5 bg-emerald-400'
                                : 'w-1.5 bg-white/45'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Add more carousel photos / Delete current slide */}
                  <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-20">
                    {photoUrls.length < 5 && (
                      <label
                        title="Karuselə şəkil əlavə et"
                        className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-emerald-400/45 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>+{5 - photoUrls.length}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFilesSelected}
                          className="hidden"
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoUrls((prev) => {
                          const filtered = prev.filter((_, idx) => idx !== activeSlideIdx);
                          setActiveSlideIdx(0);
                          return filtered;
                        });
                      }}
                      aria-label="Şəkli sil"
                      className="w-9 h-9 rounded-full bg-rose-600/85 border border-rose-400/50 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* EMPTY CAPTURE / GALLERY UPLOAD LAUNCHPAD */
                <div
                  className={`w-full h-full p-5 sm:p-6 flex flex-col items-center justify-center text-center space-y-4 ${
                    publishAsStory
                      ? `bg-gradient-to-br ${storyGradient}`
                      : 'bg-gradient-to-br from-[#0F172A] via-[#0B1F1C] to-[#0B0F19]'
                  }`}
                >
                  <div className="w-16 h-16 rounded-2xl bg-emerald-400/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center">
                    {activeTab === 'reels' ? (
                      <Film className="w-8 h-8" />
                    ) : (
                      <ImagePlus className="w-8 h-8" />
                    )}
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <h3 className="font-display text-base sm:text-lg font-bold text-white">
                      {activeTab === 'reels'
                        ? '9:16 Şaquli Reels Çək və ya Yüklə'
                        : 'Şəkil / Karusel Çək və ya Seç'}
                    </h3>
                    <p className="text-xs text-slate-300/85">
                      {activeTab === 'reels'
                        ? 'Kameradan canlı qısa video çək və ya qalereyadan video seç.'
                        : '1-dən 5-ə qədər foto seçərək Instagram üslublu karusel yarada bilərsən.'}
                    </p>
                  </div>

                  <div className="w-full max-w-xs grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCameraOpenForMedia(true)}
                      className="py-3 px-3 rounded-2xl bg-emerald-400 text-slate-950 text-xs font-extrabold hover:bg-emerald-300 inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/20"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Kamera ilə Çək</span>
                    </button>

                    <label className="py-3 px-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-4 h-4 text-amber-300" />
                      <span>Qalereya</span>
                      <input
                        type="file"
                        accept={activeTab === 'reels' ? 'video/*' : 'image/*'}
                        multiple={activeTab === 'post'}
                        onChange={handleFilesSelected}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowUrlInput((v) => !v)}
                    className="text-[11px] font-medium text-slate-300 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Və ya birbaşa media linki yapışdır</span>
                  </button>

                  {showUrlInput && (
                    <div className="w-full max-w-xs flex items-center gap-1.5">
                      <input
                        type="url"
                        value={externalUrlDraft}
                        onChange={(e) => setExternalUrlDraft(e.target.value)}
                        placeholder={
                          activeTab === 'reels'
                            ? 'https://.../video.mp4'
                            : 'https://.../foto.jpg'
                        }
                        className="flex-1 min-w-0 rounded-xl border border-white/15 bg-[#0B0F19] px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyExternalUrl}
                        className="px-3 py-2 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Əlavə
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Live Text Overlay Preview on Post/Reels Media */}
              {textOverlay.trim() && (
                <div
                  className={`pointer-events-none absolute inset-x-4 flex justify-center z-10 ${overlayPosClass}`}
                >
                  <span className="px-4 py-1.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/20 text-white font-display text-sm sm:text-base font-bold text-center shadow-lg max-w-full break-words">
                    {textOverlay}
                  </span>
                </div>
              )}

              {/* Selected Music Track Badge on Preview */}
              {selectedTrack.id !== 'original' && (
                <div className="pointer-events-none absolute left-3 bottom-3 z-10 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 inline-flex items-center gap-1.5 max-w-[75%]">
                  <Music2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">
                    {selectedTrack.label} · {selectedTrack.artist}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT / BOTTOM INSPECTOR PANEL: Studio Creative Tools & Publish CTA */}
        <aside className="shrink-0 lg:shrink bg-[#0F1624] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col max-h-[44dvh] lg:max-h-none overflow-y-auto">
          {activeTab === 'live' ? (
            /* LIVE BROADCAST PRE-FLIGHT PANEL */
            <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Canlı Yayım Hazırlığı
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Başlıq və kateqoriya seçin, 3-2-1 geri sayımdan sonra canlı yayım başlasın.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Canlı Yayım Başlığı
                  </label>
                  <input
                    type="text"
                    value={liveTitle}
                    onChange={(e) => setLiveTitle(e.target.value)}
                    placeholder="Məs: Bakıdan canlı söhbət və musiqi!"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Kateqoriya
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {LIVE_STUDIO_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setLiveCategory(cat)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          liveCategory === cat
                            ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                            : 'bg-[#0B0F19] border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desktop Filter Selector for Live Camera */}
                <div className="hidden lg:block space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Kamera Filtri</span>
                    <button
                      type="button"
                      onClick={() => setLightBoost((l) => !l)}
                      className={`text-[11px] font-semibold cursor-pointer ${
                        lightBoost ? 'text-amber-300' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lightBoost ? 'İşıq Gücləndirmə: Açıq' : 'İşıq Gücləndirmə: Bağlı'}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {STUDIO_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFilter(f.id)}
                        className={`py-2 rounded-xl border text-[11px] font-semibold transition-all cursor-pointer ${
                          selectedFilter === f.id
                            ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300'
                            : 'border-white/10 bg-[#0B0F19] text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-200 space-y-1">
                  <p className="font-bold text-emerald-300">
                    Canlı Yayım Üstünlükləri Aktivdir
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Yayım zamanı Top Donor tac nişanı, VIP giriş effekti, canlı şərhlər və ürək
                    animasiyaları avtomatik aktiv olacaq.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={countdown !== null}
                onClick={handleStartCountdown}
                className="mt-4 w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400 text-slate-950 font-display text-sm sm:text-base font-extrabold shadow-[0_0_28px_rgba(16,185,129,0.45)] hover:brightness-110 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Radio className="w-5 h-5" />
                <span>
                  {countdown !== null
                    ? `BAŞLAYIR (${countdown})...`
                    : 'CANLI YAYIMA BAŞLA'}
                </span>
              </button>
            </div>
          ) : (
            /* POST / REELS CREATIVE TOOLS & METADATA PANEL */
            <div className="p-4 sm:p-5 space-y-3.5">
              {/* Tool Sub-Tabs: Filtrlər, Yazı, Musiqi, Teqlər */}
              <div className="grid grid-cols-4 gap-1.5 bg-[#0B0F19] p-1 rounded-xl border border-white/10">
                {(
                  [
                    {
                      id: 'filters',
                      label: 'Filtrlər',
                      icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
                    },
                    { id: 'text', label: 'Yazı', icon: <Type className="w-3.5 h-3.5" /> },
                    { id: 'music', label: 'Musiqi', icon: <Music2 className="w-3.5 h-3.5" /> },
                    { id: 'tags', label: 'Teqlər', icon: <Hash className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTool(t.id)}
                    className={`py-2 px-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      activeTool === t.id
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>

              {/* Active Tool Drawer */}
              {activeTool === 'filters' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Rəng Filtrləri</span>
                    <button
                      type="button"
                      onClick={() => setLightBoost((l) => !l)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                        lightBoost ? 'text-amber-300' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>{lightBoost ? 'İşıq +18% Açıq' : 'İşıq Artır'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {STUDIO_FILTERS.map((f) => {
                      const active = selectedFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setSelectedFilter(f.id)}
                          className={`rounded-xl p-1.5 border text-center space-y-1 transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-400 bg-emerald-400/15'
                              : 'border-white/10 bg-[#0B0F19] hover:border-white/25'
                          }`}
                        >
                          <div
                            className={`h-7 w-full rounded-lg bg-gradient-to-tr ${f.swatchClass}`}
                          />
                          <span
                            className={`block text-[10px] font-semibold truncate ${
                              active ? 'text-emerald-300' : 'text-slate-300'
                            }`}
                          >
                            {f.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTool === 'text' && (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="Foto və ya videonun üzərinə yazı yazın..."
                    className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-3.5 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-slate-400">Mövqe:</span>
                    {(
                      [
                        { id: 'top', label: 'Yuxarı' },
                        { id: 'center', label: 'Mərkəz' },
                        { id: 'bottom', label: 'Aşağı' },
                      ] as const
                    ).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => setTextOverlayPos(pos.id)}
                        className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                          textOverlayPos === pos.id
                            ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                            : 'bg-[#0B0F19] border-white/10 text-slate-300'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTool === 'music' && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {STUDIO_AUDIO_TRACKS.map((track) => {
                    const selected = selectedTrackId === track.id;
                    const playingThis = selected && isPlayingTrack;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleSelectTrack(track.id)}
                        className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-emerald-400/60 bg-emerald-400/10'
                            : 'border-white/10 bg-[#0B0F19] hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{track.label}</p>
                          <p className="text-[10px] text-slate-400 truncate">{track.artist}</p>
                        </div>
                        <span className="w-7 h-7 rounded-lg bg-white/10 text-emerald-300 flex items-center justify-center shrink-0">
                          {track.id === 'original' ? (
                            selected ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Music2 className="w-3.5 h-3.5" />
                            )
                          ) : playingThis ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTool === 'tags' && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-300">Hazır Trend Teqləri</p>
                  <div className="flex flex-wrap gap-1.5">
                    {STUDIO_HASHTAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleToggleTag(tag)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                              : 'bg-[#0B0F19] border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Title + Category + Caption */}
              {!publishAsStory && (
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Başlıq..."
                    className="col-span-2 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-xs sm:text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    aria-label="Kateqoriya"
                    className="rounded-xl border border-white/10 bg-[#0B0F19] px-2.5 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="Trend">Trend</option>
                    <option value="Bakı">Bakı</option>
                    <option value="Musiqi">Musiqi</option>
                    <option value="Oyun">Oyun</option>
                    <option value="Gündəlik">Gündəlik</option>
                  </select>
                </div>
              )}

              <textarea
                rows={2}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={
                  publishAsStory
                    ? 'Status / Hekayə mətni yazın...'
                    : 'Təsvir və fikirlərinizi yazın...'
                }
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3.5 py-2 text-xs sm:text-sm text-white focus:border-emerald-400 focus:outline-none resize-none"
              />

              {publishAsStory && photoUrls.length === 0 && activeTab === 'post' && (
                <div className="flex items-center gap-2">
                  {STORY_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setStoryGradient(g.id)}
                      title={g.label}
                      className={`h-7 flex-1 rounded-lg bg-gradient-to-br ${g.id} border-2 cursor-pointer ${
                        storyGradient === g.id ? 'border-white' : 'border-transparent opacity-70'
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Publish Action Button */}
              <button
                type="button"
                onClick={handlePublishMedia}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-amber-400 text-slate-950 font-display text-xs sm:text-sm font-extrabold hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
              >
                {publishAsStory
                  ? 'Status / Hekayə Paylaş'
                  : activeTab === 'reels'
                  ? 'Reels Videonu Dərc Et (+5 Sikkə)'
                  : 'Paylaşımı Dərc Et (+5 Sikkə)'}
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Bottom 3-Tab Switcher (POST / ŞƏKİL · VİDEO / REELS · CANLI YAYIM) */}
      <nav
        aria-label="Yaradıcı Studiyası Rejimləri"
        className="shrink-0 border-t border-white/10 bg-[#0B0F19]/95 backdrop-blur-xl px-3 sm:px-6 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-2 z-20"
      >
        {(
          [
            {
              id: 'post',
              label: 'POST / ŞƏKİL',
              icon: <ImagePlus className="w-4 h-4 shrink-0" />,
            },
            {
              id: 'reels',
              label: 'VİDEO / REELS',
              icon: <Film className="w-4 h-4 shrink-0" />,
            },
            {
              id: 'live',
              label: 'CANLI YAYIM',
              icon: <Radio className="w-4 h-4 shrink-0" />,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setCameraOpenForMedia(false);
                if (tab.id === 'live') {
                  setPublishAsStory(false);
                }
              }}
              className={`min-h-[44px] px-2 rounded-2xl text-[11px] sm:text-xs font-extrabold tracking-wide inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? tab.id === 'live'
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-[0_0_18px_rgba(16,185,129,0.45)]'
                    : 'bg-white text-slate-950 shadow-md'
                  : 'bg-[#131A2A] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
