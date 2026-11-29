'use client';

import { PageHeader } from '@/components/ui/page-header';
import { PageShell as Shell } from '@/components/ui/page-shell';

/** 页面模板：全站唯一。宽度只有三档，页头只有一种。 */
export function PageShell({
  title,
  titleEn,
  description,
  descriptionEn,
  breadcrumb,
  actions,
  fluid = false,
  children,
}: {
  title: string;
  titleEn?: string;
  description?: string;
  descriptionEn?: string;
  breadcrumb?: { href?: string; label: string; labelEn?: string }[];
  actions?: React.ReactNode;
  fluid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Shell width={fluid ? 'wide' : 'content'} className="space-y-4 sm:space-y-5">
      <PageHeader
        title={title}
        titleEn={titleEn}
        description={description}
        descriptionEn={descriptionEn}
        breadcrumb={breadcrumb ?? [{ label: title, labelEn: titleEn }]}
        actions={actions}
      />
      {children}
    </Shell>
  );
}
