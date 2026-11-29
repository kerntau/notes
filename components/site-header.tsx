'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button, Drawer, Segmented, Tooltip } from 'antd';
import { Menu as MenuIcon, Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { useI18n } from '@/lib/i18n';
import { useUiSettings, type ThemeMode } from '@/lib/ui-settings';
import { withBase } from '@/lib/zsb/base-path';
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
    <header className="sticky top-0 z-50 border-b border-[var(--c-border)] bg-[var(--c-card)]/96 backdrop-blur-md">
      <div className="w-wide flex h-[var(--header-h)] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4 lg:gap-7">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src={withBase('/logo.svg')}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0"
            />
            <span className="flex items-baseline gap-1.5">
              <span className="text-md font-bold tracking-tight text-[var(--c-fg)]">
                {t('湖北专升本', 'Hubei ZSB')}
              </span>
              <span className="tnum text-xs font-semibold text-[var(--c-accent)]">
                2027
              </span>
            </span>
          </Link>

          <nav className="hidden h-[var(--header-h)] items-center gap-0.5 md:flex" aria-label={t('主导航', 'Primary navigation')}>
            {NAV.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-full items-center whitespace-nowrap px-2.5 text-sm transition-[color] duration-150 lg:px-3.5',
                    active
                      ? 'font-semibold text-[var(--c-accent)] after:absolute after:right-2.5 after:bottom-0 after:left-2.5 after:h-[2.5px] after:rounded-full after:bg-[var(--c-accent)] lg:after:right-3.5 lg:after:left-3.5'
                      : 'text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {isEn ? link.en : link.zh}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <div className="inline-flex h-8 items-center rounded-full border border-[var(--c-border-strong)]/70 bg-[var(--c-bg)] p-0.5">
            <Tooltip title={isEn ? '切换至简体中文' : 'Switch to English'}>
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={isEn ? '切换至简体中文' : 'Switch to English'}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs transition-colors duration-150 hover:bg-[var(--c-card)] active:scale-95"
              >
                <span className={cn(!isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>中</span>
                <span className="text-[var(--c-border-strong)]" aria-hidden>/</span>
                <span className={cn('font-mono', isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>EN</span>
              </button>
            </Tooltip>

            <span className="mx-0.5 h-3.5 w-px bg-[var(--c-border-strong)]/70" aria-hidden />

            <Tooltip title={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}>
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-all duration-150 hover:bg-[var(--c-card)] active:scale-95"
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
            <SponsorTrigger label={t('赞赏支持', 'Support')} size="small" variant="header" />
          </span>
          <Link href="/eligible" className="hidden xl:inline-flex">
            <Button type="primary" ghost size="small">
              {t('专科专业核对入口', 'Check Eligibility')}
            </Button>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 md:hidden">
          <div className="inline-flex h-8 items-center rounded-full border border-[var(--c-border-strong)]/70 bg-[var(--c-bg)] p-0.5">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={isEn ? '切换至简体中文' : 'Switch to English'}
              className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-full px-2 text-xs transition-colors active:bg-[var(--c-card)]"
            >
              <span className={cn(!isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>中</span>
              <span className="text-[var(--c-border-strong)]" aria-hidden>/</span>
              <span className={cn('font-mono', isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>EN</span>
            </button>
            <span className="h-3.5 w-px bg-[var(--c-border-strong)]/70" aria-hidden />
            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors active:bg-[var(--c-card)]"
            >
              {isDark ? (
                <Sun size={14} strokeWidth={2} className="text-[var(--c-amber)]" aria-hidden />
              ) : (
                <Moon size={14} strokeWidth={1.9} className="text-[var(--c-fg-sub)]" aria-hidden />
              )}
            </button>
          </div>
          <Button
            type="text"
            aria-label={t('打开导航菜单', 'Open navigation menu')}
            icon={<MenuIcon size={19} strokeWidth={1.85} aria-hidden />}
            onClick={() => setOpen(true)}
            className="flex h-9 w-9 items-center justify-center"
          />
        </div>
      </div>

      <Drawer
        title={
          <span className="flex items-center gap-2">
            <img src={withBase('/logo.svg')} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0" />
            <span className="text-sm font-bold text-[var(--c-fg)]">{t('2027 湖北专升本', '2027 Hubei ZSB')}</span>
          </span>
        }
        placement="right"
        size={288}
        styles={{ wrapper: { maxWidth: '86vw' } }}
        open={open}
        onClose={() => setOpen(false)}
      >
        <div className="flex h-full flex-col justify-between gap-6 pb-[env(safe-area-inset-bottom)]">
          <div className="space-y-5">
            <nav className="flex flex-col gap-1" aria-label={t('移动端导航', 'Mobile navigation')}>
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
                    {isEn ? link.en : link.zh}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-3 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
              <p className="text-xs font-semibold text-[var(--c-muted-fg)]">
                {t('外观与语言', 'Display & Language')}
              </p>

              <div className="space-y-1.5">
                <span className="text-xs text-[var(--c-fg-sub)]">{t('色彩主题', 'Theme')}</span>
                <Segmented<ThemeMode>
                  block
                  size="small"
                  value={themeMode}
                  onChange={setThemeMode}
                  options={[
                    { value: 'light', label: <span className="inline-flex items-center gap-1"><Sun size={12} aria-hidden />{t('浅色', 'Light')}</span> },
                    { value: 'dark', label: <span className="inline-flex items-center gap-1"><Moon size={12} aria-hidden />{t('暗色', 'Dark')}</span> },
                    { value: 'system', label: <span className="inline-flex items-center gap-1"><Monitor size={12} aria-hidden />{t('自动', 'Auto')}</span> },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-[var(--c-fg-sub)]">{t('界面语言', 'Language')}</span>
                <Segmented<'zh' | 'en'>
                  block
                  size="small"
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

          <div className="space-y-2.5 border-t border-[var(--c-border)] pt-4">
            <Link href="/eligible" onClick={() => setOpen(false)} className="block">
              <Button type="primary" block size="large">
                {t('专科专业核对入口', 'Check Major Eligibility')}
              </Button>
            </Link>
            <SponsorTrigger label={t('开源免费 · 赞赏支持', 'Open Source · Support')} size="middle" block />
          </div>
        </div>
      </Drawer>
    </header>
  );
}
