'use client';

import { PageHeader } from '@/components/ui/page-header';
import { PageShell as Shell } from '@/components/ui/page-shell';

/** 页面模板：全站唯一。宽度三档，区块间距 32/40px。 */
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
    <Shell width={fluid ? 'wide' : 'content'} className="space-y-4 sm:space-y-6 lg:space-y-7">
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
