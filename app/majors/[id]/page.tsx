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
import { findMajor, readMajorPlansByYears, readMajors } from '@/lib/zsb/server';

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
    title: `${entity.name}专升本（${latestYear} 招生院校、计划人数与考试科目）`,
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
          buildMajorJsonLd(entity),
        ]}
      />
      <PageShell
        fluid
        title={entity.name}
        titleEn={nameEn}
        breadcrumb={[{ href: '/majors', label: '专业库', labelEn: 'Majors' }, { label: entity.name, labelEn: nameEn }]}
      >
        <MajorDetail entity={entity} latestYear={latestYear} plansByYear={plansByYear} />
      </PageShell>
    </>
  );
}
