import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  PushNotifications,
  type ActionPerformed,
  type PushNotificationSchema,
  type Token,
} from '@capacitor/push-notifications';
import { playSoftNotificationChime } from './pushNotifications';
import { isSupabaseConfigured, supabase } from './supabase';

const FCM_TOKEN_STORAGE_KEY = 'pultok_capacitor_fcm_token_v1';

export interface CapacitorPushHandlers {
  onForegroundPush?: (payload: {
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }) => void;
  onNotificationAction?: (data: Record<string, unknown>) => void;
}

export function isCapacitorPushSupported(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      Capacitor.isNativePlatform() &&
      Capacitor.isPluginAvailable('PushNotifications')
    );
  } catch {
    return false;
  }
}

export async function syncSaveCapacitorPushToken(
  userId: string,
  token: string
): Promise<void> {
  if (!userId || !token) return;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore localStorage failures
  }

  if (!isSupabaseConfigured || !supabase) return;
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ fcm_token: token })
      .eq('id', userId);
    if (error) {
      // Silently ignore if fcm_token column is not yet created in Supabase
      console.warn('[CapacitorPush] fcm_token sync skipped:', error.message);
    }
  } catch {
    // Ignore transient push token sync errors
  }
}

export function initCapacitorPushNotifications(
  userId: string,
  handlers: CapacitorPushHandlers = {}
): () => void {
  if (!userId || !isCapacitorPushSupported()) {
    return () => {};
  }

  let active = true;
  const listenerHandles: PluginListenerHandle[] = [];

  const setup = async () => {
    try {
      // Android 8+ high-importance notification channel for incoming calls & chat alerts
      if (Capacitor.getPlatform() === 'android') {
        await PushNotifications.createChannel({
          id: 'pultok_calls_messages',
          name: 'PulTok Zənglər və Bildirişlər',
          description: 'Gələn zənglər, mesajlar və canlı yayım bildirişləri',
          importance: 5,
          visibility: 1,
          sound: 'default',
          vibration: true,
        }).catch(() => {});
      }

      const regHandle = await PushNotifications.addListener(
        'registration',
        (token: Token) => {
          if (!active || !token?.value) return;
          void syncSaveCapacitorPushToken(userId, token.value);
        }
      );
      listenerHandles.push(regHandle);

      const errHandle = await PushNotifications.addListener(
        'registrationError',
        (err) => {
          console.warn('[CapacitorPush] registration error:', err);
        }
      );
      listenerHandles.push(errHandle);

      const receivedHandle = await PushNotifications.addListener(
        'pushNotificationReceived',
        (notification: PushNotificationSchema) => {
          if (!active) return;
          playSoftNotificationChime();
          const title = String(notification.title || 'PulTok');
          const body = String(notification.body || '');
          handlers.onForegroundPush?.({
            title,
            body,
            data: (notification.data as Record<string, unknown>) || {},
          });
        }
      );
      listenerHandles.push(receivedHandle);

      const actionHandle = await PushNotifications.addListener(
        'pushNotificationActionPerformed',
        (event: ActionPerformed) => {
          if (!active) return;
          const data =
            (event.notification?.data as Record<string, unknown> | undefined) ||
            {};
          handlers.onNotificationAction?.(data);
        }
      );
      listenerHandles.push(actionHandle);

      let perm = await PushNotifications.checkPermissions();
      if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
        perm = await PushNotifications.requestPermissions();
      }
      if (!active) return;
      if (perm.receive === 'granted') {
        await PushNotifications.register();
      }
    } catch (err) {
      console.warn('[CapacitorPush] setup skipped:', err);
    }
  };

  void setup();

  return () => {
    active = false;
    for (const h of listenerHandles) {
      void h.remove().catch(() => {});
    }
  };
}
