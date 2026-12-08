import type { LiveRoom, RoomThemeId } from '../types/pultok';

export interface RoomThemeDefinition {
  id: RoomThemeId;
  label: string;
  shortLabel: string;
  subtitle: string;
  imageUrl: string;
  fallbackGradient: string;
  accentBorder: string;
  accentText: string;
  spotlightPrimary: string;
  spotlightSecondary: string;
  particleColors: string[];
  stageGlow: string;
}

export const LUXURY_ROOM_THEMES: Record<RoomThemeId, RoomThemeDefinition> = {
  royal_palace: {
    id: 'royal_palace',
    label: '🌌 Kosmik Kral Sarayı',
    shortLabel: 'Kosmik Saray',
    subtitle: 'Qızıl ulduz tozu və mərmər imperator taxtı',
    imageUrl: '/src/assets/images/room_bg_royal_palace_1796317993484.jpg',
    fallbackGradient: 'from-slate-950 via-indigo-950 to-amber-950',
    accentBorder: 'border-amber-300/60',
    accentText: 'text-amber-200',
    spotlightPrimary: 'rgba(251, 191, 36, 0.28)',
    spotlightSecondary: 'rgba(99, 102, 241, 0.26)',
    particleColors: ['#FDE68A', '#FBBF24', '#A5B4FC', '#FFFFFF'],
    stageGlow: 'from-amber-400/20 via-indigo-500/10 to-transparent',
  },
  baku_night: {
    id: 'baku_night',
    label: '🔥 Bakı Gecə Lüksü',
    shortLabel: 'Bakı Lüksü',
    subtitle: 'Alov Qüllələri, qızıl qığılcımlar və Xəzər parıltısı',
    imageUrl: '/src/assets/images/room_bg_baku_night_1796317992956.jpg',
    fallbackGradient: 'from-slate-950 via-amber-950 to-rose-950',
    accentBorder: 'border-amber-400/55',
    accentText: 'text-amber-300',
    spotlightPrimary: 'rgba(245, 158, 11, 0.3)',
    spotlightSecondary: 'rgba(244, 63, 94, 0.22)',
    particleColors: ['#FBBF24', '#FB923C', '#FDA4AF', '#FEF08A'],
    stageGlow: 'from-amber-500/22 via-rose-500/10 to-transparent',
  },
  neon_party: {
    id: 'neon_party',
    label: '💎 Neon VIP Klub',
    shortLabel: 'Neon Klub',
    subtitle: 'Kristal lazer işıqları, DJ ritmi və səhnə şousu',
    imageUrl: '/src/assets/images/room_bg_neon_party_1796317992417.jpg',
    fallbackGradient: 'from-zinc-950 via-emerald-950 to-cyan-950',
    accentBorder: 'border-emerald-400/55',
    accentText: 'text-emerald-300',
    spotlightPrimary: 'rgba(16, 185, 129, 0.28)',
    spotlightSecondary: 'rgba(56, 189, 248, 0.26)',
    particleColors: ['#34D399', '#38BDF8', '#FDE047', '#E0F2FE'],
    stageGlow: 'from-emerald-400/20 via-sky-500/12 to-transparent',
  },
  vip_lounge: {
    id: 'vip_lounge',
    label: '🌹 Romantik Qızıl Lounge',
    shortLabel: 'Qızıl Lounge',
    subtitle: 'Qızılgül, şam işığı və özəl VIP terras',
    imageUrl: '/src/assets/images/room_bg_vip_lounge_1796317993980.jpg',
    fallbackGradient: 'from-neutral-950 via-rose-950/90 to-amber-950',
    accentBorder: 'border-rose-300/50',
    accentText: 'text-rose-200',
    spotlightPrimary: 'rgba(251, 113, 133, 0.24)',
    spotlightSecondary: 'rgba(251, 191, 36, 0.24)',
    particleColors: ['#FDA4AF', '#FDE68A', '#FB7185', '#FFFFFF'],
    stageGlow: 'from-rose-400/20 via-amber-400/12 to-transparent',
  },
  romantic_coast: {
    id: 'romantic_coast',
    label: '🌹 Romantik Qızıl Lounge',
    shortLabel: 'Qızıl Lounge',
    subtitle: 'Ay işığında dənizkənarı VIP terras',
    imageUrl: '/src/assets/images/room_bg_romantic_coast_1796317993988.jpg',
    fallbackGradient: 'from-slate-950 via-sky-950 to-amber-950',
    accentBorder: 'border-rose-300/50',
    accentText: 'text-rose-200',
    spotlightPrimary: 'rgba(251, 113, 133, 0.24)',
    spotlightSecondary: 'rgba(251, 191, 36, 0.24)',
    particleColors: ['#FDA4AF', '#FDE68A', '#93C5FD', '#FFFFFF'],
    stageGlow: 'from-rose-400/18 via-sky-400/10 to-transparent',
  },
};

