import React, { useEffect, useState } from 'react';
import { Coins, Gem, Gift, Plus, Send, Sparkles, X } from 'lucide-react';

export interface ZegoRoomGiftItem {
  id: 'flower' | 'heart' | 'crown' | 'supercar';
  name: string;
  emoji: string;
  cost: number;
  accent: string;
}

export const ZEGO_ROOM_GIFTS: ZegoRoomGiftItem[] = [
  {
    id: 'flower',
    name: 'Qızılgül',
    emoji: '🌹',
    cost: 10,
    accent: 'from-rose-500/30 to-pink-600/20 border-rose-400/50',
  },
  {
    id: 'heart',
    name: 'Ürək',
    emoji: '💖',
    cost: 50,
    accent: 'from-pink-500/30 to-fuchsia-600/20 border-pink-400/50',
  },
  {
    id: 'crown',
    name: 'Tac',
    emoji: '👑',
    cost: 200,
    accent: 'from-amber-400/35 to-yellow-600/20 border-amber-300/60',
  },
  {
    id: 'supercar',
    name: 'İdman Maşını',
    emoji: '🏎️',
    cost: 500,
    accent: 'from-cyan-400/30 to-amber-500/25 border-cyan-300/60',
  },
];

export interface ZegoGiftEvent {
  __pultokGift: true;
  id: string;
  senderName: string;
  giftId: ZegoRoomGiftItem['id'];
  giftName: string;
  giftEmoji: string;
  giftCost: number;
}

export function serializeZegoGiftCommand(event: ZegoGiftEvent): string {
  return JSON.stringify(event);
}

export function parseZegoGiftCommand(raw: string): ZegoGiftEvent | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ZegoGiftEvent>;
    if (
      parsed &&
      parsed.__pultokGift === true &&
      typeof parsed.id === 'string' &&
      typeof parsed.senderName === 'string' &&
      typeof parsed.giftName === 'string' &&
      typeof parsed.giftEmoji === 'string' &&
      typeof parsed.giftCost === 'number'
    ) {
      return parsed as ZegoGiftEvent;
    }
    return null;
  } catch {
    return null;
  }
}

interface ZegoWalletHeaderPillProps {
  coins: number;
  hostDiamonds: number;
  isHost?: boolean;
  onAddTestCoins: () => void;
}

export const ZegoWalletHeaderPill: React.FC<ZegoWalletHeaderPillProps> = ({
  coins,
  hostDiamonds,
  isHost = false,
  onAddTestCoins,
}) => {
  return (
    <div className="flex items-center gap-1.5 flex-wrap max-w-full">
      {/* Host Diamonds Counter */}
      <div
        title={isHost ? 'Yığdığınız Almaz xalları' : 'Ev sahibinin yığdığı Almaz xalları'}
        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/45 text-cyan-200 text-[11px] sm:text-xs font-bold backdrop-blur-md shadow-[0_0_16px_rgba(34,211,238,0.2)] whitespace-nowrap"
      >
        <Gem className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-300 shrink-0" />
        <span className="font-mono-num">{hostDiamonds} Almaz</span>
      </div>

      {/* User Coin Wallet + Test +500 Button */}
      <div className="inline-flex items-center gap-1 pl-2 sm:pl-2.5 pr-1 py-1 rounded-full bg-amber-400/15 border border-amber-400/50 text-amber-200 text-[11px] sm:text-xs font-extrabold backdrop-blur-md shadow-[0_0_18px_rgba(251,191,36,0.22)] whitespace-nowrap">
        <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-300 shrink-0" />
        <span className="font-mono-num">{coins} Sikkə</span>
        <button
          type="button"
          onClick={onAddTestCoins}
          title="Test üçün +500 sikkə əlavə et"
          aria-label="Test üçün +500 sikkə əlavə et"
          className="ml-0.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center cursor-pointer transition-transform active:scale-90 shadow shrink-0"
        >
          <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.6]" />
        </button>
      </div>
    </div>
  );
};

interface ZegoGiftDrawerModalProps {
  isOpen: boolean;
  coins: number;
  onAddTestCoins: () => void;
  onSendGift: (gift: ZegoRoomGiftItem) => void;
  onClose: () => void;
}

