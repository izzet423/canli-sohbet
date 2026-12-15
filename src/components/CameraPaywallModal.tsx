import React from 'react';
import { Camera, Coins, Mic, Sparkles, X } from 'lucide-react';

interface CameraPaywallModalProps {
  isOpen: boolean;
  currentUserCoins: number;
  cost?: number;
  isProcessing?: boolean;
  onPayAndEnable: () => void;
  onContinueAudioOnly: () => void;
  onOpenWallet: () => void;
}

export const CameraPaywallModal: React.FC<CameraPaywallModalProps> = ({
  isOpen,
  currentUserCoins,
  cost = 50,
  isProcessing = false,
  onPayAndEnable,
  onContinueAudioOnly,
  onOpenWallet,
}) => {
  if (!isOpen) return null;

  const hasEnoughCoins = currentUserCoins >= cost;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-paywall-title"
    >
      <div className="relative w-full max-w-sm rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#1E1435] via-[#120B24] to-[#0A0618] p-5 sm:p-6 text-white shadow-[0_0_50px_rgba(251,191,36,0.35)] space-y-4">
        {/* Close / Dismiss */}
        <button
          type="button"
          onClick={onContinueAudioOnly}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header Icon */}
        <div className="flex flex-col items-center text-center space-y-2 pt-1">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-0.5 shadow-[0_0_25px_rgba(251,191,36,0.5)]">
              <div className="w-full h-full rounded-2xl bg-[#120B24] flex items-center justify-center">
                <Camera className="w-8 h-8 text-amber-300" />
              </div>
            </div>
            <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-rose-600 text-[10px] font-black border border-rose-300 shadow">
              20s BİTDİ
            </span>
          </div>

          <h3
            id="camera-paywall-title"
            className="font-display text-lg sm:text-xl font-black text-white"
          >
            Kameranı Açıq Saxla
          </h3>
          <p className="text-xs text-amber-200/90 leading-relaxed max-w-xs">
            Kameranı açıq saxlamaq üçün <strong>{cost} Qızıl Sikkə</strong> ödəyin (Səsli danışıq pulsuzdur).
          </p>
        </div>

        {/* Free Voice Pill Callout */}
        <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center gap-2 text-[11px] text-emerald-300 font-semibold">
          <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Mikrofon və səsli danışıq həmişə tam PULSUZDUR!</span>
        </div>

        {/* Balance Card */}
        <div className="px-3.5 py-2.5 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between text-xs">
          <span className="text-slate-300 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span>Balansınız:</span>
          </span>
          <span
            className={`font-mono-num font-black text-sm ${
              hasEnoughCoins ? 'text-amber-300' : 'text-rose-400'
            }`}
          >
            {currentUserCoins} Qızıl Sikkə
          </span>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          {hasEnoughCoins ? (
            <button
              type="button"
              disabled={isProcessing}
              onClick={onPayAndEnable}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:brightness-110 active:scale-[0.98] text-white font-black text-xs sm:text-sm shadow-[0_0_24px_rgba(245,158,11,0.5)] border border-amber-300/60 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-amber-200 animate-spin" />
              <span>Ödə və Kameranı Aç ({cost} Qızıl)</span>
            </button>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={onOpenWallet}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_24px_rgba(245,158,11,0.6)] border border-amber-200 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Coins className="w-4 h-4 text-slate-950" />
                <span>Sikkə Al (Balans: {currentUserCoins}/{cost})</span>
              </button>
              <p className="text-[11px] text-center text-rose-300/90 font-medium">
                Balansınız kifayət etmir. Zəhmət olmasa sikkə əldə edin.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onContinueAudioOnly}
            className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-[0.98] text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-emerald-300" />
            <span>Səsli Davam Et (Pulsuz)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const CameraTrialCountdownBadge: React.FC<{
  remainingSec: number;
}> = ({ remainingSec }) => {
  if (remainingSec <= 0) return null;
  return (
    <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 border border-amber-200/90 shadow-[0_0_18px_rgba(245,158,11,0.7)] backdrop-blur-md flex items-center gap-2 text-white animate-pulse">
      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
      <span className="text-[11px] font-black tracking-wide whitespace-nowrap">
        Pulsuz kamera sınağı: {remainingSec}s
      </span>
    </div>
  );
};
