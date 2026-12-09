import React from 'react';

interface SimulatedCameraFeedProps {
  avatarUrl: string;
  name: string;
  variant: 'circular' | 'pip' | 'fullscreen';
}

export const SimulatedCameraFeed: React.FC<SimulatedCameraFeedProps> = ({
  avatarUrl,
  name,
  variant,
}) => {
  if (variant === 'circular') {
    return (
      <div className="relative w-full h-full rounded-full overflow-hidden border-2 border-sky-400 bg-[#121728]">
        <img
          src={avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover animate-simulated-cam"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-sky-500/25 via-transparent to-amber-400/15 pointer-events-none" />
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-end gap-0.5 h-2.5 pointer-events-none">
          <span className="w-0.5 h-full rounded-full bg-sky-300 animate-eq-bar" />
          <span
            style={{ animationDelay: '0.2s' }}
            className="w-0.5 h-full rounded-full bg-amber-300 animate-eq-bar"
          />
          <span
            style={{ animationDelay: '0.4s' }}
            className="w-0.5 h-full rounded-full bg-sky-300 animate-eq-bar"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#101628]">
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover animate-simulated-cam"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-violet-950/15 to-black/35 pointer-events-none" />

      {/* Subtle Live Audio Wave Bars */}
      <div
        className={`absolute flex items-end gap-1 pointer-events-none ${
          variant === 'pip'
            ? 'bottom-2 left-2 h-3'
            : 'bottom-28 right-5 h-5'
        }`}
      >
        {[0, 0.18, 0.36, 0.12].map((delay, idx) => (
          <span
            key={idx}
            style={{ animationDelay: `${delay}s` }}
            className="w-1 h-full rounded-full bg-sky-400/90 animate-eq-bar"
          />
        ))}
      </div>

      {variant === 'pip' && (
        <div className="absolute top-1.5 left-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/65 backdrop-blur-sm text-[9px] font-bold text-sky-200 text-center truncate">
          Simulyasiya
        </div>
      )}
    </div>
  );
};
