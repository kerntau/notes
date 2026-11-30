import { notFound } from 'next/navigation';
import { SchoolDetail } from '@/components/schools/school-detail';
import { JsonLd } from '@/components/seo/json-ld';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildSchoolDescription,
  buildSchoolJsonLd,
} from '@/lib/seo';
import { findSchool, readSchoolPlansByYears, readSchools } from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readSchools().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) return { title: '院校详情' };

  const latestYear = entity.lastYear ?? 2026;
  const description = buildSchoolDescription(entity);
  return buildPageMetadata({
    path: `/schools/${entity.id}/`,
    title: `${entity.name}专升本（${latestYear} 招生计划、分数线、报录比与专业科目）`,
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

  return (
    <>
      <JsonLd
        data={[
          buildBreadcrumbJsonLd([
            { name: '首页', path: '/' },
            { name: '院校库', path: '/schools/' },
            { name: entity.name, path: `/schools/${entity.id}/` },
          ]),
          buildSchoolJsonLd(entity),
        ]}
      />
      <SchoolDetail entity={entity} latestYear={latestYear} plansByYear={plansByYear} />
    </>
  );
}