export const ROOM_THEME_LIST: RoomThemeDefinition[] = [
  LUXURY_ROOM_THEMES.royal_palace,
  LUXURY_ROOM_THEMES.baku_night,
  LUXURY_ROOM_THEMES.neon_party,
  LUXURY_ROOM_THEMES.vip_lounge,
];

export type RoomCategoryFilterKey =
  | 'all'
  | 'popular'
  | 'vip'
  | 'music'
  | 'chat'
  | 'game';

export const ROOM_LOBBY_FILTERS: { key: RoomCategoryFilterKey; label: string }[] = [
  { key: 'all', label: 'Hamısı' },
  { key: 'popular', label: '🔥 Populyar' },
  { key: 'vip', label: '👑 VIP Taxt' },
  { key: 'music', label: '🎵 Musiqi & Karaoke' },
  { key: 'chat', label: '💬 Tanışlıq & Söhbət' },
  { key: 'game', label: '🎮 Oyun & Yarış' },
];

export const ROOM_CREATE_CATEGORIES = [
  '🔥 Populyar',
  '👑 VIP Taxt',
  '🎵 Musiqi & Karaoke',
  '💬 Tanışlıq & Söhbət',
  '🎮 Oyun & Yarış',
] as const;

export function getRoomTheme(room: Pick<LiveRoom, 'id' | 'themeId' | 'category'>): RoomThemeDefinition {
  if (room.themeId && LUXURY_ROOM_THEMES[room.themeId]) {
    return LUXURY_ROOM_THEMES[room.themeId];
  }
  const cat = (room.category || '').toLowerCase();
  if (cat.includes('vip') || cat.includes('kral') || cat.includes('taxt')) {
    return LUXURY_ROOM_THEMES.royal_palace;
  }
  if (cat.includes('musiqi') || cat.includes('karaoke')) {
    return LUXURY_ROOM_THEMES.neon_party;
  }
  if (cat.includes('tanış') || cat.includes('romant') || cat.includes('dost')) {
    return LUXURY_ROOM_THEMES.vip_lounge;
  }
  return LUXURY_ROOM_THEMES.baku_night;
}

export function matchesRoomCategoryFilter(
  room: LiveRoom,
  filterKey: RoomCategoryFilterKey
): boolean {
  if (filterKey === 'all') return true;
  const cat = (room.category || '').toLowerCase();
  if (filterKey === 'popular') {
    return (
      cat.includes('populyar') ||
      room.participantCount >= 10 ||
      room.roomType === 'video' ||
      Boolean(room.isLiveVideoBroadcast)
    );
  }
  if (filterKey === 'vip') {
    return (
      cat.includes('vip') ||
      cat.includes('taxt') ||
      Boolean(room.isVipRoom) ||
      (room.entryPrice || 0) > 0
    );
  }
  if (filterKey === 'music') {
    return cat.includes('musiqi') || cat.includes('karaoke');
  }
  if (filterKey === 'chat') {
    return cat.includes('tanış') || cat.includes('söhbət') || cat.includes('dost');
  }
  if (filterKey === 'game') {
    return cat.includes('oyun') || cat.includes('yarış') || cat.includes('viktorina');
  }
  return true;
}

export const ROOM_SIGNATURE_GIFTS: {
  id: string;
  label: string;
  badge: string;
  emoji: string;
  cost: number;
  glowClass: string;
}[] = [
  {
    id: 'flower',
    label: 'Gül',
    badge: 'Zərif',
    emoji: '🌹',
    cost: 10,
    glowClass: 'from-rose-500/30 to-pink-500/10 border-rose-400/45',
  },
  {
    id: 'gold_heart',
    label: 'Ürək',
    badge: 'Sevgi',
    emoji: '💖',
    cost: 50,
    glowClass: 'from-pink-500/30 to-amber-500/15 border-pink-400/50',
  },
  {
    id: 'crown',
    label: 'Qızıl Tac',
    badge: 'Kral',
    emoji: '👑',
    cost: 200,
    glowClass: 'from-amber-500/35 to-yellow-500/15 border-amber-300/65',
  },
  {
    id: 'flame_rocket',
    label: 'Lüks Superkar / Alov Qüllələri',
    badge: 'Əfsanəvi Şou',
    emoji: '🏎️',
    cost: 1000,
    glowClass: 'from-amber-400/40 via-rose-500/25 to-purple-500/20 border-amber-300/80',
  },
];

