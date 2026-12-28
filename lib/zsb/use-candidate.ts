'use client';

import { useMemo } from 'react';
import { parseJuniorMajor, parseTrack, resolveScope, TRACKS } from './query';
import { useZsbPrefs } from './store';

export const CANDIDATE_QUERY = { major: '', track: '', scope: '', allMajors: '' };

/** 不将“未选择专科”误解为接收者设备里保存的专业。 */
export function candidateSearch(major: string, track: string, scope: string): Record<string, string> {
  return major ? { major, track, scope } : { allMajors: '1', track, scope };
}

/** 分析和历年明细的详情链接沿用已确认的考生信息，传入的具体查询优先。 */
export function usePlanContext(track: string, context?: Record<string, string>) {
  const { prefs } = useZsbPrefs();
  return useMemo(() => context ?? candidateSearch(prefs.juniorMajor, track, prefs.scope), [context, track, prefs.juniorMajor, prefs.scope]);
}

/** 分享页明确给出的考生条件优先于本机偏好，避免换设备后悄悄改用另一专业。 */
export function useCandidate(params = CANDIDATE_QUERY) {
  const { ready, prefs } = useZsbPrefs();
  const juniorMajor = parseJuniorMajor(params, prefs.juniorMajor);
  const scope = resolveScope(params.scope, juniorMajor, params.major ? undefined : prefs.scope);
  const track = parseTrack(params.track, params.major ? 'regular' : prefs.track);
  const trackLabel = TRACKS.find((item) => item.value === track)!.short;
  const snapshot = useMemo(() => ({ major: juniorMajor, track, scope, allMajors: juniorMajor ? '' : '1' }), [juniorMajor, track, scope]);
  return { ready, juniorMajor, scope, track, trackLabel, snapshot };
}

export type Candidate = ReturnType<typeof useCandidate>;
