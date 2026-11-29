import { PageShell } from '@/components/page-shell';
import { SchoolDirectory } from '@/components/schools/school-directory';

export const metadata = {
  title: '招生院校库',
  description: '湖北省普通专升本 53 所历年招生高校（2026 在招 48 所）真实校徽、2026 招生计划、报名人数、计划报名比与分专业历年人数档案。',
};

export default function SchoolsPage() {
  return (
    <PageShell
      fluid
      title="湖北专升本院校库"
      titleEn="Hubei Universities Directory"
      description="默认展示 2026 在招 48 所高校（公办 17 · 民办 31），可切换查看全部 53 所历年档案。"
      descriptionEn="Showing 48 active universities in 2026 (17 public · 31 private) by default; toggle to browse all 53 historical profiles."
    >
      <SchoolDirectory />
    </PageShell>
  );
}
