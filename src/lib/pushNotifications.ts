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
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 350);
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
