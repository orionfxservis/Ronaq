const CACHE_NAME = 'ronaq-pwa-v39';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll([
          './',
          './index.html',
          './manifest.webmanifest',
          './assets/images/ronaq-logo.jpg',
          './assets/icons/icon-192.png',
        ]),
      )
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const p = url.pathname;
  if (
    p.includes('/@vite/') ||
    p.includes('/@fs/') ||
    p.includes('/node_modules/') ||
    p.includes('/__vite_ping') ||
    url.search.includes('v=')
  ) {
    return;
  }

  const isImageOrIcon =
    p.includes('/assets/images/') ||
    p.includes('/assets/icons/') ||
    /\.(?:jpg|jpeg|png|webp|svg|ico)$/i.test(p);
  const isCodeOrStyle =
    p.includes('/app/') ||
    p.includes('/assets/css/') ||
    /\.(?:js|mjs|css|webmanifest)$/i.test(p);

  // 1. Cache-first for images & icons so mobile opens & scrolls instantly
  if (isImageOrIcon) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetch(event.request).then((response) => {
            if (response && response.status === 200) {
              cache.put(event.request, response.clone());
            }
            return response;
          });
        }),
      ),
    );
    return;
  }

  // 2. Network-first for JS/CSS modules so updates never serve stale cached modules
  if (isCodeOrStyle) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request)),
    );
    return;
  }

  // 3. Network-first for HTML pages so updates show immediately
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
