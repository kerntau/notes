import { readAnnual, readInsights, readTransitions } from '@/lib/zsb/server';
import { absoluteUrl, pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { PageShell } from '@/components/page-shell';
import { TrendExplorer } from '@/components/trends/trend-explorer';

export const metadata = pageMetadata({
  path: '/trends/',
  title: '湖北专升本历年政策、招生计划与报名人数（2016—2026）',
  description: '逐年对照湖北普通专升本招生计划、报名人数、公民办院校及补录情况。查阅各年度省教育厅通知、院校变迁、2026 年单科控制线和已公开的专业最低分。',
});

/** 招考数据按年度与原始政策材料关联。 */
export default function TrendsPage() {
  const annual = readAnnual();
  const transitions = readTransitions();
  const insights = readInsights();
  return (
    <PageShell
      fluid
      title="政策与趋势"
      actions={<span className="tnum text-sm font-medium text-[var(--c-muted-fg)]">{annual[0]?.year}—{annual.at(-1)?.year} 年</span>}
    >
      <StructuredData path="/trends/" name="政策与趋势"
        schema={{
          '@type': 'ItemList', name: '历年招考数据', numberOfItems: annual.length,
          itemListElement: annual.slice().reverse().map(({ year }, index) => ({
            '@type': 'ListItem', position: index + 1, name: year + ' 年湖北专升本政策', url: absoluteUrl(`/trends/${year}/`),
          })),
        }} />
      <TrendExplorer rows={annual} transitions={transitions} insights={insights} />
    </PageShell>
  );
}
