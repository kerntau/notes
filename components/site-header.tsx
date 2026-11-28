'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@heroui/react';
import {
  BookOpen,
  Building2,
  Clock,
  FileCheck2,
  Menu as MenuIcon,
  TrendingUp,
  X,
} from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { withBase } from '@/lib/zsb/base-path';

const NAV = [
  { href: '/', label: '首页', icon: Clock },
  { href: '/eligible', label: '查可报', icon: FileCheck2 },
  { href: '/schools', label: '院校库', icon: Building2 },
  { href: '/majors', label: '专业库', icon: BookOpen },
  { href: '/trends', label: '政策与趋势', icon: TrendingUp },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--c-border)] bg-[var(--c-card)]/95 backdrop-blur-md">
      <div className="w-wide flex h-[var(--header-h)] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="group flex items-center gap-2.5">
          <img
            src={withBase('/logo.svg')}
            alt="2027 湖北专升本"
            width={30}
            height={30}
            className="h-[30px] w-[30px] shrink-0 transition-transform duration-150 group-hover:scale-[1.04]"
          />
          <span className="flex items-center gap-1.5">
            <span className="rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 font-mono text-xs font-bold tracking-tight text-[var(--c-accent)]">
              2027
            </span>
            <span className="text-md font-bold tracking-tight text-[var(--c-fg)]">
              湖北专升本
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="主导航">
          {NAV.map((link) => {
            const active = isActive(pathname, link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-[background-color,color] duration-150',
                  active
                    ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                    : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]',
                )}
              >
                <Icon
                  size={14}
                  strokeWidth={active ? 2 : 1.7}
                  className={active ? 'text-[var(--c-accent)]' : 'text-[var(--c-muted-fg)]'}
                  aria-hidden
                />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="md:hidden">
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={open ? '关闭菜单' : '打开菜单'}
            onPress={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} strokeWidth={1.75} /> : <MenuIcon size={18} strokeWidth={1.75} />}
          </Button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-[var(--c-border)] bg-[var(--c-card)] px-5 py-3 md:hidden" aria-label="移动端导航">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV.map((link) => {
              const active = isActive(pathname, link.href);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-sm',
                    active ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]' : 'text-[var(--c-fg-sub)]',
                  )}
                >
                  <Icon size={14} strokeWidth={1.75} aria-hidden />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
