// 构建阶段分别注入缩略图、数据的版本；沿用数字后缀便于旧版清理程序识别。
const CACHE_MEDIA = 'zsb-media-v6';
const CACHE_DATA = 'zsb-data-v5';
const APP_CACHES = /^zsb-(?:media|data)-v\d+$/;
const DATA_PATH = new URL('data/', self.registration.scope).pathname;

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => APP_CACHES.test(key) && key !== CACHE_MEDIA && key !== CACHE_DATA)
    .map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});

function valid(response, json) {
  const type = response?.headers.get('content-type')?.toLowerCase();
  return response?.status === 200 && (json ? type?.startsWith('application/json') : type?.startsWith('image/'));
}

// 有版本号时命中缓存即返回。清单和无版本资源优先联网，强制刷新及错误重试绕过旧副本。
async function readAsset(request, json, versioned) {
  const cache = await caches.open(json ? CACHE_DATA : CACHE_MEDIA).catch(() => null);
  const refresh = ['reload', 'no-store', 'no-cache'].includes(request.cache);
  const cached = cache && !refresh ? await cache.match(request).catch(() => null) : null;
  if (versioned && valid(cached, json)) return { response: cached };
  try {
    const response = await fetch(request);
    if (cache && request.cache !== 'no-store' && valid(response, json)) {
      return { response, write: cache.put(request, response.clone()) };
    }
    return { response };
  } catch {
    if (valid(cached, json)) return { response: cached };
    return { response: new Response(null, { status: 503 }) };
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.mode === 'navigate' || !request.url.startsWith(self.registration.scope)) return;
  const { pathname, searchParams } = new URL(request.url);
  // HTML、脚本、样式和 Next.js 导航负载不经离线缓存，避免发版错配。
  if (pathname.includes('/_next/')) return;
  const json = pathname.startsWith(DATA_PATH) && pathname.endsWith('.json');
  if (!json && !/\.(?:webp|avif|png|jpe?g|svg|ico)$/i.test(pathname)) return;

  const task = readAsset(request, json, !!searchParams.get('v') && pathname !== DATA_PATH + 'manifest.json');
  event.respondWith(task.then(({ response }) => response));
  // 写入失败（如空间不足）不影响已取得的响应。
  event.waitUntil(task.then(({ write }) => write).catch(() => undefined));
});
