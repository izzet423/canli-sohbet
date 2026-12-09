export interface VipLevelInfo {
  level: number;
  label: string;
  badgeClass: string;
  icon: string;
  glowClass: string;
}

/**
 * Calculates user VIP / Supporter level based on coins spent on gifts or activities.
 * Levels:
 * - 0 - 99 coins: Lv.1 Yeni (🌱)
 * - 100 - 499 coins: Lv.2 Zabit (⚡)
 * - 500 - 1,499 coins: Lv.3 Rıtsar (⭐)
 * - 1,500 - 4,999 coins: Lv.4 Baron (🔥)
 * - 5,000 - 9,999 coins: Lv.5 Lord (💎)
 * - 10,000+ coins: VIP Şah (👑)
 */
export function getUserVipLevel(spentCoins: number): VipLevelInfo {
  const coins = Math.max(0, Math.floor(spentCoins || 0));

  if (coins >= 10000) {
    return {
      level: 6,
      label: 'VIP Şah',
      badgeClass: 'bg-gradient-to-r from-amber-400 via-rose-500 to-purple-600 text-white border-amber-300 shadow-sm shadow-amber-500/30',
      icon: '👑',
      glowClass: 'text-amber-300 font-black',
    };
  }
  if (coins >= 5000) {
    return {
      level: 5,
      label: 'Lv.5 Lord',
      badgeClass: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-300/80 shadow-sm shadow-purple-500/20',
      icon: '💎',
      glowClass: 'text-purple-300 font-extrabold',
    };
  }
  if (coins >= 1500) {
    return {
      level: 4,
      label: 'Lv.4 Baron',
      badgeClass: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white border-rose-300/80 shadow-sm shadow-rose-500/20',
      icon: '🔥',
      glowClass: 'text-rose-300 font-extrabold',
    };
  }
  if (coins >= 500) {
    return {
      level: 3,
      label: 'Lv.3 Rıtsar',
      badgeClass: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black border-amber-200 shadow-sm shadow-amber-500/20',
      icon: '⭐',
      glowClass: 'text-amber-400 font-bold',
    };
  }
  if (coins >= 100) {
    return {
      level: 2,
      label: 'Lv.2 Zabit',
      badgeClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-300/70',
      icon: '⚡',
      glowClass: 'text-emerald-300 font-semibold',
    };
  }
  return {
    level: 1,
    label: 'Lv.1 Yeni',
    badgeClass: 'bg-slate-800 text-slate-300 border-white/20',
    icon: '🌱',
    glowClass: 'text-slate-300 font-normal',
  };
}
