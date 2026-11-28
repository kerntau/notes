'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Input, Segmented, Select, Skeleton, Tag } from 'antd';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { loadSchools, type SchoolEntity } from '@/lib/zsb/data';
import { useUrlParams } from '@/lib/use-url-params';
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
    if (params.type !== 'all' || params.status === 'stopped') return [{ title: '', list: filtered }];
    return [
      { title: '公办本科院校', list: filtered.filter((s) => s.type === '公办') },
      { title: '民办本科院校', list: filtered.filter((s) => s.type !== '公办') },
    ].filter((g) => g.list.length > 0);
  }, [filtered, params.type, params.status]);

  return (
    <div className="space-y-5">
      <Card size="small">
        <div className="flex flex-wrap items-center gap-2.5">
          <Input
            allowClear
            prefix={<Search size={14} className="text-[var(--c-muted-fg)]" aria-hidden />}
            placeholder="搜院校名称、曾用名或城市"
            value={params.q}
            onChange={(e) => update({ q: e.target.value })}
            className="w-full sm:min-w-[220px] sm:flex-1"
          />

          <div className="scroll-x-thin max-w-full">
            <Segmented
              value={params.status}
              onChange={(val) => update({ status: String(val) })}
              options={[
                { value: 'active', label: `2026在招 (${activeCount || 48})` },
                { value: 'all', label: `全部 (${rows.length || 53})` },
                { value: 'stopped', label: '已停招 (5)' },
              ]}
            />
          </div>

          <div className="scroll-x-thin max-w-full">
            <Segmented
              value={params.type}
              onChange={(val) => update({ type: String(val) })}
              options={[
                { value: 'all', label: '全部' },
                { value: '公办', label: '公办' },
                { value: '民办', label: '民办' },
              ]}
            />
          </div>

          <Select
            allowClear
            placeholder="全部城市"
            value={params.city || undefined}
            options={cities}
            onChange={(val) => update({ city: val ?? '' })}
            className="w-full sm:w-[124px]"
          />

          <Select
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
            className="w-full sm:w-[156px]"
          />

          {dirty && (
            <Button type="link" icon={<RotateCcw size={13} />} onClick={() => update(DEFAULTS)}>
              重置
            </Button>
          )}
        </div>
      </Card>

      {error && <ErrorState message={error} />}

      <p className="tnum text-xs text-[var(--c-muted-fg)]">
        {loading ? '载入中…' : `共 ${filtered.length} 所院校 · 点击进入院校主页查看历年计划、报名人数、分数线与专业课明细`}
      </p>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><Skeleton active avatar paragraph={{ rows: 2 }} /></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="没有匹配的院校" description="尝试切换招生状态、清空城市筛选或更换关键词。" />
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
                  const tuitionLabel = school.tuitionRange
                    ? school.tuitionRange[0] === school.tuitionRange[1]
                      ? `${school.tuitionRange[0].toLocaleString('zh-CN')} 元/年`
                      : `${school.tuitionRange[0].toLocaleString('zh-CN')}–${school.tuitionRange[1].toLocaleString('zh-CN')} 元`
                    : school.type === '公办' ? '约 4,000–5,850 元' : '约 1.5–2.8 万元';

                  return (
                    <Link key={school.id} href={`/schools/${school.id}`} className="group block h-full min-w-0">
                      <Card hoverable className="h-full overflow-hidden" styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 } }}>
                        <div className="flex items-start gap-3.5">
                          <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} type={school.type} size="lg" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="truncate text-base font-bold text-[var(--c-fg)]">{school.name}</h3>
                              {!school.isActive2026 ? (
                                <Tag color="orange" className="m-0 shrink-0 text-xs">已停招</Tag>
                              ) : school.type ? (
                                <Tag color={school.type === '公办' ? 'green' : 'default'} className="m-0 shrink-0 text-xs">
                                  {school.type}
                                </Tag>
                              ) : null}
                            </div>
                            <p className="tnum mt-1 truncate text-xs text-[var(--c-muted-fg)]">
                              {school.location ?? '湖北'} · {tuitionLabel}
                            </p>
                          </div>
                        </div>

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
                            <p className={cn('mt-0.5 text-sm font-bold', rateColor(school.latestPlanRate))}>
                              {school.latestPlanRate != null ? `${school.latestPlanRate}%` : '—'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="tnum text-[var(--c-muted-fg)]">
                            {school.lastYear ?? 2026} 年招 <strong className="text-[var(--c-fg)]">{school.latestMajorCount}</strong> 专业
                            {school.scoreMinRange2026 ? ` · 最低 ${school.scoreMinRange2026[0]}–${school.scoreMinRange2026[1]} 分` : ` · 在招 ${school.years.length} 年`}
                          </span>
                          <ChevronRight size={15} strokeWidth={1.9} className="text-[var(--c-muted-fg)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]" aria-hidden />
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
