'use client';

import Link from 'next/link';
import { Breadcrumb } from 'antd';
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

  const crumbItems = breadcrumb?.length
    ? [
        { title: <Link href="/">{t('首页', 'Home')}</Link> },
        ...breadcrumb.map((item) => {
          const lbl = isEn && item.labelEn ? item.labelEn : item.label;
          return {
            title: item.href ? <Link href={item.href}>{lbl}</Link> : lbl,
          };
        }),
      ]
    : undefined;

  return (
    <header className={cn('border-b border-[var(--c-border)] pb-3.5 sm:pb-6', className)}>
      {crumbItems && <Breadcrumb items={crumbItems} className="mb-1.5 sm:mb-3" />}
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight text-[var(--c-fg)] sm:text-2xl">{displayTitle}</h1>
          {displayDesc && (
            <p className="mt-1.5 max-w-[72ch] text-pretty text-sm leading-relaxed text-[var(--c-fg-sub)] sm:mt-2 sm:text-base">
              {displayDesc}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
