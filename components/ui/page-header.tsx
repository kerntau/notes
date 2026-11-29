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
    <header className={cn('pb-1', className)}>
      {crumbItems && <Breadcrumb items={crumbItems} className="mb-2" />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-xl font-bold tracking-tight text-[var(--c-fg)] sm:text-2xl">{displayTitle}</h1>
          {displayDesc && (
            <p className="mt-1.5 text-pretty text-sm leading-6 text-[var(--c-fg-sub)]">{displayDesc}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
