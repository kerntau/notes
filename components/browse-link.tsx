'use client';

import { useEffect, type ComponentProps } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BASE_PATH } from '@/lib/zsb/base-path';
import { sharedPlanSearch } from '@/lib/zsb/query';
import { useZsbPrefs, type UserPrefs } from '@/lib/zsb/store';
import { scrollCurrentPage } from './navigation';

type Visit = { url: string; top: number; prefs: UserPrefs };
const visits = new Map<string, Visit>();
const positions = new Map<string, number>();
let restoreUrl = '';
const POSITION_KEY = 'zsb:reading-position';
const pageKey = (path: string) => path.replace(/\/$/, '') || '/';
const currentPage = () => pageKey(location.pathname.slice(BASE_PATH.length));
const canonicalPath = (key: string) => key === '/' ? key : key + '/';
const isQuery = (key: string) => key === '/eligible' || key === '/analysis';
const address = () => canonicalPath(currentPage()) + location.search;

/** 异步列表恢复到原来的高度后再定位，用户主动滚动时立即交回控制。 */
function restorePosition() {
  const url = address();
  let target = restoreUrl === url ? positions.get(url) : undefined;
  restoreUrl = '';
  if (target == null && !location.hash) {
    try {
      const saved = sessionStorage.getItem(POSITION_KEY);
      if (saved) {
        sessionStorage.removeItem(POSITION_KEY);
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
        const position = JSON.parse(saved);
        if (navigation?.type === 'reload' && position.url === url && Number.isFinite(position.top)) {
          target = position.top;
        }
      }
    } catch {
      // 浏览器禁用存储时仍可通过内存恢复站内前进与后退。
    }
  }
  if (!target || target < 0) return;
  const top = target;
  const hash = location.hash;
  let frame = 0;
  let stopped = false;
  let settled = 0;
  const observer = new ResizeObserver(() => {
    if (address() !== url || location.hash !== hash) return stop();
    window.clearTimeout(settled);
    cancelAnimationFrame(frame);
    if (document.documentElement.scrollHeight < top + innerHeight - 1 || document.querySelector('main [aria-label="正在加载"]')) return;
    frame = requestAnimationFrame(() => {
      // 目录初始列表、URL 筛选和按专科匹配会分批落地，最后一次尺寸变化后再结束定位。
      if (Math.abs(window.scrollY - top) > 1) window.scrollTo({ top, behavior: 'instant' });
      if (!document.querySelector('main [aria-busy="true"]')) settled = window.setTimeout(stop, 320);
    });
  });
  const stop = () => {
    stopped = true;
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    window.clearTimeout(settled);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('pointerdown', stop);
    window.removeEventListener('keydown', stop);
  };
  const timer = window.setTimeout(stop, 12000);
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('keydown', stop);
  // 字体替换会改变中文段落的行数。等当前字体加载完毕再决定正文是否足够长。
  void document.fonts.ready.then(() => {
    if (stopped) return;
    observer.observe(document.body);
    const main = document.querySelector('main');
    if (main) observer.observe(main);
  });
  return stop;
}

/** 仅在当前标签页记忆站内浏览记录，不改写外部分享地址。 */
export function useBrowseMemory() {
  const path = usePathname();
  const { prefs } = useZsbPrefs();
  useEffect(restorePosition, [path]);
  useEffect(() => {
    const key = pageKey(path);
    const remember = () => {
      if (currentPage() !== key) return;
      const url = address();
      const top = window.scrollY;
      positions.set(url, top);
      if (positions.size > 80) positions.delete(positions.keys().next().value!);
      visits.set(key, { url, top, prefs });
    };
    const saveOnLeave = () => {
      if (currentPage() !== key) return;
      try {
        // pagehide 期间浏览器可能已经卸载字体或折叠异步内容，此时读取的高度会偏移。
        const url = address();
        sessionStorage.setItem(POSITION_KEY, JSON.stringify({ url, top: positions.get(url) ?? window.scrollY }));
      } catch {
        // 禁止持久化时由浏览器自行恢复位置。
      }
    };
    const followLink = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href]')) remember();
    };
    const back = () => {
      if (currentPage() !== key) restoreUrl = address();
    };
    window.addEventListener('scroll', remember, { passive: true });
    window.addEventListener('click', followLink);
    window.addEventListener('pagehide', saveOnLeave);
    window.addEventListener('popstate', back);
    return () => {
      window.removeEventListener('scroll', remember);
      window.removeEventListener('click', followLink);
      window.removeEventListener('pagehide', saveOnLeave);
      window.removeEventListener('popstate', back);
    };
  }, [path, prefs]);
}

/** 点击主导航和目录返回入口时沿用上次的查询条件。 */
export function BrowseLink({ href, ...props }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const router = useRouter();
  const { prefs } = useZsbPrefs();
  return (
    <Link {...props} href={/[?#]/.test(href) ? href : canonicalPath(pageKey(href))} prefetch={false} onNavigate={(event) => {
      const key = pageKey(href);
      if (currentPage() === key) {
        scrollCurrentPage(event, href);
        return;
      }
      const saved = visits.get(key);
      if (isQuery(key)) {
        if (isQuery(currentPage())) {
          const next = sharedPlanSearch(location.search, prefs);
          const previous = saved && sharedPlanSearch(saved.url.split('?')[1] || '', saved.prefs);
          if (previous !== next) {
            event.preventDefault();
            router.push(canonicalPath(key) + '?' + next);
            return;
          }
        } else if (!saved || saved.prefs.juniorMajor !== prefs.juniorMajor || saved.prefs.track !== prefs.track ||
          saved.prefs.scope !== prefs.scope || saved.prefs.year !== prefs.year) return;
      }
      if (!saved) return;
      event.preventDefault();
      restoreUrl = saved.url;
      router.push(saved.url, { scroll: !saved.top });
    }} />
  );
}
