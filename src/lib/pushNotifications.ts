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
