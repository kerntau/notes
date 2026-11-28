import Link from 'next/link';
import { cn } from './cn';

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
  className,
}: {
  title: string;
  description?: string;
  breadcrumb?: { href?: string; label: string }[];
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('pb-2', className)}>
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="面包屑" className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
          <Link href="/" className="transition-colors hover:text-[var(--c-accent)]">首页</Link>
          {breadcrumb.map((item) => (
            <span key={item.label} className="flex items-center gap-1.5">
              <span aria-hidden className="opacity-50">/</span>
              {item.href
                ? <Link href={item.href} className="transition-colors hover:text-[var(--c-accent)]">{item.label}</Link>
                : <span aria-current="page" className="text-[var(--c-fg)]">{item.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">{title}</h1>
          {description && (
            <p className="mt-1.5 max-w-[68ch] text-sm text-[var(--c-muted-fg)]">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
