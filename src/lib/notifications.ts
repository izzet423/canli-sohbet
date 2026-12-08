export type PushPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

interface OneSignalDeferredCallback {
  (OneSignal: {
    init: (config: {
      appId: string;
      allowLocalhostAsSecureOrigin?: boolean;
      notifyButton?: { enable: boolean };
    }) => Promise<void>;
    Notifications?: {
      requestPermission?: () => Promise<void>;
      permission?: boolean;
    };
    User?: {
      addTag?: (key: string, value: string) => void;
    };
    login?: (externalId: string) => Promise<void>;
  }): Promise<void> | void;
}

declare global {
  interface Window {
    OneSignalDeferred?: OneSignalDeferredCallback[];
    AndroidInterface?: {
      showNotification?: (title: string, body: string) => void;
    };
  }
}

let oneSignalInitializedAppId: string | null = null;

export function getBrowserNotificationPermission(): PushPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export function initOneSignal(appId: string, userId?: string): void {
  const cleanId = appId.trim();
  if (!cleanId || typeof window === 'undefined') return;
  if (oneSignalInitializedAppId === cleanId) return;

  oneSignalInitializedAppId = cleanId;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async (OneSignal) => {
    try {
      await OneSignal.init({
        appId: cleanId,
        allowLocalhostAsSecureOrigin: true,
        notifyButton: { enable: false },
      });
      if (userId && OneSignal.login) {
        await OneSignal.login(userId);
      }
      if (OneSignal.User?.addTag) {
        OneSignal.User.addTag('platform', 'pultok');
      }
    } catch {
      // Ignore OneSignal init errors in unsupported preview environments
    }
  });
}

export async function requestBrowserAndOneSignalPermission(
  oneSignalAppId?: string,
  userId?: string
): Promise<PushPermissionState> {
  if (oneSignalAppId && oneSignalAppId.trim()) {
    initOneSignal(oneSignalAppId, userId);
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async (OneSignal) => {
      try {
        if (OneSignal.Notifications?.requestPermission) {
          await OneSignal.Notifications.requestPermission();
        }
      } catch {
        // Ignore OneSignal prompt errors
      }
    });
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }

  if (window.Notification.permission === 'granted') {
    return 'granted';
  }

  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return window.Notification.permission;
  }
}

export function dispatchDevicePushNotification(options: {
  title: string;
  body: string;
  tag?: string;
  onClick?: () => void;
}): void {
  if (typeof window === 'undefined') return;

  // Optional native Android WebView bridge
  try {
    if (window.AndroidInterface?.showNotification) {
      window.AndroidInterface.showNotification(options.title, options.body);
    }
  } catch {
    // Ignore bridge errors
  }

  if (!('Notification' in window) || window.Notification.permission !== 'granted') {
    return;
  }

  try {
    const notif = new window.Notification(options.title, {
      body: options.body,
      tag: options.tag || `pultok-${Date.now()}`,
      silent: false,
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore
      }
      options.onClick?.();
      notif.close();
    };
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(options.title, {
            body: options.body,
            tag: options.tag || `pultok-${Date.now()}`,
          });
        })
        .catch(() => {
          // Ignore if no active SW
        });
    }
  }
}

const DEFAULT_VAPID_PUBLIC_KEY =
  'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerPushServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) {
      return existing;
    }
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return reg;
  } catch {
    try {
      return await navigator.serviceWorker.ready;
    } catch {
      return null;
    }
  }
}

export interface StoredPushSubscriptionPayload {
  permission: PushPermissionState;
  endpoint: string;
  p256dh: string;
  auth: string;
  subscription: Record<string, unknown>;
}

