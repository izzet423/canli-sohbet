export interface BackgroundNotificationPayload {
  type: 'incoming_call' | 'direct_message' | 'live_room' | 'general';
  title?: string;
  body?: string;
  icon?: string;
  tag?: string;
  // Call fields
  callId?: string;
  callType?: 'audio' | 'video';
  roomId?: string;
  callerId?: string;
  callerName?: string;
  callerAvatarUrl?: string;
  // DM fields
  friendId?: string;
  senderName?: string;
}

export function getNotificationPermissionState():
  | NotificationPermission
  | 'unsupported' {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    if (Notification.permission === 'granted') {
      return 'granted';
    }
    if (Notification.permission === 'denied') {
      return 'denied';
    }
    return await Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
}

export function playSoftNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes = [
      { freq: 659.25, start: 0, dur: 0.11 },
      { freq: 987.77, start: 0.09, dur: 0.22 },
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.linearRampToValueAtTime(0.14, now + n.start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore autoplay-blocked audio context
  }
}

export async function showBackgroundSystemNotification(
  payload: BackgroundNotificationPayload
): Promise<void> {
  if (typeof window === 'undefined') return;
  const permission = getNotificationPermissionState();
  if (permission !== 'granted') return;

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(
        payload.type === 'incoming_call' ? [400, 180, 400] : [180, 90, 180]
      );
    } catch {
      // Ignore vibration errors
    }
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration?.active) {
        registration.active.postMessage({
          type: 'SHOW_LOCAL_NOTIFICATION',
          payload,
        });
        return;
      }
      if (registration?.showNotification) {
        await registration.showNotification(payload.title || 'PulTok', {
          body: payload.body || 'Yeni bildirişiniz var.',
          icon: payload.icon || '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: payload.tag || `pultok-${Date.now()}`,
          data: payload,
        });
        return;
      }
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    new Notification(payload.title || 'PulTok', {
      body: payload.body || 'Yeni bildirişiniz var.',
      icon: payload.icon || '/pwa-192x192.png',
      tag: payload.tag || `pultok-${Date.now()}`,
    });
  } catch {
    // Ignore Notification constructor errors in restricted browsers
  }
}

export const VAPID_PUBLIC_KEY =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_VAPID_PUBLIC_KEY) ||
  'BEO4ePYHujrUwEo7E2tUquSu_J71Xikc4_miwSh0sQfWrtnEN5f0amkr_4QoPjdlXklX9HCANSiycW7qK4N0597k';

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeUserToWebPush(userId: string): Promise<boolean> {
  if (typeof window === 'undefined' || !userId) return false;
  try {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      return false;
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      try {
        permission = await Notification.requestPermission();
      } catch {
        return false;
      }
    }
    if (permission !== 'granted') {
      return false;
    }

    const registration = await navigator.serviceWorker.ready;
    if (!registration.pushManager) {
      return false;
    }

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const convertedVapidKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey as unknown as BufferSource,
      });
    }

    if (!subscription) return false;

    const subJson = subscription.toJSON();
    const endpoint = subscription.endpoint;
    let p256dh = subJson.keys?.p256dh || '';
    let auth = subJson.keys?.auth || '';

    if (!p256dh && subscription.getKey) {
      try {
        const rawKey = subscription.getKey('p256dh');
        if (rawKey) {
          p256dh = btoa(String.fromCharCode(...new Uint8Array(rawKey)));
        }
      } catch {
        // ignore
      }
    }
    if (!auth && subscription.getKey) {
      try {
        const rawAuth = subscription.getKey('auth');
        if (rawAuth) {
          auth = btoa(String.fromCharCode(...new Uint8Array(rawAuth)));
        }
      } catch {
        // ignore
      }
    }

    if (!endpoint) return false;

    const { isSupabaseConfigured, supabase } = await import('./supabase');
    if (isSupabaseConfigured && supabase) {
      const payloadWithKeys: Record<string, unknown> = {
        user_id: userId,
        endpoint,
        p256dh,
        auth,
        keys: {
          p256dh,
          auth,
        },
        subscription: subJson,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('push_subscriptions').upsert(
        payloadWithKeys,
        { onConflict: 'endpoint' }
      );
      if (error) {
        // If columns are missing, retry with basic columns
        const { error: fallbackErr } = await supabase.from('push_subscriptions').upsert(
          {
            user_id: userId,
            endpoint,
            p256dh,
            auth,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'endpoint' }
        );
        if (fallbackErr) {
          console.warn('Could not save push subscription to Supabase:', fallbackErr.message);
        }
      }
    }
    return true;
  } catch (err) {
    console.warn('subscribeUserToWebPush error:', err);
    return false;
  }
}

export async function sendWebPushNotification(params: {
  userId: string;
  title: string;
  body: string;
  url?: string;
  type?: 'call' | 'message' | 'notification';
}): Promise<boolean> {
  try {
    const { isSupabaseConfigured, supabase } = await import('./supabase');
    if (!isSupabaseConfigured || !supabase) return false;
    const { error } = await supabase.functions.invoke('send-push', {
      body: {
        user_id: params.userId,
        title: params.title,
        body: params.body,
        url: params.url || (params.type === 'call' ? '/messages' : '/'),
        type: params.type || 'message',
      },
    });
    if (error) {
      console.warn('supabase.functions.invoke send-push warning:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('sendWebPushNotification exception:', err);
    return false;
  }
}
