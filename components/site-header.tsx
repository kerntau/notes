'use client';

// 三段式现代湖北教育政务页头：
// 1. 顶部浅灰实用信息条（实时日期 + 2027 统考倒计时 + 长辈大字模式 / 中EN / 暗色 / ⌘K / 赞赏 / C语言资料）
// 2. 淡雅荆楚烟岚山峦水墨通栏报头（高清矢量远山 SVG + 蓝金书卷学术徽章 + 暖金按钮全局检索框）
// 3. 深藏青吸顶通栏 6 频道图标主导航（激活项深藏青底 + 2.5px 暖金底条） + 移动端优雅紧凑适配与侧滑抽屉

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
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
  X,
} from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { openCommandPalette } from '@/components/ui/command-palette';
import { Drawer } from '@/components/ui/dialog';
import { SearchResultsPanel } from '@/components/ui/search-results-panel';
import { Segmented } from '@/components/ui/segmented';
import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import { useUiSettings, type ThemeMode } from '@/lib/ui-settings';
import { withBase } from '@/lib/zsb/base-path';
import {
  clearRecentSearches,
  getRecentSearches,
  loadGlobalSearchIndex,
  pushRecentSearch,
  runGlobalSearch,
  type GlobalSearchIndex,
  type SearchHit,
  type SearchScope,
} from '@/lib/zsb/global-search';
import { useZsbPrefs } from '@/lib/zsb/store';
import { Countdown } from './countdown';
import { PromoDrawerCard, PromoHeaderTrigger } from './promo-modal';
import { SponsorTrigger } from './sponsor-modal';

