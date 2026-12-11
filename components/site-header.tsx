'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Compass, GraduationCap } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { withBase } from '@/lib/zsb/base-path';
import { useZsbPrefs } from '@/lib/zsb/store';
import { PromoHeaderTrigger, openPromoModal } from './promo-modal';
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
  const { ready, prefs } = useZsbPrefs();

  const activeJunior = ready && prefs.juniorMajor.trim().length >= 2 ? prefs.juniorMajor.trim() : '';

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--c-border)] bg-[var(--c-card)]/90 backdrop-blur-md">
      <div className="w-wide flex h-[var(--header-h)] items-center gap-2 px-3.5 sm:gap-4 sm:px-6">
        {/* 左：极简品牌标识 */}
        <Link href="/" className="group flex shrink-0 items-center gap-2 whitespace-nowrap">
          <img
            src={withBase('/logo.svg?v=8')}
            alt=""
            width={26}
            height={26}
            className="h-[26px] w-[26px] shrink-0 rounded-md transition-transform duration-150 group-hover:scale-105"
          />
          <span className="flex items-baseline gap-1.5">
            <span className="text-base font-bold tracking-tight text-[var(--c-fg)] sm:text-md">
              湖北专升本实录
            </span>
            <span className="tnum hidden font-mono text-xs font-medium text-[var(--c-muted-fg)] min-[380px]:inline">
              2027
            </span>
          </span>
        </Link>

        {/* 中左：无外框、无横线的克制编辑级主导航 */}
        <nav aria-label="主导航" className="ml-3 hidden items-center gap-0.5 md:flex lg:ml-6 lg:gap-1">
          {NAV.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-8 shrink-0 items-center whitespace-nowrap rounded-md px-2.5 text-sm transition-colors duration-150 lg:px-3',
                  active
                    ? 'bg-[var(--c-accent-soft)]/75 font-semibold text-[var(--c-accent)]'
                    : 'font-medium text-[var(--c-fg-sub)] hover:bg-[var(--c-bg)] hover:text-[var(--c-fg)]',
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* 右：资料、赞赏与动态专科联动状态 */}
        <div className="ml-auto hidden shrink-0 items-center gap-1 md:flex">
          <PromoHeaderTrigger />
          <SponsorTrigger label="赞赏" size="small" variant="header" />
          <span aria-hidden className="mx-1 hidden h-3.5 w-px bg-[var(--c-border-strong)] xl:inline-block" />
          <Link
            href="/eligible"
            title={activeJunior ? `当前联动专科：${activeJunior}（点击切换）` : '选择你的专科专业，全站联动可报院校'}
            className={cn(
              'hidden h-7 max-w-[156px] items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 xl:inline-flex',
              activeJunior
                ? 'border-[var(--c-accent)]/25 bg-[var(--c-accent-soft)] text-[var(--c-accent)] hover:border-[var(--c-accent)]/50'
                : 'border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg-sub)] hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]',
            )}
          >
            {activeJunior ? (
              <>
                <GraduationCap size={13} strokeWidth={2} className="shrink-0" aria-hidden />
                <span className="truncate">{activeJunior}</span>
              </>
            ) : (
              <>
                <Compass size={13} strokeWidth={1.9} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
                <span className="whitespace-nowrap">定位我的专科</span>
              </>
            )}
          </Link>
        </div>

        {/* 移动端右侧轻操作：主导航位于底部拟态玻璃 Dock */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => openPromoModal('preview')}
            aria-label="查看 C 语言自编资料"
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-2 text-xs font-medium text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-surface)]"
          >
            <BookOpen size={13} strokeWidth={1.9} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span>资料</span>
          </button>
          <Link
            href="/eligible"
            title={activeJunior ? `当前联动专科：${activeJunior}` : '定位我的专科专业'}
            className={cn(
              'inline-flex h-7 max-w-[112px] items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors',
              activeJunior
                ? 'border-[var(--c-accent)]/25 bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                : 'border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg-sub)]',
            )}
          >
            <GraduationCap size={13} strokeWidth={2} className="shrink-0 text-[var(--c-accent)]" aria-hidden />
            <span className="truncate">{activeJunior || '选专科'}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
