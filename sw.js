// Retire the old cache-first worker so the live site and WebView use the same release.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (/^dl-v\d+$/.test(key)) await caches.delete(key);
    }
    await self.clients.claim();
    await self.registration.unregister();
  })());
});
