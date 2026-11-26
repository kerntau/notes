import { notFound } from 'next/navigation';
import { PageShell } from '@/components/page-shell';
import { MajorDetail } from '@/components/majors/major-detail';
import { findMajor, readMajorEntities } from '@/lib/server/dimensions';

export const dynamicParams = false;

export function generateStaticParams() {
  return readMajorEntities().map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  return { title: entity ? `${entity.name} · 专业详情` : '专业详情' };
}

export default async function MajorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entity = findMajor(id);
  if (!entity) notFound();
  return (
    <PageShell
      fluid
      eyebrow="MAJOR PROFILE"
      title={entity.name}
      description={`${entity.majorCategory ?? '学科门类未标注'} · ${entity.code ?? '代码未公布'} · 在招 ${entity.yearCount} 年。开设院校、历年计划、学费与考试科目。`}
    >
      <MajorDetail entity={entity} />
    </PageShell>
  );
}
