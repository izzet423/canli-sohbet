import React, { useEffect, useRef } from 'react';
import { isApkOrStandalone } from '../lib/apkMode';

interface SponsoredAdSlotProps {
  clientId?: string;
  enabled?: boolean;
  slotIndex?: number;
  placement?: 'pultok-home-feed' | 'pultok-rooms-list' | 'pultok-bottom-bar';
}

/**
 * Kompakt, çərçivəsiz alt reklam zolağı (AdSense / Adsterra dəstəkli).
 * - Aktiv reklam kodu boş olduqda TAMAMİLƏ gizlənir (DOM-da yer tutmur).
 * - APK / WebView (__PULTOK_IN_APP__ === true) mühitində AdSense skripti ÜMUMİYYƏTLƏ yüklənmir.
 */
export const SponsoredAdSlot: React.FC<SponsoredAdSlotProps> = ({
  clientId = '',
  enabled = true,
  slotIndex = 0,
  placement = 'pultok-bottom-bar',
}) => {
  const w =
    typeof window !== 'undefined'
      ? (window as unknown as {
          __PULTOK_IN_APP__?: boolean;
          PulTokMonetization?: {
            isApkEnvironment?: () => boolean;
            hideWebAds?: () => void;
            adsenseClientId?: string;
          };
          adsbygoogle?: unknown[];
        })
      : undefined;
  const isInApk = Boolean(
    w?.__PULTOK_IN_APP__ === true ||
      w?.PulTokMonetization?.isApkEnvironment?.() ||
      isApkOrStandalone()
  );

  const adPushedRef = useRef(false);
  const slotContainerRef = useRef<HTMLDivElement | null>(null);
  const trimmedCode = (clientId || '').trim();
  const isAdSense = /^ca-pub-\d+$/i.test(trimmedCode);
  const isScriptUrl = /^https?:\/\/\S+$/i.test(trimmedCode);
  const isActive = Boolean(!isInApk && enabled && (isAdSense || isScriptUrl));

  useEffect(() => {
    if (isInApk || w?.__PULTOK_IN_APP__ === true) {
      w?.PulTokMonetization?.hideWebAds?.();
      return;
    }
    if (!isActive || adPushedRef.current) return;
    adPushedRef.current = true;

    try {
      if (isAdSense) {
        const scriptId = 'pultok-adsense-script';
        if (!document.getElementById(scriptId)) {
          const script = document.createElement('script');
          script.id = scriptId;
          script.async = true;
          script.crossOrigin = 'anonymous';
          script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
            trimmedCode
          )}`;
          document.head.appendChild(script);
        }
        if (w) {
          w.adsbygoogle = w.adsbygoogle || [];
          w.adsbygoogle.push({});
        }
      } else if (isScriptUrl && slotContainerRef.current) {
        const container = slotContainerRef.current;
        if (!container.querySelector('script[data-pultok-ad="1"]')) {
          const adScript = document.createElement('script');
          adScript.async = true;
          adScript.src = trimmedCode;
          adScript.setAttribute('data-pultok-ad', '1');
          container.appendChild(adScript);
        }
      }
    } catch {
      // Adblocker və ya şəbəkə xətasını səssizcə ötür
    }
  }, [isInApk, isActive, isAdSense, isScriptUrl, trimmedCode, slotIndex, w]);

  if (!isActive || isInApk) {
    return null;
  }

  return (
    <aside
      aria-label="Reklam"
      data-ad-placement={placement}
      className="fixed left-0 right-0 md:left-64 bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-0 z-30 h-[50px] max-h-[60px] flex items-center justify-center bg-transparent overflow-hidden pointer-events-none"
    >
      <div
        ref={slotContainerRef}
        id={`${placement}-slot-${slotIndex}`}
        className="w-full max-w-[728px] h-[50px] max-h-[60px] flex items-center justify-center overflow-hidden pointer-events-auto"
      >
        {isAdSense && (
          <ins
            className="adsbygoogle"
            style={{
              display: 'inline-block',
              width: '100%',
              height: '50px',
              maxHeight: '60px',
            }}
            data-ad-client={trimmedCode}
            data-ad-slot="auto"
            data-ad-format="horizontal"
            data-full-width-responsive="false"
          />
        )}
      </div>
    </aside>
  );
};
