import { PageShell } from '@/components/page-shell';
import { MajorDirectory } from '@/components/majors/major-directory';

export const metadata = {
  title: '本科专业库',
  description: '湖北省普通专升本 203 个本科招生专业按 14 学科门类分类展示，含 2026 计划规模、公办民办院校分布与历年招生人数。',
};

export default function MajorsPage() {
  return (
    <PageShell
      fluid
      title="本科招生专业库"
      description="按学科门类快速浏览 2026 在招与历年全部本科专业，直观对比各专业公办 / 民办招生校数与常见考试科目。"
    >
      <MajorDirectory />
    </PageShell>
  );
}
