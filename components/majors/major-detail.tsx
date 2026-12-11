'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Checkbox, Collapse, Segmented, Select, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ExternalLink } from 'lucide-react';
import { loadVocationalIndex, type MajorEntity } from '@/lib/zsb/data';
import { buildCourseClusters, buildTuitionCompetitionTiers } from '@/lib/zsb/analysis';
import { POLICY_MARK_LINES, getRateTextClass, getRateVisual } from '@/lib/zsb/metrics';
import { cleanCourse, computeEnglishWeight, schoolCategoryOf, type PlanRow, type QueryItem } from '@/lib/zsb/query';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';
import { ExamMetaTags, buildRateScopeNote } from '@/components/zsb/plan-badges';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

type MatrixMetric = 'plan' | 'applicants' | 'rate';

type MajorMatrixRow = {
  schoolId: string;
  school: string;
  badge: string | null;
  type: string | null;
  location: string | null;
  activeInLatest: boolean;
  lastYear: number;
  byYear: Record<number, { plan: number | null; applicants: number | null; rate: number | null }>;
  latestVal: number;
};

export function MajorDetail({
  entity,
  latestYear,
  plansByYear,
}: {
  entity: MajorEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { prefs } = useZsbPrefs();
  const availableYears = useMemo(
    () => Object.keys(plansByYear).map(Number).sort((a, b) => b - a),
    [plansByYear],
  );
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? latestYear);
  const [viewMode, setViewMode] = useState<'cards' | 'courses' | 'matrix'>('cards');
  const [matrixMetric, setMatrixMetric] = useState<MatrixMetric>('plan');
  const [chartTab, setChartTab] = useState<'split' | 'demand'>('split');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);

  useEffect(() => {
    let alive = true;
    loadVocationalIndex().then((idx) => { if (alive) setVocIndex(idx); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const historyBySchool = useMemo(() => {
    const map = new Map<string, NonNullable<PlanRow['history']>>();
    const ys = Object.keys(plansByYear).map(Number).sort((a, b) => a - b);
    for (const y of ys) {
      for (const r of plansByYear[y] ?? []) {
        if (!map.has(r.schoolId)) map.set(r.schoolId, []);
        map.get(r.schoolId)!.push({
          year: y,
          total: r.planTotalNum ?? null,
          regular: r.planRegularNum ?? null,
          applicants: r.applicantsNum ?? null,
          admitted: r.admittedNum ?? null,
          minScore: r.minScoreNum ?? null,
        });
      }
    }
    return map;
  }, [plansByYear]);

  const plans = useMemo(() => plansByYear[selectedYear] ?? [], [plansByYear, selectedYear]);
  const juniorTerm = prefs.juniorMajor.trim();
  const resolvedJunior = useMemo(
    () => (juniorTerm.length >= 2 ? resolveJuniorMajor(juniorTerm, vocIndex) : null),
    [juniorTerm, vocIndex],
  );

  const annotated = useMemo(
    () => plans.map((row) => {
      const m = resolvedJunior ? matchScopeDetail(parseScope(row.scope), resolvedJunior) : null;
      return {
        row,
        history: historyBySchool.get(row.schoolId) ?? row.history ?? [],
        level: m?.level ?? null,
        reason: m?.reason ?? null,
        courses: [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c)),
      };
    }),
    [plans, historyBySchool, resolvedJunior],
  );

  const eligibleCount = useMemo(
    () => annotated.filter((i) => i.level === 'yes' || i.level === 'category' || i.level === 'unrestricted').length,
    [annotated],
  );

  const visible = useMemo(
    () => annotated.filter(({ row, level }) => {
      if (typeFilter !== 'all' && schoolCategoryOf(row) !== typeFilter) return false;
      if (onlyEligible && resolvedJunior && level !== 'yes' && level !== 'category' && level !== 'unrestricted') return false;
      return true;
    }),
    [annotated, typeFilter, onlyEligible, resolvedJunior],
  );

  // 适配通用分析引擎格式（用于竞争×学费梯度摘要与按专业课聚类视图）
  const asQueryItems = useMemo<QueryItem[]>(
    () =>
      visible.map(({ row, courses, level, reason }) => ({
        id: `${row.schoolId}::${row.majorId}`,
        row,
        plan: row.planTotalNum ?? row.planRegularNum ?? null,
        prevPlan: null,
        yoyPct: null,
        courses,
        courseCount: courses.length,
        primaryCourse: courses[0] ?? null,
        englishWeightPct: computeEnglishWeight(row),
        hasMath: false,
        match: level,
        matchReason: reason,
        unmatchedKind: null,
      })),
    [visible],
  );

  const tuitionTiers = useMemo(() => buildTuitionCompetitionTiers(asQueryItems), [asQueryItems]);
  const courseClusters = useMemo(() => buildCourseClusters(asQueryItems), [asQueryItems]);

  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo<MajorMatrixRow[]>(() => {
    const map = new Map<string, MajorMatrixRow>();
    for (const y of availableYears) {
      for (const r of plansByYear[y] ?? []) {
        let entry = map.get(r.schoolId);
        if (!entry) {
          entry = {
            schoolId: r.schoolId,
            school: r.school,
            badge: r.schoolBadge ?? null,
            type: r.type ?? null,
            location: r.location ?? null,
            activeInLatest: false,
            lastYear: y,
            byYear: {},
            latestVal: 0,
          };
          map.set(r.schoolId, entry);
        }
        entry.byYear[y] = {
          plan: r.planTotalNum ?? r.planRegularNum ?? null,
          applicants: r.applicantsNum ?? null,
          rate: r.planRatePct ?? null,
        };
        if (y > entry.lastYear) entry.lastYear = y;
        if (y === latestYear) {
          entry.activeInLatest = true;
          entry.latestVal = r.planTotalNum ?? r.planRegularNum ?? 0;
        }
      }
    }

    return [...map.values()]
      .filter((row) => typeFilter === 'all' || row.type === typeFilter)
      .sort((a, b) => {
        if (a.activeInLatest !== b.activeInLatest) return a.activeInLatest ? -1 : 1;
        return b.latestVal - a.latestVal || b.lastYear - a.lastYear;
      });
  }, [plansByYear, availableYears, latestYear, typeFilter]);

  const matrixColumns: ColumnsType<MajorMatrixRow> = useMemo(
    () => [
      {
        title: '招生院校',
        dataIndex: 'school',
        key: 'school',
        fixed: 'left',
        width: 216,
        render: (_, row) => (
          <Link
            href={`/schools/${row.schoolId}`}
            title={row.school}
            className="flex w-full min-w-0 items-center gap-1.5 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:gap-2"
          >
            <SchoolEmblem schoolId={row.schoolId} badge={row.badge} name={row.school} type={row.type} size="xs" />
            <span className="min-w-0 truncate">{row.school}</span>
            {row.type && (
              <Tag color={row.type === '公办' ? 'green' : 'default'} className="m-0 hidden shrink-0 whitespace-nowrap text-xs sm:inline-block">
                {row.type}
              </Tag>
            )}
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 78,
        render: (_: unknown, row: MajorMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return cell.plan != null
              ? <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.plan)}</span>
              : <span className="text-[var(--c-border-strong)]">—</span>;
          }
          if (matrixMetric === 'applicants') {
            return cell.applicants != null
              ? <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.applicants)}</span>
              : <span className="text-[var(--c-border-strong)]">—</span>;
          }
          return cell.rate != null
            ? <span className={cn('tnum font-semibold', getRateTextClass(cell.rate))}>{cell.rate}%</span>
            : <span className="text-[var(--c-border-strong)]">—</span>;
        },
      })),
      {
        title: '状态',
        key: 'status',
        align: 'right',
        width: 96,
        render: (_, row) =>
          row.activeInLatest ? (
            <Tag color="green" className="m-0 text-xs">{latestYear}在招</Tag>
          ) : (
            <Tag className="m-0 text-xs">最近{row.lastYear}年</Tag>
          ),
      },
    ],
    [matrixYears, matrixMetric, latestYear],
  );

  const discontinuedSchools = useMemo(
    () => matrixRows.filter((r) => !r.activeInLatest && r.lastYear >= latestYear - 4),
    [matrixRows, latestYear],
  );

  const yearEntries = useMemo(
    () => entity.years.map((y) => ({
      year: y,
      plan: entity.planByYear[String(y)] ?? 0,
      pub: entity.publicPlanByYear[String(y)] ?? 0,
      pri: entity.privatePlanByYear[String(y)] ?? 0,
      applicants: entity.applicantsByYear?.[String(y)] ?? null,
    })),
    [entity],
  );
  const hasDemandData = yearEntries.some((e) => e.applicants != null && e.applicants > 0);

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            <MajorCategoryBadge name={entity.name} category={entity.majorCategory} size="lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Tag className="tnum m-0">{entity.code ?? '代码未公布'}</Tag>
                {entity.majorCategory && <Tag color="blue" className="m-0">{entity.majorCategory}</Tag>}
                <span className="tnum text-[var(--c-muted-fg)]">
                  在招 {entity.yearCount} 年（{entity.firstYear}—{entity.lastYear}）
                </span>
              </div>
              {entity.topCourses.length > 0 && (
                <p className="text-xs leading-5 text-[var(--c-fg-sub)]">高频专业课：{entity.topCourses.join('、')}</p>
              )}
              {entity.tuitionRange && (
                <p className="tnum text-xs leading-5 text-[var(--c-muted-fg)]">
                  已公布学费区间：{entity.tuitionRange[0].toLocaleString('zh-CN')} — {entity.tuitionRange[1].toLocaleString('zh-CN')} 元/年
                </p>
              )}
            </div>
          </div>

          <div className="tnum grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md bg-[var(--c-bg)] px-4 py-3">
              <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 总计划</p>
              <p className="mt-1 text-lg font-bold text-[var(--c-fg)]">{fmt(entity.latestPlan)} 人</p>
            </div>
            <div className="rounded-md bg-[var(--c-bg)] px-4 py-3">
              <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 报名总人数</p>
              <p className="mt-1 text-lg font-bold text-[var(--c-fg)]">
                {entity.latestApplicants != null ? `${fmt(entity.latestApplicants)} 人` : '未公布'}
              </p>
            </div>
            <div className="rounded-md bg-[var(--c-bg)] px-4 py-3">
              <p className="text-xs text-[var(--c-muted-fg)]">全省计划 / 报名比</p>
              <p className={cn('mt-1 text-lg font-bold', getRateTextClass(entity.latestPlanRate))}>
                {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
              </p>
            </div>
            <div className="rounded-md bg-[var(--c-bg)] px-4 py-3">
              <p className="text-xs text-[var(--c-muted-fg)]">公办 / 民办校数</p>
              <p className="mt-1 text-lg font-bold">
                <span className="text-[var(--c-emerald)]">{entity.latestPublicSchools}</span>
                <span className="mx-1 text-xs font-normal text-[var(--c-muted-fg)]">/</span>
                <span className="text-[var(--c-fg-sub)]">{entity.latestPrivateSchools}</span>
              </p>
            </div>
          </div>

          {/* 竞争 × 学费梯度摘要条 */}
          {asQueryItems.length > 0 && (
            <div className="tnum grid gap-2.5 border-t border-[var(--c-border)] pt-3 sm:grid-cols-3">
              {tuitionTiers.map((tier) => (
                <div key={tier.key} className="rounded-md bg-[var(--c-bg)] px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--c-fg)]">{tier.title}</span>
                    <span className={cn('font-mono font-bold', getRateTextClass(tier.weightedRatePct))}>
                      {tier.weightedRatePct != null ? `${tier.weightedRatePct}%` : '—'}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--c-muted-fg)]">
                    {tier.schools} 校 · {fmt(tier.seats)} 人
                    {tier.surplusCount > 0 ? ` · 含 ${tier.surplusCount} 校 ≥100%` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {yearEntries.length > 1 && (
        <Card
          title={chartTab === 'split' ? '历年招生计划构成（公办 vs 民办）' : '历年全省计划与报名人数走势'}
          extra={
            hasDemandData ? (
              <Segmented<'split' | 'demand'>
                size="small"
                value={chartTab}
                onChange={setChartTab}
                options={[
                  { value: 'split', label: '公办 vs 民办' },
                  { value: 'demand', label: '计划 vs 报名' },
                ]}
              />
            ) : undefined
          }
        >
          {chartTab === 'split' ? (
            <SimpleChart
              height={240}
              markLines={POLICY_MARK_LINES}
              xData={yearEntries.map((e) => e.year)}
              series={[
                { name: '公办计划', data: yearEntries.map((e) => e.pub), type: 'bar', stack: 'maj', color: '#0f8564' },
                { name: '民办计划', data: yearEntries.map((e) => e.pri), type: 'bar', stack: 'maj', color: '#9fb3d1' },
              ]}
            />
          ) : (
            <SimpleChart
              height={240}
              markLines={POLICY_MARK_LINES}
              xData={yearEntries.map((e) => e.year)}
              series={[
                { name: '总招生计划', data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1c5bd6' },
                { name: '全省报名人数', data: yearEntries.map((e) => e.applicants), type: 'line', color: '#d46b17' },
              ]}
            />
          )}
        </Card>
      )}

      <Card
        styles={{ body: { padding: 0 } }}
        title={
          <div className="space-y-1 py-1">
            <div className="text-sm font-bold text-[var(--c-fg)]">
              {viewMode === 'matrix'
                ? `各院校历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`
                : viewMode === 'courses'
                  ? `${selectedYear} 年按专业课聚类备选院校（共 ${courseClusters.length} 门专业课）`
                  : `${selectedYear} 年招生院校、分数线与考试科目`}
            </div>
            <p className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
              {viewMode === 'matrix'
                ? `共 ${matrixRows.length} 所院校 · 固定首列横向对比`
                : viewMode === 'courses'
                  ? `同考同一门专业课可在网报期低成本切校 · 显示 ${visible.length} 所院校`
                  : `显示 ${visible.length} / ${plans.length} 所院校 · 附该校历年人数、分数线与教材`}
            </p>
            <RateLegend className="font-normal" />
          </div>
        }
        extra={
          <div className="flex flex-wrap items-center gap-2 py-2">
            <Segmented<'cards' | 'courses' | 'matrix'>
              size="small"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'cards', label: '详细与科目' },
                { value: 'courses', label: '按专业课聚类' },
                { value: 'matrix', label: '历年总表' },
              ]}
            />

            {viewMode === 'matrix' && (
              <Segmented<MatrixMetric>
                size="small"
                value={matrixMetric}
                onChange={setMatrixMetric}
                options={[
                  { value: 'plan', label: '计划' },
                  { value: 'applicants', label: '报名' },
                  { value: 'rate', label: '计划/报名比' },
                ]}
              />
            )}

            {viewMode !== 'matrix' && availableYears.length > 1 && (
              <Select
                size="small"
                value={String(selectedYear)}
                options={availableYears.map((y) => ({ value: String(y), label: `${y} 年` }))}
                onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                className="w-[92px]"
              />
            )}

            {viewMode !== 'matrix' && juniorTerm.length >= 2 && (
              <>
                <Tag color="blue" className="m-0 text-xs">「{juniorTerm}」可报 {eligibleCount} 所</Tag>
                <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                  <span className="text-xs">仅看可报</span>
                </Checkbox>
              </>
            )}

            <Segmented
              size="small"
              value={typeFilter}
              onChange={(v) => setTypeFilter(String(v))}
              options={[
                { value: 'all', label: '全部' },
                { value: '公办', label: '公办' },
                { value: '民办', label: '民办' },
                { value: '独立学院', label: '独立学院' },
              ]}
            />
          </div>
        }
      >
        {viewMode === 'matrix' ? (
          <Table<MajorMatrixRow>
            rowKey="schoolId"
            size="small"
            columns={matrixColumns}
            dataSource={matrixRows}
            pagination={false}
            scroll={{ x: 'max-content' }}
          />
        ) : viewMode === 'courses' ? (
          courseClusters.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--c-muted-fg)]">暂无专业课分类信息</div>
          ) : (
            <div className="divide-y divide-[var(--c-border)]">
              {courseClusters.map((cluster) => {
                const rv = getRateVisual(cluster.weightedRatePct);
                return (
                  <div key={cluster.course} className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[var(--c-fg)]">{cluster.course}</span>
                        {cluster.hasMath && <Tag color="orange" className="m-0 text-xs">高数类</Tag>}
                        <Tag color="blue" className="tnum m-0 text-xs">
                          共 {cluster.schools} 校（公 {cluster.publicSchools} · 民 {cluster.privateSchools}）
                        </Tag>
                        <span className="tnum text-xs text-[var(--c-muted-fg)]">
                          稳定 {cluster.stableCount}/{cluster.rows}
                        </span>
                      </div>
                      <div className="tnum flex items-center gap-3 text-xs">
                        <span className="text-[var(--c-fg-sub)]">计划 {fmt(cluster.seats)} 人</span>
                        <span className={cn('font-mono font-bold', rv.textClass)}>
                          加权报录比 {cluster.weightedRatePct != null ? `${cluster.weightedRatePct}%` : '—'}
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-2.5 md:grid-cols-2">
                      {cluster.items.map((item) => {
                        const irv = getRateVisual(item.row.planRatePct);
                        return (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-3 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2.5"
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
                                    className="truncate text-sm font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]"
                                  >
                                    {item.row.school}
                                  </Link>
                                  {item.row.type && (
                                    <Tag color={item.row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">
                                      {item.row.type}
                                    </Tag>
                                  )}
                                  {item.match === 'yes' && <Tag color="green" className="m-0 text-xs">明确可报</Tag>}
                                  {item.match === 'category' && <Tag color="purple" className="m-0 text-xs">大类覆盖</Tag>}
                                  {item.match === 'unrestricted' && <Tag color="blue" className="m-0 text-xs">不限专业</Tag>}
                                </div>
                                <p className="tnum text-xs text-[var(--c-muted-fg)]">
                                  {item.courses.join(' + ')}
                                  {item.row.examTotalScoreNum ? ` · ${item.row.examTotalScoreNum}分` : ''}
                                  {' · '}
                                  {item.row.tuitionNum ? `¥${fmt(item.row.tuitionNum)}/年` : (item.row.tuition || '按本科标准')}
                                </p>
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
                              <p className="font-mono font-bold text-[var(--c-fg)]">{fmt(item.row.planTotalNum)} 人</p>
                              <p className={cn('font-mono font-semibold', irv.textClass)}>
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
                );
              })}
            </div>
          )
        ) : (
          <ul className="divide-y divide-[var(--c-border)]">
            {visible.map(({ row, history, level, reason, courses }) => {
              const hasDrawer = Boolean(row.scope || row.examBooks || row.examLine || row.scoreNote);
              const drawerTags = [
                row.scope ? '报考范围' : null,
                row.examBooks ? '参考教材' : null,
                row.examLine || row.scoreNote ? '分数线/单科线' : null,
              ].filter(Boolean);

              return (
                <li key={`${row.schoolId}-${row.majorId}`} className="px-4 py-4 transition-colors hover:bg-[var(--c-accent-soft)]/30 sm:px-5">
                  <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Link href={`/schools/${row.schoolId}`} className="mt-0.5 shrink-0">
                        <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
                      </Link>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link href={`/schools/${row.schoolId}`} className="text-base font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {row.school}
                          </Link>
                          {row.type && (
                            <Tag color={row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">{row.type}</Tag>
                          )}
                          {level === 'yes' && (
                            <Tag color="green" className="m-0 text-xs">专业明确可报{reason ? ` · ${reason}` : ''}</Tag>
                          )}
                          {level === 'category' && (
                            <Tag color="purple" className="m-0 text-xs">所属大类覆盖{reason ? ` · ${reason}` : ''}</Tag>
                          )}
                          {level === 'unrestricted' && (
                            <Tag color="blue" className="m-0 text-xs">不限专业</Tag>
                          )}
                        </div>

                        <div className="tnum flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--c-fg-sub)]">
                          <Tag color="blue" className="m-0 text-xs">
                            {row.examPublicCourse ? '英语 + ' : ''}{courses.length ? courses.join(' + ') : '科目未公布'}
                            {row.examTotalScoreNum ? ` · ${row.examTotalScoreNum}分` : ''}
                          </Tag>
                          <ExamMetaTags
                            examStability={row.examStability}
                            examStabilityNote={row.examStabilityNote}
                            examTotalScoreNum={row.examTotalScoreNum}
                            examPublicCourse={row.examPublicCourse}
                          />
                          {row.location && <span className="text-[var(--c-muted-fg)]">{row.location}</span>}
                          <span className="text-[var(--c-muted-fg)]">
                            {row.tuitionNum ? `¥${row.tuitionNum.toLocaleString('zh-CN')}/年` : (row.tuition || '按本科标准')}
                          </span>
                          {row.minScoreNum != null && (
                            <Tag color="green" className="m-0 text-xs font-semibold">
                              最低 {row.minScoreNum} 分{row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}
                            </Tag>
                          )}
                          {row.specialMinScoreNum != null && (
                            <Tag color="orange" className="m-0 text-xs">专项 {row.specialMinScoreNum} 分</Tag>
                          )}
                        </div>

                        <PlanHistoryStrip history={history} activeYear={selectedYear} mode="regular" maxRecent={5} />

                        {hasDrawer && (
                          <Collapse
                            ghost
                            size="small"
                            destroyOnHidden
                            className="[&_.ant-collapse-header]:!px-0 [&_.ant-collapse-header]:!py-0.5 [&_.ant-collapse-content-box]:!px-0 [&_.ant-collapse-content-box]:!pt-1.5 [&_.ant-collapse-content-box]:!pb-0"
                            items={[
                              {
                                key: 'd',
                                label: (
                                  <span className="block truncate text-xs text-[var(--c-fg-sub)]">
                                    <span className="font-medium">{drawerTags.join(' · ')}</span>
                                    {row.scope && (
                                      <span className="text-[var(--c-muted-fg)]">
                                        {' '}— {row.scope.length > 42 ? `${row.scope.slice(0, 42)}…` : row.scope}
                                      </span>
                                    )}
                                  </span>
                                ),
                                children: (
                                  <div className="space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 text-xs leading-5">
                                    {row.scope && (
                                      <p className="whitespace-pre-wrap break-words text-[var(--c-fg)]">
                                        <strong className="font-semibold">报考范围：</strong>{row.scope}
                                      </p>
                                    )}
                                    {row.examBooks && (
                                      <p className="break-words text-[var(--c-fg-sub)]">
                                        <strong className="font-semibold text-[var(--c-fg)]">参考教材：</strong>{row.examBooks}
                                      </p>
                                    )}
                                    {row.examLine && (
                                      <p className="text-[var(--c-fg-sub)]">
                                        <strong className="font-semibold text-[var(--c-fg)]">单科线：</strong>{row.examLine}
                                      </p>
                                    )}
                                    {row.scoreNote && (
                                      <p className="text-[var(--c-fg-sub)]">
                                        <strong className="font-semibold text-[var(--c-fg)]">分数线说明：</strong>{row.scoreNote}
                                      </p>
                                    )}
                                    <div className="flex flex-wrap items-center gap-4">
                                      {row.sourceUrl && (
                                        <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                                          简章原文 <ExternalLink size={11} aria-hidden />
                                        </a>
                                      )}
                                      {row.scoreSourceUrl && (
                                        <a href={row.scoreSourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                                          分数线/控线公告 <ExternalLink size={11} aria-hidden />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ),
                              },
                            ]}
                          />
                        )}
                      </div>
                    </div>

                    <PlanMetric
                      plan={row.planTotalNum}
                      planLabel={`${selectedYear} 计划`}
                      applicants={row.applicantsNum}
                      ratePct={row.planRatePct}
                      subText={`普通 ${fmt(row.planRegularNum)}`}
                      rateScopeNote={buildRateScopeNote({
                        track: 'regular',
                        applicantsSource: row.applicantsSource,
                        planIncludesAllTracks: true,
                      })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {discontinuedSchools.length > 0 && (
        <Collapse
          items={[
            {
              key: 'disc',
              label: (
                <span className="text-xs font-semibold text-[var(--c-amber)]">
                  避坑提醒：近年曾招该专业、{latestYear} 年未招生的院校（{discontinuedSchools.length} 所）
                </span>
              ),
              children: (
                <div className="flex flex-wrap gap-2">
                  {discontinuedSchools.map((s) => (
                    <Link key={s.schoolId} href={`/schools/${s.schoolId}`}>
                      <Tag className="tnum m-0 cursor-pointer hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]">
                        <strong>{s.school}</strong> · 最近 {s.lastYear} 年招 {fmt(s.byYear[s.lastYear]?.plan)} 人
                      </Tag>
                    </Link>
                  ))}
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
