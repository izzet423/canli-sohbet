import React, { useEffect, useState } from 'react';
import { X, Zap } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { isApkWebView } from '../lib/environment';
import type { ApkConfig } from '../types/pultok';
import { IOSInstallGuideModal, PWAInstallGuideModal } from './PWAInstallButton';

interface ApkDownloadCardProps {
  apkConfig: ApkConfig;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  variant?: 'card' | 'banner';
}

export const ApkDownloadCard: React.FC<ApkDownloadCardProps> = ({
  apkConfig,
  onNotify,
  variant = 'card',
}) => {
  const { isInstalled, isIOS, install } = usePWAInstall();
  const [showPWAGuide, setShowPWAGuide] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [visualToastActive, setVisualToastActive] = useState(false);

  // Auto-hide 2-second visual instruction toast
  useEffect(() => {
    if (!visualToastActive) return;
    const timer = setTimeout(() => {
      setVisualToastActive(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [visualToastActive]);

  if (isInstalled || isApkWebView()) return null;
  if (variant === 'banner' && bannerDismissed) return null;

  const handleMainInstallClick = async () => {
    if (isIOS) {
      setVisualToastActive(true);
      setShowIOSModal(true);
      return;
    }

    const accepted = await install();
    if (accepted) {
      onNotify(
        'PulTok tətbiqi ana ekranınıza quraşdırıldı! Bütün yeniləmələr avtomatik sinxronlaşacaq.',
        'success'
      );
    } else {
      setVisualToastActive(true);
      setShowPWAGuide(true);
    }
  };

  if (variant === 'banner') {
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

        <section
          data-guest-allowed="true"
          aria-label="PulTok Mobil Tətbiq"
          className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#131A2A] via-[#1B1926] to-[#131A2A] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
              <Zap className="w-5 h-5 text-amber-400 fill-amber-400 animate-pulse" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-amber-400 flex items-center gap-1.5">
                <span>PulTok {apkConfig.version}</span>
                <span>·</span>
                <span>Birbaşa PWA / WebAPK</span>
              </p>
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                Tətbiqi Quraşdır / 1 Kliklə Yüklə
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-guest-allowed="true"
              onClick={handleMainInstallClick}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold hover:from-amber-300 hover:to-yellow-200 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-[0_0_18px_rgba(251,191,36,0.3)]"
            >
              <Zap className="w-3.5 h-3.5 text-slate-950 fill-slate-950" />
              <span>Tətbiqi Quraşdır / 1 Kliklə Yüklə</span>
            </button>

            <button
              type="button"
              data-guest-allowed="true"
              onClick={() => setBannerDismissed(true)}
              aria-label="Bağla"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>

        <IOSInstallGuideModal
          isOpen={showIOSModal}
          onClose={() => setShowIOSModal(false)}
        />
        <PWAInstallGuideModal
          isOpen={showPWAGuide}
          onClose={() => setShowPWAGuide(false)}
        />
      </>
    );
  }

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

      <section
        data-guest-allowed="true"
        aria-label="PulTok Mobil Tətbiq Quraşdırılması"
        className="rounded-2xl border border-amber-400/35 bg-[#131A2A] p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
              <Zap className="w-5 h-5 text-amber-400 fill-amber-400 animate-pulse" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-amber-400">
                PulTok {apkConfig.version} · Birbaşa PWA / WebAPK
              </p>
              <h2 className="font-display text-base font-bold text-white truncate">
                PulTok Mobil Tətbiq
              </h2>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          PulTok tətbiqini birbaşa telefonunuza (Android / iOS / Desktop) 1 kliklə quraşdırın. Heç bir xəbərdarlıq olmadan bloksuz və sürətli işləyir.
        </p>

        <button
          type="button"
          data-guest-allowed="true"
          onClick={handleMainInstallClick}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs sm:text-sm font-extrabold hover:from-amber-300 hover:to-yellow-200 transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_22px_rgba(251,191,36,0.35)]"
        >
          <Zap className="w-4 h-4 text-slate-950 fill-slate-950 animate-pulse" />
          <span>Tətbiqi Quraşdır / 1 Kliklə Yüklə</span>
        </button>
      </section>

      <IOSInstallGuideModal
        isOpen={showIOSModal}
        onClose={() => setShowIOSModal(false)}
      />

      <PWAInstallGuideModal
        isOpen={showPWAGuide}
        onClose={() => setShowPWAGuide(false)}
      />
    </>
  );
};
