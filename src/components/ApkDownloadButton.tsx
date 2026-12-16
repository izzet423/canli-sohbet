import React from 'react';
import { Capacitor } from '@capacitor/core';
import { Zap } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const GITHUB_APK_FALLBACK_URL =
  'https://github.com/izzet423/canli-sohbet/releases/download/latest/PulTok.apk';

interface ApkDownloadButtonProps {
  apkDownloadUrl?: string;
  compact?: boolean;
  className?: string;
  label?: string;
}

function isRunningInsideInstalledApp(): boolean {
  try {
    if (Capacitor.isNativePlatform()) return true;
  } catch {
    // Ignore if Capacitor is unavailable
  }
  return false;
}

function triggerDirectApkDownload(url: string) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'PulTok.apk');
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    // Fallback below
  }
  const ua = (window.navigator?.userAgent || '').toLowerCase();
  const isInAppOrMobile =
    /android|iphone|ipad|ipod|telegram|tgwebapp|whatsapp|instagram|fban|fbav|;\s*wv\)/i.test(
      ua
    );
  if (isInAppOrMobile) {
    window.setTimeout(() => {
      try {
        window.location.assign(url);
      } catch {
        // Ignore navigation errors
      }
    }, 120);
  }
}

export const ApkDownloadButton: React.FC<ApkDownloadButtonProps> = ({
  compact = false,
  className = '',
  label,
}) => {
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();

  // Hide ONLY when already installed and opened in standalone mode or native Capacitor app
  if (isInstalled || isRunningInsideInstalledApp()) {
    return null;
  }

  const handleClick = async () => {
    if (canInstall) {
      try {
        await promptInstall();
        return;
      } catch {
        // Fallback to direct APK download if native install prompt fails
      }
    }
    triggerDirectApkDownload(GITHUB_APK_FALLBACK_URL);
  };

  const displayText = label ? label.replace(/^[⚡\s]+/, '').trim() : 'Tətbiqi Yüklə';

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      aria-label={label || 'Tətbiqi Yüklə'}
      title={label || 'Tətbiqi Yüklə'}
      className={`inline-flex items-center justify-center gap-1 rounded-full bg-[#FACC15] hover:bg-[#eab308] text-black font-extrabold shadow-lg shadow-yellow-500/35 active:scale-[0.98] transition-all cursor-pointer shrink-0 whitespace-nowrap ${
        compact
          ? 'min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 text-[10px] sm:text-xs'
          : 'min-h-[44px] px-4 text-xs sm:text-sm'
      } ${className}`}
    >
      <Zap className="w-3.5 h-3.5 fill-black text-black shrink-0" />
      <span className="whitespace-nowrap shrink-0">{displayText}</span>
    </button>
  );
};
