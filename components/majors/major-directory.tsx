'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Skeleton } from '@heroui/react';
import { ArrowRight, BookOpen, Hash, RotateCcw } from 'lucide-react';
import { loadMajors, type MajorEntity } from '@/lib/zsb/data';
import { useUrlParams } from '@/lib/use-url-params';
import { HeroSearch, HeroSelect, HeroTabs } from '@/components/ui/hero-controls';
import { getCategoryStyle, MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { cn } from '@/components/ui/cn';

const DEFAULTS = { q: '', category: '', status: 'active', sort: 'latestPlan' };

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

export function MajorDirectory() {
  const [rows, setRows] = useState<MajorEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { params, update } = useUrlParams(DEFAULTS);

  useEffect(() => {
    let alive = true;
    loadMajors()
      .then((data) => { if (alive) setRows(data); })
      .catch((reason) => { if (alive) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const poolByStatus = useMemo(
    () => (params.status === 'active' ? rows.filter((r) => r.isActive2026) : rows),
    [rows, params.status],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of poolByStatus) {
      if (!r.majorCategory) continue;
      map.set(r.majorCategory, (map.get(r.majorCategory) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
  }, [poolByStatus]);

  const activeTotal = useMemo(() => rows.filter((r) => r.isActive2026).length, [rows]);

  const filtered = useMemo(() => {
    const needle = params.q.trim().toLowerCase();
    return poolByStatus
      .filter((row) => {
        if (params.category && row.majorCategory !== params.category) return false;
        if (needle) {
          const haystack = [row.name, row.code, row.majorCategory, ...row.topCourses].join(' ').toLowerCase();
          if (!haystack.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (params.sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
        if (params.sort === 'applicants') return (b.latestApplicants ?? -1) - (a.latestApplicants ?? -1);
        if (params.sort === 'rateDesc') return (b.latestPlanRate ?? -1) - (a.latestPlanRate ?? -1);
        if (params.sort === 'schools') return b.latestSchoolCount - a.latestSchoolCount || (b.latestPlan ?? 0) - (a.latestPlan ?? 0);
        if (params.sort === 'publicSchools') return b.latestPublicSchools - a.latestPublicSchools || (b.latestPublicPlan ?? 0) - (a.latestPublicPlan ?? 0);
        if (params.sort === 'total') return b.planTotal - a.planTotal;
        return (b.latestPlan ?? -1) - (a.latestPlan ?? -1);
      });
  }, [poolByStatus, params]);

  const dirty = params.q !== '' || params.category !== '' || params.status !== 'active' || params.sort !== 'latestPlan';

  return (
    <div className="space-y-5">
      <Card className="ui-surface rounded-lg p-4">
        <Card.Content className="space-y-3 p-0">
          <div className="flex flex-wrap items-center gap-3">
            <HeroSearch
              placeholder="搜本科专业名称、专业代码或常见专业课，如：护理学、数据结构"
              value={params.q}
              onChange={(val) => update({ q: val })}
              className="min-w-[220px] flex-1"
            />

            <HeroTabs
              value={params.status}
              onChange={(val) => update({ status: val })}
              ariaLabel="专业招生状态"
              items={[
                { value: 'active', label: `2026在招 (${activeTotal || '—'})` },
                { value: 'all', label: `全部历史 (${rows.length || '—'})` },
              ]}
            />

            <HeroSelect
              ariaLabel="排序方式"
              value={params.sort}
              options={[
                { value: 'latestPlan', label: '按 2026 计划' },
                { value: 'applicants', label: '按 2026 报名人数' },
                { value: 'rateDesc', label: '按计划/报名比' },
                { value: 'schools', label: '按 2026 招生校数' },
                { value: 'publicSchools', label: '按公办校数优先' },
                { value: 'total', label: '按历年累计计划' },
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

          {/* 学科门类彩色快速切换栏 */}
          {categoryCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-3">
              <button
                type="button"
                onClick={() => update({ category: '' })}
                className={cn(
                  'tnum inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors duration-150',
                  params.category === ''
                    ? 'border-[var(--c-accent)] bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                    : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:border-[var(--c-border-strong)]',
                )}
              >
                <span>全部门类</span>
                <span className="opacity-70">{poolByStatus.length}</span>
              </button>
              {categoryCounts.map((c) => {
                const st = getCategoryStyle(c.name);
                const Icon = st.icon;
                const active = params.category === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => update({ category: active ? '' : c.name })}
                    className={cn(
                      'tnum inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors duration-150',
                      active
                        ? 'font-semibold shadow-xs'
                        : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg-sub)] hover:border-[var(--c-border-strong)]',
                    )}
                    style={active ? { backgroundColor: st.bg, borderColor: st.border, color: st.fg } : undefined}
                  >
                    <Icon size={12} strokeWidth={1.85} style={{ color: st.fg }} aria-hidden />
                    <span>{c.name}</span>
                    <span className="opacity-70">{c.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </Card.Content>
      </Card>

      {error && <ErrorState message={error} />}

      <p className="tnum text-xs text-[var(--c-muted-fg)]">
        {loading ? '载入中…' : `当前显示 ${filtered.length} 个本科专业（点击查看各招生院校历年人数、考试科目与参考教材）`}
      </p>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="没有匹配的专业" description="尝试清空学科筛选或更换关键词。" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((major) => {
            const catStyle = getCategoryStyle(major.majorCategory);
            const totalLP = Math.max(1, (major.latestPublicPlan ?? 0) + (major.latestPrivatePlan ?? 0));
            const pubPct = Math.round(((major.latestPublicPlan ?? 0) / totalLP) * 100);

            return (
              <Link key={major.id} href={`/majors/${major.id}`} className="group block">
                <Card className="ui-surface h-full rounded-lg p-4 transition-[border-color,box-shadow] duration-150 group-hover:border-[var(--c-border-strong)] group-hover:shadow-sm">
                  <Card.Content className="flex h-full flex-col justify-between gap-3 p-0">
                    <div className="flex items-start gap-3">
                      <MajorCategoryBadge name={major.name} category={major.majorCategory} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-base font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                            {major.name}
                          </h3>
                          {major.majorCategory && (
                            <span
                              className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold"
                              style={{ backgroundColor: catStyle.bg, color: catStyle.fg }}
                            >
                              {major.majorCategory}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[var(--c-muted-fg)]">
                          <Hash size={11} strokeWidth={1.7} aria-hidden />
                          <span>{major.code ?? '未公布'}</span>
                          <span>·</span>
                          <span>在招 {major.yearCount} 年</span>
                        </p>
                      </div>
                    </div>

                    {/* 2026 公办 / 民办供给结构 + 常见专业课 */}
                    <div className="space-y-2 rounded-md bg-[var(--c-bg)] px-3 py-2 text-xs">
                      <div className="tnum flex items-center justify-between">
                        <span className="text-[var(--c-muted-fg)]">
                          公办 <strong className="text-[var(--c-emerald)]">{major.latestPublicSchools}</strong> 校 · 民办{' '}
                          <strong className="text-[var(--c-violet)]">{major.latestPrivateSchools}</strong> 校
                        </span>
                        <span className="font-bold text-[var(--c-fg)]">
                          {major.lastYear ?? 2026}年 {fmt(major.latestPlan)} 人
                        </span>
                      </div>
                      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--c-surface)]">
                        <div className="bg-[var(--c-emerald)]" style={{ width: `${pubPct}%` }} />
                        <div className="bg-[var(--c-violet)]" style={{ width: `${100 - pubPct}%` }} />
                      </div>
                      {major.topCourses.length > 0 && (
                        <p className="flex items-center gap-1 truncate text-xs text-[var(--c-muted-fg)]">
                          <BookOpen size={11} strokeWidth={1.7} className="shrink-0" aria-hidden />
                          <span className="truncate">常见科目：{major.topCourses.join('、')}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--c-border)] pt-2 text-xs">
                      <span className="tnum text-[var(--c-muted-fg)]">
                        {major.latestApplicants != null ? (
                          <>
                            {major.lastYear} 报名 <strong className="text-[var(--c-fg)]">{fmt(major.latestApplicants)}</strong> 人
                            {major.latestPlanRate != null && (
                              <>
                                {' · '}
                                <strong className={major.latestPlanRate < 35 ? 'text-[var(--c-amber)]' : major.latestPlanRate >= 65 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-accent)]'}>
                                  {major.latestPlanRate}%
                                </strong>
                              </>
                            )}
                          </>
                        ) : (
                          <>历年累计 <strong className="text-[var(--c-fg)]">{major.planTotal.toLocaleString('zh-CN')}</strong> 人 · 曾设 {major.schoolCount} 校</>
                        )}
                      </span>
                      <ArrowRight size={14} strokeWidth={1.8} className="text-[var(--c-muted-fg)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]" aria-hidden />
                    </div>
                  </Card.Content>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
