'use client';

import { useMemo } from 'react';
import { buildItems, TRACKS, type PlanHistoryPoint, type PlanRow } from './query';
import type { Candidate } from './use-candidate';
import { useVocational } from './use-vocational';

/** 从分专业原始记录生成同口径的历史数据点，缺失人数保持为空。 */
export function historyPoint(row: PlanRow): PlanHistoryPoint {
  return {
    year: row.year,
    total: row.planTotalNum ?? null,
    regular: row.planRegularNum ?? null,
    special: row.planSpecialNum ?? null,
    veteran: row.planVeteranNum ?? null,
    skill: row.planSkillNum ?? null,
    applicants: row.applicantsNum ?? null,
    admitted: row.admittedNum ?? null,
    minScore: row.minScoreNum ?? null,
  };
}

/** 学校和专业详情使用同一查询规则，从已传入的各年计划重建历年记录。 */
export function usePlanMatches(plansByYear: Record<number, PlanRow[]>, year: number, candidate: Candidate) {
  const { juniorMajor: juniorTerm } = candidate;
  const { vocIndex, error, retry, loading } = useVocational(juniorTerm.length >= 2);
  const canMatch = juniorTerm.length >= 2 && Boolean(vocIndex);
  const track = candidate.track;
  const trackLabel = TRACKS.find((option) => option.value === track)!.short;

  const histories = useMemo(() => {
    const map = new Map<string, PlanHistoryPoint[]>();
    // 年份为整数键，按升序遍历。
    for (const rows of Object.values(plansByYear)) {
      for (const row of rows) {
        const id = `${row.schoolId}::${row.majorId}`;
        const points = map.get(id) ?? [];
        points.push(historyPoint(row));
        map.set(id, points);
      }
    }
    return map;
  }, [plansByYear]);

  const plans = useMemo(() => buildItems(
    [...(plansByYear[year - 1] ?? []), ...(plansByYear[year] ?? [])], year, track, canMatch ? juniorTerm : '', vocIndex,
  ).map((item) => ({ ...item, history: histories.get(item.id) })), [plansByYear, year, track, canMatch, juniorTerm, vocIndex, histories]);

  return { plans, juniorTerm, track, trackLabel, canMatch, error, retry, loading, scope: candidate.scope };
}
