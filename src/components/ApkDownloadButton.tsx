import React, { useState } from 'react';
import { Download, Share, Smartphone, X, Zap } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { getApkDownloadUrl } from '../lib/apkMode';

export const TELEGRAM_APK_CHANNEL_URL = 'https://t.me/PulTok_Offical';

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

  const buttonClasses = `inline-flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-extrabold shadow-lg shadow-amber-500/30 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer shrink-0 ${
    compact
      ? 'min-h-[34px] px-2.5 text-[10px] sm:text-[11px]'
      : 'min-h-[38px] px-3.5 text-xs'
  } ${className}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        aria-label="Tətbiqi Yüklə (APK)"
        title="Tətbiqi Yüklə (APK)"
        className={buttonClasses}
      >
        <Zap className="w-3.5 h-3.5 fill-slate-950 text-slate-950 shrink-0" />
        <span className="whitespace-nowrap sm:hidden">APK Yüklə</span>
        <span className="whitespace-nowrap hidden sm:inline">
          Tətbiqi Yüklə (APK)
        </span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#121728] p-5 space-y-4 shadow-2xl text-white"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-300 text-slate-950 flex items-center justify-center shrink-0 shadow">
                  <Zap className="w-5 h-5 fill-slate-950" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-white">
                    PulTok Android Tətbiqi (APK)
                  </h3>
                  <p className="text-[11px] text-amber-300 font-semibold">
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

            <div className="space-y-2.5">
              <p className="text-xs text-slate-300 leading-relaxed">
                Ən son <strong>PulTok.apk</strong> versiyasını rəsmi Telegram kanalımızdan və ya birbaşa linklə cihazınıza yükləyin:
              </p>

              <a
                href={TELEGRAM_APK_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg hover:brightness-105 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-slate-950 shrink-0" />
                <span>Telegram Kanalından Yüklə (PulTok.apk)</span>
              </a>

              {resolvedApkUrl && (
                <a
                  href={resolvedApkUrl}
                  download="PULTOK.apk"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-amber-400/35 text-amber-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Birbaşa Endir (PULTOK.apk)</span>
                </a>
              )}

              {canInstall && !isInstalled && (
                <button
                  type="button"
                  onClick={async () => {
                    await promptInstall();
                    setShowModal(false);
                  }}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-white/8 hover:bg-white/12 border border-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Brauzer Tətbiqi Kimi Quraşdır</span>
                </button>
              )}

              {isIOS && !isInstalled && (
                <div className="rounded-2xl border border-white/10 bg-[#0B0F19] p-3 text-[11px] text-slate-300 flex items-start gap-2">
                  <Share className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    iPhone / iPad üçün Safari menyusunda <strong>Paylaş → Əsas Ekrana Əlavə Et</strong> seçin.
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
