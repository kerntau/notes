// 发版切换、CDN 边缘传播或移动端 WebView 缓存导致的 chunk / 导出错配识别与自愈。
// 纯匹配函数不依赖浏览器环境；recoverFromChunkError 仅在客户端调用。

import { withBase } from './zsb/base-path';

const APP_SCOPE = withBase('/');
const APP_CACHES = /^zsb-(?:media|data)-v\d+$/;

const RELOAD_GUARD_KEY = 'zsb_2027_chunk_reload_at';
const RELOAD_GUARD_WINDOW_MS = 15_000;
const RECOVERY_PARAM = '_r';
const CLEANUP_TIMEOUT_MS = 2_000;

// Turbopack / Webpack 动态分块下载失败或模块工厂缺失报错。
const RECOVERABLE_CHUNK_PATTERN =
  /ChunkError|ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|dynamically imported module|Unable to preload CSS|module factory is not available|Cannot read properties of undefined \(reading 'call'\)/i;

// 打包器跨模块间接调用 `(0, ns.export)()` 在新旧分块混用时的导出键错配报错（覆盖 V8 / SpiderMonkey / WebKit JSC）。
const RECOVERABLE_EXPORT_SKEW_PATTERN =
  /\(0\s*,\s*[$A-Za-z_][$\w]*\.[$A-Za-z_][$\w]*\)\s+is not a function|undefined is not a(?:n object| function) \((?:evaluating|near) '[^']*\(0\s*,\s*[$A-Za-z_][$\w]*\.[$A-Za-z_][$\w]*\)|\bObject\([$A-Za-z_][$\w]*\.[$A-Za-z_][$\w]*\)\s+is not a function/;

/** 判断错误是否属于可通过整页清除缓存重载恢复的分块加载或新旧模块错配故障。 */
export function isRecoverableChunkError(error: unknown): boolean {
  if (!error) return false;
  const source = typeof error === 'object' ? error : { message: String(error) };
  const name = 'name' in source ? String(source.name ?? '') : '';
  const message = 'message' in source ? String(source.message ?? '') : '';
  const combined = `${name} ${message}`;
  return RECOVERABLE_CHUNK_PATTERN.test(combined) || RECOVERABLE_EXPORT_SKEW_PATTERN.test(message);
}

/** 判断捕获阶段的资源加载失败事件目标是否为 Next.js 静态构建产物（忽略第三方统计脚本）。 */
export function isNextStaticAssetElement(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as { tagName?: unknown; src?: unknown; href?: unknown; rel?: unknown };
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  if (tag === 'SCRIPT' && typeof el.src === 'string') {
    return el.src.includes('/_next/static/');
  }
  if (tag === 'LINK' && el.rel === 'stylesheet' && typeof el.href === 'string') {
    return el.href.includes('/_next/static/');
  }
  return false;
}

/**
 * 仅清理本站缓存并注销本站陈旧的 Service Worker，强制覆写当前路径 HTTP 磁盘缓存并携带一次性参数整页重载。
 * force 为 true 时忽略 15 秒防抖，用于用户手动点击「强制刷新」。
 * 返回 false 表示因防抖跳过重载。
 */
