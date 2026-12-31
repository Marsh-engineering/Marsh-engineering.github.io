/* Aerospace Engineering app: keeps a copy of this class so the installed app opens even without internet.
   The page is always fetched fresh when online (so lesson updates show up right away); the saved copy is used only when offline.
   Only aerospace.html is controlled. The teacher site and the other classes are never touched. */
const CACHE = 'engineering-aerospace-v5';
const PAGE = 'aerospace.html';
const CORE = [PAGE, 'aerospace.webmanifest', 'aerospace-icon-192.png', 'aerospace-icon-512.png', 'aerospace-icon-maskable-512.png', 'aerospace-apple-touch-icon.png'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const H2C = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; // for saving completion cards as pictures, offline too
const T3B = 'https://cdn.jsdelivr.net/npm/three@0.163.0/';
// every 3D file the simulators, Structure Lab and CAD Studio use: saved when the app installs, so 3D works offline after one online visit
const T3 = ['build/three.module.js', 'examples/jsm/controls/OrbitControls.js', 'examples/jsm/controls/TransformControls.js',
  'examples/jsm/postprocessing/EffectComposer.js', 'examples/jsm/postprocessing/RenderPass.js', 'examples/jsm/postprocessing/UnrealBloomPass.js',
  'examples/jsm/postprocessing/OutputPass.js', 'examples/jsm/postprocessing/ShaderPass.js', 'examples/jsm/postprocessing/MaskPass.js', 'examples/jsm/postprocessing/Pass.js',
  'examples/jsm/shaders/CopyShader.js', 'examples/jsm/shaders/LuminosityHighPassShader.js', 'examples/jsm/shaders/OutputShader.js',
  'examples/jsm/environments/RoomEnvironment.js'].map(p => T3B + p);
// if a school filter blocks jsdelivr and there is no saved copy yet, the same files come from unpkg instead
const ALT = url => url.startsWith(T3B) ? url.replace(T3B, 'https://unpkg.com/three@0.163.0/') : null;
const save3D = c => Promise.allSettled(T3.map(u => c.match(u, { ignoreVary: true }).then(m => m || fetch(u, { mode: 'cors' }).then(res => res.ok ? c.put(u, res) : Promise.reject()).catch(() => { const a = ALT(u); return fetch(a, { mode: 'cors' }).then(res => res.ok ? c.put(u, res) : null); }))));
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).then(() => c.add(H2C).catch(() => {})).then(() => save3D(c))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('engineering-aerospace-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // the class page (with or without ?release=...): fresh copy when online (checked with the server, not the browser cache), saved copy when offline
  if (r.mode === 'navigate' || (u.origin === location.origin && u.pathname.endsWith('/' + PAGE))) {
    e.respondWith((async () => { const net = fetch(u.origin + u.pathname + u.search, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(PAGE, cp)); } return res; }); e.waitUntil(net.catch(() => {})); const saved = await caches.match(PAGE); if (!saved) return net.catch(() => caches.match(PAGE)); const slow = new Promise(r => setTimeout(() => r(saved), 3500)); try { return await Promise.race([net, slow]); } catch (err) { return saved; } })()); return;
  }
  // icons and the manifest
  if (u.origin === location.origin && CORE.some(f => u.pathname.endsWith('/' + f))) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r))); return; }
  // fonts and 3D libraries from the web: use the saved copy, refresh it in the background
  if (CDN.test(r.url)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(r, { ignoreVary: true }).then(m => {
      const alt = () => { const a = ALT(r.url); return a ? fetch(a, { mode: 'cors', credentials: 'omit' }).then(res => { if (res.ok) c.put(r, res.clone()); return res; }) : Promise.reject(new Error('offline')); };
      const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') { c.put(r, res.clone()); return res; } return m || alt().catch(() => res); }).catch(() => m || alt());
      return m || net; })));
  }
});
