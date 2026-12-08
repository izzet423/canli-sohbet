import React from 'react';
import { BellRing, ShieldCheck, X } from 'lucide-react';

interface PushPermissionBannerProps {
  isOpen: boolean;
  isSubscribing?: boolean;
  onEnable: () => void;
  onDismiss: () => void;
}

export const PushPermissionBanner: React.FC<PushPermissionBannerProps> = ({
  isOpen,
  isSubscribing = false,
  onEnable,
  onDismiss,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-3 left-3 sm:left-auto sm:w-[420px] z-[65] rounded-2xl border border-emerald-400/40 bg-[#131A2A]/95 backdrop-blur-xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
      role="region"
      aria-label="Bildiriş icazəsi"
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400/25 to-amber-400/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
          <BellRing className="w-5 h-5 animate-pulse" />
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-sm font-bold text-white leading-snug">
              Zəngləri və Canlı Otaqları qaçırmamaq üçün bildirişlərə icazə verin
            </p>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Sonra"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Sayt bağlı olduqda belə gələn zənglər üçün səsli siqnal, titrəmə və bir toxunuşla
            &quot;Cavab ver&quot; bildirişi alın.
          </p>

          <div className="flex items-center gap-2 pt-1.5">
            <button
              type="button"
              disabled={isSubscribing}
              onClick={onEnable}
              className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-[0_4px_20px_rgba(16,185,129,0.35)] transition-colors cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubscribing ? 'Aktivləşdirilir...' : 'Bildirişlərə İcazə Ver'}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="py-2 px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Sonra
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
