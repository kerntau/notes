// 发版切换或弱网导致的 chunk / 模块加载失败识别与自愈。
// 纯匹配函数不依赖浏览器环境；recoverFromChunkError 仅在客户端调用。

const RELOAD_GUARD_KEY = 'zsb_2027_chunk_reload_at';
const RELOAD_GUARD_WINDOW_MS = 15_000;
const RECOVERY_PARAM = '_r';

// Turbopack 在依赖 chunk 未执行时会抛出 module factory 缺失；Webpack 旧产物的同类报错一并覆盖。
const RECOVERABLE_PATTERN =
  /ChunkError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|dynamically imported module|module factory is not available|Cannot read properties of undefined \(reading 'call'\)/i;

/** 判断错误是否属于可通过整页重新加载恢复的资源加载失败。 */
export function isRecoverableChunkError(error: unknown): boolean {
  if (!error) return false;
  const source = typeof error === 'object' ? error : { message: String(error) };
  const name = 'name' in source ? String(source.name ?? '') : '';
  const message = 'message' in source ? String(source.message ?? '') : '';
  return RECOVERABLE_PATTERN.test(`${name} ${message}`);
}

/**
 * 清理运行时缓存并携带一次性参数整页重载，绕开 CDN 与浏览器中的陈旧 HTML。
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

  try {
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // 缓存清理失败不阻塞重载
  }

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
