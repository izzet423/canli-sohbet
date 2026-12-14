import React from 'react';

export interface LuxuryGiftIcon3DProps {
  giftId?: string;
  emoji?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LuxuryGiftIcon3DProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-32 h-32 sm:w-40 sm:h-40',
};

function resolveGiftKey(giftId?: string, emoji?: string): string {
  const id = (giftId || '').toLowerCase();
  if (id.includes('yacht') || emoji === '🛥️' || emoji === '🛳️') return 'golden_yacht';
  if (id.includes('crown') || emoji === '👑') return 'royal_crown';
  if (id.includes('rocket') || emoji === '🚀') return 'space_rocket';
  if (id.includes('car') || emoji === '🏎️') return 'supercar';
  if (id.includes('tower') || emoji === '🌆') return 'baku_towers';
  if (id.includes('mic') || emoji === '🎤') return 'mic';
  if (id.includes('heart') || emoji === '💖' || emoji === '❤️') return 'heart';
  if (id.includes('flower') || id.includes('rose') || emoji === '🌹') return 'flower';
  if (id.includes('coffee') || emoji === '☕') return 'coffee';
  if (id.includes('coin') || emoji === '🪙' || emoji === '💰') return 'coin';
  if (id.includes('diamond') || emoji === '💎' || emoji === '✨') return 'diamond';
  return 'default';
}

