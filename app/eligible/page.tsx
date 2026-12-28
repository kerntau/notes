import { readPlanSummaries } from '@/lib/zsb/server';
import { PlanResources } from '@/components/eligible/plan-resources';
import { PageShell } from '@/components/ui/page-shell';
import { EligibleExplorer } from '@/components/eligible/eligible-explorer';
import './eligible.css';

import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { VocationalLinks } from '@/components/zsb/guide-links';

export const metadata = pageMetadata({
  path: '/eligible/',
  title: '湖北专升本可以报哪些学校 · 专科专业对照表',
  description: '输入专科专业名称或代码查询湖北专升本可报的本科专业、院校和招生名额，区分专业对口、不限专业和附加条件，核对考生类别、考试科目与学费。',
});

export default function EligiblePage() {
  return (
    <PageShell width="wide" className="eligible-page">
      <StructuredData path="/eligible/" name="湖北专升本可报专业查询" />
      <PlanResources />
      <section id="major-search" aria-label="专科专业与招生计划查询">
        <EligibleExplorer annual={readPlanSummaries()} />
      </section>
      <VocationalLinks />
    </PageShell>
  );
}
