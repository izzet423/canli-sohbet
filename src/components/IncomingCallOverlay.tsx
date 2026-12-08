import React, { useEffect } from 'react';
import { Phone, PhoneOff, Video } from 'lucide-react';
import type { IncomingCallInvite } from '../types/pultok';

interface IncomingCallOverlayProps {
  incomingCall: IncomingCallInvite | null;
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingCallOverlay: React.FC<IncomingCallOverlayProps> = ({
  incomingCall,
  onAccept,
  onReject,
}) => {
  useEffect(() => {
    if (!incomingCall) return;
    const triggerVibration = () => {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([450, 220, 450, 220, 450]);
        }
      } catch {
        // Ignore unsupported vibration hardware
      }
    };
    triggerVibration();
    const timer = window.setInterval(triggerVibration, 2200);
    return () => {
      window.clearInterval(timer);
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(0);
        }
      } catch {
        // Ignore
      }
    };
  }, [incomingCall]);

  if (!incomingCall) {
    return null;
  }

  const isVideo = incomingCall.callType === 'video';

  return (
    <div
      className="fixed inset-0 z-[100] bg-gradient-to-b from-[#071916] via-[#0B1628] to-[#060913] flex flex-col items-center justify-between px-6 py-10 sm:py-14 select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Gələn Zəng"
    >
      {/* Subtle Ambient Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.16),transparent_60%)]"
      />

      {/* Top Status Label */}
      <div className="relative z-10 text-center space-y-2 pt-[env(safe-area-inset-top)]">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold tracking-wide">
          {isVideo ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
          <span>{isVideo ? 'Gələn Görüntülü Zəng' : 'Gələn Səsli Zəng'}</span>
        </div>
        <p className="text-xs text-slate-400">PulTok Real-Vaxt Şifrəli Zəng</p>
      </div>

      {/* Center Pulsing Avatar & Caller Identity */}
      <div className="relative z-10 flex flex-col items-center text-center space-y-5 my-auto">
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute -inset-6 rounded-full border-2 border-emerald-400/35 animate-ping"
          />
          <span
            aria-hidden="true"
            className="absolute -inset-3 rounded-full border border-emerald-400/55 animate-pulse"
          />
          <img
            src={incomingCall.callerAvatarUrl}
            alt={incomingCall.callerName}
            referrerPolicy="no-referrer"
            className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full object-cover border-4 border-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.45)] bg-[#0E1525]"
          />
        </div>

        <div className="space-y-1.5 max-w-xs sm:max-w-sm">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight truncate">
            {incomingCall.callerName}
          </h2>
          {incomingCall.callerUsername && (
            <p className="text-sm text-slate-300 font-medium">
              @{incomingCall.callerUsername}
            </p>
          )}
          <p className="text-xs sm:text-sm text-emerald-300/90 font-medium animate-pulse pt-1">
            Zəng çalır...
          </p>
        </div>
      </div>

      {/* Bottom WhatsApp-Style Action Buttons */}
      <div className="relative z-10 w-full max-w-sm pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-2 gap-5 sm:gap-8 items-center">
          {/* Red Decline Button */}
          <button
            type="button"
            onClick={onReject}
            className="group flex flex-col items-center gap-2.5 cursor-pointer"
          >
            <span className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-rose-600 group-hover:bg-rose-500 active:scale-95 text-white flex items-center justify-center shadow-[0_0_28px_rgba(225,29,72,0.55)] transition-all">
              <PhoneOff className="w-8 h-8" />
            </span>
            <span className="text-sm font-bold text-rose-200">Rədd et</span>
          </button>

          {/* Green Pulsing Accept Button */}
          <button
            type="button"
            onClick={onAccept}
            className="group flex flex-col items-center gap-2.5 cursor-pointer"
          >
            <span className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-emerald-500 group-hover:bg-emerald-400 active:scale-95 text-slate-950 flex items-center justify-center shadow-[0_0_32px_rgba(16,185,129,0.65)] transition-all">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-emerald-400/50 animate-ping"
              />
              {isVideo ? (
                <Video className="relative w-8 h-8" />
              ) : (
                <Phone className="relative w-8 h-8" />
              )}
            </span>
            <span className="text-sm font-bold text-emerald-300">Cavab ver</span>
          </button>
        </div>
      </div>
    </div>
  );
};
