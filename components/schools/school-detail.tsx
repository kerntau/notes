'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Card, Checkbox, Collapse, Input, Progress, Segmented, Select, Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ExternalLink, Search } from 'lucide-react';
import { loadVocationalIndex, type SchoolEntity } from '@/lib/zsb/data';
import { POLICY_MARK_LINES, getRateTextClass } from '@/lib/zsb/metrics';
import { cleanCourse, type PlanRow } from '@/lib/zsb/query';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { withBase } from '@/lib/zsb/base-path';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { RateLegend } from '@/components/ui/rate-legend';
import { SimpleChart } from '@/components/ui/simple-chart';
import { PageShell } from '@/components/ui/page-shell';
import { cn } from '@/components/ui/cn';
import { ExamMetaTags, buildRateScopeNote } from '@/components/zsb/plan-badges';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

type MatrixMetric = 'plan' | 'applicants' | 'rate';

type SchoolMatrixRow = {
  majorId: string;
  major: string;
  code: string | null;
  category: string | null;
  activeInLatest: boolean;
  lastYear: number;
  byYear: Record<number, { total: number | null; regular: number | null; applicants: number | null; rate: number | null }>;
  latestVal: number;
};

export function SchoolDetail({
  entity,
  latestYear,
  plansByYear,
}: {
  entity: SchoolEntity;
  latestYear: number;
  plansByYear: Record<number, PlanRow[]>;
}) {
  const { prefs } = useZsbPrefs();
  const availableYears = useMemo(
    () => Object.keys(plansByYear).map(Number).sort((a, b) => b - a),
    [plansByYear],
  );
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] ?? latestYear);
  const [viewMode, setViewMode] = useState<'cards' | 'matrix'>('cards');
  const [matrixMetric, setMatrixMetric] = useState<MatrixMetric>('plan');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);

  useEffect(() => {
    let alive = true;
    loadVocationalIndex().then((idx) => { if (alive) setVocIndex(idx); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const historyByMajor = useMemo(() => {
    const map = new Map<string, NonNullable<PlanRow['history']>>();
    const ys = Object.keys(plansByYear).map(Number).sort((a, b) => a - b);
    for (const y of ys) {
      for (const r of plansByYear[y] ?? []) {
        if (!map.has(r.majorId)) map.set(r.majorId, []);
        map.get(r.majorId)!.push({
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
        history: historyByMajor.get(row.majorId) ?? row.history ?? [],
        level: m?.level ?? null,
        reason: m?.reason ?? null,
        courses: [cleanCourse(row.examCourse1), cleanCourse(row.examCourse2)].filter((c): c is string => Boolean(c)),
      };
    }),
    [plans, historyByMajor, resolvedJunior],
  );

  const eligibleCount = useMemo(
    () => annotated.filter((i) => i.level === 'yes' || i.level === 'category' || i.level === 'unrestricted').length,
    [annotated],
  );

  const visible = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return annotated.filter(({ row, level, courses }) => {
      if (onlyEligible && resolvedJunior && level !== 'yes' && level !== 'category' && level !== 'unrestricted') return false;
      if (q) {
        const txt = [row.major, row.code, row.scope, row.majorCategory, ...courses].filter(Boolean).join(' ').toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }, [annotated, onlyEligible, resolvedJunior, keyword]);

  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo<SchoolMatrixRow[]>(() => {
    const map = new Map<string, SchoolMatrixRow>();
    for (const y of availableYears) {
      for (const r of plansByYear[y] ?? []) {
        let entry = map.get(r.majorId);
        if (!entry) {
          entry = {
            majorId: r.majorId,
            major: r.major,
            code: r.code ?? null,
            category: r.majorCategory ?? null,
            activeInLatest: false,
            lastYear: y,
            byYear: {},
            latestVal: 0,
          };
          map.set(r.majorId, entry);
        }
        entry.byYear[y] = {
          total: r.planTotalNum ?? null,
          regular: r.planRegularNum ?? null,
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

    const q = keyword.trim().toLowerCase();
    return [...map.values()]
      .filter((row) => !q || row.major.toLowerCase().includes(q) || (row.code ?? '').toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.activeInLatest !== b.activeInLatest) return a.activeInLatest ? -1 : 1;
        return b.latestVal - a.latestVal || b.lastYear - a.lastYear || a.major.localeCompare(b.major, 'zh-CN');
      });
  }, [plansByYear, availableYears, latestYear, keyword]);

  const matrixColumns: ColumnsType<SchoolMatrixRow> = useMemo(
    () => [
      {
        title: '本科专业',
        dataIndex: 'major',
        key: 'major',
        fixed: 'left',
        width: 156,
        render: (_, row) => (
          <Link href={`/majors/${row.majorId}`} className="inline-flex max-w-[144px] items-center gap-1.5 font-semibold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)] sm:max-w-none sm:gap-2">
            <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
            <span className="truncate">{row.major}</span>
          </Link>
        ),
      },
      ...matrixYears.map((y) => ({
        title: String(y),
        key: `y_${y}`,
        align: 'right' as const,
        width: 78,
        render: (_: unknown, row: SchoolMatrixRow) => {
          const cell = row.byYear[y];
          if (!cell) return <span className="text-[var(--c-border-strong)]">—</span>;
          if (matrixMetric === 'plan') {
            return <span className={cn('tnum', y === latestYear && 'font-bold text-[var(--c-fg)]')}>{fmt(cell.total ?? cell.regular)}</span>;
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

  const discontinuedMajors = useMemo(
    () => matrixRows.filter((r) => !r.activeInLatest && r.lastYear >= latestYear - 4),
    [matrixRows, latestYear],
  );

  const latestMajorsSum = useMemo(
    () => (plansByYear[latestYear] ?? []).reduce((s, r) => s + (r.planTotalNum ?? 0), 0),
    [plansByYear, latestYear],
  );
  const unallocatedDiff = entity.latestPlan != null && latestMajorsSum > 0 && entity.latestPlan > latestMajorsSum
    ? entity.latestPlan - latestMajorsSum
    : 0;

  const yearEntries = useMemo(
    () => entity.years.map((y) => ({
      year: y,
      plan: entity.planByYear[String(y)] ?? null,
      applicants: entity.applicantsByYear[String(y)] ?? null,
    })),
    [entity],
  );
  const hasApplicantsSeries = yearEntries.some((e) => e.applicants != null);

  const trackParts = useMemo(() => {
    const list = [
      { label: '普通', value: entity.latestPlanRegular, stroke: 'var(--c-accent)' },
      { label: '专项', value: entity.latestPlanSpecial, stroke: 'var(--c-amber)' },
      { label: '退役', value: entity.latestPlanVeteran, stroke: 'var(--c-emerald)' },
      { label: '技能', value: entity.latestPlanSkill, stroke: 'var(--c-violet)' },
    ].filter((x) => typeof x.value === 'number' && x.value > 0) as { label: string; value: number; stroke: string }[];
    const sum = list.reduce((s, x) => s + x.value, 0);
    return { list, sum };
  }, [entity]);

  const changes = entity.latestChanges ?? null;

  return (
    <div>
      {/* 高校主页实景横幅头图 */}
      <section
        className="school-banner text-white"
        style={{ backgroundImage: `url(${withBase('/images/school-header-bg.jpg')})` }}
      >
        <div className="w-wide relative z-10 px-4 py-6 sm:px-6 sm:py-8">
          <nav aria-label="面包屑" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-white/65">
            <Link href="/" className="transition-colors hover:text-white">首页</Link>
            <span aria-hidden>/</span>
            <Link href="/schools" className="transition-colors hover:text-white">院校库</Link>
            <span aria-hidden>/</span>
            <span aria-current="page" className="text-white">{entity.name}</span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="flex aspect-square shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-md ring-2 ring-white/25">
                <SchoolEmblem schoolId={entity.id} badge={entity.badge} name={entity.name} type={entity.type} size="lg" className="border-0 sm:h-16 sm:w-16" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{entity.name}</h1>
                  {entity.type && (
                    <span
                      className={cn(
                        'rounded-sm px-2 py-0.5 text-xs font-semibold',
                        entity.type === '公办' ? 'bg-emerald-500/25 text-emerald-200' : 'bg-white/15 text-white/90',
                      )}
                    >
                      {entity.type}本科
                    </span>
                  )}
                  <span
                    className={cn(
                      'rounded-sm px-2 py-0.5 text-xs font-semibold',
                      entity.isActive2026 ? 'bg-amber-400/25 text-[var(--c-banner-gold)]' : 'bg-red-500/25 text-red-200',
                    )}
                  >
                    {entity.status}
                  </span>
                </div>

                <p className="text-xs leading-5 text-white/80">
                  {entity.location ?? '湖北'} · 主管部门：{entity.authority ?? '—'} · 在招 {entity.years.length} 年（{entity.firstYear ?? '—'}—{entity.lastYear ?? '—'}）
                  {entity.aliases.length > 0 && ` · 曾用名：${entity.aliases.join('、')}`}
                </p>
                {entity.latestTuitionText && (
                  <p className="max-w-[66ch] text-pretty text-xs leading-5 text-white/70">
                    学费说明：{entity.latestTuitionText}
                  </p>
                )}
              </div>
            </div>

            <div className="tnum grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:shrink-0">
              <div className="rounded-md border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="text-xs text-white/70">{latestYear} 总计划</p>
                <p className="mt-1 text-lg font-bold text-white">{fmt(entity.latestPlan)} 人</p>
              </div>
              <div className="rounded-md border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="text-xs text-white/70">{latestYear} 报名人数</p>
                <p className="mt-1 text-lg font-bold text-white">
                  {entity.latestApplicants != null ? `${fmt(entity.latestApplicants)} 人` : '未公布'}
                </p>
              </div>
              <div className="rounded-md border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="text-xs text-white/70">计划 / 报名比</p>
                <p className="mt-1 text-lg font-bold text-[var(--c-banner-gold)]">
                  {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
                </p>
              </div>
              <div className="rounded-md border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="text-xs text-white/70">{latestYear} 招生专业</p>
                <p className="mt-1 text-lg font-bold text-white">{entity.latestMajorCount} 个</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PageShell width="wide" className="space-y-5 py-6 sm:py-8">
        {(trackParts.sum > 0 || entity.latestLine || changes) && (
          <Card size="small">
            <div className="space-y-3.5">
              {trackParts.sum > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--c-fg)]">{latestYear} 年四类计划结构</span>
                    <span className="tnum text-[var(--c-muted-fg)]">
                      {trackParts.list.map((p) => `${p.label} ${p.value}`).join(' · ')}
                    </span>
                  </div>
                  <div
                    className={cn(
                      'grid gap-x-5 gap-y-2.5',
                      trackParts.list.length === 1
                        ? 'grid-cols-1'
                        : trackParts.list.length === 2
                          ? 'sm:grid-cols-2'
                          : trackParts.list.length === 3
                            ? 'sm:grid-cols-3'
                            : 'sm:grid-cols-2 lg:grid-cols-4',
                    )}
                  >
                    {trackParts.list.map((p) => {
                      const pct = Math.round((p.value / trackParts.sum) * 100);
                      return (
                        <div key={p.label} className="space-y-1">
                          <div className="tnum flex items-center justify-between text-xs">
                            <span className="font-medium text-[var(--c-fg-sub)]">{p.label}</span>
                            <span className="text-[var(--c-muted-fg)]">
                              <strong className="text-[var(--c-fg)]">{p.value.toLocaleString('zh-CN')}</strong> 人 · {pct}%
                            </span>
                          </div>
                          <Progress
                            percent={pct}
                            showInfo={false}
                            size={['100%', 6]}
                            strokeColor={p.stroke}
                            railColor="var(--c-surface)"
                            className="!m-0 !leading-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                  {unallocatedDiff > 0 && (
                    <p className="tnum text-xs text-[var(--c-muted-fg)]">
                      注：全校总计划含校级统筹未分专业单列的退役士兵/技能免试计划 {unallocatedDiff} 人。
                    </p>
                  )}
                </div>
              )}

              {changes && (
                <div className="tnum flex flex-wrap items-center gap-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2 text-xs">
                  <span className="font-semibold text-[var(--c-fg)]">
                    较 {changes.prevYear} 年招考异动：
                  </span>
                  {changes.planDelta != null && (
                    <Tag color={changes.planDelta > 0 ? 'green' : changes.planDelta < 0 ? 'orange' : 'default'} className="m-0 font-mono text-xs font-semibold">
                      总计划 {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta} 人
                      {changes.planDeltaPct != null ? ` (${changes.planDeltaPct > 0 ? `+${changes.planDeltaPct}%` : `${changes.planDeltaPct}%`})` : ''}
                    </Tag>
                  )}
                  {(changes.expandedMajors > 0 || changes.shrunkMajors > 0) && (
                    <span className="text-[var(--c-fg-sub)]">
                      普通扩招 {changes.expandedMajors} 专业 · 缩招 {changes.shrunkMajors} 专业
                    </span>
                  )}
                  {changes.addedMajors.length > 0 && (
                    <Tooltip title={changes.addedMajors.join('、')}>
                      <Tag color="blue" className="m-0 cursor-help text-xs">
                        新增 {changes.addedMajors.length} 专业（{changes.addedMajors.slice(0, 2).join('、')}{changes.addedMajors.length > 2 ? '…' : ''}）
                      </Tag>
                    </Tooltip>
                  )}
                  {changes.removedMajors.length > 0 && (
                    <Tooltip title={changes.removedMajors.join('、')}>
                      <Tag color="red" className="m-0 cursor-help text-xs">
                        停招 {changes.removedMajors.length} 专业（{changes.removedMajors.slice(0, 2).join('、')}{changes.removedMajors.length > 2 ? '…' : ''}）
                      </Tag>
                    </Tooltip>
                  )}
                  {changes.examChangedMajors > 0 && (
                    <Tag color="gold" className="m-0 text-xs">
                      科目/教材调整 {changes.examChangedMajors} 专业
                    </Tag>
                  )}
                </div>
              )}

              {entity.latestLine && (
                <Alert
                  type="warning"
                  showIcon
                  title={
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span>
                        <strong>{latestYear} 单科控线：</strong>{entity.latestLine}
                        {entity.scoreMinRange2026 && (
                          <Tag color="green" className="tnum ml-2 mr-0 font-semibold">
                            {latestYear} 最低录取分 {entity.scoreMinRange2026[0]}—{entity.scoreMinRange2026[1]} 分
                          </Tag>
                        )}
                      </span>
                      {entity.scoreSourceUrl2026 && (
                        <a
                          href={entity.scoreSourceUrl2026}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
                        >
                          分数线/控线公告 <ExternalLink size={11} aria-hidden />
                        </a>
                      )}
                    </div>
                  }
                />
              )}
            </div>
          </Card>
        )}

        <div className={entity.transitions.length > 0 ? 'grid gap-5 lg:grid-cols-12' : ''}>
          {yearEntries.length > 1 && (
            <div className={entity.transitions.length > 0 ? 'lg:col-span-8' : ''}>
              <Card
                title="历年全校招生计划与报名走势"
                extra={
                  <span className="tnum text-xs text-[var(--c-muted-fg)]">
                    累计总计划 {fmt(entity.planTotal)} 人 · {entity.firstYear}—{entity.lastYear}
                  </span>
                }
              >
                <SimpleChart
                  height={240}
                  markLines={POLICY_MARK_LINES}
                  xData={yearEntries.map((e) => e.year)}
                  series={
                    hasApplicantsSeries
                      ? [
                          { name: '全校招生计划', data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1c5bd6' },
                          { name: '全校报名人数', data: yearEntries.map((e) => e.applicants), type: 'line', color: '#d46b17' },
                        ]
                      : [{ name: '全校招生计划', data: yearEntries.map((e) => e.plan), type: 'line', color: '#1c5bd6' }]
                  }
                />
              </Card>
            </div>
          )}

          {entity.transitions.length > 0 && (
            <div className="lg:col-span-4">
              <Card title="院校沿革与招考变迁" className="h-full">
                <ul className="divide-y divide-[var(--c-border)]">
                  {entity.transitions.map((tr, idx) => (
                    <li key={`${tr.year}-${idx}`} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="tnum font-bold text-[var(--c-fg)]">{tr.year ?? '—'} 年</span>
                        <Tag
                          color={tr.event === '停招' ? 'red' : tr.event === '转设' || tr.event === '更名' ? 'orange' : 'blue'}
                          className="m-0 text-xs"
                        >
                          {tr.event}
                        </Tag>
                      </div>
                      <p className="mt-1.5 leading-5 text-[var(--c-fg-sub)]">{tr.detail}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>

        <Card
          styles={{ body: { padding: 0 } }}
          title={
            <div className="space-y-1 py-1">
              <div className="text-sm font-bold text-[var(--c-fg)]">
                {viewMode === 'matrix'
                  ? `各专业历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`
                  : `${selectedYear} 年招生专业、分数线与考试科目`}
              </div>
              <p className="tnum text-xs font-normal text-[var(--c-muted-fg)]">
                {viewMode === 'matrix'
                  ? `共汇总 ${matrixRows.length} 个专业 · 固定首列横向对照`
                  : `显示 ${visible.length} / ${plans.length} 个专业 · 附历年人数、单科控线与教材`}
              </p>
              <RateLegend className="font-normal" />
            </div>
          }
          extra={
            <div className="flex flex-wrap items-center gap-2 py-2">
              <Segmented<'cards' | 'matrix'>
                size="small"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'cards', label: '详细与科目' },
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

              {viewMode === 'cards' && availableYears.length > 1 && (
                <Select
                  size="small"
                  value={String(selectedYear)}
                  options={availableYears.map((y) => ({ value: String(y), label: `${y} 年` }))}
                  onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                  className="w-[92px]"
                />
              )}

              {viewMode === 'cards' && juniorTerm.length >= 2 && (
                <>
                  <Tag color="blue" className="m-0 text-xs">「{juniorTerm}」可报 {eligibleCount} 个</Tag>
                  <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                    <span className="text-xs">仅看可报</span>
                  </Checkbox>
                </>
              )}

              <Input
                size="small"
                allowClear
                prefix={<Search size={13} className="text-[var(--c-muted-fg)]" aria-hidden />}
                placeholder="搜专业或科目"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="w-[160px]"
              />
            </div>
          }
        >
          {viewMode === 'matrix' ? (
            <Table<SchoolMatrixRow>
              rowKey="majorId"
              size="small"
              columns={matrixColumns}
              dataSource={matrixRows}
              pagination={false}
              scroll={{ x: 'max-content' }}
            />
          ) : (
            <ul className="divide-y divide-[var(--c-border)]">
              {visible.map(({ row, history, level, reason, courses }) => {
                const customLine = row.examLine && row.examLine !== entity.latestLine ? row.examLine : null;
                const hasDrawer = Boolean(row.examBooks || row.scope || row.note || customLine || row.examQuestionLimit || row.scoreNote);
                const drawerTags = [
                  row.scope ? '报考范围' : null,
                  row.examBooks ? '参考教材' : null,
                  customLine || row.examQuestionLimit || row.scoreNote ? '分数线/单科线' : null,
                  row.note ? '备注' : null,
                ].filter(Boolean);

                return (
                  <li key={`${row.schoolId}-${row.majorId}`} className="px-4 py-4 transition-colors hover:bg-[var(--c-accent-soft)]/30 sm:px-5">
                    <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <MajorCategoryBadge name={row.major} category={row.majorCategory} size="sm" className="mt-0.5" />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link href={`/majors/${row.majorId}`} className="text-base font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                              {row.major}
                            </Link>
                            {row.code && <span className="tnum text-xs text-[var(--c-muted-fg)]">{row.code}</span>}
                            {row.majorCategory && <Tag className="m-0 text-xs">{row.majorCategory}</Tag>}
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
                            <span className="text-[var(--c-muted-fg)]">
                              {row.tuitionNum ? `¥${row.tuitionNum.toLocaleString('zh-CN')}/年` : (row.tuition || '按本科标准')}
                            </span>
                            <span className="text-[var(--c-muted-fg)]">
                              普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)}
                              {row.planSkillNum != null && row.planSkillNum > 0 ? ` · 技能 ${fmt(row.planSkillNum)}` : ''}
                            </span>
                            {row.minScoreNum != null && (
                              <Tag color="green" className="m-0 text-xs font-semibold">
                                最低 {row.minScoreNum} 分{row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}
                              </Tag>
                            )}
                            {row.specialMinScoreNum != null && (
                              <Tag color="orange" className="m-0 text-xs">专项 {row.specialMinScoreNum} 分</Tag>
                            )}
                            {row.veteranMinScoreNum != null && (
                              <Tag className="m-0 text-xs">退役 {row.veteranMinScoreNum} 分</Tag>
                            )}
                            {row.specialAdmittedNum != null && (
                              <Tag color="blue" className="m-0 text-xs">专项实录 {row.specialAdmittedNum} 人</Tag>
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
                                      {customLine && (
                                        <p className="text-[var(--c-fg-sub)]">
                                          <strong className="font-semibold text-[var(--c-fg)]">专业单科线：</strong>{customLine}
                                        </p>
                                      )}
                                      {row.examQuestionLimit && (
                                        <p className="text-[var(--c-amber)]">
                                          <strong className="font-semibold">题型要求：</strong>{row.examQuestionLimit}
                                        </p>
                                      )}
                                      {row.note && <p className="text-[var(--c-muted-fg)]">备注：{row.note}</p>}
                                      {row.scoreNote && (
                                        <p className="text-[var(--c-fg-sub)]">
                                          <strong className="font-semibold text-[var(--c-fg)]">分数线与控线说明：</strong>{row.scoreNote}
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
                        subText={row.admittedNum != null ? `录取 ${fmt(row.admittedNum)} 人` : `${selectedYear} 招生计划`}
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

        {discontinuedMajors.length > 0 && (
          <Collapse
            items={[
              {
                key: 'disc',
                label: (
                  <span className="text-xs font-semibold text-[var(--c-amber)]">
                    避坑提醒：该校近年曾招、{latestYear} 年未招生的专业（{discontinuedMajors.length} 个）
                  </span>
                ),
                children: (
                  <div className="flex flex-wrap gap-2">
                    {discontinuedMajors.map((m) => (
                      <Link key={m.majorId} href={`/majors/${m.majorId}`}>
                        <Tag className="tnum m-0 cursor-pointer hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]">
                          <strong>{m.major}</strong> · 最近 {m.lastYear} 年招 {fmt(m.byYear[m.lastYear]?.total)} 人
                        </Tag>
                      </Link>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        )}
      </PageShell>
    </div>
  );
}
