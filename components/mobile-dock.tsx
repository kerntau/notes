'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Building2,
  Compass,
  Home,
  LayoutGrid,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/components/ui/cn';

const PRIMARY_ITEMS = [
  { href: '/', label: '首页', icon: Home },
  { href: '/eligible', label: '查可报', icon: Compass },
  { href: '/schools', label: '院校', icon: Building2 },
  { href: '/majors', label: '专业', icon: BookOpen },
] as const;

const MORE_ITEMS = [
  { href: '/eligible?tab=unrestricted', label: '不限专业', desc: '跨考零门槛清单', icon: Sparkles },
  { href: '/analysis', label: '择校分析', desc: '科目梯度与成本', icon: BarChart3 },
  { href: '/trends', label: '政策与趋势', desc: '分数线与省厅文件', icon: TrendingUp },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  const cleanHref = href.split('?')[0];
  if (href.includes('?')) return false;
  return cleanHref === '/' ? pathname === '/' : pathname === cleanHref || pathname.startsWith(`${cleanHref}/`);
}

/** 移动端精简 5 格拟态玻璃 Dock（核心 4 入口 + 更多玻璃浮层） */
export function MobileDock() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const primaryIndex = PRIMARY_ITEMS.findIndex((item) => isRouteActive(pathname, item.href));
  const moreActive = MORE_ITEMS.some((item) => isRouteActive(pathname, item.href));
  const activeIndex = primaryIndex >= 0 ? primaryIndex : moreActive ? 4 : -1;

  // 路由切换时自动收起浮层
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  // 点击 Dock 外部自动收起浮层
  useEffect(() => {
    if (!moreOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [moreOpen]);

  return (
    <div
      ref={rootRef}
      className="mobile-glass-dock-shell pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 md:hidden print:hidden"
    >
      <div className="relative mx-auto max-w-[368px]">
        {/* 「更多」拟态玻璃浮层菜单 */}
        {moreOpen && (
          <div
            role="menu"
            aria-label="更多专栏导航"
            className="mobile-glass-popover soft-reveal pointer-events-auto absolute right-0 bottom-full mb-2.5 w-[212px] p-1.5 backdrop-blur-md backdrop-saturate-200"
          >
            {MORE_ITEMS.map(({ href, label, desc, icon: Icon }) => {
              const active = isRouteActive(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors',
                    active
                      ? 'bg-[var(--c-accent-soft)]/85 text-[var(--c-accent)]'
                      : 'text-[var(--c-fg)] active:bg-[var(--c-bg)]',
                  )}
                >
                  <Icon size={16} strokeWidth={active ? 2.1 : 1.75} className="shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-xs leading-4', active ? 'font-semibold' : 'font-medium')}>
                      {label}
                    </span>
                    <span className="block text-xs leading-4 text-[var(--c-muted-fg)] opacity-85">
                      {desc}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        <nav
          aria-label="移动端主导航"
          className="mobile-glass-dock pointer-events-auto p-1.5 backdrop-blur-md backdrop-saturate-200 backdrop-brightness-105"
        >
          <div className="relative grid grid-cols-5 items-center">
            {activeIndex >= 0 && (
              <span
                aria-hidden
                className="mobile-dock-lens pointer-events-none absolute inset-y-0 left-0 w-1/5"
                style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
              />
            )}

            {PRIMARY_ITEMS.map(({ href, label, icon: Icon }, idx) => {
              const active = idx === primaryIndex;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'mobile-dock-item flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 py-1',
                    active && 'mobile-dock-item-active',
                  )}
                >
                  <Icon
                    size={18}
                    strokeWidth={active ? 2.15 : 1.7}
                    className="shrink-0"
                    aria-hidden
                  />
                  <span
                    className={cn(
                      'mobile-dock-label whitespace-nowrap',
                      active ? 'font-semibold' : 'font-medium',
                    )}
                  >
                    {label}
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              onClick={() => setMoreOpen((v) => !v)}
              className={cn(
                'mobile-dock-item flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 px-1 py-1',
                (moreActive || moreOpen) && 'mobile-dock-item-active',
              )}
            >
              <LayoutGrid
                size={18}
                strokeWidth={moreActive || moreOpen ? 2.15 : 1.7}
                className="shrink-0"
                aria-hidden
              />
              <span
                className={cn(
                  'mobile-dock-label whitespace-nowrap',
                  moreActive || moreOpen ? 'font-semibold' : 'font-medium',
                )}
              >
                更多
              </span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
