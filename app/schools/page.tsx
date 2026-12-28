import { PageShell } from '@/components/ui/page-shell';
import { SchoolDirectory } from '@/components/schools/school-directory';
import { readSchools, readSearchIndex } from '@/lib/zsb/server';

import { pageMetadata, StructuredData } from '@/lib/zsb/seo';
import { HistoricalIndex } from '@/components/zsb/guide-links';

export const metadata = pageMetadata({
  path: '/schools/',
  title: '湖北专升本院校库 · 招生计划与学费',
  description: '按地区、办学性质和学费浏览湖北普通专升本 53 所历年招生院校，比较 2026 年在招的 48 所院校及其招生专业、计划和报名人数。',
});

/** 静态首屏只传院校列表及检索所需的字段，避免手机端等待完整档案和全站搜索索引。 */
export default function SchoolsPage() {
  const search = new Map(readSearchIndex().schools.map((row) => [row.id, row]));
  const rows = readSchools().map((s) => ({
    id: s.id, name: s.name, badge: s.badge, location: s.location, type: s.type,
    schoolCategory: s.schoolCategory, highlights: s.highlights, search: search.get(s.id),
    lastYear: s.lastYear, isActive2026: s.isActive2026, latestMajorCount: s.latestMajorCount,
    latestPlan: s.latestPlan, latestPlanRegular: s.latestPlanRegular, latestApplicantsRegular: s.latestApplicantsRegular,
    latestPlanRate: s.latestPlanRate, tuitionRange: s.tuitionRange, dormFeeRange: s.dormFeeRange,
    annualCost: s.estimatedAnnualCostRange?.[0], yearCount: s.years.length,
    planDelta: s.latestChanges?.planDelta, prevYear: s.latestChanges?.prevYear,
  }));
  return (
    <PageShell width="wide">
      <StructuredData path="/schools/" name="院校库" />
      <SchoolDirectory rows={rows} />
      <HistoricalIndex kind="schools" rows={rows} />
    </PageShell>
  );
}
