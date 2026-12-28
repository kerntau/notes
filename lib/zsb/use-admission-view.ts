'use client';

import { useMemo } from 'react';
import { useUrlParams } from '@/lib/use-url-params';
import { CANDIDATE_QUERY, useCandidate } from './use-candidate';
import { offersTrack, supportsCourses, parseSchoolType, type PlanRow, type QueryItem, type Track } from './query';
import { availableSorts, planSortOptions, type SortMode } from './plan-list';

const defaults = {
  ...CANDIDATE_QUERY, tab: 'majors', q: '', matrixQ: '', type: 'all', view: 'cards', course: '',
  sort: '', reverse: '', metric: 'plan', year: '', eligible: '', fromYear: '', includeEmpty: '',
};
type Metric = 'plan' | 'applicants' | 'rate';
type View = 'cards' | 'courses' | 'matrix';

/** 详情分区共用一组地址参数，返回列表或分享链接时保留年份、检索与筛选条件。 */
export function useAdmissionView(plansByYear: Record<number, PlanRow[]>, latestYear: number) {
  const { params, update } = useUrlParams(defaults);
  const availableYears = useMemo(() => Object.keys(plansByYear).map(Number).sort((a, b) => b - a), [plansByYear]);
  const stored = useCandidate(params);
  const candidate = params.track || stored.juniorMajor ? stored : {
    ...stored, track: 'all' as const, trackLabel: '全部', snapshot: { ...stored.snapshot, track: 'all' as const },
  };
  const year = Number(params.year);
  const selectedYear = availableYears.includes(year) ? year : (availableYears[0] ?? latestYear);
  const withCourses = supportsCourses(candidate.track, selectedYear);
  const viewMode: View = params.view === 'matrix' || (params.view === 'courses' && withCourses) ? params.view : 'cards';
  const matrixMetric: Metric = params.metric === 'applicants' || params.metric === 'rate' ? params.metric : 'plan';
  return {
    availableYears, selectedYear, matrixMetric, viewMode, candidate,
    missingYear: /^\d{4}$/.test(params.year) && year !== selectedYear ? year : null,
    withCourses, keyword: params.q, matrixKeyword: params.matrixQ, course: withCourses ? params.course : '', onlyEligible: params.eligible === '1',
    includeEmpty: params.includeEmpty === '1' && offersTrack(candidate.track, selectedYear),
    setIncludeEmpty: (include: boolean) => update({ includeEmpty: include ? '1' : '' }),
    typeFilter: parseSchoolType(params.type), tab: params.tab,
    sort: params.sort, reverse: params.reverse === '1',
    setSort: (sort: string, reverse = false) => update({ sort: sort === 'plan' ? '' : sort, reverse: reverse ? '1' : '' }),
    setTrack: (track: string) => update({
      track, sort: '', reverse: '', includeEmpty: '',
      ...((track === 'skill' || track === 'veteran') && { course: '', view: 'cards' }),
    }),
    setTab: (tab: string) => update({ tab }),
    setSelectedYear: (value: number) => update({
      year: value === latestYear ? '' : String(value), course: '', fromYear: '',
      ...(!supportsCourses(candidate.track, value) && viewMode === 'courses' && { view: 'cards' }),
    }),
    selectCourse: (course: string) => update({ course, q: '', view: 'cards' }),
    selectBar: (value: number) => update({ tab: 'majors', year: value === latestYear ? '' : String(value), view: 'cards', course: '', fromYear: '' }),
    setKeyword: (q: string) => update(viewMode === 'matrix' ? { matrixQ: q } : { q, course: '' }),
    setOnlyEligible: (flag: boolean) => update({ eligible: flag ? '1' : '', ...(flag ? candidate.snapshot : {}) }),
    setTypeFilter: (type: string) => update({ type }),
    setViewMode: (view: View) => update({ view }),
    fromYear: Number(params.fromYear) || selectedYear,
    setFromYear: (value: number) => update({ fromYear: value === selectedYear ? '' : String(value) }),
    setMatrixMetric: (metric: Metric) => update({ metric }),
    reset: () => update({ type: 'all', q: '', matrixQ: '', course: '', eligible: '', includeEmpty: '', sort: '', reverse: '', track: 'all' }),
  };
}

export type AdmissionView = ReturnType<typeof useAdmissionView>;

/** 明细和分组共用排序，考生类别或年份切换后剔除无可比数据的指标。 */
export function admissionOrder(visible: QueryItem[], view: AdmissionView, track: Track) {
  if (!offersTrack(track, view.selectedYear)) visible = [];
  const missing = visible.filter(({ plan }) => plan == null).length;
  const zero = visible.filter(({ plan }) => plan === 0).length;
  const items = !view.includeEmpty && (missing || zero) ? visible.filter(({ plan }) => plan != null && plan > 0) : visible;
  const choices = availableSorts(items, track);
  const sort = choices.find((entry) => entry.value === view.sort)?.value ?? 'plan';
  const reverse = sort === (view.sort || 'plan') && view.reverse;
  const options = planSortOptions(choices);
  return {
    items, missing, zero, sort, reverse, options, count: items.length,
    onChange: (value: string) => view.setSort(value.replace(/^-/, ''), value.startsWith('-')),
    onOrder: (value: SortMode) => view.setSort(value, value === sort && !reverse),
  };
}

export type AdmissionOrder = ReturnType<typeof admissionOrder>;
