import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  Film,
  Gift,
  Heart,
  Megaphone,
  MessageCircle,
  Phone,
  Settings,
  UserPlus,
} from 'lucide-react';
import type { PushPermissionState } from '../lib/notifications';
import type { AppNotification, NotificationPreferences } from '../types/pultok';

interface NotificationsDropdownProps {
  isOpen?: boolean;
  onClose?: () => void;
  notifications: AppNotification[];
  preferences: NotificationPreferences;
  permissionState: PushPermissionState;
  onNotificationClick: (notif: AppNotification) => void;
  onMarkAllRead: () => void;
  onUpdatePreferences: (next: NotificationPreferences) => void;
  onRequestPushPermission: () => void;
  onOpenMessages: () => void;
  hideTriggerButton?: boolean;
}

export const NotificationsDropdown: React.FC<NotificationsDropdownProps> = ({
  isOpen: controlledOpen,
  onClose,
  notifications,
  preferences,
  permissionState,
  onNotificationClick,
  onMarkAllRead,
  onUpdatePreferences,
  onRequestPushPermission,
  onOpenMessages,
  hideTriggerButton = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const isOpen = isControlled ? controlledOpen : internalOpen;
  const setIsOpen = (val: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof val === 'function' ? val(isOpen) : val;
    if (isControlled) {
      if (!next) onClose?.();
    } else {
      setInternalOpen(next);
    }
  };

  const [viewMode, setViewMode] = useState<'list' | 'settings'>('list');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-notif-trigger="true"]')) return;
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (isControlled) {
          onClose?.();
        } else {
          setInternalOpen(false);
        }
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isControlled) {
          onClose?.();
        } else {
          setInternalOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isControlled, isOpen, onClose]);

  const renderIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'message':
        return <MessageCircle className="w-4 h-4 text-sky-400" />;
      case 'post':
        return <Film className="w-4 h-4 text-amber-400" />;
      case 'like':
      case 'comment':
        return <Heart className="w-4 h-4 text-rose-400" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-emerald-400" />;
      case 'gift':
        return <Gift className="w-4 h-4 text-amber-400" />;
      case 'call':
        return <Phone className="w-4 h-4 text-emerald-400" />;
      case 'announcement':
      default:
        return <Megaphone className="w-4 h-4 text-amber-400" />;
    }
  };

  const permissionLabel: Record<PushPermissionState, string> = {
    granted: 'İcazə verilib (Aktiv)',
    default: 'İcazə verilməyib',
    denied: 'Brauzer tərəfindən bloklanıb',
    unsupported: 'Bu cihazda dəstəklənmir',
  };

  const togglePref = (key: keyof Omit<NotificationPreferences, 'oneSignalAppId'>) => {
    onUpdatePreferences({
      ...preferences,
      [key]: !preferences[key],
    });
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      {!hideTriggerButton && (
        <button
          type="button"
          data-notif-trigger="true"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label="Bildirişlər"
          aria-expanded={isOpen}
          className="relative p-2 rounded-lg border border-white/15 bg-[#131A2A] text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="font-mono-num absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-label="Bildiriş Mərkəzi"
          className="fixed right-3 sm:right-6 top-16 w-[calc(100vw-1.5rem)] sm:w-96 rounded-2xl border border-white/15 bg-[#131A2A] shadow-2xl overflow-hidden z-50"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 bg-[#0B0F19]">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-sm font-bold text-white">Bildirişlər</h2>
              {unreadCount > 0 && (
                <span className="font-mono-num text-xs text-amber-400 font-semibold">
                  ({unreadCount} yeni)
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {viewMode === 'list' && unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="px-2 py-1 rounded-lg text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/5 inline-flex items-center gap-1 cursor-pointer"
                  title="Hamısını oxunmuş et"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Hamısını oxu</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === 'list' ? 'settings' : 'list'))}
                className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  viewMode === 'settings'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title="Bildiriş ayarları"
                aria-label="Bildiriş ayarları"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'list' ? (
            <>
              <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center space-y-1.5">
                    <Bell className="w-7 h-7 text-slate-500 mx-auto" />
                    <p className="text-xs font-medium text-slate-300">Hələ bildiriş yoxdur</p>
                    <p className="text-[11px] text-slate-500">
                      Yeni mesaj, bəyənmə, şərh, izləyici və sistem elanları burada görünəcək.
                    </p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => {
                        onNotificationClick(notif);
                        setIsOpen(false);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                        notif.isRead
                          ? 'hover:bg-white/[0.03]'
                          : 'bg-amber-400/[0.06] hover:bg-amber-400/[0.11]'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-lg border border-white/10 bg-[#0B0F19] flex items-center justify-center shrink-0 mt-0.5">
                        {renderIcon(notif.type)}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-white truncate">{notif.title}</p>
                          {!notif.isRead && (
                            <span className="text-[10px] font-semibold text-amber-400 shrink-0">
                              Yeni
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 line-clamp-2 leading-snug">
                          {notif.body}
                        </p>
                        <p className="text-[11px] text-slate-500">{notif.createdAt}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 border-t border-white/10 bg-[#0B0F19] flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onOpenMessages();
                    setIsOpen(false);
                  }}
                  className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Şəxsi Mesajlara Keç</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('settings')}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Push Ayarları
                </button>
              </div>
            </>
          ) : (
            <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
              {/* Browser & Phone Push Permission Status */}
              <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">Telefon / Brauzer Push</span>
                  <span
                    className={`font-medium ${
                      permissionState === 'granted'
                        ? 'text-emerald-400'
                        : permissionState === 'denied'
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {permissionLabel[permissionState]}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Notification API və OneSignal vasitəsilə yeni mesaj və yeniliklər telefon
                  ekranınıza ani düşür.
                </p>
                {permissionState !== 'granted' && permissionState !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={onRequestPushPermission}
                    className="w-full py-2 px-3 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
                  >
                    Bildirişlərə İcazə Ver
                  </button>
                )}
              </div>

              {/* Event Preferences */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Bildiriş Kateqoriyaları</p>
                {(
                  [
                    { key: 'pushEnabled', label: 'Telefon / Brauzer ekran push bildirişləri' },
                    { key: 'messages', label: 'Yeni şəxsi mesajlar' },
                    { key: 'posts', label: 'İzlədiyim yaradıcıların yeni paylaşımları' },
                    { key: 'likesAndComments', label: 'Bəyənmə və şərhlər' },
                    { key: 'follows', label: 'Yeni izləyicilər' },
                    { key: 'announcements', label: 'Platforma elanları və yeni tapşırıqlar' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#0B0F19] px-3 py-2 text-xs text-slate-200 cursor-pointer hover:border-white/15"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={preferences[item.key]}
                      onChange={() => togglePref(item.key)}
                      className="accent-amber-400 w-4 h-4 shrink-0"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
