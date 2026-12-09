import { PageShell } from '@/components/page-shell';
import { MajorDirectory } from '@/components/majors/major-directory';
import { JsonLd } from '@/components/seo/json-ld';
import { absoluteUrl, buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { readDataMeta, readMajors } from '@/lib/zsb/server';

export const metadata = buildPageMetadata({
  path: '/majors/',
  title: '专业库',
  ogTitle: '湖北专升本本科招生专业库（203 个专业与考试科目）',
  description:
    '湖北省普通专升本 203 个本科招生专业按 14 学科门类完整收录，含 2026 计划规模、公办与民办招生校数对比、历年招生人数走势及高频专业课考试科目。',
  keywords: ['湖北专升本专业库', '湖北专升本本科专业', '湖北专升本考试科目', '湖北专升本招生专业目录'],
});

export default function MajorsPage() {
  const majors = readMajors();
  const dataMeta = readDataMeta();
  const topActiveMajors = majors
    .filter((m) => m.isActive2026)
    .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0))
    .slice(0, 50);

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '专业库', path: '/majors/' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: '湖北专升本本科招生专业库',
            description: '按 14 学科门类收录湖北省普通专升本 203 个本科招生专业历年计划规模、公办与民办校数及常见考试科目。',
            url: absoluteUrl('/majors/'),
            inLanguage: 'zh-Hans',
            isPartOf: { '@id': `${absoluteUrl('/')}#website` },
            dateModified: dataMeta.generatedAt,
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: majors.length,
              itemListElement: topActiveMajors.map((m, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: m.name,
                url: absoluteUrl(`/majors/${m.id}/`),
              })),
            },
          },
        ]}
      />
      <PageShell
        fluid
        title="本科招生专业库"
        titleEn="Bachelor Majors Directory"
        description="按学科门类浏览 2026 在招与历年全部本科专业，对比公办/民办校数与常见专业课。"
        descriptionEn="Browse 2026 active and historical bachelor programs across 14 disciplines, comparing public/private school counts and common exam subjects."
      >
        <MajorDirectory initialRows={majors} />
      </PageShell>
    </>
  );
}
