import React, { useEffect, useRef, useState } from 'react';
import { Coins, Gift, Send, Sparkles, X } from 'lucide-react';
import { GIFT_CATALOG } from '../data/seedData';
import { checkRateLimit } from '../lib/security';
import type { GiftDefinition } from '../types/pultok';

export type GiftCurrencyType = 'gold' | 'silver';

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
  silverCoins?: number;
  gifts?: GiftDefinition[];
  onClose: () => void;
  onSendGift: (
    gift: GiftDefinition,
    currency: GiftCurrencyType
  ) => boolean | Promise<boolean>;
  onOpenWallet: () => void;
}

export const GiftDrawerSheet: React.FC<GiftDrawerSheetProps> = ({
  isOpen,
  recipientName,
  recipientOptions,
  selectedRecipientId,
  onSelectRecipient,
  coins,
  silverCoins = 0,
  gifts = GIFT_CATALOG,
  onClose,
  onSendGift,
  onOpenWallet,
}) => {
  const activeGifts = gifts.length > 0 ? gifts : GIFT_CATALOG;
  const [selectedGiftId, setSelectedGiftId] = useState<string>(activeGifts[0].id);
  const [currency, setCurrency] = useState<GiftCurrencyType>('gold');
  const [isSending, setIsSending] = useState(false);
  const [isCooldown, setIsCooldown] = useState(false);
  const cooldownTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const selectedGift =
    activeGifts.find((g) => g.id === selectedGiftId) || activeGifts[0];
  const activeBalance = currency === 'gold' ? coins : silverCoins;
  const canAfford = activeBalance >= selectedGift.cost;

  const handleSend = async () => {
    if (isSending || isCooldown) return;
    const rl = checkRateLimit('gift_send_btn', 1000);
    if (!rl.allowed) return;

    setIsSending(true);
    setIsCooldown(true);
    if (cooldownTimerRef.current) {
      window.clearTimeout(cooldownTimerRef.current);
    }
    cooldownTimerRef.current = window.setTimeout(() => {
      setIsCooldown(false);
      cooldownTimerRef.current = null;
    }, 1000);

    try {
      const ok = await onSendGift(selectedGift, currency);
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

        {/* Gold vs Silver Coin Selector */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0A0E19] border border-white/10">
            <button
              type="button"
              onClick={() => setCurrency('gold')}
              className={`min-h-[42px] px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                currency === 'gold'
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 shadow-md'
                  : 'text-amber-200/80 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>🪙</span>
              <span className="truncate">Qızıl Sikkə ilə göndər</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrency('silver')}
              className={`min-h-[42px] px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                currency === 'silver'
                  ? 'bg-gradient-to-r from-slate-200 via-cyan-100 to-slate-300 text-slate-950 shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>🥈</span>
              <span className="truncate">Gümüş Sikkə ilə göndər</span>
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-400 flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
            <span>
              {currency === 'gold'
                ? 'Qızıl Sikkə hədiyyəsi qarşı tərəfə real qazanc və VIP Səviyyə qazandırır.'
                : 'Gümüş Sikkə hədiyyəsi qarşı tərəfin Səviyyəsini (Lv) və Reytinqini artırır.'}
            </span>
          </p>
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

        <div className="grid grid-cols-4 gap-2 max-h-52 overflow-y-auto no-scrollbar">
          {activeGifts.map((gift) => {
            const active = gift.id === selectedGift.id;
            return (
              <button
                key={gift.id}
                type="button"
                onClick={() => setSelectedGiftId(gift.id)}
                className={`rounded-2xl border p-2.5 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer transform hover:scale-105 duration-300 shadow-xl ${
                  active
                    ? currency === 'gold'
                      ? 'border-amber-400 bg-gradient-to-br from-amber-500/30 via-yellow-500/20 to-amber-700/30 shadow-amber-500/40 scale-105 ring-2 ring-amber-400/60'
                      : 'border-cyan-300 bg-gradient-to-br from-cyan-500/30 via-sky-500/20 to-cyan-700/30 shadow-cyan-500/40 scale-105 ring-2 ring-cyan-300/60'
                    : 'border-white/15 bg-gradient-to-br from-[#151D30] to-[#0A0E19] hover:border-amber-400/50 shadow-md'
                }`}
              >
                <span className="text-2xl leading-none filter drop-shadow-[0_4px_10px_rgba(251,191,36,0.45)] transform hover:scale-110 transition-transform">{gift.emoji}</span>
                <span className="text-[11px] font-semibold text-white truncate max-w-full">
                  {gift.name}
                </span>
                <span
                  className={`text-[10px] font-mono-num font-bold flex items-center gap-0.5 ${
                    currency === 'gold' ? 'text-amber-300' : 'text-cyan-200'
                  }`}
                >
                  <Coins className="w-2.5 h-2.5" />
                  {gift.cost}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWallet();
            }}
            className={`min-h-[44px] px-3 rounded-xl bg-[#0A0E19] border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer tabular-nums shrink-0 ${
              currency === 'gold'
                ? 'border-amber-400/35 text-amber-300'
                : 'border-cyan-300/35 text-cyan-200'
            }`}
          >
            <span>{currency === 'gold' ? '🪙' : '🥈'}</span>
            <span>{activeBalance}</span>
            {currency === 'gold' && <span className="text-white/75">+ Al</span>}
          </button>

          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={!canAfford || isSending || isCooldown}
            className={`flex-1 min-h-[46px] px-3.5 rounded-xl text-slate-950 text-xs sm:text-sm font-extrabold disabled:opacity-45 inline-flex items-center justify-center gap-2 cursor-pointer shadow-lg ${
              currency === 'gold'
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 shadow-amber-500/20'
                : 'bg-gradient-to-r from-slate-200 via-cyan-200 to-sky-300 shadow-cyan-500/20'
            }`}
          >
            <Send className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {isSending
                ? 'Göndərilir...'
                : isCooldown
                ? 'Gözləyin...'
                : canAfford
                ? `${currency === 'gold' ? 'Qızıl' : 'Gümüş'} ilə Göndər (${selectedGift.cost})`
                : `${currency === 'gold' ? 'Qızıl' : 'Gümüş'} Sikkə Çatışmır`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
