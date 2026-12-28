'use client';

import { PageHeader } from '@/components/ui/page-header';
import { PageShell as Shell } from '@/components/ui/page-shell';

/**
 * 页面模板：全站唯一。宽度只有三档，页头只有一种。
 * eyebrow 为旧版英文标签，已废弃，保留参数只为兼容既有调用。
 */
export function PageShell({
  title,
  description,
  breadcrumb,
  actions,
  fluid = false,
  children,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  breadcrumb?: { href?: string; label: string }[];
  actions?: React.ReactNode;
  fluid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Shell width={fluid ? 'wide' : 'content'} className="flex min-w-0 flex-col gap-3 sm:gap-5">
      <PageHeader
        title={title}
        description={description}
        breadcrumb={breadcrumb ?? [{ label: title }]}
        actions={actions}
      />
      {children}
    </Shell>
  );
}
