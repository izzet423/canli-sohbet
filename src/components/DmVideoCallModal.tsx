import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  PhoneOff,
  Video,
} from 'lucide-react';
import { ASSETS } from '../data/seedData';
import type { InboxFriend } from '../types/pultok';
import { SimulatedCameraFeed } from './SimulatedCameraFeed';

interface DmVideoCallModalProps {
  isOpen: boolean;
  friend: InboxFriend | null;
  callMode?: 'audio' | 'video';
  currentUserAvatarUrl?: string;
  currentUserName?: string;
  onClose: () => void;
}

export const DmVideoCallModal: React.FC<DmVideoCallModalProps> = ({
  isOpen,
  friend,
  callMode = 'video',
  currentUserAvatarUrl = ASSETS.vipAvatar,
  currentUserName = 'Sən',
  onClose,
}) => {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(callMode === 'video');
  const [hasCameraStream, setHasCameraStream] = useState(false);
  const [isSimulatedMode, setIsSimulatedMode] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!isOpen || !friend) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setHasCameraStream(false);
      setIsSimulatedMode(false);
      setCallSeconds(0);
      return;
    }

    let cancelled = false;
    setMicOn(true);
    setCamOn(callMode === 'video');
    setCallSeconds(0);
    setIsSimulatedMode(false);

    const constraints: MediaStreamConstraints =
      callMode === 'audio'
        ? { audio: true, video: false }
        : { video: { facingMode: 'user' }, audio: true };

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia(constraints)
        .then((media) => {
          if (cancelled) {
            media.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = media;
          if (callMode === 'video' && localVideoRef.current) {
            localVideoRef.current.srcObject = media;
          }
          setHasCameraStream(callMode === 'video' && media.getVideoTracks().length > 0);
          setIsSimulatedMode(false);
        })
        .catch(() => {
          if (!cancelled) {
            setHasCameraStream(false);
            setIsSimulatedMode(callMode === 'video');
          }
        });
    } else {
      setHasCameraStream(false);
      setIsSimulatedMode(callMode === 'video');
    }

    const timer = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, friend, callMode]);

  useEffect(() => {
    const stream = streamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = micOn;
    });
  }, [micOn]);

  useEffect(() => {
    const stream = streamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = camOn;
    });
  }, [camOn]);

  if (!isOpen || !friend) return null;

  const mins = String(Math.floor(callSeconds / 60)).padStart(2, '0');
  const secs = String(callSeconds % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-[90] h-[100dvh] w-full bg-[#090D18] text-white flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${friend.name} ilə video zəng`}
    >
      {/* Full-Screen Remote / Backdrop Layer */}
      <div className="relative flex-1 w-full overflow-hidden flex items-center justify-center">
        <img
          src={friend.avatarUrl}
          alt={friend.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 blur-md scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-[#0B0F19]/45 to-black/85" />

        {/* Center Peer Card */}
        <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-3">
          <div className="relative w-28 h-28 rounded-full p-1 bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-500 shadow-2xl">
            {callMode === 'audio' && micOn && (
              <span
                aria-hidden="true"
                className="absolute -inset-2 rounded-full border-2 border-emerald-400/60 animate-voice-ring"
              />
            )}
            <img
              src={friend.avatarUrl}
              alt={friend.name}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover border-2 border-[#090D18]"
            />
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              {friend.name}
            </h2>
            <p className="text-xs sm:text-sm text-amber-300 font-mono-num mt-1">
              {callSeconds < 2
                ? 'Zəng edilir...'
                : `${callMode === 'audio' ? 'Səsli Zəng' : 'Video Zəng'} · ${mins}:${secs}`}
            </p>
            {callMode === 'video' && isSimulatedMode && (
              <p className="mt-2 px-3 py-1 rounded-xl bg-black/55 border border-sky-400/30 text-[11px] text-sky-200 max-w-xs mx-auto">
                Simulyasiya edilmiş kamera aktivdir (Real kamera əsas domen/APK-da açılacaq)
              </p>
            )}
          </div>
        </div>

        {/* Local Camera Picture-in-Picture Preview */}
        {callMode === 'video' && (
          <div className="absolute top-[max(18px,env(safe-area-inset-top))] right-4 z-20 w-28 h-40 sm:w-36 sm:h-52 rounded-2xl overflow-hidden border border-white/25 bg-[#121728] shadow-2xl flex items-center justify-center">
            {camOn && hasCameraStream ? (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
            ) : camOn && isSimulatedMode ? (
              <SimulatedCameraFeed
                avatarUrl={currentUserAvatarUrl}
                name={currentUserName}
                variant="pip"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-slate-400">
                <Video className="w-6 h-6 opacity-60" />
                <span className="text-[10px] font-semibold">Kamera bağlı</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls: Mic, Camera, Red Hang Up */}
      <footer className="relative z-20 px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] bg-black/75 backdrop-blur-lg border-t border-white/10 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={() => setMicOn((prev) => !prev)}
          aria-label={micOn ? 'Mikrofonu bağla' : 'Mikrofonu aç'}
          className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            micOn
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : 'bg-white text-slate-950'
          }`}
        >
          {micOn ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Zəngi bitir"
          className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-xl shadow-rose-600/40 cursor-pointer active:scale-95 transition-transform"
        >
          <PhoneOff className="w-7 h-7" />
        </button>

        <button
          type="button"
          onClick={() => setCamOn((prev) => !prev)}
          aria-label={camOn ? 'Kameranı bağla' : 'Kameranı aç'}
          className={`w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            camOn
              ? 'bg-white/15 hover:bg-white/25 text-white'
              : 'bg-white text-slate-950'
          }`}
        >
          {camOn ? <Camera className="w-6 h-6" /> : <CameraOff className="w-6 h-6" />}
        </button>
      </footer>
    </div>
  );
};
