/* Offline support for the crew app.
   The app page: always try the network first (so every open with signal gets the latest version
   and saves it), and fall back to the saved copy with no signal.
   Fonts, the sign-in library and icons (all hosted with the app): use the saved copy, refresh it in the background.
   Supabase (sign-in, Ask, Invite list, office SOP key) is never saved. */
const CACHE = 'crew-v2';
const CORE = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/favicon-32.png',
  '/vendor/supabase.js', '/flat-rate.json', '/fonts/staatliches-latin-400-normal.woff2', '/fonts/barlow-latin-400-normal.woff2',
  '/fonts/barlow-latin-600-normal.woff2', '/fonts/barlow-latin-700-normal.woff2', '/fonts/barlow-latin-800-normal.woff2'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('supabase.co')) return; // live data only
  if (url.pathname.endsWith('.enc')) return;        // office SOP stays online-only
  if (url.pathname === '/version.txt') return;      // always ask the server which version is live

  // Flat-rate price list: network first so new prices show right away, saved copy with no signal.
  if (url.origin === location.origin && url.pathname === '/flat-rate.json') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try { const r = await fetch(req, { cache: 'no-store' }); if (r.ok) c.put('/flat-rate.json', r.clone()); return r; }
      catch (x) { return (await c.match('/flat-rate.json')) || Response.error(); }
    })());
    return;
  }

  // The app page: network first, saved copy when there's no signal.
  if (req.mode === 'navigate' || (url.origin === location.origin && (url.pathname === '/' || url.pathname === '/index.html'))) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await fetch(req, { cache: 'no-store' });
        if (r.ok) c.put('/', r.clone());
        return r;
      } catch (x) {
        return (await c.match('/')) || Response.error();
      }
    })());
    return;
  }

  // Everything else (fonts, library, icons): saved copy right away, refreshed in the background.
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || Response.error();
  })());
});
