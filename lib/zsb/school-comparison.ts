import type { SchoolEntity } from './data';
import { calcWeightedRate, cleanCourse, type PlanRow, type QueryItem } from './query';

type CountKey = 'planTotalNum' | 'planRegularNum' | 'applicantsNum';

function publishedSum(items: QueryItem[], key: CountKey) {
  let total: number | null = null;
  for (const { row } of items) {
    const value = row[key];
    if (value != null) total = (total ?? 0) + value;
  }
  return total;
}

function tuitionRange(items: QueryItem[]): [number, number] | null {
  const values = items.map(({ row }) => row.tuitionNum).filter((n): n is number => n != null);
  return values.length ? [Math.min(...values), Math.max(...values)] : null;
}

/** 计划与报名分开汇总，比例取两项均有记录的样本，不能用不完整的合计互除。 */
export function summarizeAdmissions(rows: QueryItem[]) {
  const rate = calcWeightedRate(rows);
  return {
    total: publishedSum(rows, 'planTotalNum'),
    regular: publishedSum(rows, 'planRegularNum'),
    applicants: publishedSum(rows, 'applicantsNum'),
    ratePct: rate.ratePct,
    sample: rate.sampleRows,
    partial: rate.sampleRows > 0 && rate.sampleRows < rows.length,
    tuition: tuitionRange(rows),
  };
}

/** 课程名称与分值分开，公共课、专业课保持简章顺序。 */
export function examSubjects(row: PlanRow): string[] {
  const names = [row.examPublicCourse, row.examCourse1, row.examCourse2].map(cleanCourse);
  return [...new Set(names.filter((name): name is string => Boolean(name)))];
}

type SchoolSummary = Pick<SchoolEntity, 'id' | 'planByYear' | 'lastYear' | 'latestPlanRegular' | 'latestApplicantsRegular' | 'latestPlanRate'> & Partial<Pick<SchoolEntity, 'admissionsByYear'>>;

/** 学校单列的退役等名额可能不分配到专业，校级计划优先使用同年学校原表。 */
export function comparisonTotal(school: SchoolSummary, year: number, majorId: string, listed: number | null) {
  if (majorId) return listed;
  const reported = school.admissionsByYear?.[year];
  return reported ? reported.total : school.planByYear[year] ?? listed;
}

/** 同口径的校级普通计划和报名优先配对，缺失时只计算两项都已公布的专业。 */
export function compareSchools(items: QueryItem[], schools: SchoolSummary[], year: number, majorId: string) {
  return schools.map((school) => {
    const { id } = school;
    const rows = items.filter(({ row }) => row.year === year && row.schoolId === id && (!majorId || row.majorId === majorId));
    const match = majorId ? rows[0]?.row : undefined;
    const summary = summarizeAdmissions(rows);
    const reported = !majorId && school.admissionsByYear?.[year];
    const official = !majorId && school.lastYear === year && school.latestPlanRate != null;
    return {
      ...summary, id, count: rows.length,
      total: comparisonTotal(school, year, majorId, summary.total),
      regular: reported ? reported.regular : official ? school.latestPlanRegular : summary.regular,
      applicants: reported ? reported.applicants : official ? school.latestApplicantsRegular : summary.applicants,
      ratePct: reported ? reported.ratePct : official ? school.latestPlanRate : summary.ratePct,
      partial: reported ? !!reported.sample && reported.sample < rows.length : !official && summary.partial,
      regularOnly: !!reported && !!reported.regularOnly,
      score: match?.minScoreNum ?? null,
      examTotal: match?.examTotalScoreNum ?? null,
      admitted: match?.admittedNum ?? null,
      courses: match ? examSubjects(match) : [],
    };
  });
}

/** 优先列出多所候选院校都开设的专业，避免拿不同专业的门槛比较。 */
export function sharedMajors(items: QueryItem[], ids: string[]) {
  const choices = new Map<string, { value: string; label: string; count: number }>();
  for (const { row } of items) {
    if (ids.length && !ids.includes(row.schoolId)) continue;
    const previous = choices.get(row.majorId);
    if (previous) previous.count++;
    else choices.set(row.majorId, { value: row.majorId, label: row.major, count: 1 });
  }
  return [...choices.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-CN'));
}
