export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

export function withBase(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_PATH}${clean}`;
}

/** 图片版本独立于招生数据，换照片时不复用旧的离线缓存。 */
export function mediaUrl(name: string) {
  return withBase(`/data/media/${name}.webp?v=${process.env.NEXT_PUBLIC_MEDIA_VERSION || '1'}`);
}
