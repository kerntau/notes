import { notFound } from 'next/navigation';
import { SchoolDetail } from '@/components/schools/school-detail';
import { JsonLd } from '@/components/seo/json-ld';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildSchoolDescription,
  buildSchoolJsonLd,
} from '@/lib/seo';
import { findSchool, readDataMeta, readSchoolPlansByYears, readSchools } from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readSchools().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) return { title: '院校详情', robots: { index: false, follow: false } };

  const latestYear = entity.lastYear ?? 2026;
  const description = buildSchoolDescription(entity);
  return buildPageMetadata({
    path: `/schools/${entity.id}/`,
    title: `${entity.name}专升本`,
    ogTitle: `${entity.name}专升本（${latestYear} 招生计划、分数线与专业科目）`,
    description,
    keywords: [
      entity.name,
      `${entity.name}专升本`,
      `${entity.name}专升本分数线`,
      `${entity.name}专升本报录比`,
      `${entity.name}专升本招生简章`,
      `${entity.name}专升本专业`,
      ...entity.aliases,
      ...(entity.location ? [`${entity.location}专升本`] : []),
    ],
  });
}

export default async function SchoolDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) notFound();
  const latestYear = entity.lastYear ?? 2026;
  const plansByYear = readSchoolPlansByYears(entity.id, entity.years);
  const dataMeta = readDataMeta();
  const latestPlans = plansByYear[latestYear] ?? [];

  // 精选同城/同类在招高校用于底部内链网，提升关联院校发现率
  const relatedSchools = readSchools()
    .filter((s) => s.id !== entity.id && s.isActive2026)
    .sort((a, b) => {
      const aScore = (a.location === entity.location ? 2 : 0) + (a.type === entity.type ? 1 : 0);
      const bScore = (b.location === entity.location ? 2 : 0) + (b.type === entity.type ? 1 : 0);
      if (bScore !== aScore) return bScore - aScore;
      return (b.latestPlan ?? 0) - (a.latestPlan ?? 0);
    })
    .slice(0, 8)
    .map((s) => ({
      id: s.id,
      name: s.name,
      badge: s.badge,
      type: s.type,
      location: s.location,
      latestMajorCount: s.latestMajorCount,
      latestPlan: s.latestPlan,
      latestPlanRate: s.latestPlanRate,
    }));

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '院校库', path: '/schools/' },
            { name: entity.name, path: `/schools/${entity.id}/` },
          ]),
          buildSchoolJsonLd(entity, { latestPlans, dateModified: dataMeta.generatedAt }),
        ]}
      />
      <SchoolDetail
        entity={entity}
        latestYear={latestYear}
        plansByYear={plansByYear}
        relatedSchools={relatedSchools}
      />
    </>
  );
}
