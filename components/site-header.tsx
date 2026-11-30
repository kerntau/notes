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
    <header className="sticky top-0 z-50 border-b border-[var(--c-border)] bg-[var(--c-card)]">
      <div className="w-wide flex h-[var(--header-h)] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-7">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src={withBase('/logo.svg?v=5')}
              alt=""
              width={26}
              height={26}
              className="h-[26px] w-[26px] shrink-0"
            />
            <span className="flex min-w-0 items-baseline gap-1.5">
              <span className="truncate text-base font-semibold text-[var(--c-fg)] min-[400px]:text-md">
                {t('湖北专升本招考实录', 'Hubei ZSB')}
              </span>
              <span className="tnum hidden shrink-0 text-xs font-medium text-[var(--c-accent)] min-[420px]:inline">
                2027
              </span>
            </span>
          </Link>

          <nav className="hidden h-[var(--header-h)] items-center gap-1 md:flex" aria-label={t('主导航', 'Primary navigation')}>
            {NAV.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex h-full items-center whitespace-nowrap px-2.5 text-sm font-medium transition-colors duration-150 lg:px-3.5',
                    active
                      ? 'font-semibold text-[var(--c-fg)] after:absolute after:right-2.5 after:bottom-0 after:left-2.5 after:h-[2px] after:bg-[var(--c-accent)] lg:after:right-3.5 lg:after:left-3.5'
                      : 'text-[var(--c-fg-sub)] hover:text-[var(--c-fg)]',
                  )}
                >
                  {isEn ? link.en : link.zh}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 桌面端工具区：32px 高、4px 圆角、无缩放动画 */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <div className="inline-flex h-8 items-center rounded-md border border-[var(--c-border-strong)] bg-[var(--c-bg)] p-0.5">
            <Tooltip title={isEn ? '切换至简体中文' : 'Switch to English'}>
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

            <Tooltip title={isDark ? t('切换浅色模式', 'Switch to light mode') : t('切换暗色模式', 'Switch to dark mode')}>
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
            <SponsorTrigger label={t('赞赏支持', 'Support')} variant="header" />
          </span>
        </div>

        {/* 移动端工具区：语言与主题切换收入抽屉，确保 320–375px 品牌区零重叠且按钮满足 44px 触控 */}
        <div className="flex shrink-0 items-center md:hidden">
          <Button
            type="text"
            aria-label={t('打开更多菜单与偏好设置', 'Open menu and preferences')}
            icon={<MenuIcon size={20} strokeWidth={1.85} aria-hidden />}
            onClick={() => setOpen(true)}
            className="flex h-11 w-11 items-center justify-center"
          />
        </div>
      </div>

      <Drawer
        title={
          <span className="flex items-center gap-2">
            <img src={withBase('/logo.svg?v=5')} alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0" />
            <span className="text-base font-semibold text-[var(--c-fg)]">{t('更多与偏好设置', 'More & Preferences')}</span>
          </span>
        }
        placement="right"
        size={288}
        styles={{ wrapper: { maxWidth: '86vw' } }}
        open={open}
        onClose={() => setOpen(false)}
      >
        <div className="flex h-full flex-col justify-between gap-6 pb-[env(safe-area-inset-bottom)]">
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('更多目录', 'Additional Catalog')}
              </p>
              <Link
                href="/majors"
                onClick={() => setOpen(false)}
                className={cn(
                  'flex min-h-[44px] items-center gap-2.5 rounded-sm border px-3.5 text-sm font-medium transition-colors',
                  isActive(pathname, '/majors')
                    ? 'border-[var(--c-accent)] text-[var(--c-accent)]'
                    : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg)] hover:border-[var(--c-border-strong)]',
                )}
              >
                <BookOpen size={16} strokeWidth={1.85} className="shrink-0" aria-hidden />
                <span className="flex-1">{t('本科专业库', 'Bachelor Majors Catalog')}</span>
              </Link>
            </div>

            <div className="space-y-4 border-t border-[var(--c-border)] pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('外观与语言', 'Display & Language')}
              </p>

              <div className="space-y-2">
                <span className="block text-sm text-[var(--c-fg-sub)]">{t('色彩主题', 'Theme')}</span>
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

              <div className="space-y-2">
                <span className="block text-sm text-[var(--c-fg-sub)]">{t('界面语言', 'Language')}</span>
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
      </Drawer>
    </header>
  );
}
