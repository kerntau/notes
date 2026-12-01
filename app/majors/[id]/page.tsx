import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { MajorDetail } from '@/components/majors/major-detail';
import { JsonLd } from '@/components/seo/json-ld';
import { trMajorName } from '@/lib/i18n-data';
import {
  buildBreadcrumbJsonLd,
  buildMajorDescription,
  buildMajorJsonLd,
  buildPageMetadata,
} from '@/lib/seo';
import { findMajor, readDataMeta, readMajorPlansByYears, readMajors } from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readMajors().map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  if (!entity) return { title: '专业详情' };

  const latestYear = entity.lastYear ?? 2026;
  const description = buildMajorDescription(entity);
  return buildPageMetadata({
    path: `/majors/${entity.id}/`,
    title: entity.name,
    ogTitle: `${entity.name}专升本（${latestYear} 招生院校、计划人数与考试科目）`,
    description,
    keywords: [
      entity.name,
      `${entity.name}专升本`,
      `湖北专升本${entity.name}`,
      `${entity.name}专升本招生院校`,
      `${entity.name}专升本考试科目`,
      ...(entity.majorCategory ? [`${entity.majorCategory}类专升本`] : []),
      ...entity.topCourses.slice(0, 4),
    ],
  });
}

export default async function MajorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  if (!entity) notFound();
  const latestYear = entity.lastYear ?? 2026;
  const plansByYear = readMajorPlansByYears(entity.id, entity.years);
  const dataMeta = readDataMeta();
  const latestPlans = plansByYear[latestYear] ?? [];

  // 精选同门类 2026 在招热门本科专业构建专业间内链网
  const relatedMajors = readMajors()
    .filter((m) => m.id !== entity.id && m.isActive2026)
    .sort((a, b) => {
      const aSame = a.majorCategory && a.majorCategory === entity.majorCategory ? 1 : 0;
      const bSame = b.majorCategory && b.majorCategory === entity.majorCategory ? 1 : 0;
      if (bSame !== aSame) return bSame - aSame;
      return (b.latestPlan ?? 0) - (a.latestPlan ?? 0);
    })
    .slice(0, 8)
    .map((m) => ({
      id: m.id,
      name: m.name,
      majorCategory: m.majorCategory,
      latestSchoolCount: m.latestSchoolCount,
      latestPublicSchools: m.latestPublicSchools,
      latestPlan: m.latestPlan,
      latestPlanRate: m.latestPlanRate,
    }));

  const nameEn = trMajorName(entity.name, 'en');

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '专业库', path: '/majors/' },
            { name: entity.name, path: `/majors/${entity.id}/` },
          ]),
          buildMajorJsonLd(entity, { latestPlans, dateModified: dataMeta.generatedAt }),
        ]}
      />
      <PageShell
        fluid
        title={entity.name}
        titleEn={nameEn}
        breadcrumb={[{ href: '/majors', label: '专业库', labelEn: 'Majors' }, { label: entity.name, labelEn: nameEn }]}
      >
        <MajorDetail
          entity={entity}
          latestYear={latestYear}
          plansByYear={plansByYear}
          relatedMajors={relatedMajors}
        />
      </PageShell>
    </>
  );
}
