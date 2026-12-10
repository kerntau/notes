import { cn } from './cn';

export function Section({
  title,
  description,
  actions,
  id,
  className,
  children,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn('mt-8 first:mt-0', className)} aria-labelledby={id && title ? `${id}-heading` : undefined}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 id={id ? `${id}-heading` : undefined} className="text-lg font-semibold tracking-tight">{title}</h2>}
            {description && <p className="mt-1 max-w-[72ch] text-sm text-[var(--c-muted-fg)]">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
