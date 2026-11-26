import { PageShell } from '@/components/page-shell';
import { MajorDirectory } from '@/components/majors/major-directory';

export const metadata = { title: '专业查询' };

export default function MajorsPage() {
  return (
    <PageShell
      eyebrow="MAJORS"
      title="专业查询"
      description="203 个专业名称、189 个唯一专业代码。查看开设院校、历年计划、学费与考试科目；支持按专科专业原文反查可报本科专业。"
    >
      <MajorDirectory />
    </PageShell>
  );
}
