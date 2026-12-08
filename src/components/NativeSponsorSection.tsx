import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Megaphone, Package, Sparkles, Youtube } from 'lucide-react';
import { isApkWebView, isSafeHttpUrl } from '../lib/environment';
import { isOfficialPultokDomain } from './AdSenseBanner';
import type { AffiliateProduct, NativeSponsorConfig } from '../types/pultok';

interface NativeSponsorSectionProps {
  config: NativeSponsorConfig;
  affiliateProducts: AffiliateProduct[];
  onOpenRecommendations: () => void;
}

export const NativeSponsorSection: React.FC<NativeSponsorSectionProps> = ({
  config,
  affiliateProducts,
  onOpenRecommendations,
}) => {
  const inApk = isApkWebView();
  const officialDomain = isOfficialPultokDomain();
  const nativeContainerRef = useRef<HTMLDivElement | null>(null);
  const [nativeWidgetRendered, setNativeWidgetRendered] = useState(false);
  const [sponsorImgError, setSponsorImgError] = useState(false);
  const [fallbackImgErrors, setFallbackImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSponsorImgError(false);
  }, [config.sponsorImageUrl]);

  useEffect(() => {
    setNativeWidgetRendered(false);
    const container = nativeContainerRef.current;
    if (!container) return;
    container.innerHTML = '';

    const rawCode = (config.nativeAdCode || '').trim();
    if (inApk || !config.nativeEnabled || !officialDomain || !rawCode) return;

    const createdScripts: HTMLScriptElement[] = [];

    // Support direct https script URL or standard MGID / Adskeeper snippet safely
    if (isSafeHttpUrl(rawCode) && !rawCode.includes('<')) {
      const script = document.createElement('script');
      script.async = true;
      script.src = rawCode;
      container.appendChild(script);
      createdScripts.push(script);
    } else {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(rawCode, 'text/html');

        // Safely recreate placeholder <div> nodes with id/class/data-* only
        doc.body.querySelectorAll('div').forEach((node) => {
          const div = document.createElement('div');
          if (node.id) div.id = node.id;
          if (node.className) div.className = node.className;
          Array.from(node.attributes).forEach((attr) => {
            if (attr.name.startsWith('data-')) {
              div.setAttribute(attr.name, attr.value);
            }
          });
          container.appendChild(div);
        });

        // Safely load external https:// script src tags (no inline eval)
        doc.querySelectorAll('script[src]').forEach((scriptNode) => {
          const src = scriptNode.getAttribute('src') || '';
          if (isSafeHttpUrl(src)) {
            const script = document.createElement('script');
            script.async = true;
            script.src = src;
            container.appendChild(script);
            createdScripts.push(script);
          }
        });
      } catch {
        // Ignore malformed ad snippet
      }
    }

    const checkRendered = () => {
      const hasContent =
        container.querySelector('iframe, img, a') !== null ||
        container.getBoundingClientRect().height > 40;
      if (hasContent) {
        setNativeWidgetRendered(true);
      }
    };

    const observer = new MutationObserver(checkRendered);
    observer.observe(container, { childList: true, subtree: true });
    const timer = window.setTimeout(checkRendered, 2000);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      createdScripts.forEach((s) => s.remove());
      container.innerHTML = '';
    };
  }, [config.nativeAdCode, config.nativeEnabled, inApk, officialDomain]);

  if (inApk || (!config.nativeEnabled && !config.sponsorEnabled)) {
    return null;
  }

  const featuredFallbackItems = affiliateProducts.slice(0, 3);
  const safeSponsorLink = isSafeHttpUrl(config.sponsorLinkUrl)
    ? config.sponsorLinkUrl.trim()
    : 'https://www.youtube.com/@ZenfluxAI';
  const hasSponsorBannerImage =
    isSafeHttpUrl(config.sponsorImageUrl) && !sponsorImgError;

  return (
    <section className="space-y-6 pt-2" aria-label="Tövsiyə olunan məzmun və sponsor">
      {/* 1. Native Reklam (MGID / Adskeeper) */}
      {config.nativeEnabled && (
        <div className="rounded-2xl border border-white/10 bg-[#131A2A] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-lg font-bold text-white">
                Sizin üçün maraqlı ola bilər
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>{config.nativeNetworkName || 'MGID / Adskeeper'}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenRecommendations}
                className="text-amber-400 hover:text-amber-300 font-medium cursor-pointer whitespace-nowrap"
              >
                Bütün Tövsiyələr
              </button>
            </div>
          </div>

          {/* Real MGID / Adskeeper Widget Mount (active on pultok.com when code is provided) */}
          <div
            ref={nativeContainerRef}
            className={nativeWidgetRendered ? 'w-full overflow-hidden' : 'h-0 overflow-hidden'}
          />

          {/* Clean Fallback Native Cards when in preview or awaiting native ad fill */}
          {!nativeWidgetRendered && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {featuredFallbackItems.map((item) => {
                const showImg = isSafeHttpUrl(item.imageUrl) && !fallbackImgErrors[item.id];
                const safeLink = isSafeHttpUrl(item.affiliateUrl) ? item.affiliateUrl : '#';
                return (
                  <a
                    key={item.id}
                    href={safeLink}
                    target="_blank"
                    rel="noopener noreferrer sponsored nofollow"
                    className="group rounded-xl border border-white/10 bg-[#0B0F19] overflow-hidden flex flex-col justify-between hover:border-amber-400/40 transition-colors"
                  >
                    <div className="aspect-[4/3] w-full bg-slate-900 overflow-hidden">
                      {showImg ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFallbackImgErrors((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-900">
                          <Package className="w-7 h-7 text-amber-400" />
                        </div>
                      )}
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="text-sky-400 font-medium">{item.platform}</span>
                        <span className="font-mono-num font-semibold text-amber-400">
                          {item.price}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-semibold text-white line-clamp-2 group-hover:text-amber-300 transition-colors">
                        {item.title}
                      </h3>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. Direct Sponsor Banner */}
      {config.sponsorEnabled && (
        <aside
          aria-label="Birbaşa Sponsor Banneri"
          className="rounded-2xl border border-white/10 bg-[#131A2A] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
              <Megaphone className="w-3.5 h-3.5 text-amber-400" />
              Sponsorlu Banner
            </span>
            <span>Birbaşa Tərəfdaşlıq</span>
          </div>

          {hasSponsorBannerImage ? (
            <a
              href={safeSponsorLink}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="group relative block rounded-xl overflow-hidden border border-white/10 bg-[#0B0F19]"
            >
              <img
                src={config.sponsorImageUrl}
                alt={config.sponsorTitle || 'Sponsorlu Banner'}
                referrerPolicy="no-referrer"
                onError={() => setSponsorImgError(true)}
                className="w-full max-h-56 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-base font-bold text-white truncate">
                    {config.sponsorTitle || 'Sponsorlu Təklif'}
                  </p>
                  {config.sponsorSubtitle && (
                    <p className="text-xs text-slate-200 truncate">{config.sponsorSubtitle}</p>
                  )}
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
                  <span>Bax</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </div>
            </a>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                  <Youtube className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-white truncate">
                    {config.sponsorTitle || 'Zenflux AI · Rəsmi Texnologiya Kanalı'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">
                    {config.sponsorSubtitle ||
                      'Süni intellekt və rəqəmsal texnologiyalar haqqında yeni videoları izləyin.'}
                  </p>
                </div>
              </div>

              <a
                href={safeSponsorLink}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <span>Ətraflı Bax</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </aside>
      )}
    </section>
  );
};
