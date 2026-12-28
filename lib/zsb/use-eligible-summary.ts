'use client';

// 根据全局专科偏好按需汇总 2026 可报院校与本科专业计数，供院校库与专业库复用。

import { useEffect, useMemo, useState } from 'react';
import { loadPlans } from './data';
import { buildItems, isInScope, SCOPE_LABELS, type PlanRow } from './query';
import { useUrlParams } from '@/lib/use-url-params';
import { CANDIDATE_QUERY, useCandidate } from './use-candidate';
import { useVocational } from './use-vocational';

export type EligibleHitSummary = {
  count: number;
  seats: number;
};

/** 按所选考生类别统计已有明确名额的院校和专业。 */
export function useEligibleSummary(active = true, params?: typeof CANDIDATE_QUERY) {
  const { ready, juniorMajor, scope, track, trackLabel, snapshot } = useCandidate(params);
  const enabled = active && ready && juniorMajor.length >= 2;

  const [plans26, setPlans26] = useState<PlanRow[] | null>(null);
  const { vocIndex, error, retry } = useVocational(enabled);
  const [planError, setPlanError] = useState(false);

  useEffect(() => {
    if (!enabled || plans26 || planError) return;
    let active = true;
    loadPlans([2026])
      .then((rows) => { if (active) setPlans26(rows); })
      .catch(() => { if (active) setPlanError(true); });
    return () => { active = false; };
  }, [enabled, plans26, planError]);

  const summary = useMemo(() => {
    const sMap = new Map<string, EligibleHitSummary>();
    const mMap = new Map<string, EligibleHitSummary>();
    const readySummary = Boolean(enabled && plans26 && vocIndex);
    const items = enabled && plans26 && vocIndex
      ? buildItems(plans26, 2026, track, juniorMajor, vocIndex).filter((item) => isInScope(item, scope))
      : [];
    for (const item of items) {
      const seats = item.plan;
      const sh = sMap.get(item.row.schoolId) ?? { count: 0, seats: 0 };
      sh.count += 1;
      sh.seats += seats;
      sMap.set(item.row.schoolId, sh);

      const mh = mMap.get(item.row.majorId) ?? { count: 0, seats: 0 };
      mh.count += 1;
      mh.seats += seats;
      mMap.set(item.row.majorId, mh);
    }
    return { bySchool: sMap, byMajor: mMap, readySummary, items };
  }, [enabled, plans26, track, juniorMajor, vocIndex, scope]);

  return {
    ...summary, snapshot, juniorMajor, enabled, track, trackLabel,
    matching: enabled && !summary.readySummary && !error && !planError, scopeLabel: SCOPE_LABELS[scope],
    error: error ?? (enabled && planError ? '招生计划加载失败，暂时无法统计可报范围。' : null),
    retry: () => {
      if (error) retry();
      setPlanError(false);
    },
  };
}

/** 两个目录共享有效招生状态和考生条件。进入仅看可报时把匹配条件写到链接中。 */
export function useDirectoryQuery<T extends Record<string, string> & { status: string; eligible: string }>(defaults: T) {
  const { params: raw, update } = useUrlParams({ ...defaults, ...CANDIDATE_QUERY });
  const params = useMemo(() => {
    const status = ['stopped', 'all'].includes(raw.status) ? raw.status : 'active';
    return { ...raw, status, eligible: status !== 'stopped' && raw.eligible === '1' ? '1' : '' };
  }, [raw]);
  const summary = useEligibleSummary(params.status !== 'stopped', params);
  const write = (patch: Partial<T>) => {
    const status = patch.status ?? params.status;
    const eligible = status !== 'stopped' && (patch.eligible ?? params.eligible) === '1' ? '1' : '';
    const filters = eligible && summary.enabled ? summary.snapshot : CANDIDATE_QUERY;
    update({ ...patch, status, eligible, ...filters } as Partial<typeof raw>);
  };
  const onlyEligible = params.eligible === '1';
  const detailQuery = onlyEligible && summary.enabled ? { eligible: '1', ...summary.snapshot } : undefined;
  return { params, write, onlyEligible, detailQuery, summary };
}
