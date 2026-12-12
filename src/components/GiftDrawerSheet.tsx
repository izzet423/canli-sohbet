import React, { useState } from 'react';
import { Coins, Gift, Send, X } from 'lucide-react';
import { GIFT_CATALOG } from '../data/seedData';
import type { GiftDefinition } from '../types/pultok';

export interface GiftRecipientOption {
  id: string;
  label: string;
  side?: 'red' | 'blue' | 'host';
}

interface GiftDrawerSheetProps {
  isOpen: boolean;
  recipientName: string;
  recipientOptions?: GiftRecipientOption[];
  selectedRecipientId?: string;
  onSelectRecipient?: (option: GiftRecipientOption) => void;
  coins: number;
  gifts?: GiftDefinition[];
  onClose: () => void;
  onSendGift: (gift: GiftDefinition) => boolean | Promise<boolean>;
  onOpenWallet: () => void;
}

export const GiftDrawerSheet: React.FC<GiftDrawerSheetProps> = ({
  isOpen,
  recipientName,
  recipientOptions,
  selectedRecipientId,
  onSelectRecipient,
  coins,
  gifts = GIFT_CATALOG,
  onClose,
  onSendGift,
  onOpenWallet,
}) => {
  const activeGifts = gifts.length > 0 ? gifts : GIFT_CATALOG;
  const [selectedGiftId, setSelectedGiftId] = useState<string>(activeGifts[0].id);
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const selectedGift =
    activeGifts.find((g) => g.id === selectedGiftId) || activeGifts[0];
  const canAfford = coins >= selectedGift.cost;

  const handleSend = async () => {
    if (isSending) return;
    setIsSending(true);
    try {
      const ok = await onSendGift(selectedGift);
      if (ok) {
        onClose();
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs flex items-end md:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-[#121728] border-t md:border border-white/15 p-4 pb-[max(16px,env(safe-area-inset-bottom))] space-y-3.5 animate-sheet-up shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                Hədiyyə Göndər · {recipientName}
              </h3>
              <p className="text-[11px] text-slate-400">
                Real vaxtda animasiya ilə yayımlanır
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {recipientOptions && recipientOptions.length > 0 && onSelectRecipient && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {recipientOptions.map((opt) => {
              const active = opt.id === selectedRecipientId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectRecipient(opt)}
                  className={`min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold whitespace-nowrap border cursor-pointer transition-colors ${
                    active
                      ? opt.side === 'red'
                        ? 'bg-rose-500 text-white border-rose-300'
                        : opt.side === 'blue'
                        ? 'bg-sky-500 text-white border-sky-300'
                        : 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-white/8 text-slate-300 border-white/10 hover:bg-white/12'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 max-h-56 overflow-y-auto no-scrollbar">
          {activeGifts.map((gift) => {
            const active = gift.id === selectedGift.id;
            return (
              <button
                key={gift.id}
                type="button"
                onClick={() => setSelectedGiftId(gift.id)}
                className={`rounded-2xl border p-2.5 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? 'border-amber-400 bg-amber-400/15 shadow-lg shadow-amber-500/10 scale-[1.02]'
                    : 'border-white/10 bg-[#0A0E19] hover:border-white/25'
                }`}
              >
                <span className="text-2xl leading-none">{gift.emoji}</span>
                <span className="text-[11px] font-semibold text-white truncate max-w-full">
                  {gift.name}
                </span>
                <span className="text-[10px] font-mono-num font-bold text-amber-300 flex items-center gap-0.5">
                  <Coins className="w-2.5 h-2.5" />
                  {gift.cost}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWallet();
            }}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#0A0E19] border border-amber-400/30 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tabular-nums"
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span>{coins} Sikkə</span>
            <span className="text-white/70">+ Al</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!canAfford || isSending}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 text-xs sm:text-sm font-extrabold disabled:opacity-45 inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            <Send className="w-4 h-4" />
            <span>
              {isSending
                ? 'Göndərilir...'
                : canAfford
                ? `Göndər (${selectedGift.cost} Sikkə)`
                : 'Sikkə Çatışmır'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
