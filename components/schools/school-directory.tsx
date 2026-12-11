'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Checkbox, Input, Segmented, Select, Skeleton, Tag } from 'antd';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { loadSchools, loadSearchIndex, type SchoolCategory, type SchoolEntity, type SearchIndexEntry } from '@/lib/zsb/data';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { fuzzyMatchFields, scoreSearchEntry } from '@/lib/zsb/search';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { useUrlParams } from '@/lib/use-url-params';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { HighlightText } from '@/components/ui/highlight-text';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';

const DEFAULTS = { q: '', type: 'all', status: 'active', city: '', trait: '', sort: 'latestPlan' };

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

function getCategory(s: SchoolEntity): SchoolCategory {
  return s.schoolCategory ?? (s.type === '公办' ? '公办' : '民办');
}

function categoryTagColor(cat: SchoolCategory): string {
  if (cat === '公办') return 'green';
  if (cat === '独立学院') return 'purple';
  return 'default';
}

function formatRange(range: [number, number] | null | undefined, suffix = ' 元'): string | null {
  if (!range) return null;
  const [a, b] = range;
  return a === b ? `${a.toLocaleString('zh-CN')}${suffix}` : `${a.toLocaleString('zh-CN')}–${b.toLocaleString('zh-CN')}${suffix}`;
}

