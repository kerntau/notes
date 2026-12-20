'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Button,
  Card,
  Checkbox,
  Collapse,
  Input,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  Tag,
  Tooltip,
} from 'antd';
import { AlertTriangle, ArrowLeft, ArrowRight, ChevronDown, ChevronUp, ExternalLink, Info, Phone, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { loadPlans, loadSchools, loadVocationalCatalog, loadVocationalIndex, type SchoolEntity } from '@/lib/zsb/data';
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
  schoolCategoryOf,
  TRACKS,
  type MatchKey,
  type PlanRow,
  type QueryFilters,
  type QueryItem,
  type Track,
} from '@/lib/zsb/query';
import { UnmatchedVerifyPanel } from './unmatched-verify-panel';
import { useZsbPrefs } from '@/lib/zsb/store';
import { MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
import { PlanMetric } from '@/components/ui/plan-metric';
import { SectionTabs } from '@/components/ui/section-tabs';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { cn } from '@/components/ui/cn';
import { classifyUnrestrictedScope } from '@/lib/zsb/scope';
import { JuniorMajorPicker } from '@/components/zsb/junior-major-picker';
import { ExamMetaTags, buildRateScopeNote } from '@/components/zsb/plan-badges';
import { MajorSummaryGrid, buildMajorSummaries } from './major-summary-grid';

const YEARS = Array.from({ length: 11 }, (_, i) => ({ value: String(2026 - i), label: `${2026 - i} 年` }));
const TUITION = [
  { value: '6000', label: '≤ 6,000 元（含公办标准）' },
  { value: '15000', label: '≤ 15,000 元' },
  { value: '22000', label: '≤ 22,000 元' },
];
const ENGLISH_WEIGHT_OPTIONS = [
  {
    value: 'high',
    label: '高英语权重（≥45%）',
    desc: '总分 200–220 分',
  },
  {
    value: 'mid',
    label: '均衡权重（36–44%）',
    desc: '总分约 250 分',
  },
  {
    value: 'low',
    label: '专业课主导（≤35%）',
    desc: '总分 300–400 分',
  },
];
const SORTS = [
  { value: 'plan', label: '按计划人数' },
  { value: 'rate', label: '按计划/报名比（从高到低）' },
  { value: 'score', label: '按最低录取分（从低到高）' },
  { value: 'applicants', label: '按报名人数' },
  { value: 'yoy', label: '按扩招幅度' },
  { value: 'tuition', label: '按学费从低到高' },
];

type ScopeTab = 'matched' | 'unrestricted' | 'all';
type ViewMode = 'majors' | 'schools' | 'list';
type SortMode = 'plan' | 'yoy' | 'rate' | 'score' | 'applicants' | 'tuition';

const URL_DEFAULTS = {
  tab: '',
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
  school,
  year,
  track,
  trackShort,
  showSchool = true,
  showMajor,
}: {
  item: QueryItem;
  school?: SchoolEntity;
  year: number;
  track: Track;
  trackShort: string;
  showSchool?: boolean;
  showMajor: boolean;
}) {
  const { row } = item;
  const cat = schoolCategoryOf(row);
  const course = item.courses.length ? item.courses.join(' + ') : '科目未公布';
  const matchInfo = item.match && item.match !== 'no' ? MATCH_META[item.match] : null;
  const hasDetails = Boolean(
    row.scope || row.examBooks || row.examLine || row.examQuestionLimit || row.note || row.scoreNote || row.sourceType || row.applicantsSource || school?.admissionsPhone,
  );
  const applicantsSourceLabel =
    row.applicantsSource === 'official'
      ? '官方公布'
      : row.applicantsSource === 'third_party'
        ? '第三方公开汇总（仅供趋势参考）'
        : '未公布';
  const estAnnualMin =
    row.tuitionNum != null && row.schoolDormFeeRange
      ? row.tuitionNum + row.schoolDormFeeRange[0]
      : null;

  return (
    <li className="px-4 py-4 transition-colors duration-150 hover:bg-[var(--c-accent-soft)]/35 sm:px-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {showSchool ? (
            <Link href={`/schools/${row.schoolId}`} className="mt-0.5 shrink-0">
              <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
            </Link>
          ) : (
            <Link href={`/majors/${row.majorId}`} className="mt-0.5 shrink-0">
              <MajorCategoryBadge name={row.major} category={row.majorCategory} size="md" />
            </Link>
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {showSchool && (
                <Link
                  href={`/schools/${row.schoolId}`}
                  className="text-base font-bold text-[var(--c-fg)] transition-colors hover:text-[var(--c-accent)]"
                >
                  {row.school}
                </Link>
              )}
              {showSchool && showMajor && <span className="text-xs text-[var(--c-muted-fg)]">/</span>}
              {showMajor && (
                <Link
                  href={`/majors/${row.majorId}`}
                  className={cn(
                    'text-base transition-colors hover:text-[var(--c-accent)]',
                    showSchool ? 'font-semibold text-[var(--c-fg-sub)]' : 'font-bold text-[var(--c-fg)]',
                  )}
                >
                  {row.major}
                </Link>
              )}
              {showSchool && (
                <Tag color={cat === '公办' ? 'green' : cat === '独立学院' ? 'purple' : 'default'} className="m-0 text-xs">
                  {cat}
                </Tag>
              )}
              {matchInfo && (
                <Tag color={matchInfo.color} className="m-0 text-xs">
                  {matchInfo.label}{item.matchReason ? ` · ${item.matchReason}` : ''}
                </Tag>
              )}
              {row.majorCategory && (
                <span className="shrink-0 whitespace-nowrap text-xs text-[var(--c-muted-fg)]">{row.majorCategory}</span>
              )}
              {school?.topWarnings?.[0] && (
                <Tooltip title={`院校报考提示：${school.topWarnings.join('；')}`}>
                  <Tag color="gold" className="m-0 inline-flex cursor-help items-center gap-1 text-xs">
                    <AlertTriangle size={10} aria-hidden />
                    报考注意
                  </Tag>
                </Tooltip>
              )}
            </div>

            <div className="tnum flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--c-fg-sub)]">
              <Tag color="blue" className="m-0 text-xs">
                {row.examPublicCourse ? '英语 + ' : ''}
                {course}
                {row.examTotalScoreNum ? ` · ${row.examTotalScoreNum}分` : ''}
              </Tag>
              <ExamMetaTags
                examStability={row.examStability}
                examStabilityNote={row.examStabilityNote}
                examTotalScoreNum={row.examTotalScoreNum}
                examPublicCourse={row.examPublicCourse}
              />
              {row.location && <span className="text-[var(--c-muted-fg)]">{row.location}</span>}
              <span className="text-[var(--c-muted-fg)]">
                {row.tuitionNum ? `¥${row.tuitionNum.toLocaleString('zh-CN')}/年` : (row.tuition || '按本科标准')}
                {estAnnualMin != null ? `（含宿约¥${estAnnualMin.toLocaleString('zh-CN')}+）` : ''}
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
                        <span className="font-medium">报考范围、教材、分数线与来源口径</span>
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
                        <p className="text-[var(--c-muted-fg)]">
                          <strong className="font-semibold text-[var(--c-fg-sub)]">数据来源口径：</strong>
                          招生计划（{row.sourceType ?? '公开简章'}） · 网报人数（{applicantsSourceLabel}）
                        </p>
                        {(school?.admissionsPhone || school?.zsbWebsite) && (
                          <div className="flex flex-wrap items-center gap-3 text-[var(--c-fg-sub)]">
                            {school.admissionsPhone && (
                              <span className="tnum inline-flex items-center gap-1">
                                <Phone size={11} className="text-[var(--c-accent)]" aria-hidden />
                                <strong>招办电话：</strong>{school.admissionsPhone}
                              </span>
                            )}
                            {school.zsbWebsite && (
                              <a href={school.zsbWebsite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                                专升本工作网 <ExternalLink size={11} aria-hidden />
                              </a>
                            )}
                            <Link href={`/schools/${row.schoolId}?tab=overview`} className="font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]">
                              院校全景档案 →
                            </Link>
                          </div>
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
          hideRateReason={track !== 'regular' && track !== 'all' ? '仅普通考生有网报数' : undefined}
          rateScopeNote={buildRateScopeNote({ track, applicantsSource: row.applicantsSource })}
        />
      </div>
    </li>
  );
}

export function EligibleExplorer() {
  const { params, update, ready: urlReady } = useUrlParams(URL_DEFAULTS);
  const { ready: prefsReady, prefs, setPrefs } = useZsbPrefs();

  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [schoolById, setSchoolById] = useState<Map<string, SchoolEntity>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('majors');
  const [focusedMajorId, setFocusedMajorId] = useState<string>('');
  const [selectedPublicSchoolId, setSelectedPublicSchoolId] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('plan');
  const [filters, setFilters] = useState<QueryFilters>(INITIAL_FILTERS);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);
  const [moreOpen, setMoreOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(30);

  useEffect(() => {
    let alive = true;
    Promise.all([loadVocationalIndex(), loadVocationalCatalog(), loadSchools().catch(() => [])])
      .then(([idx, catalog, schools]) => {
        if (!alive) return;
        setVocIndex(idx);
        setVocGroups(groupVocationalCatalog(catalog.items));
        setSchoolById(new Map(schools.map((s) => [s.id, s])));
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

  // 当前标签页：已选专科默认停在「本专业对口」，未选专科默认「全部招生」，也支持 URL ?tab=unrestricted 直达
  const scopeTab: ScopeTab = useMemo(() => {
    if (params.tab === 'matched' || params.tab === 'unrestricted' || params.tab === 'all') {
      return params.tab;
    }
    return juniorMajor.length >= 2 ? 'matched' : 'all';
  }, [params.tab, juniorMajor]);

  const setScopeTab = (next: ScopeTab) => {
    setFocusedMajorId('');
    setSelectedPublicSchoolId('');
    update({ tab: next });
  };

  /** 当年所有零门槛「不限专业」与「附除外/前置条件不限专业」池（不受专科名限制，不选专科也能逛） */
  const { strictUnrestrictedIds, conditionalUnrestrictedItems, publicUnrestrictedSchools } = useMemo(() => {
    const strictIds = new Set<string>();
    const conditional: QueryItem[] = [];
    const pubMap = new Map<string, { id: string; name: string; badge: string | null; count: number; seats: number }>();

    for (const item of allItems) {
      const kind = classifyUnrestrictedScope(item.row.scope);
      if (kind === 'strict') {
        strictIds.add(item.id);
        if (item.row.type === '公办' && (!filters.onlyPositive || (item.plan ?? 0) > 0)) {
          const entry = pubMap.get(item.row.schoolId) ?? {
            id: item.row.schoolId,
            name: item.row.school,
            badge: item.row.schoolBadge ?? null,
            count: 0,
            seats: 0,
          };
          entry.count += 1;
          entry.seats += item.plan ?? 0;
          pubMap.set(item.row.schoolId, entry);
        }
      } else if (kind === 'conditional') {
        conditional.push(item);
      }
    }

    return {
      strictUnrestrictedIds: strictIds,
      conditionalUnrestrictedItems: conditional,
      publicUnrestrictedSchools: [...pubMap.values()].sort((a, b) => b.seats - a.seats || b.count - a.count),
    };
  }, [allItems, filters.onlyPositive]);

  // 根据标签页决定实际送入 runQuery 的条目池与匹配口径
  const tabScopedItems = useMemo(() => {
    if (scopeTab === 'unrestricted') {
      return allItems.filter((item) => strictUnrestrictedIds.has(item.id));
    }
    return allItems;
  }, [allItems, scopeTab, strictUnrestrictedIds]);

  const tabMatchLevels: MatchKey[] = useMemo(() => {
    if (scopeTab === 'matched') return ['yes', 'category'];
    if (scopeTab === 'unrestricted') return ['unrestricted'];
    return ['yes', 'category', 'unrestricted'];
  }, [scopeTab]);

  // 基准全量计数（供顶部 3 个标签页角标使用）
  const baseResultForCounts = useMemo(
    () =>
      runQuery(allItems, {
        ...INITIAL_FILTERS,
        juniorMajor,
        track,
        onlyPositive: filters.onlyPositive,
      }),
    [allItems, juniorMajor, track, filters.onlyPositive],
  );
  const matchedTabCount = juniorMajor.length >= 2
    ? baseResultForCounts.matchCounts.yes + baseResultForCounts.matchCounts.category
    : 0;
  const unrestrictedTabCount = useMemo(
    () =>
      allItems.filter(
        (item) => strictUnrestrictedIds.has(item.id) && (!filters.onlyPositive || (item.plan ?? 0) > 0),
      ).length,
    [allItems, strictUnrestrictedIds, filters.onlyPositive],
  );
  const allTabCount = baseResultForCounts.list.length;

  const activeFilters = useMemo<QueryFilters>(
    () => ({
      ...filters,
      juniorMajor: scopeTab === 'unrestricted' ? '' : juniorMajor,
      track,
      matchLevels: tabMatchLevels,
    }),
    [filters, scopeTab, juniorMajor, track, tabMatchLevels],
  );
  const result = useMemo(() => runQuery(tabScopedItems, activeFilters), [tabScopedItems, activeFilters]);

  const sorted = useMemo(() => {
    const base =
      scopeTab === 'unrestricted' && selectedPublicSchoolId
        ? result.list.filter((i) => i.row.schoolId === selectedPublicSchoolId)
        : result.list;
    return sortList(base, sortMode);
  }, [result.list, scopeTab, selectedPublicSchoolId, sortMode]);

  /** 纯净可报本科专业汇总（用于「只看专业」默认视图，彻底分离专业与院校） */
  const majorSummaries = useMemo(() => buildMajorSummaries(sorted), [sorted]);
  const focusedMajor = useMemo(
    () => (focusedMajorId ? majorSummaries.find((m) => m.majorId === focusedMajorId) ?? null : null),
    [focusedMajorId, majorSummaries],
  );

  useEffect(() => {
    setPage(1);
    setFocusedMajorId('');
  }, [activeFilters, sortMode, viewMode, scopeTab, selectedPublicSchoolId, year]);

  // 「按院校看」与「全部明细」分组切片
  const fullGroups = useMemo(() => {
    if (viewMode !== 'schools') return null;
    const map = new Map<string, { title: string; href: string; isPublic: boolean; subPrefix: string; items: QueryItem[] }>();
    for (const item of sorted) {
      const key = item.row.schoolId;
      const g = map.get(key) ?? {
        title: item.row.school,
        href: `/schools/${item.row.schoolId}`,
        isPublic: item.row.type === '公办',
        subPrefix: `${schoolCategoryOf(item.row)} · ${item.row.location ?? '湖北'}`,
        items: [],
      };
      g.items.push(item);
      map.set(key, g);
    }
    return [...map.entries()]
      .map(([key, g]) => {
        const totalSeats = g.items.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
        return {
          key,
          title: g.title,
          href: g.href,
          isPublic: g.isPublic,
          subPrefix: g.subPrefix,
          totalSeats,
          totalRows: g.items.length,
          items: g.items,
        };
      })
      .sort((a, b) => {
        if (a.isPublic !== b.isPublic) return a.isPublic ? -1 : 1;
        return b.totalSeats - a.totalSeats || b.totalRows - a.totalRows;
      });
  }, [sorted, viewMode]);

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
        sub: `${g.subPrefix} · ${g.totalRows} 专业 · ${g.totalSeats.toLocaleString('zh-CN')} 人${spanNote}`,
        items: slice,
      });
    }
    return out;
  }, [fullGroups, sorted, page, pageSize]);

  const applyMajor = (val: string) => {
    const cleaned = val.trim();
    setFilters((p) => ({ ...p, juniorMajor: cleaned }));
    setPrefs({ juniorMajor: cleaned });
    setFocusedMajorId('');
    setSelectedPublicSchoolId('');
    update({
      major: cleaned,
      tab: cleaned.length >= 2 ? (scopeTab === 'unrestricted' ? 'unrestricted' : 'matched') : (scopeTab === 'matched' ? 'all' : scopeTab),
    });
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
  const reset = () => {
    setFilters({ ...INITIAL_FILTERS, juniorMajor, track });
    setSelectedPublicSchoolId('');
    setFocusedMajorId('');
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
    (selectedPublicSchoolId ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.city ? 1 : 0) +
    (filters.maxTuition ? 1 : 0) +
    (filters.courseCount !== 'all' ? 1 : 0) +
    (filters.englishWeight !== 'all' ? 1 : 0) +
    (filters.onlyStable ? 1 : 0) +
    (filters.courseQuery.trim() ? 1 : 0) +
    (filters.keyword.trim() ? 1 : 0) +
    (filters.excludeMath ? 1 : 0);

  const advancedFilterCount =
    (filters.englishWeight !== 'all' ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.city ? 1 : 0) +
    (filters.maxTuition ? 1 : 0) +
    (filters.courseQuery.trim() ? 1 : 0) +
    (filters.keyword.trim() ? 1 : 0) +
    (filters.onlyStable ? 1 : 0) +
    (filters.excludeMath ? 1 : 0) +
    (!filters.onlyPositive ? 1 : 0);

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
    scopeTab !== 'unrestricted' &&
    juniorMajor.length >= 2 &&
    (result.unmatchedVague.length > 0 || result.unmatchedUnavailable.length > 0);

  const filterBar = (
    <div className="space-y-2.5">
      {/* 高频直选芯片 + 专业课门数 + 更多条件折叠/重置 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-0.5 text-xs font-medium text-[var(--c-muted-fg)]">性质</span>
            {([
              ['all', '全部'],
              ['公办', '公办'],
              ['民办', '民办'],
              ['独立学院', '独立学院'],
            ] as const).map(([k, label]) => {
              const active = filters.schoolType === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedPublicSchoolId('');
                    setFilters((p) => ({ ...p, schoolType: k }));
                    update({ type: k === 'all' ? '' : k });
                  }}
                  className={cn(
                    'tnum inline-flex h-7 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs transition-colors',
                    active
                      ? 'border-[var(--c-accent)] bg-[var(--c-accent)] font-medium text-white'
                      : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg)] hover:border-[var(--c-border-strong)] hover:bg-[var(--c-bg)]',
                  )}
                >
                  <span>{label}</span>
                  <span className={cn('font-mono', active ? 'text-white/80' : 'text-[var(--c-muted-fg)]')}>
                    {result.typeCounts[k]}
                  </span>
                </button>
              );
            })}
          </div>

          <span aria-hidden className="hidden h-4 w-px bg-[var(--c-border-strong)] lg:inline-block" />
          <Checkbox
            checked={filters.excludeMath}
            onChange={(e) => {
              const checked = e.target.checked;
              setFilters((p) => ({ ...p, excludeMath: checked }));
              update({ excludeMath: checked ? '1' : '' });
            }}
          >
            <span className="text-xs font-medium">免高数</span>
          </Checkbox>

          <span aria-hidden className="hidden h-4 w-px bg-[var(--c-border-strong)] lg:inline-block" />
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-[var(--c-muted-fg)]">专业课</span>
            <Segmented<QueryFilters['courseCount']>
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
        </div>

        <div className="flex items-center gap-1.5">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--c-muted-fg)] transition-colors hover:bg-[var(--c-bg)] hover:text-[var(--c-fg)]"
            >
              <RotateCcw size={12} aria-hidden />
              <span>重置</span>
            </button>
          )}
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-medium transition-colors',
              moreOpen || advancedFilterCount > 0
                ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
                : 'bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]',
            )}
          >
            <SlidersHorizontal size={12} aria-hidden />
            <span>高级筛选{advancedFilterCount > 0 ? ` · ${advancedFilterCount}` : ''}</span>
            {moreOpen ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
          </button>
        </div>
      </div>

      {/* 不限专业模式下：公办不限专业校一键直达带 */}
      {scopeTab === 'unrestricted' && publicUnrestrictedSchools.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5 text-xs">
          <span className="shrink-0 font-medium text-[var(--c-emerald)]">公办不限直达</span>
          {publicUnrestrictedSchools.map((s) => {
            const active = selectedPublicSchoolId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const next = active ? '' : s.id;
                  setSelectedPublicSchoolId(next);
                  if (next && filters.schoolType !== 'all' && filters.schoolType !== '公办') {
                    setFilters((p) => ({ ...p, schoolType: 'all' }));
                    update({ type: '' });
                  }
                }}
                className={cn(
                  'tnum inline-flex h-7 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border px-2 text-xs transition-colors',
                  active
                    ? 'border-[var(--c-emerald)] bg-[var(--c-emerald)] font-medium text-white'
                    : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg)] hover:border-[var(--c-emerald)]/45 hover:bg-[var(--c-emerald-soft)]/60',
                )}
              >
                <SchoolEmblem schoolId={s.id} badge={s.badge} name={s.name} type="公办" size="xs" className="h-4 w-4" />
                <span>{s.name}</span>
                <span className={cn('font-mono', active ? 'text-white/80' : 'text-[var(--c-muted-fg)]')}>
                  {s.count}专业
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 高级条件区：默认收起保持首屏极简，按需展开 6 维精准筛选与开关 */}
      {moreOpen && (
        <div className="soft-reveal space-y-2.5 border-t border-[var(--c-border)] pt-2.5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Select
              size="small"
              allowClear
              popupMatchSelectWidth={false}
              placeholder="英语分值权重"
              value={filters.englishWeight === 'all' ? undefined : filters.englishWeight}
              options={ENGLISH_WEIGHT_OPTIONS}
              optionRender={(opt) => (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-[var(--c-fg)]">{opt.data.label}</span>
                  <span className="tnum text-[var(--c-muted-fg)]">{opt.data.desc}</span>
                </div>
              )}
              onChange={(v) => {
                const ew = (v as QueryFilters['englishWeight']) ?? 'all';
                setFilters((p) => ({ ...p, englishWeight: ew }));
                update({ englishWeight: ew === 'all' ? '' : ew });
              }}
              className="w-full"
            />

            <Select
              size="small"
              allowClear
              popupMatchSelectWidth={false}
              placeholder="全部学科门类"
              value={filters.category || undefined}
              options={result.categories.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }))}
              onChange={(v) => { const category = v ?? ''; setFilters((p) => ({ ...p, category })); update({ category }); }}
              className="w-full"
            />

            <Select
              size="small"
              allowClear
              popupMatchSelectWidth={false}
              placeholder="全部所在城市"
              value={filters.city || undefined}
              options={result.cities.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }))}
              onChange={(v) => { const city = v ?? ''; setFilters((p) => ({ ...p, city })); update({ city }); }}
              className="w-full"
            />

            <Select
              size="small"
              allowClear
              popupMatchSelectWidth={false}
              placeholder="学费上限（含公办）"
              value={filters.maxTuition ? String(filters.maxTuition) : undefined}
              options={TUITION}
              onChange={(v) => {
                setFilters((p) => ({ ...p, maxTuition: v ? Number(v) : null }));
                update({ maxTuition: v ?? '' });
              }}
              className="w-full"
            />

            <Input
              size="small"
              allowClear
              placeholder="专业课：管理学 / C语言"
              value={filters.courseQuery}
              onChange={(e) => {
                const courseQuery = e.target.value;
                setFilters((p) => ({ ...p, courseQuery }));
                update({ course: courseQuery.trim() });
              }}
            />

            <Input
              size="small"
              allowClear
              placeholder="筛校名或本科专业"
              value={filters.keyword}
              onChange={(e) => setFilters((p) => ({ ...p, keyword: e.target.value }))}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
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
            <span className="hidden text-xs text-[var(--c-muted-fg)] xl:inline">
              学费 ≥6,000 元时自动保留按省属本科标准收费的公办校
            </span>
          </div>

          {!loading && diag.topCourses.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-2 text-xs">
              <span className="text-[var(--c-muted-fg)]">高频专业课快筛</span>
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
                      'tnum inline-flex h-6 cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm border px-2 text-xs transition-colors',
                      active
                        ? 'border-[var(--c-accent)] bg-[var(--c-accent)] font-medium text-white'
                        : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg-sub)] hover:border-[var(--c-border-strong)] hover:text-[var(--c-fg)]',
                    )}
                  >
                    <span>{c.course}</span>
                    <span className={cn('font-mono', active ? 'text-white/80' : 'text-[var(--c-muted-fg)]')}>
                      {c.schools}校
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* 顶部清晰三档主口径切换：彻底分离「本专业对口」「不限专业（跨考）」「全部可报」 */}
      <SectionTabs<ScopeTab>
        ariaLabel="查可报口径切换"
        activeKey={scopeTab}
        onChange={setScopeTab}
        items={[
          {
            key: 'matched',
            label: '本专业对口',
            mobileLabel: '本专业对口',
            count: juniorMajor.length >= 2 ? matchedTabCount : undefined,
          },
          {
            key: 'unrestricted',
            label: '不限专业（跨考）',
            mobileLabel: '不限专业',
            count: unrestrictedTabCount,
          },
          {
            key: 'all',
            label: juniorMajor.length >= 2 ? '全部可报' : '全部招生',
            mobileLabel: juniorMajor.length >= 2 ? '全部可报' : '全部招生',
            count: allTabCount,
          },
        ]}
        extra={
          <span className="text-xs text-[var(--c-muted-fg)]">
            {scopeTab === 'matched' && '仅展示简章明确对口或所属大类覆盖的本科专业'}
            {scopeTab === 'unrestricted' && '零前置门槛，所有专科专业均可跨专业报考'}
            {scopeTab === 'all' && (juniorMajor.length >= 2 ? '合并展示对口可报与不限专业计划' : '未选专科时展示当年全省招生计划')}
          </span>
        }
      />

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
        footer={filterBar}
      />

      {error && <ErrorState title="数据加载失败" message={error} />}

      <div className="min-w-0 space-y-3.5">
          {/* 极简单行结果控制栏：左汇总与核心指标，右「只看专业 / 按院校看 / 全部明细」切换与排序 */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-0.5">
            <div className="tnum flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--c-fg-sub)]">
              <span className="text-sm">
                <strong className="text-[var(--c-accent)]">{majorSummaries.length}</strong> 个本科专业 ·{' '}
                <strong className="text-[var(--c-fg)]">{new Set(sorted.map((i) => i.row.schoolId)).size}</strong> 所院校 ·{' '}
                <strong className="text-[var(--c-fg)]">{sorted.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0).toLocaleString('zh-CN')}</strong> 人
              </span>
              {!loading && sorted.length > 0 && (
                <>
                  <span aria-hidden className="hidden h-3.5 w-px bg-[var(--c-border-strong)] sm:inline-block" />
                  <Tooltip
                    title={`全省基准：公办席位比 ${PROVINCE_BENCHMARK_2026.publicSharePct}%（当前公 ${diag.publicSchools} 校 ${fmt(diag.publicSeats)} 人 / 民 ${diag.privateSchools} 校 ${fmt(diag.privateSeats)} 人）；加权计划/报名比：公办 ${diag.publicWeightedRatePct ?? '—'}%（基准 ${PROVINCE_BENCHMARK_2026.publicRatePct}%）· 民办 ${diag.privateWeightedRatePct ?? '—'}%（基准 ${PROVINCE_BENCHMARK_2026.privateRatePct}%）`}
                  >
                    <span className="hidden cursor-help items-center gap-2.5 text-[var(--c-muted-fg)] md:inline-flex">
                      <span>
                        公办 <strong className="font-mono text-[var(--c-fg)]">{diag.publicSeatSharePct != null ? `${diag.publicSeatSharePct}%` : '—'}</strong>
                      </span>
                      <span>
                        计划/报名 <strong className={cn('font-mono', getRateTextClass(diag.weightedRatePct))}>{diag.weightedRatePct != null ? `${diag.weightedRatePct}%` : '—'}</strong>
                      </span>
                    </span>
                  </Tooltip>
                  <Tooltip
                    title={
                      <div className="space-y-1 text-xs">
                        <div className="font-semibold">计划 / 报名比色阶说明</div>
                        <div>橙色 &lt;30%：竞争激烈</div>
                        <div>蓝色 30% 至不足 65% 为竞争适中</div>
                        <div>绿色 65% 至不足 100% 为相对宽松</div>
                        <div>达到 100% 时计划数与报名人数持平，超过 100% 时计划数更多</div>
                      </div>
                    }
                  >
                    <span className="hidden cursor-help items-center gap-1 text-[var(--c-muted-fg)] transition-colors hover:text-[var(--c-fg)] lg:inline-flex">
                      <Info size={12} aria-hidden />
                      <span>色阶</span>
                    </span>
                  </Tooltip>
                  <Link
                    href={analysisHref}
                    className="inline-flex items-center gap-0.5 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]"
                  >
                    <span>择校分析</span>
                    <ArrowRight size={12} aria-hidden />
                  </Link>
                </>
              )}
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <div className="scroll-x-thin max-w-full">
                <Segmented<ViewMode>
                  size="small"
                  value={viewMode}
                  onChange={(v) => {
                    setViewMode(v);
                    setFocusedMajorId('');
                  }}
                  options={[
                    { value: 'majors', label: '只看专业' },
                    { value: 'schools', label: '按院校看' },
                    { value: 'list', label: '全部明细' },
                  ]}
                />
              </div>
              {(viewMode !== 'majors' || focusedMajor) && (
                <Select
                  size="small"
                  value={sortMode}
                  options={SORTS}
                  popupMatchSelectWidth={false}
                  onChange={(v) => {
                    const next = (v as SortMode) || 'plan';
                    setSortMode(next);
                    update({ sort: next === 'plan' ? '' : next });
                  }}
                  className="w-full shrink-0 sm:w-[172px]"
                />
              )}
            </div>
          </div>

          {loading ? (
            <Card><Skeleton active paragraph={{ rows: 6 }} /></Card>
          ) : scopeTab === 'matched' && juniorMajor.length < 2 ? (
            <EmptyState
              title="请先在上方选择你的专科专业"
              description="选择专科专业后，将只展示简章明确列出你专业或所属大类的对口本科专业；如果想直接看跨专业零门槛计划，可切换到「不限专业（跨考）」标签页。"
              action={<Button type="primary" onClick={() => setScopeTab('unrestricted')}>查看不限专业（{unrestrictedTabCount} 条）</Button>}
            />
          ) : sorted.length === 0 ? (
            <EmptyState
              title="没有符合条件的招生计划"
              description={
                scopeTab === 'matched'
                  ? '当前筛选下没有对口专业计划，可放宽性质/城市/免高数条件，或切换到「不限专业（跨考）」查看更多机会。'
                  : '可放宽性质、城市、学费或免高数等筛选条件后重试。'
              }
              action={<Button onClick={reset}>重置筛选</Button>}
            />
          ) : viewMode === 'majors' && !focusedMajor ? (
            <MajorSummaryGrid
              summaries={majorSummaries}
              showMatchBadge={juniorMajor.length >= 2 && scopeTab !== 'unrestricted'}
              onSelectMajor={(id) => {
                setFocusedMajorId(id);
              }}
            />
          ) : viewMode === 'majors' && focusedMajor ? (
            <div className="soft-reveal space-y-3">
              {/* 单专业下钻顶栏：一键返回纯净专业列表 */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--c-border)] bg-[var(--c-card)] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFocusedMajorId('')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--c-bg)] px-2.5 py-1 text-xs font-medium text-[var(--c-fg-sub)] transition-colors hover:bg-[var(--c-surface)] hover:text-[var(--c-fg)]"
                  >
                    <ArrowLeft size={13} aria-hidden />
                    <span>返回全部 {majorSummaries.length} 个专业</span>
                  </button>
                  <MajorCategoryBadge name={focusedMajor.major} category={focusedMajor.category} size="xs" />
                  <span className="text-sm font-bold text-[var(--c-fg)]">{focusedMajor.major}</span>
                  <span className="tnum text-xs text-[var(--c-muted-fg)]">
                    {focusedMajor.schoolCount} 校 · {fmt(focusedMajor.totalSeats)} 人
                  </span>
                </div>
                <Link
                  href={`/majors/${focusedMajor.majorId}`}
                  className="text-xs font-medium text-[var(--c-accent)] hover:text-[var(--c-accent-hover)]"
                >
                  查看专业全景档案 →
                </Link>
              </div>

              <Card size="small" styles={{ body: { padding: 0 } }}>
                <ul className="divide-y divide-[var(--c-border)]">
                  {sortList(focusedMajor.items, sortMode).map((item) => (
                    <Row
                      key={item.id}
                      item={item}
                      school={schoolById.get(item.row.schoolId)}
                      year={year}
                      track={track}
                      trackShort={trackShort}
                      showSchool
                      showMajor={false}
                    />
                  ))}
                </ul>
              </Card>
            </div>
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
                        {viewMode === 'schools' && g.items[0] && (
                          <SchoolEmblem
                            schoolId={g.items[0].row.schoolId}
                            badge={g.items[0].row.schoolBadge}
                            name={g.items[0].row.school}
                            type={g.items[0].row.type}
                            size="xs"
                          />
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
                        school={schoolById.get(item.row.schoolId)}
                        year={year}
                        track={track}
                        trackShort={trackShort}
                        showSchool={viewMode !== 'schools'}
                        showMajor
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

          {/* 不限专业模式下：独立展示附除外/前置条件的条目，防误报也不漏捡漏机会 */}
          {!loading && scopeTab === 'unrestricted' && conditionalUnrestrictedItems.length > 0 && (
            <Card
              size="small"
              title={
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTriangle size={15} className="text-[var(--c-amber)]" aria-hidden />
                  <span>附除外或前置条件的不限专业（{year} 年 · {conditionalUnrestrictedItems.length} 条）</span>
                </div>
              }
              extra={
                <span className="hidden text-xs text-[var(--c-muted-fg)] sm:inline">
                  未计入上方零门槛清单，请先核对条件
                </span>
              }
            >
              <ul className="divide-y divide-[var(--c-border)]">
                {conditionalUnrestrictedItems.map((item) => {
                  const { row } = item;
                  const isExclude = /除.{1,12}(?:外|以外)/.test(row.scope ?? '');
                  const cat = schoolCategoryOf(row);
                  return (
                    <li key={item.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-sm">
                          <Link href={`/schools/${row.schoolId}`} className="font-bold text-[var(--c-fg)] hover:text-[var(--c-accent)]">
                            {row.school}
                          </Link>
                          <span className="text-xs text-[var(--c-muted-fg)]">/</span>
                          <Link href={`/majors/${row.majorId}`} className="font-semibold text-[var(--c-fg-sub)] hover:text-[var(--c-accent)]">
                            {row.major}
                          </Link>
                          <Tag color={cat === '公办' ? 'green' : cat === '独立学院' ? 'purple' : 'default'} className="m-0 text-xs">
                            {cat}
                          </Tag>
                          <Tag color={isExclude ? 'blue' : 'orange'} className="m-0 text-xs">
                            {isExclude ? '除外大类后不限' : '需满足前置条件'}
                          </Tag>
                        </div>
                        <p className="text-xs leading-5 text-[var(--c-fg-sub)]">
                          <span className="font-medium text-[var(--c-fg)]">简章原文：</span>
                          {row.scope}
                        </p>
                      </div>
                      <div className="tnum shrink-0 text-left text-xs sm:text-right">
                        <span className="font-mono text-sm font-bold text-[var(--c-fg)]">{fmt(item.plan)} 人</span>
                        {row.planRatePct != null && (
                          <p className={cn('font-mono font-semibold', getRateTextClass(row.planRatePct))}>
                            计划/报 {row.planRatePct}%
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {/* 页底折叠展示「模糊/未公布口径待核实清单」（直达招办电话与官网） */}
          {!loading && hasUnmatchedVerify && (
            <UnmatchedVerifyPanel
              vague={result.unmatchedVague}
              unavailable={result.unmatchedUnavailable}
              schoolById={schoolById}
            />
          )}
      </div>
    </div>
  );
}
