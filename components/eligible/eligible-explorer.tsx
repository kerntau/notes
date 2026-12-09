'use client';

// /eligible 查可报核心工作台：
// 取消 264px 左侧固定筛选栏，释放完整版心给 4 列对齐列表；
// 筛选器两级分层：高频 4 项（公民办 / 城市 / 排序 / 分组）常驻顶部，其余 8+ 进阶条件收进「高级筛选」侧滑 Drawer。

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleItem } from '@/components/ui/collapsible';
import { Drawer } from '@/components/ui/dialog';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { Input } from '@/components/ui/input';
import { RateLegendTip } from '@/components/ui/rate-legend';
import { Segmented } from '@/components/ui/segmented';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { MATCH_META, SchoolTypeTag } from '@/components/zsb/plan-badges';
import { useI18n } from '@/lib/i18n';
import { useUrlParams } from '@/lib/use-url-params';
import { loadPlans, loadVocationalIndex } from '@/lib/zsb/data';
import { PROVINCE_BENCHMARK_2026, getRateTextClass } from '@/lib/zsb/metrics';
import {
  extractJuniorMajors,
  INITIAL_FILTERS,
  TRACKS,
  type MatchKey,
  type PlanRow,
  type QueryFilters,
  type QueryItem,
  type Track,
} from '@/lib/zsb/query';
import { useZsbPrefs } from '@/lib/zsb/store';
import { useQueryWorker } from '@/lib/zsb/use-query-worker';
import {
  groupVocationalCatalog,
  type VocationalCategoryGroup,
  type VocationalIndex,
} from '@/lib/zsb/vocational';
import { VirtualPlanList, type PlanGroupBucket } from './virtual-plan-list';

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

type ActiveChip = {
  key: string;
  label: string;
  onRemove: () => void;
};

