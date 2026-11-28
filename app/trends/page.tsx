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
      description="整合 2016—2026 年省教育厅年度文件、公办民办结构逆转、补录爆发、院校停招转设变迁与 2027 届核心备考研判。"
    >
      <TrendExplorer rows={annual} transitions={transitions} insights={insights} />
    </PageShell>
  );
}
