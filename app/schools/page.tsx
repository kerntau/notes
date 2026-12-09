import { PageShell } from '@/components/page-shell';
import { SchoolDirectory } from '@/components/schools/school-directory';
import { JsonLd } from '@/components/seo/json-ld';
import { absoluteUrl, buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';
import { readDataMeta, readSchools } from '@/lib/zsb/server';

export const metadata = buildPageMetadata({
  path: '/schools/',
  title: '院校库',
  ogTitle: '湖北专升本招生院校库（48 所在招 / 53 所历年高校）',
  description:
    '湖北省普通专升本 53 所历年招生高校完整档案（2026 在招 48 所：公办 17 所、民办 31 所），含真实校徽、2026 招生计划、网报人数、计划报名比、学费区间、最低录取分数线及历年分专业人数。',
  keywords: ['湖北专升本院校库', '湖北专升本公办院校', '湖北专升本民办院校', '湖北专升本招生高校名单', '2026湖北专升本学校'],
});

export default function SchoolsPage() {
  const schools = readSchools();
  const dataMeta = readDataMeta();
  const activeSchools = schools.filter((s) => s.isActive2026);

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '院校库', path: '/schools/' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: '湖北专升本招生院校库',
            description: '收录 2016—2026 年湖北省普通专升本 53 所历年招生高校（2026 在招 48 所）招生计划、网报人数、计划报名比、学费与分数线档案。',
            url: absoluteUrl('/schools/'),
            inLanguage: 'zh-Hans',
            isPartOf: { '@id': `${absoluteUrl('/')}#website` },
            dateModified: dataMeta.generatedAt,
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: activeSchools.length,
              itemListElement: activeSchools.map((s, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: s.name,
                url: absoluteUrl(`/schools/${s.id}/`),
              })),
            },
          },
        ]}
      />
      <PageShell
        fluid
        title="湖北专升本院校库"
        titleEn="Hubei Universities Directory"
        description="默认展示 2026 在招 48 所高校（公办 17 · 民办 31），可切换查看全部 53 所历年档案。"
        descriptionEn="Showing 48 active universities in 2026 (17 public · 31 private) by default; toggle to browse all 53 historical profiles."
      >
        <SchoolDirectory initialRows={schools} />
      </PageShell>
    </>
  );
}
