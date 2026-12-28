'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { FilterOptions } from '@/components/ui/filter-options';
import { LoadingRows } from '@/components/ui/loading-rows';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPercent } from '@/lib/zsb/metrics';
import { useMediaQuery } from '@/lib/use-media-query';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { SelectField } from '@/components/ui/select';
import { ArrowLeft, ArrowRight, BrandMark, ChartNoAxesCombined, ChevronDown, LayoutGrid, Rows, School, SlidersHorizontal } from '@/components/ui/icons';
import { groupVocationalCatalog, resolveJuniorMajor } from '@/lib/zsb/vocational';
import { useVocational } from '@/lib/zsb/use-vocational';
import { useUrlParams } from '@/lib/use-url-params';
import {
  extractJuniorMajors,
  buildProvinceBenchmark,
  inactivePlanConditions,
  testFilter,
  TRACKS,
} from '@/lib/zsb/query';
import { AdaptiveDialog, DialogBody, DialogFrame } from '@/components/ui/adaptive-dialog';
import { PlanTable } from '@/components/zsb/plan-table';
import { candidateSearch } from '@/lib/zsb/use-candidate';
import { availableSorts, groupSchools, planSortOptions, planSummary, PLAN_VIEWS, sortedPlans, type SortMode, type ViewMode } from '@/lib/zsb/plan-list';
import { UnmatchedVerifyPanel } from './unmatched-verify-panel';
import { useZsbPrefs } from '@/lib/zsb/store';
import { AppliedConditions } from './applied-conditions';
import { SchoolResults } from './school-results';
import { MajorNavigator, MajorOverview } from './major-navigator';
import { ScopeMenu } from './scope-menu';
import { NoPlans } from './no-plans';
import { ErrorState } from '@/components/ui/feedback';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { MajorSummaryGrid, buildMajorSummaries } from './major-summary-grid';
import type { AnnualPlanSummary } from '@/lib/zsb/quotas';
import { PlanCoverage } from './plan-coverage';
import { resetFilters, schoolTypePatch, URL_DEFAULTS, useEligiblePlans, usePlanPreferences, type EligibleParams, type ScopeTab } from '@/lib/zsb/use-eligible-plans';

const PlanFilters = dynamic(() => import('./plan-filters').then((m) => m.PlanFilters), {
  loading: () => <DialogBody><LoadingRows rows={4} /></DialogBody>,
});

const MAJOR_SORTS = [
  { value: 'relevance', label: '对口优先' },
  { value: 'schools', label: '院校最多' },
  { value: 'public', label: '公办最多' },
  { value: 'plan', label: '计划最多' },
];
const VIEW_ICONS = { list: Rows, majors: LayoutGrid, schools: School };
const shortSortLabels: Record<string, string> = { score: '最低分↑', '-score': '最低分↓', rate: '比值最高', '-rate': '比值最低' };

/** 首次渲染、加载、就绪共用导航与内容网格，保留标题位置和触控目标。 */
function QueryFrame({ navigation, children, rail }: { navigation: ReactNode; children: ReactNode; rail?: ReactNode }) {
  return (
    <div className={cn('min-w-0', rail && 'lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-10')}>
      <div className="relative min-w-0">
        {navigation}
        {children}
      </div>
      {rail}
    </div>
  );
}

