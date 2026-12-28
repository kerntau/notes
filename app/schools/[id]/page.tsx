import { AdmissionReference, admissionSummary } from '@/components/zsb/admission-reference';
import { absoluteUrl, pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { PageShell } from '@/components/ui/page-shell';
import { notFound } from 'next/navigation';
import { SchoolDetail } from '@/components/schools/school-detail';
import { packPlans } from '@/lib/zsb/plan-archive.mjs';
import {
  findSchool,
  readMethodology,
  readSchoolPlansByYears,
  readSchoolProfile,
  readSchools,
} from '@/lib/zsb/server';

export const dynamicParams = false;

export function generateStaticParams() {
  return readSchools().map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) notFound();
  return pageMetadata({
    path: `/schools/${id}/`,
    title: `${entity.name}专升本 · ${entity.lastYear} 年${entity.isActive2026 ? '招生专业与考试科目' : '历史招生档案'}`,
    description: admissionSummary(entity),
    image: `/images/campus/${id}.webp`, imageAlt: entity.name + '校园实景',
  });
}

export default async function SchoolDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findSchool(id);
  if (!entity) notFound();
  const latestYear = entity.lastYear ?? 2026;
  const plansByYear = readSchoolPlansByYears(entity.id, entity.years);
  const profile = readSchoolProfile(entity.id);
  const methodology = readMethodology();

  return (
    <PageShell width="wide" className="admission-page">
      <StructuredData path={`/schools/${id}/`} name={entity.name} parents={[['院校库', '/schools/']]}
        schema={{
          '@type': 'CollegeOrUniversity', name: entity.name, image: absoluteUrl(`/images/campus/${id}.webp`),
          ...(entity.badge && { logo: absoluteUrl(entity.badge) }),
          ...(entity.website && { url: entity.website }),
        }} />
      <SchoolDetail
        entity={entity}
        profile={profile}
        methodology={methodology}
        latestYear={latestYear}
        archive={packPlans(Object.values(plansByYear).flat())}
      />
      <AdmissionReference entity={entity} />
    </PageShell>
  );
}
