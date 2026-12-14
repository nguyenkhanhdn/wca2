const version = 'wca-static-v1';
const fallback = '/offline.html';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.add(fallback)));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('wca-static-') && k !== version).map(k => caches.delete(k)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(async () => (await caches.match(fallback)) || Response.error()));
    return;
  }
  // Only immutable build assets. Never store citizen records, API calls or HTML sessions.
  if (!/^\/assets\/[\w.-]+-[\w-]{8,}\.(js|css)$/.test(url.pathname) || url.search) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const hit = await cache.match(req);
    if (hit) return hit;
    const result = await fetch(req);
    if (result.ok && !result.redirected && /javascript|text\/css/.test(result.headers.get('Content-Type') || '')) {
      await cache.put(req, result.clone()).catch(() => {});
    }
    return result;
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: 'window'});
    const app = windows.find(client => new URL(client.url).pathname === '/');
    return app ? app.focus() : self.clients.openWindow('/');
  })());
});
