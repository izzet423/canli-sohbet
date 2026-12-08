import React, { useState } from 'react';
import { Coins, Gift, Play, Volume2, VolumeX, X } from 'lucide-react';
import { GIFT_CATALOG } from '../data/mockData';
import type { GiftCategory, GiftDefinition, GiftType } from '../types/pultok';

interface GiftPickerModalProps {
  isOpen: boolean;
  targetCreatorName: string;
  targetPostTitle?: string;
  userCoins: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectGift: (giftId: GiftType) => void;
  onPreviewGift: (gift: GiftDefinition) => void;
  onClose: () => void;
}

type CategoryFilter = 'all' | GiftCategory;

export const GiftPickerModal: React.FC<GiftPickerModalProps> = ({
  isOpen,
  targetCreatorName,
  targetPostTitle,
  userCoins,
  soundEnabled,
  onToggleSound,
  onSelectGift,
  onPreviewGift,
  onClose,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  if (!isOpen) return null;

  const filteredGifts =
    categoryFilter === 'all'
      ? GIFT_CATALOG
      : GIFT_CATALOG.filter((g) => g.category === categoryFilter);

  const tabs: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: 'Hamısı (45)' },
    { id: 'daily', label: 'Gündəlik (1-10)' },
    { id: 'luxury', label: 'Lüks (11-30)' },
    { id: 'legendary', label: 'Əfsanəvi (31-45)' },
  ];

  const getCategoryAccent = (category: GiftCategory) => {
    if (category === 'legendary') {
      return 'border-amber-400/35 hover:border-amber-300 bg-amber-500/[0.06]';
    }
    if (category === 'luxury') {
      return 'border-sky-400/30 hover:border-sky-300 bg-sky-500/[0.05]';
    }
    return 'border-white/10 hover:border-amber-400/50 bg-[#0B0F19]';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="45 Hədiyyə Kataloqu"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-white/15 bg-[#131A2A] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-400 shrink-0" />
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                {targetCreatorName} üçün Hədiyyə Seçin
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              {targetPostTitle
                ? `${targetPostTitle} · Virtual hədiyyə göndər`
                : '45 səsli və tam ekran animasiyalı virtual hədiyyə'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              title={soundEnabled ? 'Hədiyyə səslərini söndür' : 'Hədiyyə səslərini aç'}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-amber-400/35 bg-amber-400/10 text-amber-300'
                  : 'border-white/10 bg-[#0B0F19] text-slate-400 hover:text-white'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Səs Açıq' : 'Səs Bağlı'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar + Balance */}
        <div className="px-4 sm:px-5 py-3 border-b border-white/10 bg-[#0B0F19]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[#0B0F19] p-1 rounded-xl border border-white/10 overflow-x-auto no-scrollbar max-w-full">
            {tabs.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 shrink-0">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>Balansınız:</span>
            <span className="font-mono-num font-bold text-amber-400">{userCoins} Sikkə</span>
          </div>
        </div>

        {/* Gift Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {categoryFilter === 'all' && (
            <div className="rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/10 via-[#0B0F19] to-rose-500/10 p-3 space-y-2">
              <p className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                Canlı Yayım Seçilmiş Hədiyyələri
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {['flower', 'gold_heart', 'crown', 'flame_rocket']
                  .map((id) => GIFT_CATALOG.find((g) => g.id === id))
                  .filter((g): g is GiftDefinition => Boolean(g))
                  .map((gift) => (
                    <button
                      key={`feat-${gift.id}`}
                      type="button"
                      onClick={() => onSelectGift(gift.id)}
                      className="rounded-xl border border-amber-400/35 bg-[#0B0F19]/90 hover:border-amber-300 hover:bg-amber-400/15 p-2.5 text-center transition-all cursor-pointer"
                    >
                      <span className="text-2xl block">{gift.emoji}</span>
                      <span className="text-[11px] font-bold text-white block mt-1 truncate">
                        {gift.name}
                      </span>
                      <span className="font-mono-num text-[11px] font-extrabold text-amber-300">
                        {gift.cost} Sikkə
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredGifts.map((gift) => {
              const canAfford = userCoins >= gift.cost;
              return (
                <div
                  key={gift.id}
                  className={`group relative rounded-xl border p-3 flex flex-col justify-between transition-colors ${getCategoryAccent(
                    gift.category
                  )}`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                    <span className="font-mono-num">
                      #{gift.order} · {gift.categoryLabel}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewGift(gift);
                      }}
                      title={`${gift.name} səs və animasiyasını sına`}
                      className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-amber-400/20 text-[10px] font-medium text-slate-300 hover:text-amber-300 inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      <span>Sına</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectGift(gift.id)}
                    className="mt-2 flex flex-col items-center text-center cursor-pointer w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg py-1"
                  >
                    <span
                      role="img"
                      aria-label={gift.name}
                      className="text-4xl transition-transform duration-200 group-hover:scale-110"
                    >
                      {gift.emoji}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-white mt-2 line-clamp-1">
                      {gift.name}
                    </span>
                    <span
                      className={`font-mono-num text-xs font-bold mt-1 ${
                        canAfford ? 'text-amber-400' : 'text-rose-400'
                      }`}
                    >
                      {gift.cost} Sikkə
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Hint */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#0B0F19]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>
            Gündəlik (1-10): Zınqırov · Lüks (11-30): Alov və Fanfar · Əfsanəvi (31-45): Bass və
            Kral Fanfarı
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white/10 text-white text-xs font-semibold hover:bg-white/15 cursor-pointer"
          >
            Bağla
          </button>
        </div>
      </div>
    </div>
  );
};
