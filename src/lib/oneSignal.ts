interface OneSignalInstance {
  init: (options: Record<string, unknown>) => Promise<void>;
  login: (externalId: string) => Promise<void>;
  logout: () => Promise<void>;
  Notifications?: {
    requestPermission?: () => Promise<void>;
  };
}

declare global {
  interface Window {
    OneSignalDeferred?: Array<
      (OneSignal: OneSignalInstance) => void | Promise<void>
    >;
  }
}

let oneSignalInitPromise: Promise<void> | null = null;
let oneSignalInitialized = false;

export function getOneSignalAppId(): string {
  return (
    (import.meta.env.VITE_ONESIGNAL_APP_ID as string | undefined)?.trim() || ''
  );
}

export function initOneSignalAndLogin(userId: string): void {
  if (typeof window === 'undefined' || !userId) return;
  const appId = getOneSignalAppId();
  if (!appId) return;

  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      if (!oneSignalInitialized) {
        if (!oneSignalInitPromise) {
          oneSignalInitPromise = OneSignal.init({
            appId,
            allowLocalhostAsSecureOrigin: true,
            serviceWorkerParam: { scope: '/' },
            serviceWorkerPath: '/OneSignalSDKWorker.js',
          });
        }
        await oneSignalInitPromise;
        oneSignalInitialized = true;
      }

      await OneSignal.login(userId);
      if (OneSignal.Notifications?.requestPermission) {
        void OneSignal.Notifications.requestPermission().catch(() => {});
      }
    } catch (err) {
      console.warn('[OneSignal] init/login error:', err);
    }
  });
}

export function logoutOneSignal(): void {
  if (typeof window === 'undefined' || !oneSignalInitialized) return;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      await OneSignal.logout();
    } catch {
      // Ignore logout failure
    }
  });
}
