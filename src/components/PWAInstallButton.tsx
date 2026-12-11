import React, { useState } from 'react';
import { BellRing, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  getNotificationPermissionState,
  requestBrowserNotificationPermission,
} from '../lib/pushNotifications';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
}) => {
  const { canInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermissionState());

  const handleEnableNotifications = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifPermission(res);
  };

  const handleInstallClick = async () => {
    if (canInstall) {
      await promptInstall();
      return;
    }
    setShowIOSGuide(true);
  };

  if (compact) {
    if (isInstalled || (!canInstall && !isIOS)) return null;
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className="w-full min-h-[42px] px-3 rounded-2xl border border-amber-400/35 bg-amber-400/12 hover:bg-amber-400/20 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Tətbiqi Quraşdır</span>
      </button>
    );
  }

  return (
    <>
      <section className="rounded-3xl border border-white/10 bg-[#121728] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {isInstalled ? 'PulTok Tətbiqi Aktivdir' : 'Telefona Tətbiq Kimi Quraşdır'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                Arxa fon zəng və mesaj bildirişləri üçün PWA &amp; Bildiriş icazəsi
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {!isInstalled && (canInstall || isIOS) && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="min-h-[42px] px-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isIOS ? 'iPhone-a Əlavə Et' : 'Tətbiqi Quraşdır'}</span>
            </button>
          )}

          {notifPermission !== 'unsupported' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                notifPermission === 'granted'
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/8 hover:bg-white/12 text-white'
              }`}
            >
              <BellRing className="w-4 h-4" />
              <span>
                {notifPermission === 'granted'
                  ? 'Bildirişlər Aktivdir ✓'
                  : 'Bildiriş İcazəsini Aç'}
              </span>
            </button>
          )}
        </div>
      </section>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#121728] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-white">
                PulTok-u Telefona Quraşdır
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <p className="flex items-center gap-2">
                <Share className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  1. Safari/brauzer menyusunda <strong>Paylaş</strong> (Share) düyməsinə toxunun.
                </span>
              </p>
              <p>
                2. Aşağı sürüşdürüb <strong>"Əsas Ekrana Əlavə Et"</strong> (Add to Home Screen) seçin.
              </p>
              <p>
                3. Bundan sonra PulTok tam ekran tətbiq kimi işləyəcək və arxa fon bildirişlərini alacaq.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
