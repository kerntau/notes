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
  Segmented,
  Select,
  Skeleton,
  Tag,
} from 'antd';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ActionLink } from '@/components/ui/action-link';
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
          sub: t(`${totalSchools} 校 · ${fmt(totalSeats)} 人`, `${totalSchools} schools · ${fmt(totalSeats)} seats`),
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
          <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('确定可报范围', 'Match Level')}</p>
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
                <span>{isEn ? MATCH_META[k].labelEn : MATCH_META[k].label}</span>
                <span className="tnum">{result.matchCounts[k]}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('办学性质', 'School Type')}</p>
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
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('专业课门数', 'Major Exam Count')}</p>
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
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('英语分值权重', 'English Score Weight')}</p>
        <Select
          allowClear
          placeholder={t('不限英语权重', 'Any English weight')}
          value={filters.englishWeight === 'all' ? undefined : filters.englishWeight}
          options={englishWeightOptions}
          onChange={(v) => {
            const ew = (v as QueryFilters['englishWeight']) ?? 'all';
            setFilters((p) => ({ ...p, englishWeight: ew }));
            update({ englishWeight: ew === 'all' ? '' : ew });
          }}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('学科门类', 'Discipline')}</p>
        <Select
          allowClear
          placeholder={t('全部门类', 'All Disciplines')}
          value={filters.category || undefined}
          options={result.categories.map((c) => ({ value: c.name, label: `${trCategory(c.name)} (${c.count})` }))}
          onChange={(v) => { const category = v ?? ''; setFilters((p) => ({ ...p, category })); update({ category }); }}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('所在城市', 'City')}</p>
        <Select
          allowClear
          placeholder={t('全部城市', 'All Cities')}
          value={filters.city || undefined}
          options={result.cities.map((c) => ({ value: c.name, label: `${trCity(c.name)} (${c.count})` }))}
          onChange={(v) => { const city = v ?? ''; setFilters((p) => ({ ...p, city })); update({ city }); }}
          className="w-full"
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('学费上限（含公办标准）', 'Max Tuition')}</p>
        <Select
          allowClear
          placeholder={t('不限学费', 'Any Tuition')}
          value={filters.maxTuition ? String(filters.maxTuition) : undefined}
          options={tuitionOptions}
          onChange={(v) => {
            setFilters((p) => ({ ...p, maxTuition: v ? Number(v) : null }));
            update({ maxTuition: v ?? '' });
          }}
          className="w-full"
        />
        <p className="text-xs leading-4 text-[var(--c-muted-fg)]">
          {t('≥6,000 元自动保留公办本科标准', '≥¥6,000 automatically keeps public universities')}
        </p>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('专业课关键词', 'Exam Subject Keyword')}</p>
        <Input
          allowClear
          placeholder={t('如：管理学、护理、C语言', 'e.g., 管理学, 护理, C语言')}
          value={filters.courseQuery}
          onChange={(e) => {
            const courseQuery = e.target.value;
            setFilters((p) => ({ ...p, courseQuery }));
            update({ course: courseQuery.trim() });
          }}
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold text-[var(--c-fg-sub)]">{t('校名或本科专业', 'School or Major Keyword')}</p>
        <Input
          allowClear
          placeholder={t('关键词过滤', 'Filter by keyword')}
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
          <span className="text-xs">{t('仅看科目稳定（2–3年未变）', 'Stable exams only (2–3 yrs)')}</span>
        </Checkbox>
        <Checkbox
          checked={filters.excludeMath}
          onChange={(e) => {
            const checked = e.target.checked;
            setFilters((p) => ({ ...p, excludeMath: checked }));
            update({ excludeMath: checked ? '1' : '' });
          }}
        >
          <span className="text-xs">{t('排除考高数', 'Exclude Advanced Math')}</span>
        </Checkbox>
        <Checkbox
          checked={filters.onlyPositive}
          onChange={(e) => setFilters((p) => ({ ...p, onlyPositive: e.target.checked }))}
        >
          <span className="text-xs">{t(`仅看${trackShort}有计划`, `Only ${trackShort} with quota > 0`)}</span>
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
          <>
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('考生类别', 'Candidate Track')}</p>
              <div className="scroll-x-thin max-w-full">
                <Segmented<Track>
                  size="large"
                  value={track}
                  onChange={applyTrack}
                  options={TRACKS.map((tr) => ({ value: tr.value, label: isEn ? trTrack(tr.value) : tr.short }))}
                />
              </div>
            </div>
            <div className="w-full shrink-0 sm:w-[122px]">
              <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg-sub)]">{t('参考年份', 'Year')}</p>
              <Select size="large" value={String(year)} options={yearOptions} onChange={applyYear} className="w-full" />
            </div>
          </>
        }
      />

      {error && <ErrorState message={error} />}

      {/* 移动端筛选 Drawer 触发条 */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Badge count={activeFilterCount} size="small">
          <Button icon={<SlidersHorizontal size={14} strokeWidth={1.85} aria-hidden />} onClick={() => setDrawerOpen(true)}>
            {t('条件筛选', 'Filters')}
          </Button>
        </Badge>
        {activeFilterCount > 0 && (
          <Button type="link" size="small" icon={<RotateCcw size={13} strokeWidth={1.85} aria-hidden />} onClick={reset}>
            {t('重置筛选', 'Reset Filters')}
          </Button>
        )}
      </div>

      <Drawer
        title={t('条件筛选', 'Filters')}
        placement="left"
        size={300}
        styles={{ wrapper: { maxWidth: '86vw' } }}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          <Button type="link" size="small" onClick={reset}>
            {t('重置', 'Reset')}
          </Button>
        }
        footer={
          <div className="flex items-center gap-2 pb-[env(safe-area-inset-bottom)]">
            <Button block onClick={reset}>{t('重置', 'Reset')}</Button>
            <Button type="primary" block onClick={() => setDrawerOpen(false)}>
              {t(`查看 ${sorted.length} 条`, `View ${sorted.length} plans`)}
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
            title={t('条件筛选', 'Filters')}
            extra={
              <Button type="link" size="small" onClick={reset} className="px-0 text-xs">
                {t('重置', 'Reset')}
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
                      <span className="text-[var(--c-muted-fg)]">{t('公办席位比', 'Public Share')}</span>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 sm:mt-0 sm:ml-1.5 sm:inline-flex">
                        <strong className="font-mono text-sm text-[var(--c-fg)]">
                          {diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}
                        </strong>
                        <span className="text-[var(--c-muted-fg)]">
                          {t(
                            `基准 ${PROVINCE_BENCHMARK_2026.publicSharePct}% · 公${diag.publicSchools}/民${diag.privateSchools}校`,
                            `Avg ${PROVINCE_BENCHMARK_2026.publicSharePct}% · ${diag.publicSchools} Pub / ${diag.privateSchools} Pri`,
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-md bg-[var(--c-bg)] px-2.5 py-2 sm:bg-transparent sm:p-0">
                      <span className="text-[var(--c-muted-fg)]">{t('计划/报名比', 'Quota/App Ratio')}</span>
                      <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 sm:mt-0 sm:ml-1.5 sm:inline-flex">
                        <strong className={cn('font-mono text-sm', getRateTextClass(diag.weightedRatePct))}>
                          {diag.weightedRatePct != null ? `${diag.weightedRatePct}%` : '—'}
                        </strong>
                        <span className="text-[var(--c-muted-fg)]">
                          {t('公 ', 'Pub ')}
                          <span className={cn('font-semibold', getRateTextClass(diag.publicWeightedRatePct))}>
                            {diag.publicWeightedRatePct != null ? `${diag.publicWeightedRatePct}%` : '—'}
                          </span>
                          {t(' / 民 ', ' / Pri ')}
                          <span className={cn('font-semibold', getRateTextClass(diag.privateWeightedRatePct))}>
                            {diag.privateWeightedRatePct != null ? `${diag.privateWeightedRatePct}%` : '—'}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <ActionLink href={analysisHref} className="shrink-0 font-semibold">
                    {t('深度择校分析', 'Deep Strategy Analysis')}
                  </ActionLink>
                </div>

                {diag.topCourses.length > 0 && (
                  <div className="scroll-x-thin flex items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5 text-xs sm:flex-wrap">
                    <span className="shrink-0 text-[var(--c-muted-fg)]">{t('高频专业课：', 'Common Exams:')}</span>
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
                          {trCourse(c.course)} ({isEn ? `${c.schools}` : `${c.schools}校`})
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
                  {isEn ? (
                    <>
                      <strong className="text-[var(--c-fg)]">{sorted.length}</strong> plans ·{' '}
                      <strong className="text-[var(--c-fg)]">{result.schools}</strong> schools ·{' '}
                      <strong className="text-[var(--c-accent)]">{fmt(result.seats)}</strong> seats
                    </>
                  ) : (
                    <>
                      <strong className="text-[var(--c-fg)]">{sorted.length}</strong> 条计划 ·{' '}
                      <strong className="text-[var(--c-fg)]">{result.schools}</strong> 所院校 ·{' '}
                      <strong className="text-[var(--c-accent)]">{fmt(result.seats)}</strong> 人
                    </>
                  )}
                </p>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <div className="scroll-x-thin max-w-full">
                    <Segmented<GroupMode>
                      size="small"
                      value={groupMode}
                      onChange={setGroupMode}
                      options={[
                        { value: 'major', label: t('按专业', 'By Major') },
                        { value: 'schoolType', label: t('按公办/民办', 'Public/Private') },
                        { value: 'course', label: t('按科目', 'By Exam') },
                        { value: 'flat', label: t('平铺', 'Flat') },
                      ]}
                    />
                  </div>
                  <Select
                    size="small"
                    value={sortMode}
                    options={sortOptions}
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

          {loading || (computing && sorted.length === 0) ? (
            <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>
          ) : sorted.length === 0 ? (
            <EmptyState
              title={t('没有符合条件的招生计划', 'No matching enrollment plans')}
              description={t(
                '仅展示简章明确覆盖（含大类与不限专业）的计划。可放宽筛选条件，或按 19 大类级联选择标准名称。',
                'Only showing explicitly eligible plans (direct, category, and open-major). Try loosening filters or picking a standard MOE major.',
              )}
              action={<Button onClick={reset}>{t('重置筛选', 'Reset Filters')}</Button>}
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
            <Collapse
              items={[
                {
                  key: 'unmatched-verify',
                  label: (
                    <span className="tnum text-xs font-semibold text-[var(--c-amber)]">
                      {t(
                        `待致电招办核实：模糊口径 (${result.unmatchedVague.length}) · 范围未公布 (${result.unmatchedUnavailable.length})`,
                        `Verify with Admissions Office: Ambiguous (${result.unmatchedVague.length}) · Unspecified (${result.unmatchedUnavailable.length})`,
                      )}
                    </span>
                  ),
                  children: (
                    <div className="space-y-3 text-xs">
                      <p className="text-[var(--c-fg-sub)]">
                        {t(
                          '以下计划因简章写「相同或相近专业」、附带前置条件或暂未公布范围，未计入确定可报列表，填报前请致电高校招办确认。',
                          'These programs use vague wording (e.g., "related majors"), extra prerequisites, or unpublished eligibility and are excluded from confirmed matches—confirm directly with the university.',
                        )}
                      </p>
                      <ul className="divide-y divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-card)]">
                        {[
                          ...result.unmatchedVague.map((item) => ({ item, isVague: true })),
                          ...result.unmatchedUnavailable.map((item) => ({ item, isVague: false })),
                        ].map(({ item, isVague }) => (
                          <li key={`${isVague ? 'v' : 'u'}-${item.id}`} className="space-y-1 px-3.5 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link href={`/schools/${item.row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                                  {trSchool(item.row.school)}
                                </Link>
                                <span className="text-[var(--c-muted-fg)]">/</span>
                                <Link href={`/majors/${item.row.majorId}`} className="text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                                  {trMajor(item.row.major)}
                                </Link>
                                <SchoolTypeTag type={item.row.type} />
                                <Tag color={isVague ? 'orange' : 'default'} className="m-0 text-xs">
                                  {isVague ? t('模糊/前置条件', 'Ambiguous') : t('范围未公布', 'Unspecified')}
                                </Tag>
                              </div>
                              <span className="tnum font-mono font-semibold text-[var(--c-fg)]">
                                {t(`${fmt(item.plan)} 人`, fmt(item.plan))}
                              </span>
                            </div>
                            {item.row.scope && (
                              <p className="text-[var(--c-muted-fg)]">{t('简章原文：', 'Charter text: ')}{item.row.scope}</p>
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
