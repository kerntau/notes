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
import { loadSchools, type SchoolEntity } from '@/lib/zsb/data';
import { matchesFuzzy } from '@/lib/zsb/fuzzy-match';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { useUrlParams } from '@/lib/use-url-params';
import { ActionLink } from '@/components/ui/action-link';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';
import { Segmented } from '@/components/ui/segmented';
import { cn } from '@/components/ui/cn';
import { SchoolTypeTag } from '@/components/zsb/plan-badges';

const DEFAULTS = { q: '', type: 'all', status: 'active', city: '', sort: 'latestPlan' };

export function SchoolDirectory({ initialRows }: { initialRows?: SchoolEntity[] }) {
  const { t, fmt, isEn, trCity, trSchool, trJuniorMajor } = useI18n();
  const hasInitial = Boolean(initialRows && initialRows.length > 0);
  const [rows, setRows] = useState<SchoolEntity[]>(() => initialRows ?? []);
  const [loading, setLoading] = useState(!hasInitial);
  const [error, setError] = useState<string | null>(null);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const { params, update } = useUrlParams(DEFAULTS);
  const { juniorMajor, enabled: hasJunior, readySummary, bySchool } = useEligibleSummary();

  useEffect(() => {
    if (hasInitial) return;
    let alive = true;
    loadSchools()
      .then((data) => { if (alive) setRows(data); })
      .catch((reason) => { if (alive) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [hasInitial]);

  const cities = useMemo(
    () => [...new Set(rows.map((row) => row.location).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), 'zh-CN'))
      .map((c) => ({ value: String(c), label: trCity(String(c)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, isEn],
  );

  const activeCount = useMemo(() => rows.filter((r) => r.isActive2026).length, [rows]);
  const stoppedCount = rows.length - activeCount;

  const filtered = useMemo(() => {
    const needle = params.q.trim().toLowerCase();
    return rows
      .filter((row) => {
        if (params.status === 'active' && !row.isActive2026) return false;
        if (params.status === 'stopped' && row.isActive2026) return false;
        if (params.type !== 'all' && row.type !== params.type) return false;
        if (params.city && row.location !== params.city) return false;
        if (onlyEligible && hasJunior && readySummary && !bySchool.has(row.id)) return false;
        if (needle) {
          if (!matchesFuzzy(needle, row.name, [trSchool(row.name), ...(row.aliases ?? []), row.location, trCity(row.location), row.type], row)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (params.sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
        if (params.sort === 'applicants') return (b.latestApplicants ?? -1) - (a.latestApplicants ?? -1);
        if (params.sort === 'rateAsc') return (a.latestPlanRate ?? 999) - (b.latestPlanRate ?? 999);
        if (params.sort === 'rateDesc') return (b.latestPlanRate ?? -1) - (a.latestPlanRate ?? -1);
        if (params.sort === 'majors') return b.latestMajorCount - a.latestMajorCount;
        return (b.latestPlan ?? -1) - (a.latestPlan ?? -1);
      });
  }, [rows, params, onlyEligible, hasJunior, readySummary, bySchool, trSchool, trCity]);

  const dirty =
    params.q !== '' ||
    params.type !== 'all' ||
    params.status !== 'active' ||
    params.city !== '' ||
    params.sort !== 'latestPlan' ||
    onlyEligible;

  const groups = useMemo(() => {
    if (params.type !== 'all' || params.status === 'stopped') return [{ title: '', list: filtered }];
    return [
      { title: t('公办本科院校', 'Public Universities'), list: filtered.filter((s) => s.type === '公办') },
      { title: t('民办本科院校', 'Private Universities'), list: filtered.filter((s) => s.type !== '公办') },
    ].filter((g) => g.list.length > 0);
  }, [filtered, params.type, params.status, t]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 政务筛选工具卡片 */}
      <div className="civic-card space-y-2.5 p-3.5 sm:space-y-3 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <Input
            showClear
            prefix={<Search size={15} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
            placeholder={t('搜院校名称、简拼（如 hbsf）或城市', 'University, pinyin (hbsf), or city')}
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
                { value: 'active', label: rows.length ? t(`2026在招 (${activeCount})`, `2026 Active (${activeCount})`) : t('2026在招', '2026 Active') },
                { value: 'all', label: rows.length ? t(`全部 (${rows.length})`, `All (${rows.length})`) : t('全部', 'All') },
                { value: 'stopped', label: rows.length ? t(`已停招 (${stoppedCount})`, `Discontinued (${stoppedCount})`) : t('已停招', 'Discontinued') },
              ]}
            />
          </div>

          <div className="w-full sm:w-auto">
            <Segmented
              value={params.type}
              onChange={(val) => update({ type: String(val) })}
              mobileBlock
              options={[
                { value: 'all', label: t('全部', 'All') },
                { value: '公办', label: t('公办', 'Public') },
                { value: '民办', label: t('民办', 'Private') },
              ]}
            />
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <Select
              showClear
              placeholder={t('全部城市', 'All Cities')}
              value={params.city || undefined}
              optionList={cities}
              onChange={(val) => update({ city: val ? String(val) : '' })}
              className="w-full sm:w-[136px]"
            />

            <Select
              value={params.sort}
              optionList={[
                { value: 'latestPlan', label: t('按 2026 计划', '2026 Quota') },
                { value: 'applicants', label: t('按 2026 报名人数', '2026 Applicants') },
                { value: 'rateAsc', label: t('竞争最激烈优先', 'Most Competitive') },
                { value: 'rateDesc', label: t('上岸机会高优先', 'Highest Odds') },
                { value: 'majors', label: t('按招生专业数', 'Most Majors') },
                { value: 'name', label: t('按名称', 'By Name') },
              ]}
              onChange={(val) => update({ sort: val ? String(val) : 'latestPlan' })}
              className="w-full sm:w-[168px]"
            />
          </div>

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

        <div className="tnum flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[var(--c-border)] pt-2.5 text-xs sm:gap-x-4 sm:pt-3 sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:gap-3">
            <span className="font-semibold text-[var(--c-fg)]">
              {loading ? t('载入中…', 'Loading…') : t(`共 ${filtered.length} 所院校`, `${filtered.length} universities`)}
            </span>
            {hasJunior && (
              <>
                <span className="hidden h-3.5 w-px bg-[var(--c-border-strong)] sm:inline-block" aria-hidden />
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--c-accent)]">
                  {t(`已联动「${juniorMajor}」`, `Linked: ${trJuniorMajor(juniorMajor)}`)}
                  {readySummary ? t(`，可报 ${bySchool.size} 校`, `, ${bySchool.size} eligible`) : t('，计算中…', ', calculating…')}
                </span>
                <Checkbox checked={onlyEligible} onChange={(checked) => setOnlyEligible(checked)}>
                  <span className="text-xs font-medium text-[var(--c-fg)] sm:text-sm">{t('仅看我可报', 'Eligible Only')}</span>
                </Checkbox>
                <ActionLink href="/eligible">{t('切换', 'Change')}</ActionLink>
              </>
            )}
          </div>
          <RateLegend />
        </div>
      </div>

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="civic-card p-4 sm:p-5">
              <Skeleton rows={3} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('没有匹配的院校', 'No matching universities')}
          description={t('尝试切换招生状态、取消「仅看我可报」或更换关键词。', 'Try changing recruitment status, disabling Eligible Only, or adjusting your search.')}
        />
      ) : (
        <div className="space-y-6 sm:space-y-8">
          {groups.map((group) => (
            <section key={group.title || 'all'} className="space-y-3 sm:space-y-4">
              {group.title && (
                <div className="flex items-baseline justify-between border-b border-[var(--c-border)] pb-2 sm:pb-2.5">
                  <h2 className="text-base font-bold text-[var(--c-fg)] sm:text-lg">
                    {group.title}
                  </h2>
                  <span className="tnum rounded-sm bg-[var(--c-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--c-fg-sub)]">
                    {t(`${group.list.length} 所`, `${group.list.length}`)}
                  </span>
                </div>
              )}

              {/* 现代政务克制圆角高校卡片网格 */}
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {group.list.map((school) => {
                  const tuitionLabel = school.tuitionRange
                    ? school.tuitionRange[0] === school.tuitionRange[1]
                      ? isEn ? `¥${fmt(school.tuitionRange[0])}/yr` : `${fmt(school.tuitionRange[0])} 元/年`
                      : isEn ? `¥${fmt(school.tuitionRange[0])}–${fmt(school.tuitionRange[1])}` : `${fmt(school.tuitionRange[0])}–${fmt(school.tuitionRange[1])} 元`
                    : school.type === '公办' ? t('约 4,000–5,850 元', '~¥4,000–5,850') : t('约 1.5–2.8 万元', '~¥15k–28k');
                  const changes = school.latestChanges ?? null;
                  const eligibleHit = hasJunior && readySummary ? bySchool.get(school.id) : undefined;

                  return (
                    <Link
                      key={school.id}
                      href={`/schools/${school.id}`}
                      className="civic-card civic-card-hover group flex h-full min-w-0 flex-col justify-between gap-4 p-4 sm:p-5"
                    >
                      <div className="flex items-start gap-3">
                        <SchoolEmblem
                          schoolId={school.id}
                          badge={school.badge}
                          name={school.name}
                          type={school.type}
                          size="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate text-base font-semibold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                              {trSchool(school.name)}
                            </h3>
                            {!school.isActive2026 ? (
                              <span className="inline-flex shrink-0 items-center rounded-sm bg-[var(--c-amber-soft)] px-2 py-0.5 text-xs font-medium leading-4 text-[var(--c-amber)]">
                                {t('已停招', 'Paused')}
                              </span>
                            ) : (
                              <SchoolTypeTag type={school.type} />
                            )}
                          </div>
                          <p className="tnum mt-1 truncate text-sm text-[var(--c-muted-fg)]">
                            <span>{trCity(school.location)}</span>
                            <span className="mx-1.5 text-[var(--c-border-strong)]" aria-hidden>/</span>
                            <span>{tuitionLabel}</span>
                          </p>
                        </div>
                      </div>

                      <div className="tnum grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md bg-[var(--c-surface)]/75 py-2.5 text-center">
                        <div className="min-w-0 px-2">
                          <p className="truncate text-xs text-[var(--c-muted-fg)]">
                            {isEn ? 'Quota' : `${school.lastYear ?? 2026} 计划`}
                          </p>
                          <p className="mt-0.5 text-base font-semibold text-[var(--c-fg)]">{fmt(school.latestPlan)}</p>
                        </div>
                        <div className="min-w-0 px-2">
                          <p className="truncate text-xs text-[var(--c-muted-fg)]">
                            {isEn ? 'Apps' : `${school.lastYear ?? 2026} 报名`}
                          </p>
                          <p className="mt-0.5 text-base font-semibold text-[var(--c-fg)]">{fmt(school.latestApplicants)}</p>
                        </div>
                        <div className="min-w-0 px-2">
                          <p className="truncate text-xs text-[var(--c-muted-fg)]">{t('计划/报名', 'Ratio')}</p>
                          <p className={cn('mt-0.5 text-base font-semibold', getRateTextClass(school.latestPlanRate))}>
                            {school.latestPlanRate != null ? `${school.latestPlanRate}%` : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="tnum flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[var(--c-muted-fg)]">
                          <span>
                            {isEn ? (
                              <>
                                {school.lastYear ?? 2026}: <strong className="font-medium text-[var(--c-fg)]">{school.latestMajorCount}</strong> majors
                                {school.scoreMinRange2026 ? `, Min ${school.scoreMinRange2026[0]}–${school.scoreMinRange2026[1]}` : ''}
                              </>
                            ) : (
                              <>
                                {school.lastYear ?? 2026} 招 <strong className="font-medium text-[var(--c-fg)]">{school.latestMajorCount}</strong> 专业
                                {school.scoreMinRange2026 ? `，最低 ${school.scoreMinRange2026[0]}–${school.scoreMinRange2026[1]} 分` : ''}
                              </>
                            )}
                          </span>
                          {changes?.planDelta != null && changes.planDelta !== 0 && (
                            <span
                              className={cn(
                                'text-xs font-medium',
                                changes.planDelta > 0 ? 'text-[var(--c-emerald)]' : 'text-[var(--c-amber)]',
                              )}
                            >
                              {changes.planDelta > 0 ? `+${changes.planDelta}` : changes.planDelta}{t('人', '')}
                              {changes.planDeltaPct != null ? ` (${changes.planDeltaPct > 0 ? `+${changes.planDeltaPct}%` : `${changes.planDeltaPct}%`})` : ''}
                            </span>
                          )}
                          {eligibleHit && (
                            <span className="inline-flex items-center rounded-sm bg-[var(--c-accent-soft)] px-2 py-0.5 text-xs font-medium leading-4 text-[var(--c-accent)]">
                              {t(`可报 ${eligibleHit.count} 专业`, `${eligibleHit.count} eligible`)}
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
          ))}
        </div>
      )}
    </div>
  );
}
