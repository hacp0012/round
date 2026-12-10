/* Zenbase Sovereign Web Push Service Worker — Round PWA */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_e) {
    payload = {
      notification: {
        title: 'Round',
        body: event.data ? event.data.text() : 'Nouvelle notification Round',
      },
    };
  }

  const notif = payload.notification || {};
  const data = payload.data || {};
  const title = notif.title || 'Round';
  const iconUrl = notif.icon || new URL('./pwa-192x192.png', self.location.href).href;
  const options = {
    body: notif.body || '',
    icon: iconUrl,
    badge: iconUrl,
    tag: data.sheetId || data.inviteId || data.notificationId || undefined,
    data: {
      click_action: notif.click_action || data.click_action || './',
      ...data,
    },
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((windowClients) => {
          for (const client of windowClients) {
            client.postMessage({
              type: 'ZENBASE_PUSH_RECEIVED',
              payload,
            });
          }
        })
        .catch(() => undefined),
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPath =
    (event.notification &&
      event.notification.data &&
      event.notification.data.click_action) ||
    './';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        const targetUrl = new URL(
          targetPath.startsWith('/') ? `.${targetPath}` : targetPath,
          self.location.href
        ).href;
        for (const client of windowClients) {
          if ('focus' in client) {
            if ('navigate' in client) {
              client.navigate(targetUrl).catch(() => undefined);
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