const NAV = [
  { href: '/', zh: '首页', en: 'Home', Icon: Home },
  { href: '/eligible', zh: '专业查可报', en: 'Eligibility', Icon: FileSearch },
  { href: '/analysis', zh: '择校分析', en: 'Analysis', Icon: Compass },
  { href: '/schools', zh: '招生院校库', en: 'Schools', Icon: Building2 },
  { href: '/majors', zh: '本科专业库', en: 'Majors', Icon: BookOpen },
  { href: '/trends', zh: '政策与趋势', en: 'Trends & Policy', Icon: TrendingUp },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const px = size === 'sm' ? 28 : 40;
  return (
    <img
      src={withBase('/logo.svg?v=6')}
      alt=""
      width={px}
      height={px}
      className={cn(
        'shrink-0 select-none',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9 sm:h-10 sm:w-10',
      )}
    />
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { setPrefs } = useZsbPrefs();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [searchIdx, setSearchIdx] = useState(0);
  const [searchIndex, setSearchIndex] = useState<GlobalSearchIndex | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchListboxId = useId();
  const navRef = useRef<HTMLElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || nav.scrollWidth <= nav.clientWidth + 2) return;
    const activeEl = nav.querySelector<HTMLElement>('[aria-current="page"]');
    activeEl?.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
  }, [pathname]);

  const ensureSearchReady = useCallback(() => {
    setRecentSearches(getRecentSearches());
    if (searchIndex) return;
    setSearchLoading(true);
    loadGlobalSearchIndex()
      .then((idx) => setSearchIndex(idx))
      .catch(() => {
        // 静默降级
      })
      .finally(() => setSearchLoading(false));
  }, [searchIndex]);

  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [searchOpen]);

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
  const { t, isEn, trSchool, trMajor, trJuniorMajor, trCity, trSchoolType } = useI18n();

  const { hits: searchHits, counts: searchCounts } = useMemo(
    () =>
      runGlobalSearch(searchIndex, searchInput, searchScope, {
        isEn,
        trSchool,
        trMajor,
        trJuniorMajor,
        trCity,
        trSchoolType,
      }),
    [searchIndex, searchInput, searchScope, isEn, trSchool, trMajor, trJuniorMajor, trCity, trSchoolType],
  );

  useEffect(() => {
    setSearchIdx(0);
  }, [searchInput, searchScope]);

  const handleThemeToggle = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  };

  const navigateSearchHit = (hit: SearchHit) => {
    setRecentSearches(pushRecentSearch(searchInput.trim() || hit.title));
    if (hit.juniorName) {
      setPrefs({ juniorMajor: hit.juniorName });
    }
    setSearchOpen(false);
    setSearchInput('');
    router.push(hit.href);
  };

  const navigateDirectEligible = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setRecentSearches(pushRecentSearch(cleaned));
    setPrefs({ juniorMajor: cleaned });
    setSearchOpen(false);
    setSearchInput('');
    router.push(`/eligible/?major=${encodeURIComponent(cleaned)}`);
  };

  const handleTopSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) {
      ensureSearchReady();
      setSearchOpen(true);
      searchInputRef.current?.focus();
      return;
    }
    const picked = searchHits[searchIdx] ?? searchHits[0];
    if (picked) {
      navigateSearchHit(picked);
      return;
    }
    navigateDirectEligible(q);
  };

  const themeAriaLabel = isDark
    ? t('切换浅色模式', 'Switch to light mode')
    : t('切换暗色模式', 'Switch to dark mode');
  const localeAriaLabel = isEn ? '切换至简体中文' : 'Switch to English';

  return (
    <>
      {/* 1. 顶部浅灰政务实用信息条 */}
      <div className="border-b border-[var(--c-border)] bg-[var(--c-surface)] text-xs text-[var(--c-fg-sub)]">
        <div className="w-wide px-page flex min-h-[34px] items-center justify-between gap-2 py-1">
          <Countdown />

          {/* 桌面端工具条 */}
          <div className="hidden shrink-0 items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={toggleElderMode}
              aria-pressed={elderMode}
              className={cn(
                'inline-flex min-h-[24px] cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs leading-none transition-colors',
                elderMode
                  ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                  : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]',
              )}
            >
              <Type size={12} strokeWidth={2} aria-hidden />
              <span>{t('长辈大字模式', 'Large Text')}</span>
            </button>

            <span className="h-3 w-px bg-[var(--c-border-strong)]" aria-hidden />

            <Tooltip content={localeAriaLabel}>
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={localeAriaLabel}
                className="inline-flex min-h-[24px] cursor-pointer items-center gap-0.5 rounded-sm px-1.5 py-0.5 text-xs leading-none transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
              >
                <span className={cn(!isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>中</span>
                <span className="text-[var(--c-border-strong)]" aria-hidden>/</span>
                <span className={cn(isEn ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>EN</span>
              </button>
            </Tooltip>

            <span className="h-3 w-px bg-[var(--c-border-strong)]" aria-hidden />

            <Tooltip content={themeAriaLabel}>
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={themeAriaLabel}
                className="inline-flex min-h-[24px] cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs leading-none transition-colors hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]"
              >
                {isDark ? (
                  <>
                    <Sun size={12} strokeWidth={2} className="text-[var(--c-gold)]" aria-hidden />
                    <span>{t('浅色模式', 'Light')}</span>
                  </>
                ) : (
                  <>
                    <Moon size={12} strokeWidth={2} aria-hidden />
                    <span>{t('暗色模式', 'Dark')}</span>
                  </>
                )}
              </button>
            </Tooltip>

            <span className="h-3 w-px bg-[var(--c-border-strong)]" aria-hidden />
            <SponsorTrigger label={t('赞赏支持', 'Support')} variant="utility" />

            <span className="h-3 w-px bg-[var(--c-border-strong)]" aria-hidden />
            <PromoHeaderTrigger variant="utility" />
          </div>

          {/* 移动端顶部紧凑快捷控制（确保暗色与双语按钮首屏立即可见可点） */}
          <div className="flex shrink-0 items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={toggleElderMode}
              aria-pressed={elderMode}
              aria-label={t('切换长辈大字模式', 'Toggle large text mode')}
              className={cn(
                'inline-flex min-h-[30px] cursor-pointer items-center whitespace-nowrap rounded-sm px-2 text-xs font-medium transition-colors',
                elderMode
                  ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                  : 'text-[var(--c-fg-sub)] active:bg-[var(--c-muted)]',
              )}
            >
              {t('大字', 'A+')}
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              aria-label={localeAriaLabel}
              className="inline-flex min-h-[30px] cursor-pointer items-center whitespace-nowrap rounded-sm px-2 text-xs font-semibold text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-muted)]"
            >
              {isEn ? '中' : 'EN'}
            </button>

            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label={themeAriaLabel}
              className="inline-flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-sm text-[var(--c-fg-sub)] transition-colors active:bg-[var(--c-muted)]"
            >
              {isDark ? (
                <Sun size={15} strokeWidth={2} className="text-[var(--c-gold)]" aria-hidden />
              ) : (
                <Moon size={15} strokeWidth={1.9} aria-hidden />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. 淡雅荆楚烟岚山峦水墨通栏报头 */}
      <header className="civic-masthead border-b border-[var(--c-border)] md:border-b-0">
        {/* 高清矢量 SVG 远山烟岚背景（独立裁切容器，确保下方实时搜索下拉框自由悬浮不被截断） */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg
            className="h-full w-full object-cover opacity-85 dark:opacity-20"
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="jingchu-hill-far" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#99b9e3" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#eaf1fa" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="jingchu-hill-mid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7ba4d6" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#f2f6fc" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0,92 Q130,38 270,74 T560,64 T890,54 T1210,72 T1440,56 L1440,160 L0,160 Z"
              fill="url(#jingchu-hill-far)"
            />
            <path
              d="M0,118 Q180,68 350,96 T740,86 T1090,94 T1440,78 L1440,160 L0,160 Z"
              fill="url(#jingchu-hill-mid)"
            />
          </svg>
        </div>

        <div className="w-wide px-page relative z-10 flex items-center justify-between gap-2.5 py-2.5 md:py-4 lg:py-5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="md:hidden">
              <BrandLogo size="sm" />
            </span>
            <span className="hidden md:inline-flex">
              <BrandLogo size="md" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="civic-brand-title truncate text-base font-bold tracking-wide min-[360px]:text-lg sm:text-xl lg:text-2xl">
                  {t('湖北专升本招考实录', 'Hubei Transfer Exam Archive')}
                </span>
                <span className="tnum hidden shrink-0 rounded-sm border border-[var(--c-border-strong)] bg-[var(--c-card)]/90 px-1.5 py-0.5 text-xs font-semibold leading-none text-[var(--c-accent)] sm:inline-flex">
                  2027
                </span>
              </div>
              <p className="mt-0.5 hidden truncate text-xs tracking-wide text-[var(--c-fg-sub)] sm:block">
                {t(
                  'Hubei Transfer Exam Admissions Archive · 2016–2027 Public Data',
                  '2016–2027 Official Public Admissions & Cutoff Archive',
                )}
              </p>
            </div>
          </Link>

          {/* 桌面端报头右侧全站实时检索框（按视口宽度自适应，避免中屏挤压报头副标题） */}
          <div ref={searchWrapRef} className="relative hidden w-[260px] shrink-0 md:block lg:w-[340px] xl:w-[400px]">
            <form
              role="search"
              onSubmit={handleTopSearch}
              className="flex min-h-[40px] w-full items-stretch overflow-hidden rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] shadow-[var(--shadow-xs)] transition-all focus-within:border-[var(--c-accent)] focus-within:ring-2 focus-within:ring-[var(--c-accent-soft)]"
            >
              <input
                ref={searchInputRef}
                type="text"
                role="combobox"
                aria-expanded={searchOpen}
                aria-controls={searchOpen && searchHits.length > 0 ? searchListboxId : undefined}
                aria-autocomplete="list"
                value={searchInput}
                onFocus={() => {
                  ensureSearchReady();
                  setSearchOpen(true);
                }}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setSearchScope('all');
                  if (!searchOpen) {
                    ensureSearchReady();
                    setSearchOpen(true);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && searchHits.length > 0) {
                    e.preventDefault();
                    setSearchOpen(true);
                    setSearchIdx((i) => (i + 1) % searchHits.length);
                  } else if (e.key === 'ArrowUp' && searchHits.length > 0) {
                    e.preventDefault();
                    setSearchOpen(true);
                    setSearchIdx((i) => (i <= 0 ? searchHits.length - 1 : i - 1));
                  } else if (e.key === 'Escape') {
                    setSearchOpen(false);
                    searchInputRef.current?.blur();
                  }
                }}
                placeholder={t('搜专科、高校、专业、科目或地市', 'Search major, school, exam subject, or city')}
                aria-label={t('全站检索关键字', 'Site search query')}
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-[var(--c-fg)] outline-none placeholder:text-[var(--c-muted-fg)]"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label={t('清空搜索词', 'Clear query')}
                  onClick={() => {
                    setSearchInput('');
                    setSearchScope('all');
                    searchInputRef.current?.focus();
                  }}
                  className="mr-1 inline-flex h-7 w-7 shrink-0 self-center cursor-pointer items-center justify-center rounded-sm text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                >
                  <X size={14} strokeWidth={2} aria-hidden />
                </button>
              )}
              <button
                type="submit"
                aria-label={t('检索', 'Search')}
                className="inline-flex w-11 shrink-0 cursor-pointer items-center justify-center bg-[var(--c-gold)] text-white transition-colors hover:bg-[var(--c-gold-hover)]"
              >
                <Search size={17} strokeWidth={2.2} aria-hidden />
              </button>
            </form>

            {searchOpen && (
              <div className="soft-reveal absolute top-[calc(100%+6px)] right-0 z-50 w-[440px] max-w-[calc(100vw-32px)] overflow-hidden rounded-lg border border-[var(--c-border-strong)] bg-[var(--c-card)] shadow-[var(--shadow-popover)]">
                <SearchResultsPanel
                  query={searchInput}
                  scope={searchScope}
                  onScopeChange={setSearchScope}
                  hits={searchHits}
                  counts={searchCounts}
                  activeIdx={searchIdx}
                  onHoverIdx={setSearchIdx}
                  onSelect={navigateSearchHit}
                  onApplyQuery={(next) => {
                    setSearchInput(next);
                    setSearchScope('all');
                    searchInputRef.current?.focus();
                  }}
                  onDirectEligible={navigateDirectEligible}
                  recent={recentSearches}
                  onClearRecent={() => {
                    clearRecentSearches();
                    setRecentSearches([]);
                  }}
                  loading={searchLoading}
                  listboxId={searchListboxId}
                  maxHeightClass="max-h-[340px]"
                />
              </div>
            )}
          </div>

          {/* 移动端右侧快捷检索与更多抽屉按钮 */}
          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <button
              type="button"
              aria-label={t('打开全局检索', 'Open global search')}
              onClick={() => openCommandPalette()}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-[var(--c-gold)] text-white shadow-[var(--shadow-xs)] transition-colors active:bg-[var(--c-gold-hover)]"
            >
              <Search size={17} strokeWidth={2.2} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={t('打开更多菜单与偏好设置', 'Open menu and preferences')}
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] text-[var(--c-fg)] transition-colors active:bg-[var(--c-surface)]"
            >
              <MenuIcon size={18} strokeWidth={1.9} aria-hidden />
            </button>
          </div>
        </div>
      </header>

      {/* 3. 深藏青政务吸顶通栏主导航（桌面端显示，移动端由底栏 + 抽屉承接，释放 42px 首屏空间） */}
      <div className="sticky top-0 z-40 hidden bg-[var(--c-navy)] shadow-[0_2px_10px_rgba(15,29,56,0.16)] dark:border-b dark:border-[var(--c-border)] md:block">
        <nav
          ref={navRef}
          aria-label={t('主导航', 'Primary navigation')}
          className="w-wide px-page flex min-h-[var(--header-h)] items-stretch justify-between"
        >
          {NAV.map(({ href, zh, en, Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium whitespace-nowrap text-white/90 transition-colors duration-150 lg:gap-2 lg:px-3 lg:text-sm',
                  active ? 'civic-nav-active' : 'hover:bg-[var(--c-navy-hover)] hover:text-white',
                )}
              >
                <Icon size={15} strokeWidth={active ? 2.15 : 1.85} className="shrink-0 opacity-90" aria-hidden />
                <span>{isEn ? en : zh}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* 移动端侧滑抽屉（Base UI Drawer） */}
      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        placement="right"
        width="min(320px, 88vw)"
        title={
          <span className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-base font-semibold text-[var(--c-fg)]">
              {t('导航与偏好设置', 'Navigation & Preferences')}
            </span>
          </span>
        }
      >
        <div className="flex h-full flex-col justify-between gap-5 pb-[env(safe-area-inset-bottom)]">
          <div className="space-y-5">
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
                          ? 'bg-[var(--c-navy)] text-white'
                          : 'bg-[var(--c-surface)]/75 text-[var(--c-fg)] hover:bg-[var(--c-surface)]',
                      )}
                    >
                      <Icon size={15} strokeWidth={1.9} className="shrink-0" aria-hidden />
                      <span className="flex-1">{isEn ? en : zh}</span>
                      <ChevronRight size={14} strokeWidth={1.9} className="shrink-0 opacity-65" aria-hidden />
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
