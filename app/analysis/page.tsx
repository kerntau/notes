import { readPlanSummaries } from '@/lib/zsb/server';
import { PlanResources } from '@/components/eligible/plan-resources';
import { PageShell } from '@/components/ui/page-shell';
import { AnalysisWorkbench } from '@/components/analysis/analysis-workbench';

import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { ProvinceReference } from '@/components/zsb/guide-links';

export const metadata = pageMetadata({
  path: '/analysis/',
  title: '湖北专升本择校分析 · 计划、报名与考试对比',
  description: '按专科专业和考生类别对照湖北专升本院校的普通招生计划、报名人数、计划报名比、学费和住宿支出，查看共同考试科目和历年变化。',
});

export default function AnalysisPage() {
  const annual = readPlanSummaries();

  return (
    <PageShell width="wide">
      <StructuredData path="/analysis/" name="择校分析" />
      <PlanResources />
      <AnalysisWorkbench annual={annual} />
      <ProvinceReference />
    </PageShell>
  );
}
