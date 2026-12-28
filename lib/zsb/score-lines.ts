import type { SchoolLineRow } from './data';
import type { PlanRow } from './query';
import { formatNumber } from './metrics';

/** 已纳入库的转载站单独标注，避免误把转载当作院校直接发布。 */
export function scoreSourceLabel(url: string): string {
  return /^https?:\/\/(?:[\w-]+\.)*xdf\.cn\//i.test(url) ? '转载' : '公告';
}

/** 个别来源按控制线反推满分，只展示推算属性，不推定省里另有统一分数规定。 */
export function displayExamLine(line: string): string {
  return line.replace('150分卷，满分为省控30%规则推导', '卷面满分 150 分为推算值');
}

/** 单科线随所选本科专业精确到当年招生记录，不用该校其他专业的满分、最低分或门槛填空。 */
export function subjectLines(schools: SchoolLineRow[], plans: PlanRow[], id: string): SchoolLineRow[] {
  if (!id) return schools;
  const rows = new Map(plans.filter((row) => row.year === 2026 && row.majorId === id).map((row) => [row.schoolId, row]));
  return schools.flatMap((school): SchoolLineRow[] => {
    const row = rows.get(school.schoolId);
    if (!row) return [];
    const score = row.minScoreNum;
    const estimated = row.examLine?.includes('推导');
    return [{
      ...school,
      totalScoreText: row.examTotalScoreNum == null ? '未列明' : formatNumber(row.examTotalScoreNum) + ' 分' + (estimated ? '（推算）' : ''),
      singleCourseLine: row.examLine || '该专业未列明',
      minScoreRange: score == null ? null : [score, score],
      sourceUrl: row.scoreSourceUrl ?? null,
    }];
  });
}