export function EligibleExplorer() {
  const { t, fmt, isEn, trTrack, trCategory, trCity, trSchool, trMajor, trCourse } = useI18n();
  const { params, update, ready: urlReady, externalSeq } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const yearOptions = useMemo(
    () =>
      Array.from({ length: 11 }, (_, i) => ({
        value: String(2026 - i),
        label: isEn ? String(2026 - i) : `${2026 - i} 年`,
      })),
    [isEn],
  );
  const tuitionOptions = useMemo(
    () => [
      { value: '6000', label: t('≤ ¥6,000', '≤ ¥6,000') },
      { value: '15000', label: t('≤ ¥15,000', '≤ ¥15,000') },
      { value: '22000', label: t('≤ ¥22,000', '≤ ¥22,000') },
    ],
    [t],
  );
  const englishWeightOptions = useMemo(
    () => [
      { value: 'high', label: t('英语高权重 ≥45%', 'English-Heavy ≥45%') },
      { value: 'mid', label: t('均衡权重 36–44%', 'Balanced 36–44%') },
      { value: 'low', label: t('专业课主导 ≤35%', 'Major-Led ≤35%') },
    ],
    [t],
  );
  const sortOptions = useMemo(
    () => [
      { value: 'plan', label: t('按计划人数', 'By Quota') },
      { value: 'rate', label: t('按计划/报名比', 'By Ratio') },
      { value: 'score', label: t('按最低录取分', 'By Min Score') },
      { value: 'applicants', label: t('按报名人数', 'By Applicants') },
      { value: 'yoy', label: t('按扩招幅度', 'By YoY Growth') },
      { value: 'tuition', label: t('按学费从低到高', 'By Tuition') },
    ],
    [t],
  );

  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groupMode, setGroupMode] = useState<GroupMode>('major');
  const [sortMode, setSortMode] = useState<SortMode>('plan');
  const [filters, setFilters] = useState<QueryFilters>(INITIAL_FILTERS);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    loadVocationalIndex()
      .then((idx) => {
        if (!alive) return;
        setVocIndex(idx);
        setVocGroups(groupVocationalCatalog(idx.items));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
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
    } else {
      setSortMode('plan');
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlReady, prefsReady, externalSeq]);

  const year = Number(params.year) || prefs.year || 2026;
  const track = (params.track as Track) || filters.track || 'regular';
  const juniorMajor = (params.major || filters.juniorMajor || '').trim();
  const trackShort = isEn ? trTrack(track) : (TRACKS.find((tr) => tr.value === track)?.short ?? '普通');

  useEffect(() => {
    let alive = true;
    const years = year > 2016 ? [year - 1, year] : [year];
    setLoading(true);
    setError('');
    loadPlans(years)
      .then((rows) => {
        if (alive) setRaw(rows);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [year]);

  const juniorDict = useMemo(() => extractJuniorMajors(raw.filter((r) => r.year === year)), [raw, year]);

  const activeFilters = useMemo<QueryFilters>(() => ({ ...filters, juniorMajor, track }), [filters, juniorMajor, track]);
  const { result, sorted, computing } = useQueryWorker({
    rows: raw,
    year,
    track,
    juniorMajor,
    vocIndex,
    filters: activeFilters,
    sortMode,
  });

  const grouped = useMemo<PlanGroupBucket[]>(() => {
    if (groupMode === 'flat') {
      return [{ key: 'all', title: '', sub: '', href: '', items: sorted }];
    }
    const map = new Map<string, { title: string; href: string; items: QueryItem[] }>();
    for (const item of sorted) {
      const key =
        groupMode === 'major'
          ? item.row.major
          : groupMode === 'schoolType'
            ? item.row.type === '公办'
              ? t('公办院校', 'Public Universities')
              : item.row.type === '民办'
                ? t('民办院校', 'Private Universities')
                : t('其他', 'Other')
            : item.primaryCourse ?? t('专业课未公布', 'Exam Subject N/A');
      const displayTitle =
        groupMode === 'major'
          ? trMajor(item.row.major)
          : groupMode === 'course' && item.primaryCourse
            ? trCourse(item.primaryCourse)
            : key;
      const g = map.get(key) ?? {
        title: displayTitle,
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
          sub: t(`${totalSchools} 校 · 计划 ${fmt(totalSeats)} 人`, `${totalSchools} schools · ${fmt(totalSeats)} seats`),
          totalSeats,
          items: g.items,
        };
      })
      .sort((a, b) => {
        if (a.key === '专业课未公布' || a.key === 'Exam Subject N/A') return 1;
        if (b.key === '专业课未公布' || b.key === 'Exam Subject N/A') return -1;
        return b.items.length - a.items.length || b.totalSeats - a.totalSeats;
      });
  }, [sorted, groupMode, t, fmt, trMajor, trCourse]);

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

  // 收进「高级筛选」抽屉的进阶条件计数与可单点关闭的轻标签
  const advancedChips = useMemo<ActiveChip[]>(() => {
    const list: ActiveChip[] = [];
    if (juniorMajor && filters.matchLevels.length < 3) {
      const labels = filters.matchLevels.map((k) => (isEn ? MATCH_META[k].shortLabelEn : MATCH_META[k].shortLabel));
      list.push({
        key: 'match',
        label: `${t('范围', 'Match')}: ${labels.join('/')}`,
        onRemove: () => setFilters((p) => ({ ...p, matchLevels: ['yes', 'category', 'unrestricted'] })),
      });
    }
    if (filters.courseCount !== 'all') {
      list.push({
        key: 'courseCount',
        label: filters.courseCount === '1' ? t('1 门专业课', '1 Exam') : t('2 门专业课', '2 Exams'),
        onRemove: () => {
          setFilters((p) => ({ ...p, courseCount: 'all' }));
          update({ courseCount: '' });
        },
      });
    }
    if (filters.englishWeight !== 'all') {
      const opt = englishWeightOptions.find((o) => o.value === filters.englishWeight);
      list.push({
        key: 'englishWeight',
        label: opt?.label ?? filters.englishWeight,
        onRemove: () => {
          setFilters((p) => ({ ...p, englishWeight: 'all' }));
          update({ englishWeight: '' });
        },
      });
    }
    if (filters.category) {
      list.push({
        key: 'category',
        label: trCategory(filters.category),
        onRemove: () => {
          setFilters((p) => ({ ...p, category: '' }));
          update({ category: '' });
        },
      });
    }
    if (filters.maxTuition) {
      list.push({
        key: 'maxTuition',
        label: t(`学费 ≤ ¥${fmt(filters.maxTuition)}`, `Tuition ≤ ¥${fmt(filters.maxTuition)}`),
        onRemove: () => {
          setFilters((p) => ({ ...p, maxTuition: null }));
          update({ maxTuition: '' });
        },
      });
    }
    if (filters.courseQuery.trim()) {
      list.push({
        key: 'course',
        label: `${t('科目', 'Exam')}: ${trCourse(filters.courseQuery.trim())}`,
        onRemove: () => {
          setFilters((p) => ({ ...p, courseQuery: '' }));
          update({ course: '' });
        },
      });
    }
    if (filters.keyword.trim()) {
      list.push({
        key: 'keyword',
        label: `${t('关键词', 'Keyword')}: ${filters.keyword.trim()}`,
        onRemove: () => setFilters((p) => ({ ...p, keyword: '' })),
      });
    }
    if (filters.onlyStable) {
      list.push({
        key: 'onlyStable',
        label: t('仅看科目稳定', 'Stable exams'),
        onRemove: () => {
          setFilters((p) => ({ ...p, onlyStable: false }));
          update({ onlyStable: '' });
        },
      });
    }
    if (filters.excludeMath) {
      list.push({
        key: 'excludeMath',
        label: t('排除高数', 'No Adv. Math'),
        onRemove: () => {
          setFilters((p) => ({ ...p, excludeMath: false }));
          update({ excludeMath: '' });
        },
      });
    }
    if (!filters.onlyPositive) {
      list.push({
        key: 'onlyPositive',
        label: t('含 0 计划项', 'Incl. 0-quota'),
        onRemove: () => setFilters((p) => ({ ...p, onlyPositive: true })),
      });
    }
    return list;
  }, [filters, juniorMajor, isEn, t, fmt, englishWeightOptions, trCategory, trCourse, update]);

  const advancedCount = advancedChips.length;
  const hasAnyFilter =
    advancedCount > 0 || filters.schoolType !== 'all' || Boolean(filters.city) || sortMode !== 'plan';

  const diag = result.diagnostics;
  const analysisHref = useMemo(() => {
    const sp = new URLSearchParams();
    if (juniorMajor) sp.set('major', juniorMajor);
    if (track && track !== 'regular') sp.set('track', track);
    if (filters.schoolType !== 'all') sp.set('type', filters.schoolType);
    const qs = sp.toString();
    return `/analysis/${qs ? `?${qs}` : ''}`;
  }, [juniorMajor, track, filters.schoolType]);

  const hasUnmatchedVerify =
    juniorMajor.length >= 2 && (result.unmatchedVague.length > 0 || result.unmatchedUnavailable.length > 0);

  return (
    <div className="space-y-4">
      {/* 第 1 行主控区：专科专业选择 + 考生类别 + 参考年份 */}
      <JuniorMajorPicker
        value={juniorMajor}
        onCommit={applyMajor}
        vocIndex={vocIndex}
        vocGroups={vocGroups}
        extraDict={juniorDict}
        submitLabel={t('查询', 'Search')}
        extraControls={
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:contents">
            <div className="min-w-0">
              <p className="mb-1 text-xs font-semibold text-[var(--c-fg-sub)] sm:mb-1.5">{t('考生类别', 'Track')}</p>
              <div className="w-full sm:w-auto">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={applyTrack}
                  mobileBlock
                  options={TRACKS.map((tr) => ({ value: tr.value, label: isEn ? trTrack(tr.value) : tr.short }))}
                />
              </div>
            </div>
            <div className="min-w-0 sm:w-[116px] sm:shrink-0">
              <p className="mb-1 text-xs font-semibold text-[var(--c-fg-sub)] sm:mb-1.5">{t('参考年份', 'Year')}</p>
              <Select
                size="large"
                value={String(year)}
                optionList={yearOptions}
                onChange={(val) => applyYear(val ? String(val) : '2026')}
                className="w-full"
                style={{ width: '100%' }}
              />
            </div>
          </div>
        }
      />

      {error && <ErrorState message={error} />}

      {/* 第 2 行高频筛选与汇总条（取消左侧常驻 264px 侧栏，释放完整宽度） */}
      <div className="civic-card space-y-3 px-4 py-3.5 sm:px-5">
        {/* 高频条：移动端整齐 3 层网格，桌面端一行齐平 */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
          <div className="w-full sm:w-auto">
            <Segmented<QueryFilters['schoolType']>
              size="small"
              mobileBlock
              value={filters.schoolType}
              onChange={(v) => {
                setFilters((p) => ({ ...p, schoolType: v }));
                update({ type: v === 'all' ? '' : v });
              }}
              options={[
                { value: 'all', label: t(`全部 ${result.typeCounts.all}`, `All ${result.typeCounts.all}`) },
                { value: '公办', label: t(`公办 ${result.typeCounts['公办']}`, `Public ${result.typeCounts['公办']}`) },
                { value: '民办', label: t(`民办 ${result.typeCounts['民办']}`, `Private ${result.typeCounts['民办']}`) },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Select
              size="small"
              showClear
              placeholder={t('所在城市', 'City')}
              value={filters.city || undefined}
              optionList={result.cities.map((c) => ({ value: c.name, label: `${trCity(c.name)} (${c.count})` }))}
              onChange={(v) => {
                const city = v ? String(v) : '';
                setFilters((p) => ({ ...p, city }));
                update({ city });
              }}
              className="w-full sm:w-[136px] sm:shrink-0"
            />

            <Select
              size="small"
              value={sortMode}
              optionList={sortOptions}
              onChange={(v) => {
                const next = (v ? String(v) : 'plan') as SortMode;
                setSortMode(next);
                update({ sort: next === 'plan' ? '' : next });
              }}
              className="w-full sm:w-[144px] sm:shrink-0"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 lg:ml-auto lg:justify-end">
            <div className="min-w-0 flex-1 sm:flex-none">
              <Segmented<GroupMode>
                size="small"
                mobileBlock
                value={groupMode}
                onChange={setGroupMode}
                options={[
                  { value: 'major', label: t('按专业', 'Major') },
                  { value: 'schoolType', label: t('公民办', 'Type') },
                  { value: 'course', label: t('按科目', 'Exam') },
                  { value: 'flat', label: t('平铺', 'Flat') },
                ]}
              />
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                size="small"
                variant={advancedCount > 0 ? 'navy' : 'secondary'}
                icon={<SlidersHorizontal size={13} strokeWidth={1.9} aria-hidden />}
                onClick={() => setDrawerOpen(true)}
              >
                {advancedCount > 0
                  ? t(`高级筛选 (${advancedCount})`, `Filters (${advancedCount})`)
                  : t('高级筛选', 'Filters')}
              </Button>

              {hasAnyFilter && (
                <Button
                  size="small"
                  variant="ghost"
                  icon={<RotateCcw size={13} strokeWidth={1.85} aria-hidden />}
                  onClick={reset}
                >
                  {t('重置', 'Reset')}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* 已激活的高级筛选轻标签（支持单点关闭） */}
        {advancedChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5">
            {advancedChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onRemove}
                className="inline-flex cursor-pointer items-center gap-1 rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-accent)] transition-colors hover:bg-[var(--c-accent)] hover:text-white"
              >
                <span>{chip.label}</span>
                <X size={11} strokeWidth={2.2} aria-hidden />
              </button>
            ))}
          </div>
        )}

        {/* 单行高密度诊断汇总 + 高频同考科目速滤 */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[var(--c-border)] pt-2.5 text-sm">
          <div className="tnum flex flex-wrap items-center gap-x-5 gap-y-1 text-[var(--c-fg-sub)]">
            <span>
              {isEn ? (
                <>
                  <strong className="font-semibold text-[var(--c-fg)]">{sorted.length}</strong> plans ·{' '}
                  <strong className="font-semibold text-[var(--c-fg)]">{result.schools}</strong> schools ·{' '}
                  <strong className="font-semibold text-[var(--c-accent)]">{fmt(result.seats)}</strong> seats
                </>
              ) : (
                <>
                  共 <strong className="font-semibold text-[var(--c-fg)]">{sorted.length}</strong> 条 ·{' '}
                  <strong className="font-semibold text-[var(--c-fg)]">{result.schools}</strong> 校 ·{' '}
                  <strong className="font-semibold text-[var(--c-accent)]">{fmt(result.seats)}</strong> 人
                </>
              )}
            </span>

            {!loading && sorted.length > 0 && (
              <>
                <span className="hidden h-3.5 w-px bg-[var(--c-border-strong)] sm:inline-block" aria-hidden />
                <span>
                  <span className="text-[var(--c-muted-fg)]">{t('公办席位 ', 'Public ')}</span>
                  <strong className="font-semibold text-[var(--c-fg)]">
                    {diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}
                  </strong>
                  <span className="ml-1 text-xs text-[var(--c-muted-fg)]">
                    {t(`(全省 ${PROVINCE_BENCHMARK_2026.publicSharePct}%)`, `(Avg ${PROVINCE_BENCHMARK_2026.publicSharePct}%)`)}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1">
                  <span className="text-[var(--c-muted-fg)]">{t('计划/报名比 ', 'Ratio ')}</span>
                  <strong className={cn('font-semibold', getRateTextClass(diag.weightedRatePct))}>
                    {diag.weightedRatePct != null ? `${diag.weightedRatePct}%` : '—'}
                  </strong>
                  <span className="text-xs text-[var(--c-muted-fg)]">
                    ({t('公 ', 'Pub ')}
                    <span className={cn('font-medium', getRateTextClass(diag.publicWeightedRatePct))}>
                      {diag.publicWeightedRatePct != null ? `${diag.publicWeightedRatePct}%` : '—'}
                    </span>
                    {' / '}
                    {t('民 ', 'Pri ')}
                    <span className={cn('font-medium', getRateTextClass(diag.privateWeightedRatePct))}>
                      {diag.privateWeightedRatePct != null ? `${diag.privateWeightedRatePct}%` : '—'}
                    </span>
                    )
                  </span>
                  <RateLegendTip />
                </span>
              </>
            )}
          </div>

          <ActionLink href={analysisHref} className="shrink-0 text-sm font-semibold">
            {t('深度择校分析', 'Strategy Analysis')}
          </ActionLink>
        </div>

        {/* 高频同考专业课轻行（单点即滤） */}
        {!loading && sorted.length > 0 && diag.topCourses.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5 text-xs">
            <span className="shrink-0 text-[var(--c-muted-fg)]">{t('同考高频课：', 'Common exams:')}</span>
            {diag.topCourses.map((c) => {
              const active = filters.courseQuery.trim() === c.course;
              return (
                <button
                  key={c.course}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    const next = active ? '' : c.course;
                    setFilters((p) => ({ ...p, courseQuery: next }));
                    update({ course: next });
                  }}
                  className={cn(
                    'tnum inline-flex h-7 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-sm border px-2 font-medium transition-colors',
                    active
                      ? 'border-[var(--c-navy)] bg-[var(--c-navy)] text-white dark:border-[var(--c-accent)] dark:bg-[var(--c-accent)]'
                      : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]',
                  )}
                >
                  {trCourse(c.course)} · {isEn ? `${c.schools}` : `${c.schools}校`}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 主列表区（完整版心宽度） */}
      {loading || (computing && sorted.length === 0) ? (
        <div className="civic-card p-5">
          <Skeleton rows={6} />
        </div>
      ) : sorted.length === 0 ? (
        <EmptyState
          title={t('没有符合条件的招生计划', 'No matching enrollment plans')}
          description={t(
            '仅展示简章明确覆盖（含大类与不限专业）的计划。可放宽筛选条件，或按 19 大类目录选择标准名称。',
            'Only showing explicitly eligible plans (direct, category, and open-major). Try loosening filters or picking a standard MOE major.',
          )}
          action={
            <Button variant="secondary" onClick={reset}>
              {t('重置筛选', 'Reset Filters')}
            </Button>
          }
        />
      ) : (
        <VirtualPlanList
          groups={grouped}
          groupMode={groupMode}
          year={year}
          track={track}
          trackShort={trackShort}
        />
      )}

      {/* 页底折叠展示「模糊/未公布口径待核实清单」 */}
      {!loading && hasUnmatchedVerify && (
        <div className="civic-card overflow-hidden">
          <CollapsibleItem
            variant="card"
            header={
              <span className="tnum text-sm font-semibold text-[var(--c-amber)]">
                {t(
                  `待致电招办核实：模糊口径 (${result.unmatchedVague.length})，范围未公布 (${result.unmatchedUnavailable.length})`,
                  `Verify with Admissions Office: Ambiguous (${result.unmatchedVague.length}), Unspecified (${result.unmatchedUnavailable.length})`,
                )}
              </span>
            }
          >
            <div className="space-y-3 text-sm">
              <p className="text-[var(--c-fg-sub)]">
                {t(
                  '以下计划因简章写「相同或相近专业」、附带前置条件或暂未公布范围，未计入确定可报列表，填报前请致电高校招办确认。',
                  'These programs use vague wording (e.g., "related majors"), extra prerequisites, or unpublished eligibility and are excluded from confirmed matches—confirm directly with the university.',
                )}
              </p>
              <ul className="divide-y divide-[var(--c-border)] overflow-hidden rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                {[
                  ...result.unmatchedVague.map((item) => ({ item, isVague: true })),
                  ...result.unmatchedUnavailable.map((item) => ({ item, isVague: false })),
                ].map(({ item, isVague }) => (
                  <li key={`${isVague ? 'v' : 'u'}-${item.id}`} className="space-y-1 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/schools/${item.row.schoolId}`} className="font-semibold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                          {trSchool(item.row.school)}
                        </Link>
                        <span className="text-[var(--c-muted-fg)]">/</span>
                        <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                          {trMajor(item.row.major)}
                        </Link>
                        <SchoolTypeTag type={item.row.type} />
                        <span
                          className={cn(
                            'inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium leading-4',
                            isVague
                              ? 'bg-[var(--c-amber-soft)] text-[var(--c-amber)]'
                              : 'bg-[var(--c-surface)] text-[var(--c-muted-fg)]',
                          )}
                        >
                          {isVague ? t('模糊/前置条件', 'Ambiguous') : t('范围未公布', 'Unspecified')}
                        </span>
                      </div>
                      <span className="tnum font-semibold text-[var(--c-fg)]">
                        {t(`${fmt(item.plan)} 人`, fmt(item.plan))}
                      </span>
                    </div>
                    {item.row.scope && (
                      <p className="text-xs text-[var(--c-muted-fg)]">
                        {t('简章原文：', 'Charter text: ')}
                        {item.row.scope}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </CollapsibleItem>
        </div>
      )}

      {/* 高级筛选侧滑抽屉（收纳 8+ 进阶条件） */}
      <Drawer
        title={t('高级筛选', 'Advanced Filters')}
        placement="right"
        width="min(360px, 90vw)"
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        footer={
          <div className="grid grid-cols-2 gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button variant="secondary" block onClick={reset}>
              {t('重置全部', 'Reset All')}
            </Button>
            <Button variant="navy" block onClick={() => setDrawerOpen(false)}>
              {t(`查看 ${sorted.length} 条`, `Show ${sorted.length}`)}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {juniorMajor && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
                {t('确定可报范围', 'Match Level')}
              </p>
              <div className="space-y-1">
                {(['yes', 'category', 'unrestricted'] as const).map((k) => {
                  const active = filters.matchLevels.includes(k);
                  const meta = MATCH_META[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleMatch(k)}
                      aria-pressed={active}
                      className={cn(
                        'flex min-h-[34px] w-full cursor-pointer items-center justify-between rounded-md border px-2.5 py-1.5 text-sm transition-colors',
                        active
                          ? 'border-[var(--c-border-strong)] bg-[var(--c-surface)] font-medium text-[var(--c-fg)]'
                          : 'border-transparent text-[var(--c-muted-fg)] hover:bg-[var(--c-bg)] hover:text-[var(--c-fg-sub)]',
                      )}
                    >
                      <span className="truncate">{isEn ? meta.labelEn : meta.label}</span>
                      <span className={cn('tnum shrink-0 text-xs', active ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>
                        {result.matchCounts[k]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('专业课门数', 'Major Exam Count')}
            </p>
            <Segmented<QueryFilters['courseCount']>
              block
              size="small"
              value={filters.courseCount}
              onChange={(v) => {
                setFilters((p) => ({ ...p, courseCount: v }));
                update({ courseCount: v === 'all' ? '' : v });
              }}
              options={[
                { value: 'all', label: t('不限', 'Any') },
                { value: '1', label: t('1 门', '1 Exam') },
                { value: '2', label: t('2 门', '2 Exams') },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('英语分值权重', 'English Score Weight')}
            </p>
            <Select
              showClear
              placeholder={t('不限英语权重', 'Any weight')}
              value={filters.englishWeight === 'all' ? undefined : filters.englishWeight}
              optionList={englishWeightOptions}
              onChange={(v) => {
                const ew = (v ? String(v) : 'all') as QueryFilters['englishWeight'];
                setFilters((p) => ({ ...p, englishWeight: ew }));
                update({ englishWeight: ew === 'all' ? '' : ew });
              }}
              className="w-full"
              style={{ width: '100%' }}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('学科门类', 'Discipline')}
            </p>
            <Select
              showClear
              placeholder={t('全部门类', 'All Disciplines')}
              value={filters.category || undefined}
              optionList={result.categories.map((c) => ({ value: c.name, label: `${trCategory(c.name)} (${c.count})` }))}
              onChange={(v) => {
                const category = v ? String(v) : '';
                setFilters((p) => ({ ...p, category }));
                update({ category });
              }}
              className="w-full"
              style={{ width: '100%' }}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('学费上限', 'Max Tuition')}
            </p>
            <Select
              showClear
              placeholder={t('不限学费', 'Any Tuition')}
              value={filters.maxTuition ? String(filters.maxTuition) : undefined}
              optionList={tuitionOptions}
              onChange={(v) => {
                const str = v ? String(v) : '';
                setFilters((p) => ({ ...p, maxTuition: str ? Number(str) : null }));
                update({ maxTuition: str });
              }}
              className="w-full"
              style={{ width: '100%' }}
            />
            <p className="text-xs leading-5 text-[var(--c-muted-fg)]">
              {t('≥ ¥6,000 自动保留公办本科标准学费计划', '≥ ¥6,000 automatically retains public universities')}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('专业课关键词', 'Exam Subject Keyword')}
            </p>
            <Input
              showClear
              placeholder={t('如：管理学、护理、C语言', 'e.g., 管理学, 护理, C语言')}
              value={filters.courseQuery}
              onChange={(courseQuery) => {
                setFilters((p) => ({ ...p, courseQuery }));
                update({ course: courseQuery.trim() });
              }}
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">
              {t('校名或本科专业', 'School or Major Keyword')}
            </p>
            <Input
              showClear
              placeholder={t('关键词过滤', 'Filter by keyword')}
              value={filters.keyword}
              onChange={(keyword) => setFilters((p) => ({ ...p, keyword }))}
            />
          </div>

          <div className="flex flex-col gap-2.5 border-t border-[var(--c-border)] pt-3">
            <Checkbox
              checked={filters.onlyStable}
              onChange={(checked) => {
                setFilters((p) => ({ ...p, onlyStable: checked }));
                update({ onlyStable: checked ? '1' : '' });
              }}
            >
              <span className="text-sm">{t('仅看科目稳定（2–3年未变）', 'Stable exams only (2–3 yrs)')}</span>
            </Checkbox>
            <Checkbox
              checked={filters.excludeMath}
              onChange={(checked) => {
                setFilters((p) => ({ ...p, excludeMath: checked }));
                update({ excludeMath: checked ? '1' : '' });
              }}
            >
              <span className="text-sm">{t('排除考高数', 'Exclude Advanced Math')}</span>
            </Checkbox>
            <Checkbox
              checked={filters.onlyPositive}
              onChange={(checked) => setFilters((p) => ({ ...p, onlyPositive: checked }))}
            >
              <span className="text-sm">{t(`仅看${trackShort}有计划`, `Only ${trackShort} with quota > 0`)}</span>
            </Checkbox>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
