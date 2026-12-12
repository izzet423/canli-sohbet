export const ONESIGNAL_APP_ID =
  (import.meta.env.VITE_ONESIGNAL_APP_ID as string | undefined)?.trim() ||
  '39a35042-3239-4991-8541-bc868ab45c0c';

interface OneSignalInstance {
  init?: (options: Record<string, unknown>) => Promise<void>;
  login?: (externalId: string) => Promise<void>;
  logout?: () => Promise<void>;
  Notifications?: {
    permission?: boolean;
    requestPermission?: () => Promise<void>;
  };
  User?: {
    PushSubscription?: {
      optIn?: () => Promise<void>;
    };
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
let lastLoggedInUserId: string | null = null;

export function getOneSignalAppId(): string {
  return ONESIGNAL_APP_ID;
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
                serviceWorkerParam: { scope: '/push/onesignal/' },
                serviceWorkerPath: '/push/onesignal/OneSignalSDKWorker.js',
              })
            );
          }
          await oneSignalInitPromise;
          oneSignalInitialized = true;
        }

        if (typeof OneSignal.login === 'function' && lastLoggedInUserId !== userId) {
          await OneSignal.login(userId);
          lastLoggedInUserId = userId;
        }

        if (OneSignal.Notifications?.requestPermission) {
          await Promise.resolve(OneSignal.Notifications.requestPermission()).catch(
            () => {}
          );
        }

        if (OneSignal.User?.PushSubscription?.optIn) {
          void Promise.resolve(OneSignal.User.PushSubscription.optIn()).catch(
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
    lastLoggedInUserId = null;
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

export interface OneSignalPushParams {
  receiverId: string;
  title: string;
  message: string;
  url?: string;
  icon?: string;
  data?: Record<string, unknown>;
  isCall?: boolean;
}

export async function sendOneSignalPushNotification(
  params: OneSignalPushParams
): Promise<void> {
  try {
    const restApiKey = (
      import.meta.env.VITE_ONESIGNAL_REST_API_KEY as string | undefined
    )?.trim();
    if (!restApiKey || !params.receiverId) return;

    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://pultok.com';
    const targetUrl = params.url || `${origin}/`;

    const payload: Record<string, unknown> = {
      app_id: ONESIGNAL_APP_ID,
      include_aliases: {
        external_id: [params.receiverId],
      },
      target_channel: 'push',
      headings: { en: params.title, az: params.title },
      contents: { en: params.message, az: params.message },
      url: targetUrl,
      chrome_web_icon: params.icon || `${origin}/pwa-192x192.png`,
      chrome_web_badge: `${origin}/pwa-192x192.png`,
      priority: 10,
      ttl: params.isCall ? 60 : 86400,
      data: params.data || {},
    };

    if (params.isCall) {
      payload.web_buttons = [
        {
          id: 'answer',
          text: 'Qəbul et',
          url: targetUrl,
        },
      ];
    }

    const response = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Key ${restApiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      console.warn(
        '[OneSignal] REST notification failed:',
        response.status,
        errBody
      );
    }
  } catch (err) {
    console.warn('[OneSignal] REST notification error:', err);
  }
}
