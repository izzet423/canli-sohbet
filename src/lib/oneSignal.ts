interface OneSignalInstance {
  init?: (options: Record<string, unknown>) => Promise<void>;
  login?: (externalId: string) => Promise<void>;
  logout?: () => Promise<void>;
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
  try {
    return (
      (import.meta.env.VITE_ONESIGNAL_APP_ID as string | undefined)?.trim() || ''
    );
  } catch {
    return '';
  }
}

export function initOneSignalAndLogin(userId: string): void {
  try {
    if (typeof window === 'undefined' || !userId) return;
    const appId = getOneSignalAppId();
    if (!appId) return;

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        if (!OneSignal || typeof OneSignal.init !== 'function') return;
        if (!oneSignalInitialized) {
          if (!oneSignalInitPromise) {
            oneSignalInitPromise = Promise.resolve(
              OneSignal.init({
                appId,
                allowLocalhostAsSecureOrigin: true,
                serviceWorkerParam: { scope: '/' },
                serviceWorkerPath: '/OneSignalSDKWorker.js',
              })
            );
          }
          await oneSignalInitPromise;
          oneSignalInitialized = true;
        }

        if (typeof OneSignal.login === 'function') {
          await OneSignal.login(userId);
        }
        if (OneSignal.Notifications?.requestPermission) {
          void Promise.resolve(OneSignal.Notifications.requestPermission()).catch(
            () => {}
          );
        }
      } catch (err) {
        console.warn('[OneSignal] init/login error:', err);
      }
    });
  } catch (err) {
    console.warn('[OneSignal] outer init error:', err);
  }
}

export function logoutOneSignal(): void {
  try {
    if (typeof window === 'undefined' || !oneSignalInitialized) return;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        if (OneSignal && typeof OneSignal.logout === 'function') {
          await OneSignal.logout();
        }
      } catch {
        // Ignore logout failure
      }
    });
  } catch {
    // Ignore outer logout failure
  }
}
