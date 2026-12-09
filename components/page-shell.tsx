'use client';

// 全站二级页统一现代壳子：干净纯白通栏页头 + 清爽宽版工作区（彻底去除老式深蓝政务横幅）。

import { PageHeader } from '@/components/ui/page-header';
import { PageShell as Shell } from '@/components/ui/page-shell';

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
    <div>
      <section className="page-header-band">
        <div className={fluid ? 'w-wide px-page py-4 sm:py-5' : 'w-content px-page py-4 sm:py-5'}>
          <PageHeader
            title={title}
            titleEn={titleEn}
            description={description}
            descriptionEn={descriptionEn}
            breadcrumb={breadcrumb ?? [{ label: title, labelEn: titleEn }]}
            actions={actions}
            className="border-b-0 pb-0 sm:pb-0"
          />
        </div>
      </section>

      <Shell width={fluid ? 'wide' : 'content'} className="space-y-5 pt-5 pb-10 sm:space-y-6 sm:pt-6 sm:pb-12">
        {children}
      </Shell>
    </div>
  );
}
