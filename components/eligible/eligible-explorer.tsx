'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Checkbox,
  Collapse,
  Divider,
  Input,
  Select,
  SideSheet,
  Skeleton,
} from '@douyinfe/semi-ui';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
import { Segmented } from '@/components/ui/segmented';
import { useI18n } from '@/lib/i18n';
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
  extractJuniorMajors,
  INITIAL_FILTERS,
  TRACKS,
  type MatchKey,
  type PlanRow,
  type QueryFilters,
  type QueryItem,
  type Track,
} from '@/lib/zsb/query';
import { useQueryWorker } from '@/lib/zsb/use-query-worker';
import { useZsbPrefs } from '@/lib/zsb/store';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';
import { cn } from '@/components/ui/cn';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { MATCH_META, SchoolTypeTag } from '@/components/zsb/plan-badges';
import { PromoContextBanner, isCLanguageCourse } from '@/components/promo-modal';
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

export function EligibleExplorer() {
  const { t, fmt, isEn, trTrack, trCategory, trCity, trSchool, trMajor, trCourse } = useI18n();
  const { params, update, ready: urlReady } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const yearOptions = useMemo(
    () => Array.from({ length: 11 }, (_, i) => ({ value: String(2026 - i), label: isEn ? String(2026 - i) : `${2026 - i} 年` })),
    [isEn],
  );
  const tuitionOptions = useMemo(
    () => [
      { value: '6000', label: t('≤ 6,000 元（含公办标准）', '≤ ¥6,000 (incl. Public)') },
      { value: '15000', label: t('≤ 15,000 元', '≤ ¥15,000') },
      { value: '22000', label: t('≤ 22,000 元', '≤ ¥22,000') },
    ],
    [t],
  );
  const englishWeightOptions = useMemo(
    () => [
      { value: 'high', label: t('高英语权重（≥45% · 200–220分）', 'English-Heavy (≥45% · 200–220)') },
      { value: 'mid', label: t('均衡权重（36–44% · 250分）', 'Balanced (36–44% · 250)') },
      { value: 'low', label: t('专业课主导（≤35% · 300–400分）', 'Major-Led (≤35% · 300–400)') },
    ],
    [t],
  );
  const sortOptions = useMemo(
    () => [
      { value: 'plan', label: t('按计划人数', 'By Quota') },
      { value: 'rate', label: t('按计划/报名比（从高到低）', 'Ratio (High → Low)') },
      { value: 'score', label: t('按最低录取分（从低到高）', 'Min Score (Low → High)') },
      { value: 'applicants', label: t('按报名人数', 'By Applicants') },
      { value: 'yoy', label: t('按扩招幅度', 'By YoY Growth') },
      { value: 'tuition', label: t('按学费从低到高', 'Tuition (Low → High)') },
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
  const trackShort = isEn ? trTrack(track) : (TRACKS.find((tr) => tr.value === track)?.short ?? '普通');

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

  // 完整分组供虚拟滚动直接一滑到底渲染，不再强制截断分页
  const grouped = useMemo<PlanGroupBucket[]>(() => {
    if (groupMode === 'flat') {
      return [{ key: 'all', title: '', sub: '', href: '', items: sorted }];
    }
    const map = new Map<string, { title: string; href: string; items: QueryItem[] }>();
    for (const item of sorted) {
      const key =
        groupMode === 'major' ? item.row.major
          : groupMode === 'schoolType'
            ? (item.row.type === '公办' ? t('公办院校', 'Public Universities') : item.row.type === '民办' ? t('民办院校', 'Private Universities') : t('其他', 'Other'))
            : (item.primaryCourse ?? t('专业课未公布', 'Exam Subject N/A'));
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
          sub: t(`${totalSchools} 校，计划 ${fmt(totalSeats)} 人`, `${totalSchools} schools, ${fmt(totalSeats)} seats`),
          totalSeats,
          items: g.items,
        };
      })
      .sort((a, b) => {
        if (a.key === '专业课未公布' || a.key === 'Exam Subject N/A') return 1;
        if (b.key === '专业课未公布' || b.key === 'Exam Subject N/A') return -1;
        return b.items.length - a.items.length || b.totalSeats - a.totalSeats;
      });
  }, [sorted, groupMode, t, fmt]);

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
  const cLangSchoolCount = useMemo(() => {
    const ids = new Set<string>();
    for (const item of sorted) {
      if (item.courses.some((c) => isCLanguageCourse(c))) {
        ids.add(item.row.schoolId);
      }
    }
    return ids.size;
  }, [sorted]);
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
        <div className="space-y-1">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('确定可报范围', 'Match Level')}</p>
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
                  'flex min-h-[34px] w-full cursor-pointer items-center justify-between rounded-sm border px-2.5 py-1.5 text-sm transition-colors',
                  active
                    ? 'border-[var(--c-border-strong)] bg-[var(--c-surface)] font-medium text-[var(--c-fg)]'
                    : 'border-transparent text-[var(--c-muted-fg)] hover:bg-[var(--c-bg)] hover:text-[var(--c-fg-sub)]',
                )}
              >
                <span className="inline-flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className={cn(
                      'inline-block h-2 w-2 shrink-0 rounded-full transition-opacity',
                      active ? meta.dotClass : 'bg-[var(--c-border-strong)] opacity-50',
                    )}
                  />
                  <span className="truncate">{isEn ? meta.labelEn : meta.label}</span>
                </span>
                <span className={cn('tnum shrink-0 text-xs', active ? 'font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)]')}>
                  {result.matchCounts[k]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-1">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('办学性质', 'School Type')}</p>
        {([
          ['all', t('全部院校', 'All Schools')],
          ['公办', t('公办本科', 'Public')],
          ['民办', t('民办本科', 'Private')],
        ] as const).map(([k, label]) => {
          const active = filters.schoolType === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => { setFilters((p) => ({ ...p, schoolType: k })); update({ type: k === 'all' ? '' : k }); }}
              aria-pressed={active}
              className={cn(
                'flex min-h-[34px] w-full cursor-pointer items-center justify-between rounded-sm border-l-2 px-2.5 py-1.5 text-sm transition-colors',
                active
                  ? 'border-[var(--c-accent)] bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                  : 'border-transparent text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)]',
              )}
            >
              <span>{label}</span>
              <span className="tnum text-xs">{result.typeCounts[k]}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('专业课门数', 'Major Exam Count')}</p>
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

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('英语分值权重', 'English Score Weight')}</p>
        <Select
          showClear
          placeholder={t('不限英语权重', 'Any English weight')}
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

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('学科门类', 'Discipline')}</p>
        <Select
          showClear
          placeholder={t('全部门类', 'All Disciplines')}
          value={filters.category || undefined}
          optionList={result.categories.map((c) => ({ value: c.name, label: `${trCategory(c.name)} (${c.count})` }))}
          onChange={(v) => { const category = v ? String(v) : ''; setFilters((p) => ({ ...p, category })); update({ category }); }}
          className="w-full"
          style={{ width: '100%' }}
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('所在城市', 'City')}</p>
        <Select
          showClear
          placeholder={t('全部城市', 'All Cities')}
          value={filters.city || undefined}
          optionList={result.cities.map((c) => ({ value: c.name, label: `${trCity(c.name)} (${c.count})` }))}
          onChange={(v) => { const city = v ? String(v) : ''; setFilters((p) => ({ ...p, city })); update({ city }); }}
          className="w-full"
          style={{ width: '100%' }}
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('学费上限（含公办标准）', 'Max Tuition')}</p>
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
          {t('≥6,000 元自动保留公办本科标准', '≥¥6,000 automatically keeps public universities')}
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('专业课关键词', 'Exam Subject Keyword')}</p>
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

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--c-muted-fg)]">{t('校名或本科专业', 'School or Major Keyword')}</p>
        <Input
          showClear
          placeholder={t('关键词过滤', 'Filter by keyword')}
          value={filters.keyword}
          onChange={(keyword) => setFilters((p) => ({ ...p, keyword }))}
        />
      </div>

      <Divider className="my-2" />

      <div className="flex flex-col gap-2.5">
        <Checkbox
          checked={filters.onlyStable}
          onChange={(e) => {
            const checked = Boolean(e.target.checked);
            setFilters((p) => ({ ...p, onlyStable: checked }));
            update({ onlyStable: checked ? '1' : '' });
          }}
        >
          <span className="text-sm">{t('仅看科目稳定（2–3年未变）', 'Stable exams only (2–3 yrs)')}</span>
        </Checkbox>
        <Checkbox
          checked={filters.excludeMath}
          onChange={(e) => {
            const checked = Boolean(e.target.checked);
            setFilters((p) => ({ ...p, excludeMath: checked }));
            update({ excludeMath: checked ? '1' : '' });
          }}
        >
          <span className="text-sm">{t('排除考高数', 'Exclude Advanced Math')}</span>
        </Checkbox>
        <Checkbox
          checked={filters.onlyPositive}
          onChange={(e) => setFilters((p) => ({ ...p, onlyPositive: Boolean(e.target.checked) }))}
        >
          <span className="text-sm">{t(`仅看${trackShort}有计划`, `Only ${trackShort} with quota > 0`)}</span>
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
        submitLabel={t('查询', 'Search')}
        extraControls={
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:contents">
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('考生类别', 'Candidate Track')}</p>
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
            <div className="flex items-center gap-2.5 sm:block sm:w-[122px] sm:shrink-0">
              <p className="shrink-0 text-xs font-semibold text-[var(--c-fg-sub)] sm:mb-1.5">{t('参考年份', 'Year')}</p>
              <Select
                size="large"
                value={String(year)}
                optionList={yearOptions}
                onChange={(val) => applyYear(val ? String(val) : '2026')}
                className="min-w-0 flex-1 sm:w-full"
                style={{ width: '100%' }}
              />
            </div>
          </div>
        }
      />

      {error && <ErrorState message={error} />}

      {/* 移动端筛选 SideSheet 触发条 */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Badge count={activeFilterCount > 0 ? activeFilterCount : undefined} type="primary">
          <Button theme="light" type="tertiary" icon={<SlidersHorizontal size={14} strokeWidth={1.85} aria-hidden />} onClick={() => setDrawerOpen(true)}>
            {t('条件筛选', 'Filters')}
          </Button>
        </Badge>
        {activeFilterCount > 0 && (
          <Button theme="borderless" type="primary" size="small" icon={<RotateCcw size={13} strokeWidth={1.85} aria-hidden />} onClick={reset}>
            {t('重置筛选', 'Reset Filters')}
          </Button>
        )}
      </div>

      <SideSheet
        title={t('条件筛选', 'Filters')}
        placement="left"
        width="min(310px, 86vw)"
        visible={drawerOpen}
        onCancel={() => setDrawerOpen(false)}
        footer={
          <div className="flex items-center gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button theme="light" type="tertiary" block onClick={reset}>{t('重置', 'Reset')}</Button>
            <Button theme="solid" type="primary" block onClick={() => setDrawerOpen(false)}>
              {t(`查看 ${sorted.length} 条`, `View ${sorted.length} plans`)}
            </Button>
          </div>
        }
      >
        {filterPanel}
      </SideSheet>

      <div className="grid items-start gap-6 lg:grid-cols-[264px_minmax(0,1fr)]">
        <aside className="semi-card hidden p-4 lg:sticky lg:top-[76px] lg:block">
          <div className="mb-3 flex items-center justify-between border-b border-[var(--c-border)] pb-2.5">
            <h2 className="text-base font-semibold text-[var(--c-fg)]">{t('条件筛选', 'Filters')}</h2>
            <Button theme="borderless" type="primary" size="small" onClick={reset} className="px-1 text-sm">
              {t('重置', 'Reset')}
            </Button>
          </div>
          {filterPanel}
        </aside>

        <div className="min-w-0 space-y-5">
          {/* 诊断摘要与结果工具栏卡片 */}
          <div className="semi-card space-y-3.5 px-4 py-4 sm:px-5">
            {!loading && sorted.length > 0 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="tnum flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                    <div>
                      <span className="text-[var(--c-muted-fg)]">{t('公办席位比：', 'Public Share: ')}</span>
                      <strong className="font-semibold text-[var(--c-fg)]">
                        {diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}
                      </strong>
                      <span className="ml-2 text-xs text-[var(--c-muted-fg)]">
                        {t(
                          `全省基准 ${PROVINCE_BENCHMARK_2026.publicSharePct}%（公办 ${diag.publicSchools} 校 / 民办 ${diag.privateSchools} 校）`,
                          `Avg ${PROVINCE_BENCHMARK_2026.publicSharePct}% (${diag.publicSchools} Pub / ${diag.privateSchools} Pri)`,
                        )}
                      </span>
                    </div>

                    <div>
                      <span className="text-[var(--c-muted-fg)]">{t('计划/报名比：', 'Quota/App Ratio: ')}</span>
                      <strong className={cn('font-semibold', getRateTextClass(diag.weightedRatePct))}>
                        {diag.weightedRatePct != null ? `${diag.weightedRatePct}%` : '—'}
                      </strong>
                      <span className="ml-2 text-xs text-[var(--c-muted-fg)]">
                        {t('公办 ', 'Pub ')}
                        <span className={cn('font-semibold', getRateTextClass(diag.publicWeightedRatePct))}>
                          {diag.publicWeightedRatePct != null ? `${diag.publicWeightedRatePct}%` : '—'}
                        </span>
                        {t(' / 民办 ', ' / Pri ')}
                        <span className={cn('font-semibold', getRateTextClass(diag.privateWeightedRatePct))}>
                          {diag.privateWeightedRatePct != null ? `${diag.privateWeightedRatePct}%` : '—'}
                        </span>
                      </span>
                    </div>
                  </div>

                  <ActionLink href={analysisHref} className="shrink-0 font-semibold">
                    {t('深度择校分析', 'Deep Strategy Analysis')}
                  </ActionLink>
                </div>

                {diag.topCourses.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[var(--c-border)] pt-3 text-sm">
                    <span className="shrink-0 text-xs font-medium text-[var(--c-muted-fg)]">{t('高频专业课：', 'Common Exams:')}</span>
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
                            'tnum inline-flex min-h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-medium transition-colors',
                            active
                              ? 'bg-[var(--c-accent)] text-white'
                              : 'bg-[var(--c-surface)] text-[var(--c-fg-sub)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-accent)]',
                          )}
                        >
                          {trCourse(c.course)} ({isEn ? `${c.schools}` : `${c.schools}校`})
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            <div className={cn('flex flex-wrap items-center justify-between gap-3', !loading && sorted.length > 0 && 'border-t border-[var(--c-border)] pt-3')}>
              <p className="tnum text-sm text-[var(--c-fg-sub)]">
                {isEn ? (
                  <>
                    <strong className="font-semibold text-[var(--c-fg)]">{sorted.length}</strong> plans,{' '}
                    <strong className="font-semibold text-[var(--c-fg)]">{result.schools}</strong> schools,{' '}
                    <strong className="font-semibold text-[var(--c-accent)]">{fmt(result.seats)}</strong> seats
                  </>
                ) : (
                  <>
                    共 <strong className="font-semibold text-[var(--c-fg)]">{sorted.length}</strong> 条计划，涉及{' '}
                    <strong className="font-semibold text-[var(--c-fg)]">{result.schools}</strong> 所院校，计划{' '}
                    <strong className="font-semibold text-[var(--c-accent)]">{fmt(result.seats)}</strong> 人
                  </>
                )}
              </p>

              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <div className="w-full sm:w-auto">
                  <Segmented<GroupMode>
                    size="small"
                    value={groupMode}
                    onChange={setGroupMode}
                    mobileBlock
                    options={[
                      { value: 'major', label: t('按专业', 'Major') },
                      { value: 'schoolType', label: t('公民办', 'Type') },
                      { value: 'course', label: t('按科目', 'Exam') },
                      { value: 'flat', label: t('平铺', 'Flat') },
                    ]}
                  />
                </div>
                <Select
                  size="small"
                  value={sortMode}
                  optionList={sortOptions}
                  onChange={(v) => {
                    const next = (v ? String(v) : 'plan') as SortMode;
                    setSortMode(next);
                    update({ sort: next === 'plan' ? '' : next });
                  }}
                  className="w-full shrink-0 sm:w-[184px]"
                />
              </div>
            </div>

            <RateLegend className="border-t border-[var(--c-border)] pt-2.5" />
          </div>

          {!loading && cLangSchoolCount > 0 && (juniorMajor.length >= 2 || isCLanguageCourse(filters.courseQuery)) && (
            <PromoContextBanner
              matchHint={t(
                `当前 ${cLangSchoolCount} 校考 C 语言`,
                `${cLangSchoolCount} matched schools test C`,
              )}
            />
          )}

          {loading || (computing && sorted.length === 0) ? (
            <div className="semi-card p-5">
              <Skeleton active loading placeholder={<Skeleton.Paragraph rows={6} />} />
            </div>
          ) : sorted.length === 0 ? (
            <EmptyState
              title={t('没有符合条件的招生计划', 'No matching enrollment plans')}
              description={t(
                '仅展示简章明确覆盖（含大类与不限专业）的计划。可放宽筛选条件，或按 19 大类级联选择标准名称。',
                'Only showing explicitly eligible plans (direct, category, and open-major). Try loosening filters or picking a standard MOE major.',
              )}
              action={<Button theme="light" type="tertiary" onClick={reset}>{t('重置筛选', 'Reset Filters')}</Button>}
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
            <div className="semi-card overflow-hidden">
              <Collapse keepDOM={false}>
                <Collapse.Panel
                  itemKey="unmatched-verify"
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
                            <p className="text-sm text-[var(--c-muted-fg)]">{t('简章原文：', 'Charter text: ')}{item.row.scope}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Collapse.Panel>
              </Collapse>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
