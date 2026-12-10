'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button, Drawer } from 'antd';
import { Menu as MenuIcon } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { withBase } from '@/lib/zsb/base-path';
import { PromoDrawerCard, PromoHeaderTrigger } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

const NAV = [
  { href: '/', label: '首页' },
  { href: '/eligible', label: '查可报' },
  { href: '/analysis', label: '择校分析' },
  { href: '/schools', label: '院校库' },
  { href: '/majors', label: '专业库' },
  { href: '/trends', label: '政策与趋势' },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--c-border)] bg-[var(--c-card)]/96 backdrop-blur-md">
      <div className="w-wide flex h-[var(--header-h)] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 lg:gap-7">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <img
              src={withBase('/logo.svg?v=8')}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0"
            />
            <span className="flex items-baseline gap-1.5">
              <span className="text-md font-bold tracking-tight text-[var(--c-fg)]">
                湖北专升本实录
              </span>
              <span className="tnum text-xs font-semibold text-[var(--c-accent)]">
                2027
              </span>
            </span>
          </Link>

          <nav className="hidden h-[var(--header-h)] items-center gap-0.5 md:flex lg:gap-1" aria-label="主导航">
            {NAV.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-full shrink-0 items-center whitespace-nowrap px-2.5 text-sm transition-[color] duration-150 lg:px-3.5',
                    active
                      ? 'font-semibold text-[var(--c-accent)] after:absolute after:right-2.5 after:bottom-0 after:left-2.5 after:h-[2.5px] after:rounded-full after:bg-[var(--c-accent)] lg:after:right-3.5 lg:after:left-3.5'
                      : 'text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
          <PromoHeaderTrigger />
          <SponsorTrigger label="赞赏支持" size="small" variant="header" />
          <Link href="/eligible" className="hidden xl:inline-flex">
            <Button type="primary" ghost size="small">
              专科专业核对入口
            </Button>
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link href="/eligible">
            <Button type="primary" ghost size="small">
              查可报
            </Button>
          </Link>
          <Button
            type="text"
            aria-label="打开导航菜单"
            icon={<MenuIcon size={19} strokeWidth={1.8} />}
            onClick={() => setOpen(true)}
            className="flex h-9 w-9 items-center justify-center"
          />
        </div>
      </div>

      <Drawer
        title={
          <span className="flex items-center gap-2">
            <img src={withBase('/logo.svg?v=8')} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0" />
            <span className="text-sm font-bold text-[var(--c-fg)]">2027 湖北专升本招考实录</span>
          </span>
        }
        placement="right"
        size={272}
        open={open}
        onClose={() => setOpen(false)}
      >
        <div className="flex h-full flex-col justify-between gap-6 pb-[env(safe-area-inset-bottom)]">
          <nav className="flex flex-col gap-1" aria-label="移动端导航">
            {NAV.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex min-h-[44px] items-center rounded-md px-3.5 text-sm transition-colors',
                    active
                      ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                      : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-bg)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="space-y-2.5 border-t border-[var(--c-border)] pt-4">
            <PromoDrawerCard onOpen={() => setOpen(false)} />
            <Link href="/eligible" onClick={() => setOpen(false)} className="block">
              <Button type="primary" block size="large">
                专科专业核对入口
              </Button>
            </Link>
            <SponsorTrigger label="开源免费 · 赞赏支持" size="middle" block />
          </div>
        </div>
      </Drawer>
    </header>
  );
}
