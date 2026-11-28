import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { SchoolDetail } from '@/components/schools/school-detail';
import { findSchool, readSchoolPlansByYears, readSchools } from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readSchools().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  return { title: entity ? entity.name : '院校详情' };
}

export default async function SchoolDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) notFound();
  const latestYear = entity.lastYear ?? 2026;
  const plansByYear = readSchoolPlansByYears(entity.id, entity.years);

  return (
    <PageShell fluid title={entity.name}>
      <SchoolDetail entity={entity} latestYear={latestYear} plansByYear={plansByYear} />
    </PageShell>
  );
}
