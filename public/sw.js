// 2027 湖北专升本 PWA Service Worker：
// - 静态资源、字体与校徽：Cache-First（离线秒开）
// - /data/*.json：Stale-While-Revalidate（先返回缓存秒开，同时后台静默刷新）
// - HTML 页面导航：Network-First + 离线回退缓存

const CACHE_STATIC = 'zsb-static-v1';
const CACHE_DATA = 'zsb-data-v1';
const CACHE_PAGES = 'zsb-pages-v1';
const ALL_CACHES = [CACHE_STATIC, CACHE_DATA, CACHE_PAGES];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_STATIC).then((cache) =>
      cache.addAll(['./', './logo.svg', './site.webmanifest']).catch(() => {}),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !ALL_CACHES.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // manifest.json 始终优先探测网络，用于数据版本热更新检测
  if (url.pathname.endsWith('/data/manifest.json')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_DATA).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // /data/*.json 走 Stale-While-Revalidate
  if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
    event.respondWith(
      caches.open(CACHE_DATA).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      }),
    );
    return;
  }

  // 校徽、图片、静态构建产物走 Cache-First
  if (
    url.pathname.includes('/badges/') ||
    url.pathname.includes('/images/') ||
    url.pathname.includes('/_next/static/') ||
    /\.(?:webp|avif|png|jpg|jpeg|svg|ico|woff2?|css|js)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(CACHE_STATIC).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      }),
    );
    return;
  }

  // 页面导航走 Network-First，断网回退最近访问的缓存页
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_PAGES).then((c) => c.put(request, copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match('./');
        }),
    );
  }
});
