import { PageShell } from '@/components/page-shell';
import { TransitionsPanel } from '@/components/transitions/transitions-panel';

export const metadata = { title: '院校变迁' };

export default function TransitionsPage() {
  return (
    <PageShell
      eyebrow="TRANSITIONS"
      title="院校变迁"
      description="39 条转设、更名、升格、新增招生与停招记录。别名归并只采用来源明确的「（原…）」记录。"
    >
      <TransitionsPanel />
    </PageShell>
  );
}
