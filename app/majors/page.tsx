import { PageShell } from '@/components/ui/page-shell';
import { readMajors, readSearchIndex } from '@/lib/zsb/server';
import { MajorDirectory } from '@/components/majors/major-directory';

import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { HistoricalIndex } from '@/components/zsb/guide-links';

export const metadata = pageMetadata({
  path: '/majors/',
  title: '湖北专升本本科专业库 · 招生院校与考试科目',
  description: '根据专业名、专业代码或考试科目查询湖北普通专升本 203 个历年本科专业，对照各专业的公办和民办院校分布、招生人数和专业课。',
});

export default function MajorsPage() {
  const search = new Map(readSearchIndex().majors.map((entry) => [entry.id, entry]));
  const rows = readMajors().map((major) => ({
    id: major.id, name: major.name, code: major.code, codes: major.codes, examCourses: major.examCourses, courseCounts: major.courseCounts, majorCategory: major.majorCategory,
    topCourses: major.topCourses, isActive2026: major.isActive2026, latestPlan: major.latestPlan, latestPlanRegular: major.latestPlanRegular,
    latestApplicants: major.latestApplicants, latestPlanRate: major.latestPlanRate, latestSchoolCount: major.latestSchoolCount,
    latestPublicSchools: major.latestPublicSchools, latestPublicPlan: major.latestPublicPlan, latestPrivateSchools: major.latestPrivateSchools,
    planTotal: major.planTotal, yearCount: major.yearCount, lastYear: major.lastYear, schoolCount: major.schoolCount,
    search: search.get(major.id),
  }));
  return (
    <PageShell width="wide">
      <StructuredData path="/majors/" name="本科专业库" />
      <MajorDirectory rows={rows} />
      <HistoricalIndex kind="majors" rows={rows} />
    </PageShell>
  );
}
