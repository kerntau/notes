'use client';

// 移动端固定底部 5 栏导航栏：单手直达高频入口，适配 safe-area-inset-bottom 安全区与中英双语。

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Building2, Compass, Home, SearchCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/components/ui/cn';

const TABS = [
  { href: '/', zh: '首页', en: 'Home', Icon: Home },
  { href: '/eligible', zh: '查可报', en: 'Eligibility', Icon: SearchCheck },
  { href: '/analysis', zh: '择校', en: 'Analysis', Icon: Compass },
  { href: '/schools', zh: '院校', en: 'Schools', Icon: Building2 },
  { href: '/trends', zh: '趋势', en: 'Trends', Icon: BarChart3 },
] as const;

function isTabActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileTabBar() {
  const pathname = usePathname();
  const { isEn, t } = useI18n();

  return (
    <nav
      aria-label={t('移动端底部导航', 'Mobile bottom navigation')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--c-border)] bg-[var(--c-card)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-5">
        {TABS.map(({ href, zh, en, Icon }) => {
          const active = isTabActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 transition-colors',
                active ? 'text-[var(--c-accent)]' : 'text-[var(--c-muted-fg)] active:text-[var(--c-fg)]',
              )}
            >
              {active && (
                <span
                  aria-hidden
                  className="absolute top-0 h-[2px] w-7 rounded-full bg-[var(--c-accent)]"
                />
              )}
              <Icon size={18} strokeWidth={active ? 2.15 : 1.75} aria-hidden />
              <span className={cn('max-w-full truncate px-0.5 text-xs leading-tight tracking-tight', active ? 'font-semibold' : 'font-medium')}>
                {isEn ? en : zh}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