export const ROOM_QUICK_GIFT_IDS = [
  'flower',
  'gold_heart',
  'crown',
  'supercar',
  'flame_rocket',
] as const;

export const ROOM_QUICK_STICKERS = [
  '👑',
  '🔥',
  '🌹',
  '💖',
  '😂',
  '👏',
  '💎',
  '🥂',
  '🎵',
  '🚀',
] as const;

export type RoomSoundEffectId = 'applause' | 'laugh' | 'dj';

export const ROOM_SOUND_EFFECTS: {
  id: RoomSoundEffectId;
  label: string;
  emoji: string;
  chatText: string;
}[] = [
  {
    id: 'applause',
    label: 'Alqış',
    emoji: '👏',
    chatText: '👏 Otaqda gurultulu alqış səsləndi!',
  },
  {
    id: 'laugh',
    label: 'Gülüş',
    emoji: '😂',
    chatText: '😂 Hamı birlikdə şən gülüşlə əylənir!',
  },
  {
    id: 'dj',
    label: 'DJ Siqnalı',
    emoji: '📯',
    chatText: '📯 DJ Siqnalı & Bass effekti səhnəni coşdurdu!',
  },
];

export interface WheelSlice {
  label: string;
  emoji: string;
  color: string;
  outcomeText: string;
}

export const ROOM_WHEEL_SLICES: WheelSlice[] = [
  {
    label: 'Kral Bonusu',
    emoji: '👑',
    color: '#F59E0B',
    outcomeText: 'Kral Bonusu qazandı! Otaq alqışlayır!',
  },
  {
    label: 'Mahnı Sırası',
    emoji: '🎵',
    color: '#10B981',
    outcomeText: 'Mahnı & Karaoke növbəsi qazandı — mikrofon sənindir!',
  },
  {
    label: 'Qızıl Qanad',
    emoji: '🦅',
    color: '#D97706',
    outcomeText: 'Qızıl Qanad uğuru çıxdı — VIP şans səninlədir!',
  },
  {
    label: 'Sual-Cavab',
    emoji: '💬',
    color: '#0EA5E9',
    outcomeText: 'Doğruluq yoxsa Cəsarət sualı növbəsi düşdü!',
  },
  {
    label: 'Almaz Şansı',
    emoji: '💎',
    color: '#8B5CF6',
    outcomeText: 'Almaz Şansı düşdü — böyük hədiyyə yağışı gözlənilir!',
  },
  {
    label: 'Atəşfəşanlıq',
    emoji: '🎆',
    color: '#EC4899',
    outcomeText: 'Atəşfəşanlıq sektoru düşdü — hamıya pozitiv enerji!',
  },
];

export interface OnlineMusicStation {
  id: string;
  label: string;
  title: string;
  badge: string;
  streamUrl: string;
  fallbackUrl: string;
}

export const ONLINE_MUSIC_STREAMS: OnlineMusicStation[] = [
  {
    id: 'az_pop',
    label: '🇦🇿 Azərbaycan Pop / Muğam',
    title: 'Azərbaycan Pop / Muğam · 106.3 FM Canlı',
    badge: 'Bakı 24/7',
    streamUrl: 'https://audiostr.atv.az/106.3fm',
    fallbackUrl: 'https://icecast.livetv.az/yurdfm',
  },
  {
    id: 'tr_hit',
    label: '🇹🇷 Türk Hit',
    title: 'Türk Hit · PowerTürk FM Canlı',
    badge: 'Türk Pop',
    streamUrl: 'https://listen.powerapp.com.tr/powerturk/mpeg/icecast.audio',
    fallbackUrl: 'https://listen.powerapp.com.tr/powerturkslow/mpeg/icecast.audio',
  },
  {
    id: 'ru_club',
    label: '🇷🇺 Rus Klub / Bass',
    title: 'Rus Klub / Bass · Radio Record Canlı',
    badge: 'Club Bass',
    streamUrl: 'https://radiorecord.hostingradio.ru/rus96.aacp',
    fallbackUrl: 'https://radiorecord.hostingradio.ru/rr_main96.aacp',
  },
  {
    id: 'lofi_chill',
    label: '🌙 Lo-Fi Chill',
    title: 'Lo-Fi Chill · Groove Salad 24/7',
    badge: 'Chill',
    streamUrl: 'https://ice1.somafm.com/groovesalad-128-mp3',
    fallbackUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
  },
  {
    id: 'dj_dance',
    label: '🎧 DJ Dance',
    title: 'DJ Dance · Beat Blender 24/7',
    badge: 'Club Mix',
    streamUrl: 'https://ice1.somafm.com/beatblender-128-mp3',
    fallbackUrl: 'https://ice2.somafm.com/beatblender-128-mp3',
  },
];

