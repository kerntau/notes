'use client';

import { useCallback, useSyncExternalStore } from 'react';

const serverSnapshot = () => false;

/** 服务端提供稳定初始值，客户端只订阅断点变化。 */
export function useMediaQuery(query: string) {
  const subscribe = useCallback((onChange: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);

  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, serverSnapshot);
}
