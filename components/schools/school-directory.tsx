'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Chip, Skeleton } from '@heroui/react';
import { ArrowRight, Banknote, MapPin, RotateCcw } from 'lucide-react';
import { loadSchools, type SchoolEntity } from '@/lib/zsb/data';
import { useUrlParams } from '@/lib/use-url-params';
import { HeroSearch, HeroSelect, HeroTabs } from '@/components/ui/hero-controls';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { cn } from '@/components/ui/cn';

const DEFAULTS = { q: '', type: 'all', status: 'active', city: '', sort: 'latestPlan' };

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

function rateColor(rate: number | null): string {
  if (rate === null) return 'text-[var(--c-muted-fg)]';
  if (rate < 35) return 'text-[var(--c-amber)]';
  if (rate >= 65) return 'text-[var(--c-emerald)]';
  return 'text-[var(--c-accent)]';
}

export function SchoolDirectory() {
  const [rows, setRows] = useState<SchoolEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { params, update } = useUrlParams(DEFAULTS);

  useEffect(() => {
    let alive = true;
    loadSchools()
      .then((data) => { if (alive) setRows(data); })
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

  const filtered = useMemo(() => {
    const needle = params.q.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (params.status === 'active' && !row.isActive2026) return false;
        if (params.status === 'stopped' && row.isActive2026) return false;
        if (params.type !== 'all' && row.type !== params.type) return false;
        if (params.city && row.location !== params.city) return false;
        if (needle) {
          const haystack = [row.name, ...(row.aliases ?? []), row.location, row.type].join(' ').toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (params.sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
        if (params.sort === 'applicants') return (b.latestApplicants ?? -1) - (a.latestApplicants ?? -1);
        if (params.sort === 'rateAsc') return (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999);
        if (params.sort === 'rateDesc') return (b.latestPlanRate ?? -1) - (a.latestPlanRate ?? -1);
        if (params.sort === 'majors') return b.latestMajorCount - a.latestMajorCount;
        return (b.latestPlan ?? -1) - (a.latestPlan ?? -1);
      });
  }, [rows, params]);

  const dirty =
    params.q !== '' ||
    params.type !== 'all' ||
    params.status !== 'active' ||
    params.city !== '' ||
    params.sort !== 'latestPlan';

  const groups = useMemo(() => {
    if (params.type !== 'all' || params.status === 'stopped') return [{ title: '', tone: '', list: filtered }];
    return [
      { title: '公办本科院校', tone: 'bg-[var(--c-emerald)]', list: filtered.filter((s) => s.type === '公办') },
      { title: '民办本科院校', tone: 'bg-[var(--c-violet)]', list: filtered.filter((s) => s.type !== '公办') },
    ].filter((g) => g.list.length > 0);
  }, [filtered, params.type, params.status]);

  return (
    <div className="space-y-5">
      <Card className="ui-surface rounded-lg p-4">
        <Card.Content className="p-0">
          <div className="flex flex-wrap items-center gap-3">
            <HeroSearch
              placeholder="搜院校名称、曾用名或城市"
              value={params.q}
              onChange={(val) => update({ q: val })}
              className="min-w-[210px] flex-1"
            />

            <HeroTabs
              value={params.status}
              onChange={(val) => update({ status: val })}
              ariaLabel="按招生状态筛选"
              items={[
                { value: 'active', label: `2026在招 (${activeCount || 48})` },
                { value: 'all', label: `全部 (${rows.length || 53})` },
                { value: 'stopped', label: '已停招 (5)' },
              ]}
            />

            <HeroTabs
              value={params.type}
              onChange={(val) => update({ type: val })}
              ariaLabel="按办学性质筛选"
              items={[
                { value: 'all', label: '全部性质' },
                { value: '公办', label: '公办' },
                { value: '民办', label: '民办' },
              ]}
            />

            <HeroSelect
              ariaLabel="所在城市"
              allowEmpty
              emptyLabel="全部城市"
              value={params.city}
              options={cities}
              onChange={(val) => update({ city: val })}
              className="w-[128px]"
            />

            <HeroSelect
              ariaLabel="排序方式"
              value={params.sort}
              options={[
                { value: 'latestPlan', label: '按 2026 计划' },
                { value: 'applicants', label: '按 2026 报名人数' },
                { value: 'rateAsc', label: '竞争最激烈优先' },
                { value: 'rateDesc', label: '上岸机会高优先' },
                { value: 'majors', label: '按招生专业数' },
                { value: 'name', label: '按名称' },
              ]}
              onChange={(val) => update({ sort: val || 'latestPlan' })}
              className="w-[152px]"
            />

            {dirty && (
              <Button size="sm" variant="ghost" onPress={() => update(DEFAULTS)} className="h-9 gap-1 px-2.5 text-xs text-[var(--c-accent)]">
                <RotateCcw size={12} strokeWidth={1.75} aria-hidden /> 重置
              </Button>
            )}
          </div>
        </Card.Content>
      </Card>

      {error && <ErrorState message={error} />}

      <p className="tnum text-xs text-[var(--c-muted-fg)]">
        {loading ? '载入中…' : `当前显示 ${filtered.length} 所院校（点击任意高校查看历年招生与分专业历年人数明细）`}
      </p>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 w-full rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="没有匹配的院校" description="尝试切换招生状态、清空城市筛选或更换关键词。" />
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <section key={group.title || 'all'} className="space-y-3">
              {group.title && (
                <div className="flex items-baseline justify-between border-b border-[var(--c-border)] pb-2">
                  <h2 className="inline-flex items-center gap-2 text-base font-bold text-[var(--c-fg)]">
                    <span className={cn('h-2 w-2 rounded-full', group.tone)} aria-hidden />
                    <span>{group.title}</span>
                  </h2>
                  <span className="tnum text-xs font-medium text-[var(--c-muted-fg)]">{group.list.length} 所</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.list.map((school) => {
                  const tuitionLabel = school.tuitionRange
                    ? school.tuitionRange[0] === school.tuitionRange[1]
                      ? `${school.tuitionRange[0].toLocaleString('zh-CN')} 元/年`
                      : `${school.tuitionRange[0].toLocaleString('zh-CN')}–${school.tuitionRange[1].toLocaleString('zh-CN')} 元`
                    : school.type === '公办' ? '约 4,000–5,850 元' : '约 1.5–2.8 万元';

                  return (
                    <Link key={school.id} href={`/schools/${school.id}`} className="group block">
                      <Card className="ui-surface h-full rounded-lg p-4 transition-[border-color,box-shadow] duration-150 group-hover:border-[var(--c-border-strong)] group-hover:shadow-sm">
                        <Card.Content className="flex h-full flex-col justify-between gap-3.5 p-0">
                          <div className="flex items-start gap-3">
                            <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} type={school.type} size="lg" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="truncate text-base font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                                  {school.name}
                                </h3>
                                {!school.isActive2026 ? (
                                  <Chip size="sm" variant="soft" color="warning">已停招</Chip>
                                ) : school.type ? (
                                  <Chip size="sm" variant="soft" color={school.type === '公办' ? 'success' : 'default'}>
                                    {school.type}
                                  </Chip>
                                ) : null}
                              </div>
                              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--c-muted-fg)]">
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin size={11} strokeWidth={1.75} aria-hidden />
                                  {school.location ?? '湖北'}
                                </span>
                                <span>·</span>
                                <span className="tnum inline-flex items-center gap-0.5">
                                  <Banknote size={11} strokeWidth={1.75} aria-hidden />
                                  {tuitionLabel}
                                </span>
                              </p>
                            </div>
                          </div>

                          {/* 三列核心招考数字：最新计划 / 报名人数 / 计划报名比 */}
                          <div className="tnum grid grid-cols-3 gap-2 rounded-md bg-[var(--c-bg)] px-3 py-2 text-center">
                            <div>
                              <p className="text-xs text-[var(--c-muted-fg)]">{school.lastYear ?? 2026}计划</p>
                              <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{fmt(school.latestPlan)}</p>
                            </div>
                            <div className="border-x border-[var(--c-border)]">
                              <p className="text-xs text-[var(--c-muted-fg)]">{school.lastYear ?? 2026}报名</p>
                              <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{fmt(school.latestApplicants)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-[var(--c-muted-fg)]">计划/报名</p>
                              <p className={cn('mt-0.5 text-sm font-bold', rateColor(school.latestPlanRate))}>
                                {school.latestPlanRate != null ? `${school.latestPlanRate}%` : '—'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-[var(--c-border)] pt-2.5 text-xs">
                            <span className="tnum text-[var(--c-muted-fg)]">
                              {school.lastYear ?? 2026} 年招 <strong className="text-[var(--c-fg)]">{school.latestMajorCount}</strong> 个专业 · 在招 {school.years.length} 年
                            </span>
                            <ArrowRight size={14} strokeWidth={1.8} className="text-[var(--c-muted-fg)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]" aria-hidden />
                          </div>
                        </Card.Content>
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