/** 以专科专业匹配招生计划，筛选面板中的改动确认后生效。 */
export function EligibleExplorer({ annual }: { annual: AnnualPlanSummary[] }) {
  const { params, update: writeParams, push, ready: urlReady, externalSeq } = useUrlParams(URL_DEFAULTS);
  const [panel, setPanel] = useState<{ params: EligibleParams; quick: boolean; open: boolean; sequence: number }>();
  const [overlay, setOverlay] = useState<'major' | 'target' | 'stats' | 'pending' | null>(null);
  const [inputMajor, setInputMajor] = useState('');
  const { ready: prefsReady } = useZsbPrefs();

  const viewMode: ViewMode = params.view === 'schools' || params.view === 'majors' ? params.view : 'list';
  const narrow = useMediaQuery('(max-width: 639px)');
  const desktop = useMediaQuery('(min-width: 1200px)');
  const listPosition = useRef<{ id: string; top: number; pushed: boolean } | null>(null);
  const { vocIndex, catalog, loading: catalogLoading, error: catalogError, retry } = useVocational();
  const vocGroups = useMemo(() => catalog ? groupVocationalCatalog(catalog.items) : [], [catalog]);
  const pageSize = params.size === '60' || params.size === '100' ? Number(params.size) : 30;

  const {
    data, raw, schoolById, loading, error, retryPlans, conditions, year, track, juniorMajor, filters, scopeTab, result,
    allItems, listed, target, missingSchool, missingTarget, strictUnrestrictedIds, selectedSchoolId, conditionalUnrestrictedItems,
  } = useEligiblePlans(params, urlReady && prefsReady, vocIndex);
  usePlanPreferences(urlReady && prefsReady, { juniorMajor, track, year, scopeTab });
  const { majorPool } = result;
  const focusedMajorId = params.focus;
  const groupedBySchool = viewMode === 'schools' && !target;
  const sorts = useMemo(() => {
    const options = availableSorts(result.list, track);
    return groupedBySchool ? options.filter(({ value }) => value === 'plan' || value === 'tuition' || value === 'rate') : options;
  }, [result.list, track, groupedBySchool]);
  const sortMode = sorts.find((s) => s.value === params.sort)?.value ?? 'plan';
  const reverse = params.reverse === '1' && sortMode === (params.sort || 'plan');
  const changeSort = (sort: string, flipped: boolean) => {
    update({ sort: sort === 'plan' ? '' : sort, reverse: flipped ? '1' : '' });
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const sync = () => {
      if (window.location.hash !== '#major-search') return;
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      setInputMajor('');
      setOverlay('major');
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [externalSeq]);

  function closeFilters() {
    setPanel((current) => current?.open ? { ...current, open: false } : current);
  }

  useEffect(closeFilters, [externalSeq]);

  const trackShort = TRACKS.find((t) => t.value === track)?.short ?? '普通';

  const juniorDict = useMemo(() => extractJuniorMajors(raw.filter((r) => r.year === year)), [raw, year]);

  const benchmark = useMemo(() => buildProvinceBenchmark(allItems), [allItems]);

  const ordinary = track === 'regular' || track === 'all';
  const currentParams = { ...params, ...inactivePlanConditions(track, year, params.tier), tab: scopeTab, major: juniorMajor, allMajors: juniorMajor ? '' : '1', track, year: String(year) };
  const update = (patch: Partial<EligibleParams>) => writeParams({ ...currentParams, ...patch, page: '' });

  const setScopeTab = (next: ScopeTab) => {
    showResults();
    update({ tab: next });
  };

  // 范围数字使用已确认的学校、本科专业及其他筛选，切换后条数与列表一致。
  const tabCounts = useMemo(() => {
    const counts = { matched: 0, unrestricted: 0, all: 0 };
    for (const item of allItems) {
      if (focusedMajorId && item.row.majorId !== focusedMajorId) continue;
      if (selectedSchoolId && item.row.schoolId !== selectedSchoolId) continue;
      if (!testFilter(item, filters)) continue;
      counts.all += 1;
      if (item.match === 'yes' || item.match === 'category') counts.matched += 1;
      if (strictUnrestrictedIds.has(item.id)) {
        counts.unrestricted += 1;
      }
    }
    return counts;
  }, [allItems, filters, strictUnrestrictedIds, selectedSchoolId, focusedMajorId]);

  const sorted = useMemo(() => sortedPlans(result.list, sortMode, track, reverse), [result.list, sortMode, track, reverse]);

  const majorSorts = juniorMajor ? MAJOR_SORTS : MAJOR_SORTS.slice(1);
  const majorOrder = majorSorts.find((item) => item.value === params.majorOrder)?.value ?? majorSorts[0].value;
  const majorSummaries = useMemo(() => {
    const summaries = buildMajorSummaries(majorPool === result.list ? sorted : majorPool);
    if (majorOrder === 'relevance') return summaries;
    const order = majorOrder === 'schools' ? 'schoolCount' : majorOrder === 'public' ? 'publicSchools' : 'totalSeats';
    return summaries.sort((a, b) => b[order] - a[order]);
  }, [majorPool, result.list, sorted, majorOrder]);

  // 从专业列表进入院校清单后，返回时恢复原来的阅读位置和焦点。
  useEffect(() => {
    const saved = listPosition.current;
    if (!saved) return;
    if (focusedMajorId) {
      window.scrollTo({ top: 0 });
      document.getElementById('eligible-target')?.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: saved.top });
      document.getElementById(`eligible-major-${saved.id}`)?.querySelector('button')?.focus({ preventScroll: true });
    }
  }, [focusedMajorId]);

  const selectTarget = (id: string) => {
    setOverlay(null);
    if (id === focusedMajorId) return;
    const saved = listPosition.current;
    if (!id && saved?.pushed) {
      window.history.back();
    } else if (focusedMajorId) {
      update({ focus: id });
      window.scrollTo({ top: 0 });
    } else {
      const top = window.scrollY;
      const pushed = push({ ...currentParams, focus: id, page: '' });
      listPosition.current = { id, top, pushed };
    }
  };

  const fullGroups = useMemo(
    () => groupedBySchool ? groupSchools(sorted, sortMode, reverse) : null,
    [sorted, groupedBySchool, sortMode, reverse],
  );
  const paginationTotal = viewMode === 'majors' && !target ? majorSummaries.length : fullGroups?.length ?? sorted.length;
  const lastPage = Math.max(1, Math.ceil(paginationTotal / pageSize));
  const page = Math.min(lastPage, Math.max(1, Number.parseInt(params.page, 10) || 1));
  const start = (page - 1) * pageSize;
  const expanded = params.expanded.split(',').filter((key) => key && fullGroups?.some((group) => group.key === key));
  const entries = useMemo(() => sorted.slice(start, start + pageSize), [sorted, start, pageSize]);
  const context = useMemo(() => candidateSearch(juniorMajor, track, scopeTab), [juniorMajor, track, scopeTab]);
  const ViewIcon = VIEW_ICONS[viewMode];
  const tableProps = {
    schools: schoolById, track, trackShort, sort: sortMode, showMatch: scopeTab !== 'unrestricted' && !!juniorMajor,
    reverse,
    onOrder: groupedBySchool || narrow ? undefined : (value: SortMode) => changeSort(value, value === sortMode && !reverse),
    context,
    layout: narrow ? 'list' as const : 'directory' as const,
  };

  const openMajor = () => {
    setInputMajor('');
    setOverlay('major');
  };

  const chooseMajor = (major: string) => {
    setInputMajor(major);
    if (!major || !resolveJuniorMajor(major, vocIndex).isStandard) return;
    applyMajor(major);
  };

  const showResults = () => {
    listPosition.current = null;
    window.scrollTo({ top: 0 });
  };

  function applyMajor(major: string) {
    setOverlay(null);
    setInputMajor('');
    if (major === juniorMajor) return;
    showResults();
    update({ major, focus: '', allMajors: major ? '' : '1', school: '', tab: major ? 'matched' : 'all' });
  }

  const openFilters = (quick: boolean) => {
    setPanel((previous) => ({ params: currentParams, quick, open: true, sequence: (previous?.sequence ?? 0) + 1 }));
  };
  const applyFilters = (next: Partial<EligibleParams>) => {
    closeFilters();
    showResults();
    update(next);
  };
  const reset = () => applyFilters(resetFilters(currentParams));

  const showMajors = viewMode === 'majors' && !target;
  const changeView = (next: string) => {
    showResults();
    update({ focus: '', view: next === 'list' ? '' : next });
  };
  const labels = conditions.labels;
  const activeFilterCount = labels.length + Number(filters.schoolType !== 'all');
  const diag = result.diagnostics;
  const analysisHref = useMemo(() => {
    const sp = new URLSearchParams(conditions.search);
    if (juniorMajor) sp.set('major', juniorMajor);
    else sp.set('allMajors', '1');
    sp.set('track', track);
    sp.set('year', String(year));
    sp.set('tab', scopeTab);
    if (filters.schoolType !== 'all') sp.set('type', filters.schoolType);
    const qs = sp.toString();
    return `/analysis/${qs ? `?${qs}` : ''}`;
  }, [juniorMajor, track, filters.schoolType, scopeTab, conditions, year]);

  const pending = useMemo(() => {
    const conditional = juniorMajor || scopeTab === 'unrestricted'
      ? conditionalUnrestrictedItems.filter((item) => !target || item.row.majorId === target.majorId) : [];
    const restricted = new Set(conditional.map((item) => item.id));
    const vague = result.unmatchedVague.filter((item) => !restricted.has(item.id));
    const unavailable = result.unmatchedUnavailable;
    return { conditional, vague, unavailable, count: conditional.length + vague.length + unavailable.length };
  }, [result, conditionalUnrestrictedItems, target, juniorMajor, scopeTab]);

  const startSearch = !juniorMajor && !target;
  const trackLabel = TRACKS.find((opt) => opt.value === track)?.label;
  const pendingCatalog = !!catalogError || !urlReady || !prefsReady || catalogLoading || !catalog || !vocIndex;
  const navigation = (
    <div className={cn('eligible-nav flex items-center justify-between gap-2', startSearch && 'is-entry')}>
      {target ? (
        <button type="button" aria-label="返回全部专业" onClick={() => selectTarget('')}
          className="flex min-h-11 items-center gap-1 text-sm font-semibold hover:text-primary sm:hidden">
          <ArrowLeft size={18} aria-hidden />全部专业
        </button>
      ) : (
        <Link prefetch={false} href="/" aria-label="湖北专升本实录首页"
          className="-ml-2 flex size-11 shrink-0 items-center justify-center sm:hidden">
          <BrandMark size={27} aria-hidden />
        </Link>
      )}
      <h1 className={cn('eligible-title page-title', target ? 'sr-only' : !startSearch && 'sm:sr-only')}>
        <span className="max-[374px]:sr-only">湖北</span>专升本可报专业查询
      </h1>
      {pendingCatalog ? <Skeleton className="ml-auto h-6 w-24 shrink-0" /> : (
        <button type="button" onClick={() => openFilters(true)} aria-haspopup="dialog" aria-label={`切换年份和考生类别，${year}${narrow ? ' · ' + (track === 'skill' ? '免试' : trackShort) : ' 年 · ' + trackLabel}`}
          className="tnum ml-auto flex min-h-11 shrink-0 items-center gap-1 rounded-md text-xs font-medium text-secondary-foreground hover:text-primary sm:text-sm">
          <span className="sm:hidden">{year} · {track === 'skill' ? '免试' : trackShort}</span>
          <span className="hidden sm:inline">{year} 年 · {trackLabel}</span>
          <ChevronDown size={14} aria-hidden />
        </button>
      )}
    </div>
  );
  if (pendingCatalog) {
    return (
      <div className="min-w-0">
        <QueryFrame navigation={navigation}>
          <div key="catalog-loading" className="catalog-pending mt-3 space-y-4 sm:mt-5">
            {catalogError ? (
              <ErrorState title="无法查询招生计划" message={catalogError}
                action={<Button onClick={retry} variant="outline">重新加载</Button>} />
            ) : (
              <>
                <Skeleton className="h-11 w-full sm:w-1/2" />
                <Skeleton className="h-6 w-3/4 sm:w-1/3" />
                <LoadingRows rows={7} />
              </>
            )}
          </div>
        </QueryFrame>
      </div>
    );
  }

  const standardMajor = juniorMajor ? resolveJuniorMajor(juniorMajor, vocIndex) : null;

  const summary = !sorted.length ? '暂无匹配计划' : planSummary(sorted, result.seats, track === 'all' ? '总计划' : trackShort + '计划');
  const targetTitle = target?.major || (missingTarget ? '所选本科专业' : majorSummaries.length ? `${majorSummaries.length} 个本科专业` : '全部专业');
  const navigatorProps = { summaries: majorSummaries, selected: target?.majorId, choose: selectTarget };
  const showNavigator = desktop && !showMajors && (!!target || !!majorSummaries.length);

  return (
    <div className="min-w-0">
      <QueryFrame navigation={navigation} rail={showNavigator && (
        <aside className="major-rail" aria-label="本科专业导航">
          <h2 className="flex items-center justify-between gap-1 font-bold text-md">本科专业
            <span className="tnum text-xs font-normal text-muted-foreground">共 {majorSummaries.length} 个</span>
          </h2>
          <MajorNavigator {...navigatorProps} />
        </aside>
      )}>
        <div className={cn('eligible-heading', startSearch && 'eligible-start')}>
          {startSearch ? (
            <>
              <JuniorMajorPicker
                majorOnly inline value={inputMajor} onCommit={chooseMajor}
                vocIndex={vocIndex} vocGroups={vocGroups} extraDict={juniorDict} submitLabel="查可报"
              />
              {inputMajor && <Button onClick={() => applyMajor(inputMajor)}>按简章原文查询</Button>}
            </>
          ) : (
          <div className="eligible-route" role="group" aria-label="当前可报范围">
            <button type="button" aria-haspopup="dialog" onClick={openMajor}
              aria-label={juniorMajor ? `切换专科专业，当前为${juniorMajor}` : '选择专科专业'}
              className="query-part text-foreground hover:text-primary">
              <span>{juniorMajor || '选择专科专业'}</span>
              <ChevronDown size={16} className="text-muted-foreground" aria-hidden />
            </button>
            {!loading && !error && (
              <span className="inline-flex min-w-0 items-center gap-2 sm:gap-3">
                <ArrowRight size={21} aria-hidden className="shrink-0 text-muted-foreground" />
                <button type="button" id="eligible-target" aria-haspopup="dialog" aria-label={`选择本科专业，当前为${targetTitle}`}
                  className="query-part text-primary hover:text-accent-foreground" onClick={() => setOverlay('target')}>
                  <span>{!target && majorSummaries.length > 0
                    ? <>{majorSummaries.length} 个<span className="max-[385px]:hidden">本科</span>专业</> : targetTitle}</span>
                  <ChevronDown size={16} aria-hidden />
                </button>
              </span>
            )}
          </div>
          )}
          {!loading && !error && (
            <>
              <div className="eligible-summary">
                {startSearch && (
                  <button type="button" id="eligible-target" aria-haspopup="dialog" onClick={() => setOverlay('target')}
                    className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary">
                    {targetTitle}<ChevronDown size={14} aria-hidden />
                  </button>
                )}
                <button type="button" aria-haspopup="dialog" aria-label={`${result.schools} 所院校，${summary}，查看招生统计`} onClick={() => setOverlay('stats')}
                  className="eligible-stats group flex min-h-11 items-center gap-1.5 rounded-md text-left hover:text-primary sm:gap-2.5">
                  <span aria-live="polite" aria-atomic="true" className="tnum text-sm text-muted-foreground max-[365px]:text-caption sm:text-base">
                    <strong className="text-foreground">{result.schools}</strong> 所院校
                    <span className="mx-2.5 inline-block h-3 border-l border-input align-middle sm:mx-3" />
                    <span className="font-medium text-secondary-foreground">{summary}</span>
                  </span>
                  <ChartNoAxesCombined size={16} aria-hidden className="text-primary max-[358px]:hidden" />
                </button>
                {!startSearch && (
                  <Link prefetch={false} href={analysisHref} className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary max-[360px]:text-caption">
                    择校分析<ArrowRight size={15} />
                  </Link>
                )}
                {target && !desktop && (
                  <button type="button" onClick={() => selectTarget('')}
                    className="hidden min-h-11 items-center gap-1 text-sm font-medium text-primary sm:flex">
                    <ArrowLeft size={15} aria-hidden />全部专业
                  </button>
                )}
              </div>
              <ScopeMenu current={scopeTab} counts={tabCounts} hasMajor={!!juniorMajor} onlyPositive={filters.onlyPositive}
                choose={setScopeTab} pending={pending.count} verify={() => setOverlay('pending')} />
            </>
          )}
        </div>

        {!loading && !error && (
          <div className="eligible-tools">
            <div role="group" aria-label="院校性质" className="eligible-kinds">
              {(['all', '公办', '民办'] as const).map((type) => {
                const selected = filters.schoolType === type;
                return (
                  <button type="button" key={type} aria-pressed={selected}
                    aria-label={type === 'all' ? '全部院校' : `只看${type}`} className="school-kind"
                    onClick={() => applyFilters(schoolTypePatch(selected ? 'all' : type, params.tier))}>
                    <span>{type === 'all' ? '全部' : type}</span>
                  </button>
                );
              })}
            </div>
            <div className="eligible-actions flex min-w-0 items-center gap-3">
              {narrow && !target && (
                <SelectField label="展示方式" isLabelHidden value={viewMode} onChange={changeView} options={PLAN_VIEWS}
                  variant="ghost" containerClassName="eligible-view"
                  renderValue={(option) => <span className="flex items-center gap-1"><ViewIcon size={17} aria-hidden />
                    <span className="max-[374px]:hidden">{option.label === '招生明细' ? '明细' : option.label.slice(1)}</span></span>} />
              )}
              {!narrow && !target && (
                <FilterOptions label="展示方式" options={PLAN_VIEWS} value={viewMode} onChange={changeView} size="sm" />
              )}
              {!showMajors && sorts.length > 1 && (
                <SelectField label="排序方式" isLabelHidden value={reverse ? '-' + sortMode : sortMode} options={planSortOptions(sorts)}
                  renderValue={(opt) => narrow ? shortSortLabels[opt.value] ?? opt.label : opt.label}
                  onChange={(value) => changeSort(value.replace(/^-/, ''), value.startsWith('-'))}
                  variant="ghost" containerClassName="eligible-order" />
              )}
              {showMajors && (
                <SelectField label="专业排序" isLabelHidden value={majorOrder} options={majorSorts}
                  onChange={(majorOrder) => applyFilters({ majorOrder })}
                  variant="ghost" containerClassName="eligible-order" />
              )}
              <button type="button" onClick={() => openFilters(false)} aria-haspopup="dialog" aria-label={labels.length ? `筛选 ${labels.length}` : '筛选'}
                className={cn('eligible-filter', labels.length > 0 && 'text-primary')}>
                <SlidersHorizontal size={19} aria-hidden />
                <span className="hidden min-[455px]:inline">筛选</span>
                {labels.length > 0 && <span className="filter-badge tnum" aria-hidden>{labels.length}</span>}
              </button>
            </div>
          </div>
        )}
        <AppliedConditions tags={conditions.tags} update={applyFilters} clear={reset} />
        <div className="space-y-1 py-2 text-xs text-[var(--c-warn-fg)] empty:hidden">
          {scopeTab === 'all' && result.matchCounts.exception > 0 && (
            <p className="text-muted-foreground">含 {result.matchCounts.exception} 条仅排除其他大类的计划，标为「排除项外」。</p>
          )}
          {standardMajor && !standardMajor.isStandard && <p>专科目录未收录该名称，仅按简章原文匹配。请核对专科专业。</p>}
          {filters.maxTuition != null && filters.maxTuition >= 6000 && !filters.publishedTuitionOnly && filters.schoolType !== '民办' && <p>含未单列学费的公办计划，实际学费请核对简章。</p>}
          {!loading && !error && <PlanCoverage annual={annual} year={year} track={track} listed={listed} />}
          {year === 2020 && (track === 'regular' || track === 'special') && (
            <p>部分公办院校未分列普通与专项计划，可切换至「全部计划」查看合计。</p>
          )}
          {!filters.onlyPositive && <p>含零名额与未公布计划，仅供查阅。</p>}
        </div>
        {error ? (
          <ErrorState title="数据加载失败" message={error} action={<Button onClick={retryPlans} variant="outline">重新加载</Button>} />
        ) : loading ? (
          <div className="min-h-[80svh]"><LoadingRows rows={7} /></div>
        ) : (
          <div className="flex min-w-0 flex-col gap-4">
            {sorted.length === 0 ? (
              <NoPlans items={allItems} year={year} missingTarget={missingTarget} missingSchool={missingSchool} filters={filters} scope={scopeTab}
                filtered={activeFilterCount > 0} target={target?.major} update={applyFilters} reset={reset} />
            ) : (
              <div className="space-y-4">
                {showMajors ? (
                  <MajorSummaryGrid summaries={majorSummaries.slice(start, start + pageSize)} track={track}
                    label={track === 'all' ? '总计划' : trackShort + '计划'} onSelectMajor={selectTarget} />
                ) : fullGroups ? (
                  <SchoolResults groups={fullGroups.slice(start, start + pageSize)} table={tableProps}
                    expanded={expanded} toggle={(key) => writeParams({
                      ...currentParams,
                      expanded: (expanded.includes(key) ? expanded.filter((id) => id !== key) : [...expanded, key]).join(','),
                    })} />
                ) : (
                  <PlanTable {...tableProps} items={entries} mode={target ? 'school' : 'both'} />
                )}

                {paginationTotal > 30 && (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <Pagination
                      label={showMajors ? '本科专业分页' : fullGroups ? '招生院校分页' : '招生计划分页'}
                      page={page}
                      pageSize={pageSize}
                      totalItems={paginationTotal}
                      pageSizeOptions={[30, 60, 100]}
                      onPageSizeChange={(size) => {
                        update({ size: size === 30 ? '' : String(size) });
                        showResults();
                      }}
                      onPageChange={(next) => {
                        writeParams({ ...currentParams, page: next === 1 ? '' : String(next) });
                        showResults();
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {target && (
              <MajorOverview target={target} items={result.list} context={tableProps.context} diagnostics={diag} track={track}
                course={filters.exactCourse ? filters.courseQuery : ''}
                selectCourse={(course) => applyFilters({ course, exactCourse: course ? '1' : '' })} />
            )}
          </div>
        )}
      </QueryFrame>

      <AdaptiveDialog title="选择本科专业" open={overlay === 'target'} close={() => setOverlay(null)} width={450}>
        <div className="flex h-full max-h-[70dvh] flex-col">
          <MajorNavigator {...navigatorProps} />
        </div>
      </AdaptiveDialog>

      <AdaptiveDialog
        title="选择专科专业"
        focusInput
        open={overlay === 'major'}
        close={() => setOverlay(null)}
        footer={juniorMajor && (
          <div className="flex w-full items-center justify-between gap-2 text-sm">
            <span className="min-w-0 break-words">当前专科　{juniorMajor}</span>
            <Button onClick={() => applyMajor('')} variant="secondary">清除专业</Button>
          </div>
        )}
      >
        <JuniorMajorPicker
          majorOnly
          value={inputMajor}
          onCommit={chooseMajor}
          vocIndex={vocIndex}
          vocGroups={vocGroups}
          extraDict={juniorDict}
        />
        {inputMajor && (
          <Button className="mt-3" onClick={() => applyMajor(inputMajor)}>按简章原文查询</Button>
        )}
      </AdaptiveDialog>

      {panel && (
        <DialogFrame title={panel.quick ? '年份与考生类别' : '筛选招生计划'} open={panel.open} close={closeFilters}
          fitContent={panel.quick} width={panel.quick ? 500 : undefined}>
          <PlanFilters key={panel.sequence} initial={panel.params} quick={panel.quick} source={data} vocIndex={vocIndex}
            close={closeFilters} confirm={applyFilters} />
        </DialogFrame>
      )}

      <AdaptiveDialog title={`待核实 · ${pending.count} 条`} open={overlay === 'pending'} close={() => setOverlay(null)}>
        <UnmatchedVerifyPanel {...pending} context={tableProps.context} schoolById={schoolById} />
      </AdaptiveDialog>

      <AdaptiveDialog fitContent title="招生统计" open={overlay === 'stats'} close={() => setOverlay(null)}>
        <div className="tnum space-y-4 text-sm text-[var(--c-fg-sub)]">
          <p>{year} 年 · {trackLabel} · {target && target.major + ' · '}共 {result.list.length} 条计划</p>
          {juniorMajor && (
            <p className="leading-6">
              “列名”表示简章列出你的专科专业或代码，“专业类”和“大类”按简章指定的层级匹配。“不限”表示未限制专科专业，其他条件请核对简章。
            </p>
          )}
          <table className="w-full text-right">
            <thead>
              <tr className="text-[var(--c-muted-fg)]">
                <th className="text-left font-medium">招生指标</th>
                <th className="font-medium">当前结果</th>
                <th className="font-medium">全省</th>
              </tr>
            </thead>
            <tbody>
              {([
                ['公办计划占比', diag.publicSeatSharePct, benchmark.publicSharePct],
                ['计划报名比', diag.weightedRatePct, benchmark.overallRatePct],
                ['公办计划报名比', diag.publicWeightedRatePct, benchmark.publicRatePct],
                ['民办计划报名比', diag.privateWeightedRatePct, benchmark.privateRatePct],
              ] as const).slice(0, ordinary && year >= 2021 ? 4 : 1).map(([label, current, province]) => (
                <tr key={label} className="border-t border-[var(--c-border)]">
                  <th className="py-2.5 text-left font-normal">{label}</th>
                  <td className="font-bold text-[var(--c-fg)]">{formatPercent(current)}</td>
                  <td>{formatPercent(province)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs leading-5">民办含独立学院。{ordinary && year >= 2021 ? '计划报名比只统计普通计划与普通网报人数均已公布的专业，不能代表实际录取率。' : '公办计划占比按已公布的分专业名额计算。'}</p>
          <Button className="w-full" asChild><Link prefetch={false} href={analysisHref}>进入 {year} 年择校分析<ArrowRight size={16} /></Link></Button>
        </div>
      </AdaptiveDialog>
    </div>
  );
}
