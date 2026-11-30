'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button, Drawer, Segmented, Tooltip } from 'antd';
import { BookOpen, Menu as MenuIcon, Monitor, Moon, Sun } from 'lucide-react';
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
                {t('湖北专升本招考实录', 'Hubei ZSB')}
              </span>
              <span className="tnum hidden text-xs font-semibold text-[var(--c-accent)] min-[360px]:inline">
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
                      ? 'font-semibold text-[var(--c-accent)] after:absolute after:right-2.5 after:bottom-0 after:left-2.5 after:h-[2px] after:rounded-full after:bg-[var(--c-accent)] lg:after:right-3.5 lg:after:left-3.5'
                      : 'text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {isEn ? link.en : link.zh}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 桌面端工具区：统一轻量胶囊形态，移除与主导航重复的核对入口 */}
        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
          <div className="inline-flex h-8 items-center rounded-md border border-[var(--c-border-strong)]/80 bg-[var(--c-bg)] p-0.5">
            <Tooltip title={isEn ? '切换至简体中文' : 'Switch to English'}>
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={isEn ? '切换至简体中文' : 'Switch to English'}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-sm px-2 text-xs transition-colors duration-150 hover:bg-[var(--c-card)] active:scale-95"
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
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-sm transition-colors duration-150 hover:bg-[var(--c-card)] active:scale-95"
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
            <SponsorTrigger label={t('赞赏支持', 'Support')} variant="header" />
          </span>
        </div>

        {/* 移动端工具区：高频切换 + 更多抽屉（承载底栏未覆盖的专业库与系统偏好） */}
        <div className="flex items-center gap-1.5 md:hidden">
          <div className="inline-flex h-9 items-center rounded-md border border-[var(--c-border-strong)]/80 bg-[var(--c-bg)] p-0.5">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={isEn ? '切换至简体中文' : 'Switch to English'}
              className="inline-flex h-8 cursor-pointer items-center gap-0.5 rounded-sm px-2 text-xs transition-colors active:bg-[var(--c-card)]"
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
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm transition-colors active:bg-[var(--c-card)]"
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
            aria-label={t('打开更多菜单', 'Open more menu')}
            icon={<MenuIcon size={19} strokeWidth={1.85} aria-hidden />}
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center"
          />
        </div>
      </div>

      <Drawer
        title={
          <span className="flex items-center gap-2">
            <img src={withBase('/logo.svg')} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0" />
            <span className="text-sm font-bold text-[var(--c-fg)]">{t('更多与偏好设置', 'More & Preferences')}</span>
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
            {/* 突出底部栏未直达的专业库，避免与底栏 5 项平铺重复 */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--c-muted-fg)]">
                {t('更多目录', 'Additional Catalog')}
              </p>
              <Link
                href="/majors"
                onClick={() => setOpen(false)}
                className={cn(
                  'flex min-h-[44px] items-center gap-2.5 rounded-md border px-3.5 text-sm transition-colors',
                  isActive(pathname, '/majors')
                    ? 'border-[var(--c-accent)]/40 bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                    : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg)] hover:border-[var(--c-border-strong)]',
                )}
              >
                <BookOpen size={15} strokeWidth={1.85} className="shrink-0" aria-hidden />
                <span className="flex-1">{t('本科专业库', 'Bachelor Majors Catalog')}</span>
              </Link>
            </div>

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

          <div className="space-y-2 border-t border-[var(--c-border)] pt-4">
            <SponsorTrigger label={t('公益开源 · 赞赏支持', 'Open Source · Support')} size="middle" block />
          </div>
        </div>
      </Drawer>
    </header>
  );
}
