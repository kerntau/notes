import { PageShell } from '@/components/page-shell';
import { SchoolDirectory } from '@/components/schools/school-directory';

export const metadata = { title: '院校查询' };

export default function SchoolsPage() {
  return (
    <PageShell
      eyebrow="SCHOOLS"
      title="院校查询"
      description="53 所院校实体（归并 59 个历史校名）。查看历年计划、招生专业、学费、考试科目与来源；点击院校进入详情。"
    >
      <SchoolDirectory />
    </PageShell>
  );
}
