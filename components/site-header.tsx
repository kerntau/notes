'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { SideSheet, Tooltip } from '@douyinfe/semi-ui';
import { BookOpen, ChevronRight, Menu as MenuIcon, Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { Segmented } from '@/components/ui/segmented';
import { useI18n } from '@/lib/i18n';
import { useUiSettings, type ThemeMode } from '@/lib/ui-settings';
import { withBase } from '@/lib/zsb/base-path';
import { PromoDrawerCard, PromoHeaderTrigger } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

const NAV = [
  { href: '/', zh: '首页', en: 'Home' },
  { href: '/eligible', zh: '查可报', en: 'Eligibility' },
  { href: '/analysis', zh: '择校分析', en: 'Analysis' },
  { href: '/schools', zh: '院校库', en: 'Schools' },
  { href: '/majors', zh: '专业库', en: 'Majors' },
  { href: '/trends', zh: '政策与趋势', en: 'Trends & Policy' },
];

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { themeMode, isDark, setThemeMode, toggleTheme, locale, setLocale, toggleLocale } = useUiSettings();
  const { t, isEn } = useI18n();

  const handleThemeToggle = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--c-border)] bg-[var(--c-card-glass)] backdrop-blur-md">
      <div className="w-wide flex h-[var(--header-h)] items-center justify-between gap-2 px-3.5 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-7">
          <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={withBase('/logo.svg?v=5')}
              alt=""
              width={26}
              height={26}
              className="h-6 w-6 shrink-0 rounded-sm sm:h-[26px] sm:w-[26px]"
            />
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-base font-bold text-[var(--c-fg)] md:text-sm lg:text-md">
                {t('湖北专升本招考实录', 'Hubei ZSB')}
              </span>
              <span className="tnum hidden shrink-0 rounded-sm bg-[var(--c-accent-soft)] px-1.5 py-0.5 text-xs font-semibold leading-none text-[var(--c-accent)] min-[440px]:inline-flex md:hidden lg:inline-flex">
                2027
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label={t('主导航', 'Primary navigation')}>
            {NAV.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-8 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors duration-150 lg:px-3.5 lg:text-sm',
                    active
                      ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                      : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {isEn ? link.en : link.zh}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 桌面端工具区：Semi Filled 柔灰胶囊控件，统一 32px 齐平 */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <div className="inline-flex h-8 items-center rounded-md bg-[var(--c-surface)] p-0.5">
            <Tooltip content={isEn ? '切换至简体中文' : 'Switch to English'}>
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={isEn ? '切换至简体中文' : 'Switch to English'}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-sm px-2 text-xs font-medium transition-colors hover:bg-[var(--c-card)]"
              >
                <span className={cn(!isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>中</span>
                <span className="text-[var(--c-border-strong)]" aria-hidden>/</span>
                <span className={cn(isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>EN</span>
              </button>
            </Tooltip>

            <span className="mx-0.5 h-3.5 w-px bg-[var(--c-border-strong)]" aria-hidden />

            <Tooltip content={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}>
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm transition-colors hover:bg-[var(--c-card)]"
              >
                {isDark ? (
                  <Sun size={14} strokeWidth={2} className="text-[var(--c-amber)]" aria-hidden />
                ) : (
                  <Moon size={14} strokeWidth={1.9} className="text-[var(--c-fg-sub)]" aria-hidden />
                )}
              </button>
            </Tooltip>
          </div>

          <span className="hidden lg:inline-flex">
            <PromoHeaderTrigger />
          </span>

          <span className="hidden xl:inline-flex">
            <SponsorTrigger label={t('赞赏支持', 'Support')} variant="header" />
          </span>
        </div>

        {/* 移动端工具区 */}
        <div className="flex shrink-0 items-center gap-1 md:hidden">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={isEn ? '切换至简体中文' : 'Switch to English'}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md px-2 text-xs font-semibold text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-surface)]"
          >
            {isEn ? '中' : 'EN'}
          </button>

          <button
            type="button"
            onClick={handleThemeToggle}
            aria-label={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-surface)]"
          >
            {isDark ? (
              <Sun size={18} strokeWidth={2} className="text-[var(--c-amber)]" aria-hidden />
            ) : (
              <Moon size={18} strokeWidth={1.85} aria-hidden />
            )}
          </button>

          <button
            type="button"
            aria-label={t('打开更多菜单与偏好设置', 'Open menu and preferences')}
            onClick={() => setOpen(true)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg)] transition-colors active:bg-[var(--c-surface)]"
          >
            <MenuIcon size={20} strokeWidth={1.85} aria-hidden />
          </button>
        </div>
      </div>

      <SideSheet
        title={
          <span className="flex items-center gap-2">
            <img src={withBase('/logo.svg?v=5')} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0 rounded-sm" />
            <span className="text-base font-semibold text-[var(--c-fg)]">{t('导航与偏好设置', 'Navigation & Preferences')}</span>
          </span>
        }
        placement="right"
        width="min(320px, 88vw)"
        visible={open}
        onCancel={() => setOpen(false)}
      >
        <div className="flex h-full flex-col justify-between gap-5 pb-[env(safe-area-inset-bottom)]">
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('更多目录', 'Additional Catalog')}
              </p>
              <Link
                href="/majors"
                onClick={() => setOpen(false)}
                className={cn(
                  'flex min-h-[44px] items-center gap-2.5 rounded-md px-3.5 text-sm font-medium transition-colors',
                  isActive(pathname, '/majors')
                    ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                    : 'bg-[var(--c-surface)] text-[var(--c-fg)] hover:bg-[var(--c-muted)]',
                )}
              >
                <BookOpen size={16} strokeWidth={1.85} className="shrink-0" aria-hidden />
                <span className="flex-1">{t('本科招生专业库（203 个）', 'Bachelor Majors Catalog (203)')}</span>
                <ChevronRight size={15} strokeWidth={1.85} className="shrink-0 opacity-60" aria-hidden />
              </Link>
            </div>

            <div className="space-y-2 border-t border-[var(--c-border)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('自编备考资料', 'Curated Study Pack')}
              </p>
              <PromoDrawerCard onOpen={() => setOpen(false)} />
            </div>

            <div className="space-y-3.5 border-t border-[var(--c-border)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('外观与语言', 'Display & Language')}
              </p>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--c-fg-sub)]">{t('色彩主题', 'Theme')}</span>
                <Segmented<ThemeMode>
                  block
                  value={themeMode}
                  onChange={setThemeMode}
                  options={[
                    { value: 'light', label: <span className="inline-flex items-center gap-1"><Sun size={13} aria-hidden />{t('浅色', 'Light')}</span> },
                    { value: 'dark', label: <span className="inline-flex items-center gap-1"><Moon size={13} aria-hidden />{t('暗色', 'Dark')}</span> },
                    { value: 'system', label: <span className="inline-flex items-center gap-1"><Monitor size={13} aria-hidden />{t('自动', 'Auto')}</span> },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--c-fg-sub)]">{t('界面语言', 'Language')}</span>
                <Segmented<'zh' | 'en'>
                  block
                  value={locale}
                  onChange={setLocale}
                  options={[
                    { value: 'zh', label: '简体中文' },
                    { value: 'en', label: 'English' },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--c-border)] pt-4">
            <SponsorTrigger label={t('公益开源 / 赞赏支持', 'Open Source / Support')} size="middle" block />
          </div>
        </div>
      </SideSheet>
    </header>
  );
}
