/* Aerospace Engineering app: keeps a copy of this class so the installed app opens even without internet.
   The page is always fetched fresh when online (so lesson updates show up right away); the saved copy is used only when offline.
   Only aerospace.html is controlled. The teacher site and the other classes are never touched. */
const CACHE = 'engineering-aerospace-v2';
const PAGE = 'aerospace.html';
const CORE = [PAGE, 'aerospace.webmanifest', 'aerospace-icon-192.png', 'aerospace-icon-512.png', 'aerospace-icon-maskable-512.png', 'aerospace-apple-touch-icon.png'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; // for saving completion cards as pictures, offline too
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).then(() => c.add(H2C).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('engineering-aerospace-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // the class page (with or without ?release=...): fresh copy when online (checked with the server, not the browser cache), saved copy when offline
  if (r.mode === 'navigate' || (u.origin === location.origin && u.pathname.endsWith('/' + PAGE))) {
    e.respondWith(fetch(u.origin + u.pathname + u.search, { cache: 'no-cache', credentials: 'same-origin' })
      .then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(PAGE, cp)); } return res; })
      .catch(() => caches.match(PAGE)));
    return;
  }
  // icons and the manifest
  if (u.origin === location.origin && CORE.some(f => u.pathname.endsWith('/' + f))) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r))); return; }
  // fonts and 3D libraries from the web: use the saved copy, refresh it in the background
  if (CDN.test(r.url)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(m => { const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m); return m || net; })));
  }
});
