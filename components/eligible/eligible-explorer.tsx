'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Chip, Input, Skeleton } from '@heroui/react';
import {
  Banknote,
  BookOpen,
  Building2,
  CheckCircle2,
  CircleDot,
  ExternalLink,
  FileText,
  Landmark,
  Layers,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Users,
  FolderTree,
} from 'lucide-react';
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
import { HeroCheckbox, HeroSearch, HeroSelect, HeroTabs } from '@/components/ui/hero-controls';
import { getVocationalCategoryStyle, MajorCategoryBadge, SchoolEmblem } from '@/components/ui/domain-badges';
import { PlanHistoryStrip } from '@/components/ui/plan-history-strip';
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
  { value: 'rate', label: '按计划/报名比（高→低）' },
  { value: 'applicants', label: '按报名人数' },
  { value: 'yoy', label: '按扩招幅度' },
  { value: 'tuition', label: '按学费从低到高' },
];
const HOT = ['护理', '计算机应用技术', '学前教育', '会计', '电子商务', '机电一体化技术'];

type GroupMode = 'major' | 'schoolType' | 'course' | 'flat';
type SortMode = 'plan' | 'yoy' | 'rate' | 'applicants' | 'tuition';

const URL_DEFAULTS = { major: '', year: '2026', track: '', type: '', city: '', category: '' };

function sortList(items: QueryItem[], sort: SortMode): QueryItem[] {
  return [...items].sort((a, b) => {
    if (sort === 'yoy') return (b.yoyPct ?? -9999) - (a.yoyPct ?? -9999) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'rate') return (b.row.planRatePct ?? -1) - (a.row.planRatePct ?? -1) || (b.plan ?? -1) - (a.plan ?? -1);
    if (sort === 'applicants') return (b.row.applicantsNum ?? -1) - (a.row.applicantsNum ?? -1);
    if (sort === 'tuition') return (a.row.tuitionNum ?? 999999) - (b.row.tuitionNum ?? 999999);
    return (b.plan ?? -1) - (a.plan ?? -1);
  });
}

