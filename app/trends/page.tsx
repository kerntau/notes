import { readAnnual, readInsights, readTransitions } from '@/lib/zsb/server';
import { PageShell } from '@/components/page-shell';
import { TrendExplorer } from '@/components/trends/trend-explorer';

export const metadata = {
  title: '政策与趋势',
  description: '2016—2026 年湖北省普通专升本招生趋势、公办民办分化、补录走势、2026 政策细则、院校变迁与 2027 备考研判。',
};

export default function TrendsPage() {
  const annual = readAnnual();
  const transitions = readTransitions();
  const insights = readInsights();
  return (
    <PageShell
      fluid
      title="历年趋势与 2027 政策参考"
      titleEn="Historical Trends & 2027 Policy Guide"
      description="汇集 2016—2026 年招录走势、2026 分数与控线、院校变迁档案及 2027 备考研判。"
      descriptionEn="2016–2026 admissions trajectories, 2026 cutoffs and single-subject floors, university transitions, and 2027 preparation takeaways."
    >
      <TrendExplorer rows={annual} transitions={transitions} insights={insights} />
    </PageShell>
  );
}