export const LuxuryGiftIcon3D: React.FC<LuxuryGiftIcon3DProps> = ({
  giftId,
  emoji = '🎁',
  size = 'md',
  className = '',
}) => {
  const key = resolveGiftKey(giftId, emoji);
  const sizeClass = SIZE_CLASSES[size];

  const renderSvg = () => {
    switch (key) {
      case 'flower':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <radialGradient id="roseGlow" cx="50%" cy="40%" r="55%">
                <stop offset="0%" stopColor="#FB7185" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="rosePetal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFE4E6" />
                <stop offset="30%" stopColor="#FB7185" />
                <stop offset="70%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#881337" />
              </linearGradient>
              <linearGradient id="goldStem" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="26" r="24" fill="url(#roseGlow)" />
            <path d="M32 34 L32 58" stroke="url(#goldStem)" strokeWidth="4" strokeLinecap="round" />
            <path d="M32 46 C22 44 17 38 19 32 C25 33 30 38 32 46 Z" fill="url(#goldStem)" stroke="#FEF9C3" strokeWidth="0.9" />
            <path d="M32 42 C42 40 47 34 45 28 C39 29 34 34 32 42 Z" fill="url(#goldStem)" stroke="#FEF9C3" strokeWidth="0.9" />
            <path d="M18 22 C14 34 22 38 32 36 C42 38 50 34 46 22 C42 12 22 12 18 22 Z" fill="url(#rosePetal)" stroke="#FDE047" strokeWidth="1.2" />
            <path d="M22 20 C21 29 27 33 32 32 C37 33 43 29 42 20 C39 14 25 14 22 20 Z" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="1" />
            <path d="M27 18 C27 23 30 25 32 25 C34 25 37 23 37 18 C35 15 29 15 27 18 Z" fill="#FFE4E6" opacity="0.9" />
            <polygon points="44,12 46,16 50,18 46,20 44,24 42,20 38,18 42,16" fill="#FFFFFF" />
          </svg>
        );

      case 'heart':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="crystalHeart" x1="15%" y1="10%" x2="85%" y2="90%">
                <stop offset="0%" stopColor="#FFF1F2" />
                <stop offset="28%" stopColor="#FB7185" />
                <stop offset="68%" stopColor="#E11D48" />
                <stop offset="100%" stopColor="#701A75" />
              </linearGradient>
              <linearGradient id="goldTrim" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="50%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="24" fill="#FB7185" opacity="0.22" />
            <path
              d="M32 54 C14 42 8 30 8 21 C8 13 14 8 21 8 C26 8 30 11 32 15 C34 11 38 8 43 8 C50 8 56 13 56 21 C56 30 50 42 32 54 Z"
              fill="url(#crystalHeart)"
              stroke="url(#goldTrim)"
              strokeWidth="2.4"
            />
            <polygon points="32,16 20,23 32,48 44,23" fill="#FDA4AF" opacity="0.32" />
            <path d="M16 18 C18 13 24 12 26 14" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.9" />
            <polygon points="50,10 51.5,14 55.5,15.5 51.5,17 50,21 48.5,17 44.5,15.5 48.5,14" fill="#FEF08A" />
          </svg>
        );

      case 'coffee':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="goldCup" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
            </defs>
            <ellipse cx="30" cy="52" rx="20" ry="5" fill="url(#goldCup)" stroke="#FEF9C3" strokeWidth="1" />
            <path d="M16 26 H44 V39 C44 46 38 51 30 51 C22 51 16 46 16 39 Z" fill="url(#goldCup)" stroke="#FEF9C3" strokeWidth="1.5" />
            <path d="M44 29 H49 C53 29 53 39 49 39 H44" fill="none" stroke="url(#goldCup)" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="30" cy="26" rx="14" ry="4" fill="#451A03" stroke="#FDE047" strokeWidth="1.2" />
            <path d="M24 19 C22 15 26 12 24 8 M32 18 C30 14 34 11 32 7 M39 19 C37 15 41 12 39 8" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.85" />
          </svg>
        );

      case 'mic':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="micHead" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#FDE047" />
                <stop offset="75%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
              <linearGradient id="micNeon" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="24" r="22" fill="#A855F7" opacity="0.22" />
            <rect x="22" y="8" width="20" height="28" rx="10" fill="url(#micHead)" stroke="#FEF9C3" strokeWidth="1.6" />
            <path d="M23 18 H41 M23 23 H41 M23 28 H41" stroke="#78350F" strokeWidth="1.4" opacity="0.55" />
            <path d="M16 26 C16 36 23 42 32 42 C41 42 48 36 48 26" fill="none" stroke="url(#micNeon)" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M32 42 V54 M22 54 H42" stroke="url(#micHead)" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="48,10 49.5,14 53.5,15.5 49.5,17 48,21 46.5,17 42.5,15.5 46.5,14" fill="#38BDF8" />
          </svg>
        );

      case 'baku_towers':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="flameTowerGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="40%" stopColor="#F59E0B" />
                <stop offset="80%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#7C2D12" />
              </linearGradient>
              <linearGradient id="towerGlass" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="55%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>
            <ellipse cx="32" cy="56" rx="24" ry="4" fill="#F59E0B" opacity="0.35" />
            {/* Left Flame */}
            <path d="M12 54 C11 38 15 24 22 14 C23 28 24 41 24 54 Z" fill="url(#towerGlass)" stroke="url(#flameTowerGold)" strokeWidth="1.6" />
            {/* Right Flame */}
            <path d="M52 54 C53 38 49 24 42 16 C41 28 40 41 40 54 Z" fill="url(#towerGlass)" stroke="url(#flameTowerGold)" strokeWidth="1.6" />
            {/* Center Tall Flame */}
            <path d="M23 55 C22 36 27 17 34 6 C39 20 42 38 41 55 Z" fill="url(#flameTowerGold)" stroke="#FEF9C3" strokeWidth="1.5" />
            <path d="M27 52 C27 36 30 22 34 12 C36 24 37 38 36 52 Z" fill="#38BDF8" opacity="0.45" />
            <polygon points="34,4 35.5,7.5 39,9 35.5,10.5 34,14 32.5,10.5 29,9 32.5,7.5" fill="#FFFFFF" />
          </svg>
        );

      case 'supercar':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="carGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="35%" stopColor="#FBBF24" />
                <stop offset="70%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#7C2D12" />
              </linearGradient>
              <linearGradient id="carWindshield" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="50%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>
            {/* Speed Flame Exhaust */}
            <path d="M2 39 L13 35 L11 41 L3 43 Z" fill="#F97316" opacity="0.9" />
            <path d="M4 40 L12 37 L10 41 Z" fill="#FEF08A" />
            {/* Chassis */}
            <path
              d="M8 38 L13 27 L25 22 L40 22 L53 31 L59 35 L58 43 L9 43 Z"
              fill="url(#carGold)"
              stroke="#FEF9C3"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Cabin Glass */}
            <path d="M20 27 L27 23 L38 23 L45 29 Z" fill="url(#carWindshield)" stroke="#38BDF8" strokeWidth="1" />
            {/* Neon Underbody */}
            <line x1="14" y1="44" x2="54" y2="44" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
            {/* Headlight */}
            <polygon points="52,32 58,34 55,36" fill="#E0F2FE" />
            {/* Wheels */}
            <circle cx="19" cy="42" r="6" fill="#0F172A" stroke="#FDE047" strokeWidth="2" />
            <circle cx="19" cy="42" r="2.2" fill="#38BDF8" />
            <circle cx="47" cy="42" r="6" fill="#0F172A" stroke="#FDE047" strokeWidth="2" />
            <circle cx="47" cy="42" r="2.2" fill="#38BDF8" />
          </svg>
        );

      case 'space_rocket':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="rocketBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#E2E8F0" />
                <stop offset="70%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#9A3412" />
              </linearGradient>
              <linearGradient id="rocketFlame" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Plasma Exhaust */}
            <path d="M25 46 L32 62 L39 46 Z" fill="url(#rocketFlame)" />
            <path d="M28 46 L32 56 L36 46 Z" fill="#FFFFFF" opacity="0.9" />
            {/* Fins */}
            <path d="M21 35 L11 47 L22 45 Z" fill="#F43F5E" stroke="#FDE047" strokeWidth="1.2" />
            <path d="M43 35 L53 47 L42 45 Z" fill="#F43F5E" stroke="#FDE047" strokeWidth="1.2" />
            {/* Body */}
            <path d="M32 6 C41 15 44 29 41 46 H23 C20 29 23 15 32 6 Z" fill="url(#rocketBody)" stroke="#FDE047" strokeWidth="1.5" />
            {/* Nose Cone */}
            <path d="M32 6 C37 11 39 15 40 18 H24 C25 15 27 11 32 6 Z" fill="#F59E0B" />
            {/* Sapphire Viewport */}
            <circle cx="32" cy="27" r="6" fill="#0EA5E9" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="30" cy="25" r="2" fill="#FFFFFF" opacity="0.85" />
            <polygon points="51,10 52.5,14 56.5,15.5 52.5,17 51,21 49.5,17 45.5,15.5 49.5,14" fill="#FEF08A" />
          </svg>
        );

      case 'royal_crown':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="crownGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="30%" stopColor="#FDE047" />
                <stop offset="68%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id="crownVelvet" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#581C87" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="26" fill="#FBBF24" opacity="0.22" />
            <path d="M12 45 L8 20 L22 30 L32 13 L42 30 L56 20 L52 45 Z" fill="url(#crownVelvet)" />
            <path
              d="M11 45 L7 19 L21 31 L32 12 L43 31 L57 19 L53 45 Z"
              fill="url(#crownGold)"
              stroke="#FEF9C3"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect x="11" y="45" width="42" height="7" rx="3" fill="url(#crownGold)" stroke="#FEF9C3" strokeWidth="1.2" />
            {/* Crown Jewels */}
            <circle cx="7" cy="18" r="3" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="32" cy="11" r="3.8" fill="#F43F5E" stroke="#FEF9C3" strokeWidth="1.2" />
            <circle cx="57" cy="18" r="3" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
            <polygon points="32,31 36,36 32,41 28,36" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="20" cy="48.5" r="2" fill="#F43F5E" />
            <circle cx="32" cy="48.5" r="2.3" fill="#38BDF8" />
            <circle cx="44" cy="48.5" r="2" fill="#F43F5E" />
            <polygon points="50,7 51.5,11 55.5,12.5 51.5,14 50,18 48.5,14 44.5,12.5 48.5,11" fill="#FFFFFF" />
          </svg>
        );

      case 'golden_yacht':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="yachtGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="40%" stopColor="#FBBF24" />
                <stop offset="85%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="yachtDeck" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>
            </defs>
            {/* Neon Cyan Ocean Waves */}
            <path d="M5 49 Q14 45 23 49 T41 49 T59 49" fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M9 54 Q18 51 27 54 T45 54 T57 54" fill="none" stroke="#0EA5E9" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            {/* Upper Bridge */}
            <path d="M22 25 L28 17 H41 L46 25 Z" fill="url(#yachtGold)" stroke="#FEF9C3" strokeWidth="1.2" />
            <rect x="27" y="12" width="3" height="5" fill="#FEF08A" />
            {/* Main Cabin */}
            <path d="M13 33 L19 24 H48 L53 33 Z" fill="url(#yachtDeck)" stroke="#FDE047" strokeWidth="1.3" />
            <rect x="23" y="27" width="18" height="3.5" rx="1.5" fill="#0284C7" />
            {/* Golden Hull */}
            <path d="M7 33 H59 L51 45 H13 Z" fill="url(#yachtGold)" stroke="#FEF9C3" strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="12" y1="38" x2="52" y2="38" stroke="#38BDF8" strokeWidth="1.5" opacity="0.85" />
            <polygon points="15,12 16.5,16 20.5,17.5 16.5,19 15,23 13.5,19 9.5,17.5 13.5,16" fill="#FEF08A" />
          </svg>
        );

      case 'diamond':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="diamondGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#7DD3FC" />
                <stop offset="75%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>
            </defs>
            <polygon points="18,14 46,14 56,26 32,54 8,26" fill="url(#diamondGrad)" stroke="#E0F2FE" strokeWidth="1.6" />
            <polygon points="18,14 46,14 40,26 24,26" fill="#E0F2FE" opacity="0.65" />
            <polygon points="24,26 40,26 32,54" fill="#38BDF8" opacity="0.55" />
          </svg>
        );

      case 'coin':
        return (
          <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="coinGold3D" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="35%" stopColor="#FBBF24" />
                <stop offset="75%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#78350F" />
              </linearGradient>
            </defs>
            <circle cx="32" cy="32" r="22" fill="url(#coinGold3D)" stroke="#FEF08A" strokeWidth="2" />
            <circle cx="32" cy="32" r="16" fill="none" stroke="#FEF9C3" strokeWidth="1.4" strokeDasharray="4 2" />
            <text x="32" y="39" textAnchor="middle" fill="#78350F" fontSize="20" fontWeight="900">
              P
            </text>
          </svg>
        );

      default:
        return (
          <span
            className="text-2xl sm:text-3xl leading-none select-none"
            style={{
              filter:
                'drop-shadow(0 4px 12px rgba(251,191,36,0.75)) drop-shadow(0 2px 3px rgba(0,0,0,0.65))',
            }}
          >
            {emoji}
          </span>
        );
    }
  };

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
      style={{
        filter:
          size === 'xl'
            ? 'drop-shadow(0 16px 38px rgba(251,191,36,0.78)) drop-shadow(0 6px 14px rgba(168,85,247,0.5))'
            : 'drop-shadow(0 5px 12px rgba(251,191,36,0.52)) drop-shadow(0 2px 3px rgba(0,0,0,0.65))',
      }}
    >
      {renderSvg()}
    </span>
  );
};
