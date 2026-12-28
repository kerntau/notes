import Link from 'next/link';
import { BrowseLink } from '../browse-link';
import { ChevronRight } from './icons';

/** 位置导航由链接及当前页组成，可直接返回上一级目录。 */
export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="面包屑导航" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li><Link prefetch={false} href="/" className="inline-flex items-center hover:text-primary pointer-coarse:min-h-11 pointer-coarse:min-w-11">首页</Link></li>
        {items.map(({ label, href }) => (
          <li key={href ?? label} className="flex items-center gap-1.5">
            <ChevronRight size={14} aria-hidden />
            {href ? <BrowseLink href={href} className="inline-flex items-center hover:text-primary pointer-coarse:min-h-11 pointer-coarse:min-w-11">{label}</BrowseLink> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
