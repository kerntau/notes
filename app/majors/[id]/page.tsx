import { AdmissionReference, admissionSummary } from '@/components/zsb/admission-reference';
import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { notFound } from 'next/navigation';
import { PageShell } from '@/components/ui/page-shell';
import { MajorDetail } from '@/components/majors/major-detail';
import { packPlans } from '@/lib/zsb/plan-archive.mjs';
import { findMajor, readMajorPlansByYears, readMajors } from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readMajors().map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  if (!entity) notFound();
  return pageMetadata({
    path: `/majors/${id}/`,
    title: `${entity.name} · 湖北专升本 · ${entity.lastYear} 年${entity.isActive2026 ? '招生院校与考试科目' : '历史招生档案'}`,
    description: admissionSummary(entity),
  });
}

export default async function MajorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  if (!entity) notFound();
  const latestYear = entity.lastYear ?? 2026;
  const plansByYear = readMajorPlansByYears(entity.id, entity.years);

  return (
    <PageShell width="wide" className="admission-page">
      <StructuredData path={`/majors/${id}/`} name={entity.name} parents={[['专业库', '/majors/']]} />
      <MajorDetail entity={entity} latestYear={latestYear} archive={packPlans(Object.values(plansByYear).flat())} />
      <AdmissionReference entity={entity} />
    </PageShell>
  );
}
