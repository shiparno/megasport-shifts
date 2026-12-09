// Mega Sport shifts – opens instantly from the saved copy; the app code refreshes in the background,
// the schedule (data.json) is always fetched fresh.
const CACHE = 'megasport-v22';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './favicon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.headers.has('range') || /\.(mp3|m4a|wav|ogg)$/i.test(url.pathname)) return;       // audio streams directly
  if (/data\.json$/.test(url.pathname)) return;                                              // schedule: always live
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(CACHE).then(async c => {
    const cached = await c.match(key);
    const fresh = fetch(req.mode === 'navigate' ? new Request(req.url, {cache: 'no-cache'}) : req)
      .then(res => { if (res && res.ok) c.put(key, res.clone()); return res; })
      .catch(() => cached);
    if (cached) { e.waitUntil(fresh); return cached; }                                        // instant open
    return fresh;
  }));
});
