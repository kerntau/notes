'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/lib/i18n';
import { loadMajors, type MajorEntity } from '@/lib/zsb/data';
import { matchesFuzzy } from '@/lib/zsb/fuzzy-match';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { useUrlParams } from '@/lib/use-url-params';
import { ActionLink } from '@/components/ui/action-link';
import { CategoryGlyph, MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegendTip } from '@/components/ui/rate-legend';
import { Segmented } from '@/components/ui/segmented';
import { cn } from '@/components/ui/cn';

const DEFAULTS = { q: '', category: '', status: 'active', sort: 'latestPlan' };

export function MajorDirectory({ initialRows }: { initialRows?: MajorEntity[] }) {
  const { t, fmt, isEn, trCategory, trMajor, trCourse, trJuniorMajor } = useI18n();
  const hasInitial = Boolean(initialRows && initialRows.length > 0);
  const [rows, setRows] = useState<MajorEntity[]>(() => initialRows ?? []);
  const [loading, setLoading] = useState(!hasInitial);
  const [error, setError] = useState<string | null>(null);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const { params, update } = useUrlParams(DEFAULTS);
  const { juniorMajor, enabled: hasJunior, readySummary, byMajor } = useEligibleSummary();

  useEffect(() => {
    if (hasInitial) return;
    let alive = true;
    loadMajors()
      .then((data) => { if (alive) setRows(data); })
      .catch((reason) => { if (alive) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [hasInitial]);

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
        if (onlyEligible && hasJunior && readySummary && !byMajor.has(row.id)) return false;
        if (needle) {
          if (!matchesFuzzy(needle, row.name, [trMajor(row.name), row.code, row.majorCategory, trCategory(row.majorCategory), ...row.topCourses, ...row.topCourses.map((c) => trCourse(c))], row)) {
            return false;
          }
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
  }, [poolByStatus, params, onlyEligible, hasJunior, readySummary, byMajor, trMajor, trCategory, trCourse]);

  const dirty =
    params.q !== '' ||
    params.category !== '' ||
    params.status !== 'active' ||
    params.sort !== 'latestPlan' ||
    onlyEligible;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 政务筛选工具卡片 */}
      <div className="civic-card space-y-3 p-4 sm:space-y-3.5 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <Input
            showClear
            prefix={<Search size={15} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
            placeholder={t('搜本科专业、简拼（如 jsj）或代码', 'Major, pinyin (jsj), or code')}
            value={params.q}
            onChange={(val) => update({ q: val })}
            className="w-full sm:min-w-[240px] sm:flex-1"
          />

          <div className="w-full sm:w-auto">
            <Segmented
              value={params.status}
              onChange={(val) => update({ status: String(val) })}
              mobileBlock
              options={[
                { value: 'active', label: t(`2026在招 (${activeTotal || '—'})`, `2026 Active (${activeTotal || '—'})`) },
                { value: 'all', label: t(`全部历史 (${rows.length || '—'})`, `All History (${rows.length || '—'})`) },
              ]}
            />
          </div>

          <Select
            value={params.sort}
            optionList={[
              { value: 'latestPlan', label: t('按 2026 计划', '2026 Quota') },
              { value: 'applicants', label: t('按 2026 报名人数', '2026 Applicants') },
              { value: 'rateDesc', label: t('按计划/报名比', 'Quota/App Ratio') },
              { value: 'schools', label: t('按 2026 招生校数', '2026 Schools') },
              { value: 'publicSchools', label: t('按公办校数优先', 'Most Public Schools') },
              { value: 'total', label: t('按历年累计计划', 'Cumulative Quota') },
              { value: 'name', label: t('按名称', 'By Name') },
            ]}
            onChange={(val) => update({ sort: val ? String(val) : 'latestPlan' })}
            className="w-full sm:w-[168px]"
          />

          {dirty && (
            <Button
              variant="ghost"
              icon={<RotateCcw size={14} strokeWidth={1.85} aria-hidden />}
              onClick={() => {
                setOnlyEligible(false);
                update(DEFAULTS);
              }}
            >
              {t('重置', 'Reset')}
            </Button>
          )}
        </div>

        {categoryCounts.length > 0 && (
          <div className="scroll-x-thin -mx-1 flex flex-nowrap items-center gap-1.5 border-t border-[var(--c-border)] px-1 pt-2.5 sm:mx-0 sm:flex-wrap sm:gap-2 sm:px-0 sm:pt-3">
            <button
              type="button"
              aria-pressed={params.category === ''}
              onClick={() => update({ category: '' })}
              className={cn(
                'tnum inline-flex min-h-[30px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-sm border px-2.5 py-0.5 text-xs font-medium transition-colors',
                params.category === ''
                  ? 'border-[var(--c-navy)] bg-[var(--c-navy)] text-white dark:border-[var(--c-accent)] dark:bg-[var(--c-accent)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:border-[var(--c-navy)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-navy)] dark:hover:border-[var(--c-accent)] dark:hover:text-[var(--c-accent)]',
              )}
            >
              {t(`全部门类 (${poolByStatus.length})`, `All Disciplines (${poolByStatus.length})`)}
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
                    'tnum inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm border px-2.5 py-0.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-[var(--c-navy)] bg-[var(--c-navy)] text-white dark:border-[var(--c-accent)] dark:bg-[var(--c-accent)]'
                      : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)] hover:border-[var(--c-navy)] hover:bg-[var(--c-accent-soft)] hover:text-[var(--c-navy)] dark:hover:border-[var(--c-accent)] dark:hover:text-[var(--c-accent)]',
                  )}
                >
                  <CategoryGlyph category={c.name} size={13} active={active} />
                  <span>{trCategory(c.name)} ({c.count})</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="tnum flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[var(--c-border)] pt-2.5 text-xs sm:gap-x-4 sm:pt-3 sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:gap-3">
            <span className="font-semibold text-[var(--c-fg)]">
              {loading ? t('载入中…', 'Loading…') : t(`共 ${filtered.length} 个本科专业`, `${filtered.length} bachelor majors`)}
            </span>
            {hasJunior && (
              <>
                <span className="hidden h-3.5 w-px bg-[var(--c-border-strong)] sm:inline-block" aria-hidden />
                <span className="inline-flex items-center rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                  {t(`已联动「${juniorMajor}」`, `Linked: ${trJuniorMajor(juniorMajor)}`)}
                  {readySummary ? t(`，可报 ${byMajor.size} 个专业`, `, ${byMajor.size} eligible`) : t('，计算中…', ', calculating…')}
                </span>
                <Checkbox checked={onlyEligible} onChange={(checked) => setOnlyEligible(checked)}>
                  <span className="text-xs font-medium text-[var(--c-fg)] sm:text-sm">{t('仅看我可报', 'Eligible Only')}</span>
                </Checkbox>
                <ActionLink href="/eligible">{t('切换', 'Change')}</ActionLink>
              </>
            )}
          </div>
          <RateLegendTip label={t('计划/报名比色阶', 'Ratio Scale')} />
        </div>
      </div>

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="civic-card p-5">
              <Skeleton rows={3} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('没有匹配的专业', 'No matching majors')}
          description={t('尝试清空学科筛选、取消「仅看我可报」或更换关键词。', 'Try clearing discipline filters, disabling Eligible Only, or using another keyword.')}
        />
      ) : (
        <section aria-labelledby="major-dir-list-title">
          <h2 id="major-dir-list-title" className="sr-only">
            {t('本科招生专业列表', 'Bachelor Majors List')}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((major) => {
              const eligibleHit = hasJunior && readySummary ? byMajor.get(major.id) : undefined;
              const totalSch = Math.max(1, major.latestPublicSchools + major.latestPrivateSchools);
              const pubPct = Math.round((major.latestPublicSchools / totalSch) * 100);

              return (
                <Link
                  key={major.id}
                  href={`/majors/${major.id}`}
                  className="civic-card civic-card-hover group flex h-full min-w-0 flex-col justify-between gap-4 p-4 sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MajorCategoryBadge name={major.name} category={major.majorCategory} size="md" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-base font-semibold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                          {trMajor(major.name)}
                        </h3>
                        {major.majorCategory && (
                          <span className="shrink-0 rounded-sm bg-[var(--c-surface)] px-2 py-0.5 text-xs font-medium text-[var(--c-fg-sub)]">
                            {trCategory(major.majorCategory)}
                          </span>
                        )}
                      </div>
                      <p className="tnum text-sm text-[var(--c-muted-fg)]">
                        <span>{major.code ?? t('代码未公布', 'Code N/A')}</span>
                        <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>/</span>
                        <span>{t(`在招 ${major.yearCount} 年`, `${major.yearCount} yrs`)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-2 border-y border-[var(--c-border)] py-2.5 text-sm">
                    <div className="tnum flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <span className="text-[var(--c-muted-fg)]">
                        {isEn ? (
                          <>
                            <strong className="font-medium text-[var(--c-emerald)]">{major.latestPublicSchools}</strong> Pub /{' '}
                            <strong className="font-medium text-[var(--c-fg-sub)]">{major.latestPrivateSchools}</strong> Pri
                          </>
                        ) : (
                          <>
                            公办 <strong className="font-medium text-[var(--c-emerald)]">{major.latestPublicSchools}</strong> 校 / 民办{' '}
                            <strong className="font-medium text-[var(--c-fg-sub)]">{major.latestPrivateSchools}</strong> 校
                          </>
                        )}
                      </span>
                      <span className="shrink-0 font-semibold text-[var(--c-fg)]">
                        {isEn ? `${major.lastYear ?? 2026}: ${fmt(major.latestPlan)}` : `${major.lastYear ?? 2026}年 ${fmt(major.latestPlan)} 人`}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--c-surface)]">
                      <div
                        className="h-full rounded-full bg-[var(--c-emerald)]"
                        style={{ width: `${pubPct}%` }}
                      />
                    </div>
                    {major.topCourses.length > 0 && (
                      <p className="truncate text-xs text-[var(--c-muted-fg)]">
                        {t('常见科目：', 'Common exams: ')}{major.topCourses.map((c) => trCourse(c)).join(isEn ? ', ' : '、')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="tnum flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[var(--c-muted-fg)]">
                      {major.latestApplicants != null ? (
                        <span>
                          {isEn ? (
                            <>
                              {major.lastYear} Apps <strong className="font-medium text-[var(--c-fg)]">{fmt(major.latestApplicants)}</strong>
                            </>
                          ) : (
                            <>
                              {major.lastYear} 报名 <strong className="font-medium text-[var(--c-fg)]">{fmt(major.latestApplicants)}</strong> 人
                            </>
                          )}
                          {major.latestPlanRate != null && (
                            <>
                              <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>/</span>
                              <strong className={getRateTextClass(major.latestPlanRate)}>
                                {major.latestPlanRate}%
                              </strong>
                            </>
                          )}
                        </span>
                      ) : (
                        <span>
                          {isEn ? (
                            <>
                              Cumulative <strong className="font-medium text-[var(--c-fg)]">{fmt(major.planTotal)}</strong>, {major.schoolCount} schools
                            </>
                          ) : (
                            <>
                              历年累计 <strong className="font-medium text-[var(--c-fg)]">{fmt(major.planTotal)}</strong> 人，曾设 {major.schoolCount} 校
                            </>
                          )}
                        </span>
                      )}
                      {eligibleHit && (
                        <span className="inline-flex items-center rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium leading-4 text-[var(--c-accent)]">
                          {t(`可报 ${eligibleHit.count} 校`, `${eligibleHit.count} eligible`)}
                        </span>
                      )}
                    </div>
                    <ChevronRight
                      size={16}
                      strokeWidth={1.85}
                      className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 [@media(hover:hover)]:group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]"
                      aria-hidden
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