export const ZegoGiftDrawerModal: React.FC<ZegoGiftDrawerModalProps> = ({
  isOpen,
  coins,
  onAddTestCoins,
  onSendGift,
  onClose,
}) => {
  const [selectedGiftId, setSelectedGiftId] = useState<ZegoRoomGiftItem['id']>('flower');

  if (!isOpen) return null;

  const selectedGift =
    ZEGO_ROOM_GIFTS.find((g) => g.id === selectedGiftId) || ZEGO_ROOM_GIFTS[0];
  const canAfford = coins >= selectedGift.cost;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Canlı Hədiyyə Paneli"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-amber-400/40 bg-[#0D1122]/95 backdrop-blur-2xl px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5 space-y-3.5 shadow-[0_-18px_60px_rgba(0,0,0,0.65)] animate-sheet-up max-h-[85dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto sm:hidden" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-rose-500 text-slate-950 flex items-center justify-center shadow">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white leading-tight">
                Hədiyyə Göndər
              </h3>
              <p className="text-[11px] text-slate-300">
                Balans:{' '}
                <span className="font-mono-num font-bold text-amber-300">
                  {coins} Sikkə
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAddTestCoins}
              className="px-2.5 py-1.5 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>500 Sikkə</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Gifts Selection Grid */}
        <div className="grid grid-cols-2 gap-3">
          {ZEGO_ROOM_GIFTS.map((gift) => {
            const isSelected = gift.id === selectedGift.id;
            return (
              <button
                key={gift.id}
                type="button"
                onClick={() => setSelectedGiftId(gift.id)}
                className={`relative rounded-2xl border bg-gradient-to-br ${gift.accent} p-3.5 text-center transition-all cursor-pointer ${
                  isSelected
                    ? 'ring-2 ring-amber-300 scale-[1.02] shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                    : 'opacity-85 hover:opacity-100'
                }`}
              >
                <div className="text-4xl mb-1.5 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
                  {gift.emoji}
                </div>
                <p className="text-sm font-bold text-white">{gift.name}</p>
                <p className="font-mono-num text-xs font-extrabold text-amber-300 mt-0.5">
                  🪙 {gift.cost} sikkə
                </p>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSendGift(selectedGift)}
          disabled={!canAfford}
          className={`w-full py-3.5 px-5 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            canAfford
              ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 hover:brightness-105 active:scale-[0.98] shadow-[0_0_28px_rgba(251,191,36,0.45)]'
              : 'bg-white/10 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>
            {canAfford
              ? `Göndər · ${selectedGift.name} (${selectedGift.cost} Sikkə)`
              : `Balans çatmır (${selectedGift.cost} Sikkə tələb olunur)`}
          </span>
        </button>
      </div>
    </div>
  );
};

interface ZegoGiftBurstOverlayProps {
  giftEvent: ZegoGiftEvent | null;
}

export const ZegoGiftBurstOverlay: React.FC<ZegoGiftBurstOverlayProps> = ({ giftEvent }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!giftEvent) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [giftEvent]);

  if (!giftEvent || !visible) return null;

  return (
    <div
      key={giftEvent.id}
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center p-4 animate-gift-lifecycle"
    >
      {/* Center Bright Glowing Gift Shockwave + Giant Emoji */}
      <div className="relative flex flex-col items-center justify-center">
        <div
          aria-hidden="true"
          className="absolute w-44 h-44 rounded-full bg-gradient-to-tr from-amber-400/50 via-rose-500/40 to-cyan-400/40 blur-2xl animate-gift-shockwave"
        />
        <div
          aria-hidden="true"
          className="absolute w-32 h-32 rounded-full border-2 border-amber-300/75 animate-gift-shockwave"
        />

        <div className="relative text-7xl sm:text-8xl drop-shadow-[0_14px_34px_rgba(251,191,36,0.85)] animate-gift-emblem select-none">
          {giftEvent.giftEmoji}
        </div>
      </div>

      {/* Center / Lower-Left Bright Sparkle Notification Banner */}
      <div className="mt-5 max-w-md w-fit rounded-2xl border-2 border-amber-200/90 bg-gradient-to-r from-[#1A0D35]/95 via-[#3B1254]/95 to-[#1A0D35]/95 backdrop-blur-2xl px-5 py-3 shadow-[0_0_45px_rgba(251,191,36,0.7)] animate-gift-banner flex items-center gap-3">
        <span className="text-2xl sm:text-3xl shrink-0">{giftEvent.giftEmoji}</span>
        <div className="min-w-0">
          <p className="text-sm sm:text-base font-extrabold text-white leading-snug flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              {giftEvent.senderName} bir {giftEvent.giftName} göndərdi!
            </span>
          </p>
          <p className="text-xs font-bold text-cyan-300 font-mono-num mt-0.5">
            +{giftEvent.giftCost} Almaz xalı 💎
          </p>
        </div>
      </div>
    </div>
  );
};
