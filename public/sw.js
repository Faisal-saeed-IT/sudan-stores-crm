// بيخزن الملفات الثابتة فقط. صفحات النظام (فيها بيانات) ما بتتخزن على الجهاز.
const CACHE = 'crm-v1';
const STATIC = ['/offline', '/assets/tailwind.css', '/assets/style-pro.css', '/icons/icon-192.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => caches.match('/offline')));
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/')) {
    // من الشبكة أولاً عشان التحديثات تظهر، ومن المخزن لو ما في نت
    e.respondWith(fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))); }
      return res;
    }).catch(() => caches.match(request)));
  }
});
