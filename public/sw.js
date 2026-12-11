// 2027 湖北专升本 PWA Service Worker（v3）：
// 仅缓存经过 Content-Type 校验的静态图片/校徽与 /data/*.json，绝不拦截 HTML 导航、/_next/static/* JS/CSS 与 RSC .txt 负载，
// 防止发版瞬间将 404/HTML 回退页误缓存为图片或触发旧 Chunk 错配。

const CACHE_MEDIA = 'zsb-media-v3';
const CACHE_DATA = 'zsb-data-v3';
const ALL_CACHES = [CACHE_MEDIA, CACHE_DATA];

self.addEventListener('install', () => {
  self.skipWaiting();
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

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // HTML 导航、Next.js 构建产物（/_next/）与 RSC 预取负载（.txt）全部直连网络与浏览器 HTTP 缓存，避免发版错配
  if (
    request.mode === 'navigate' ||
    url.pathname.includes('/_next/') ||
    url.pathname.endsWith('.txt') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css')
  ) {
    return;
  }

  // manifest.json 优先走网络，断网时仅在确有缓存时回退
  if (url.pathname.endsWith('/data/manifest.json')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_DATA).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || new Response('{"error":"offline"}', { status: 503, headers: { 'Content-Type': 'application/json' } });
        }),
    );
    return;
  }

  // /data/*.json 走 Stale-While-Revalidate，且保证绝不向 respondWith 返回 undefined
  if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
    event.respondWith(
      caches.open(CACHE_DATA).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const fresh = await networkPromise;
        return fresh || new Response('{"error":"offline"}', { status: 503, headers: { 'Content-Type': 'application/json' } });
      }),
    );
    return;
  }

  // 校徽、专业图标与背景图：严格校验 Content-Type 为 image/* 后才缓存，避免误缓存 HTML 导致图标永久裂开
  if (
    url.pathname.includes('/badges/') ||
    url.pathname.includes('/icons/') ||
    url.pathname.includes('/images/') ||
    /\.(?:webp|avif|png|jpg|jpeg|svg|ico)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(CACHE_MEDIA).then(async (cache) => {
        const cached = await cache.match(request);
        const isSvg = url.pathname.endsWith('.svg');
        const fetchFresh = async () => {
          const res = await fetch(request);
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (res.ok && ct.startsWith('image/')) {
            cache.put(request, res.clone()).catch(() => {});
          }
          return res;
        };

        if (cached) {
          const cachedCt = (cached.headers.get('content-type') || '').toLowerCase();
          if (cachedCt.startsWith('image/')) {
            if (isSvg) event.waitUntil(fetchFresh().catch(() => {}));
            return cached;
          }
          // 清理历史上可能被污染的非图片缓存
          cache.delete(request).catch(() => {});
        }
        try {
          return await fetchFresh();
        } catch {
          return new Response('', { status: 504 });
        }
      }),
    );
  }
});
