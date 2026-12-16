import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __PULTOK_DEFERRED_INSTALL_PROMPT__?: BeforeInstallPromptEvent | null;
    __PULTOK_PWA_INSTALLED__?: boolean;
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.__PULTOK_PWA_INSTALLED__ === true) return true;
    const isMatchStandalone =
      typeof window.matchMedia === 'function' &&
      Boolean(window.matchMedia('(display-mode: standalone)')?.matches);
    const navStandalone =
      (window.navigator as unknown as { standalone?: boolean })?.standalone === true;
    return isMatchStandalone || navStandalone;
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() =>
      typeof window !== 'undefined'
        ? window.__PULTOK_DEFERRED_INSTALL_PROMPT__ || null
        : null
    );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandalonePwa());
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsInstalled(isStandalonePwa());

    if (window.__PULTOK_DEFERRED_INSTALL_PROMPT__) {
      setDeferredPrompt(window.__PULTOK_DEFERRED_INSTALL_PROMPT__);
    }

    try {
      const ua = window.navigator?.userAgent || '';
      const iosDevice =
        /iPad|iPhone|iPod/.test(ua) &&
        !(window as unknown as { MSStream?: unknown }).MSStream;
      setIsIOS(iosDevice);
    } catch {
      // Ignore unsupported navigator
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      try {
        e.preventDefault();
        const promptEvent = e as BeforeInstallPromptEvent;
        window.__PULTOK_DEFERRED_INSTALL_PROMPT__ = promptEvent;
        setDeferredPrompt(promptEvent);
      } catch {
        // Ignore
      }
    };

    const handleAppInstalled = () => {
      window.__PULTOK_PWA_INSTALLED__ = true;
      window.__PULTOK_DEFERRED_INSTALL_PROMPT__ = null;
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;
    const handleDisplayModeChange = () => {
      setIsInstalled(isStandalonePwa());
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    const activePrompt =
      deferredPrompt ||
      (typeof window !== 'undefined'
        ? window.__PULTOK_DEFERRED_INSTALL_PROMPT__
        : null);
    if (!activePrompt) return false;
    await activePrompt.prompt();
    const { outcome } = await activePrompt.userChoice;
    if (typeof window !== 'undefined') {
      window.__PULTOK_DEFERRED_INSTALL_PROMPT__ = null;
    }
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      if (typeof window !== 'undefined') {
        window.__PULTOK_PWA_INSTALLED__ = true;
      }
      setIsInstalled(true);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    canInstall: Boolean(deferredPrompt) && !isInstalled,
    isIOS: isIOS && !isInstalled,
    isInstalled,
    promptInstall,
  };
}
