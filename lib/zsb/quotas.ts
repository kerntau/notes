import type { AnnualRow, SchoolEntity } from './data';
import { planOf, schoolCategoryOf, TRACKS, type PlanRow, type Track } from './query';

export type PlanTotals = Record<Track, number | null>;
export type AnnualPlanSummary = Pick<AnnualRow, 'year' | 'planTotal' | 'planRegular' | 'planSpecial' | 'planVeteran'
  | 'planSkill' | 'planRegularPublic' | 'planRegularPrivate' | 'publicSharePct' | 'applicantsRegular'>;
export type SchoolQuota = Pick<SchoolEntity, 'id' | 'name' | 'badge' | 'location'> & {
  type: '公办' | '民办';
  quota: PlanTotals;
  listed: PlanTotals;
};

/** 汇总已列明的数字。只有明确记录零才返回零。 */
export function sumListed(values: (number | null | undefined)[]): number | null {
  return values.reduce<number | null>((sum, value) => value == null || !Number.isFinite(value) ? sum : (sum ?? 0) + value, null);
}

/** 统计每个类别的计划，保留独立的总计划，不用已知分项倒推总数。 */
export function totalsFor(rows: PlanTotals[]): PlanTotals {
  return Object.fromEntries(TRACKS.map(({ value }) => [value, sumListed(rows.map((row) => row[value]))])) as PlanTotals;
}

/** 年度汇总与学校、专业两个层级的数据来源独立。 */
export function provinceQuotas(row: AnnualPlanSummary): PlanTotals {
  return {
    all: row.planTotal, regular: row.planRegular, special: row.planSpecial,
    veteran: row.planVeteran, skill: row.planSkill,
  };
}

/** 当前招生年度的院校名额与专业小计并列，不把未分专业的计划分派给任何一个专业。 */
export function schoolQuotas(schools: SchoolEntity[], plans: PlanRow[]): SchoolQuota[] {
  const grouped = Object.groupBy(plans.filter((row) => row.year === 2026), (row) => row.schoolId);
  return schools.filter((school) => school.isActive2026).map((school) => {
    const { id, name, badge, location } = school;
    const rows = grouped[id] ?? [];
    const listed = Object.fromEntries(TRACKS.map(({ value }) => [value, sumListed(rows.map((row) => planOf(row, value)))])) as PlanTotals;
    return {
      id, name, badge, location, type: schoolCategoryOf(school), listed,
      quota: {
        all: school.latestPlan, regular: school.latestPlanRegular,
        special: school.latestPlanSpecial, veteran: school.latestPlanVeteran, skill: school.latestPlanSkill,
      },
    };
  });
}
