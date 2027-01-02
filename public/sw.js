const version = 'wca-static-v1';
const fallback = '/offline.html';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.add(fallback)).then(()=>self.skipWaiting()));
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
self.addEventListener('push', event => {
  const notices = {
    forecast: ['Nguy cơ thời tiết tăng','Khuyến cáo tham khảo. Xem dự báo tại mục Tổ dân phố của tôi.', 'wca-weather'],
    alert: ['Cảnh báo địa phương','Xem hướng dẫn tại mục Tổ dân phố của tôi.', 'wca-alert'],
    sos: ['SOS mới cần tiếp nhận','Mở mục SOS để kiểm tra.', 'wca-sos'],
    report: ['Có phản ánh mới','Mở WCA để xem trạng thái.', 'wca-report'],
    support: ['Yêu cầu hỗ trợ mới','Mở mục hỗ trợ để tiếp nhận.', 'wca-support'],
    test: ['WCA Sơn Trà','Thiết bị đã nhận được thông báo thử.', 'wca-test']
  };
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch {}
  const {kind,id} = payload;
  const [title,body,tag] = notices[kind] || notices.test;
  const urgent = kind === 'sos';
  const options = {
    body,
    tag: urgent ? tag + '-' + (id || Date.now()) : tag,
    icon: '/wca-192.png',
    badge: '/wca-192.png',
    renotify: urgent,
    requireInteraction: urgent,
    vibrate: urgent ? [250, 100, 250, 100, 400] : [120, 60, 120],
    data: {kind}
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const kind = event.notification.data?.kind;
  const route = ['sos','report','support'].includes(kind);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({type: 'window'});
    const app = windows.find(client => new URL(client.url).pathname === '/');
    if (!app) return self.clients.openWindow(route ? '/#wca-'+kind : '/');
    if (route) app.postMessage({wcaKind:kind});
    return app.focus();
  })());
});
