import { useEffect, useMemo, useState } from 'react';
import { loadPlanYear, type SchoolLineRow } from '@/lib/zsb/data';
import { subjectLines } from '@/lib/zsb/score-lines';
import type { PlanRow } from '@/lib/zsb/query';

export const scoreDefaults = { schoolType: 'all', school: '', subject: '', scores: 'lines', table: '', field: '', program: '' };

/** 浏览校级控制线无需加载年度明细，选中本科专业后再取同一版招生表。 */
export function useScoreLines(schools: SchoolLineRow[], subject: string) {
  const [plans, setPlans] = useState<PlanRow[]>();
  const [error, setError] = useState(false);
  const requested = !!subject;
  useEffect(() => {
    if (!requested || plans || error) return;
    let active = true;
    loadPlanYear(2026).then((rows) => {
      if (active) setPlans(rows);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [requested, plans, error]);
  const rows = useMemo(() => subjectLines(schools, plans ?? [], subject), [subject, schools, plans]);
  return { rows, loading: requested && !plans && !error, error: requested && error, retry: () => setError(false) };
}