export function SchoolDirectory() {
  const [rows, setRows] = useState<SchoolEntity[]>([]);
  const [searchById, setSearchById] = useState<Map<string, SearchIndexEntry>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const { params, update } = useUrlParams(DEFAULTS);
  const { juniorMajor, enabled: hasJunior, readySummary, bySchool } = useEligibleSummary();

  useEffect(() => {
    let alive = true;
    Promise.all([loadSchools(), loadSearchIndex().catch(() => null)])
      .then(([data, idx]) => {
        if (!alive) return;
        setRows(data);
        if (idx) setSearchById(new Map(idx.schools.map((s) => [s.id, s])));
      })
      .catch((reason) => { if (alive) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const cities = useMemo(
    () => [...new Set(rows.map((row) => row.location).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), 'zh-CN'))
      .map((c) => ({ value: String(c), label: String(c) })),
    [rows],
  );

  const activeCount = useMemo(() => rows.filter((r) => r.isActive2026).length, [rows]);
  const stoppedCount = rows.length - activeCount;

  const { filtered, hitMap } = useMemo(() => {
    const needle = params.q.trim();
    const hits = new Map<string, { score: number; indices?: number[] }>();
    const list = rows
      .filter((row) => {
        if (params.status === 'active' && !row.isActive2026) return false;
        if (params.status === 'stopped' && row.isActive2026) return false;
        const cat = getCategory(row);
        if (params.type !== 'all' && cat !== params.type) return false;
        if (params.city && row.location !== params.city) return false;
        if (params.trait === 'postgrad' && !(row.highlights ?? []).some((h) => /硕士|博士/.test(h))) return false;
        if (params.trait === 'firstclass' && !(row.highlights ?? []).some((h) => /一流专业/.test(h))) return false;
        if (params.trait === 'dorm' && !row.dormFeeRange) return false;
        if (onlyEligible && hasJunior && readySummary && !bySchool.has(row.id)) return false;
        if (needle) {
          const entry = searchById.get(row.id);
          if (entry) {
            const hit = scoreSearchEntry(entry, needle);
            if (!hit) return false;
            hits.set(row.id, { score: hit.score, indices: hit.matchIndices });
          } else if (
            !fuzzyMatchFields(
              [row.name, ...(row.aliases ?? []), ...(row.shortAliases ?? []), row.location, cat, row.tagline],
              needle,
            )
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (needle && hits.size > 0) {
          const diff = (hits.get(b.id)?.score ?? 0) - (hits.get(a.id)?.score ?? 0);
          if (diff !== 0) return diff;
        }
        if (params.sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
        if (params.sort === 'applicants') return (b.latestApplicants ?? -1) - (a.latestApplicants ?? -1);
        if (params.sort === 'rateAsc') return (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999);
        if (params.sort === 'rateDesc') return (b.latestPlanRate ?? -1) - (a.latestPlanRate ?? -1);
        if (params.sort === 'majors') return b.latestMajorCount - a.latestMajorCount;
        if (params.sort === 'costAsc') {
          const ca = a.estimatedAnnualCostRange?.[0] ?? (a.type === '公办' ? 4500 : 999999);
          const cb = b.estimatedAnnualCostRange?.[0] ?? (b.type === '公办' ? 4500 : 999999);
          return ca - cb || (b.latestPlan ?? -1) - (a.latestPlan ?? -1);
        }
        return (b.latestPlan ?? -1) - (a.latestPlan ?? -1);
      });
    return { filtered: list, hitMap: hits };
  }, [rows, params, onlyEligible, hasJunior, readySummary, bySchool, searchById]);

  const dirty =
    params.q !== '' ||
    params.type !== 'all' ||
    params.status !== 'active' ||
    params.city !== '' ||
    params.trait !== '' ||
    params.sort !== 'latestPlan' ||
    onlyEligible;

  const groups = useMemo(() => {
    if (params.type !== 'all' || params.status === 'stopped' || params.q.trim() !== '') {
      return [{ title: '', list: filtered }];
    }
    return [
      { title: '公办本科院校', list: filtered.filter((s) => getCategory(s) === '公办') },
      { title: '民办本科院校', list: filtered.filter((s) => getCategory(s) === '民办') },
      { title: '独立学院', list: filtered.filter((s) => getCategory(s) === '独立学院') },
    ].filter((g) => g.list.length > 0);
  }, [filtered, params.type, params.status, params.q]);

  return (
    <div className="space-y-5">
      {/* 规整两行工具条：第 1 行主检索 + 状态 + 排序；第 2 行性质 + 城市/特征 */}
      <Card size="small">
        <div className="space-y-3">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
            <Input
              allowClear
              prefix={<Search size={14} className="text-[var(--c-muted-fg)]" aria-hidden />}
              placeholder="搜院校全称、简称、曾用名、拼音或城市（如：湖师大、武汉 独立学院）"
              value={params.q}
              onChange={(e) => update({ q: e.target.value })}
              className="w-full md:flex-1"
            />

            <div className="flex flex-wrap items-center gap-2 md:shrink-0">
              <div className="scroll-x-thin max-w-full">
                <Segmented
                  value={params.status}
                  onChange={(val) => update({ status: String(val) })}
                  options={[
                    { value: 'active', label: rows.length ? `2026在招 (${activeCount})` : '2026在招' },
                    { value: 'all', label: rows.length ? `全部 (${rows.length})` : '全部' },
                    { value: 'stopped', label: rows.length ? `已停招 (${stoppedCount})` : '已停招' },
                  ]}
                />
              </div>

              <Select
                popupMatchSelectWidth={false}
                value={params.sort}
                options={[
                  { value: 'latestPlan', label: '按 2026 计划' },
                  { value: 'applicants', label: '按 2026 报名人数' },
                  { value: 'rateAsc', label: '竞争最激烈优先' },
                  { value: 'rateDesc', label: '上岸机会高优先' },
                  { value: 'costAsc', label: '年均成本低优先' },
                  { value: 'majors', label: '按招生专业数' },
                  { value: 'name', label: '按名称' },
                ]}
                onChange={(val) => update({ sort: val || 'latestPlan' })}
                className="w-full sm:w-[148px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--c-border)] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="scroll-x-thin max-w-full">
                <Segmented
                  size="small"
                  value={params.type}
                  onChange={(val) => update({ type: String(val) })}
                  options={[
                    { value: 'all', label: '全部性质' },
                    { value: '公办', label: '公办' },
                    { value: '民办', label: '民办' },
                    { value: '独立学院', label: '独立学院' },
                  ]}
                />
              </div>

              <Select
                size="small"
                allowClear
                popupMatchSelectWidth={false}
                placeholder="全部城市"
                value={params.city || undefined}
                options={cities}
                onChange={(val) => update({ city: val ?? '' })}
                className="min-w-[116px] flex-1 sm:w-[118px] sm:flex-none"
              />

              <Select
                size="small"
                allowClear
                popupMatchSelectWidth={false}
                placeholder="办学特征"
                value={params.trait || undefined}
                options={[
                  { value: 'postgrad', label: '具硕/博点或联培' },
                  { value: 'firstclass', label: '含国/省一流专业' },
                  { value: 'dorm', label: '已公开住宿费' },
                ]}
                onChange={(val) => update({ trait: val ?? '' })}
                className="min-w-[124px] flex-1 sm:w-[132px] sm:flex-none"
              />

              {dirty && (
                <Button
                  type="link"
                  size="small"
                  icon={<RotateCcw size={12} />}
                  onClick={() => {
                    setOnlyEligible(false);
                    update(DEFAULTS);
                  }}
                >
                  重置
                </Button>
              )}
            </div>

            {hasJunior && (
              <div className="tnum flex flex-wrap items-center gap-2.5 text-xs">
                <Tag color="blue" className="m-0 text-xs">
                  已联动「{juniorMajor}」{readySummary ? ` · 可报 ${bySchool.size} 校` : ''}
                </Tag>
                <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                  <span className="text-xs font-medium text-[var(--c-fg)]">仅看可报</span>
                </Checkbox>
                <Link href="/eligible" className="font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                  切换专科 →
                </Link>
              </div>
            )}
          </div>
        </div>
      </Card>

      {error && <ErrorState message={error} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="tnum text-xs text-[var(--c-muted-fg)]">
          {loading ? '载入中…' : `共 ${filtered.length} 所院校 · 点击进入院校全景档案查看专业矩阵、学费住宿与官方来源`}
        </p>
        <RateLegend />
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><Skeleton active avatar paragraph={{ rows: 3 }} /></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="没有匹配的院校" description="尝试切换招生状态、性质筛选、取消「仅看可报」或更换关键词。" />
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.title || 'all'} className="space-y-3.5">
              {group.title && (
                <div className="flex items-baseline justify-between border-b border-[var(--c-border)] pb-2">
                  <h2 className="text-md font-bold text-[var(--c-fg)]">{group.title}</h2>
                  <span className="tnum text-xs font-medium text-[var(--c-muted-fg)]">{group.list.length} 所</span>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.list.map((school) => {
                  const cat = getCategory(school);
                  const tuitionLabel =
                    formatRange(school.tuitionRange, ' 元/年') ??
                    (cat === '公办' ? '约 4,000–5,850 元/年' : '按本科标准');
                  const dormLabel = formatRange(school.dormFeeRange, '');
                  const changes = school.latestChanges ?? null;
                  const eligibleHit = hasJunior && readySummary ? bySchool.get(school.id) : undefined;
                  const hitIndices = hitMap.get(school.id)?.indices;
                  const topTraits = (school.highlights ?? []).filter((t) => t !== '独立学院' && t !== '通过教学评估').slice(0, 2);

                  return (
                    <Link key={school.id} href={`/schools/${school.id}`} className="group block h-full min-w-0">
                      <Card
                        hoverable
                        className="h-full overflow-hidden"
                        styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 } }}
                      >
                        {/* 顶区：固定高度结构，确保同排卡片指标区 100% 水平齐平 */}
                        <div className="space-y-2.5">
                          <div className="flex items-start gap-3">
                            <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} type={school.type} size="lg" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="truncate text-base font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                                  <HighlightText text={school.name} indices={hitIndices} />
                                </h3>
                                {!school.isActive2026 ? (
                                  <Tag color="orange" className="m-0 shrink-0 text-xs">已停招</Tag>
                                ) : (
                                  <Tag color={categoryTagColor(cat)} className="m-0 shrink-0 text-xs">
                                    {cat}
                                  </Tag>
                                )}
                              </div>
                              <p className="tnum mt-1 truncate text-xs text-[var(--c-muted-fg)]">
                                {school.location ?? '湖北'} · {tuitionLabel}
                                {dormLabel ? ` · 宿 ${dormLabel}` : ''}
                              </p>
                            </div>
                          </div>

                          <p className="line-clamp-2 min-h-[38px] text-xs leading-5 text-[var(--c-fg-sub)]">
                            {school.tagline || `${school.location ?? '湖北'}${cat}本科高校，在招 ${school.years.length} 年。`}
                          </p>
                        </div>

                        {/* 底区：统一指标带 + 克制单行底栏 */}
                        <div className="space-y-3">
                          <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md bg-[var(--c-bg)] py-2.5 text-center">
                            <div className="px-2">
                              <p className="text-xs text-[var(--c-muted-fg)]">{school.lastYear ?? 2026}计划</p>
                              <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{fmt(school.latestPlan)}</p>
                            </div>
                            <div className="px-2">
                              <p className="text-xs text-[var(--c-muted-fg)]">{school.lastYear ?? 2026}报名</p>
                              <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{fmt(school.latestApplicants)}</p>
                            </div>
                            <div className="px-2">
                              <p className="text-xs text-[var(--c-muted-fg)]">计划/报名</p>
                              <p className={cn('mt-0.5 text-sm font-bold', getRateTextClass(school.latestPlanRate))}>
                                {school.latestPlanRate != null ? `${school.latestPlanRate}%` : '—'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="tnum flex min-w-0 items-center gap-1.5 overflow-hidden text-[var(--c-muted-fg)]">
                              <span className="shrink-0 whitespace-nowrap">
                                {school.lastYear ?? 2026} 招 <strong className="text-[var(--c-fg)]">{school.latestMajorCount}</strong> 专业
                              </span>
                              {changes?.planDelta != null && changes.planDelta !== 0 && (
                                <span
                                  className={cn(
                                    'shrink-0 whitespace-nowrap font-semibold',
                                    changes.planDelta > 0 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]',
                                  )}
                                >
                                  {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta}人
                                </span>
                              )}
                              {eligibleHit ? (
                                <Tag color="blue" className="m-0 shrink-0 text-xs">
                                  可报 {eligibleHit.count}
                                </Tag>
                              ) : topTraits.length > 0 ? (
                                <span className="truncate text-[var(--c-muted-fg)]">· {topTraits.join(' · ')}</span>
                              ) : null}
                            </div>
                            <ChevronRight size={15} strokeWidth={1.9} className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]" aria-hidden />
                          </div>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
