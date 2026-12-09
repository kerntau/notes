'use client';

// 极简现代页头与语义化面包屑导航（零装饰竖条，靠精准字号与层次排版取胜）。

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from './cn';

export function PageHeader({
  title,
  titleEn,
  description,
  descriptionEn,
  breadcrumb,
  actions,
  className,
}: {
  title: string;
  titleEn?: string;
  description?: string;
  descriptionEn?: string;
  breadcrumb?: { href?: string; label: string; labelEn?: string }[];
  actions?: React.ReactNode;
  className?: string;
}) {
  const { isEn, t } = useI18n();
  const displayTitle = isEn && titleEn ? titleEn : title;
  const displayDesc = isEn && descriptionEn ? descriptionEn : description;

  return (
    <header className={cn('border-b border-[var(--c-border)] pb-4 sm:pb-5', className)}>
      {breadcrumb?.length ? (
        <nav aria-label={t('当前位置', 'Breadcrumb')} className="mb-1.5">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-[var(--c-muted-fg)]">
            <li>
              <Link href="/" className="transition-colors hover:text-[var(--c-accent)]">
                {t('首页', 'Home')}
              </Link>
            </li>
            {breadcrumb.map((item, idx) => {
              const lbl = isEn && item.labelEn ? item.labelEn : item.label;
              return (
                <li key={`${lbl}-${idx}`} className="inline-flex items-center gap-1">
                  <ChevronRight size={12} strokeWidth={2} className="opacity-55" aria-hidden />
                  {item.href ? (
                    <Link href={item.href} className="transition-colors hover:text-[var(--c-accent)]">
                      {lbl}
                    </Link>
                  ) : (
                    <span className="font-medium text-[var(--c-fg)]" aria-current="page">
                      {lbl}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      ) : null}

      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight tracking-tight text-[var(--c-fg)] sm:text-2xl">
            {displayTitle}
          </h1>
          {displayDesc && (
            <p className="mt-1 max-w-[72ch] text-pretty text-xs leading-relaxed text-[var(--c-fg-sub)] sm:text-sm">
              {displayDesc}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
