import { PageShell } from '@/components/page-shell';
import { CompareApp } from '@/components/compare/compare-app';

export const metadata = { title: '院校与专业对比' };

export default function ComparePage() {
  return (
    <PageShell
      eyebrow="COMPARE"
      title="院校与专业对比"
      description="选择 2—5 所院校或专业，按年份对比计划、报名、录取、学费等指标；图表与明细同源。"
    >
      <CompareApp />
    </PageShell>
  );
}