export async function recoverFromChunkError(options: { force?: boolean } = {}): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  if (!options.force) {
    try {
      const last = Number(window.sessionStorage.getItem(RELOAD_GUARD_KEY) || '0');
      const now = Date.now();
      if (last && now - last <= RELOAD_GUARD_WINDOW_MS) return false;
      window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(now));
    } catch {
      // 隐私模式无法写入防抖标记时交由用户手动刷新，避免刷新循环
      return false;
    }
  } else {
    try {
      window.sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
    } catch {
      // 手动刷新不受存储限制
    }
  }

  const cleanHref = (() => {
    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete(RECOVERY_PARAM);
      return cleanUrl.toString();
    } catch {
      return window.location.pathname;
    }
  })();

  const cleanup = Promise.allSettled([
    'caches' in window
      ? window.caches.keys().then((keys) => Promise.all(keys.filter((key) => APP_CACHES.test(key)).map((key) => window.caches.delete(key))))
      : Promise.resolve(),
    'serviceWorker' in navigator
      ? navigator.serviceWorker.getRegistration(APP_SCOPE).then((reg) => {
          const worker = reg?.active ?? reg?.waiting ?? reg?.installing;
          const scope = new URL(APP_SCOPE, window.location.origin).href;
          if (reg?.scope === scope && worker?.scriptURL === scope + 'sw.js') return reg.unregister();
        })
      : Promise.resolve(),
    // 强制穿透并覆写移动端 WebView（QQ / 微信）对无参数规范路径的陈旧 HTML 磁盘缓存
    fetch(cleanHref, { cache: 'reload', credentials: 'same-origin' }),
  ]);

  await Promise.race([
    cleanup,
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, CLEANUP_TIMEOUT_MS);
    }),
  ]);

  try {
    const url = new URL(window.location.href);
    url.searchParams.set(RECOVERY_PARAM, Date.now().toString(36));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
  return true;
}

/** 清理自愈重载留在地址栏的一次性参数。 */
export function clearRecoveryParam(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(RECOVERY_PARAM)) return;
    url.searchParams.delete(RECOVERY_PARAM);
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // 地址栏不可写时保持原样
  }
}

/**
 * 注入 <head> 的水合前兜底脚本：当陈旧缓存 HTML 引用的首屏 /_next/static/ 脚本 404
 * 或在 React 水合前即触发模块错配时，复用同一 15 秒防抖锁完成清缓存自愈重载。
 */
export const CHUNK_RECOVERY_BOOT_SCRIPT = `(function(){try{var K='${RELOAD_GUARD_KEY}',W=${RELOAD_GUARD_WINDOW_MS},P='${RECOVERY_PARAM}';var R=/ChunkError|ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|module factory is not available|Cannot read properties of undefined \\(reading 'call'\\)|\\(0\\s*,\\s*[$A-Za-z_][$\\w]*\\.[$A-Za-z_][$\\w]*\\)\\s+is not a function|undefined is not a(?:n object| function) \\((?:evaluating|near) '[^']*\\(0\\s*,\\s*[$A-Za-z_][$\\w]*\\.[$A-Za-z_][$\\w]*\\)/i;function go(){try{var n=Date.now(),l=Number(sessionStorage.getItem(K)||'0');if(l&&n-l<=W)return;sessionStorage.setItem(K,String(n));}catch(e){return;}var tasks=[];if(window.caches&&caches.keys)tasks.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return ${APP_CACHES}.test(k);}).map(function(k){return caches.delete(k);}));}));if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration){var s=new URL(${JSON.stringify(APP_SCOPE)},location.origin).href;tasks.push(navigator.serviceWorker.getRegistration(s).then(function(r){var w=r&&(r.active||r.waiting||r.installing);if(w&&r.scope===s&&w.scriptURL===s+'sw.js')return r.unregister();}));}try{var cu=new URL(location.href);cu.searchParams.delete(P);tasks.push(fetch(cu.toString(),{cache:'reload',credentials:'same-origin'}));}catch(e){}var done=false;function nav(){if(done)return;done=true;try{var u=new URL(location.href);u.searchParams.set(P,Date.now().toString(36));location.replace(u.toString());}catch(e){location.reload();}}setTimeout(nav,1500);Promise.allSettled(tasks).then(nav,nav);}window.addEventListener('error',function(ev){var t=ev&&ev.target;if(t&&((t.tagName==='SCRIPT'&&typeof t.src==='string'&&t.src.indexOf('/_next/static/')!==-1)||(t.tagName==='LINK'&&t.rel==='stylesheet'&&typeof t.href==='string'&&t.href.indexOf('/_next/static/')!==-1))){go();return;}var msg=String((ev&&ev.error&&ev.error.message)||(ev&&ev.message)||'');if(R.test(msg))go();},true);window.addEventListener('unhandledrejection',function(ev){var r=ev&&ev.reason;var msg=String((r&&r.message)||r||'');if(R.test(msg))go();});}catch(e){}})();`;
