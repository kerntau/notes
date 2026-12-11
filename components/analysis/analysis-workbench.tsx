'use client';

// 「择校分析」核心工作台：无对比篮，专注个人赛道格局诊断、同考科目最大公约数矩阵、考试结构杠杆、避坑预警与学费×竞争度梯度。

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Card,
  Empty,
  Progress,
  Segmented,
  Skeleton,
  Table,
  Tag,
  Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { AlertTriangle, ArrowRight, ChevronDown, ChevronUp, Layers, ShieldCheck, TrendingUp } from 'lucide-react';
import { SectionTabs } from '@/components/ui/section-tabs';
import {
  loadPlans,
  loadVocationalCatalog,
  loadVocationalIndex,
  type AnnualRow,
} from '@/lib/zsb/data';
import {
  buildCourseClusters,
  buildExamStructureStats,
  buildPlanDeltaLists,
  buildRateTiers,
  buildScopeVerificationList,
  buildTrackHistorySeries,
  buildTuitionCompetitionTiers,
  type CourseCluster,
} from '@/lib/zsb/analysis';
import {
  POLICY_MARK_LINES,
  PROVINCE_BENCHMARK_2026,
  getRateTextClass,
  getRateVisual,
  getStabilityMeta,
} from '@/lib/zsb/metrics';
import {
  buildItems,
  extractJuniorMajors,
  INITIAL_FILTERS,
  runQuery,
  TRACKS,
  type QueryFilters,
  type QueryItem,
  type Track,
  type PlanRow,
} from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import {
  groupVocationalCatalog,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { useUrlParams } from '@/lib/use-url-params';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { ExamMetaTags } from '@/components/zsb/plan-badges';

const URL_DEFAULTS = { major: '', track: '', type: '' };
const ANALYSIS_YEAR = 2026;

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

function buildEligibleUrl(
  base: { major: string; track: Track; type: QueryFilters['schoolType'] },
  extra: Record<string, string> = {},
): string {
  const sp = new URLSearchParams();
  if (base.major) sp.set('major', base.major);
  if (base.track && base.track !== 'regular') sp.set('track', base.track);
  if (base.type !== 'all') sp.set('type', base.type);
  for (const [k, v] of Object.entries(extra)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  return `/eligible/${qs ? `?${qs}` : ''}`;
}

export function AnalysisWorkbench({ annual }: { annual: AnnualRow[] }) {
  const { params, update, ready: urlReady } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);

  const [juniorMajor, setJuniorMajor] = useState('');
  const [track, setTrack] = useState<Track>('regular');
  const [schoolType, setSchoolType] = useState<QueryFilters['schoolType']>('all');

  const [historyChartMode, setHistoryChartMode] = useState<'split' | 'demand'>('split');
  const [expandedCourses, setExpandedCourses] = useState<string[]>([]);
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [warningTab, setWarningTab] = useState<'delta' | 'stability' | 'surplus' | 'verify'>('delta');

  useEffect(() => {
    let alive = true;
    Promise.all([loadVocationalIndex(), loadVocationalCatalog()])
      .then(([idx, cat]) => {
        if (!alive) return;
        setVocIndex(idx);
        setVocGroups(groupVocationalCatalog(cat.items));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!urlReady || !prefsReady) return;
    const m = params.major || prefs.juniorMajor || '';
    const t = (params.track as Track) || prefs.track || 'regular';
    const st = (params.type as QueryFilters['schoolType']) || 'all';
    if (params.major && params.major !== prefs.juniorMajor) {
      setPrefs({ juniorMajor: params.major });
    }
    setJuniorMajor(m);
    setTrack(t);
    setSchoolType(st);
    // 仅在首次就绪时同步 URL 与本地偏好
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlReady, prefsReady]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    loadPlans([ANALYSIS_YEAR - 1, ANALYSIS_YEAR])
      .then((rows) => {
        if (alive) setRaw(rows);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const juniorDict = useMemo(
    () => extractJuniorMajors(raw.filter((r) => r.year === ANALYSIS_YEAR)),
    [raw],
  );

  const allItems = useMemo(
    () => buildItems(raw, ANALYSIS_YEAR, track, juniorMajor, vocIndex),
    [raw, track, juniorMajor, vocIndex],
  );

  const queryResult = useMemo(
    () =>
      runQuery(allItems, {
        ...INITIAL_FILTERS,
        juniorMajor,
        track,
        schoolType,
        onlyPositive: true,
      }),
    [allItems, juniorMajor, track, schoolType],
  );

  const matchedItems = queryResult.list;
  const diag = queryResult.diagnostics;
  const isRegularRateRef = track !== 'regular' && track !== 'all';

  const rateTiers = useMemo(() => buildRateTiers(matchedItems), [matchedItems]);
  const courseClusters = useMemo(() => buildCourseClusters(matchedItems), [matchedItems]);
  const structureStats = useMemo(() => buildExamStructureStats(matchedItems), [matchedItems]);
  const deltaLists = useMemo(() => buildPlanDeltaLists(matchedItems, 20), [matchedItems]);
  const tuitionTiers = useMemo(() => buildTuitionCompetitionTiers(matchedItems), [matchedItems]);

  const stabilityWarnings = useMemo(() => {
    const order: Record<string, number> = { course_changed: 0, book_changed: 1, new: 2 };
    return matchedItems
      .filter((i) => i.row.examStability && i.row.examStability !== 'stable')
      .sort(
        (a, b) =>
          (order[a.row.examStability ?? 'new'] ?? 9) - (order[b.row.examStability ?? 'new'] ?? 9) ||
          (b.plan ?? 0) - (a.plan ?? 0),
      );
  }, [matchedItems]);

  const lowCompOpportunities = useMemo(
    () =>
      matchedItems
        .filter((i) => i.row.planRatePct != null && i.row.planRatePct >= 65)
        .sort((a, b) => (b.row.planRatePct ?? 0) - (a.row.planRatePct ?? 0) || (b.plan ?? 0) - (a.plan ?? 0)),
    [matchedItems],
  );

  const scopeVerify = useMemo(
    () => buildScopeVerificationList(allItems, juniorMajor),
    [allItems, juniorMajor],
  );

  const trackHistory = useMemo(
    () => buildTrackHistorySeries(matchedItems, annual),
    [matchedItems, annual],
  );

  const handleMajorCommit = (next: string) => {
    setJuniorMajor(next);
    setPrefs({ juniorMajor: next });
    update({ major: next });
    setExpandedCourses([]);
  };

  const handleTrackChange = (next: Track) => {
    setTrack(next);
    setPrefs({ track: next });
    update({ track: next === 'regular' ? '' : next });
  };

  const handleSchoolTypeChange = (next: QueryFilters['schoolType']) => {
    setSchoolType(next);
    update({ type: next === 'all' ? '' : next });
  };

  const toggleCourseExpand = (course: string) => {
    setExpandedCourses((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course],
    );
  };

  const visibleClusters = showAllCourses ? courseClusters : courseClusters.slice(0, 12);
  const trackShort = TRACKS.find((t) => t.value === track)?.short ?? '普通';
  const baseParams = { major: juniorMajor, track, type: schoolType };

  const courseColumns: ColumnsType<CourseCluster> = [
    {
      title: '专业课科目（点击展开梯度）',
      dataIndex: 'course',
      key: 'course',
      render: (_, c) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleCourseExpand(c.course)}
            className="text-left text-sm font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
          >
            {c.course}
          </button>
          {c.hasMath && <Tag color="orange" className="m-0 text-xs">高数类</Tag>}
        </div>
      ),
    },
    {
      title: '覆盖院校（公/民）',
      key: 'schools',
      width: 156,
      render: (_, c) => (
        <span className="tnum text-xs">
          <strong className="text-[var(--c-fg)]">{c.schools} 校</strong>
          <span className="ml-1.5 text-[var(--c-muted-fg)]">
            (公 {c.publicSchools} · 民 {c.privateSchools})
          </span>
        </span>
      ),
    },
    {
      title: `${trackShort}计划席位`,
      key: 'seats',
      align: 'right',
      width: 120,
      render: (_, c) => (
        <span className="tnum text-xs">
          <strong className="font-mono text-sm text-[var(--c-fg)]">{fmt(c.seats)}</strong>
          <span className="ml-1 text-[var(--c-muted-fg)]">人 ({c.rows}条)</span>
        </span>
      ),
    },
    {
      title: '加权报录比',
      key: 'rate',
      align: 'right',
      width: 112,
      render: (_, c) => {
        const rv = getRateVisual(c.weightedRatePct);
        return (
          <Tooltip title={rv.hint}>
            <span className={cn('tnum cursor-help font-mono text-sm font-bold', rv.textClass)}>
              {c.weightedRatePct != null ? `${c.weightedRatePct}%` : '—'}
            </span>
          </Tooltip>
        );
      },
    },
    {
      title: '科目稳定性',
      key: 'stable',
      align: 'right',
      width: 132,
      responsive: ['md'],
      render: (_, c) => (
        <span className="tnum text-xs text-[var(--c-fg-sub)]">
          稳定 {c.stableCount}/{c.rows}
          {c.changedCount > 0 && (
            <Tag color="orange" className="ml-1.5 mr-0 text-xs">变 {c.changedCount}</Tag>
          )}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'act',
      align: 'right',
      width: 156,
      render: (_, c) => {
        const expanded = expandedCourses.includes(c.course);
        return (
          <div className="flex items-center justify-end gap-2">
            <Button
              type="link"
              size="small"
              onClick={() => toggleCourseExpand(c.course)}
              icon={expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              className="px-1 text-xs"
            >
              {expanded ? '收起' : '院校梯度'}
            </Button>
            <Link
              href={buildEligibleUrl(baseParams, { course: c.course })}
              className="text-xs font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
            >
              查可报
            </Link>
          </div>
        );
      },
    },
  ];

  const isProvinceMode = juniorMajor.trim().length < 2 && schoolType === 'all';
  const latestAnnual = annual[annual.length - 1];
  const chartRows = isProvinceMode
    ? annual.map((r) => ({
        year: r.year,
        publicPlan: r.planRegularPublic ?? 0,
        privatePlan: r.planRegularPrivate ?? 0,
        applicants: r.applicantsTotal,
        sharePct: r.publicSharePct,
      }))
    : trackHistory.map((r) => ({
        year: r.year,
        publicPlan: r.publicPlan,
        privatePlan: r.privatePlan,
        applicants: r.applicants,
        sharePct: r.provinceSharePct,
      }));

  const pubShareDelta =
    diag.publicSeatSharePct != null
      ? Math.round((diag.publicSeatSharePct - PROVINCE_BENCHMARK_2026.publicSharePct) * 10) / 10
      : null;

  return (
    <div className="space-y-6">
      <JuniorMajorPicker
        value={juniorMajor}
        onCommit={handleMajorCommit}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
        submitLabel="生成分析"
        extraControls={
          <>
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">考生类别</p>
              <div className="scroll-x-thin max-w-full">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={handleTrackChange}
                  options={TRACKS.map((t) => ({ value: t.value, label: t.short }))}
                />
              </div>
            </div>
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">办学导向</p>
              <Segmented<QueryFilters['schoolType']>
                size="large"
                value={schoolType}
                onChange={handleSchoolTypeChange}
                options={[
                  { value: 'all', label: '全部' },
                  { value: '公办', label: '公办' },
                  { value: '民办', label: '民办' },
                  { value: '独立学院', label: '独立学院' },
                ]}
              />
            </div>
          </>
        }
        emptyHint={
          <Alert
            type="info"
            showIcon
            title={
              <span className="text-xs">
                当前未选择专科专业，以下展示<strong>全省 2026 全局基准分析</strong>；输入你的专科专业后将立即切换为专属可报赛道诊断与同考科目备选池。
              </span>
            }
          />
        }
      />

      {error && <ErrorState title="数据加载失败" message={error} />}

      {loading ? (
        <div className="space-y-4">
          <Card><Skeleton active paragraph={{ rows: 4 }} /></Card>
          <Card><Skeleton active paragraph={{ rows: 5 }} /></Card>
        </div>
      ) : matchedItems.length === 0 ? (
        <Card>
          <Empty
            description={
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--c-fg)]">当前条件下暂无确定可报的招生计划</p>
                <p className="text-xs text-[var(--c-muted-fg)]">
                  可切换「全部」办学导向、尝试其他考生类别，或检查下方「模糊/未公布口径待核实清单」。
                </p>
              </div>
            }
          >
            <div className="flex justify-center gap-2">
              {schoolType !== 'all' && (
                <Button onClick={() => handleSchoolTypeChange('all')}>看公办+民办全部</Button>
              )}
              <Link href={buildEligibleUrl(baseParams)}>
                <Button type="primary">去「查可报」查看详情</Button>
              </Link>
            </div>
          </Empty>
        </Card>
      ) : (
        <>
          {/* 1. 赛道格局诊断 */}
          <Card
            title={
              <div className="flex flex-wrap items-center gap-2">
                <TrendingUp size={16} className="text-[var(--c-accent)]" aria-hidden />
                <span>
                  {juniorMajor.trim() ? `「${juniorMajor.trim()}」赛道格局诊断` : '全省 2026 招考全局格局诊断'}
                </span>
                <Tag color="blue" className="tnum m-0 text-xs">
                  {trackShort} · {queryResult.schools} 校 · {matchedItems.length} 条 · {fmt(queryResult.seats)} 人
                </Tag>
              </div>
            }
            extra={
              <Link href={buildEligibleUrl(baseParams)}>
                <Button type="primary" ghost size="small" icon={<ArrowRight size={13} />} iconPlacement="end">
                  去「查可报」逐条核对
                </Button>
              </Link>
            }
          >
            <div className="space-y-5">
              {isRegularRateRef && (
                <Alert
                  type="info"
                  showIcon
                  title={
                    <span className="text-xs">
                      当前所选为「{trackShort}」赛道，省报名平台仅公示普通考生分专业网报人数；下方报录比均为普通考生口径，供参考院校冷热与公/民办分流。
                    </span>
                  }
                />
              )}

              <div className="tnum grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                    <span>公办席位占比</span>
                    <span>全省基准 {PROVINCE_BENCHMARK_2026.publicSharePct}%</span>
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono text-xl font-bold text-[var(--c-fg)]">
                      {diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}
                    </span>
                    {pubShareDelta !== null && pubShareDelta !== 0 && (
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          pubShareDelta > 0 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]',
                        )}
                      >
                        {pubShareDelta > 0 ? `高于全省 +${pubShareDelta}pp` : `低于全省 ${pubShareDelta}pp`}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--c-fg-sub)]">
                    公办 {diag.publicSchools} 校 {fmt(diag.publicSeats)} 人 · 民办 {diag.purePrivateSchools} 校 {fmt(diag.purePrivateSeats)} 人 · 独立学院 {diag.independentSchools} 校 {fmt(diag.independentSeats)} 人
                  </p>
                </div>

                {[
                  {
                    title: '赛道加权计划/报名比',
                    rate: diag.weightedRatePct,
                    bench: `全省整体 ${PROVINCE_BENCHMARK_2026.overallRatePct}%`,
                    sub: `已采集网报 ${diag.weightedRateSampleRows} / ${matchedItems.length} 条`,
                  },
                  {
                    title: '公办加权计划/报名比',
                    rate: diag.publicWeightedRatePct,
                    bench: `全省公办 ${PROVINCE_BENCHMARK_2026.publicRatePct}%`,
                    sub: diag.publicRows > 0 ? `共 ${diag.publicRows} 条公办计划` : '当前筛选无公办计划',
                  },
                  {
                    title: '民办加权计划/报名比',
                    rate: diag.privateWeightedRatePct,
                    bench: `全省民办 ${PROVINCE_BENCHMARK_2026.privateRatePct}%`,
                    sub: diag.privateRows > 0 ? `共 ${diag.privateRows} 条民办计划` : '当前筛选无民办计划',
                  },
                ].map((kpi) => {
                  const rv = getRateVisual(kpi.rate);
                  return (
                    <div key={kpi.title} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--c-muted-fg)]">
                        <span>{kpi.title}</span>
                        <span>{kpi.bench}</span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className={cn('font-mono text-xl font-bold', rv.textClass)}>
                          {kpi.rate != null ? `${kpi.rate}%` : '—'}
                        </span>
                        {kpi.rate != null && (
                          <Tag color={rv.tagColor} className="m-0 text-xs">{rv.label}</Tag>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[var(--c-fg-sub)]">{kpi.sub}</p>
                    </div>
                  );
                })}
              </div>

              {/* 报录比四梯队分布 */}
              <div className="space-y-2.5 rounded-md border border-[var(--c-border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--c-fg)]">报录比四梯队分布</span>
                  <RateLegend />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  {rateTiers.map((tier) => {
                    const share = matchedItems.length
                      ? Math.round((tier.count / matchedItems.length) * 100)
                      : 0;
                    return (
                      <div
                        key={tier.level}
                        className="tnum rounded-md bg-[var(--c-bg)] px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-fg)]">
                            <span className={cn('inline-block h-2 w-2 rounded-full', tier.dotClass)} aria-hidden />
                            {tier.label}
                          </span>
                          <span className="font-mono text-[var(--c-muted-fg)]">{share}%</span>
                        </div>
                        <p className="mt-1.5 font-mono text-base font-bold text-[var(--c-fg)]">
                          {tier.count} <span className="text-xs font-normal text-[var(--c-muted-fg)]">条 · {fmt(tier.seats)} 人</span>
                        </p>
                        <p className="mt-0.5 text-[var(--c-muted-fg)]">
                          公办 {tier.publicCount} · 民办 {tier.privateCount}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 个人赛道历年计划演变图（叠加 POLICY_MARK_LINES） */}
              <div className="space-y-3 rounded-md border border-[var(--c-border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--c-fg)]">
                      {isProvinceMode
                        ? '全省历年普通计划构成与关键政策节点（2016—2026）'
                        : `当前筛选赛道历年招生演变（${chartRows[0]?.year ?? 2016}—${latestAnnual?.year ?? 2026}）`}
                    </h3>
                    <p className="text-xs text-[var(--c-muted-fg)]">
                      {isProvinceMode
                        ? '叠加 2020 统考扩招、2024 无选择题、2026 双单科 30% 控制线三条制度标线'
                        : '按 2026 可报「院校 × 专业」对口组合历年序列聚合（含公办/民办拆解与制度节点标线）'}
                    </p>
                  </div>
                  <Segmented<'split' | 'demand'>
                    size="small"
                    value={historyChartMode}
                    onChange={setHistoryChartMode}
                    options={[
                      { value: 'split', label: '公办 vs 民办' },
                      { value: 'demand', label: isProvinceMode ? '计划 vs 占比' : '计划 vs 报名' },
                    ]}
                  />
                </div>

                {historyChartMode === 'split' ? (
                  <SimpleChart
                    height={250}
                    unit="人"
                    markLines={POLICY_MARK_LINES}
                    xData={chartRows.map((r) => r.year)}
                    series={[
                      { name: '公办计划', data: chartRows.map((r) => r.publicPlan), type: 'bar', stack: 'h', color: '#0f8564' },
                      { name: '民办计划', data: chartRows.map((r) => r.privatePlan), type: 'bar', stack: 'h', color: '#9fb3d1' },
                    ]}
                  />
                ) : (
                  <SimpleChart
                    height={250}
                    unit="人"
                    rightUnit={isProvinceMode ? '%' : '人'}
                    markLines={POLICY_MARK_LINES}
                    xData={chartRows.map((r) => r.year)}
                    series={
                      isProvinceMode
                        ? [
                            { name: '公办普通计划', data: chartRows.map((r) => r.publicPlan), type: 'bar', color: '#0f8564' },
                            { name: '公办占比', data: chartRows.map((r) => r.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d46b17' },
                          ]
                        : [
                            { name: '赛道总计划', data: chartRows.map((r) => r.publicPlan + r.privatePlan), type: 'bar', color: '#1c5bd6' },
                            { name: '可比普通报名人数', data: chartRows.map((r) => r.applicants), type: 'line', color: '#d46b17' },
                          ]
                    }
                  />
                )}
              </div>
            </div>
          </Card>

          {/* 2. 同考科目“最大公约数”矩阵 */}
          <Card
            styles={{ body: { padding: 0 } }}
            title={
              <div className="flex flex-wrap items-center gap-2">
                <Layers size={16} className="text-[var(--c-accent)]" aria-hidden />
                <span>同考专业课“最大公约数”备选矩阵</span>
                <Tag color="blue" className="tnum m-0 text-xs">共 {courseClusters.length} 门专业课</Tag>
              </div>
            }
            extra={
              <span className="hidden text-xs text-[var(--c-muted-fg)] md:inline">
                网报期每日公示人数，选覆盖多校的同考科目可低成本切换冲刺/保底校
              </span>
            }
          >
            {courseClusters.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--c-muted-fg)]">当前筛选条目暂未采集到具体专业课名称。</div>
            ) : (
              <>
                <Table<CourseCluster>
                  rowKey="course"
                  size="small"
                  columns={courseColumns}
                  dataSource={visibleClusters}
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                  expandable={{
                    expandedRowKeys: expandedCourses,
                    showExpandColumn: false,
                    expandedRowRender: (cluster) => (
                      <div className="space-y-2.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[var(--c-fg)]">
                            同考「{cluster.course}」备选院校梯度（按公办优先 → 报录比排列，共 {cluster.items.length} 条）
                          </span>
                          <Link
                            href={buildEligibleUrl(baseParams, { course: cluster.course })}
                            className="font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                          >
                            在「查可报」仅看该科目 →
                          </Link>
                        </div>
                        <div className="grid gap-2 md:grid-cols-2">
                          {cluster.items.map((item) => {
                            const rv = getRateVisual(item.row.planRatePct);
                            return (
                              <div
                                key={item.id}
                                className="flex items-start justify-between gap-3 rounded-md border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2.5"
                              >
                                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                  <SchoolEmblem
                                    schoolId={item.row.schoolId}
                                    badge={item.row.schoolBadge}
                                    name={item.row.school}
                                    type={item.row.type}
                                    size="sm"
                                    className="mt-0.5"
                                  />
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <Link
                                        href={`/schools/${item.row.schoolId}`}
                                        className="truncate text-xs font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                                      >
                                        {item.row.school}
                                      </Link>
                                      {item.row.type && (
                                        <Tag color={item.row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">
                                          {item.row.type}
                                        </Tag>
                                      )}
                                      <Link
                                        href={`/majors/${item.row.majorId}`}
                                        className="truncate text-xs text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]"
                                      >
                                        {item.row.major}
                                      </Link>
                                    </div>
                                    <div className="tnum flex flex-wrap items-center gap-1.5 text-xs text-[var(--c-muted-fg)]">
                                      <span>{item.courses.join(' + ')}</span>
                                      {item.row.examTotalScoreNum && <span>· {item.row.examTotalScoreNum}分</span>}
                                      <span>
                                        · {item.row.tuitionNum ? `¥${fmt(item.row.tuitionNum)}/年` : (item.row.tuition || '按标准')}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1">
                                      <ExamMetaTags
                                        examStability={item.row.examStability}
                                        examStabilityNote={item.row.examStabilityNote}
                                        examTotalScoreNum={item.row.examTotalScoreNum}
                                        examPublicCourse={item.row.examPublicCourse}
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div className="tnum shrink-0 text-right text-xs">
                                  <p className="font-mono font-bold text-[var(--c-fg)]">{fmt(item.plan)} 人</p>
                                  <p className={cn('font-mono font-semibold', rv.textClass)}>
                                    {item.row.planRatePct != null ? `${item.row.planRatePct}%` : '未公布'}
                                  </p>
                                  {item.row.applicantsNum != null && (
                                    <p className="text-[var(--c-muted-fg)]">{fmt(item.row.applicantsNum)} 报</p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ),
                  }}
                />
                {courseClusters.length > 12 && (
                  <div className="flex justify-center border-t border-[var(--c-border)] py-2.5">
                    <Button type="link" size="small" onClick={() => setShowAllCourses((v) => !v)}>
                      {showAllCourses ? '收起至高频前 12 门' : `展开全部 ${courseClusters.length} 门专业课`}
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>

          {/* 3. 考试结构杠杆分析 */}
          <Card
            title="考试结构杠杆分析（英语权重 · 专业课门数 · 是否考高数）"
            extra={<span className="text-xs text-[var(--c-muted-fg)]">点击「对应筛选」直达「查可报」列表</span>}
          >
            <div className="grid gap-4 lg:grid-cols-3">
              {[
                { title: '卷面总分与英语权重分层', items: structureStats.scoreTiers },
                { title: '专业课门数分层', items: structureStats.courseCountTiers },
                { title: '高等数学维度', items: structureStats.mathTiers },
              ].map((group) => (
                <div key={group.title} className="space-y-2.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3.5">
                  <h3 className="text-sm font-bold text-[var(--c-fg)]">{group.title}</h3>
                  <div className="space-y-2">
                    {group.items.map((b) => {
                      const rv = getRateVisual(b.weightedRatePct);
                      return (
                        <div
                          key={b.key}
                          className="rounded-md border border-[var(--c-border)] bg-[var(--c-card)] px-3 py-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-[var(--c-fg)]">{b.label}</span>
                            <span className={cn('tnum shrink-0 font-mono font-bold', rv.textClass)}>
                              {b.weightedRatePct != null ? `${b.weightedRatePct}%` : '—'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[var(--c-muted-fg)]">{b.hint}</p>
                          <div className="tnum mt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[var(--c-fg-sub)]">
                              <strong className="text-[var(--c-fg)]">{b.schools}</strong> 校 ·{' '}
                              <strong className="text-[var(--c-fg)]">{fmt(b.seats)}</strong> 人
                              <span className="ml-1 text-[var(--c-muted-fg)]">
                                (公{b.publicCount}/民{b.privateCount})
                              </span>
                            </span>
                            {b.count > 0 && (
                              <Link
                                href={buildEligibleUrl(baseParams, b.eligibleParams)}
                                className="font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                              >
                                对应筛选 →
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
          </Card>

          {/* 4. 稳定性与避坑预警 */}
          <Card
            title={
              <div className="flex flex-wrap items-center gap-2">
                <AlertTriangle size={16} className="text-[var(--c-amber)]" aria-hidden />
                <span>稳定性与避坑预警</span>
              </div>
            }
          >
            <div className="space-y-4">
              <SectionTabs
                ariaLabel="稳定性与避坑预警分类"
                activeKey={warningTab}
                onChange={setWarningTab}
                items={[
                  {
                    key: 'delta',
                    label: '扩缩招异动',
                    mobileLabel: '扩缩招异动',
                    count: deltaLists.expanded.length + deltaLists.shrunk.length,
                  },
                  {
                    key: 'stability',
                    label: '换课/换教材/新开',
                    mobileLabel: '换课预警',
                    count: stabilityWarnings.length,
                  },
                  {
                    key: 'surplus',
                    label: '足额/宽松机会',
                    mobileLabel: '宽松机会',
                    count: lowCompOpportunities.length,
                  },
                  {
                    key: 'verify',
                    label: '待致电招办核实',
                    mobileLabel: '待核实',
                    count: scopeVerify.vague.length + scopeVerify.unavailable.length,
                  },
                ]}
              />

              {warningTab === 'delta' && (
                <div className="grid gap-4 lg:grid-cols-2">
                  {[
                    { title: '2025 → 2026 扩招幅度榜', rows: deltaLists.expanded, isExpand: true },
                    { title: '2025 → 2026 缩招预警榜', rows: deltaLists.shrunk, isExpand: false },
                  ].map((col) => (
                    <div key={col.title} className="rounded-md border border-[var(--c-border)]">
                      <div className="border-b border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2 text-xs font-bold text-[var(--c-fg)]">
                        {col.title}
                      </div>
                      {col.rows.length === 0 ? (
                        <p className="p-4 text-xs text-[var(--c-muted-fg)]">当前赛道无显著同比异动</p>
                      ) : (
                        <ul className="divide-y divide-[var(--c-border)]">
                          {col.rows.map((d) => (
                            <li key={d.item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Link href={`/schools/${d.item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                    {d.item.row.school}
                                  </Link>
                                  <span className="text-[var(--c-muted-fg)]">/</span>
                                  <Link href={`/majors/${d.item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                    {d.item.row.major}
                                  </Link>
                                  {d.item.row.type && (
                                    <Tag color={d.item.row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">
                                      {d.item.row.type}
                                    </Tag>
                                  )}
                                </div>
                                <p className="tnum mt-0.5 text-[var(--c-muted-fg)]">
                                  2025 年 {fmt(d.prevPlan)} 人 → 2026 年 {fmt(d.curPlan)} 人
                                </p>
                              </div>
                              <Tag color={col.isExpand ? 'green' : 'orange'} className="tnum m-0 shrink-0 font-mono text-xs font-semibold">
                                {d.delta > 0 ? `+${d.delta}` : d.delta} 人
                                {d.yoyPct != null ? ` (${d.yoyPct > 0 ? `+${d.yoyPct}%` : `${d.yoyPct}%`})` : ''}
                              </Tag>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {warningTab === 'stability' && (
                stabilityWarnings.length === 0 ? (
                  <p className="py-4 text-xs text-[var(--c-muted-fg)]">当前筛选范围内近 2—3 年专业课与教材均保持稳定，暂无变动预警。</p>
                ) : (
                  <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)]">
                    {stabilityWarnings.slice(0, 40).map((item) => {
                      const meta = getStabilityMeta(item.row.examStability, item.row.examStabilityNote);
                      return (
                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                {item.row.school}
                              </Link>
                              <span className="text-[var(--c-muted-fg)]">/</span>
                              <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                {item.row.major}
                              </Link>
                              {meta && <Tag color={meta.color} className="m-0 text-xs">{meta.label}</Tag>}
                              {item.row.type && (
                                <Tag color={item.row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">{item.row.type}</Tag>
                              )}
                            </div>
                            <p className="text-[var(--c-fg-sub)]">
                              {item.row.examStabilityNote ?? meta?.tip}
                              {item.courses.length > 0 && ` · 2026 科目：${item.courses.join(' + ')}`}
                            </p>
                          </div>
                          <span className="tnum shrink-0 font-mono font-semibold text-[var(--c-fg)]">
                            {fmt(item.plan)} 人
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )
              )}

              {warningTab === 'surplus' && (
                <div className="space-y-3">
                  <Alert
                    type="success"
                    showIcon
                    title={
                      <span className="text-xs">
                        计划/报名比 ≥ 100% 表示网报人数少于招生计划数；按 2026 政策，达到双单科 30% 控制线后首轮大概率录取，且常留有补录名额。
                      </span>
                    }
                  />
                  {lowCompOpportunities.length === 0 ? (
                    <p className="py-4 text-xs text-[var(--c-muted-fg)]">当前筛选条件下暂无计划/报名比 ≥ 65% 的条目。</p>
                  ) : (
                    <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)]">
                      {lowCompOpportunities.slice(0, 40).map((item) => {
                        const rv = getRateVisual(item.row.planRatePct);
                        return (
                          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                  {item.row.school}
                                </Link>
                                <span className="text-[var(--c-muted-fg)]">/</span>
                                <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                  {item.row.major}
                                </Link>
                                {item.row.type && (
                                  <Tag color={item.row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">{item.row.type}</Tag>
                                )}
                                <Tag color={rv.tagColor} className="m-0 text-xs">{rv.label}</Tag>
                              </div>
                              <p className="tnum text-[var(--c-muted-fg)]">
                                {item.courses.length ? item.courses.join(' + ') : '科目未公布'}
                                {' · '}
                                {item.row.tuitionNum ? `¥${fmt(item.row.tuitionNum)}/年` : (item.row.tuition || '学费见简章')}
                              </p>
                            </div>
                            <div className="tnum shrink-0 text-right">
                              <span className={cn('font-mono text-sm font-bold', rv.textClass)}>
                                {item.row.planRatePct}%
                              </span>
                              <p className="text-[var(--c-muted-fg)]">
                                {fmt(item.plan)} 招 / {fmt(item.row.applicantsNum)} 报
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {warningTab === 'verify' && (
                <div className="space-y-3">
                  <Alert
                    type="warning"
                    showIcon
                    title={
                      <span className="text-xs">
                        以下条目简章使用「相同或相近专业」、附带前置条件或暂未公布具体专科专业范围，未计入确定可报；如有意向请直接致电高校招办确认审核口径。
                      </span>
                    }
                  />
                  {scopeVerify.vague.length + scopeVerify.unavailable.length === 0 ? (
                    <p className="py-4 text-xs text-[var(--c-muted-fg)]">当前无模糊或未公布口径条目。</p>
                  ) : (
                    <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)]">
                      {[
                        ...scopeVerify.vague.map((item) => ({ item, kind: '模糊/前置条件' as const })),
                        ...scopeVerify.unavailable.map((item) => ({ item, kind: '范围未公布' as const })),
                      ]
                        .slice(0, 40)
                        .map(({ item, kind }) => (
                          <li key={`${kind}-${item.id}`} className="space-y-1 px-4 py-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                  {item.row.school}
                                </Link>
                                <span className="text-[var(--c-muted-fg)]">/</span>
                                <Link href={`/majors/${item.row.majorId}`} className="font-medium text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                  {item.row.major}
                                </Link>
                                <Tag color={kind === '模糊/前置条件' ? 'orange' : 'default'} className="m-0 text-xs">{kind}</Tag>
                              </div>
                              <span className="tnum font-mono font-semibold text-[var(--c-fg)]">{fmt(item.plan)} 人</span>
                            </div>
                            {item.row.scope && (
                              <p className="text-[var(--c-muted-fg)]">简章原文：{item.row.scope}</p>
                            )}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* 5. 竞争度 × 综合成本梯度画像 */}
          <Card
            title={
              <div className="flex flex-wrap items-center gap-2">
                <ShieldCheck size={16} className="text-[var(--c-emerald)]" aria-hidden />
                <span>竞争度 × 学费与住宿综合成本梯度速览</span>
              </div>
            }
          >
            <div className="grid gap-4 lg:grid-cols-3">
              {tuitionTiers.map((tier) => {
                const rv = getRateVisual(tier.weightedRatePct);
                const share = queryResult.seats > 0 ? Math.round((tier.seats / queryResult.seats) * 100) : 0;
                return (
                  <div key={tier.key} className="flex flex-col justify-between rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-4">
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[var(--c-fg)]">{tier.title}</h3>
                          <span className={cn('tnum font-mono text-sm font-bold', rv.textClass)}>
                            {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-5 text-[var(--c-muted-fg)]">{tier.subtitle}</p>
                      </div>

                      <div className="tnum space-y-1.5 rounded-md bg-[var(--c-card)] px-3 py-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[var(--c-muted-fg)]">涵盖规模</span>
                          <span className="font-semibold text-[var(--c-fg)]">
                            {tier.schools} 校 · {tier.count} 条 · {fmt(tier.seats)} 人
                          </span>
                        </div>
                        <Progress
                          percent={share}
                          showInfo={false}
                          size={['100%', 5]}
                          strokeColor={tier.key === 'public' ? 'var(--c-emerald)' : 'var(--c-accent)'}
                          railColor="var(--c-surface)"
                          className="!m-0 !leading-none"
                        />
                        <div className="flex items-center justify-between text-[var(--c-muted-fg)]">
                          <span>
                            {tier.tuitionRange
                              ? `已标学费 ¥${fmt(tier.tuitionRange[0])}–¥${fmt(tier.tuitionRange[1])}`
                              : tier.key === 'public'
                                ? '公办标准学费 4,000–5,850 元/年'
                                : '民办详见各校简章'}
                          </span>
                          {tier.surplusCount > 0 && (
                            <span className="font-semibold text-[var(--c-emerald)]">含 {tier.surplusCount} 条 ≥100%</span>
                          )}
                        </div>
                        {tier.estimatedTotalCostRange && tier.dormCoveredSchools > 0 && (
                          <div className="flex items-center justify-between text-[var(--c-fg-sub)]">
                            <span>含已公开住宿年均估算</span>
                            <span className="font-semibold">
                              ¥{fmt(tier.estimatedTotalCostRange[0])}–¥{fmt(tier.estimatedTotalCostRange[1])}/年
                            </span>
                          </div>
                        )}
                      </div>

                      {tier.items.length > 0 ? (
                        <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                          {tier.items.slice(0, 5).map((item) => (
                            <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/schools/${item.row.schoolId}`}
                                  className="block truncate font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                                >
                                  {item.row.school} · {item.row.major}
                                </Link>
                                <span className="tnum text-[var(--c-muted-fg)]">
                                  {item.row.schoolCategory === '独立学院' ? '独立学院 · ' : ''}
                                  {fmt(item.plan)} 人
                                  {item.row.tuitionNum ? ` · ¥${fmt(item.row.tuitionNum)}` : ''}
                                  {item.row.schoolDormFeeRange ? ` + 宿¥${fmt(item.row.schoolDormFeeRange[0])}` : ''}
                                </span>
                              </div>
                              <span className={cn('tnum shrink-0 font-mono font-bold', getRateTextClass(item.row.planRatePct))}>
                                {item.row.planRatePct != null ? `${item.row.planRatePct}%` : '—'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="rounded-md bg-[var(--c-card)] px-3 py-4 text-center text-xs text-[var(--c-muted-fg)]">
                          当前赛道暂无该梯度条目
                        </p>
                      )}
                    </div>

                    {tier.count > 0 && (
                      <div className="mt-3 pt-2 text-right">
                        <Link
                          href={buildEligibleUrl(
                            baseParams,
                            tier.key === 'public'
                              ? { type: '公办' }
                              : tier.key === 'valuePrivate'
                                ? { type: '民办', maxTuition: '22000' }
                                : { sort: 'rate' },
                          )}
                          className="text-xs font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                        >
                          在「查可报」查看全部 {tier.count} 条 →
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
