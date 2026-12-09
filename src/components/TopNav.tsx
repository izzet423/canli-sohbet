import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  Gamepad2,
  Home,
  ListTodo,
  Menu,
  MessageCircle,
  Plus,
  Radio,
  ShieldCheck,
  ShoppingBag,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Wallet,
  Zap,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { PushPermissionState } from '../lib/notifications';
import type {
  ApkConfig,
  AppNotification,
  AppTab,
  NotificationPreferences,
  UserProfile,
} from '../types/pultok';
import { NotificationsDropdown } from './NotificationsDropdown';
import { IOSInstallGuideModal, PWAInstallGuideModal, PWAInstallButton } from './PWAInstallButton';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  profile: UserProfile;
  apkConfig: ApkConfig;
  isApkMode: boolean;
  isGoogleAuthed: boolean;
  notifications: AppNotification[];
  notificationPrefs: NotificationPreferences;
  pushPermission: PushPermissionState;
  unreadMessagesCount: number;
  onNotificationClick: (notif: AppNotification) => void;
  onMarkAllNotificationsRead: () => void;
  onUpdateNotificationPrefs: (next: NotificationPreferences) => void;
  onRequestPushPermission: () => void;
  onOpenCreate: () => void;
  onOpenMessages: () => void;
  onOpenAuth: () => void;
  onOpenWallet: (tab?: 'buy' | 'withdraw') => void;
  canAccessAdmin?: boolean;
  adminRoleLabel?: string;
  pendingPaymentsCount?: number;
  onOpenAdmin?: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  giftSoundEnabled: boolean;
  onToggleGiftSound: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  profile,
  apkConfig,
  isApkMode,
  isGoogleAuthed,
  notifications,
  notificationPrefs,
  pushPermission,
  unreadMessagesCount,
  onNotificationClick,
  onMarkAllNotificationsRead,
  onUpdateNotificationPrefs,
  onRequestPushPermission,
  onOpenCreate,
  onOpenMessages,
  onOpenAuth,
  onOpenWallet,
  canAccessAdmin = false,
  adminRoleLabel = 'Admin',
  pendingPaymentsCount = 0,
  onOpenAdmin,
  onNotify,
  giftSoundEnabled,
  onToggleGiftSound,
}) => {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [showIOSGuideModal, setShowIOSGuideModal] = useState(false);
  const [showPWAGuideModal, setShowPWAGuideModal] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const { isInstalled, isIOS, install } = usePWAInstall();

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;
  const isSignedIn =
    isGoogleAuthed || (profile.id !== 'guest' && Boolean(profile.email));

  useEffect(() => {
    if (!isMoreOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMoreOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isMoreOpen]);

  const moreItems: { id: Exclude<AppTab, 'admin' | 'discover' | 'profile'>; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'rooms', label: 'Otaqlar', icon: <Radio className="w-4 h-4 text-rose-400" />, badge: 'Canlı' },
    { id: 'games', label: 'Oyunlar', icon: <Gamepad2 className="w-4 h-4 text-amber-400" /> },
    { id: 'tasks', label: 'Tapşırıqlar', icon: <ListTodo className="w-4 h-4 text-emerald-400" /> },
    { id: 'recommendations', label: 'Tövsiyələr', icon: <ShoppingBag className="w-4 h-4 text-sky-400" /> },
    { id: 'leaderboard', label: 'Liderlər', icon: <Trophy className="w-4 h-4 text-amber-300" /> },
  ];

  const isSecondaryActive = moreItems.some((m) => m.id === activeTab);

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip border-b border-white/10 bg-[#0B0F19]/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl w-full mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 min-w-0">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('discover')}
            className="font-display text-lg sm:text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md cursor-pointer"
          >
            Pul<span className="text-amber-400">Tok</span>
          </button>

          {/* Zone 2: Desktop Primary Navigation Links */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1.5 xl:gap-2.5 min-w-0" aria-label="Əsas naviqasiya">
            {/* 1. Kəşf et */}
            <button
              type="button"
              onClick={() => onSelectTab('discover')}
              className={`relative px-1.5 lg:px-2 py-2 rounded-lg text-xs lg:text-sm font-medium inline-flex items-center gap-1 lg:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'discover'
                  ? 'text-white bg-white/5'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Home className={`w-4 h-4 ${activeTab === 'discover' ? 'text-amber-400' : ''}`} />
              <span>Kəşf et</span>
              {activeTab === 'discover' && (
                <span className="absolute inset-x-2 -bottom-[13px] h-0.5 bg-amber-400" />
              )}
            </button>

            {/* 1b. Canlı Otaqlar (lg+) */}
            <button
              type="button"
              onClick={() => onSelectTab('rooms')}
              className={`hidden lg:inline-flex relative px-2 py-2 rounded-lg text-xs lg:text-sm font-medium items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'rooms'
                  ? 'text-white bg-white/5'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Radio className={`w-4 h-4 ${activeTab === 'rooms' ? 'text-rose-400' : ''}`} />
              <span>Otaqlar</span>
              {activeTab === 'rooms' && (
                <span className="absolute inset-x-2 -bottom-[13px] h-0.5 bg-amber-400" />
              )}
            </button>

            {/* 1c. Oyunlar (lg+) */}
            <button
              type="button"
              onClick={() => onSelectTab('games')}
              className={`hidden lg:inline-flex relative px-2 py-2 rounded-lg text-xs lg:text-sm font-medium items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'games'
                  ? 'text-white bg-white/5'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Gamepad2 className={`w-4 h-4 ${activeTab === 'games' ? 'text-emerald-400' : ''}`} />
              <span>Oyunlar</span>
              {activeTab === 'games' && (
                <span className="absolute inset-x-2 -bottom-[13px] h-0.5 bg-amber-400" />
              )}
            </button>

            {/* 2. Bildirişlər */}
              <button
                type="button"
                data-notif-trigger="true"
                onClick={() => {
                  if (!isSignedIn) {
                    onOpenAuth();
                    return;
                  }
                  setIsNotificationsOpen((v) => !v);
                }}
                aria-expanded={isNotificationsOpen}
              className={`relative px-1.5 lg:px-2 py-2 rounded-lg text-xs lg:text-sm font-medium inline-flex items-center gap-1 lg:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isNotificationsOpen
                  ? 'text-white bg-white/5'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Bell className={`w-4 h-4 ${isNotificationsOpen ? 'text-amber-400' : ''}`} />
              <span>Bildirişlər</span>
              {unreadNotificationsCount > 0 && (
                <span className="font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* 3. Center Glowing TikTok-Style Neon "+" Button */}
            <button
              type="button"
              onClick={onOpenCreate}
              aria-label="Yeni paylaşım yarat"
              title="Video, şəkil və ya status paylaş"
              className="relative group mx-0.5 lg:mx-1 px-3 lg:px-4 py-1.5 rounded-xl bg-white text-slate-950 font-extrabold inline-flex items-center justify-center shadow-[_-3px_0_0_#22d3ee,_3px_0_0_#f43f5e,_0_0_16px_rgba(34,211,238,0.35)] hover:scale-105 active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <Plus className="w-5 h-5 stroke-[3]" />
            </button>

            {/* 4. Mesajlar */}
            <button
              type="button"
              onClick={onOpenMessages}
              className="relative px-1.5 lg:px-2 py-2 rounded-lg text-xs lg:text-sm font-medium text-slate-400 hover:text-slate-100 inline-flex items-center gap-1 lg:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Mesajlar</span>
              {unreadMessagesCount > 0 && (
                <span className="font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-sky-400 text-slate-950 text-[10px] font-bold inline-flex items-center justify-center">
                  {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
                </span>
              )}
            </button>

            {/* 5. Profilim */}
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              className={`relative px-1.5 lg:px-2 py-2 rounded-lg text-xs lg:text-sm font-medium inline-flex items-center gap-1 lg:gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'profile'
                  ? 'text-white bg-white/5'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <User className={`w-4 h-4 ${activeTab === 'profile' ? 'text-amber-400' : ''}`} />
              <span>Profilim</span>
              {activeTab === 'profile' && (
                <span className="absolute inset-x-2 -bottom-[13px] h-0.5 bg-amber-400" />
              )}
            </button>
          </nav>

          {/* Zone 3: Golden Admin Panel Button (Admins) + Sound Toggle + "Daha çox" Menu + PWA + Auth */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {canAccessAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Admin Panel"
                title="Admin Panelini Aç"
                className={`relative h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'admin'
                    ? 'bg-amber-300 text-slate-950 ring-2 ring-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.55)]'
                    : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 hover:brightness-105 shadow-[0_0_16px_rgba(251,191,36,0.4)]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="hidden sm:inline">Admin Panel</span>
                <span className="sm:hidden">Admin</span>
                {pendingPaymentsCount > 0 && (
                  <span className="font-mono-num min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                    {pendingPaymentsCount > 99 ? '99+' : pendingPaymentsCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleGiftSound}
              aria-label={giftSoundEnabled ? 'Hədiyyə səslərini söndür' : 'Hədiyyə səslərini aç'}
              title={giftSoundEnabled ? 'Hədiyyə səsləri: Açıq' : 'Hədiyyə səsləri: Bağlı'}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                giftSoundEnabled
                  ? 'border-amber-400/35 bg-[#131A2A] text-amber-400 hover:border-amber-400/60'
                  : 'border-white/10 bg-[#131A2A] text-slate-400 hover:border-white/25 hover:text-slate-200'
              }`}
            >
              {giftSoundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Daha çox (Rooms, Games, Tasks, Recommendations, Leaderboard, APK Download) */}
            <div ref={moreRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!isSignedIn) {
                    onOpenAuth();
                    return;
                  }
                  setIsMoreOpen((v) => !v);
                }}
                aria-expanded={isMoreOpen}
                aria-label="Daha çox bölmələr"
                className={`relative h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isMoreOpen || isSecondaryActive
                    ? 'border-amber-400/50 bg-amber-400/10 text-amber-300'
                    : 'border-white/15 bg-[#131A2A] text-slate-200 hover:border-white/30 hover:text-white'
                }`}
              >
                <Menu className="w-4 h-4" />
                <span className="hidden lg:inline">Daha çox</span>
                {canAccessAdmin && pendingPaymentsCount > 0 && (
                  <span className="font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                    {pendingPaymentsCount > 99 ? '99+' : pendingPaymentsCount}
                  </span>
                )}
                <ChevronDown className="w-3.5 h-3.5 opacity-75" />
              </button>

              {isMoreOpen && (
                <div
                  role="menu"
                  aria-label="Əlavə bölmələr"
                  className="absolute right-0 top-11 w-[min(15.5rem,calc(100vw-1.5rem))] rounded-2xl border border-white/15 bg-[#131A2A] p-2 shadow-2xl z-50 space-y-1"
                >
                  {canAccessAdmin && onOpenAdmin && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onOpenAdmin();
                        setIsMoreOpen(false);
                      }}
                      className="w-full px-3 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:from-amber-300 hover:to-yellow-200 shadow-[0_0_14px_rgba(251,191,36,0.3)] flex items-center justify-between gap-2 transition-all cursor-pointer mb-1"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-slate-950 shrink-0" />
                        <span>Admin Paneli Aç</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {pendingPaymentsCount > 0 && (
                          <span className="font-mono-num min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                            {pendingPaymentsCount > 99 ? '99+' : pendingPaymentsCount}
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/15 text-slate-950 text-[10px] font-bold">
                          {adminRoleLabel}
                        </span>
                      </span>
                    </button>
                  )}

                  {moreItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelectTab(item.id);
                          setIsMoreOpen(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30'
                            : 'text-slate-200 hover:bg-white/5'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          {item.icon}
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onOpenWallet('buy');
                      setIsMoreOpen(false);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-semibold text-amber-300 bg-amber-400/10 border border-amber-400/30 hover:bg-amber-400/20 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Wallet className="w-4 h-4 text-amber-400" />
                      <span>Sikkə Al / Pul Çıxar</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      Kart / m10
                    </span>
                  </button>

                  {!isApkMode && !isInstalled && (
                    <div className="border-t border-white/10 mt-1 pt-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        data-guest-allowed="true"
                        onClick={async () => {
                          setIsMoreOpen(false);
                          if (isIOS) {
                            setShowIOSGuideModal(true);
                            return;
                          }
                          const ok = await install();
                          if (ok) {
                            onNotify(
                              'PulTok tətbiqi ana ekranınıza quraşdırıldı!',
                              'success'
                            );
                          } else {
                            setShowPWAGuideModal(true);
                          }
                        }}
                        className="w-full px-3 py-2.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-amber-400/20 to-yellow-400/20 border border-amber-400/40 text-amber-300 hover:bg-amber-400/30 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Zap className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                          <span>Tətbiqi Quraşdır / 1 Kliklə Yüklə</span>
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!isApkMode && (
              <div className="inline-flex shrink-0">
                <PWAInstallButton
                  variant="header"
                  compact
                  onNotify={onNotify}
                  onInstalled={() =>
                    onNotify('PulTok tətbiqi cihazınıza quraşdırıldı!', 'success')
                  }
                />
              </div>
            )}

            {isSignedIn ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="h-8 sm:h-9 px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[82px] sm:max-w-[125px] lg:max-w-[190px] truncate"
              >
                <span className="hidden sm:inline">
                  {profile.fullName} · {profile.coins} Sikkə
                </span>
                <span className="sm:hidden font-mono-num">{profile.coins} Sikkə</span>
              </button>
            ) : (
              <button
                type="button"
                data-guest-allowed="true"
                onClick={onOpenAuth}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="hidden sm:inline">Daxil Ol / Qeydiyyat</span>
                <span className="sm:hidden">Giriş / Qeydiyyat</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Controlled Shared Notifications Panel (triggered from desktop or mobile Bildirişlər) */}
      <NotificationsDropdown
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        hideTriggerButton
        notifications={notifications}
        preferences={notificationPrefs}
        permissionState={pushPermission}
        onNotificationClick={onNotificationClick}
        onMarkAllRead={onMarkAllNotificationsRead}
        onUpdatePreferences={onUpdateNotificationPrefs}
        onRequestPushPermission={onRequestPushPermission}
        onOpenMessages={onOpenMessages}
      />

      {/* Mobile Bottom Navigation — Exact TikTok-Style 5 Buttons (100vw Safe) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 w-full max-w-full overflow-hidden min-h-[64px] pb-[env(safe-area-inset-bottom)] border-t border-white/10 bg-[#0B0F19]/95 backdrop-blur-xl grid grid-cols-5 items-center"
        aria-label="Mobil naviqasiya"
      >
        {/* 1. Kəşf et */}
        <button
          type="button"
          onClick={() => onSelectTab('discover')}
          className={`min-w-0 w-full h-14 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'discover' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Home className="w-5 h-5 shrink-0" />
          <span className="truncate max-w-full">Kəşf et</span>
        </button>

        {/* 2. Bildirişlər */}
        <button
          type="button"
          data-notif-trigger="true"
          onClick={() => {
            if (!isSignedIn) {
              onOpenAuth();
              return;
            }
            setIsNotificationsOpen((v) => !v);
          }}
          className={`relative min-w-0 w-full h-14 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
            isNotificationsOpen ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <Bell className="w-5 h-5 shrink-0" />
            {unreadNotificationsCount > 0 && (
              <span className="font-mono-num absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </div>
          <span className="truncate max-w-full">Bildirişlər</span>
        </button>

        {/* 3. Ortada parlaq neon "+" düyməsi */}
        <div className="min-w-0 w-full flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenCreate}
            aria-label="Paylaşım yarat"
            className="w-11 sm:w-12 h-8 rounded-xl bg-white text-slate-950 flex items-center justify-center shadow-[_-3px_0_0_#22d3ee,_3px_0_0_#f43f5e,_0_0_16px_rgba(34,211,238,0.4)] active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <Plus className="w-5 h-5 stroke-[3]" />
          </button>
        </div>

        {/* 4. Mesajlar */}
        <button
          type="button"
          onClick={onOpenMessages}
          className="relative min-w-0 w-full h-14 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
        >
          <div className="relative">
            <MessageCircle className="w-5 h-5 shrink-0" />
            {unreadMessagesCount > 0 && (
              <span className="font-mono-num absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-sky-400 text-slate-950 text-[9px] font-bold flex items-center justify-center">
                {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
              </span>
            )}
          </div>
          <span className="truncate max-w-full">Mesajlar</span>
        </button>

        {/* 5. Profilim */}
        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          className={`min-w-0 w-full h-14 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'profile' ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <User className="w-5 h-5 shrink-0" />
          <span className="truncate max-w-full">Profilim</span>
        </button>
      </nav>

      <IOSInstallGuideModal
        isOpen={showIOSGuideModal}
        onClose={() => setShowIOSGuideModal(false)}
      />

      <PWAInstallGuideModal
        isOpen={showPWAGuideModal}
        onClose={() => setShowPWAGuideModal(false)}
      />
    </>
  );
};
