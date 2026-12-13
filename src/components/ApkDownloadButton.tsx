import React, { useState } from 'react';
import { Download, Share, Smartphone, X, Zap } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getApkDownloadUrl } from '../lib/apkMode';

interface ApkDownloadButtonProps {
  apkDownloadUrl?: string;
  compact?: boolean;
  className?: string;
}

export const ApkDownloadButton: React.FC<ApkDownloadButtonProps> = ({
  apkDownloadUrl,
  compact = false,
  className = '',
}) => {
  const { canInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);

  const resolvedApkUrl = getApkDownloadUrl(apkDownloadUrl);

  const handleTrigger = async () => {
    if (resolvedApkUrl) {
      const link = document.createElement('a');
      link.href = resolvedApkUrl;
      link.setAttribute('download', 'PulTok-signed.apk');
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    if (canInstall) {
      const accepted = await promptInstall();
      if (accepted) return;
    }
    setShowModal(true);
  };

  const buttonClasses = `inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-extrabold shadow-lg shadow-amber-500/25 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shrink-0 ${
    compact
      ? 'min-h-[34px] px-2.5 text-[11px]'
      : 'min-h-[38px] px-3.5 text-xs'
  } ${className}`;

  return (
    <>
      {resolvedApkUrl ? (
        <a
          href={resolvedApkUrl}
          download="PulTok-signed.apk"
          rel="noopener noreferrer"
          className={buttonClasses}
        >
          <Zap className="w-3.5 h-3.5 fill-slate-950 text-slate-950 shrink-0" />
          <span className="whitespace-nowrap">APK Yüklə</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={handleTrigger}
          className={buttonClasses}
        >
          <Zap className="w-3.5 h-3.5 fill-slate-950 text-slate-950 shrink-0" />
          <span className="whitespace-nowrap">APK Yüklə</span>
        </button>
      )}

      {showModal && (
        <div
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#121728] p-5 space-y-4 shadow-2xl text-white"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5 fill-slate-950" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-white">
                    PulTok Tətbiqi (APK)
                  </h3>
                  <p className="text-[11px] text-amber-300">
                    Reklamsız · Sürətli · Bildirişli
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Bağla"
                className="w-9 h-9 rounded-xl bg-white/8 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resolvedApkUrl ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Android APK faylının yüklənməsi başladı. Yüklənməzsə aşağıdakı düyməyə toxunun:
                </p>
                <a
                  href={resolvedApkUrl}
                  download="PulTok-signed.apk"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>PulTok-signed.apk Yüklə</span>
                </a>
              </div>
            ) : canInstall && !isInstalled ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  PulTok tətbiqini bir toxunuşla cihazınıza reklamsız tətbiq kimi quraşdırın.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    await promptInstall();
                    setShowModal(false);
                  }}
                  className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>İndi Quraşdır</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 space-y-2">
                  <p className="flex items-center gap-2 font-bold text-white">
                    <Smartphone className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{isIOS ? 'iPhone / iPad üçün:' : 'Android / Kompüter üçün:'}</span>
                  </p>
                  {isIOS ? (
                    <p className="flex items-start gap-2">
                      <Share className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                      <span>
                        Safari menyusunda <strong>Paylaş</strong> düyməsinə toxunun və{' '}
                        <strong>"Əsas Ekrana Əlavə Et"</strong> seçin.
                      </span>
                    </p>
                  ) : (
                    <p>
                      Brauzer menyusundan (⋮) <strong>"Tətbiqi quraşdır"</strong> və ya{' '}
                      <strong>"Əsas ekrana əlavə et"</strong> seçin — tətbiq reklamsız rejimdə açılacaq.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
