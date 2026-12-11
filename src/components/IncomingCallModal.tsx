import React, { useEffect, useRef } from 'react';
import { Phone, PhoneOff, Video } from 'lucide-react';
import type { InboxFriend } from '../types/pultok';

interface IncomingCallModalProps {
  incomingCall: {
    id: string;
    callerId: string;
    receiverId: string;
    callType: 'audio' | 'video';
    roomId: string;
  } | null;
  friend: InboxFriend | null;
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingCallModal: React.FC<IncomingCallModalProps> = ({
  incomingCall,
  friend,
  onAccept,
  onReject,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!incomingCall) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      return;
    }

    // Play ringing ringtone sound effect / oscillator beep
    try {
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const playTone = () => {
        if (!incomingCall) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, audioCtx.currentTime);
        osc.frequency.setValueAtTime(480, audioCtx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.8);
      };
      playTone();
      const interval = window.setInterval(playTone, 2000);
      return () => {
        window.clearInterval(interval);
        void audioCtx.close();
      };
    } catch {
      // AudioContext fallback
    }
  }, [incomingCall]);

  if (!incomingCall || !friend) return null;

  return (
    <div className="fixed inset-0 z-[150] h-[100dvh] w-full bg-[#090D18]/95 backdrop-blur-xl flex flex-col items-center justify-between p-8 text-white animate-fade-in">
      {/* Top Caller Info */}
      <div className="flex flex-col items-center pt-16 space-y-4">
        <div className="relative w-32 h-32 rounded-full p-1.5 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-600 shadow-2xl animate-pulse">
          <span className="absolute -inset-3 rounded-full border-2 border-amber-400/50 animate-ping pointer-events-none" />
          <img
            src={friend.avatarUrl}
            alt={friend.name}
            referrerPolicy="no-referrer"
            className="w-full h-full rounded-full object-cover border-2 border-[#090D18]"
          />
        </div>
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-white">
            {friend.name}
          </h2>
          <p className="text-xs text-amber-300 font-medium mt-1 flex items-center justify-center gap-1.5">
            {incomingCall.callType === 'video' ? (
              <>
                <Video className="w-4 h-4 text-sky-400" />
                <span>Gələn Video Zəng...</span>
              </>
            ) : (
              <>
                <Phone className="w-4 h-4 text-emerald-400 animate-bounce" />
                <span>Gələn Səsli Zəng...</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Center Wave Animation */}
      <div className="flex items-center gap-1.5 py-6">
        <span className="w-1.5 h-6 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-1.5 h-10 rounded-full bg-rose-500 animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-1.5 h-14 rounded-full bg-violet-500 animate-bounce" style={{ animationDelay: '300ms' }} />
        <span className="w-1.5 h-10 rounded-full bg-rose-500 animate-bounce" style={{ animationDelay: '450ms' }} />
        <span className="w-1.5 h-6 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: '600ms' }} />
      </div>

      {/* Bottom Accept / Reject Buttons */}
      <div className="w-full max-w-sm flex items-center justify-around pb-12">
        <button
          type="button"
          onClick={onReject}
          aria-label="Zəngi rədd et"
          className="group flex flex-col items-center gap-2 cursor-pointer"
        >
          <div className="w-18 h-18 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center shadow-xl shadow-rose-600/40 transition-transform active:scale-95">
            <PhoneOff className="w-7 h-7 text-white" />
          </div>
          <span className="text-xs font-bold text-slate-300">Rədd et</span>
        </button>

        <button
          type="button"
          onClick={onAccept}
          aria-label="Zəngi qəbul et"
          className="group flex flex-col items-center gap-2 cursor-pointer"
        >
          <div className="w-18 h-18 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center shadow-xl shadow-emerald-500/40 transition-transform active:scale-95 animate-bounce">
            <Phone className="w-7 h-7 text-white" />
          </div>
          <span className="text-xs font-bold text-emerald-300">Qəbul et</span>
        </button>
      </div>
    </div>
  );
};
