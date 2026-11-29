'use client';

// 根据全局专科偏好按需汇总 2026 可报院校与本科专业计数，供院校库与专业库复用。

import { useEffect, useMemo, useState } from 'react';
import { loadPlans, loadVocationalIndex } from './data';
import { buildItems, type PlanRow, type Track } from './query';
import { useZsbPrefs } from './store';
import type { VocationalIndex } from './vocational';

export type EligibleHitSummary = {
  count: number;
  seats: number;
};

export function useEligibleSummary() {
  const { ready, prefs } = useZsbPrefs();
  const juniorMajor = prefs.juniorMajor.trim();
  const track: Track = prefs.track || 'regular';
  const enabled = ready && juniorMajor.length >= 2;

  const [plans26, setPlans26] = useState<PlanRow[] | null>(null);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);

  useEffect(() => {
    if (!enabled || plans26 !== null) return;
    let alive = true;
    Promise.all([loadPlans([2026]), loadVocationalIndex()])
      .then(([rows, idx]) => {
        if (!alive) return;
        setPlans26(rows);
        setVocIndex(idx);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [enabled, plans26]);

  const { bySchool, byMajor, readySummary } = useMemo(() => {
    const sMap = new Map<string, EligibleHitSummary>();
    const mMap = new Map<string, EligibleHitSummary>();
    if (!enabled || !plans26) {
      return { bySchool: sMap, byMajor: mMap, readySummary: false };
    }
    const items = buildItems(plans26, 2026, track, juniorMajor, vocIndex);
    for (const item of items) {
      if (!item.match || item.match === 'no') continue;
      if (item.plan != null && item.plan <= 0) continue;
      const seats = item.plan && item.plan > 0 ? item.plan : 0;

      const sh = sMap.get(item.row.schoolId) ?? { count: 0, seats: 0 };
      sh.count += 1;
      sh.seats += seats;
      sMap.set(item.row.schoolId, sh);

      const mh = mMap.get(item.row.majorId) ?? { count: 0, seats: 0 };
      mh.count += 1;
      mh.seats += seats;
      mMap.set(item.row.majorId, mh);
    }
    return { bySchool: sMap, byMajor: mMap, readySummary: true };
  }, [enabled, plans26, track, juniorMajor, vocIndex]);

  return { juniorMajor, enabled, readySummary, bySchool, byMajor };
}
