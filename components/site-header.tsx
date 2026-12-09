'use client';

// 极简一体化吸顶顶栏（60px）：
// 合并旧版三层 165px 门户页头，去掉手写波浪远山与重复搜索框；
// 桌面端：左品牌标 + 中纯文字 6 频道主导航 + 右 ⌘K 全局检索与轻量显示控制；
// 移动端：56px 紧凑顶栏 + 侧滑抽屉，与底部 MobileTabBar 协同。

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  BookOpen,
  Building2,
  ChevronRight,
  Compass,
  FileSearch,
  Home,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Search,
  Sun,
  TrendingUp,
  Type,
} from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { openCommandPalette } from '@/components/ui/command-palette';
import { Drawer } from '@/components/ui/dialog';
import { Segmented } from '@/components/ui/segmented';
import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { useUiSettings, type ThemeMode } from '@/lib/ui-settings';
import { withBase } from '@/lib/zsb/base-path';
import { Countdown } from './countdown';
import { PromoDrawerCard, PromoHeaderTrigger } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

const NAV = [
  { href: '/', zh: '首页', en: 'Home', Icon: Home },
  { href: '/eligible', zh: '查可报', en: 'Eligibility', Icon: FileSearch },
  { href: '/analysis', zh: '择校分析', en: 'Analysis', Icon: Compass },
  { href: '/schools', zh: '院校库', en: 'Schools', Icon: Building2 },
  { href: '/majors', zh: '专业库', en: 'Majors', Icon: BookOpen },
  { href: '/trends', zh: '政策趋势', en: 'Trends', Icon: TrendingUp },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function BrandLogo() {
  return (
    <img
      src={withBase('/logo.svg?v=7')}
      alt=""
      width={28}
      height={28}
      className="h-7 w-7 shrink-0 select-none"
    />
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    themeMode,
    isDark,
    elderMode,
    setThemeMode,
    toggleTheme,
    locale,
    setLocale,
    toggleLocale,
    setElderMode,
    toggleElderMode,
  } = useUiSettings();
  const { t, isEn } = useI18n();

  const handleThemeToggle = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const themeAriaLabel = isDark
    ? t('切换浅色模式', 'Switch to light mode')
    : t('切换暗色模式', 'Switch to dark mode');
  const localeAriaLabel = isEn ? '切换至简体中文' : 'Switch to English';
  const elderAriaLabel = elderMode
    ? t('关闭长辈大字模式', 'Disable large text mode')
    : t('开启长辈大字模式', 'Enable large text mode');

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--c-border)] bg-[var(--c-card-glass)] backdrop-blur-md">
        <div className="w-wide px-page flex h-14 items-center justify-between gap-3 md:h-[var(--header-h)]">
          {/* 左侧：克制品牌标识 + 桌面端主频道导航（768px 紧凑防与右侧按钮重叠） */}
          <div className="flex min-w-0 items-center gap-3 lg:gap-7">
            <Link href="/" className="group flex shrink-0 items-center gap-2">
              <BrandLogo />
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold tracking-tight text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)] lg:text-base">
                  {t('湖北专升本实录', 'Hubei ZSB')}
                </span>
                <span className="tnum hidden font-mono text-xs font-medium text-[var(--c-muted-fg)] lg:inline">
                  2027
                </span>
              </div>
            </Link>

            <nav
              aria-label={t('主导航', 'Primary navigation')}
              className="hidden items-center gap-0.5 md:flex lg:gap-1"
            >
              {NAV.map(({ href, zh, en }) => {
                const active = isActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex h-8 items-center whitespace-nowrap rounded-md px-2 text-xs transition-colors lg:px-3 lg:text-sm',
                      active
                        ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-navy)] dark:text-[var(--c-accent)]'
                        : 'font-medium text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)]/75 hover:text-[var(--c-fg)]',
                    )}
                  >
                    <span>{isEn ? en : zh}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* 右侧：桌面端轻量检索 + 显示控件（倒计时已移至首页 Hero 主视觉区） */}
          <div className="hidden shrink-0 items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() => openCommandPalette()}
              aria-label={t('打开全站快速检索', 'Open quick search')}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-bg)] px-2.5 text-xs text-[var(--c-muted-fg)] transition-colors hover:border-[var(--c-navy)]/40 hover:text-[var(--c-fg)] lg:w-44"
            >
              <Search size={13} strokeWidth={2} className="shrink-0" aria-hidden />
              <span className="hidden truncate lg:inline">{t('搜索专业、院校…', 'Search…')}</span>
            </button>

            <Tooltip side="bottom" content={elderAriaLabel}>
              <button
                type="button"
                onClick={toggleElderMode}
                aria-pressed={elderMode}
                aria-label={elderAriaLabel}
                className={cn(
                  'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md transition-colors',
                  elderMode
                    ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                    : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
                )}
              >
                <Type size={15} strokeWidth={2} aria-hidden />
              </button>
            </Tooltip>

            <Tooltip side="bottom" content={localeAriaLabel}>
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={localeAriaLabel}
                className="inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md px-1.5 text-xs font-semibold text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
              >
                {isEn ? '中' : 'EN'}
              </button>
            </Tooltip>

            <Tooltip side="bottom" content={themeAriaLabel}>
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={themeAriaLabel}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
              >
                {isDark ? (
                  <Sun size={15} strokeWidth={2} className="text-[var(--c-gold)]" aria-hidden />
                ) : (
                  <Moon size={15} strokeWidth={1.9} aria-hidden />
                )}
              </button>
            </Tooltip>

            <div className="hidden 2xl:block">
              <PromoHeaderTrigger variant="utility" />
            </div>
          </div>

          {/* 移动端右侧紧凑操作 */}
          <div className="flex shrink-0 items-center gap-1 md:hidden">
            <button
              type="button"
              aria-label={t('打开全局检索', 'Open global search')}
              onClick={() => openCommandPalette()}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-surface)]"
            >
              <Search size={18} strokeWidth={2} aria-hidden />
            </button>
            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label={themeAriaLabel}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-surface)]"
            >
              {isDark ? (
                <Sun size={17} strokeWidth={2} className="text-[var(--c-gold)]" aria-hidden />
              ) : (
                <Moon size={17} strokeWidth={1.9} aria-hidden />
              )}
            </button>
            <button
              type="button"
              aria-label={t('打开更多菜单与偏好设置', 'Open menu and preferences')}
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg)] transition-colors active:bg-[var(--c-surface)]"
            >
              <MenuIcon size={19} strokeWidth={1.9} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {/* 移动端侧滑抽屉 */}
      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        placement="right"
        width="min(320px, 88vw)"
        title={
          <span className="flex items-center gap-2.5">
            <BrandLogo />
            <span className="text-base font-semibold text-[var(--c-fg)]">
              {t('导航与偏好设置', 'Navigation & Preferences')}
            </span>
          </span>
        }
      >
        <div className="flex h-full flex-col justify-between gap-5 pb-[env(safe-area-inset-bottom)]">
          <div className="space-y-5">
            <div className="rounded-md bg-[var(--c-bg)] px-3 py-2">
              <Countdown />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('全站频道', 'Site Channels')}
              </p>
              <div className="space-y-1">
                {NAV.map(({ href, zh, en, Icon }) => {
                  const active = isActive(pathname, href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        'flex min-h-[40px] items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors',
                        active
                          ? 'bg-[var(--c-navy)] text-white dark:bg-[var(--c-accent)]'
                          : 'text-[var(--c-fg)] hover:bg-[var(--c-surface)]',
                      )}
                    >
                      <Icon size={15} strokeWidth={1.9} className="shrink-0" aria-hidden />
                      <span className="flex-1">{isEn ? en : zh}</span>
                      <ChevronRight size={14} strokeWidth={1.9} className="shrink-0 opacity-60" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[var(--c-border)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('自编备考资料', 'Curated Study Pack')}
              </p>
              <PromoDrawerCard onOpen={() => setDrawerOpen(false)} />
            </div>

            <div className="space-y-3.5 border-t border-[var(--c-border)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('外观与关怀设置', 'Display & Accessibility')}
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
                <span className="block text-xs font-medium text-[var(--c-fg-sub)]">{t('字号关怀', 'Text Size')}</span>
                <Segmented<'standard' | 'elder'>
                  block
                  value={elderMode ? 'elder' : 'standard'}
                  onChange={(v) => setElderMode(v === 'elder')}
                  options={[
                    { value: 'standard', label: t('标准字号', 'Standard') },
                    { value: 'elder', label: t('长辈大字', 'Large Text') },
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

          <div className="border-t border-[var(--c-border)] pt-4">
            <SponsorTrigger label={t('公益开源 / 赞赏支持', 'Open Source / Support')} size="middle" block />
          </div>
        </div>
      </Drawer>
    </>
  );
}
