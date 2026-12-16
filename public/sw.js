/* PulTok Background Push Notification Service Worker */
/* eslint-disable no-restricted-globals */

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Pass through all requests normally without intercepting index.html
  return;
});

// 1. Push Event Listener: Handles background push notifications even when phone is locked or app is closed
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { title: 'PulTok', body: event.data.text() };
    }
  }

  const isCall = data.type === 'call' || data.type === 'incoming_call';
  const title = data.title || (isCall ? 'Gələn Zəng 📞' : 'PulTok Bildiriş');
  const body =
    data.body ||
    (isCall
      ? 'Sizə canlı video/səsli zəng gəlir...'
      : 'PulTok-da yeni bildirişiniz var.');
  const icon = data.icon || '/icon.svg';
  const badge = data.badge || '/icon.svg';

  const options = {
    body,
    icon,
    badge,
    data: {
      url: data.url || (isCall ? '/messages' : '/'),
      type: data.type || (isCall ? 'call' : 'message'),
      ...data,
    },
    // High priority for calls with WhatsApp-like repeated vibration and persistent interaction
    requireInteraction: isCall ? true : Boolean(data.requireInteraction),
    vibrate: isCall
      ? [500, 200, 500, 200, 500, 200, 500]
      : [200, 100, 200],
    tag: isCall ? 'pultok-incoming-call' : data.tag || 'pultok-notification',
    renotify: true,
    actions: isCall
      ? [
          { action: 'answer', title: 'Cavab ver' },
          { action: 'decline', title: 'Rədd et' },
        ]
      : [{ action: 'open', title: 'Aç' }],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// 2. Notification Click Listener: Opens the app and navigates to the target call/message page
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const action = event.action;
  const targetUrl = data.url || (data.type === 'call' ? '/messages' : '/');

  if (action === 'decline') {
    // Notify open clients that caller was rejected
    event.waitUntil(
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          for (const client of clientList) {
            client.postMessage({
              type: 'PULTOK_PUSH_ACTION',
              action: 'decline',
              payload: data,
            });
          }
        })
    );
    return;
  }

  // Open or focus application window
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.focus();
            if ('navigate' in client && targetUrl && targetUrl !== '/') {
              client.navigate(targetUrl);
            }
            client.postMessage({
              type: 'PULTOK_PUSH_CLICKED',
              action: action || 'open',
              payload: data,
            });
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});

// 3. Optional local notification helper for foreground/service-worker bridge
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SHOW_LOCAL_NOTIFICATION' && event.data.payload) {
    const p = event.data.payload;
    const isCall = p.type === 'incoming_call' || p.type === 'call';
    self.registration.showNotification(
      p.title || (isCall ? 'Gələn Zəng 📞' : 'PulTok'),
      {
        body: p.body || '',
        icon: p.icon || '/icon.svg',
        badge: '/icon.svg',
        data: p,
        requireInteraction: isCall,
        vibrate: isCall ? [500, 200, 500, 200, 500] : [200, 100, 200],
        tag: isCall ? 'pultok-incoming-call' : p.tag || 'pultok-notification',
        actions: isCall
          ? [
              { action: 'answer', title: 'Cavab ver' },
              { action: 'decline', title: 'Rədd et' },
            ]
          : [{ action: 'open', title: 'Aç' }],
      }
    );
  }
});
