'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Checkbox, Input, Segmented, Select, Skeleton, Tag } from 'antd';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { loadMajors, loadSearchIndex, type MajorEntity, type SearchIndexEntry } from '@/lib/zsb/data';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { fuzzyMatchFields, scoreSearchEntry } from '@/lib/zsb/search';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { useUrlParams } from '@/lib/use-url-params';
import { CategoryGlyph, MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';

const DEFAULTS = { q: '', category: '', status: 'active', sort: 'latestPlan' };

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';

export function MajorDirectory() {
  const [rows, setRows] = useState<MajorEntity[]>([]);
  const [searchById, setSearchById] = useState<Map<string, SearchIndexEntry>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const { params, update } = useUrlParams(DEFAULTS);
  const { juniorMajor, enabled: hasJunior, readySummary, byMajor } = useEligibleSummary();

  useEffect(() => {
    let alive = true;
    Promise.all([loadMajors(), loadSearchIndex().catch(() => null)])
      .then(([data, idx]) => {
        if (!alive) return;
        setRows(data);
        if (idx) setSearchById(new Map(idx.majors.map((m) => [m.id, m])));
      })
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
    const needle = params.q.trim();
    const scoreMap = new Map<string, number>();
    return poolByStatus
      .filter((row) => {
        if (params.category && row.majorCategory !== params.category) return false;
        if (onlyEligible && hasJunior && readySummary && !byMajor.has(row.id)) return false;
        if (needle) {
          const entry = searchById.get(row.id);
          if (entry) {
            const hit = scoreSearchEntry(entry, needle);
            if (!hit) return false;
            scoreMap.set(row.id, hit.score);
          } else if (!fuzzyMatchFields([row.name, row.code, row.majorCategory, ...row.topCourses], needle)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (needle && scoreMap.size > 0) {
          const diff = (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0);
          if (diff !== 0) return diff;
        }
        if (params.sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
        if (params.sort === 'applicants') return (b.latestApplicants ?? -1) - (a.latestApplicants ?? -1);
        if (params.sort === 'rateDesc') return (b.latestPlanRate ?? -1) - (a.latestPlanRate ?? -1);
        if (params.sort === 'schools') return b.latestSchoolCount - a.latestSchoolCount || (b.latestPlan ?? 0) - (a.latestPlan ?? 0);
        if (params.sort === 'publicSchools') return b.latestPublicSchools - a.latestPublicSchools || (b.latestPublicPlan ?? 0) - (a.latestPublicPlan ?? 0);
        if (params.sort === 'total') return b.planTotal - a.planTotal;
        return (b.latestPlan ?? -1) - (a.latestPlan ?? -1);
      });
  }, [poolByStatus, params, onlyEligible, hasJunior, readySummary, byMajor]);

  const dirty =
    params.q !== '' ||
    params.category !== '' ||
    params.status !== 'active' ||
    params.sort !== 'latestPlan' ||
    onlyEligible;

  return (
    <div className="space-y-5">
      <Card size="small">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Input
              allowClear
              prefix={<Search size={14} className="text-[var(--c-muted-fg)]" aria-hidden />}
              placeholder="搜本科专业名称、简称、代码或考试科目，如：计科、护理学、080901"
              value={params.q}
              onChange={(e) => update({ q: e.target.value })}
              className="w-full sm:min-w-[220px] sm:flex-1"
            />

            <div className="scroll-x-thin max-w-full shrink-0">
              <Segmented
                value={params.status}
                onChange={(val) => update({ status: String(val) })}
                options={[
                  { value: 'active', label: `2026在招 (${activeTotal || '—'})` },
                  { value: 'all', label: `全部历史 (${rows.length || '—'})` },
                ]}
              />
            </div>

            <Select
              popupMatchSelectWidth={false}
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
              className="w-full sm:w-[156px]"
            />

            {dirty && (
              <Button
                type="link"
                icon={<RotateCcw size={13} />}
                onClick={() => {
                  setOnlyEligible(false);
                  update(DEFAULTS);
                }}
              >
                重置
              </Button>
            )}
          </div>

          {categoryCounts.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5">
              <button
                type="button"
                aria-pressed={params.category === ''}
                onClick={() => update({ category: '' })}
                className={cn(
                  'tnum inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs transition-colors',
                  params.category === ''
                    ? 'border-[var(--c-accent)] bg-[var(--c-accent)] font-medium text-white'
                    : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg)] hover:border-[var(--c-border-strong)] hover:bg-[var(--c-bg)]',
                )}
              >
                <span>全部</span>
                <span className={cn('font-mono', params.category === '' ? 'text-white/80' : 'text-[var(--c-muted-fg)]')}>
                  {poolByStatus.length}
                </span>
              </button>
              {categoryCounts.map((c) => {
                const active = params.category === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => update({ category: active ? '' : c.name })}
                    className={cn(
                      'tnum inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs transition-colors',
                      active
                        ? 'border-[var(--c-accent)] bg-[var(--c-accent)] font-medium text-white'
                        : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg)] hover:border-[var(--c-border-strong)] hover:bg-[var(--c-bg)]',
                    )}
                  >
                    <CategoryGlyph category={c.name} size={15} active={active} />
                    <span>{c.name}</span>
                    <span className={cn('font-mono', active ? 'text-white/80' : 'text-[var(--c-muted-fg)]')}>
                      {c.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {hasJunior && (
            <div className="tnum flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-2.5 text-xs">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Tag color="blue" className="m-0 max-w-full whitespace-normal break-words text-xs">
                  已联动专科「{juniorMajor}」
                  {readySummary ? ` · 2026 可报 ${byMajor.size} 个本科专业` : ' · 计算可报中…'}
                </Tag>
                <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                  <span className="text-xs font-medium text-[var(--c-fg)]">仅看我可报</span>
                </Checkbox>
              </div>
              <Link href="/eligible" className="font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                切换专科专业 →
              </Link>
            </div>
          )}
        </div>
      </Card>

      {error && <ErrorState message={error} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="tnum text-xs text-[var(--c-muted-fg)]">
          {loading ? '载入中…' : `共 ${filtered.length} 个本科专业 · 点击查看各招生院校历年人数、考试科目、分数线与参考教材`}
        </p>
        <RateLegend />
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><Skeleton active paragraph={{ rows: 3 }} /></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="没有匹配的专业" description="尝试清空学科筛选、取消「仅看我可报」或更换关键词。" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((major) => {
            const eligibleHit = hasJunior && readySummary ? byMajor.get(major.id) : undefined;
            const latestYr = major.lastYear ?? 2026;

            return (
              <Link key={major.id} href={`/majors/${major.id}`} className="group block h-full min-w-0">
                <Card
                  hoverable
                  className="h-full overflow-hidden"
                  styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 } }}
                >
                  {/* 顶区：与院校库卡片完全一致的图标 + 标题 + 学科门类 + 副行 */}
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      <MajorCategoryBadge name={major.name} category={major.majorCategory} size="lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-base font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                            {major.name}
                          </h3>
                          {major.majorCategory && (
                            <Tag className="m-0 shrink-0 text-xs">{major.majorCategory}</Tag>
                          )}
                        </div>
                        <p className="tnum mt-1 truncate text-xs text-[var(--c-muted-fg)]">
                          {major.code ?? '代码未公布'} · 在招 {major.yearCount} 年
                        </p>
                      </div>
                    </div>

                    <p className="line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-[var(--c-fg-sub)]">
                      {major.topCourses.length > 0
                        ? `常见专业课：${major.topCourses.join('、')}`
                        : `历年累计招生 ${major.planTotal.toLocaleString('zh-CN')} 人，曾覆盖 ${major.schoolCount} 所本科高校`}
                    </p>
                  </div>

                  {/* 中区：同款无框浅灰 3 等分数据槽 */}
                  <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md bg-[var(--c-bg)] py-2.5 text-center">
                    <div className="px-2">
                      <p className="text-xs text-[var(--c-muted-fg)]">{major.isActive2026 ? `${latestYr}计划` : '累计计划'}</p>
                      <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">
                        {major.isActive2026 ? fmt(major.latestPlan) : fmt(major.planTotal)}
                      </p>
                    </div>
                    <div className="px-2">
                      <p className="text-xs text-[var(--c-muted-fg)]">{major.isActive2026 ? `${latestYr}报名` : '曾设院校'}</p>
                      <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">
                        {major.isActive2026 ? fmt(major.latestApplicants) : `${major.schoolCount} 校`}
                      </p>
                    </div>
                    <div className="px-2">
                      <p className="text-xs text-[var(--c-muted-fg)]">{major.isActive2026 ? '计划/报名' : '最近招生'}</p>
                      <p className={cn('mt-0.5 text-sm font-bold', major.isActive2026 ? getRateTextClass(major.latestPlanRate) : 'text-[var(--c-fg-sub)]')}>
                        {major.isActive2026
                          ? (major.latestPlanRate != null ? `${major.latestPlanRate}%` : '—')
                          : `${latestYr} 年`}
                      </p>
                    </div>
                  </div>

                  {/* 底区：公私校数 + 联动可报标签 + 同款右移箭头 */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="tnum flex min-w-0 flex-wrap items-center gap-1.5 text-[var(--c-muted-fg)]">
                      {major.isActive2026 ? (
                        <span>
                          公办 <strong className="text-[var(--c-emerald)]">{major.latestPublicSchools}</strong> 校 · 民办{' '}
                          <strong className="text-[var(--c-fg)]">{major.latestPrivateSchools}</strong> 校
                        </span>
                      ) : (
                        <span>2026 暂未招生</span>
                      )}
                      {eligibleHit && (
                        <Tag color="blue" className="m-0 text-xs">
                          可报 {eligibleHit.count} 校
                        </Tag>
                      )}
                    </div>
                    <ChevronRight
                      size={15}
                      strokeWidth={1.9}
                      className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]"
                      aria-hidden
                    />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
