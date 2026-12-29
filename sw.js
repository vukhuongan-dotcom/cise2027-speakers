const CACHE_VERSION = '2612291720';
const STATIC_CACHE = `cise2027-static-${CACHE_VERSION}`;
const RUNTIME_API_CACHE = `cise2027-runtime-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.bundle.css',
  './js/chart.umd.min.js',
  './js/api.js',
  './js/ui-helpers.js',
  './js/zalo-templates.js',
  './js/views-dashboard.js',
  './js/views-modules.js',
  './js/modal-speaker.js',
  './js/theme-transition.js',
  './js/app.js',
  './img/icon-192.png',
  './img/icon-512.png',
  './img/favicon-48.png',
  './fonts/newsreader-latin-400-normal.woff2',
  './fonts/newsreader-vietnamese-400-normal.woff2',
  './fonts/newsreader-latin-500-normal.woff2',
  './fonts/newsreader-vietnamese-500-normal.woff2',
  './fonts/newsreader-latin-600-normal.woff2',
  './fonts/newsreader-vietnamese-600-normal.woff2',
  './fonts/newsreader-latin-700-normal.woff2',
  './fonts/newsreader-vietnamese-700-normal.woff2',
  './fonts/jetbrains-mono-latin-var.woff2',
  './fonts/jetbrains-mono-vietnamese-var.woff2',
  './fonts/be-vietnam-pro-latin-400-normal.woff2',
  './fonts/be-vietnam-pro-vietnamese-400-normal.woff2',
  './fonts/be-vietnam-pro-latin-600-normal.woff2',
  './fonts/be-vietnam-pro-vietnamese-600-normal.woff2'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_API_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'LOGOUT_CLEAR_CACHE') {
    caches.delete(RUNTIME_API_CACHE);
  }
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const base = new URL('./', self.registration.scope).pathname;

  // Static public snapshot (GitHub Pages): Network-first để luôn lấy bản mới
  if (url.pathname.endsWith('/data/public_snapshot.json')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // API: Network-first, fallback runtime cache chỉ cho tác nghiệp hiện trường mất mạng tạm thời
  if (url.pathname.startsWith('/api/data')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(RUNTIME_API_CACHE).then((c) => c.put('/api/data', copy));
          }
          return res;
        })
        .catch(() => caches.open(RUNTIME_API_CACHE).then((c) => c.match('/api/data')))
    );
    return;
  }

  if (url.pathname.startsWith('/api/')) return;

  // HTML Navigation: Network-first để không hiển thị bản cũ từ cache sau mỗi lần cập nhật UI
  if (req.mode === 'navigate' || url.pathname === base || url.pathname === `${base}index.html`) {
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((c) => c || caches.match('./')))
    );
    return;
  }

  // Static assets: Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
