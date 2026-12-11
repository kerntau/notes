import { notFound } from 'next/navigation';
import { SchoolDetail } from '@/components/schools/school-detail';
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
  return { title: entity ? `${entity.name} · 院校全景档案` : '院校详情' };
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
    <SchoolDetail
      entity={entity}
      profile={profile}
      methodology={methodology}
      latestYear={latestYear}
      plansByYear={plansByYear}
    />
  );
}
