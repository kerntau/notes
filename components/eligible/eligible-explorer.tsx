'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  AutoComplete,
  Badge,
  Button,
  Card,
  Cascader,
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
import { ExternalLink, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { loadPlans, loadVocationalCatalog, loadVocationalIndex } from '@/lib/zsb/data';
import {
  groupVocationalCatalog,
  resolveJuniorMajor,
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
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { cn } from '@/components/ui/cn';

const YEARS = Array.from({ length: 11 }, (_, i) => ({ value: String(2026 - i), label: `${2026 - i} 年` }));
const TUITION = [
  { value: '6000', label: '≤ 6,000 元' },
  { value: '15000', label: '≤ 15,000 元' },
  { value: '22000', label: '≤ 22,000 元' },
];
const SORTS = [
  { value: 'plan', label: '按计划人数' },
  { value: 'rate', label: '按计划/报名比（从高到低）' },
  { value: 'score', label: '按最低录取分（从低到高）' },
  { value: 'applicants', label: '按报名人数' },
  { value: 'yoy', label: '按扩招幅度' },
  { value: 'tuition', label: '按学费从低到高' },
];
const HOT = ['护理', '计算机应用技术', '学前教育', '会计', '电子商务', '机电一体化技术'];

type GroupMode = 'major' | 'schoolType' | 'course' | 'flat';
type SortMode = 'plan' | 'yoy' | 'rate' | 'score' | 'applicants' | 'tuition';

const URL_DEFAULTS = { major: '', year: '2026', track: '', type: '', city: '', category: '' };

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

const MATCH_META: Record<MatchKey, { label: string; color: string }> = {
  yes: { label: '专业明确可报', color: 'green' },
  category: { label: '所属大类覆盖', color: 'purple' },
  unrestricted: { label: '不限专业', color: 'blue' },
};

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

function Row({
  item,
  year,
  track,
  trackShort,
  showMajor,
}: {
  item: QueryItem;
  year: number;
  track: Track;
  trackShort: string;
  showMajor: boolean;
}) {
  const { row } = item;
  const course = item.courses.length ? item.courses.join(' + ') : '科目未公布';
  const matchInfo = item.match && item.match !== 'no' ? MATCH_META[item.match] : null;
  const hasDetails = Boolean(row.scope || row.examBooks || row.examLine || row.examQuestionLimit || row.note || row.scoreNote);

  return (
    <li className="px-4 py-4 transition-colors duration-150 hover:bg-[var(--c-accent-soft)]/35 sm:px-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Link href={`/schools/${row.schoolId}`} className="mt-0.5 shrink-0">
            <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
          </Link>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/schools/${row.schoolId}`}
                className="text-base font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
              >
                {row.school}
              </Link>
              {showMajor && (
                <>
                  <span className="text-xs text-[var(--c-muted-fg)]">/</span>
                  <Link
                    href={`/majors/${row.majorId}`}
                    className="text-base font-semibold text-[var(--c-fg-sub)] transition-colors hover:text-[var(--c-accent)]"
                  >
                    {row.major}
                  </Link>
                </>
              )}
              {row.type && (
                <Tag color={row.type === '公办' ? 'green' : 'default'} className="m-0 text-xs">
                  {row.type}
                </Tag>
              )}
              {matchInfo && (
                <Tag color={matchInfo.color} className="m-0 text-xs">
                  {matchInfo.label}{item.matchReason ? ` · ${item.matchReason}` : ''}
                </Tag>
              )}
              {row.majorCategory && (
                <span className="text-xs text-[var(--c-muted-fg)]">{row.majorCategory}</span>
              )}
            </div>

            <div className="tnum flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--c-fg-sub)]">
              <Tag color="blue" className="m-0 text-xs">
                {row.examPublicCourse ? '英语 + ' : ''}
                {course}
                {row.examTotalScoreNum ? ` · ${row.examTotalScoreNum}分` : ''}
              </Tag>
              {row.location && <span className="text-[var(--c-muted-fg)]">{row.location}</span>}
              <span className="text-[var(--c-muted-fg)]">
                {row.tuitionNum ? `¥${row.tuitionNum.toLocaleString('zh-CN')}/年` : (row.tuition || '按本科标准')}
              </span>
              {item.yoyPct !== null && (
                <span
                  className={cn(
                    'font-semibold',
                    item.yoyPct > 0 ? 'text-[var(--c-emerald)]' : item.yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                  )}
                >
                  同比 {item.yoyPct > 0 ? `+${item.yoyPct}%` : `${item.yoyPct}%`}
                </span>
              )}
              {row.minScoreNum != null && (
                <Tag color="green" className="m-0 text-xs font-semibold">
                  最低 {row.minScoreNum} 分{row.minEnglishNum != null ? `（末位英语 ${row.minEnglishNum}）` : ''}
                </Tag>
              )}
              {row.specialMinScoreNum != null && (
                <Tag color="orange" className="m-0 text-xs">
                  专项 {row.specialMinScoreNum} 分
                </Tag>
              )}
            </div>

            <PlanHistoryStrip
              history={row.history}
              activeYear={year}
              mode={track === 'regular' ? 'regular' : 'total'}
              maxRecent={5}
            />

            {hasDetails && (
              <Collapse
                ghost
                size="small"
                destroyOnHidden
                className="[&_.ant-collapse-header]:!px-0 [&_.ant-collapse-header]:!py-0.5 [&_.ant-collapse-content-box]:!px-0 [&_.ant-collapse-content-box]:!pt-1.5 [&_.ant-collapse-content-box]:!pb-0"
                items={[
                  {
                    key: 'detail',
                    label: (
                      <span className="block truncate text-xs text-[var(--c-fg-sub)]">
                        <span className="font-medium">报考范围、教材与分数线</span>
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
                            <strong className="font-semibold text-[var(--c-fg)]">录取与单科线：</strong>{row.examLine}
                          </p>
                        )}
                        {row.examQuestionLimit && (
                          <p className="text-[var(--c-amber)]">
                            <strong className="font-semibold">题型要求：</strong>{row.examQuestionLimit}
                          </p>
                        )}
                        {row.note && (
                          <p className="text-[var(--c-muted-fg)]">
                            <strong className="font-semibold text-[var(--c-fg-sub)]">备注：</strong>{row.note}
                          </p>
                        )}
                        {row.scoreNote && (
                          <p className="text-[var(--c-fg-sub)]">
                            <strong className="font-semibold text-[var(--c-fg)]">分数线与控线说明：</strong>{row.scoreNote}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 pt-1">
                          <span className="tnum text-[var(--c-muted-fg)]">
                            {year} 分项：普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)} · 技能 {fmt(row.planSkillNum)}
                          </span>
                          {row.sourceUrl && (
                            <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
                              简章来源 <ExternalLink size={11} aria-hidden />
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
          plan={item.plan}
          planLabel={`${trackShort}计划`}
          applicants={row.applicantsNum}
          ratePct={row.planRatePct}
          subText={`${trackShort}计划${item.prevPlan !== null ? ` · 上年 ${item.prevPlan.toLocaleString('zh-CN')}` : ''}`}
        />
      </div>
    </li>
  );
}

export function EligibleExplorer() {
  const { params, update } = useUrlParams(URL_DEFAULTS);
  const { ready, prefs, setPrefs } = useZsbPrefs();

  const [input, setInput] = useState('');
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
    if (!ready) return;
    const major = params.major || prefs.juniorMajor;
    const track = (params.track as Track) || prefs.track || 'regular';
    const schoolType = (params.type as QueryFilters['schoolType']) || 'all';
    const city = params.city || '';
    const category = params.category || '';
    setInput(major);
    setFilters((prev) => ({ ...prev, juniorMajor: major, track, schoolType, city, category }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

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

  const autoOptions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    const seen = new Set<string>();
    const out: { value: string; label: React.ReactNode }[] = [];
    if (vocIndex) {
      for (const it of vocIndex.items) {
        const aliasHit = (it.aliases ?? []).find((a) => a.toLowerCase().includes(q));
        if (it.name.toLowerCase().includes(q) || it.code.toLowerCase().startsWith(q) || aliasHit) {
          if (seen.has(it.name)) continue;
          seen.add(it.name);
          out.push({
            value: it.name,
            label: (
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-[var(--c-fg)]">{it.name}</span>
                <span className="tnum text-xs text-[var(--c-muted-fg)]">
                  {it.code} · {it.majorClass}{aliasHit ? ` · 原「${aliasHit}」` : ''}
                </span>
              </div>
            ),
          });
          if (out.length >= 8) break;
        }
      }
    }
    for (const i of juniorDict) {
      if (out.length >= 10) break;
      if (seen.has(i.name) || !i.name.toLowerCase().includes(q)) continue;
      seen.add(i.name);
      out.push({
        value: i.name,
        label: (
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-[var(--c-fg)]">{i.name}</span>
            <span className="tnum text-xs text-[var(--c-muted-fg)]">简章原文 {i.count} 处</span>
          </div>
        ),
      });
    }
    return out;
  }, [juniorDict, input, vocIndex]);

  // 教育部 19 大类 -> 专业类 -> 811 个专科专业 三层级联数据
  const cascaderOptions = useMemo(
    () =>
      vocGroups.map((g) => ({
        value: g.categoryCode,
        label: `${g.categoryCode} ${g.category}（${g.count}）`,
        children: g.classes.map((cls) => ({
          value: cls.classCode,
          label: `${cls.classCode} ${cls.majorClass}`,
          children: cls.majors.map((m) => ({
            value: m.name,
            label: `${m.code} ${m.name}`,
          })),
        })),
      })),
    [vocGroups],
  );

  const resolved = useMemo(
    () => (juniorMajor.length >= 2 ? resolveJuniorMajor(juniorMajor, vocIndex) : null),
    [juniorMajor, vocIndex],
  );

  const cascaderValue = useMemo(() => {
    if (!resolved?.isStandard || !resolved.categoryCode || !resolved.classCode) return undefined;
    return [resolved.categoryCode, resolved.classCode, resolved.name];
  }, [resolved]);

  const allItems = useMemo(
    () => buildItems(raw, year, track, juniorMajor, vocIndex),
    [raw, year, track, juniorMajor, vocIndex],
  );
  const activeFilters = useMemo<QueryFilters>(() => ({ ...filters, juniorMajor, track }), [filters, juniorMajor, track]);
  const result = useMemo(() => runQuery(allItems, activeFilters), [allItems, activeFilters]);
  const sorted = useMemo(() => sortList(result.list, sortMode), [result.list, sortMode]);

  // 筛选、排序或分组变化时回到第 1 页，避免一次挂载 700+ 行导致主线程卡顿
  useEffect(() => {
    setPage(1);
  }, [activeFilters, sortMode, groupMode, year]);

  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  const grouped = useMemo(() => {
    if (groupMode === 'flat') return [{ key: 'all', title: '', sub: '', href: '', items: pageItems }];
    const map = new Map<string, { title: string; href: string; items: QueryItem[] }>();
    for (const item of pageItems) {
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
        const seats = g.items.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
        const schools = new Set(g.items.map((i) => i.row.schoolId)).size;
        return { key, title: g.title, href: g.href, sub: `${schools} 校 · ${seats.toLocaleString('zh-CN')} 人`, items: g.items };
      })
      .sort((a, b) => {
        if (a.key === '专业课未公布') return 1;
        if (b.key === '专业课未公布') return -1;
        return b.items.length - a.items.length;
      });
  }, [pageItems, groupMode]);

  const applyMajor = (val: string) => {
    const cleaned = val.trim();
    setInput(cleaned);
    setFilters((p) => ({ ...p, juniorMajor: cleaned }));
    setPrefs({ juniorMajor: cleaned });
    update({ major: cleaned });
  };
  const applyTrack = (next: Track) => {
    setFilters((p) => ({ ...p, track: next }));
    setPrefs({ track: next });
    update({ track: next });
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
    update({ type: '', city: '', category: '' });
  };
  const activeFilterCount =
    (filters.schoolType !== 'all' ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.city ? 1 : 0) +
    (filters.maxTuition ? 1 : 0) +
    (filters.courseQuery.trim() ? 1 : 0) +
    (filters.keyword.trim() ? 1 : 0) +
    (filters.excludeMath ? 1 : 0) +
    (juniorMajor && filters.matchLevels.length < 3 ? 1 : 0);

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
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">学费上限</p>
        <Select
          allowClear
          placeholder="不限学费"
          value={filters.maxTuition ? String(filters.maxTuition) : undefined}
          options={TUITION}
          onChange={(v) => setFilters((p) => ({ ...p, maxTuition: v ? Number(v) : null }))}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">专业课关键词</p>
        <Input
          allowClear
          placeholder="如：管理学、护理、C语言"
          value={filters.courseQuery}
          onChange={(e) => setFilters((p) => ({ ...p, courseQuery: e.target.value }))}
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
          checked={filters.excludeMath}
          onChange={(e) => setFilters((p) => ({ ...p, excludeMath: e.target.checked }))}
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

  return (
    <div className="space-y-5">
      <Card>
        <div className="space-y-3.5">
          <form
            className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_108px_auto]"
            onSubmit={(e) => { e.preventDefault(); applyMajor(input); }}
          >
            <div>
              <label htmlFor="zsb-major-q" className="mb-1.5 block text-xs font-semibold text-[var(--c-fg-sub)]">
                专科专业（支持输入检索，或下方按 19 大类级联选择）
              </label>
              <AutoComplete
                value={input}
                options={autoOptions}
                onChange={(v) => setInput(v)}
                onSelect={(v) => applyMajor(String(v))}
                className="w-full"
              >
                <Input
                  id="zsb-major-q"
                  size="large"
                  allowClear
                  prefix={<Search size={15} strokeWidth={1.8} className="text-[var(--c-muted-fg)]" aria-hidden />}
                  placeholder="输入专科专业，如：护理、信息安全技术应用"
                />
              </AutoComplete>
            </div>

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

            <div>
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">参考年份</p>
              <Select size="large" value={String(year)} options={YEARS} onChange={applyYear} className="w-full" />
            </div>

            <Button type="primary" size="large" htmlType="submit" className="w-full md:w-auto">
              查询
            </Button>
          </form>

          {/* 教育部 19 大类三级级联选择器 + 常用专科 */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--c-border)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--c-muted-fg)]">常用专科：</span>
              {HOT.map((name) => (
                <Tag.CheckableTag
                  key={name}
                  checked={juniorMajor === name}
                  onChange={() => applyMajor(juniorMajor === name ? '' : name)}
                  className="m-0 border border-[var(--c-border)]"
                >
                  {name}
                </Tag.CheckableTag>
              ))}
              {juniorMajor && (
                <Button type="link" size="small" onClick={() => applyMajor('')} className="px-1 text-xs">
                  清空并看全部
                </Button>
              )}
            </div>

            {cascaderOptions.length > 0 && (
              <Cascader
                value={cascaderValue}
                options={cascaderOptions}
                showSearch={{
                  filter: (inputValue, path) =>
                    path.some((option) => String(option.label ?? '').toLowerCase().includes(inputValue.toLowerCase())),
                }}
                placeholder="按 19 大类级联选专科（811 个）"
                onChange={(val) => {
                  const chosen = val?.[val.length - 1];
                  if (chosen) applyMajor(String(chosen));
                  else applyMajor('');
                }}
                className="w-full sm:w-[280px]"
              />
            )}
          </div>

          {resolved?.isStandard && (
            <Alert
              type="success"
              showIcon
              title={
                <span className="text-xs">
                  已识别教育部标准专科专业：<strong>{resolved.code} {resolved.name}</strong> · 专业类 <strong>{resolved.classCode} {resolved.majorClass}</strong> · 大类 <strong>{resolved.categoryCode} {resolved.category}</strong>
                  {resolved.aliases.length > 0 ? ` · 含旧称：${resolved.aliases.join('、')}` : ''}
                </span>
              }
            />
          )}
          {juniorMajor.length >= 2 && vocIndex && resolved && !resolved.isStandard && (
            <Alert
              type="warning"
              showIcon
              title={
                <span className="text-xs">
                  「{juniorMajor}」不在教育部 2021 高职专业目录中，当前只按简章原文精确匹配，不会识别所属大类。建议使用右侧「按 19 大类级联选专科」选择标准名称。
                </span>
              }
            />
          )}
        </div>
      </Card>

      {error && <ErrorState title="数据加载失败" message={error} />}

      {/* 移动端筛选 Drawer 触发条 */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Badge count={activeFilterCount} size="small">
          <Button icon={<SlidersHorizontal size={14} />} onClick={() => setDrawerOpen(true)}>
            条件筛选
          </Button>
        </Badge>
        {activeFilterCount > 0 && (
          <Button type="link" size="small" icon={<RotateCcw size={12} />} onClick={reset}>
            重置筛选
          </Button>
        )}
      </div>

      <Drawer
        title="条件筛选"
        placement="left"
        size={300}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          <Button type="link" size="small" onClick={reset}>
            重置
          </Button>
        }
      >
        {filterPanel}
      </Drawer>

      <div className="grid items-start gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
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
          <Card size="small">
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
                  onChange={(v) => setSortMode((v as SortMode) || 'plan')}
                  className="w-full shrink-0 sm:w-[176px]"
                />
              </div>
            </div>
          </Card>

          {loading ? (
            <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>
          ) : sorted.length === 0 ? (
            <EmptyState
              title="没有符合条件的招生计划"
              description="仅展示简章明确列出该专科专业（含官方旧称）、明确写出其所属专业类 / 大类，或不限专业的计划。可放宽城市、学费条件，或从 19 大类级联菜单选择标准名称。"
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
                      <Row
                        key={item.id}
                        item={item}
                        year={year}
                        track={track}
                        trackShort={trackShort}
                        showMajor={groupMode !== 'major'}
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
        </div>
      </div>
    </div>
  );
}
