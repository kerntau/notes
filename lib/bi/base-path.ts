// 部署子路径支持：本地/根路径为空；GitHub Pages 项目页可设 NEXT_PUBLIC_BASE_PATH=/repo。
// Next 构建时由 next.config env 注入；Worker 由 scripts/build-worker.mjs 的 define 注入。
const raw = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export const BASE_PATH = raw && raw !== '/' ? `/${raw.replace(/^\/+|\/+$/g, '')}` : '';

export function withBase(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_PATH}${p}`;
}
