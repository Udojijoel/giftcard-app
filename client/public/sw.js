import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { NetworkFirst, StaleWhileRevalidate, CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { BackgroundSyncPlugin } from 'workbox-background-sync';

const CACHE_NAME = 'cardswap-v1';
const API_CACHE = 'cardswap-api-v1';
const IMAGE_CACHE = 'cardswap-images-v1';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

/* ─── APP SHELL (offline fallback) ─── */
const navigationHandler = async ({ request }) => {
  try {
    return await new NetworkFirst({
      cacheName: CACHE_NAME,
      plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })],
    }).handle({ request });
  } catch {
    return caches.match('/offline.html');
  }
};

registerRoute(new NavigationRoute(navigationHandler));

/* ─── API ROUTES — Stale While Revalidate ─── */
registerRoute(
  ({ url }) => url.pathname.startsWith('/api/rates'),
  new StaleWhileRevalidate({
    cacheName: API_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxAgeSeconds: 300, maxEntries: 50 }),
    ],
  })
);

registerRoute(
  ({ url }) => url.pathname.startsWith('/api/') &&
    !url.pathname.includes('/auth/') &&
    !url.pathname.includes('/trades/submit') &&
    !url.pathname.includes('/wallet/withdraw'),
  new NetworkFirst({
    cacheName: API_CACHE,
    networkTimeoutSeconds: 10,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxAgeSeconds: 60, maxEntries: 100 }),
    ],
  })
);

/* ─── IMAGES — Cache First ─── */
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: IMAGE_CACHE,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxAgeSeconds: 7 * 24 * 60 * 60, maxEntries: 200 }),
    ],
  })
);

/* ─── BACKGROUND SYNC — Retry failed trade submissions ─── */
const tradeQueue = new BackgroundSyncPlugin('tradeQueue', {
  maxRetentionTime: 24 * 60,
  onSync: async ({ queue }) => {
    let entry;
    while ((entry = await queue.shiftRequest())) {
      try {
        await fetch(entry.request);
      } catch {
        await queue.unshiftRequest(entry);
        throw new Error('Background sync failed, retrying later');
      }
    }
  },
});

registerRoute(
  ({ url }) => url.pathname === '/api/trades/submit',
  new NetworkFirst({
    cacheName: 'trades-submit',
    plugins: [tradeQueue],
  }),
  'POST'
);

/* ─── PUSH NOTIFICATIONS ─── */
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'CardSwap', body: event.data.text(), data: {} };
  }

  const options = {
    body: payload.body,
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    vibrate: [100, 50, 100],
    data: payload.data || {},
    actions: payload.actions || [],
    tag: payload.tag || 'cardswap-notification',
    renotify: true,
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === url && 'focus' in client) return client.focus();
      }
      return clients.openWindow(url);
    })
  );
});

/* ─── SKIP WAITING ─── */
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});
