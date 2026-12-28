'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AdaptiveDialog } from './ui/adaptive-dialog';
import { AdmissionSearch } from './ui/admission-search';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { BrandMark, ChevronDown, Compass, GraduationCap, ChartNoAxesCombined, Search } from './ui/icons';
import { useZsbPrefs } from '@/lib/zsb/store';
import { navigation, isRouteActive } from './navigation';
import { BrowseLink, useBrowseMemory } from './browse-link';
import { cn } from './ui/cn';

/** 导航保留考生上下文，手机上的查可报页使用独立查询栏。 */
export function SiteHeader() {
  useBrowseMemory();
  const path = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const [modifier, setModifier] = useState('Ctrl');
  const { ready, prefs } = useZsbPrefs();
  const current = ready ? prefs.juniorMajor.trim() : '';
  const query = new URLSearchParams({ ...(current ? { major: current } : { allMajors: '1' }), track: prefs.track, year: String(prefs.year), tab: current ? prefs.scope : 'all' });
  const closeSearch = () => setSearchOpen(false);
  useEffect(() => {
    if (/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setModifier('⌘');
    const shortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.isComposing) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  const links = [
    { href: '/eligible/#major-search', label: current ? '切换专科专业' : '选择专科专业', icon: GraduationCap },
    { href: '/eligible/?' + query, label: current ? '查看可报院校' : '查看招生计划', icon: Compass },
    { href: '/analysis/?' + query, label: '查看择校分析', icon: ChartNoAxesCombined },
  ];

  return (
    <header className={cn('site-bar', path.replace(/\/$/, '') === '/eligible' && 'max-sm:hidden')}>
      <div className="site-bar-inner site-gutter w-wide">
        <Link prefetch={false} href="/" className="site-brand">
          <BrandMark size={36} aria-hidden />
          <span>湖北专升本实录</span>
        </Link>
        <nav aria-label="主导航" className="site-nav hidden items-center lg:flex">
          {navigation.map(({ href, label }) => (
            <BrowseLink key={href} href={href} aria-current={isRouteActive(path, href) ? 'page' : undefined}>{label}</BrowseLink>
          ))}
        </nav>
        <div className="flex min-w-0 items-center justify-self-end gap-1 sm:gap-3">
          <button type="button" className={cn('global-search', path === '/' && 'max-sm:hidden')} aria-label={`站内搜索 ${modifier} K`}
            title="站内搜索 (Ctrl / ⌘ + K)" aria-keyshortcuts="Control+k Meta+k" aria-haspopup="dialog" onClick={() => setSearchOpen(true)}>
            <Search size={20} /><kbd aria-hidden>{modifier} K</kbd>
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger type="button" className="major-shortcut" aria-label={current ? '我的专科，' + current : '我的专科'}>
              <GraduationCap size={19} aria-hidden />
              <span className="sm:hidden">我的专科</span>
              <span className="hidden sm:inline">{current && current.length <= 8 ? current : '我的专科'}</span>
              <ChevronDown size={15} aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 p-1.5" sideOffset={8}>
              {current && <p className="px-3 py-2 text-xs font-medium text-muted-foreground">{current}</p>}
              <DropdownMenuGroup>
                {links.map(({ href, label, icon: Icon }) => (
                  <DropdownMenuItem key={href} asChild><Link prefetch={false} href={href}><Icon size={18} />{label}</Link></DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <AdaptiveDialog open={searchOpen} focusInput close={closeSearch} title="站内搜索" width={630}>
        <AdmissionSearch onNavigate={closeSearch} />
      </AdaptiveDialog>
    </header>
  );
}
