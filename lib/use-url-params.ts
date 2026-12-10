'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * 列表页的 URL 状态：筛选条件必须可分享、可后退。
 * 只做一件事——读写当前地址栏，不引入全局状态。
 */
export function useUrlParams<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useState<T>(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const next: Record<string, string> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const raw = sp.get(key);
      if (raw !== null) next[key] = raw;
    }
    setParams(next as T);
    setReady(true);
    // 只在首次挂载时从地址栏读取
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((patch: Partial<T>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch } as T;
      const record = next as unknown as Record<string, string>;
      const sp = new URLSearchParams();
      for (const key of Object.keys(defaults)) {
        const value = String(record[key] ?? '');
        if (value && value !== defaults[key]) sp.set(key, value);
      }
      const qs = sp.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { params, update, ready };
}
