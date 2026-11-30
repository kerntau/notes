'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Checkbox, Input, Progress, Segmented, Select, Skeleton, Tag } from 'antd';
import { ChevronRight, RotateCcw, Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { loadMajors, type MajorEntity } from '@/lib/zsb/data';
import { matchesFuzzy } from '@/lib/zsb/fuzzy-match';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { useEligibleSummary } from '@/lib/zsb/use-eligible-summary';
import { useUrlParams } from '@/lib/use-url-params';
import { ActionLink } from '@/components/ui/action-link';
import { CategoryGlyph, MajorCategoryBadge } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { RateLegend } from '@/components/ui/rate-legend';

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
  }, [poolByStatus, params, onlyEligible, hasJunior, readySummary, byMajor]);

  const dirty =
    params.q !== '' ||
    params.category !== '' ||
    params.status !== 'active' ||
    params.sort !== 'latestPlan' ||
    onlyEligible;

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card size="small">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Input
              allowClear
              prefix={<Search size={14} strokeWidth={1.85} className="text-[var(--c-muted-fg)]" aria-hidden />}
              placeholder={t('搜本科专业、简拼(如 jsj/hlx)、代码或专业课', 'Search major, pinyin (e.g., jsj), code, or exam subject')}
              value={params.q}
              onChange={(e) => update({ q: e.target.value })}
              className="w-full sm:min-w-[220px] sm:flex-1"
            />

            <div className="scroll-x-thin max-w-full">
              <Segmented
                value={params.status}
                onChange={(val) => update({ status: String(val) })}
                options={[
                  { value: 'active', label: t(`2026在招 (${activeTotal || '—'})`, `2026 Active (${activeTotal || '—'})`) },
                  { value: 'all', label: t(`全部历史 (${rows.length || '—'})`, `All History (${rows.length || '—'})`) },
                ]}
              />
            </div>

            <Select
              value={params.sort}
              options={[
                { value: 'latestPlan', label: t('按 2026 计划', '2026 Quota') },
                { value: 'applicants', label: t('按 2026 报名人数', '2026 Applicants') },
                { value: 'rateDesc', label: t('按计划/报名比', 'Quota/App Ratio') },
                { value: 'schools', label: t('按 2026 招生校数', '2026 Schools') },
                { value: 'publicSchools', label: t('按公办校数优先', 'Most Public Schools') },
                { value: 'total', label: t('按历年累计计划', 'Cumulative Quota') },
                { value: 'name', label: t('按名称', 'By Name') },
              ]}
              onChange={(val) => update({ sort: val || 'latestPlan' })}
              className="w-full sm:w-[156px]"
            />

            {dirty && (
              <Button
                type="link"
                icon={<RotateCcw size={13} strokeWidth={1.85} aria-hidden />}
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
            <div className="scroll-x-thin flex items-center gap-1.5 border-t border-[var(--c-border)] pt-2.5 sm:flex-wrap">
              <Tag.CheckableTag
                checked={params.category === ''}
                onChange={() => update({ category: '' })}
                className="tnum shrink-0"
              >
                <span className="inline-flex items-center whitespace-nowrap">
                  {t(`全部门类 (${poolByStatus.length})`, `All Disciplines (${poolByStatus.length})`)}
                </span>
              </Tag.CheckableTag>
              {categoryCounts.map((c) => {
                const active = params.category === c.name;
                return (
                  <Tag.CheckableTag
                    key={c.name}
                    checked={active}
                    onChange={() => update({ category: active ? '' : c.name })}
                    className="tnum shrink-0"
                  >
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <CategoryGlyph category={c.name} size={13} active={active} />
                      <span>{trCategory(c.name)} ({c.count})</span>
                    </span>
                  </Tag.CheckableTag>
                );
              })}
            </div>
          )}

          <div className="tnum flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--c-border)] pt-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[var(--c-fg-sub)]">
                {loading ? t('载入中…', 'Loading…') : t(`共 ${filtered.length} 个本科专业`, `${filtered.length} bachelor majors`)}
              </span>
              {hasJunior && (
                <>
                  <span className="text-[var(--c-border-strong)]" aria-hidden>|</span>
                  <Tag color="blue" className="m-0 text-xs">
                    {t(`已联动「${juniorMajor}」`, `Linked: ${trJuniorMajor(juniorMajor)}`)}
                    {readySummary ? t(` · 可报 ${byMajor.size} 个专业`, ` · ${byMajor.size} eligible`) : t(' · 计算中…', ' · Calculating…')}
                  </Tag>
                  <Checkbox checked={onlyEligible} onChange={(e) => setOnlyEligible(e.target.checked)}>
                    <span className="text-xs font-medium text-[var(--c-fg)]">{t('仅看我可报', 'Eligible Only')}</span>
                  </Checkbox>
                  <ActionLink href="/eligible">{t('切换', 'Change')}</ActionLink>
                </>
              )}
            </div>
            <RateLegend />
          </div>
        </div>
      </Card>

      {error && <ErrorState message={error} />}

      {loading ? (
        <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><Skeleton active paragraph={{ rows: 3 }} /></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('没有匹配的专业', 'No matching majors')}
          description={t('尝试清空学科筛选、取消「仅看我可报」或更换关键词。', 'Try clearing discipline filters, disabling Eligible Only, or using another keyword.')}
        />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {filtered.map((major) => {
            const totalLP = Math.max(1, (major.latestPublicPlan ?? 0) + (major.latestPrivatePlan ?? 0));
            const pubPct = Math.round(((major.latestPublicPlan ?? 0) / totalLP) * 100);
            const eligibleHit = hasJunior && readySummary ? byMajor.get(major.id) : undefined;

            return (
              <Link key={major.id} href={`/majors/${major.id}`} className="@container group block h-full min-w-0">
                <Card hoverable className="h-full overflow-hidden" styles={{ body: { height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 } }}>
                  <div className="flex min-w-0 items-center gap-3">
                    <MajorCategoryBadge name={major.name} category={major.majorCategory} size="md" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-base font-bold text-[var(--c-fg)] transition-colors group-hover:text-[var(--c-accent)]">
                          {trMajor(major.name)}
                        </h3>
                        {major.majorCategory && (
                          <Tag className="m-0 shrink-0 text-xs">{trCategory(major.majorCategory)}</Tag>
                        )}
                      </div>
                      <p className="tnum text-xs text-[var(--c-muted-fg)]">
                        {major.code ?? t('代码未公布', 'Code N/A')} · {t(`在招 ${major.yearCount} 年`, `${major.yearCount} yrs`)}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-2 rounded-md bg-[var(--c-bg)] px-3.5 py-2.5 text-xs">
                    <div className="tnum flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <span className="text-[var(--c-muted-fg)]">
                        {isEn ? (
                          <>
                            <strong className="text-[var(--c-emerald)]">{major.latestPublicSchools}</strong> Pub ·{' '}
                            <strong className="text-[var(--c-fg-sub)]">{major.latestPrivateSchools}</strong> Pri
                          </>
                        ) : (
                          <>
                            公办 <strong className="text-[var(--c-emerald)]">{major.latestPublicSchools}</strong> 校 · 民办{' '}
                            <strong className="text-[var(--c-fg-sub)]">{major.latestPrivateSchools}</strong> 校
                          </>
                        )}
                      </span>
                      <span className="shrink-0 font-mono text-sm font-bold text-[var(--c-fg)]">
                        {isEn ? `${major.lastYear ?? 2026}: ${fmt(major.latestPlan)}` : `${major.lastYear ?? 2026}年 ${fmt(major.latestPlan)} 人`}
                      </span>
                    </div>
                    <Progress
                      percent={pubPct}
                      showInfo={false}
                      size={['100%', 6]}
                      strokeColor="var(--c-emerald)"
                      railColor="var(--c-border-strong)"
                      className="!m-0 !leading-none"
                    />
                    {major.topCourses.length > 0 && (
                      <p className="truncate text-xs text-[var(--c-muted-fg)]">
                        {t('常见科目：', 'Common exams: ')}{major.topCourses.map((c) => trCourse(c)).join(isEn ? ', ' : '、')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="tnum flex min-w-0 flex-wrap items-center gap-1.5 text-[var(--c-muted-fg)]">
                      {major.latestApplicants != null ? (
                        <span>
                          {isEn ? (
                            <>
                              {major.lastYear} Apps <strong className="text-[var(--c-fg)]">{fmt(major.latestApplicants)}</strong>
                            </>
                          ) : (
                            <>
                              {major.lastYear} 报名 <strong className="text-[var(--c-fg)]">{fmt(major.latestApplicants)}</strong> 人
                            </>
                          )}
                          {major.latestPlanRate != null && (
                            <>
                              {' · '}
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
                              Cumulative <strong className="text-[var(--c-fg)]">{fmt(major.planTotal)}</strong> · {major.schoolCount} schools
                            </>
                          ) : (
                            <>
                              历年累计 <strong className="text-[var(--c-fg)]">{fmt(major.planTotal)}</strong> 人 · 曾设 {major.schoolCount} 校
                            </>
                          )}
                        </span>
                      )}
                      {eligibleHit && (
                        <Tag color="blue" className="m-0 text-xs">
                          {t(`可报 ${eligibleHit.count} 校`, `${eligibleHit.count} eligible`)}
                        </Tag>
                      )}
                    </div>
                    <ChevronRight size={15} strokeWidth={1.85} className="shrink-0 text-[var(--c-muted-fg)] transition-transform duration-150 [@media(hover:hover)]:group-hover:translate-x-0.5 group-hover:text-[var(--c-accent)]" aria-hidden />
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
