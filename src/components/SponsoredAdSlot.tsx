import React, { useEffect, useRef } from 'react';
import { Megaphone } from 'lucide-react';

interface SponsoredAdSlotProps {
  clientId?: string;
  slotIndex?: number;
  placement?: 'pultok-home-feed' | 'pultok-rooms-list';
  variant?: 'feed' | 'rooms';
}

/**
 * Səssiz Sponsorlu Reklam Banneri (Adsterra / AdSense dəstəkli).
 * - Mobil: 320x50
 * - Masaüstü: 728x90
 * Səsli otaq və canlı yayım audio axınını heç vaxt kəsmir.
 */
export const SponsoredAdSlot: React.FC<SponsoredAdSlotProps> = ({
  clientId = '',
  slotIndex = 0,
  placement = 'pultok-rooms-list',
  variant = 'rooms',
}) => {
  const adPushedRef = useRef(false);

  const trimmedClientId = (clientId || '').trim();
  if (!trimmedClientId) {
    return null;
  }

  useEffect(() => {
    if (adPushedRef.current) return;
    adPushedRef.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      // Adblocker və ya şəbəkə xətasını səssizcə ötür
    }
  }, [slotIndex]);

  const containerMaxWidth =
    variant === 'feed' ? 'w-full max-w-[356px] md:max-w-[760px]' : 'w-full';

  return (
    <aside
      aria-label="Sponsorlu Reklam"
      data-ad-placement={placement}
      data-ad-sizes="320x50,728x90"
      className={`${containerMaxWidth} mx-auto rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#121728] via-[#17122B] to-[#121728] p-3 space-y-2 shadow-lg`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 font-bold whitespace-nowrap">
          <Megaphone className="w-3 h-3 shrink-0" />
          <span>Sponsorlu Reklam</span>
        </span>
        <span className="text-[10px] font-semibold text-slate-400 truncate">
          320×50 / 728×90 · Səssiz Banner
        </span>
      </div>

      {/* AdSense / Adsterra Reklam Skripti Konteyneri */}
      <div
        id={`${placement}-slot-${slotIndex}`}
        className="mx-auto w-[320px] max-w-full min-h-[50px] md:w-full md:max-w-[728px] md:min-h-[90px] rounded-xl bg-[#0A0E19]/95 border border-dashed border-white/15 flex items-center justify-center overflow-hidden px-2 py-1 relative"
      >
        <span className="pointer-events-none text-[10px] font-medium text-slate-500 tracking-wide">
          AdSense / Adsterra Banner Sahəsi (320×50 · 728×90)
        </span>
        <ins
          className="adsbygoogle relative z-10"
          style={{ display: 'block', width: '100%', minHeight: '50px' }}
          data-ad-client={clientId || 'ca-pub-7306555788309091'}
          data-ad-slot="auto"
          data-ad-format="horizontal"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
};
