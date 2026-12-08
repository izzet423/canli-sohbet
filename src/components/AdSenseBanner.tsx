import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Youtube } from 'lucide-react';
import { isApkWebView } from '../lib/environment';
import type { AdSenseConfig } from '../types/pultok';

interface AdSenseBannerProps {
  config: AdSenseConfig;
  variant: 'feed' | 'sidebar';
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function isOfficialPultokDomain(): boolean {
  try {
    const host = window.location.hostname.toLowerCase();
    return host === 'pultok.com' || host.endsWith('.pultok.com');
  } catch {
    return false;
  }
}

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({ config, variant }) => {
  const inApk = isApkWebView();
  const officialDomain = isOfficialPultokDomain();
  const insRef = useRef<HTMLModElement | null>(null);
  const [adFilled, setAdFilled] = useState(false);

  const slotId = (variant === 'feed' ? config.feedSlotId : config.sidebarSlotId).trim();
  const isRealPubId =
    config.publisherId.startsWith('ca-pub-') &&
    config.publisherId !== 'ca-pub-0000000000000000';
  const hasRealSlotId = /^\d{6,}$/.test(slotId);
  const canAttemptAdSense =
    !inApk && officialDomain && config.enabled && isRealPubId && hasRealSlotId;

  useEffect(() => {
    setAdFilled(false);
    if (!canAttemptAdSense) return;

    const existingScript = document.querySelector(
      `script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"][src*="${config.publisherId}"]`
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        config.publisherId
      )}`;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-adsense-client', config.publisherId);
      document.head.appendChild(script);
    }

    const insEl = insRef.current;
    if (!insEl) return;

    const checkFilled = () => {
      const status = insEl.getAttribute('data-ad-status');
      const iframe = insEl.querySelector('iframe');
      if (status === 'filled' || (iframe && iframe.getBoundingClientRect().height > 10)) {
        setAdFilled(true);
      } else if (status === 'unfilled') {
        setAdFilled(false);
      }
    };

    const observer = new MutationObserver(checkFilled);
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ['data-ad-status'],
      childList: true,
      subtree: true,
    });

    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense initialization errors
    }

    const checkTimer = window.setTimeout(checkFilled, 1800);

    return () => {
      observer.disconnect();
      window.clearTimeout(checkTimer);
    };
  }, [canAttemptAdSense, config.publisherId, slotId]);

  if (inApk || !config.enabled) return null;

  const showLiveAd = canAttemptAdSense && adFilled;

  const zenfluxCard =
    variant === 'feed' ? (
      <aside
        aria-label="Zenflux AI YouTube Kanalı"
        className="md:col-span-2 rounded-2xl border border-red-500/25 bg-[#131A2A] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
            <Youtube className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-red-400">Rəsmi YouTube Kanalı</p>
            <h3 className="font-display text-base font-bold text-white truncate">Zenflux AI</h3>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
              Süni intellekt, texnologiya və yeni layihələr haqqında videoları kanalımızda izləyin.
            </p>
          </div>
        </div>

        <a
          href="https://www.youtube.com/@ZenfluxAI"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <span>Kanala Keç</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </aside>
    ) : (
      <aside
        aria-label="Zenflux AI YouTube Kanalı"
        className="rounded-2xl border border-red-500/25 bg-[#131A2A] p-5 space-y-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
            <Youtube className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-red-400">Rəsmi YouTube Kanalı</p>
            <h3 className="font-display text-base font-bold text-white truncate">Zenflux AI</h3>
          </div>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Süni intellekt və yeni rəqəmsal texnologiyalar haqqında ən son videoları Zenflux AI
          YouTube kanalında izləyin.
        </p>

        <a
          href="https://www.youtube.com/@ZenfluxAI"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-2.5 px-4 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <Youtube className="w-4 h-4" />
          <span>Zenflux AI Kanalını İzlə</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </aside>
    );

  return (
    <>
      {!showLiveAd && zenfluxCard}

      {canAttemptAdSense && (
        <aside
          aria-label={variant === 'feed' ? 'Reklam' : 'Yan panel reklamı'}
          className={
            showLiveAd
              ? variant === 'feed'
                ? 'md:col-span-2 rounded-2xl border border-white/10 bg-[#131A2A]/85 p-4 space-y-2.5'
                : 'rounded-2xl border border-white/10 bg-[#131A2A] p-4 space-y-2.5'
              : 'h-0 overflow-hidden opacity-0 pointer-events-none m-0 p-0'
          }
        >
          {showLiveAd && (
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-medium text-slate-300">Reklam · Sponsorlu</span>
              <span className="font-mono-num truncate max-w-[140px]">Slot: {slotId}</span>
            </div>
          )}

          <div
            className={
              showLiveAd
                ? 'rounded-xl border border-white/5 bg-[#0B0F19] p-2 overflow-hidden'
                : 'w-full overflow-hidden'
            }
          >
            <ins
              key={`${variant}-${slotId}`}
              ref={insRef}
              className="adsbygoogle block"
              style={{
                display: 'block',
                minHeight: showLiveAd ? (variant === 'feed' ? '90px' : '220px') : '0px',
              }}
              data-ad-client={config.publisherId}
              data-ad-slot={slotId}
              data-ad-format={variant === 'feed' ? 'fluid' : 'auto'}
              data-full-width-responsive="true"
            />
          </div>
        </aside>
      )}
    </>
  );
};
