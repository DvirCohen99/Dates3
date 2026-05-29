const CACHE_VERSION = 'dn-v2';
const STATIC_CACHE  = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const ALL_CACHES    = [STATIC_CACHE, DYNAMIC_CACHE];

// App shell — always available offline
const PRECACHE_URLS = ['/', '/index.html', '/manifest.json', '/icons/icon-192.png'];

// ── Install ────────────────────────────────────────────────────────────────
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(STATIC_CACHE)
      .then((c) => c.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate — clean old caches ────────────────────────────────────────────
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => !ALL_CACHES.includes(k)).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
      .then(() => {
        // Tell all tabs a new version is active
        self.clients.matchAll({ type: 'window' }).then((clients) => {
          clients.forEach((c) => c.postMessage({ type: 'SW_UPDATED' }));
        });
      })
  );
});

// ── Message — allow clients to force-skip waiting ─────────────────────────
self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

// ── Fetch ──────────────────────────────────────────────────────────────────
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Only handle same-origin + https
  if (url.origin !== location.origin && !url.protocol.startsWith('https')) return;

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // External API calls — network only (no caching of OSM / Foursquare / Hebcal)
  const isExternalApi = url.hostname !== location.hostname;
  if (isExternalApi) {
    e.respondWith(fetch(request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // Vite hashed assets (js/css/fonts with content-hash in filename) — cache first, forever
  const hasHash = /\.[a-f0-9]{8,}\.(js|css|woff2?)(\?.*)?$/.test(url.pathname);
  if (hasHash) {
    e.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Images (venue photos, icons) — cache first with dynamic store
  if (request.destination === 'image') {
    e.respondWith(cacheFirst(request, DYNAMIC_CACHE));
    return;
  }

  // Navigation requests — network first, fallback to cached index.html
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Everything else — network first, fall back to cache
  e.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(DYNAMIC_CACHE).then((c) => c.put(request, clone));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});

// ── Helpers ────────────────────────────────────────────────────────────────
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res.ok) {
      const c = await caches.open(cacheName);
      c.put(request, res.clone());
    }
    return res;
  } catch {
    return new Response('', { status: 503 });
  }
}
