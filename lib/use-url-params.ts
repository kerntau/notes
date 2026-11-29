'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 列表页的 URL 状态：筛选条件必须可分享、可后退。
 * 写地址栏通过防抖副作用安全执行，避免在 React 更新阶段调用 history.replaceState，
 * 并防止 iOS Safari / 微信 WebView 高频输入触发 SecurityError（30 秒内超过 100 次 replaceState）。
 */
export function useUrlParams<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useState<T>(defaults);
  const [ready, setReady] = useState(false);
  const defaultsRef = useRef(defaults);
  const dirtyRef = useRef(false);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const next: Record<string, string> = { ...defaultsRef.current };
      for (const key of Object.keys(defaultsRef.current)) {
        const raw = sp.get(key);
        if (raw !== null) next[key] = raw;
      }
      setParams(next as T);
    } catch {
      // 地址栏不可读时保持默认值
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !dirtyRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        const record = params as unknown as Record<string, string>;
        const sp = new URLSearchParams();
        for (const key of Object.keys(defaultsRef.current)) {
          const value = String(record[key] ?? '');
          if (value && value !== defaultsRef.current[key]) sp.set(key, value);
        }
        const qs = sp.toString();
        const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
        const curUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (nextUrl !== curUrl) {
          window.history.replaceState(null, '', nextUrl);
        }
      } catch {
        // iOS Safari 隐私模式或高频触发限制下静默跳过地址栏同步，不影响页面筛选状态
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [params, ready]);

  const update = useCallback((patch: Partial<T>) => {
    dirtyRef.current = true;
    setParams((prev) => ({ ...prev, ...patch }) as T);
  }, []);

  return { params, update, ready };
}
