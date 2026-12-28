'use client';

import { CompareButton, useComparisonSelection, useSchoolComparison } from '@/components/schools/compare/provider';

import { useMemo } from 'react';
import { DirectoryResults, DirectoryRow, DirectoryTools, directorySort, orderMetric } from '@/components/ui/directory-layout';
import { formatAnnualFee, formatNumber } from '@/lib/zsb/metrics';
import { LoadingRows } from '@/components/ui/loading-rows';
import { CampusImage } from './detail/campus-image';
import { CircleCheck, CirclePlus, Compare, MapPin, X } from '@/components/ui/icons';
import { StatusTag } from '@/components/ui/status-tag';
import { Button } from '@/components/ui/button';
import { parseSchoolType, schoolCategoryOf } from '@/lib/zsb/query';
import type { SchoolEntity, SearchIndexEntry } from '@/lib/zsb/data';
import { fuzzyMatchFields, scoreSearchEntry } from '@/lib/zsb/search';
import { useDirectoryQuery } from '@/lib/zsb/use-eligible-summary';
import { SchoolEmblem } from '@/components/ui/domain-badges';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { HighlightText } from '@/components/ui/highlight-text';

const DEFAULTS = { q: '', type: 'all', status: 'active', city: '', trait: '', sort: '', eligible: '' };

type DirectorySchool = Pick<SchoolEntity,
  'id' | 'name' | 'badge' | 'location' | 'type' | 'schoolCategory' | 'highlights' |
  'lastYear' | 'isActive2026' | 'latestMajorCount' | 'latestPlan' | 'latestPlanRegular' | 'latestApplicantsRegular' |
  'latestPlanRate' | 'tuitionRange' | 'dormFeeRange'
> & {
  search?: SearchIndexEntry;
  annualCost?: number;
  yearCount: number;
  planDelta?: number | null;
  prevYear?: number;
};

