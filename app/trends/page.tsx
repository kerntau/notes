import { readAnnual, readInsights, readTransitions } from '@/lib/zsb/server';
import { PageShell } from '@/components/page-shell';
import { TrendExplorer } from '@/components/trends/trend-explorer';
import { JsonLd } from '@/components/seo/json-ld';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata = buildPageMetadata({
  path: '/trends/',
  title: '2016—2026 历年招生趋势与 2027 政策指南',
  description:
    '2016—2026 年湖北省普通专升本历年招生人数与报录比趋势、公办民办录取分化、补录走势、2026 分数线与双单科控线政策细则、停招与新设院校变迁及 2027 备考研判。',
  keywords: ['湖北专升本政策', '湖北专升本历年人数', '湖北专升本录取率', '湖北专升本补录', '湖北专升本停招院校', '2027湖北专升本趋势'],
});

export default function TrendsPage() {
  const annual = readAnnual();
  const transitions = readTransitions();
  const insights = readInsights();
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: '首页', path: '/' },
          { name: '政策与趋势', path: '/trends/' },
        ])}
      />
      <PageShell
        fluid
        title="历年趋势与 2027 政策参考"
        titleEn="Historical Trends & 2027 Policy Guide"
        description="汇集 2016—2026 年招录走势、2026 分数与控线、院校变迁档案及 2027 备考研判。"
        descriptionEn="2016–2026 admissions trajectories, 2026 cutoffs and single-subject floors, university transitions, and 2027 preparation takeaways."
      >
        <TrendExplorer rows={annual} transitions={transitions} insights={insights} />
      </PageShell>
    </>
  );
}
