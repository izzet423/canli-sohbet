import React from 'react';
import { Bell, Gamepad2, Home, MessageCircle, Plus, Radio, Search, ShieldCheck, User } from 'lucide-react';
import type { MainTab } from '../types/pultok';
import { ApkDownloadButton } from './ApkDownloadButton';
import { PWAInstallButton } from './PWAInstallButton';

interface BottomNavBarProps {
  activeTab: MainTab;
  unreadMessagesCount: number;
  unreadNotificationsCount?: number;
  siteName?: string;
  canAccessAdmin?: boolean;
  apkDownloadUrl?: string;
  hideApkButton?: boolean;
  onSelectTab: (tab: MainTab) => void;
  onOpenCreateMenu: () => void;
  onOpenAdminPanel?: () => void;
  onOpenGames?: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  unreadMessagesCount,
  unreadNotificationsCount = 0,
  siteName = 'PulTok',
  canAccessAdmin = false,
  apkDownloadUrl,
  hideApkButton = false,
  onSelectTab,
  onOpenCreateMenu,
  onOpenAdminPanel,
  onOpenGames,
}) => {
  const isHome = activeTab === 'home';
  const resolvedSiteName = (siteName || 'PulTok').trim() || 'PulTok';
  const siteInitial = resolvedSiteName.charAt(0).toUpperCase();

  return (
    <>
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 border-r border-white/10 bg-[#0A0E18] px-4 py-6 justify-between z-30">
        <div className="space-y-8">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 px-2 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-violet-600 flex items-center justify-center text-white font-display font-extrabold text-lg shadow-lg shadow-amber-500/20">
              {siteInitial}
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-white truncate">
              {resolvedSiteName}
            </span>
          </button>

          <nav className="space-y-1.5" aria-label="Əsas naviqasiya">
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'bg-white/12 text-amber-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Home className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">Ana Səhifə</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('search')}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-white/12 text-amber-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Search className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">Axtarış</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('rooms')}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'rooms'
                  ? 'bg-white/12 text-amber-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Radio className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">Otaqlar</span>
            </button>

            {onOpenGames && (
              <button
                type="button"
                onClick={onOpenGames}
                className="w-full min-h-[46px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer text-emerald-300 hover:bg-emerald-500/15 hover:text-emerald-200"
              >
                <Gamepad2 className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">Oyunlar</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectTab('inbox')}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl flex items-center justify-between gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'inbox'
                  ? 'bg-white/12 text-amber-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <MessageCircle className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">Mesajlar</span>
              </span>
              {unreadMessagesCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('notifications')}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl flex items-center justify-between gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'notifications'
                  ? 'bg-white/12 text-amber-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Bell className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">Bildirişlər</span>
              </span>
              {unreadNotificationsCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className={`w-full min-h-[46px] px-3.5 rounded-2xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-white/12 text-amber-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <User className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">Profil</span>
            </button>
          </nav>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onOpenCreateMenu}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-rose-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>Yeni Paylaşım / Canlı</span>
            </button>

            <ApkDownloadButton
              apkDownloadUrl={apkDownloadUrl}
              className="w-full"
            />
          </div>

          {canAccessAdmin && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="w-full min-h-[46px] rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-500/20 via-yellow-400/15 to-amber-400/25 text-amber-200 font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>Admin Panel</span>
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          <PWAInstallButton compact={true} />
          <p className="text-[11px] text-slate-500 px-2 truncate">
            {resolvedSiteName} · Mobil Sosial Platforma
          </p>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Navigation Bar (5 sections, <= 15% height) */}
      <nav
        aria-label="Mobil alt menyu"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-50 border-t transition-colors pb-[env(safe-area-inset-bottom)] ${
          isHome
            ? 'bg-black/85 backdrop-blur-md border-white/10'
            : 'bg-[#0B0F19]/95 backdrop-blur-lg border-white/10'
        }`}
      >
        <div className="grid grid-cols-6 items-center h-16 px-0.5">
          {/* 1. Ana Səhifə */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'home' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Home className={`w-5 h-5 ${activeTab === 'home' ? 'text-amber-300' : ''}`} />
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Ana Səhifə
            </span>
          </button>

          {/* 2. Axtarış */}
          <button
            type="button"
            onClick={() => onSelectTab('search')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'search' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Search className={`w-5 h-5 ${activeTab === 'search' ? 'text-amber-300' : ''}`} />
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Axtarış
            </span>
          </button>

          {/* 3. Otaqlar */}
          <button
            type="button"
            onClick={() => onSelectTab('rooms')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'rooms' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className={`w-5 h-5 ${activeTab === 'rooms' ? 'text-amber-300' : ''}`} />
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Otaqlar
            </span>
          </button>

          {/* 4. Ortadakı "+Canlı" düyməsi */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenCreateMenu}
              aria-label="Yeni paylaşım və ya canlı yayım yarat"
              className="min-w-[46px] min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition-transform"
            >
              <span className="relative w-10 h-6 flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 right-1.5 rounded-xl bg-amber-400"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-1.5 right-0 rounded-xl bg-rose-500"
                />
                <span className="relative w-8 h-6 rounded-xl bg-white text-slate-950 flex items-center justify-center shadow-md">
                  <Plus className="w-4 h-4 stroke-[3]" />
                </span>
              </span>
              <span className="text-[9px] sm:text-[10px] font-extrabold tracking-tight text-amber-300 whitespace-nowrap">
                +Canlı
              </span>
            </button>
          </div>

          {/* 5. Mesajlar */}
          <button
            type="button"
            onClick={() => onSelectTab('inbox')}
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'inbox' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="relative">
              <MessageCircle
                className={`w-5 h-5 ${activeTab === 'inbox' ? 'text-amber-300' : ''}`}
              />
              {unreadMessagesCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums shadow">
                  {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                </span>
              )}
            </div>
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Mesajlar
            </span>
          </button>

          {/* 6. Profil */}
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
              activeTab === 'profile' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className={`w-5 h-5 ${activeTab === 'profile' ? 'text-amber-300' : ''}`} />
            <span className="text-[9px] sm:text-[10px] font-semibold tracking-tight whitespace-nowrap">
              Profil
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