/** 根据招生状态、地区、办学性质和可报名额检索历年院校。 */
export function SchoolDirectory({ rows }: { rows: DirectorySchool[] }) {
  const { params: raw, write: update, onlyEligible, detailQuery, summary } = useDirectoryQuery(DEFAULTS);
  const { saved, save } = useComparisonSelection();
  const openComparison = useSchoolComparison();
  const selected = saved.ids.flatMap((id) => rows.find((row) => row.id === id) ?? []);
  function toggleComparison(school: DirectorySchool) {
    const ids = selected.map((item) => item.id);
    const removing = ids.includes(school.id);
    if (!removing && ids.length >= 3) return;
    const next = removing ? ids.filter((id) => id !== school.id) : [...ids, school.id];
    save({ ids: next, year: ids.length && next.length ? saved.year : school.lastYear ?? 2026, majorId: '' });
  }
  const params = useMemo(() => ({ ...raw, type: parseSchoolType(raw.type) }), [raw]);
  const { juniorMajor, enabled: hasJunior, readySummary, trackLabel, scopeLabel, error: summaryError, retry, bySchool } = summary;

  const cities = useMemo(
    () => [...new Set(rows.map((row) => row.location).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), 'zh-CN'))
      .map((c) => ({ value: String(c), label: String(c) })),
    [rows],
  );

  const activeCount = useMemo(() => rows.filter((r) => r.isActive2026).length, [rows]);

  const { filtered, hitMap } = useMemo(() => {
    const needle = params.q.trim();
    const sort = directorySort(params);
    const hits = new Map<string, { score: number; indices?: number[] }>();
    const list = rows
      .filter((row) => {
        if (params.status === 'active' && !row.isActive2026) return false;
        if (params.status === 'stopped' && row.isActive2026) return false;
        const cat = schoolCategoryOf(row);
        if (params.type !== 'all' && cat !== params.type) return false;
        if (params.city && row.location !== params.city) return false;
        if (params.trait === 'postgrad' && !(row.highlights ?? []).some((h) => /[硕博]士点|联培[硕博]士/.test(h))) return false;
        if (params.trait === 'firstclass' && !(row.highlights ?? []).some((h) => /一流专业/.test(h))) return false;
        if (params.trait === 'dorm' && !row.dormFeeRange) return false;
        if (onlyEligible && hasJunior && readySummary && !bySchool.has(row.id)) return false;
        if (needle) {
          const entry = row.search;
          if (entry) {
            const hit = scoreSearchEntry(entry, needle);
            if (!hit) return false;
            hits.set(row.id, { score: hit.score, indices: hit.matchIndices });
          } else if (
            !fuzzyMatchFields(
              [row.name, row.location, cat],
              needle,
            )
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'relevance' && hits.size > 0) {
          const diff = (hits.get(b.id)?.score ?? 0) - (hits.get(a.id)?.score ?? 0);
          if (diff !== 0) return diff;
        }
        if (sort === 'name') return a.name.localeCompare(b.name, 'zh-CN');
        if (sort.startsWith('applicants')) return orderMetric(a.latestApplicantsRegular, b.latestApplicantsRegular, sort);
        if (sort.startsWith('regular')) return orderMetric(a.latestPlanRegular, b.latestPlanRegular, sort);
        if (sort.startsWith('rate')) return orderMetric(a.latestPlanRate, b.latestPlanRate, sort);
        if (sort === 'expansion') return orderMetric(a.planDelta, b.planDelta, sort);
        if (sort === 'majors') return b.latestMajorCount - a.latestMajorCount;
        if (sort === 'costAsc') return orderMetric(a.annualCost, b.annualCost, sort);
        if (sort === 'tuitionAsc') return orderMetric(a.tuitionRange?.[0], b.tuitionRange?.[0], sort);
        return orderMetric(a.latestPlan, b.latestPlan, sort);
      });
    return { filtered: list, hitMap: hits };
  }, [rows, params, onlyEligible, hasJunior, readySummary, bySchool]);

  const maximum = Math.max(0, ...filtered.map((row) => row.latestPlan ?? 0));
  const waitingForSummary = hasJunior && onlyEligible && !readySummary;
  const dirty =
    params.q !== '' ||
    params.type !== 'all' ||
    params.status !== 'active' ||
    params.city !== '' ||
    params.trait !== '' ||
    params.sort !== '' ||
    onlyEligible;

  return (
    <div className="directory directory-schools" aria-busy={summary.matching}>
      <DirectoryTools
        title="院校库"
        action={<CompareButton candidates={filtered.map((school) => school.id)} label="对比" />}
        placeholder="搜院校、简称或城市"
        params={params}
        update={update}
        total={rows.length}
        activeCount={activeCount}
        sorts={[
          { value: 'tuitionAsc', label: '学费最低' },
          { value: 'costAsc', label: '学费住宿最低' },
          { value: 'majors', label: '招生专业最多' },
          { value: 'expansion', label: '增招人数最多' },
          { value: 'name', label: '按院校名称' },
        ]}
        fields={[
          {
            key: 'type', label: '院校性质', placeholder: '全部性质',
            options: [
              { value: 'all', label: '全部' },
              { value: '公办', label: '公办' },
              { value: '民办', label: '民办' },
            ],
          },
          { key: 'city', label: '所在城市', placeholder: '全部城市', options: cities },
          {
            key: 'trait', label: '办学特征', placeholder: '办学特征',
            options: [
              { value: 'postgrad', label: '有硕博点或联培' },
              { value: 'firstclass', label: '国家或省一流专业' },
              { value: 'dorm', label: '已公开住宿费' },
            ],
          },
        ]}
        match={hasJunior ? {
          label: `${juniorMajor} · 2026 ${trackLabel} · ${scopeLabel}${readySummary || summaryError ? '' : ' · 正在匹配…'}`,
          ready: readySummary,
        } : undefined}
        count={waitingForSummary ? (summaryError ? '匹配失败' : '正在匹配…') : `共 ${filtered.length} 所院校`}
        onReset={dirty ? () => update(DEFAULTS) : undefined}
      />

      {selected.length > 0 && (
        <div className="directory-compare" role="region" aria-label="待对比院校">
          <span className="tnum text-sm font-semibold text-primary" aria-live="polite">已选 {selected.length}/3</span>
          <div className="flex min-w-0 items-center sm:gap-2">
            {selected.map((school) => (
              <button type="button" key={school.id} onClick={() => toggleComparison(school)}
                className="selected-campus" title={school.name} aria-label={`移除${school.name}`}>
                <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} type={school.type} size="sm" />
                <span className="hidden lg:inline">{school.name}</span>
                <X size={13} aria-hidden />
              </button>
            ))}
          </div>
          <button type="button" className="ml-auto min-h-11 min-w-11 text-caption text-muted-foreground hover:text-primary"
            onClick={() => save({ ids: [], year: 2026, majorId: '' })}>清空</button>
          <Button type="button" onClick={() => openComparison({ candidates: filtered.map((row) => row.id) })}
            aria-haspopup="dialog" className="min-h-11 px-2.5 sm:px-4">
            <Compare size={17} className="max-[374px]:hidden" />{selected.length < 2 ? '再选一所' : '开始对比'}
          </Button>
        </div>
      )}

      {summaryError && <ErrorState message={summaryError} action={<Button size="sm" onClick={retry}>重试</Button>} />}
      {readySummary && bySchool.size === 0 && (
        <p role="status" className="text-sm text-[var(--c-fg-sub)]">暂无匹配且已公布的{trackLabel}名额。未公布的专业请向学校核实。</p>
      )}

      {waitingForSummary && summaryError ? null : waitingForSummary ? (
        <LoadingRows rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="没有匹配的院校"
          description="请调整招生状态、城市或关键词。"
          action={<Button variant="secondary" onClick={() => update(DEFAULTS)}>重置筛选</Button>}
        />
      ) : (
        <DirectoryResults sort={directorySort(params)} onOrder={(sort) => update({ sort })} entity="招生院校" detail="费用与计划变化">
          {filtered.map((school, index) => {
            const cat = schoolCategoryOf(school);
            const tuition = formatAnnualFee(school.tuitionRange);
            const dorm = formatAnnualFee(school.dormFeeRange);
            const delta = school.planDelta;
            const eligible = readySummary ? bySchool.get(school.id) : undefined;
            const added = selected.some((selected) => selected.id === school.id);
            const compareLabel = added ? `从对比中移除${school.name}` : `将${school.name}加入对比`;
            return (
              <DirectoryRow
                key={school.id}
                href={`/schools/${school.id}/${eligible && detailQuery ? '?' + new URLSearchParams(detailQuery) : ''}`}
                action={
                  <button type="button" aria-label={compareLabel} aria-pressed={added}
                    title={selected.length === 3 && !added ? '最多可同时对比三所院校' : compareLabel}
                    disabled={selected.length === 3 && !added} className="join-comparison"
                    onClick={() => toggleComparison(school)}>
                    {added ? <CircleCheck size={20} /> : <CirclePlus size={20} />}
                  </button>
                }
                emblem={
                  <span className="directory-campus">
                    <CampusImage id={school.id} name={school.name} thumbnail priority={index < 5 ? index ? 'auto' : 'high' : undefined} />
                    <SchoolEmblem schoolId={school.id} badge={school.badge} name={school.name} type={school.type} size="lg" />
                  </span>
                }
                name={<HighlightText text={school.name} indices={hitMap.get(school.id)?.indices} />}
                meta={
                  <>
                    <StatusTag color={cat === '公办' ? 'green' : 'blue'}>{cat}</StatusTag>
                    <span className="inline-flex items-center gap-0.5"><MapPin size={13} />{school.location ?? '湖北'}</span>
                    <span>{school.latestMajorCount} 个专业</span>
                  </>
                }
                eligible={eligible ? `可报 ${eligible.count} 个专业 · ${trackLabel}计划 ${formatNumber(eligible.seats)} 人` : undefined}
                note={
                  <>
                    {params.sort === 'costAsc' && <p className="font-medium">{school.annualCost == null ? '学费或住宿费未列明' : '学宿合计 ' + formatNumber(school.annualCost) + ' 元/年起'}</p>}
                    {(tuition || dorm) && <p>{tuition ? '学费 ' + tuition : '住宿 ' + dorm}</p>}
                    {!tuition && !dorm && school.highlights?.[0] && <p>{school.highlights[0]}</p>}
                    {tuition && dorm && <p>住宿 {dorm}</p>}
                    <p className="mt-0.5 text-caption text-muted-foreground">
                      {delta != null && school.prevYear
                        ? `总计划较 ${school.prevYear} 年${delta === 0 ? '持平' : `${delta > 0 ? '增加' : '减少'} ${formatNumber(Math.abs(delta))} 人`}`
                        : `共招生 ${school.yearCount} 年`}
                    </p>
                  </>
                }
                mobileMetric={params.sort === 'majors' ? { value: school.latestMajorCount, label: '个专业' }
                  : params.sort === 'costAsc' ? { value: school.annualCost ?? null, label: '学宿费起（元）' }
                  : params.sort === 'tuitionAsc' ? { value: school.tuitionRange?.[0] ?? null, label: '学费起（元）' } : undefined}
                mobileNote={params.sort === 'costAsc' || params.sort === 'tuitionAsc' ? `总计划 ${formatNumber(school.latestPlan)} 人`
                  : delta != null && school.prevYear && school.isActive2026
                    ? `较 ${school.prevYear} 年${delta === 0 ? '持平' : (delta > 0 ? '增招 ' : '减招 ') + formatNumber(Math.abs(delta)) + ' 人'}`
                    : undefined}
                year={school.lastYear}
                plan={school.latestPlan}
                regular={school.latestPlanRegular}
                maximum={maximum}
                sort={params.sort}
                applicants={school.latestApplicantsRegular}
                rate={school.latestPlanRate}
              />
            );
          })}
        </DirectoryResults>
      )}
    </div>
  );
}
