'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Collapse,
  Divider,
  Drawer,
  Input,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  Tag,
} from 'antd';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
import { loadPlans, loadVocationalCatalog, loadVocationalIndex } from '@/lib/zsb/data';
import {
  PROVINCE_BENCHMARK_2026,
  getRateTextClass,
} from '@/lib/zsb/metrics';
import {
  groupVocationalCatalog,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { useUrlParams } from '@/lib/use-url-params';
import {
  buildItems,
  extractJuniorMajors,
  INITIAL_FILTERS,
  runQuery,
  TRACKS,
  type MatchKey,
  type PlanRow,
  type QueryFilters,
  type QueryItem,
  type Track,
} from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { MATCH_META, SchoolTypeTag, buildRateScopeNote } from '@/components/zsb/plan-badges';
import { PlanRowItem } from '@/components/zsb/plan-item';

const YEARS = Array.from({ length: 11 }, (_, i) => ({ value: String(2026 - i), label: `${2026 - i} 年` }));
const TUITION = [
  { value: '6000', label: '≤ 6,000 元（含公办标准）' },
  { value: '15000', label: '≤ 15,000 元' },
  { value: '22000', label: '≤ 22,000 元' },
];
const ENGLISH_WEIGHT_OPTIONS = [
  { value: 'high', label: '高英语权重（≥45% · 200–220分）' },
  { value: 'mid', label: '均衡权重（36–44% · 250分）' },
  { value: 'low', label: '专业课主导（≤35% · 300–400分）' },
];
const SORTS = [
  { value: 'plan', label: '按计划人数' },
  { value: 'rate', label: '按计划/报名比（从高到低）' },
  { value: 'score', label: '按最低录取分（从低到高）' },
  { value: 'applicants', label: '按报名人数' },
  { value: 'yoy', label: '按扩招幅度' },
  { value: 'tuition', label: '按学费从低到高' },
];

type GroupMode = 'major' | 'schoolType' | 'course' | 'flat';
type SortMode = 'plan' | 'yoy' | 'rate' | 'score' | 'applicants' | 'tuition';

const URL_DEFAULTS = {
  major: '',
  year: '2026',
  track: '',
  type: '',
  city: '',
  category: '',
  course: '',
  courseCount: '',
  englishWeight: '',
  onlyStable: '',
  excludeMath: '',
  maxTuition: '',
  sort: '',
};

function sortList(items: QueryItem[], sort: SortMode): QueryItem[] {
  return [...items].sort((a, b) => {
    if (sort === 'yoy') return (b.yoyPct ?? -9999) - (a.yoyPct ?? -9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'rate') return (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'score') return (a.row.minScoreNum ?? 9999) - (b.row.minScoreNum ?? 9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'applicants') return (b.row.applicantsNum ?? -1) - (a.row.applicantsNum ?? -1);
    if (sort === 'tuition') return (a.row.tuitionNum ?? 999999) - (b.row.tuitionNum ?? 999999);
    return (b.plan ?? -1) - (a.plan ?? -1);
  });
}

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

export function EligibleExplorer() {
  const { params, update, ready: urlReady } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groupMode, setGroupMode] = useState<GroupMode>('major');
  const [sortMode, setSortMode] = useState<SortMode>('plan');
  const [filters, setFilters] = useState<QueryFilters>(INITIAL_FILTERS);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);

  useEffect(() => {
    let alive = true;
    Promise.all([loadVocationalIndex(), loadVocationalCatalog()])
      .then(([idx, catalog]) => {
        if (!alive) return;
        setVocIndex(idx);
        setVocGroups(groupVocationalCatalog(catalog.items));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!urlReady || !prefsReady) return;
    const major = params.major || prefs.juniorMajor;
    const track = (params.track as Track) || prefs.track || 'regular';
    const schoolType = (params.type as QueryFilters['schoolType']) || 'all';
    const city = params.city || '';
    const category = params.category || '';
    const courseQuery = params.course || '';
    const courseCount =
      params.courseCount === '1' || params.courseCount === '2' ? params.courseCount : 'all';
    const englishWeight =
      params.englishWeight === 'high' || params.englishWeight === 'mid' || params.englishWeight === 'low'
        ? params.englishWeight
        : 'all';
    const onlyStable = params.onlyStable === '1';
    const excludeMath = params.excludeMath === '1';
    const maxTuition = params.maxTuition ? Number(params.maxTuition) : null;
    if (params.sort && ['plan', 'yoy', 'rate', 'score', 'applicants', 'tuition'].includes(params.sort)) {
      setSortMode(params.sort as SortMode);
    }
    if (params.major && params.major !== prefs.juniorMajor) {
      setPrefs({ juniorMajor: params.major });
    }
    setFilters((prev) => ({
      ...prev,
      juniorMajor: major,
      track,
      schoolType,
      city,
      category,
      courseQuery,
      courseCount,
      englishWeight,
      onlyStable,
      excludeMath,
      maxTuition: Number.isFinite(maxTuition) ? maxTuition : null,
    }));
    // 仅在首次挂载且 URL 与偏好都就绪时水合筛选态
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlReady, prefsReady]);

  const year = Number(params.year) || prefs.year || 2026;
  const track = (params.track as Track) || filters.track || 'regular';
  const juniorMajor = (params.major || filters.juniorMajor || '').trim();
  const trackShort = TRACKS.find((t) => t.value === track)?.short ?? '普通';

  useEffect(() => {
    let alive = true;
    const years = year > 2016 ? [year - 1, year] : [year];
    setLoading(true);
    setError('');
    loadPlans(years)
      .then((rows) => { if (alive) setRaw(rows); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [year]);

  const juniorDict = useMemo(() => extractJuniorMajors(raw.filter((r) => r.year === year)), [raw, year]);

  const allItems = useMemo(
    () => buildItems(raw, year, track, juniorMajor, vocIndex),
    [raw, year, track, juniorMajor, vocIndex],
  );
  const activeFilters = useMemo<QueryFilters>(() => ({ ...filters, juniorMajor, track }), [filters, juniorMajor, track]);
  const result = useMemo(() => runQuery(allItems, activeFilters), [allItems, activeFilters]);
  const sorted = useMemo(() => sortList(result.list, sortMode), [result.list, sortMode]);

  useEffect(() => {
    setPage(1);
  }, [activeFilters, sortMode, groupMode, year]);

  // 先对完整 sorted 分组，算出真实全量 X 校 · Y 人并保持同组连续，再按分组后的有序序列切片分页
  const fullGroups = useMemo(() => {
    if (groupMode === 'flat') return null;
    const map = new Map<string, { title: string; href: string; items: QueryItem[] }>();
    for (const item of sorted) {
      const key =
        groupMode === 'major' ? item.row.major
          : groupMode === 'schoolType' ? (item.row.type === '公办' || item.row.type === '民办' ? `${item.row.type}院校` : '其他')
            : (item.primaryCourse ?? '专业课未公布');
      const g = map.get(key) ?? {
        title: key,
        href: groupMode === 'major' ? `/majors/${item.row.majorId}` : '',
        items: [],
      };
      g.items.push(item);
      map.set(key, g);
    }
    return [...map.entries()]
      .map(([key, g]) => {
        const totalSeats = g.items.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
        const totalSchools = new Set(g.items.map((i) => i.row.schoolId)).size;
        return {
          key,
          title: g.title,
          href: g.href,
          totalSchools,
          totalSeats,
          totalRows: g.items.length,
          items: g.items,
        };
      })
      .sort((a, b) => {
        if (a.key === '专业课未公布') return 1;
        if (b.key === '专业课未公布') return -1;
        return b.items.length - a.items.length || b.totalSeats - a.totalSeats;
      });
  }, [sorted, groupMode]);

  const grouped = useMemo(() => {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    if (!fullGroups) {
      return [{ key: 'all', title: '', sub: '', href: '', items: sorted.slice(start, end) }];
    }
    const out: { key: string; title: string; sub: string; href: string; items: QueryItem[] }[] = [];
    let cursor = 0;
    for (const g of fullGroups) {
      const gStart = cursor;
      const gEnd = cursor + g.items.length;
      cursor = gEnd;
      if (gEnd <= start || gStart >= end) continue;
      const slice = g.items.slice(Math.max(0, start - gStart), Math.min(g.items.length, end - gStart));
      const spanNote = slice.length < g.totalRows ? ` · 本页 ${slice.length}/${g.totalRows} 条` : '';
      out.push({
        key: g.key,
        title: g.title,
        href: g.href,
        sub: `${g.totalSchools} 校 · ${g.totalSeats.toLocaleString('zh-CN')} 人${spanNote}`,
        items: slice,
      });
    }
    return out;
  }, [fullGroups, sorted, page, pageSize]);

  const applyMajor = (val: string) => {
    const cleaned = val.trim();
    setFilters((p) => ({ ...p, juniorMajor: cleaned }));
    setPrefs({ juniorMajor: cleaned });
    update({ major: cleaned });
  };
  const applyTrack = (next: Track) => {
    setFilters((p) => ({ ...p, track: next }));
    setPrefs({ track: next });
    update({ track: next === 'regular' ? '' : next });
  };
  const applyYear = (y: string) => {
    const n = Number(y) || 2026;
    setPrefs({ year: n });
    update({ year: String(n) });
  };
  const toggleMatch = (k: MatchKey) => {
    setFilters((prev) => {
      const has = prev.matchLevels.includes(k);
      const next = has ? prev.matchLevels.filter((x) => x !== k) : [...prev.matchLevels, k];
      return { ...prev, matchLevels: next.length ? next : [k] };
    });
  };
  const reset = () => {
    setFilters({ ...INITIAL_FILTERS, juniorMajor, track });
    setSortMode('plan');
    update({
      type: '',
      city: '',
      category: '',
      course: '',
      courseCount: '',
      englishWeight: '',
      onlyStable: '',
      excludeMath: '',
      maxTuition: '',
      sort: '',
    });
  };

  const activeFilterCount =
    (filters.schoolType !== 'all' ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.city ? 1 : 0) +
    (filters.maxTuition ? 1 : 0) +
    (filters.courseCount !== 'all' ? 1 : 0) +
    (filters.englishWeight !== 'all' ? 1 : 0) +
    (filters.onlyStable ? 1 : 0) +
    (filters.courseQuery.trim() ? 1 : 0) +
    (filters.keyword.trim() ? 1 : 0) +
    (filters.excludeMath ? 1 : 0) +
    (juniorMajor && filters.matchLevels.length < 3 ? 1 : 0);

  const diag = result.diagnostics;
  const analysisHref = useMemo(() => {
    const sp = new URLSearchParams();
    if (juniorMajor) sp.set('major', juniorMajor);
    if (track && track !== 'regular') sp.set('track', track);
    if (filters.schoolType !== 'all') sp.set('type', filters.schoolType);
    const qs = sp.toString();
    return `/analysis/${qs ? `?${qs}` : ''}`;
  }, [juniorMajor, track, filters.schoolType]);

  const filterPanel = (
    <div className="space-y-4">
      {juniorMajor && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[var(--c-fg-sub)]">确定可报范围</p>
          {(['yes', 'category', 'unrestricted'] as const).map((k) => {
            const active = filters.matchLevels.includes(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleMatch(k)}
                className={cn(
                  'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors',
                  active ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]' : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-bg)]',
                )}
              >
                <span>{MATCH_META[k].label}</span>
                <span className="tnum">{result.matchCounts[k]}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">办学性质</p>
        {([
          ['all', '全部院校'],
          ['公办', '公办本科'],
          ['民办', '民办本科'],
        ] as const).map(([k, label]) => {
          const active = filters.schoolType === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => { setFilters((p) => ({ ...p, schoolType: k })); update({ type: k === 'all' ? '' : k }); }}
              className={cn(
                'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors',
                active ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]' : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-bg)]',
              )}
            >
              <span>{label}</span>
              <span className="tnum">{result.typeCounts[k]}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">专业课门数</p>
        <Segmented<QueryFilters['courseCount']>
          block
          size="small"
          value={filters.courseCount}
          onChange={(v) => {
            setFilters((p) => ({ ...p, courseCount: v }));
            update({ courseCount: v === 'all' ? '' : v });
          }}
          options={[
            { value: 'all', label: '不限' },
            { value: '1', label: '1 门' },
            { value: '2', label: '2 门' },
          ]}
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">英语分值权重</p>
        <Select
          allowClear
          placeholder="不限英语权重"
          value={filters.englishWeight === 'all' ? undefined : filters.englishWeight}
          options={ENGLISH_WEIGHT_OPTIONS}
          onChange={(v) => {
            const ew = (v as QueryFilters['englishWeight']) ?? 'all';
            setFilters((p) => ({ ...p, englishWeight: ew }));
            update({ englishWeight: ew === 'all' ? '' : ew });
          }}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">学科门类</p>
        <Select
          allowClear
          placeholder="全部门类"
          value={filters.category || undefined}
          options={result.categories.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }))}
          onChange={(v) => { const category = v ?? ''; setFilters((p) => ({ ...p, category })); update({ category }); }}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">所在城市</p>
        <Select
          allowClear
          placeholder="全部城市"
          value={filters.city || undefined}
          options={result.cities.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }))}
          onChange={(v) => { const city = v ?? ''; setFilters((p) => ({ ...p, city })); update({ city }); }}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">学费上限（含公办标准）</p>
        <Select
          allowClear
          placeholder="不限学费"
          value={filters.maxTuition ? String(filters.maxTuition) : undefined}
          options={TUITION}
          onChange={(v) => {
            setFilters((p) => ({ ...p, maxTuition: v ? Number(v) : null }));
            update({ maxTuition: v ?? '' });
          }}
          className="w-full"
        />
        <p className="text-xs leading-4 text-[var(--c-muted-fg)]">
          ≥6,000 元自动保留公办本科标准
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">专业课关键词</p>
        <Input
          allowClear
          placeholder="如：管理学、护理、C语言"
          value={filters.courseQuery}
          onChange={(e) => {
            const courseQuery = e.target.value;
            setFilters((p) => ({ ...p, courseQuery }));
            update({ course: courseQuery.trim() });
          }}
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">校名或本科专业</p>
        <Input
          allowClear
          placeholder="关键词过滤"
          value={filters.keyword}
          onChange={(e) => setFilters((p) => ({ ...p, keyword: e.target.value }))}
        />
      </div>

      <Divider className="my-2" />

      <div className="flex flex-col gap-2">
        <Checkbox
          checked={filters.onlyStable}
          onChange={(e) => {
            const checked = e.target.checked;
            setFilters((p) => ({ ...p, onlyStable: checked }));
            update({ onlyStable: checked ? '1' : '' });
          }}
        >
          <span className="text-xs">仅看科目稳定（2–3年未变）</span>
        </Checkbox>
        <Checkbox
          checked={filters.excludeMath}
          onChange={(e) => {
            const checked = e.target.checked;
            setFilters((p) => ({ ...p, excludeMath: checked }));
            update({ excludeMath: checked ? '1' : '' });
          }}
        >
          <span className="text-xs">排除考高数</span>
        </Checkbox>
        <Checkbox
          checked={filters.onlyPositive}
          onChange={(e) => setFilters((p) => ({ ...p, onlyPositive: e.target.checked }))}
        >
          <span className="text-xs">仅看{trackShort}有计划</span>
        </Checkbox>
      </div>
    </div>
  );

  const hasUnmatchedVerify =
    juniorMajor.length >= 2 && (result.unmatchedVague.length > 0 || result.unmatchedUnavailable.length > 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      <JuniorMajorPicker
        value={juniorMajor}
        onCommit={applyMajor}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
        submitLabel="查询"
        extraControls={
          <>
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">考生类别</p>
              <div className="scroll-x-thin max-w-full">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={applyTrack}
                  options={TRACKS.map((t) => ({ value: t.value, label: t.short }))}
                />
              </div>
            </div>
            <div className="w-full shrink-0 sm:w-[108px]">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">参考年份</p>
              <Select size="large" value={String(year)} options={YEARS} onChange={applyYear} className="w-full" />
            </div>
          </>
        }
      />

      {error && <ErrorState title="数据加载失败" message={error} />}

      {/* 移动端筛选 Drawer 触发条 */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Badge count={activeFilterCount} size="small">
          <Button icon={<SlidersHorizontal size={14} strokeWidth={1.85} aria-hidden />} onClick={() => setDrawerOpen(true)}>
            条件筛选
          </Button>
        </Badge>
        {activeFilterCount > 0 && (
          <Button type="link" size="small" icon={<RotateCcw size={13} strokeWidth={1.85} aria-hidden />} onClick={reset}>
            重置筛选
          </Button>
        )}
      </div>

      <Drawer
        title="条件筛选"
        placement="left"
        size={300}
        styles={{ wrapper: { maxWidth: '86vw' } }}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          <Button type="link" size="small" onClick={reset}>
            重置
          </Button>
        }
        footer={
          <div className="flex items-center gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button block onClick={reset}>重置</Button>
            <Button type="primary" block onClick={() => setDrawerOpen(false)}>
              查看 {sorted.length} 条
            </Button>
          </div>
        }
      >
        {filterPanel}
      </Drawer>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
        <div className="hidden lg:sticky lg:top-[76px] lg:block">
          <Card
            size="small"
            title="条件筛选"
            extra={
              <Button type="link" size="small" onClick={reset} className="px-0 text-xs">
                重置
              </Button>
            }
          >
            {filterPanel}
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          {/* 顶置轻量「专业格局诊断条」 */}
          {!loading && sorted.length > 0 && (
            <Card size="small">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="tnum grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-x-5 sm:gap-y-1.5 text-xs">
                    <div className="rounded-md bg-[var(--c-bg)] px-2.5 py-2 sm:bg-transparent sm:p-0">
                      <span className="text-[var(--c-muted-fg)]">公办席位比</span>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 sm:mt-0 sm:ml-1.5 sm:inline-flex">
                        <strong className="font-mono text-sm text-[var(--c-fg)]">
                          {diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}
                        </strong>
                        <span className="text-[var(--c-muted-fg)]">
                          基准 {PROVINCE_BENCHMARK_2026.publicSharePct}% · 公{diag.publicSchools}/民{diag.privateSchools}校
                        </span>
                      </div>
                    </div>

                    <div className="rounded-md bg-[var(--c-bg)] px-2.5 py-2 sm:bg-transparent sm:p-0">
                      <span className="text-[var(--c-muted-fg)]">计划/报名比</span>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 sm:mt-0 sm:ml-1.5 sm:inline-flex">
                        <strong className={cn('font-mono text-sm', getRateTextClass(diag.weightedRatePct))}>
                          {diag.weightedRatePct != null ? `${diag.weightedRatePct}%` : '—'}
                        </strong>
                        <span className="text-[var(--c-muted-fg)]">
                          公{' '}
                          <span className={cn('font-semibold', getRateTextClass(diag.publicWeightedRatePct))}>
                            {diag.publicWeightedRatePct != null ? `${diag.publicWeightedRatePct}%` : '—'}
                          </span>
                          {' / 民 '}
                          <span className={cn('font-semibold', getRateTextClass(diag.privateWeightedRatePct))}>
                            {diag.privateWeightedRatePct != null ? `${diag.privateWeightedRatePct}%` : '—'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <ActionLink href={analysisHref} className="shrink-0 font-semibold">
                    深度择校分析
                  </ActionLink>
                </div>

                {diag.topCourses.length > 0 && (
                  <div className="scroll-x-thin flex items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5 text-xs sm:flex-wrap">
                    <span className="shrink-0 text-[var(--c-muted-fg)]">高频专业课：</span>
                    {diag.topCourses.map((c) => {
                      const active = filters.courseQuery.trim() === c.course;
                      return (
                        <Tag.CheckableTag
                          key={c.course}
                          checked={active}
                          onChange={() => {
                            const next = active ? '' : c.course;
                            setFilters((p) => ({ ...p, courseQuery: next }));
                            update({ course: next });
                          }}
                          className="tnum shrink-0"
                        >
                          {c.course}（{c.schools}校）
                        </Tag.CheckableTag>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card size="small">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="tnum text-sm text-[var(--c-fg-sub)]">
                  <strong className="text-[var(--c-fg)]">{sorted.length}</strong> 条计划 ·{' '}
                  <strong className="text-[var(--c-fg)]">{result.schools}</strong> 所院校 ·{' '}
                  <strong className="text-[var(--c-accent)]">{result.seats.toLocaleString('zh-CN')}</strong> 人
                </p>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <div className="scroll-x-thin max-w-full">
                    <Segmented<GroupMode>
                      size="small"
                      value={groupMode}
                      onChange={setGroupMode}
                      options={[
                        { value: 'major', label: '按专业' },
                        { value: 'schoolType', label: '按公办/民办' },
                        { value: 'course', label: '按科目' },
                        { value: 'flat', label: '平铺' },
                      ]}
                    />
                  </div>
                  <Select
                    size="small"
                    value={sortMode}
                    options={SORTS}
                    onChange={(v) => {
                      const next = (v as SortMode) || 'plan';
                      setSortMode(next);
                      update({ sort: next === 'plan' ? '' : next });
                    }}
                    className="w-full shrink-0 sm:w-[176px]"
                  />
                </div>
              </div>

              <RateLegend className="border-t border-[var(--c-border)] pt-2" />
            </div>
          </Card>

          {loading ? (
            <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>
          ) : sorted.length === 0 ? (
            <EmptyState
              title="没有符合条件的招生计划"
              description="仅展示简章明确覆盖（含大类与不限专业）的计划。可放宽筛选条件，或按 19 大类级联选择标准名称。"
              action={<Button onClick={reset}>重置筛选</Button>}
            />
          ) : (
            <div className="space-y-4">
              {grouped.map((g) => (
                <Card
                  key={g.key}
                  size="small"
                  styles={{ body: { padding: 0 } }}
                  title={
                    g.title ? (
                      <span className="inline-flex items-center gap-2">
                        {groupMode === 'major' && (
                          <MajorCategoryBadge name={g.title} category={g.items[0]?.row.majorCategory} size="xs" />
                        )}
                        {g.href ? (
                          <Link href={g.href} className="text-sm font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {g.title}
                          </Link>
                        ) : g.title}
                      </span>
                    ) : undefined
                  }
                  extra={g.sub ? <span className="tnum text-xs text-[var(--c-muted-fg)]">{g.sub}</span> : undefined}
                >
                  <ul className="divide-y divide-[var(--c-border)]">
                    {g.items.map((item) => (
                      <PlanRowItem
                        key={item.id}
                        row={item.row}
                        year={year}
                        courses={item.courses}
                        historyMode={track === 'regular' ? 'regular' : 'total'}
                        variant="school"
                        showMajor={groupMode !== 'major'}
                        matchLevel={item.match}
                        matchReason={item.matchReason}
                        yoyPct={item.yoyPct}
                        showSourceCaliber
                        metric={{
                          plan: item.plan,
                          planLabel: `${trackShort}计划`,
                          applicants: item.row.applicantsNum,
                          ratePct: item.row.planRatePct,
                          subText: `${trackShort}计划${item.prevPlan !== null ? ` · 上年 ${item.prevPlan.toLocaleString('zh-CN')}` : ''}`,
                          hideRateReason: track !== 'regular' && track !== 'all' ? '仅普通考生有网报数' : undefined,
                          rateScopeNote: buildRateScopeNote({ track, applicantsSource: item.row.applicantsSource }),
                        }}
                      />
                    ))}
                  </ul>
                </Card>
              ))}

              {sorted.length > pageSize && (
                <div className="flex justify-center pt-2">
                  <Pagination
                    responsive
                    current={page}
                    pageSize={pageSize}
                    total={sorted.length}
                    showSizeChanger
                    pageSizeOptions={[30, 60, 100]}
                    showTotal={(total, range) => <span className="hidden sm:inline">第 {range[0]}–{range[1]} 条，共 {total} 条计划</span>}
                    onChange={(p, ps) => {
                      setPage(p);
                      if (ps !== pageSize) setPageSize(ps);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* 页底折叠展示「模糊/未公布口径待核实清单」 */}
          {!loading && hasUnmatchedVerify && (
            <Collapse
              items={[
                {
                  key: 'unmatched-verify',
                  label: (
                    <span className="tnum text-xs font-semibold text-[var(--c-amber)]">
                      待致电招办核实：模糊口径 ({result.unmatchedVague.length}) · 范围未公布 ({result.unmatchedUnavailable.length})
                    </span>
                  ),
                  children: (
                    <div className="space-y-3 text-xs">
                      <p className="text-[var(--c-fg-sub)]">
                        以下计划因简章写「相同或相近专业」、附带前置条件或暂未公布范围，未计入确定可报列表，填报前请致电高校招办确认。
                      </p>
                      <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                        {[
                          ...result.unmatchedVague.map((item) => ({ item, tag: '模糊/前置条件' as const })),
                          ...result.unmatchedUnavailable.map((item) => ({ item, tag: '范围未公布' as const })),
                        ].map(({ item, tag }) => (
                          <li key={`${tag}-${item.id}`} className="space-y-1 px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                  {item.row.school}
                                </Link>
                                <span className="text-[var(--c-muted-fg)]">/</span>
                                <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                  {item.row.major}
                                </Link>
                                <SchoolTypeTag type={item.row.type} />
                                <Tag color={tag === '模糊/前置条件' ? 'orange' : 'default'} className="m-0 text-xs">
                                  {tag}
                                </Tag>
                              </div>
                              <span className="tnum font-mono font-semibold text-[var(--c-fg)]">
                                {fmt(item.plan)} 人
                              </span>
                            </div>
                            {item.row.scope && (
                              <p className="text-[var(--c-muted-fg)]">简章原文：{item.row.scope}</p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
