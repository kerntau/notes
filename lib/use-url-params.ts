'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const LOCATION_CHANGE_EVENT = 'zsb:locationchange';
let historyPatched = false;
let internalWriteDepth = 0;

function ensureHistoryPatched(): void {
  if (historyPatched || typeof window === 'undefined') return;
  historyPatched = true;

  const notify = () => {
    if (internalWriteDepth > 0) return;
    // Next 在提交路由的插入阶段写入历史，等当前提交结束再通知仍在此页面的订阅者。
    const href = window.location.href;
    queueMicrotask(() => {
      if (window.location.href === href) window.dispatchEvent(new Event(LOCATION_CHANGE_EVENT));
    });
  };

  const origPush = window.history.pushState.bind(window.history);
  const origReplace = window.history.replaceState.bind(window.history);

  window.history.pushState = function patchedPushState(...args) {
    origPush(...args);
    notify();
  };

  window.history.replaceState = function patchedReplaceState(...args) {
    const previousUrl = window.location.href;
    origReplace(...args);
    // Next 会在地址写入后再替换同一条历史记录，单独更新路由状态无需重置筛选和详情。
    if (previousUrl !== window.location.href) notify();
  };
}

function readSearchWithDefaults<T extends Record<string, string>>(defaults: T): T {
  const next: Record<string, string> = { ...defaults };
  if (typeof window === 'undefined') return next as T;
  try {
    const sp = new URLSearchParams(window.location.search);
    for (const key of Object.keys(defaults)) {
      const raw = sp.get(key);
      if (raw !== null) next[key] = raw;
    }
  } catch {
    // 地址栏不可读时保持默认值
  }
  return next as T;
}

function urlFor(params: Record<string, string>, defaults: Record<string, string>): string {
  const search = new URLSearchParams();
  for (const key of Object.keys(defaults)) {
    const value = params[key];
    if (value && value !== defaults[key]) search.set(key, value);
  }
  const qs = search.toString();
  return `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
}

function shallowEqualRecord(a: Record<string, string>, b: Record<string, string>): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const k of keys) {
    if (a[k] !== b[k]) return false;
  }
  return true;
}

/**
 * 列表页与工作台的 URL 状态：筛选条件可分享、可后退、可响应站内同页路由跳转。
 * - 写地址栏通过防抖副作用安全执行，避免在 React 渲染期调用 history.replaceState，
 *   并防止 iOS Safari / 微信 WebView 高频输入触发 SecurityError。
 * - externalSeq 仅在首次水合、浏览器前进/后退（popstate）或外部路由跳转时递增，
 *   供拥有独立派生状态的复杂工作台按需同步而不干扰用户连续输入。
 */
export function useUrlParams<T extends Record<string, string>>(defaults: T) {
  const [params, setParams] = useState<T>(defaults);
  const [ready, setReady] = useState(false);
  const [externalSeq, setExternalSeq] = useState(0);
  const defaultsRef = useRef(defaults);
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    ensureHistoryPatched();

    const pathname = window.location.pathname;
    const syncFromLocation = () => {
      if (pathname !== window.location.pathname) return;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      dirtyRef.current = false;
      const next = readSearchWithDefaults(defaultsRef.current);
      setParams((prev) => (shallowEqualRecord(prev, next) ? prev : next));
      setExternalSeq((s) => s + 1);
    };

    syncFromLocation();
    setReady(true);

    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener(LOCATION_CHANGE_EVENT, syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener(LOCATION_CHANGE_EVENT, syncFromLocation);
    };
  }, []);

  useEffect(() => {
    if (!ready || !dirtyRef.current) return;
    const pathname = window.location.pathname;
    // 点击站内链接时立即提交尚在防抖的输入，保证返回时的列表与点击前相同。
    const flush = () => {
      if (!dirtyRef.current || window.location.pathname !== pathname) return;
      window.clearTimeout(timer);
      timerRef.current = null;
      dirtyRef.current = false;
      try {
        const nextUrl = urlFor(params, defaultsRef.current);
        const curUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (nextUrl !== curUrl) {
          internalWriteDepth += 1;
          try {
            window.history.replaceState(null, '', nextUrl);
          } finally {
            internalWriteDepth -= 1;
          }
        }
      } catch {
        // iOS Safari 隐私模式或高频触发限制下静默跳过地址栏同步，不影响页面筛选状态
      }
    };
    const onNavigate = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href]')) flush();
    };
    const timer = window.setTimeout(flush, 180);
    window.addEventListener('click', onNavigate, true);
    window.addEventListener('pagehide', flush);
    timerRef.current = timer;
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', onNavigate, true);
      window.removeEventListener('pagehide', flush);
      timerRef.current = null;
    };
  }, [params, ready]);

  const update = useCallback((patch: Partial<T>) => {
    dirtyRef.current = true;
    setParams((prev) => {
      const merged = { ...prev, ...patch } as T;
      return shallowEqualRecord(prev, merged) ? prev : merged;
    });
  }, []);

  // 进入可独立分享的明细时先提交防抖中的列表条件，后退便能回到同一组结果。
  const push = useCallback((patch: Partial<T>) => {
    const next = { ...params, ...patch } as T;
    try {
      if (dirtyRef.current) {
        internalWriteDepth += 1;
        try {
          window.history.replaceState(null, '', urlFor(params, defaultsRef.current));
        } finally {
          internalWriteDepth -= 1;
        }
      }
      window.history.pushState(null, '', urlFor(next, defaultsRef.current));
      return true;
    } catch {
      // 浏览器限制历史写入时仍允许进入明细，返回按钮将直接恢复页面状态。
      update(patch);
      return false;
    }
  }, [params, update]);

  return { params, update, push, ready, externalSeq };
}
