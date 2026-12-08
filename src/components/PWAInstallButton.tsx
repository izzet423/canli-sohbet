import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  PlusSquare,
  RefreshCw,
  Share,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface IOSInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const IOSInstallGuideModal: React.FC<IOSInstallGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      data-guest-allowed="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="iOS / iPhone Quraşdırma Təlimatı"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#131A2A] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
              <Zap className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-amber-400">
                PulTok v2.0 · Safari Tətbiq Quraşdırıcısı
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                Tətbiqi Quraşdır / 1 Kliklə Yüklə
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
          <p className="text-[11px] font-semibold text-slate-300 text-center">
            Brauzerin menyusundan &apos;Əsas ekrana əlavə et&apos; / &apos;Add to Home Screen&apos; seçin:
          </p>
          <div className="rounded-xl border border-white/10 bg-[#182032] px-3 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400 font-mono-num">pultok.com</span>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_0_16px_rgba(251,191,36,0.45)] animate-pulse">
                <Share className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Paylaş</span>
              </span>
            </div>
          </div>
        </div>

        <ol className="space-y-3 text-xs sm:text-sm text-slate-200">
          <li className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B0F19] p-3">
            <span className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
              1
            </span>
            <div className="space-y-1">
              <p className="font-semibold text-white flex flex-wrap items-center gap-1.5">
                <span>Safari-də Paylaş (Share) düyməsinə toxunun</span>
                <Share className="w-4 h-4 text-amber-400 inline" />
              </p>
              <p className="text-[11px] text-slate-400">
                Ekranın altındakı Paylaş menyusunu açın.
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B0F19] p-3">
            <span className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
              2
            </span>
            <div className="space-y-1">
              <p className="font-semibold text-white flex flex-wrap items-center gap-1.5">
                <span>Əsas ekrana əlavə et (Add to Home Screen)</span>
                <PlusSquare className="w-4 h-4 text-amber-400 inline" />
              </p>
              <p className="text-[11px] text-slate-400">
                Menyuda &quot;Əsas ekrana əlavə et&quot; / &quot;Add to Home Screen&quot; seçin.
              </p>
            </div>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-amber-400 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
        >
          Anladım
        </button>
      </div>
    </div>
  );
};

export const PWAInstallGuideModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      data-guest-allowed="true"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="PWA / WebAPK Quraşdırma Təlimatı"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-400/40 bg-[#131A2A] p-5 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-amber-400">
                PulTok v2.0 · Rəsmi PWA / WebAPK
              </p>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                Əsas Ekrana Quraşdır
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-slate-200">
          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B0F19] p-3">
            <span className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
              1
            </span>
            <p className="leading-relaxed text-slate-200">
              Brauzerin menyusundan (yuxarı sağdakı 3 nöqtə ⋮) &apos;Əsas ekrana əlavə et&apos; / &apos;Add to Home Screen&apos; və ya &apos;Tətbiqi quraşdır&apos; seçimini edin.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B0F19] p-3">
            <span className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
              2
            </span>
            <p className="leading-relaxed text-slate-200 flex items-center gap-1.5">
              <span>PulTok cihazınıza heç bir xəbərdarlıq olmadan birbaşa tətbiq kimi quraşdırılacaq.</span>
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-amber-200">
          <RefreshCw className="w-3.5 h-3.5 shrink-0 text-amber-400" />
          <span>Bloksuz, sürətli və avtomatik yenilənən WebAPK texnologiyası.</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-amber-400 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
        >
          Anladım
        </button>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
  compact?: boolean;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  compact = false,
  onNotify,
  onInstalled,
}) => {
  const { isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showPWAGuide, setShowPWAGuide] = useState(false);
  const [visualToastActive, setVisualToastActive] = useState(false);

  // Auto-hide 2-second visual instruction toast
  useEffect(() => {
    if (!visualToastActive) return;
    const timer = setTimeout(() => {
      setVisualToastActive(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [visualToastActive]);

  if (isInstalled) {
    return null;
  }

  const handleMainInstallClick = async () => {
    if (isIOS) {
      setVisualToastActive(true);
      setShowIOSGuide(true);
      return;
    }

    const accepted = await install();
    if (accepted) {
      onInstalled?.();
      onNotify?.('PulTok tətbiqi ana ekranınıza quraşdırıldı!', 'success');
    } else {
      setVisualToastActive(true);
      setShowPWAGuide(true);
    }
  };

  return (
    <>
      {visualToastActive && (
        <div
          data-guest-allowed="true"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-slate-900/95 border-2 border-amber-400 text-amber-200 px-4 py-3 rounded-2xl shadow-[0_10px_35px_rgba(251,191,36,0.4)] text-xs sm:text-sm font-bold flex items-center gap-2.5 animate-bounce max-w-[calc(100vw-2rem)]"
        >
          <Zap className="w-5 h-5 text-amber-400 fill-amber-400 shrink-0" />
          <span>Brauzerin menyusundan &apos;Əsas ekrana əlavə et&apos; / &apos;Add to Home Screen&apos; seçin</span>
        </div>
      )}

      <button
        type="button"
        data-guest-allowed="true"
        onClick={handleMainInstallClick}
        className={
          variant === 'card'
            ? 'w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs sm:text-sm font-extrabold hover:from-amber-300 hover:to-yellow-200 transition-all shadow-[0_0_20px_rgba(251,191,36,0.3)] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer'
            : compact
            ? 'h-8 sm:h-9 px-2 sm:px-3 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:from-amber-300 hover:to-yellow-200 text-[11px] sm:text-xs font-extrabold transition-all inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_15px_rgba(251,191,36,0.28)]'
            : 'h-9 px-3 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:from-amber-300 hover:to-yellow-200 text-xs font-extrabold transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_15px_rgba(251,191,36,0.28)]'
        }
        title="Tətbiqi Quraşdır / 1 Kliklə Yüklə"
      >
        <Zap className="w-3.5 h-3.5 text-slate-950 fill-slate-950 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          Tətbiqi Quraşdır / 1 Kliklə Yüklə
        </span>
        {compact && <span className="sm:hidden">1 Kliklə Yüklə</span>}
      </button>

      <IOSInstallGuideModal
        isOpen={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
      />

      <PWAInstallGuideModal
        isOpen={showPWAGuide}
        onClose={() => setShowPWAGuide(false)}
      />
    </>
  );
};
