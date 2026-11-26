import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { SchoolDetail } from '@/components/schools/school-detail';
import { findSchool, readSchoolEntities } from '@/lib/server/dimensions';

export const dynamicParams = false;

export function generateStaticParams() {
  return readSchoolEntities().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  return { title: entity ? `${entity.name} · 院校详情` : '院校详情' };
}

export default async function SchoolDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) notFound();
  return (
    <PageShell
      fluid
      eyebrow="SCHOOL PROFILE"
      title={entity.name}
      description={`${entity.type ?? '性质未标注'} · ${entity.location ?? '所在地未公布'} · 在招 ${entity.years.length} 年。历年计划、专业、学费、考试科目与来源。`}
    >
      <SchoolDetail entity={entity} />
    </PageShell>
  );
}
