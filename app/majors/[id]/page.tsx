import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { MajorDetail } from '@/components/majors/major-detail';
import { trMajorName } from '@/lib/i18n-data';
import { findMajor, readMajorPlansByYears, readMajors } from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readMajors().map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  return { title: entity ? entity.name : '专业详情' };
}

export default async function MajorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  if (!entity) notFound();
  const latestYear = entity.lastYear ?? 2026;
  const plansByYear = readMajorPlansByYears(entity.id, entity.years);

  const nameEn = trMajorName(entity.name, 'en');

  return (
    <PageShell
      fluid
      title={entity.name}
      titleEn={nameEn}
      breadcrumb={[{ href: '/majors', label: '专业库', labelEn: 'Majors' }, { label: entity.name, labelEn: nameEn }]}
    >
      <MajorDetail entity={entity} latestYear={latestYear} plansByYear={plansByYear} />
    </PageShell>
  );
}
