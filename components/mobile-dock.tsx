'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrowseLink } from './browse-link';
import { navigation, isRouteActive } from './navigation';
import { AdaptiveDialog } from './ui/adaptive-dialog';
import { BookOpen, ChevronRight, Compare, LayoutGrid, Layers } from './ui/icons';
import { useSchoolComparison } from './schools/compare/provider';
import { openPromoModal } from './promo-modal';

const primary = navigation.slice(0, 4);
const secondary = navigation.slice(4);

/** 四个常用入口始终可达，更多功能以单手可操作的底部列表打开。 */
export function MobileDock() {
  const path = usePathname();
  const current = secondary.find((item) => isRouteActive(path, item.href));
  const [more, setMore] = useState(false);
  const compare = useSchoolComparison();
  const position = more || current ? primary.length : primary.findIndex(({ href }) => isRouteActive(path, href));
  const MoreIcon = current?.icon ?? LayoutGrid;
  const moreLabel = current?.href === '/trends' ? '政策趋势' : current?.label ?? '更多';
  const close = () => setMore(false);

  return (
    <>
      <nav aria-label="移动端主导航" className="mobile-dock lg:hidden print:hidden">
        <div style={{ '--position': position } as CSSProperties}>
          {primary.map(({ href, label, icon: Icon }) => (
            <BrowseLink key={href} href={href} aria-current={isRouteActive(path, href) ? 'page' : undefined}>
              <Icon size={22} aria-hidden />
              <span>{label}</span>
            </BrowseLink>
          ))}
          <button type="button" aria-haspopup="dialog" aria-expanded={more}
            aria-label={current ? moreLabel + '，更多导航' : '更多'} aria-current={current ? 'page' : undefined}
            onClick={() => setMore(true)}>
            <MoreIcon size={22} aria-hidden />
            <span>{moreLabel}</span>
          </button>
        </div>
      </nav>
      <AdaptiveDialog open={more} close={close} title="更多功能" fitContent width={456}>
        <nav className="dock-menu" aria-label="更多导航">
          <button type="button" aria-haspopup="dialog" onClick={() => { close(); compare(); }}>
            <Compare />院校对比<ChevronRight />
          </button>
          {secondary.map(({ href, label, icon: Icon }) => (
            <BrowseLink key={href} href={href} onClick={close} aria-current={current?.href === href ? 'page' : undefined}>
              <Icon />{label}<ChevronRight />
            </BrowseLink>
          ))}
          <Link href="/eligible/?tab=unrestricted" onClick={close}><Layers />不限专业计划<ChevronRight /></Link>
          <button type="button" onClick={() => { close(); openPromoModal('preview'); }}>
            <BookOpen />C 语言资料<ChevronRight />
          </button>
        </nav>
      </AdaptiveDialog>
    </>
  );
}
