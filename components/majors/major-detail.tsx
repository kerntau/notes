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
  MapPin,
  Users,
} from 'lucide-react';
import { loadVocationalIndex, type MajorEntity } from '@/lib/zsb/data';
import { cleanCourse, type PlanRow } from '@/lib/zsb/query';
import { matchScopeDetail, parseScope } from '@/lib/zsb/scope';
import { resolveJuniorMajor, type VocationalIndex } from '@/lib/zsb/vocational';
import { useZsbPrefs } from '@/lib/zsb/store';
import { HeroCheckbox, HeroSelect, HeroTabs } from '@/components/ui/hero-controls';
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
  const [viewMode, setViewMode] = useState<'cards' | 'matrix'>('cards');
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
      if (typeFilter !== 'all' && row.type !== typeFilter) return false;
      if (onlyEligible && resolvedJunior && level !== 'yes' && level !== 'category' && level !== 'unrestricted') return false;
      return true;
    }),
    [annotated, typeFilter, onlyEligible, resolvedJunior],
  );

  const matrixYears = useMemo(() => {
    const all = availableYears.slice().sort((a, b) => a - b);
    return matrixMetric === 'plan' ? all : all.filter((y) => y >= 2021);
  }, [availableYears, matrixMetric]);

  const matrixRows = useMemo(() => {
    const map = new Map<string, {
      schoolId: string;
      school: string;
      badge: string | null;
      type: string | null;
      location: string | null;
      activeInLatest: boolean;
      lastYear: number;
      byYear: Record<number, { plan: number | null; applicants: number | null; rate: number | null }>;
      latestVal: number;
    }>();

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
    <div className="space-y-6">
      {/* 1. 专业全景概览卡 */}
      <Card className="ui-surface rounded-lg p-5 sm:p-6">
        <Card.Content className="space-y-4 p-0">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              <MajorCategoryBadge name={entity.name} category={entity.majorCategory} size="lg" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip size="sm" variant="secondary" color="default">{entity.code ?? '代码未公布'}</Chip>
                  {entity.majorCategory && <Chip size="sm" variant="soft" color="accent">{entity.majorCategory}</Chip>}
                  <span className="text-xs text-[var(--c-muted-fg)]">
                    在招 {entity.yearCount} 年（{entity.firstYear}—{entity.lastYear}）
                  </span>
                </div>
                {entity.topCourses.length > 0 && (
                  <p className="text-xs text-[var(--c-fg-sub)]">高频专业课：{entity.topCourses.join('、')}</p>
                )}
                {entity.tuitionRange && (
                  <p className="tnum text-xs text-[var(--c-muted-fg)]">
                    已公布学费区间：{entity.tuitionRange[0].toLocaleString('zh-CN')} — {entity.tuitionRange[1].toLocaleString('zh-CN')} 元/年
                  </p>
                )}
              </div>
            </div>

            <div className="tnum grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 总计划</p>
                <p className="mt-0.5 text-lg font-bold text-[var(--c-fg)]">{fmt(entity.latestPlan)} 人</p>
              </div>
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">{latestYear} 报名总人数</p>
                <p className="mt-0.5 text-lg font-bold text-[var(--c-fg)]">
                  {entity.latestApplicants != null ? `${fmt(entity.latestApplicants)} 人` : '未公布'}
                </p>
              </div>
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">全省计划/报名比</p>
                <p className={cn('mt-0.5 text-lg font-bold', rateColor(entity.latestPlanRate))}>
                  {entity.latestPlanRate != null ? `${entity.latestPlanRate}%` : '—'}
                </p>
              </div>
              <div className="rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3.5 py-2.5 text-right">
                <p className="text-xs text-[var(--c-muted-fg)]">公办 / 民办校数</p>
                <p className="mt-0.5 text-lg font-bold">
                  <span className="text-[var(--c-emerald)]">{entity.latestPublicSchools}</span>
                  <span className="mx-1 text-xs font-normal text-[var(--c-muted-fg)]">/</span>
                  <span className="text-[var(--c-violet)]">{entity.latestPrivateSchools}</span>
                </p>
              </div>
            </div>
          </div>
        </Card.Content>
      </Card>

      {/* 2. 历年公办 vs 民办 / 计划 vs 报名走势 */}
      {yearEntries.length > 1 && (
        <Card className="ui-surface rounded-lg p-5">
          <Card.Content className="space-y-3 p-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[var(--c-fg)]">
                {chartTab === 'split' ? '历年招生计划构成（公办 vs 民办）' : '历年全省计划与报名人数走势'}
              </h2>
              {hasDemandData && (
                <HeroTabs
                  value={chartTab}
                  onChange={(v) => setChartTab(v as 'split' | 'demand')}
                  ariaLabel="专业趋势图切换"
                  items={[
                    { value: 'split', label: '公办 vs 民办' },
                    { value: 'demand', label: '计划 vs 报名' },
                  ]}
                />
              )}
            </div>

            {chartTab === 'split' ? (
              <SimpleChart
                height={240}
                xData={yearEntries.map((e) => e.year)}
                series={[
                  { name: '公办计划', data: yearEntries.map((e) => e.pub), type: 'bar', stack: 'maj', color: '#047857' },
                  { name: '民办计划', data: yearEntries.map((e) => e.pri), type: 'bar', stack: 'maj', color: '#6366f1' },
                ]}
              />
            ) : (
              <SimpleChart
                height={240}
                xData={yearEntries.map((e) => e.year)}
                series={[
                  { name: '总招生计划', data: yearEntries.map((e) => e.plan), type: 'bar', color: '#1652e0' },
                  { name: '全省报名人数', data: yearEntries.map((e) => e.applicants), type: 'line', color: '#f59e0b' },
                ]}
              />
            )}
          </Card.Content>
        </Card>
      )}

      {/* 3. 各招生院校清单 + 各校历年三指标总表 */}
      <section className="space-y-4">
        <div className="ui-surface flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-[var(--c-fg)]">
              {viewMode === 'matrix'
                ? `各院校历年${matrixMetric === 'plan' ? '计划人数' : matrixMetric === 'applicants' ? '报名人数' : '计划/报名比'}总表（${matrixYears[0] ?? '—'}—${matrixYears[matrixYears.length - 1] ?? '—'}）`
                : `${selectedYear} 年招生院校、报名人数与考试科目`}
            </h2>
            <p className="tnum text-xs text-[var(--c-muted-fg)]">
              {viewMode === 'matrix'
                ? `共 ${matrixRows.length} 所院校，一键切换计划、报名人数与计划/报名比对比`
                : `显示 ${visible.length} / ${plans.length} 所院校 · 每校均附带该校历年计划与报名人数`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <HeroTabs
              value={viewMode}
              onChange={(v) => setViewMode(v as 'cards' | 'matrix')}
              ariaLabel="切换院校视图"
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
                <Chip size="sm" variant="soft" color="accent">「{juniorTerm}」可报 {eligibleCount} 所</Chip>
                <HeroCheckbox checked={onlyEligible} onChange={setOnlyEligible} label="仅看可报" />
              </>
            )}

            <HeroTabs
              value={typeFilter}
              onChange={setTypeFilter}
              ariaLabel="按办学性质筛选"
              items={[
                { value: 'all', label: '全部' },
                { value: '公办', label: '公办' },
                { value: '民办', label: '民办' },
              ]}
            />
          </div>
        </div>

        {viewMode === 'matrix' ? (
          <div className="ui-surface overflow-x-auto rounded-lg">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-muted-fg)]">
                  <th className="sticky left-0 z-10 bg-[var(--c-bg)] px-4 py-3 font-semibold text-[var(--c-fg)]">招生院校</th>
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
                  <tr key={row.schoolId} className="transition-colors hover:bg-[var(--c-bg)]/70">
                    <td className="sticky left-0 z-10 bg-[var(--c-card)] px-4 py-2.5">
                      <Link href={`/schools/${row.schoolId}`} className="inline-flex items-center gap-2 font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                        <SchoolEmblem schoolId={row.schoolId} badge={row.badge} name={row.school} type={row.type} size="xs" />
                        <span>{row.school}</span>
                        {row.type && (
                          <span className={row.type === '公办' ? 'text-xs font-medium text-[var(--c-emerald)]' : 'text-xs font-normal text-[var(--c-muted-fg)]'}>
                            {row.type}
                          </span>
                        )}
                      </Link>
                    </td>
                    {matrixYears.map((y) => {
                      const cell = row.byYear[y];
                      let content: React.ReactNode = <span className="text-[var(--c-border-strong)]">—</span>;
                      if (cell) {
                        if (matrixMetric === 'plan') {
                          content = cell.plan != null ? fmt(cell.plan) : <span className="text-[var(--c-border-strong)]">—</span>;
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
                      <Link href={`/schools/${row.schoolId}`} className="mt-0.5 shrink-0">
                        <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
                      </Link>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/schools/${row.schoolId}`} className="text-base font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {row.school}
                          </Link>
                          {row.type && (
                            <Chip size="sm" variant="soft" color={row.type === '公办' ? 'success' : 'default'}>{row.type}</Chip>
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
                          {row.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} strokeWidth={1.7} aria-hidden /> {row.location}
                            </span>
                          )}
                          <span className="tnum inline-flex items-center gap-1">
                            <Banknote size={12} strokeWidth={1.7} aria-hidden />
                            学费 {row.tuitionNum ? `${row.tuitionNum.toLocaleString('zh-CN')} 元/年` : (row.tuition || '按同专业本科标准')}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[var(--c-fg-sub)]">
                            <BookOpen size={12} strokeWidth={1.7} className="text-[var(--c-muted-fg)]" aria-hidden />
                            科目：{row.examPublicCourse ? '英语 + ' : ''}{courses.length ? courses.join(' + ') : '未公布'}
                            {row.examTotalScoreNum ? `（总分 ${row.examTotalScoreNum}）` : ''}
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
                            </span>
                          )}
                        </div>

                        <PlanHistoryStrip history={history} activeYear={selectedYear} mode="regular" maxRecent={5} />

                        {row.examBooks && (
                          <p className="text-xs leading-5 text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">参考教材：</strong>{row.examBooks}
                          </p>
                        )}

                        {row.examLine && (
                          <p className="text-xs leading-5 text-[var(--c-muted-fg)]">
                            <strong className="font-medium text-[var(--c-fg-sub)]">单科线/录取：</strong>{row.examLine}
                          </p>
                        )}

                        {row.scope && (
                          <details className="min-w-0">
                            <summary className="inline-flex max-w-full items-center gap-1 text-xs text-[var(--c-muted-fg)] hover:text-[var(--c-fg)]">
                              <FileText size={12} strokeWidth={1.7} className="shrink-0" aria-hidden />
                              <span className="truncate">报考范围：{row.scope}</span>
                            </summary>
                            <div className="mt-1.5 space-y-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-2.5 text-xs leading-5">
                              <p className="whitespace-pre-wrap break-words text-[var(--c-fg)]">{row.scope}</p>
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
                        普通 {fmt(row.planRegularNum)}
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

      {discontinuedSchools.length > 0 && (
        <details className="ui-surface rounded-lg p-4">
          <summary className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--c-amber)]">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle size={14} strokeWidth={1.9} aria-hidden />
              <span>避坑提醒：近年曾招该专业、{latestYear} 年未招生的院校（{discontinuedSchools.length} 所）</span>
            </span>
            <span className="text-[var(--c-muted-fg)]">展开查看</span>
          </summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {discontinuedSchools.map((s) => (
              <Link
                key={s.schoolId}
                href={`/schools/${s.schoolId}`}
                className="tnum inline-flex items-center gap-1.5 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-2.5 py-1 text-xs text-[var(--c-fg-sub)] hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]"
              >
                <SchoolEmblem schoolId={s.schoolId} badge={s.badge} name={s.school} type={s.type} size="xs" />
                <span className="font-medium text-[var(--c-fg)]">{s.school}</span>
                <span className="text-[var(--c-muted-fg)]">最近 {s.lastYear} 年招 {fmt(s.byYear[s.lastYear]?.plan)} 人</span>
              </Link>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
