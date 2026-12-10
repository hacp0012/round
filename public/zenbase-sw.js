/* Zenbase Sovereign Web Push Service Worker — Round PWA */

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
  const options = {
    body: notif.body || '',
    icon: notif.icon || '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: data.sheetId || data.inviteId || data.notificationId || undefined,
    data: {
      click_action: notif.click_action || data.click_action || '/',
      ...data,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPath =
    (event.notification &&
      event.notification.data &&
      event.notification.data.click_action) ||
    '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        const targetUrl = new URL(targetPath, self.location.origin).href;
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
