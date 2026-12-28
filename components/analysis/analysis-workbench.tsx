'use client';

import { CompareButton } from '@/components/schools/compare/provider';

import { Tooltip } from '@/components/ui/tooltip';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Details } from '@/components/ui/details';
import { SearchField } from '@/components/ui/search-field';
import { PageHeader } from '@/components/ui/page-header';
import { fuzzyMatchFields } from '@/lib/zsb/search';
import { FilterOptions } from '@/components/ui/filter-options';
import { LoadingRows } from '@/components/ui/loading-rows';
import { Panel } from '@/components/ui/panel';
import { StatusTag } from '@/components/ui/status-tag';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { useMediaQuery } from '@/lib/use-media-query';
import { pixel, proportional } from '@/components/ui/data-table';
import { DataTable, type DataColumn } from '@/components/ui/data-table';
import { ArrowRight, ChevronRight, Search } from '@/components/ui/icons';
import { SectionTabs } from '@/components/ui/section-tabs';
import type { AnnualPlanSummary } from '@/lib/zsb/quotas';
import { PlanCoverage } from '@/components/eligible/plan-coverage';
import { PLAN_CONDITIONS, URL_DEFAULTS as PLAN_DEFAULTS, schoolTypePatch, useEligiblePlans, usePlanPreferences, type ScopeTab } from '@/lib/zsb/use-eligible-plans';
import {
  buildCourseClusters,
  buildExamStructureStats,
  buildRateTiers,
  buildScopeVerificationList,
  buildTrackHistorySeries,
  buildTuitionCompetitionTiers,
  type CourseCluster,
} from '@/lib/zsb/analysis';
import {
  CHART_COLORS,
  formatNumber as fmt,
  formatPercent,
  percentOf,
  POLICY_MARK_LINES,
  getRateVisual,
} from '@/lib/zsb/metrics';
import {
  buildProvinceBenchmark,
  inactivePlanConditions,
  supportsCourses,
  trackExamNote,
  INITIAL_FILTERS,
  runQuery,
  testFilter,
  extractJuniorMajors,
  PLAN_QUERY,
  TRACKS,
  type QueryFilters,
  type Track,
} from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import { groupVocationalCatalog } from '@/lib/zsb/vocational';
import { useVocational } from '@/lib/zsb/use-vocational';
import { useUrlParams } from '@/lib/use-url-params';
import { PlanTable } from '@/components/zsb/plan-table';
import { ErrorState } from '@/components/ui/feedback';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';
import { NoPlans } from '@/components/eligible/no-plans';
import { AppliedConditions } from '@/components/eligible/applied-conditions';
import { AnalysisOverview } from './analysis-overview';
import './analysis.css';
import { AnalysisFilters } from './analysis-filters';
import { CourseSummary } from './course-summary';

const CostComparison = dynamic(() => import('./cost-comparison').then((m) => m.CostComparison), {
  loading: () => <LoadingRows rows={6} />,
});
const PlanChanges = dynamic(() => import('./plan-changes').then((m) => m.PlanChanges), {
  loading: () => <LoadingRows rows={6} />,
});

const URL_DEFAULTS = {
  ...PLAN_QUERY, section: '', change: '', exam: '', trend: '', expense: '', budget: '', costGroup: '', order: '', subjectName: '',
};

