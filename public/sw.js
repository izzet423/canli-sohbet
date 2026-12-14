/* PulTok Background Push Notification & Instant Auto-Cache-Clearing Service Worker */
/* eslint-disable no-restricted-globals */

const CACHE_VERSION = 'pultok-v4';
const CORE_SHELL_ASSETS = ['/', '/manifest.json', '/pwa-192x192.png', '/pwa-512x512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => cacheName !== CACHE_VERSION)
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Network-First strategy for silent auto-updates across Web & APK/TWA WebView
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Skip third-party APIs, streaming, and backend routes
  if (
    url.origin !== self.location.origin ||
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('zegocloud.com') ||
    url.pathname.includes('/api/')
  ) {
    return;
  }

  const isHtmlNavigation =
    event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html');

  const isAppAsset =
    isHtmlNavigation ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.json');

  if (isAppAsset) {
    event.respondWith(
      fetch(
        isHtmlNavigation
          ? new Request(event.request, { cache: 'no-store' })
          : event.request
      )
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_VERSION).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(event.request);
          if (cached) return cached;
          if (isHtmlNavigation) {
            return caches.match('/');
          }
          return Response.error();
        })
    );
  }
});

function buildNotificationOptions(payload) {
  const data = payload && typeof payload === 'object' ? payload : {};
  const actionType = data.type || data.actionType || 'general';
  const isIncomingCall = actionType === 'incoming_call';
  const isLiveRoom = actionType === 'live_room';
  const isDirectMessage = actionType === 'direct_message';

  const defaultTitle = isIncomingCall
    ? data.callType === 'video'
      ? `📞 Gələn Video Zəng: ${data.callerName || 'PulTok İstifadəçisi'}`
      : `📞 Gələn Səsli Zəng: ${data.callerName || 'PulTok İstifadəçisi'}`
    : isDirectMessage
    ? `💬 ${data.senderName || 'Yeni Mesaj'}`
    : isLiveRoom
    ? `🔴 Canlı Yayım Başladı: ${data.hostName || 'PulTok Yaradıcısı'}`
    : 'PulTok Bildirişi';

  const title = data.title || defaultTitle;
  const body =
    data.body ||
    (isIncomingCall
      ? 'Cavab vermək və ya rədd etmək üçün toxunun.'
      : isDirectMessage
      ? 'Sizə yeni mesaj göndərildi.'
      : isLiveRoom
      ? 'Canlı otağa dərhal qoşulmaq üçün toxunun.'
      : 'PulTok platformasında yeni bildirişiniz var.');

  const originUrl = self.location && self.location.origin ? self.location.origin : 'https://pultok.com';
  let targetUrl = `${originUrl}/`;
  if (isIncomingCall && data.callId) {
    const qs = new URLSearchParams({
      pultokAction: 'answer_call',
      callId: String(data.callId || ''),
      callType: String(data.callType || 'video'),
      roomId: String(data.roomId || ''),
      callerId: String(data.callerId || ''),
      callerName: String(data.callerName || ''),
      callerAvatarUrl: String(data.callerAvatarUrl || ''),
    });
    targetUrl = `${originUrl}/?${qs.toString()}`;
  } else if (isDirectMessage && data.friendId) {
    const qs = new URLSearchParams({
      pultokAction: 'open_chat',
      friendId: String(data.friendId || ''),
    });
    targetUrl = `${originUrl}/?${qs.toString()}`;
  } else if (isLiveRoom && data.roomId) {
    const qs = new URLSearchParams({
      pultokAction: 'join_room',
      roomId: String(data.roomId || ''),
    });
    targetUrl = `${originUrl}/?${qs.toString()}`;
  } else if (typeof data.url === 'string' && data.url) {
    targetUrl = data.url;
  }

  const actions = isIncomingCall
    ? [
        { action: 'answer', title: 'Qəbul et' },
        { action: 'decline', title: 'Rədd et' },
      ]
    : isLiveRoom
    ? [{ action: 'join_room', title: 'Otağa Qoşul' }]
    : [];

  return {
    title,
    options: {
      body,
      icon: data.icon || '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      vibrate: isIncomingCall ? [500, 200, 500, 200, 500] : [200, 100, 200],
      requireInteraction: isIncomingCall,
      renotify: true,
      silent: false,
      tag:
        data.tag ||
        (isIncomingCall
          ? `pultok-call-${data.callId || Date.now()}`
          : isDirectMessage
          ? `pultok-dm-${data.friendId || Date.now()}`
          : isLiveRoom
          ? `pultok-room-${data.roomId || Date.now()}`
          : `pultok-notif-${Date.now()}`),
      actions,
      data: {
        ...data,
        actionType,
        url: targetUrl,
      },
    },
  };
}

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    if (event.data) {
      const text = event.data.text();
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { title: 'PulTok', body: text };
      }
    }
  } catch {
    payload = { title: 'PulTok', body: 'Yeni bildirişiniz var.' };
  }

  const built = buildNotificationOptions(payload);

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(built.title, built.options),
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          clientList.forEach((client) => {
            try {
              client.postMessage({
                type: 'PULTOK_PUSH_RECEIVED',
                payload: built.options.data,
              });
            } catch {
              // Ignore postMessage failure
            }
          });
        }),
    ])
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'SHOW_LOCAL_NOTIFICATION' && msg.payload) {
    const built = buildNotificationOptions(msg.payload);
    event.waitUntil(self.registration.showNotification(built.title, built.options));
  }
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const data = (notification && notification.data) || {};
  const clickedAction = event.action || '';
  notification.close();

  if (clickedAction === 'decline') {
    event.waitUntil(
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          clientList.forEach((client) => {
            client.postMessage({
              type: 'PULTOK_NOTIFICATION_ACTION',
              action: 'decline',
              payload: data,
            });
          });
        })
    );
    return;
  }

  const fallbackOrigin =
    self.location && self.location.origin ? self.location.origin : 'https://pultok.com';
  const targetUrl =
    typeof data.url === 'string' && data.url ? data.url : `${fallbackOrigin}/`;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          try {
            if ('focus' in client) {
              await client.focus();
            }
            client.postMessage({
              type: 'PULTOK_NOTIFICATION_ACTION',
              action: clickedAction || 'open',
              payload: data,
            });
            return client;
          } catch {
            // Try next client or openWindow
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
