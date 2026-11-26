import { PageShell } from '@/components/page-shell';
import { SourcesPanel } from '@/components/sources/sources-panel';

export const metadata = { title: '来源清单' };

export default function SourcesPage() {
  return (
    <PageShell
      fluid
      eyebrow="SOURCES"
      title="来源清单"
      description="1,169 条来源：官方、第三方统计与未标注类型。支持按类型、年份/对象与关键词筛选，并查看字段级追溯。"
    >
      <SourcesPanel />
    </PageShell>
  );
}