const MATCH_META: Record<MatchKey, { label: string; icon: typeof CheckCircle2; color: string; pill: string }> = {
  yes: {
    label: '专业明确可报',
    icon: CheckCircle2,
    color: 'text-[var(--c-emerald)]',
    pill: 'bg-[var(--c-emerald-soft)] text-[var(--c-emerald)]',
  },
  category: {
    label: '所属大类覆盖',
    icon: FolderTree,
    color: 'text-[var(--c-violet)]',
    pill: 'bg-[var(--c-violet-soft)] text-[var(--c-violet)]',
  },
  unrestricted: {
    label: '不限专业',
    icon: CircleDot,
    color: 'text-[var(--c-accent)]',
    pill: 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]',
  },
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
  const MatchIcon = matchInfo?.icon ?? null;
  const hasDetails = Boolean(row.scope || row.examBooks || row.examLine || row.examQuestionLimit || row.note);

  return (
    <li className="px-4 py-4 transition-[background-color] duration-150 hover:bg-[var(--c-bg)]/80">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <Link href={`/schools/${row.schoolId}`} className="mt-0.5 shrink-0">
            <SchoolEmblem schoolId={row.schoolId} badge={row.schoolBadge} name={row.school} type={row.type} size="md" />
          </Link>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/schools/${row.schoolId}`}
                className="text-base font-bold text-[var(--c-fg)] transition-[color] duration-150 hover:text-[var(--c-accent)]"
              >
                {row.school}
              </Link>
              {showMajor && (
                <>
                  <span className="text-xs text-[var(--c-muted-fg)]">/</span>
                  <Link
                    href={`/majors/${row.majorId}`}
                    className="text-base font-semibold text-[var(--c-fg-sub)] transition-[color] duration-150 hover:text-[var(--c-accent)]"
                  >
                    {row.major}
                  </Link>
                </>
              )}
              {row.type && (
                <Chip size="sm" variant="soft" color={row.type === '公办' ? 'success' : 'default'}>
                  {row.type}
                </Chip>
              )}
              {matchInfo && MatchIcon && (
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', matchInfo.pill)}>
                  <MatchIcon size={12} strokeWidth={2} aria-hidden />
                  <span>{matchInfo.label}{item.matchReason ? ` · ${item.matchReason}` : ''}</span>
                </span>
              )}
              {row.majorCategory && (
                <span className="rounded-sm bg-[var(--c-surface)] px-1.5 py-0.5 text-xs text-[var(--c-muted-fg)]">
                  {row.majorCategory}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--c-muted-fg)]">
              {row.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} strokeWidth={1.7} aria-hidden />
                  <span>{row.location}</span>
                </span>
              )}
              <span className="tnum inline-flex items-center gap-1">
                <Banknote size={12} strokeWidth={1.7} aria-hidden />
                <span>学费 {row.tuitionNum ? `${row.tuitionNum.toLocaleString('zh-CN')} 元/年` : (row.tuition || '按同专业本科标准')}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--c-fg-sub)]">
                <BookOpen size={12} strokeWidth={1.7} className="text-[var(--c-muted-fg)]" aria-hidden />
                <span>
                  {row.examPublicCourse ? '英语 + ' : ''}
                  {course}
                  {row.examTotalScoreNum ? `（总分 ${row.examTotalScoreNum}）` : ''}
                </span>
              </span>
              {row.applicantsNum != null ? (
                <span className="tnum inline-flex items-center gap-1 font-medium text-[var(--c-fg-sub)]">
                  <Users size={12} strokeWidth={1.7} className="text-[var(--c-accent)]" aria-hidden />
                  <span>
                    报名 <strong className="text-[var(--c-fg)]">{fmt(row.applicantsNum)}</strong> 人
                    {row.planRatePct != null && (
                      <>
                        {' · 计划/报名 '}
                        <strong
                          className={
                            row.planRatePct < 25
                              ? 'text-[var(--c-amber)]'
                              : row.planRatePct >= 65
                                ? 'text-[var(--c-emerald)]'
                                : 'text-[var(--c-accent)]'
                          }
                        >
                          {row.planRatePct}%
                        </strong>
                      </>
                    )}
                    {row.admittedNum != null ? ` · 录取 ${fmt(row.admittedNum)}` : ''}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Users size={12} strokeWidth={1.7} aria-hidden />
                  <span>报名人数未公布</span>
                </span>
              )}
              {item.yoyPct !== null && (
                <span
                  className={cn(
                    'tnum inline-flex items-center gap-0.5 font-semibold',
                    item.yoyPct > 0 ? 'text-[var(--c-emerald)]' : item.yoyPct < 0 ? 'text-[var(--c-amber)]' : 'text-[var(--c-muted-fg)]',
                  )}
                >
                  {item.yoyPct > 0 ? <TrendingUp size={12} strokeWidth={1.9} aria-hidden /> : item.yoyPct < 0 ? <TrendingDown size={12} strokeWidth={1.9} aria-hidden /> : null}
                  <span>同比 {item.yoyPct > 0 ? `+${item.yoyPct}%` : `${item.yoyPct}%`}</span>
                </span>
              )}
            </div>

            {/* 历年分专业人数序列（直观看出扩招/缩招/停招趋势） */}
            <PlanHistoryStrip
              history={row.history}
              activeYear={year}
              mode={track === 'regular' ? 'regular' : 'total'}
              maxRecent={5}
            />

            {hasDetails && (
              <details className="min-w-0 pt-0.5">
                <summary className="inline-flex max-w-full items-center gap-1.5 text-xs text-[var(--c-muted-fg)] transition-[color] duration-150 hover:text-[var(--c-fg)]">
                  <FileText size={12} strokeWidth={1.7} className="shrink-0" aria-hidden />
                  <span className="truncate">
                    {row.scope ? `报考范围与教材：${row.scope}` : '查看参考教材、单科线与简章详情'}
                  </span>
                </summary>
                <div className="mt-2 space-y-2 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 text-xs leading-5">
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
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <span className="tnum text-[var(--c-muted-fg)]">
                      {year} 分项：普通 {fmt(row.planRegularNum)} · 专项 {fmt(row.planSpecialNum)} · 退役 {fmt(row.planVeteranNum)} · 技能 {fmt(row.planSkillNum)}
                    </span>
                    {row.sourceUrl && (
                      <a
                        href={row.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] hover:underline"
                      >
                        <span>官方/简章来源</span>
                        <ExternalLink size={11} strokeWidth={1.8} aria-hidden />
                      </a>
                    )}
                  </div>
                </div>
              </details>
            )}
          </div>
        </div>

        <div className="tnum flex shrink-0 items-baseline justify-between border-t border-[var(--c-border)] pt-2 sm:block sm:border-0 sm:pt-0 sm:text-right">
          <div className="text-xl font-bold tracking-tight text-[var(--c-fg)]">
            {item.plan !== null ? item.plan.toLocaleString('zh-CN') : '—'}
            <span className="ml-0.5 text-xs font-normal text-[var(--c-muted-fg)]">人</span>
          </div>
          <div className="text-xs text-[var(--c-muted-fg)]">
            {trackShort}计划{item.prevPlan !== null ? ` · 上年 ${item.prevPlan.toLocaleString('zh-CN')}` : ''}
          </div>
        </div>
      </div>
    </li>
  );
}

export function EligibleExplorer() {
  const { params, update } = useUrlParams(URL_DEFAULTS);
  const { ready, prefs, setPrefs } = useZsbPrefs();

  const [input, setInput] = useState('');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [raw, setRaw] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [groupMode, setGroupMode] = useState<GroupMode>('major');
  const [sortMode, setSortMode] = useState<SortMode>('plan');
  const [filters, setFilters] = useState<QueryFilters>(INITIAL_FILTERS);
  const [vocIndex, setVocIndex] = useState<VocationalIndex | null>(null);
  const [vocGroups, setVocGroups] = useState<VocationalCategoryGroup[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerCat, setPickerCat] = useState('51');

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
  const suggestions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [] as { name: string; meta: string }[];
    const seen = new Set<string>();
    const out: { name: string; meta: string }[] = [];
    if (vocIndex) {
      for (const it of vocIndex.items) {
        const aliasHit = (it.aliases ?? []).find((a) => a.toLowerCase().includes(q));
        if (it.name.toLowerCase().includes(q) || it.code.toLowerCase().startsWith(q) || aliasHit) {
          if (seen.has(it.name)) continue;
          seen.add(it.name);
          out.push({
            name: it.name,
            meta: `${it.code} · ${it.majorClass}${aliasHit ? ` · 原「${aliasHit}」` : ''}`,
          });
          if (out.length >= 8) break;
        }
      }
    }
    for (const i of juniorDict) {
      if (out.length >= 10) break;
      if (seen.has(i.name) || !i.name.toLowerCase().includes(q)) continue;
      seen.add(i.name);
      out.push({ name: i.name, meta: `简章原文 ${i.count} 处` });
    }
    return out;
  }, [juniorDict, input, vocIndex]);

  const resolved = useMemo(
    () => (juniorMajor.length >= 2 ? resolveJuniorMajor(juniorMajor, vocIndex) : null),
    [juniorMajor, vocIndex],
  );

  const allItems = useMemo(
    () => buildItems(raw, year, track, juniorMajor, vocIndex),
    [raw, year, track, juniorMajor, vocIndex],
  );
  const activeFilters = useMemo<QueryFilters>(() => ({ ...filters, juniorMajor, track }), [filters, juniorMajor, track]);
  const result = useMemo(() => runQuery(allItems, activeFilters), [allItems, activeFilters]);
  const sorted = useMemo(() => sortList(result.list, sortMode), [result.list, sortMode]);

  const grouped = useMemo(() => {
    if (groupMode === 'flat') return [{ key: 'all', title: '', sub: '', href: '', items: sorted }];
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
        const seats = g.items.reduce((s, i) => s + (i.plan && i.plan > 0 ? i.plan : 0), 0);
        const schools = new Set(g.items.map((i) => i.row.schoolId)).size;
        return { key, title: g.title, href: g.href, sub: `${schools} 校 · ${seats.toLocaleString('zh-CN')} 人`, items: g.items };
      })
      .sort((a, b) => {
        if (a.key === '专业课未公布') return 1;
        if (b.key === '专业课未公布') return -1;
        return b.items.length - a.items.length;
      });
  }, [sorted, groupMode]);

  const applyMajor = (val: string) => {
    const cleaned = val.trim();
    setInput(cleaned);
    setSuggestOpen(false);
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

  return (
    <div className="space-y-6">
      {/* 顶部查找卡 */}
      <div className="ui-surface space-y-3 rounded-lg p-4 sm:p-5">
        <form
          className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto_108px_auto]"
          onSubmit={(e) => { e.preventDefault(); applyMajor(input); }}
        >
          <div className="relative">
            <label htmlFor="zsb-major-q" className="mb-1.5 block text-xs leading-4 font-semibold text-[var(--c-fg-sub)]">
              专科专业（仅匹配简章明确可报与不限专业）
            </label>
            <div className="relative">
              <Search size={15} strokeWidth={1.8} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--c-muted-fg)]" aria-hidden />
              <Input
                id="zsb-major-q"
                fullWidth
                value={input}
                onFocus={() => setSuggestOpen(true)}
                onBlur={() => setTimeout(() => setSuggestOpen(false), 150)}
                onChange={(e) => { setInput(e.target.value); setSuggestOpen(true); }}
                placeholder="输入专科专业，如：护理、计算机应用技术（留空看全省计划）"
                className="h-10 rounded-md border border-[var(--c-border-strong)] bg-[var(--c-card)] pr-3 pl-9 text-sm shadow-none transition-[border-color] duration-150 focus:border-[var(--c-accent)]"
              />
            </div>
            {suggestOpen && suggestions.length > 0 && (
              <ul className="ui-elevated absolute right-0 left-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-md p-1">
                {suggestions.map((s) => (
                  <li key={s.name}>
                    <button
                      type="button"
                      onMouseDown={() => applyMajor(s.name)}
                      className="flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-xs transition-[background-color] duration-150 hover:bg-[var(--c-muted)]"
                    >
                      <span className="font-medium text-[var(--c-fg)]">{s.name}</span>
                      <span className="tnum text-[var(--c-muted-fg)]">{s.meta}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-xs leading-4 font-semibold text-[var(--c-fg-sub)]">考生类别</p>
            <HeroTabs
              value={track}
              onChange={(v) => applyTrack(v as Track)}
              ariaLabel="考生类别"
              items={TRACKS.map((t) => ({ value: t.value, label: t.short }))}
            />
          </div>

          <HeroSelect label="参考年份" size="md" value={String(year)} options={YEARS} onChange={applyYear} />

          <Button type="submit" variant="primary" className="h-10 rounded-md px-5 text-sm font-semibold transition-transform duration-150 active:scale-[0.97]">
            查询
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="mr-1 text-[var(--c-muted-fg)]">常用专科：</span>
          {HOT.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => applyMajor(name)}
              className={cn(
                'rounded-full border px-2.5 py-0.5 transition-colors duration-150',
                juniorMajor === name
                  ? 'border-[var(--c-accent)] bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:border-[var(--c-border-strong)] hover:text-[var(--c-fg)]',
              )}
            >
              {name}
            </button>
          ))}
          {juniorMajor && (
            <button
              type="button"
              onClick={() => applyMajor('')}
              className="ml-1 text-[var(--c-muted-fg)] hover:text-[var(--c-fg)] hover:underline"
            >
              清空并看全部
            </button>
          )}
          <button
            type="button"
            onClick={() => setPickerOpen((v) => !v)}
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-[var(--c-accent)]/40 bg-[var(--c-accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--c-accent)] transition-colors hover:bg-[var(--c-accent)] hover:text-white"
          >
            <FolderTree size={12} strokeWidth={1.9} aria-hidden />
            <span>{pickerOpen ? '收起专业目录' : '按大类选专科专业（19 大类 · 811 个专业）'}</span>
          </button>
        </div>

        {resolved?.isStandard && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] px-3 py-2 text-xs text-[var(--c-fg-sub)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--c-fg)]">
              <CheckCircle2 size={13} strokeWidth={2} className="text-[var(--c-emerald)]" aria-hidden />
              已识别为教育部标准专科专业：
              <span className="font-mono">{resolved.code}</span> {resolved.name}
            </span>
            <span>专业类 <strong className="text-[var(--c-fg)]">{resolved.classCode} {resolved.majorClass}</strong></span>
            <span>大类 <strong className="text-[var(--c-fg)]">{resolved.categoryCode} {resolved.category}</strong></span>
            {resolved.aliases.length > 0 && <span>同时匹配旧称：{resolved.aliases.join('、')}</span>}
          </div>
        )}
        {juniorMajor.length >= 2 && vocIndex && resolved && !resolved.isStandard && (
          <p className="rounded-md bg-[var(--c-warn-bg)] px-3 py-2 text-xs text-[var(--c-warn-fg)]">
            「{juniorMajor}」不在教育部 2021 高职专业目录中，当前只按简章原文名称精确匹配，不会识别所属大类。建议点右上角「按大类选专科专业」选择标准名称。
          </p>
        )}

        {pickerOpen && vocGroups.length > 0 && (
          <div className="grid gap-3 rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] p-3 md:grid-cols-[220px_minmax(0,1fr)]">
            <ul className="max-h-[360px] space-y-0.5 overflow-y-auto pr-1">
              {vocGroups.map((g) => {
                const st = getVocationalCategoryStyle(g.categoryCode);
                const Icon = st.icon;
                const active = pickerCat === g.categoryCode;
                return (
                  <li key={g.categoryCode}>
                    <button
                      type="button"
                      onClick={() => setPickerCat(g.categoryCode)}
                      className={cn(
                        'flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors',
                        active ? 'bg-[var(--c-card)] font-semibold text-[var(--c-fg)] shadow-xs' : 'text-[var(--c-fg-sub)] hover:bg-[var(--c-muted)]',
                      )}
                    >
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <span
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                          style={{ backgroundColor: st.bg, borderColor: st.border, color: st.fg }}
                        >
                          <Icon size={13} strokeWidth={1.9} aria-hidden />
                        </span>
                        <span className="truncate">{g.categoryCode} {g.category}</span>
                      </span>
                      <span className="tnum shrink-0 text-[var(--c-muted-fg)]">{g.count}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
              {(vocGroups.find((g) => g.categoryCode === pickerCat)?.classes ?? []).map((cls) => (
                <div key={cls.classCode}>
                  <p className="mb-1.5 text-xs font-semibold text-[var(--c-fg)]">
                    <span className="font-mono text-[var(--c-muted-fg)]">{cls.classCode}</span> {cls.majorClass}
                    <span className="ml-1 font-normal text-[var(--c-muted-fg)]">（{cls.majors.length}）</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {cls.majors.map((m) => (
                      <button
                        key={m.code}
                        type="button"
                        title={`${m.code} ${m.name}`}
                        onClick={() => { applyMajor(m.name); setPickerOpen(false); }}
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-xs transition-colors',
                          juniorMajor === m.name
                            ? 'border-[var(--c-accent)] bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                            : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-fg-sub)] hover:border-[var(--c-accent)] hover:text-[var(--c-accent)]',
                        )}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && <ErrorState title="数据加载失败" message={error} />}

      {/* 左筛右看 */}
      <div className="grid items-start gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="ui-surface space-y-4 rounded-lg p-4 lg:sticky lg:top-[76px] lg:max-h-[calc(100vh-92px)] lg:overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[var(--c-border)] pb-2.5">
            <h2 className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[var(--c-fg)]">
              <SlidersHorizontal size={13} strokeWidth={1.9} className="text-[var(--c-accent)]" aria-hidden />
              <span>条件筛选</span>
            </h2>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 text-xs text-[var(--c-muted-fg)] transition-[color] duration-150 hover:text-[var(--c-accent)]"
            >
              <RotateCcw size={12} strokeWidth={1.75} aria-hidden /> 重置
            </button>
          </div>

          {juniorMajor && (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--c-fg-sub)]">确定可报范围</p>
              {(['yes', 'category', 'unrestricted'] as const).map((k) => {
                const active = filters.matchLevels.includes(k);
                const Icon = MATCH_META[k].icon;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleMatch(k)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-[background-color,color] duration-150',
                      active ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)] hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]',
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Icon size={13} strokeWidth={1.9} className={MATCH_META[k].color} aria-hidden />
                      <span>{MATCH_META[k].label}</span>
                    </span>
                    <span className="tnum">{result.matchCounts[k]}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--c-fg-sub)]">办学性质</p>
            {([
              ['all', '全部院校', Layers, 'text-[var(--c-muted-fg)]'],
              ['公办', '公办本科', Landmark, 'text-[var(--c-emerald)]'],
              ['民办', '民办本科', Building2, 'text-[var(--c-violet)]'],
            ] as const).map(([k, label, Icon, colorCls]) => {
              const active = filters.schoolType === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => { setFilters((p) => ({ ...p, schoolType: k })); update({ type: k === 'all' ? '' : k }); }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-[background-color,color] duration-150',
                    active ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-fg)]' : 'text-[var(--c-muted-fg)] hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]',
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon size={13} strokeWidth={1.85} className={colorCls} aria-hidden />
                    <span>{label}</span>
                  </span>
                  <span className="tnum">{result.typeCounts[k]}</span>
                </button>
              );
            })}
          </div>

          <HeroSelect
            label="学科门类"
            allowEmpty
            emptyLabel="全部门类"
            value={filters.category}
            options={result.categories.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }))}
            onChange={(category) => { setFilters((p) => ({ ...p, category })); update({ category }); }}
          />

          <HeroSelect
            label="所在城市"
            allowEmpty
            emptyLabel="全部城市"
            value={filters.city}
            options={result.cities.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }))}
            onChange={(city) => { setFilters((p) => ({ ...p, city })); update({ city }); }}
          />

          <HeroSelect
            label="学费上限"
            allowEmpty
            emptyLabel="不限学费"
            value={filters.maxTuition ? String(filters.maxTuition) : ''}
            options={TUITION}
            onChange={(v) => setFilters((p) => ({ ...p, maxTuition: v ? Number(v) : null }))}
          />

          <HeroSearch
            label="专业课关键词"
            placeholder="如：管理学、护理、C语言"
            value={filters.courseQuery}
            onChange={(courseQuery) => setFilters((p) => ({ ...p, courseQuery }))}
          />

          <HeroSearch
            label="校名或本科专业"
            placeholder="关键词过滤"
            value={filters.keyword}
            onChange={(keyword) => setFilters((p) => ({ ...p, keyword }))}
          />

          <div className="space-y-2.5 border-t border-[var(--c-border)] pt-3.5">
            <HeroCheckbox
              checked={filters.excludeMath}
              onChange={(excludeMath) => setFilters((p) => ({ ...p, excludeMath }))}
              label="排除考高数"
            />
            <HeroCheckbox
              checked={filters.onlyPositive}
              onChange={(onlyPositive) => setFilters((p) => ({ ...p, onlyPositive }))}
              label={`仅看${trackShort}有计划`}
            />
          </div>
        </aside>

        {/* 右侧结果区 */}
        <div className="min-w-0 space-y-4">
          <div className="ui-surface flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3">
            <p className="tnum text-sm text-[var(--c-muted-fg)]">
              <strong className="text-[var(--c-fg)]">{sorted.length}</strong> 条计划 ·{' '}
              <strong className="text-[var(--c-fg)]">{result.schools}</strong> 所院校 ·{' '}
              <strong className="text-[var(--c-accent)]">{result.seats.toLocaleString('zh-CN')}</strong> 人
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <HeroTabs
                value={groupMode}
                onChange={(v) => setGroupMode(v as GroupMode)}
                ariaLabel="分类方式"
                items={[
                  { value: 'major', label: '按专业' },
                  { value: 'schoolType', label: '按公办/民办' },
                  { value: 'course', label: '按科目' },
                  { value: 'flat', label: '平铺' },
                ]}
              />
              <HeroSelect
                ariaLabel="排序"
                size="md"
                value={sortMode}
                options={SORTS}
                onChange={(v) => setSortMode((v as SortMode) || 'plan')}
                className="w-[152px]"
              />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
            </div>
          ) : sorted.length === 0 ? (
            <EmptyState
              title="没有符合条件的招生计划"
              description="仅展示简章明确列出该专科专业（含官方旧称）、明确写出其所属专业类 / 大类，或不限专业的计划。可放宽城市、学费条件，或从专业目录选择标准名称。"
              action={
                <Button size="sm" variant="secondary" onPress={reset}>
                  重置筛选
                </Button>
              }
            />
          ) : (
            <div className="space-y-5">
              {grouped.map((g) => {
                const GroupIcon =
                  groupMode === 'major' ? BookOpen
                    : groupMode === 'course' ? Layers
                      : g.title.startsWith('公办') ? Landmark : Building2;
                return (
                  <section key={g.key} className="ui-surface overflow-hidden rounded-lg">
                    {g.title && (
                      <div className="flex items-center justify-between gap-2 border-b border-[var(--c-border)] bg-[var(--c-bg)]/80 px-4 py-2.5">
                        <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--c-fg)]">
                          {groupMode === 'major' ? (
                            <MajorCategoryBadge name={g.title} category={g.items[0]?.row.majorCategory} size="xs" />
                          ) : (
                            <GroupIcon size={15} strokeWidth={1.85} className="text-[var(--c-accent)]" aria-hidden />
                          )}
                          {g.href ? (
                            <Link href={g.href} className="hover:text-[var(--c-accent)] hover:underline">{g.title}</Link>
                          ) : g.title}
                        </h3>
                        <span className="tnum text-xs font-medium text-[var(--c-muted-fg)]">{g.sub}</span>
                      </div>
                    )}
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
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