function buildEligibleUrl(
  base: { major: string; track: Track; year: number; type: QueryFilters['schoolType']; tab: ScopeTab; search: Record<string, string> },
  extra: Record<string, string> = {},
): string {
  const sp = new URLSearchParams({ tab: base.tab, view: 'list', year: String(base.year), track: base.track });
  for (const [key, value] of Object.entries(base.search)) if (value) sp.set(key, value);
  if (base.major) sp.set('major', base.major);
  else sp.set('allMajors', '1');
  if (extra.course) sp.set('exactCourse', '1');
  if (base.type !== 'all') sp.set('type', base.type);
  for (const [k, v] of Object.entries(extra)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  return `/eligible/${qs ? `?${qs}` : ''}`;
}

function CourseComparison({ courseClusters, trackShort, baseParams, subject, setSubject }: {
  subject: string;
  setSubject: (value: string) => void;
  courseClusters: CourseCluster[];
  trackShort: string;
  baseParams: Parameters<typeof buildEligibleUrl>[0];
}) {
  const desktop = useMediaQuery('(min-width: 1024px)');
  const [expandedCourses, setExpandedCourses] = useState<string[]>([]);
  const [showAllCourses, setShowAllCourses] = useState(false);

  const toggleCourseExpand = (course: string) => {
    setExpandedCourses((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course],
    );
  };

  const matching = useMemo(() => {
    const query = subject.trim();
    return query ? courseClusters.filter((cluster) => fuzzyMatchFields([cluster.course], query)) : courseClusters;
  }, [subject, courseClusters]);
  const visibleClusters = showAllCourses ? matching : matching.slice(0, 12);

  const renderExpanded = (cluster: CourseCluster) => (
    <div className="min-w-0 space-y-2 whitespace-normal sm:rounded-lg sm:bg-muted sm:p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-[var(--c-fg)]">
          共 {cluster.items.length} 条计划，优先展示公办院校
        </span>
        <Link prefetch={false}
          href={buildEligibleUrl(baseParams, { course: cluster.course })}
          className="inline-flex min-h-11 items-center gap-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
        >
          查看招生明细 <ArrowRight size={15} aria-hidden />
        </Link>
      </div>
      <div className="overflow-hidden rounded-md bg-card">
        <PlanTable items={cluster.items} mode="both" track={baseParams.track} trackShort={trackShort} />
      </div>
    </div>
  );

  const courseColumns: DataColumn<CourseCluster>[] = [
    {
      header: '专业课名称',
      key: 'course',
      width: proportional(1, { minWidth: 172 }),
      renderCell: (c) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button aria-expanded={expandedCourses.includes(c.course)} onClick={() => toggleCourseExpand(c.course)} className="h-auto max-w-full py-2 text-left whitespace-normal" variant="ghost" size="sm">
            {c.course}
          </Button>
          {c.hasMath && <StatusTag color="orange" className="m-0 text-sm">数学类</StatusTag>}
        </div>
      ),
    },
    {
      header: '招生院校',
      key: 'schools',
      sortValue: (row) => row.schools,
      width: pixel(192),
      renderCell: (c) => (
        <span className="tnum text-sm">
          <strong className="text-[var(--c-fg)]">{c.schools} 校</strong>
          <span className="ml-1.5 text-[var(--c-muted-fg)]">
            公办 {c.publicSchools} · 民办 {c.privateSchools}
          </span>
        </span>
      ),
    },
    {
      header: `${trackShort}计划`,
      key: 'seats',
      sortValue: (row) => row.seats,
      align: 'end',
      width: pixel(156),
      renderCell: (c) => (
        <span className="tnum text-sm">
          <strong className="tnum text-sm text-[var(--c-fg)]">{fmt(c.seats)}</strong>
          <span className="ml-1 text-[var(--c-muted-fg)]">人 · {c.rows} 条</span>
        </span>
      ),
    },
    {
      header: '普通计划报名比',
      key: 'rate',
      sortValue: (row) => row.weightedRatePct,
      align: 'end',
      width: pixel(136),
      renderCell: (c) => {
        const rv = getRateVisual(c.weightedRatePct);
        return (
          <Tooltip content={rv.hint}>
            <span className={cn('tnum cursor-help text-sm font-bold', rv.textClass)}>
              {formatPercent(c.weightedRatePct)}
            </span>
          </Tooltip>
        );
      },
    },
    {
      header: '科目稳定性',
      key: 'stable',
      align: 'end',
      width: pixel(152),
      renderCell: (c) => (
        <span className="tnum text-sm text-[var(--c-fg-sub)]">
          稳定 {c.stableCount}/{c.rows}
          {c.changedCount > 0 && (
            <StatusTag color="orange" className="ml-1.5 mr-0 text-sm">变 {c.changedCount}</StatusTag>
          )}
        </span>
      ),
    },
    {
      header: '操作',
      key: 'act',
      align: 'end',
      width: pixel(90),
      renderCell: (c) => (
        <Link prefetch={false}
          href={buildEligibleUrl(baseParams, { course: c.course })}
          className="text-sm font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
        >
          看明细
        </Link>
      ),
    },
  ];

  return (
    <Panel
      flush
      title="同考专业课的院校"
      extra={
        <SearchField
          label="搜索专业课"
          placeholder={`搜索 ${courseClusters.length} 门专业课`}
          isLabelHidden
          hasClear
          startIcon={<Search size={17} aria-hidden />}
          value={subject}
          onChange={(value) => { setSubject(value); setShowAllCourses(false); }}
          containerClassName="min-w-0 w-full sm:w-64"
        />
      }
    >
      {courseClusters.length === 0 ? (
        <p className="p-6 text-center text-sm text-[var(--c-muted-fg)]">当前筛选范围未公布专业课名称。</p>
      ) : (
        <>
          <p className="px-4 pb-3 text-sm text-[var(--c-muted-fg)] sm:px-6">
            {subject.trim() && `匹配 ${matching.length} 门。 `}同名科目的考纲与教材可能不同，展开可比较各校要求。
          </p>
          {matching.length === 0 ? (
            <EmptyState title="没有匹配的专业课" action={<Button onClick={() => setSubject('')} variant="outline">清空搜索</Button>} />
          ) : desktop ? (
            <DataTable<CourseCluster>
              label="同考专业课与备选院校"
              idKey="course"
              columns={baseParams.track === 'all' || baseParams.track === 'regular' ? courseColumns : courseColumns.filter((column) => column.key !== 'rate')}
              data={matching}
              limit={showAllCourses ? undefined : 12}
              expansion={{
                expandedKeys: new Set(expandedCourses),
                onToggle: toggleCourseExpand,
                getRowKey: (cluster) => cluster.course,
                getRowLabel: (cluster) => cluster.course,
                renderExpanded,
              }}
            />
          ) : (
            <ul className="divide-y divide-[var(--c-border)] px-4 sm:px-5">
              {visibleClusters.map((cluster) => (
                <li key={cluster.course} className="py-2">
                  <Details
                    isOpen={expandedCourses.includes(cluster.course)}
                    onOpenChange={() => toggleCourseExpand(cluster.course)}
                    trigger={<CourseSummary cluster={cluster} trackLabel={trackShort} />}
                    inline
                  >
                    {expandedCourses.includes(cluster.course) && renderExpanded(cluster)}
                  </Details>
                </li>
              ))}
            </ul>
          )}
          {matching.length > 12 && (
            <div className="flex justify-center border-t border-[var(--c-border)] py-2.5">
              <Button onClick={() => setShowAllCourses((v) => !v)} variant="ghost">
                {showAllCourses ? '仅看前 12 门' : `展开全部 ${matching.length} 门专业课`}
              </Button>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

/** 按所选专业和院校范围展示招生概况、科目、费用和变化。 */
export function AnalysisWorkbench({ annual }: { annual: AnnualPlanSummary[] }) {
  const { params, update: writeParams, ready: urlReady } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady } = useZsbPrefs();

  const { vocIndex, catalog, loading: catalogLoading, error: catalogError, retry } = useVocational();
  const vocGroups = useMemo(() => catalog ? groupVocationalCatalog(catalog.items) : [], [catalog]);

  const criteria = useMemo(() => ({ ...PLAN_DEFAULTS, ...params }), [params]);
  const {
    year, listed, target, missingTarget, missingSchool, selectedSchoolId, raw, loading, error, retryPlans, filters, scopeTab, conditions, result, allItems, juniorMajor, track,
  } = useEligiblePlans(criteria, urlReady && prefsReady, vocIndex);
  usePlanPreferences(urlReady && prefsReady, { juniorMajor, track, year, scopeTab });
  const { schoolType } = filters;

  const historyChartMode = params.trend === 'demand' ? 'demand' : 'split';
  const section = params.section === 'exams' || params.section === 'costs' || params.section === 'changes'
    ? params.section : 'overview';
  const stacked = useMediaQuery('(max-width: 1023px)');
  const examTab = params.exam === 'structure' ? 'structure' : 'courses';
  const queryResult = useMemo(() => filters.onlyPositive ? result : runQuery(result.list, INITIAL_FILTERS), [filters.onlyPositive, result]);
  const missing = result.list.filter((item) => item.plan == null).length;
  const zero = result.list.length - queryResult.list.length - missing;
  const juniorDict = useMemo(() => extractJuniorMajors(raw), [raw]);

  const matchedItems = queryResult.list;
  const diag = queryResult.diagnostics;
  const withCourses = supportsCourses(track, year);
  const ordinary = track === 'regular' || track === 'all';
  const benchmark = useMemo(() => buildProvinceBenchmark(allItems), [allItems]);

  const rateTiers = useMemo(() => ordinary && section === 'overview' ? buildRateTiers(matchedItems) : [], [matchedItems, section, ordinary]);
  const courseClusters = useMemo(
    () => withCourses && section === 'exams' && examTab === 'courses' ? buildCourseClusters(matchedItems) : [],
    [matchedItems, section, examTab, withCourses],
  );
  const structureStats = useMemo(() => buildExamStructureStats(matchedItems), [matchedItems]);
  const tuitionTiers = useMemo(
    () => section === 'costs' ? buildTuitionCompetitionTiers(matchedItems) : [],
    [matchedItems, section],
  );

  const scopeVerify = useMemo(
    () => section === 'changes' && scopeTab !== 'unrestricted'
      ? buildScopeVerificationList(allItems.filter((item) => (!target || target.majorId === item.row.majorId)
        && (!selectedSchoolId || selectedSchoolId === item.row.schoolId) && testFilter(item, filters, 'matchLevels')), juniorMajor, schoolType)
      : { vague: [], unavailable: [] },
    [allItems, juniorMajor, schoolType, filters, scopeTab, section, target, selectedSchoolId],
  );

  const trackHistory = useMemo(
    () => section === 'overview' ? buildTrackHistorySeries(matchedItems, annual, track) : [],
    [matchedItems, annual, track, section],
  );

  const update = (patch: Partial<typeof URL_DEFAULTS>) => {
    writeParams({ major: juniorMajor, allMajors: juniorMajor ? '' : '1', track, tab: scopeTab, year: String(year),
      ...inactivePlanConditions(track, year, params.tier), ...patch });
  };

  const handleMajorCommit = (next: string) => {
    update({ major: next.trim(), allMajors: next.trim() ? '' : '1', tab: next.trim() ? 'matched' : 'all', school: '', focus: '' });
  };


  const trackShort = TRACKS.find((t) => t.value === track)?.short ?? '普通';
  const baseParams = { major: juniorMajor, track, year, type: schoolType, tab: scopeTab, search: { ...conditions.search, includeEmpty: '' } };

  const province = !target && !juniorMajor && schoolType === 'all' && scopeTab === 'all' && !conditions.labels.length;
  const isProvinceMode = track === 'regular' && province;
  const planLabel = track === 'all' ? '总计划' : trackShort + '计划';
  const chartRows = isProvinceMode
    ? annual.filter((r) => r.year <= year).map((r) => ({
        year: r.year,
        publicPlan: r.planRegularPublic,
        privatePlan: r.planRegularPrivate,
        comparablePlan: r.planRegular,
        applicants: r.applicantsRegular,
        sharePct: r.publicSharePct,
      }))
    : trackHistory.filter((r) => r.year <= year).map((r) => ({
        year: r.year,
        publicPlan: r.publicPlan,
        privatePlan: r.privatePlan,
        comparablePlan: r.comparablePlan,
        applicants: r.applicants,
        sharePct: r.provinceSharePct,
      }));

  if (catalogError || !urlReady || !prefsReady || catalogLoading || !vocIndex || !catalog) {
    return (
      <div key="analysis-loading" className="catalog-pending space-y-3 sm:space-y-5">
        <PageHeader title="湖北专升本择校分析" />
        {catalogError
          ? <ErrorState message={catalogError} action={<Button onClick={retry} variant="outline">重新加载</Button>} />
          : <LoadingRows rows={9} />}
      </div>
    );
  }

  return (
    <div className="analysis-page flex min-w-0 flex-col gap-3 sm:gap-5">
      <PageHeader
        title="择校分析"
        actions={
          <>
            <CompareButton year={year} label="对比"
              candidates={[...new Set(matchedItems.map(({ row }) => row.schoolId))]} />
            <Button variant="secondary" asChild>
              <Link prefetch={false} href={buildEligibleUrl({ ...baseParams, search: conditions.search })}>招生明细<ArrowRight size={16} aria-hidden /></Link>
            </Button>
          </>
        }
      />
      <AnalysisFilters
        major={juniorMajor}
        scope={{ track, year: String(year), type: schoolType, tab: scopeTab }}
        onMajorChange={handleMajorCommit}
        onScopeChange={({ track: candidate, year: nextYear, type, tab }) => update({
          year: nextYear,
          ...schoolTypePatch(type, params.tier), track: candidate, tab,
          ...inactivePlanConditions(candidate, Number(nextYear), params.tier),
          ...(!supportsCourses(candidate, Number(nextYear)) && { exam: '', subjectName: '' }),
          ...(candidate === 'regular' || candidate === 'all' ? {} : {
            rateBand: '', ...(params.tier === 'relaxed' && { tier: '' }),
            ...(params.costGroup === 'relaxed' && { costGroup: '' }),
          }),
          school: type === schoolType ? params.school : '',
        })}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
      />

      <AppliedConditions tags={[...(target ? [{ key: 'focus' as const, label: target.major }] : []), ...conditions.tags]}
        update={update} clear={() => update({ ...PLAN_CONDITIONS, includeEmpty: '', focus: '' })} />
      {!loading && !error && missing + zero > 0 && (
        <p role="status" className="tnum text-sm leading-relaxed text-secondary-foreground">
          招生明细中{missing > 0 && <>{fmt(missing)} 条未分列{trackShort}名额</>}{!!missing && !!zero && '，'}
          {zero > 0 && <>{fmt(zero)} 条明确为零</>}。以下分析只统计已公布正数名额的计划。
        </p>
      )}
      {error ? <ErrorState title="数据加载失败" message={error} action={<Button onClick={retryPlans} variant="outline">重新加载</Button>} /> : loading ? (
        <LoadingRows rows={8} />
      ) : !matchedItems.length && result.list.length ? (
        <EmptyState title={missing === result.list.length ? '该范围的名额未分列' : '没有已公布的正数名额'}
          description={`${year} 年收录 ${result.schools} 所院校的 ${fmt(result.list.length)} 条明细，没有可用于比较的${planLabel}。`}
          action={<Button variant="outline" onClick={() => update({ track: 'all', includeEmpty: '' })}>查看各类总计划</Button>} />
      ) : matchedItems.length === 0 ? (
        <NoPlans items={allItems} year={year} missingSchool={missingSchool} missingTarget={missingTarget} filters={filters} scope={scopeTab} target={target?.major}
          filtered={conditions.tags.length > 0 || schoolType !== 'all'} update={update}
          reset={() => update({ ...PLAN_CONDITIONS, includeEmpty: '', type: '' })} />
      ) : (
        <>
          <SectionTabs
            ariaLabel="择校分析内容"
            activeKey={section}
            onChange={(value) => update({ section: value === 'overview' ? '' : value })}
            items={[
              { key: 'overview', label: '招生概况', mobileLabel: '概况' },
              { key: 'exams', label: withCourses ? '考试科目' : track === 'skill' ? '免试资格' : '考试要求', mobileLabel: withCourses ? '科目' : '要求' },
              { key: 'costs', label: '费用比较', mobileLabel: '费用' },
              { key: 'changes', label: withCourses ? '招生与考试变化' : '招生变化', mobileLabel: '变化' },
            ]}
            className="sticky top-[var(--header-h)] z-20 border-border bg-background/95 backdrop-blur-md"
            panelClassName="analysis-content space-y-5 pt-4 sm:space-y-7 sm:pt-6"
          >
            <PlanCoverage annual={annual} year={year} track={track} listed={listed} analysis />
            {section === 'overview' && (
              <>
                <AnalysisOverview order={params.order} onOrder={(order) => update({ order })} diag={diag} baseline={benchmark} province={province}
                  schools={queryResult.schools} seats={queryResult.seats} items={matchedItems} label={planLabel} track={track} />
                <Panel
                  className="analysis-history"
                  title={isProvinceMode ? '全省历年普通计划' : '历年' + planLabel}
                  extra={track === 'regular' && (
                    <FilterOptions<'split' | 'demand'>
                      label="历年对比指标"
                      size="sm"
                      value={historyChartMode}
                      onChange={(mode) => update({ trend: mode === 'demand' ? mode : '' })}
                      options={[
                        { value: 'split', label: '公办与民办' },
                        { value: 'demand', label: isProvinceMode ? '公办计划与占比' : '计划与报名' },
                      ]}
                    />
                  )}
                >
                  <p className="mb-4 text-caption text-[var(--c-muted-fg)] sm:text-sm">
                    {isProvinceMode
                      ? '普通计划按院校性质汇总，不含专项、退役士兵和技能免试名额。'
                      : `${chartRows[0]?.year ?? 2016}—${year} 年，回看本次筛选的院校与专业。清单按当年条件重查，与图中样本可能不同。`}
                  </p>
                  {track !== 'regular' || historyChartMode === 'split' ? (
                    <SimpleChart range
                      height={stacked ? 225 : 280}
                      unit="人"
                      markLines={POLICY_MARK_LINES}
                      yearHref={(selectedYear) => buildEligibleUrl({ ...baseParams, year: selectedYear })}
                      xData={chartRows.map((r) => r.year)}
                      series={[
                        { name: '公办计划', data: chartRows.map((r) => r.publicPlan), type: 'bar', stack: 'h', color: CHART_COLORS.public },
                        { name: '民办计划', data: chartRows.map((r) => r.privatePlan), type: 'bar', stack: 'h', color: CHART_COLORS.private },
                      ]}
                    />
                  ) : (
                    <SimpleChart range
                      height={stacked ? 225 : 280}
                      unit="人"
                      markLines={POLICY_MARK_LINES}
                      yearHref={(selectedYear) => buildEligibleUrl({ ...baseParams, year: selectedYear })}
                      xData={chartRows.map((r) => r.year)}
                      series={
                        isProvinceMode
                          ? [
                              { name: '公办普通计划', data: chartRows.map((r) => r.publicPlan), type: 'bar', color: CHART_COLORS.public },
                              { name: '公办占比', data: chartRows.map((r) => r.sharePct), type: 'line', unit: '%', color: CHART_COLORS.applicants },
                            ]
                          : [
                              { name: '可比普通计划', data: chartRows.map((r) => r.comparablePlan), type: 'bar', color: CHART_COLORS.plan },
                              { name: '可比普通报名人数', data: chartRows.map((r) => r.applicants), type: 'line', color: CHART_COLORS.applicants },
                            ]
                      }
                    />
                  )}
                </Panel>
                {ordinary && diag.weightedRateSampleRows > 0 && <section className="rate-distribution tnum">
                  <h2>按普通计划报名比分组</h2>
                  <p>共 {fmt(matchedItems.length)} 条招生计划，按条数计算占比。计划报名比不能代表实际录取率。</p>
                  <ul>
                    {rateTiers.map((tier) => {
                      const details = (
                        <>
                          <span>{tier.label}</span>
                          <span className="comparison-bar" aria-hidden>
                            <i className={tier.dotClass} style={{ width: tier.count / matchedItems.length * 100 + '%' }} />
                          </span>
                          <strong>{formatPercent(percentOf(tier.count, matchedItems.length))}</strong>
                          <span>{fmt(tier.count)} 条 · {fmt(tier.seats)} 人</span>
                          <span>公办 {tier.publicCount} 条 · 民办 {tier.privateCount} 条</span>
                        </>
                      );
                      return (
                        <li key={tier.level}>
                          {tier.count ? (
                            <Link prefetch={false} href={buildEligibleUrl(baseParams, { rateBand: tier.level, sort: 'rate' })}>
                              {details}
                              <ChevronRight size={16} aria-hidden />
                              <span className="sr-only">查看招生明细</span>
                            </Link>
                          ) : <div>{details}</div>}
                        </li>
                      );
                    })}
                  </ul>
                </section>}
              </>
            )}

            {section === 'exams' && !withCourses && (
              <section className="space-y-3">
                <h2>{year} 年 · {track === 'skill' ? '技能大赛免试' : track === 'veteran' ? '退役大学生士兵' : '考试要求'}</h2>
                <p className="max-w-2xl text-base leading-relaxed text-secondary-foreground">{trackExamNote(track, year)}</p>
                <Link prefetch={false} href={`/trends/?tab=policy2026&year=${year}&part=${track === 'skill' ? 'eligibility' : 'exam'}`}
                  className="inline-flex min-h-11 items-center gap-1 font-medium text-primary">
                  查阅当年报考政策<ArrowRight size={15} aria-hidden />
                </Link>
                <PlanTable items={matchedItems.slice(0, 8)} mode="both" track={track} trackShort={trackShort} />
                {matchedItems.length > 8 && <Button variant="outline" asChild>
                  <Link prefetch={false} href={buildEligibleUrl(baseParams)}>查看全部 {fmt(matchedItems.length)} 条招生计划</Link>
                </Button>}
              </section>
            )}
            {section === 'exams' && withCourses && (
              <>
                <FilterOptions<'courses' | 'structure'>
                  label="考试科目分析方式"
                  value={examTab}
                  onChange={(value) => update({ exam: value === 'structure' ? value : '' })}
                  size="sm"
                  options={[
                    { value: 'courses', label: '按专业课找学校' },
                    { value: 'structure', label: '按考试要求筛选' },
                  ]}
                />
                {examTab === 'courses' ? (
                  <CourseComparison
                    key={JSON.stringify(baseParams)}
                    courseClusters={courseClusters} subject={params.subjectName}
                    setSubject={(subjectName) => update({ subjectName })}
                    trackShort={trackShort}
                    baseParams={baseParams}
                  />
                ) : (
                  <Panel
                    title="按备考条件找院校"
                    extra={ordinary && <span className="text-sm text-muted-foreground">百分比为普通计划与网报人数之比</span>}
                  >
                    <div className="grid gap-5 lg:grid-cols-3 lg:gap-7">
                      {[
                        { title: '英语分值占比', items: structureStats.scoreTiers },
                        { title: '专业课门数', items: structureStats.courseCountTiers },
                        { title: '是否考数学', items: structureStats.mathTiers },
                      ].map((group) => (
                        <div key={group.title} className="min-w-0">
                          <h3 className="border-b border-border pb-3 text-base font-semibold">{group.title}</h3>
                          <div className="divide-y divide-[var(--c-border)]">
                            {group.items.map((b) => {
                              const rv = getRateVisual(b.weightedRatePct);
                              return (
                                <div
                                  key={b.key}
                                  className="px-1 py-4 text-sm"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-bold text-[var(--c-fg)]">{b.label}</span>
                                    {ordinary && <span className={cn('tnum shrink-0 font-bold', rv.textClass)}>
                                      {formatPercent(b.weightedRatePct)}
                                    </span>}
                                  </div>
                                  <p className="mt-1 text-[var(--c-muted-fg)]">{b.hint}</p>
                                  <div className="tnum mt-2 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[var(--c-fg-sub)]">
                                      <strong className="text-[var(--c-fg)]">{b.schools}</strong> 校 ·{' '}
                                      <strong className="text-[var(--c-fg)]">{fmt(b.seats)}</strong> 人
                                      <span className="ml-1 text-[var(--c-muted-fg)]">
                                        （公办 {b.publicCount} 条，民办 {b.privateCount} 条）
                                      </span>
                                    </span>
                                    {b.count > 0 && (
                                      <Link prefetch={false}
                                        href={buildEligibleUrl(baseParams, b.eligibleParams)}
                                        className="inline-flex min-h-11 items-center gap-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                                      >
                                        看明细 <ArrowRight size={15} aria-hidden />
                                      </Link>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Panel>
                )}
              </>
            )}

            {section === 'costs' && (
              <CostComparison items={matchedItems} tiers={tuitionTiers} settings={params}
                update={update} track={track} trackShort={trackShort} />
            )}
            {section === 'changes' && (
              <PlanChanges key={JSON.stringify(baseParams)} items={matchedItems} track={track}
                year={year} value={params.change} onChange={(change) => update({ change })}
                trackShort={trackShort} verification={scopeVerify} hasMajor={!!juniorMajor} />
            )}
          </SectionTabs>
        </>
      )}
    </div>
  );
}