export async function createOrGetPushSubscription(options?: {
  requestIfDefault?: boolean;
  oneSignalAppId?: string;
  userId?: string;
}): Promise<StoredPushSubscriptionPayload> {
  const permission = options?.requestIfDefault
    ? await requestBrowserAndOneSignalPermission(options.oneSignalAppId, options.userId)
    : getBrowserNotificationPermission();

  const reg = await registerPushServiceWorker();
  const fallbackEndpoint = `pultok-web://${options?.userId || 'user'}`;

  if (permission !== 'granted' || !reg || !('pushManager' in reg)) {
    return {
      permission,
      endpoint: fallbackEndpoint,
      p256dh: '',
      auth: '',
      subscription: {
        endpoint: fallbackEndpoint,
        permission,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      },
    };
  }

  try {
    const envVapid = String(import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim();
    const vapidKey =
      envVapid && !envVapid.startsWith('MY_') ? envVapid : DEFAULT_VAPID_PUBLIC_KEY;
    const applicationServerKey = urlBase64ToUint8Array(vapidKey).buffer as ArrayBuffer;

    let sub = await reg.pushManager.getSubscription();
    if (sub && envVapid && !envVapid.startsWith('MY_') && sub.options?.applicationServerKey) {
      const existingBytes = new Uint8Array(sub.options.applicationServerKey);
      const targetBytes = new Uint8Array(applicationServerKey);
      const keyMatches =
        existingBytes.length === targetBytes.length &&
        existingBytes.every((byte, idx) => byte === targetBytes[idx]);
      if (!keyMatches) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
    }

    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    const json = sub.toJSON() as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };
    const endpoint = json.endpoint || sub.endpoint || fallbackEndpoint;
    return {
      permission,
      endpoint,
      p256dh: json.keys?.p256dh || '',
      auth: json.keys?.auth || '',
      subscription: json as unknown as Record<string, unknown>,
    };
  } catch {
    return {
      permission,
      endpoint: fallbackEndpoint,
      p256dh: '',
      auth: '',
      subscription: {
        endpoint: fallbackEndpoint,
        permission,
        swScope: reg.scope,
      },
    };
  }
}

export interface WhatsAppSwPushPayload {
  type: 'incoming_call' | 'live_room' | 'general';
  title: string;
  body: string;
  tag?: string;
  callId?: string;
  callType?: 'voice' | 'audio' | 'video';
  callerId?: string;
  callerName?: string;
  callerUsername?: string;
  callerEmail?: string;
  callerAvatarUrl?: string;
  ratePerMinute?: number;
  roomId?: string;
  hostName?: string;
  url?: string;
}

export async function showWhatsAppStyleSwNotification(
  payload: WhatsAppSwPushPayload
): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if (window.AndroidInterface?.showNotification) {
      window.AndroidInterface.showNotification(payload.title, payload.body);
    }
  } catch {
    // Ignore native Android bridge errors
  }

  if (!('Notification' in window) || window.Notification.permission !== 'granted') {
    return;
  }

  if ('serviceWorker' in navigator) {
    try {
      const reg =
        (await navigator.serviceWorker.getRegistration('/')) ||
        (await registerPushServiceWorker()) ||
        (await navigator.serviceWorker.ready);

      if (reg && reg.active) {
        reg.active.postMessage({
          type: 'SHOW_LOCAL_NOTIFICATION',
          payload,
        });
        return;
      }

      if (reg) {
        const isCall = payload.type === 'incoming_call';
        const isRoom = payload.type === 'live_room';
        const origin = window.location.origin;
        const targetUrl =
          isCall && payload.callId
            ? `${origin}/?${new URLSearchParams({
                pultokAction: 'answer_call',
                callId: payload.callId,
                callType: payload.callType || 'voice',
                callerId: payload.callerId || '',
                callerName: payload.callerName || '',
                callerUsername: payload.callerUsername || '',
                callerEmail: payload.callerEmail || '',
                callerAvatarUrl: payload.callerAvatarUrl || '',
                ratePerMinute: String(payload.ratePerMinute || 10),
              }).toString()}`
            : isRoom && payload.roomId
            ? `${origin}/?${new URLSearchParams({
                pultokAction: 'join_room',
                roomId: payload.roomId,
              }).toString()}`
            : payload.url || `${origin}/`;

        await reg.showNotification(payload.title, {
          body: payload.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: payload.tag || `pultok-${payload.type}-${Date.now()}`,
          requireInteraction: isCall,
          silent: false,
          data: {
            ...payload,
            actionType: payload.type,
            url: targetUrl,
          },
        });
        return;
      }
    } catch {
      // Fall back to standard Notification API below
    }
  }

  dispatchDevicePushNotification({
    title: payload.title,
    body: payload.body,
    tag: payload.tag,
  });
}
