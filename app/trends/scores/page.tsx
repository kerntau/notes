import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { ScoreArchive } from '@/components/trends/score-explorer';
import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { readInsights } from '@/lib/zsb/server';

const name = '2026 年湖北专升本分数线';
const path = '/trends/scores/';
const description = '按招生院校或本科专业查阅 2026 年湖北专升本单科最低控制线、卷面总分与公告。对照湖北师范大学普通和专项最低预录取分数、同分末位成绩及普通计划报名比。';

export const metadata = pageMetadata({ path, title: name + '与各校单科控制线', description });

/** 控制线和最低预录取分数来自不同公告，分别列出收录范围与来源。 */
export default function ScorePage() {
  const data = readInsights().scores2026;
  if (!data) notFound();
  return (
    <PageShell fluid title={name} breadcrumb={[{ label: '政策与趋势', href: '/trends/' }, { label: '分数线' }]}>
      <StructuredData path={path} name={name} parents={[['政策与趋势', '/trends/']]}
        schema={{
          '@type': 'Dataset', name, description, temporalCoverage: '2026',
          spatialCoverage: { '@type': 'Place', name: '湖北省' },
          variableMeasured: ['单科最低控制线', '卷面总分', '普通最低分', '专项最低分'],
        }} />
      <ScoreArchive data={data} />
    </PageShell>
  );
}
