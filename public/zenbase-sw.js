/* Zenbase Sovereign Web Push Service Worker — Round PWA (HashRouter compatible) */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function normalizeHashPath(rawPath) {
  let clean = String(rawPath || '').trim();
  if (!clean || clean === './' || clean === '/') {
    return '/public';
  }
  if (clean.startsWith('#')) {
    clean = clean.slice(1);
  }
  if (clean.startsWith('./')) {
    clean = clean.slice(1);
  }
  if (!clean.startsWith('/')) {
    clean = '/' + clean;
  }
  return clean;
}

function buildHashTargetUrl(rawPath) {
  const raw = String(rawPath || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    return { url: raw, hashPath: null };
  }
  const baseHref = new URL(
    './',
    (self.registration && self.registration.scope) || self.location.href
  ).href;
  const hashPath = normalizeHashPath(raw);
  return {
    url: `${baseHref}#${hashPath}`,
    hashPath,
  };
}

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
  const iconUrl =
    notif.icon && /^https?:\/\//i.test(notif.icon)
      ? notif.icon
      : new URL('./pwa-192x192.png', self.location.href).href;
  const options = {
    body: notif.body || '',
    icon: iconUrl,
    badge: iconUrl,
    tag: data.sheetId || data.inviteId || data.notificationId || undefined,
    data: {
      click_action: notif.click_action || data.click_action || '/public',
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
    '/public';

  const { url: targetUrl, hashPath } = buildHashTargetUrl(targetPath);

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ('focus' in client) {
            if (hashPath) {
              client.postMessage({
                type: 'ZENBASE_PUSH_NAVIGATE',
                path: hashPath,
              });
            }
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
