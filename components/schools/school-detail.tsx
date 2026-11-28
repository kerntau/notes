'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card, Chip } from '@heroui/react';
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  CheckCircle2,
  CircleDot,
  ExternalLink,
  FileText,
  FolderTree,
  History,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { loadVocationalIndex, type SchoolEntity } from '@/lib/zsb/data';
import { cleanCourse, type PlanRow } from '@/lib/zsb/query';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { HeroCheckbox, HeroSearch, HeroSelect, HeroTabs } from '@/components/ui/hero-controls';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';

const fmt = (n?: number | null) => (typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—');

type MatrixMetric = 'plan' | 'applicants' | 'rate';

function rateColor(rate: number | null | undefined): string {
  if (rate == null) return 'text-[var(--c-muted-fg)]';
  if (rate < 25) return 'text-[var(--c-amber)]';
  if (rate >= 65) return 'text-[var(--c-emerald)]';
  return 'text-[var(--c-accent)]';
}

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

  // 由 plansByYear 实时聚合每个专业的完整历年计划/报名/录取序列（零静态 HTML 冗余）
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

  // 全校分专业历年三指标矩阵（计划人数 / 报名人数 / 计划报名比）
  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo(() => {
    const map = new Map<string, {
      majorId: string;
      major: string;
      code: string | null;
      category: string | null;
      activeInLatest: boolean;
      lastYear: number;
      byYear: Record<number, { total: number | null; regular: number | null; applicants: number | null; rate: number | null }>;
      latestVal: number;
    }>();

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

  const discontinuedMajors = useMemo(
    () => matrixRows.filter((r) => !r.activeInLatest && r.lastYear >= latestYear - 4),
    [matrixRows, latestYear],
  );

  // 检测校级总计划与分专业计划合计差额（通常为未分专业单列的退役士兵/技能免试计划）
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
      { label: '普通', value: entity.latestPlanRegular, color: 'bg-[var(--c-accent)]' },
      { label: '专项', value: entity.latestPlanSpecial, color: 'bg-[var(--c-amber)]' },
      { label: '退役', value: entity.latestPlanVeteran, color: 'bg-[var(--c-emerald)]' },
      { label: '技能', value: entity.latestPlanSkill, color: 'bg-[var(--c-violet)]' },
    ].filter((x) => typeof x.value === 'number' && x.value > 0) as { label: string; value: number; color: string }[];
    const sum = list.reduce((s, x) => s + x.value, 0);
    return { list, sum };
  }, [entity]);

  return (
    <div className="space-y-6">
      {/* 1. 院校档案全景卡 */}
      <Card className="ui-surface rounded-lg p-5 sm:p-6">
        <Card.Content className="space-y-5 p-0">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              <SchoolEmblem schoolId={entity.id} badge={entity.badge} name={entity.name} type={entity.type} size="xl" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {entity.type && (
                    <Chip size="sm" variant="soft" color={entity.type === '公办' ? 'success' : 'default'}>
                      {entity.type}
                    </Chip>
                  )}
                  <Chip size="sm" variant="soft" color={entity.isActive2026 ? 'accent' : 'warning'}>
                    {entity.status}
                  </Chip>
                  {entity.location && (
                    <span className="inline-flex items-center gap-1 text-xs text-[var(--c-muted-fg)]">
                      <MapPin size={12} strokeWidth={1.8} aria-hidden /> {entity.location}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--c-fg-sub)]">
                  主管部门：{entity.authority ?? '—'} · 在招 {entity.years.length} 年（{entity.firstYear ?? '—'}—{entity.lastYear ?? '—'}）
                  {entity.aliases.length > 0 && ` · 曾用名：${entity.aliases.join('、')}`}
                </p>
                {entity.latestTuitionText && (
                  <p className="text-xs text-[var(--c-muted-fg)]">学费说明：{entity.latestTuitionText}</p>
                )}
              </div>
            </div>

            <div className="tnum grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 总计划</p>
                <p className="mt-0.5 text-lg font-bold text-[var(--c-fg)]">{fmt(entity.latestPlan)} 人</p>
              </div>
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 报名人数</p>
                <p className="mt-0.5 text-lg font-bold text-[var(--c-fg)]">
                  {entity.latestApplicants != null ? `${fmt(entity.latestApplicants)} 人` : '未公布'}
                </p>
              </div>
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">计划 / 报名比</p>
                <p className={cn('mt-0.5 text-lg font-bold', rateColor(entity.latestPlanRate))}>
                  {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
                </p>
              </div>
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 招生专业</p>
                <p className="mt-0.5 text-lg font-bold text-[var(--c-fg)]">{entity.latestMajorCount} 个</p>
              </div>
            </div>
          </div>

          {(trackParts.sum > 0 || entity.latestLine) && (
            <div className="grid gap-4 border-t border-[var(--c-border)] pt-4 lg:grid-cols-2">
              {trackParts.sum > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--c-fg-sub)]">{latestYear} 年四类计划结构</span>
                    <span className="tnum text-[var(--c-muted-fg)]">
                      {trackParts.list.map((p) => `${p.label} ${p.value}`).join(' · ')}
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--c-surface)]">
                    {trackParts.list.map((p) => (
                      <div
                        key={p.label}
                        className={p.color}
                        style={{ width: `${(p.value / trackParts.sum) * 100}%` }}
                        title={`${p.label}：${p.value} 人`}
                      />
                    ))}
                  </div>
                  {unallocatedDiff > 0 && (
                    <p className="tnum text-xs text-[var(--c-muted-fg)]">
                      注：全校总计划含校级统筹未分专业单列的退役士兵/技能免试计划 {unallocatedDiff} 人。
                    </p>
                  )}
                </div>
              )}

              {entity.latestLine && (
                <div className="flex items-start gap-2 rounded-md bg-[var(--c-bg)] px-3 py-2 text-xs text-[var(--c-fg-sub)]">
                  <ShieldCheck size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-[var(--c-amber)]" aria-hidden />
                  <span><strong className="text-[var(--c-fg)]">{latestYear} 单科控线：</strong>{entity.latestLine}</span>
                </div>
              )}
            </div>
          )}
        </Card.Content>
      </Card>

      {/* 2. 历年校级计划 vs 报名走势 + 院校变迁 */}
      <div className={entity.transitions.length > 0 ? 'grid gap-5 lg:grid-cols-12' : ''}>
        {yearEntries.length > 1 && (
          <Card className={cn('ui-surface rounded-lg p-5', entity.transitions.length > 0 ? 'lg:col-span-8' : '')}>
            <Card.Content className="space-y-3 p-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--c-fg)]">历年全校招生计划与报名走势</h2>
                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                  累计总计划 {fmt(entity.planTotal)} 人 · {entity.firstYear}—{entity.lastYear}
                </span>
              </div>
              <SimpleChart
                height={240}
                xData={yearEntries.map((e) => e.year)}
                series={
                  hasApplicantsSeries
                    ? [
                        { name: '全校招生计划', data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1652e0' },
                        { name: '全校报名人数', data: yearEntries.map((e) => e.applicants), type: 'line', color: '#f59e0b' },
                      ]
                    : [{ name: '全校招生计划', data: yearEntries.map((e) => e.plan), type: 'line', color: '#1652e0' }]
                }
              />
            </Card.Content>
          </Card>
        )}

        {entity.transitions.length > 0 && (
          <Card className="ui-surface rounded-lg p-5 lg:col-span-4">
            <Card.Content className="space-y-3 p-0">
              <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-[var(--c-fg)]">
                <History size={15} strokeWidth={1.85} className="text-[var(--c-accent)]" aria-hidden />
                <span>院校沿革与招考变迁</span>
              </h2>
              <ul className="space-y-2.5">
                {entity.transitions.map((tr, idx) => (
                  <li key={`${tr.year}-${idx}`} className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="tnum font-mono font-bold text-[var(--c-fg)]">{tr.year ?? '—'} 年</span>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={tr.event === '停招' ? 'danger' : tr.event === '转设' || tr.event === '更名' ? 'warning' : 'accent'}
                      >
                        {tr.event}
                      </Chip>
                    </div>
                    <p className="mt-1.5 leading-5 text-[var(--c-fg-sub)]">{tr.detail}</p>
                  </li>
                ))}
              </ul>
            </Card.Content>
          </Card>
        )}
      </div>

      {/* 3. 分专业招生计划、报名人数与历年三指标总表 */}
      <section className="space-y-4">
        <div className="ui-surface flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-[var(--c-fg)]">
              {viewMode === 'matrix'
                ? `各专业历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`
                : `${selectedYear} 年招生专业、报名人数与考试科目`}
            </h2>
            <p className="tnum text-xs text-[var(--c-muted-fg)]">
              {viewMode === 'matrix'
                ? `共汇总 ${matrixRows.length} 个专业，一键切换计划、报名人数与计划/报名比横向对比`
                : `显示 ${visible.length} / ${plans.length} 个专业 · 每项附带历年计划与报名人数走势`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <HeroTabs
              value={viewMode}
              onChange={(v) => setViewMode(v as 'cards' | 'matrix')}
              ariaLabel="专业视图切换"
              items={[
                { value: 'cards', label: '详细与科目' },
                { value: 'matrix', label: '历年人数总表' },
              ]}
            />

            {viewMode === 'matrix' && (
              <HeroTabs
                value={matrixMetric}
                onChange={(v) => setMatrixMetric(v as MatrixMetric)}
                ariaLabel="切换总表指标"
                items={[
                  { value: 'plan', label: '计划人数' },
                  { value: 'applicants', label: '报名人数' },
                  { value: 'rate', label: '计划/报名比' },
                ]}
              />
            )}

            {viewMode === 'cards' && availableYears.length > 1 && (
              <HeroSelect
                ariaLabel="切换年份"
                size="sm"
                value={String(selectedYear)}
                options={availableYears.map((y) => ({ value: String(y), label: `${y} 年` }))}
                onChange={(v) => setSelectedYear(Number(v) || latestYear)}
                className="w-[100px]"
              />
            )}

            {viewMode === 'cards' && juniorTerm.length >= 2 && (
              <>
                <Chip size="sm" variant="soft" color="accent">「{juniorTerm}」可报 {eligibleCount} 个</Chip>
                <HeroCheckbox checked={onlyEligible} onChange={setOnlyEligible} label="仅看可报" />
              </>
            )}

            <HeroSearch
              placeholder="搜专业、代码或科目"
              value={keyword}
              onChange={setKeyword}
              className="w-[190px]"
            />
          </div>
        </div>

        {viewMode === 'matrix' ? (
          <div className="ui-surface overflow-x-auto rounded-lg">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-muted-fg)]">
                  <th className="sticky left-0 z-10 bg-[var(--c-bg)] px-4 py-3 font-semibold text-[var(--c-fg)]">本科专业</th>
                  {matrixYears.map((y) => (
                    <th
                      key={y}
                      className={cn(
                        'tnum px-3 py-3 text-right font-semibold',
                        y === latestYear ? 'bg-[var(--c-accent-soft)]/50 text-[var(--c-accent)]' : '',
                      )}
                    >
                      {y}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right font-semibold">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--c-border)] tnum">
                {matrixRows.map((row) => (
                  <tr key={row.majorId} className="transition-colors hover:bg-[var(--c-bg)]/70">
                    <td className="sticky left-0 z-10 bg-[var(--c-card)] px-4 py-2.5 font-semibold text-[var(--c-fg)]">
                      <Link href={`/majors/${row.majorId}`} className="inline-flex items-center gap-2 hover:text-[var(--c-accent)] hover:underline">
                        <MajorCategoryBadge name={row.major} category={row.category} size="xs" />
                        <span>{row.major}</span>
                      </Link>
                    </td>
                    {matrixYears.map((y) => {
                      const cell = row.byYear[y];
                      let content: React.ReactNode = <span className="text-[var(--c-border-strong)]">—</span>;
                      if (cell) {
                        if (matrixMetric === 'plan') {
                          content = fmt(cell.total ?? cell.regular);
                        } else if (matrixMetric === 'applicants') {
                          content = cell.applicants != null ? fmt(cell.applicants) : <span className="text-[var(--c-border-strong)]">—</span>;
                        } else {
                          content = cell.rate != null ? (
                            <span className={cn('font-semibold', rateColor(cell.rate))}>{cell.rate}%</span>
                          ) : <span className="text-[var(--c-border-strong)]">—</span>;
                        }
                      }
                      return (
                        <td
                          key={y}
                          className={cn(
                            'px-3 py-2.5 text-right',
                            y === latestYear ? 'bg-[var(--c-accent-soft)]/30 font-bold text-[var(--c-fg)]' : 'text-[var(--c-fg-sub)]',
                          )}
                        >
                          {content}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-right">
                      {row.activeInLatest ? (
                        <span className="rounded-sm bg-[var(--c-emerald-soft)] px-1.5 py-0.5 text-xs font-medium text-[var(--c-emerald)]">
                          {latestYear}在招
                        </span>
                      ) : (
                        <span className="rounded-sm bg-[var(--c-muted)] px-1.5 py-0.5 text-xs text-[var(--c-muted-fg)]">
                          最近{row.lastYear}年
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ui-surface overflow-hidden rounded-lg">
            <ul className="divide-y divide-[var(--c-border)]">
              {visible.map(({ row, history, level, reason, courses }) => (
                <li key={`${row.schoolId}-${row.majorId}`} className="px-4 py-4 transition-[background-color] duration-150 hover:bg-[var(--c-bg)]/75">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <MajorCategoryBadge name={row.major} category={row.majorCategory} size="sm" className="mt-0.5" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/majors/${row.majorId}`} className="text-base font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {row.major}
                          </Link>
                          {row.code && <span className="font-mono text-xs text-[var(--c-muted-fg)]">{row.code}</span>}
                          {row.majorCategory && (
                            <span className="rounded-sm bg-[var(--c-surface)] px-1.5 py-0.5 text-xs text-[var(--c-muted-fg)]">
                              {row.majorCategory}
                            </span>
                          )}
                          {level === 'yes' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--c-emerald-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-emerald)]">
                              <CheckCircle2 size={12} strokeWidth={2} aria-hidden /> 专业明确可报{reason ? ` · ${reason}` : ''}
                            </span>
                          )}
                          {level === 'category' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--c-violet-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-violet)]">
                              <FolderTree size={12} strokeWidth={2} aria-hidden /> 所属大类覆盖{reason ? ` · ${reason}` : ''}
                            </span>
                          )}
                          {level === 'unrestricted' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--c-accent)]">
                              <CircleDot size={12} strokeWidth={2} aria-hidden /> 不限专业
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--c-muted-fg)]">
                          <span className="tnum inline-flex items-center gap-1">
                            <Banknote size={12} strokeWidth={1.7} aria-hidden />
                            学费 {row.tuitionNum ? `${row.tuitionNum.toLocaleString('zh-CN')} 元/年` : (row.tuition || '按同专业本科标准')}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[var(--c-fg-sub)]">
                            <BookOpen size={12} strokeWidth={1.7} className="text-[var(--c-muted-fg)]" aria-hidden />
                            科目：{row.examPublicCourse ? '英语 + ' : ''}{courses.length ? courses.join(' + ') : '未公布'}
                            {row.examTotalScoreNum ? `（总分 ${row.examTotalScoreNum}）` : ''}
                          </span>
                          <span className="tnum">
                            普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)}
                            {row.planSkillNum != null && row.planSkillNum > 0 ? ` · 技能 ${fmt(row.planSkillNum)}` : ''}
                          </span>
                          {row.applicantsNum != null && (
                            <span className="tnum inline-flex items-center gap-1 font-semibold text-[var(--c-fg-sub)]">
                              <Users size={12} strokeWidth={1.8} className="text-[var(--c-accent)]" aria-hidden />
                              报名 <strong className="text-[var(--c-fg)]">{fmt(row.applicantsNum)}</strong> 人
                              {row.planRatePct != null && (
                                <>
                                  {' · 计划/报名 '}
                                  <strong className={rateColor(row.planRatePct)}>{row.planRatePct}%</strong>
                                </>
                              )}
                              {row.admittedNum != null ? ` · 录取 ${fmt(row.admittedNum)}` : ''}
                              {row.minScoreNum != null ? ` · 最低分 ${row.minScoreNum}` : ''}
                            </span>
                          )}
                        </div>

                        <PlanHistoryStrip history={history} activeYear={selectedYear} mode="regular" maxRecent={5} />

                        {row.examBooks && (
                          <p className="text-xs leading-5 text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">参考教材：</strong>{row.examBooks}
                          </p>
                        )}

                        {(row.examLine || row.examQuestionLimit) && (
                          <p className="text-xs leading-5 text-[var(--c-muted-fg)]">
                            {row.examLine && <span><strong className="font-medium text-[var(--c-fg-sub)]">单科线/录取：</strong>{row.examLine}</span>}
                            {row.examLine && row.examQuestionLimit && ' · '}
                            {row.examQuestionLimit && <span className="text-[var(--c-amber)]">{row.examQuestionLimit}</span>}
                          </p>
                        )}

                        {(row.scope || row.note) && (
                          <details className="min-w-0">
                            <summary className="inline-flex max-w-full items-center gap-1 text-xs text-[var(--c-muted-fg)] hover:text-[var(--c-fg)]">
                              <FileText size={12} strokeWidth={1.7} className="shrink-0" aria-hidden />
                              <span className="truncate">{row.scope ? `报考范围：${row.scope}` : `备注：${row.note}`}</span>
                            </summary>
                            <div className="mt-1.5 space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5 text-xs leading-5">
                              {row.scope && <p className="whitespace-pre-wrap break-words text-[var(--c-fg)]">{row.scope}</p>}
                              {row.note && <p className="text-[var(--c-muted-fg)]">备注：{row.note}</p>}
                              {row.sourceUrl && (
                                <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] hover:underline">
                                  来源原文 <ExternalLink size={11} aria-hidden />
                                </a>
                              )}
                            </div>
                          </details>
                        )}
                      </div>
                    </div>

                    <div className="tnum shrink-0 text-right">
                      <div className="text-xl font-bold text-[var(--c-fg)]">
                        {fmt(row.planTotalNum)}
                        <span className="ml-0.5 text-xs font-normal text-[var(--c-muted-fg)]">人</span>
                      </div>
                      <div className="text-xs text-[var(--c-muted-fg)]">
                        {selectedYear} 计划
                        {row.applicantsNum != null ? ` · 报 ${fmt(row.applicantsNum)}` : ''}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {discontinuedMajors.length > 0 && (
        <details className="ui-surface rounded-lg p-4">
          <summary className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--c-amber)]">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle size={14} strokeWidth={1.9} aria-hidden />
              <span>避坑提醒：该校近年曾招、{latestYear} 年未招生的专业（{discontinuedMajors.length} 个）</span>
            </span>
            <span className="text-[var(--c-muted-fg)]">展开查看</span>
          </summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {discontinuedMajors.map((m) => (
              <Link
                key={m.majorId}
                href={`/majors/${m.majorId}`}
                className="tnum inline-flex items-center gap-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-2.5 py-1 text-xs text-[var(--c-fg-sub)] hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
              >
                <span className="font-medium text-[var(--c-fg)]">{m.major}</span>
                <span className="text-[var(--c-muted-fg)]">最近 {m.lastYear} 年招 {fmt(m.byYear[m.lastYear]?.total)} 人</span>
              </Link>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
