'use client';

import { useState } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SelectField } from '@/components/ui/select';
import { SearchField } from '@/components/ui/search-field';
import { Details } from '@/components/ui/details';
import { FilterOptions } from '@/components/ui/filter-options';
import { RotateCcw, X } from '@/components/ui/icons';
import type { VocationalIndex } from '@/lib/zsb/vocational';
import { offersTrack, inactivePlanConditions, supportsCourses, trackExamNote, TRACKS, PLAN_YEARS as YEARS, type QueryFilters, type Track } from '@/lib/zsb/query';
import { DialogBody } from '@/components/ui/adaptive-dialog';
import { resetFilters, schoolTypePatch, useEligiblePlans, type EligibleParams } from '@/lib/zsb/use-eligible-plans';
import { RATE_BANDS } from '@/lib/zsb/metrics';
import { ENGLISH_WEIGHT_OPTIONS } from '@/lib/zsb/plan-list';

const TUITION = [
  { value: '6000', label: '≤ 6,000 元' },
  { value: '15000', label: '≤ 15,000 元' },
  { value: '20000', label: '≤ 20,000 元' },
  { value: '22000', label: '≤ 22,000 元' },
  { value: '25000', label: '≤ 25,000 元' },
];

function facetOptions(options: { name: string; count: number }[], current: string) {
  const entries = options.map((c) => ({ value: c.name, label: `${c.name}（${c.count}）` }));
  if (current && !entries.some((c) => c.value === current)) {
    entries.unshift({ value: current, label: `${current}（0）` });
  }
  return entries;
}

/** 考生类别和年份在同一次筛选中确认。 */
function CandidateOptions({ track, year, update }: {
  track: Track;
  year: number;
  update: (changes: Partial<EligibleParams>) => void;
}) {
  return (
    <>
      <SelectField
        label="考生类别"
        value={track}
        options={TRACKS}
        onChange={(value) => update({ track: value })}
        containerClassName="min-w-0 w-full"
      />
      <SelectField
        label="招生年份"
        value={String(year)}
        options={YEARS}
        onChange={(value) => update({ year: value })}
        containerClassName="min-w-0 w-full"
      />
    </>
  );
}

/** 面板内独立计算候选结果，关闭时丢弃草稿并保留列表、页码与滚动位置。 */
export function PlanFilters({ initial, source, vocIndex, close, confirm, quick }: {
  quick?: boolean;
  initial: EligibleParams;
  source: ReturnType<typeof useEligiblePlans>['data'];
  vocIndex: VocationalIndex;
  close: () => void;
  confirm: (params: EligibleParams) => void;
}) {
  const narrow = useMediaQuery('(max-width: 639px)');
  const [draft, setDraft] = useState(initial);
  const {
    track, year, filters, result, target, selectedSchoolId, schoolOptions, missingSchool, loading, error, retryPlans,
  } = useEligiblePlans(draft, true, vocIndex, { source, quick });
  const diag = result.diagnostics;
  const withCourses = supportsCourses(track, year);
  const note = trackExamNote(track, year);
  const changed = year !== Number(initial.year) || track !== initial.track;
  const cleared = Object.keys(inactivePlanConditions(track, year, draft.tier))
    .some((key) => draft[key as keyof EligibleParams]);
  const advanced = !!(filters.courseQuery || filters.exactCourse || filters.onlyStable || filters.courseCount !== 'all'
    || filters.rateBand !== 'all' || filters.englishWeight !== 'all' || !filters.onlyPositive);
  const update = (patch: Partial<EligibleParams>) => setDraft((current) => ({ ...current, ...patch }));
  const reset = () => setDraft(resetFilters(initial));
  const applyFilters = () => {
    confirm({
      ...draft, city: filters.city, category: filters.category, school: selectedSchoolId,
      ...inactivePlanConditions(track, year, draft.tier),
      ...(changed && { expanded: '', sort: '', reverse: '' }),
      rateBand: filters.rateBand === 'all' ? '' : filters.rateBand, tier: filters.tier === 'all' ? '' : filters.tier,
    });
  };

  const summary = (
    <div role="status" className="space-y-2 text-caption leading-relaxed text-secondary-foreground empty:hidden">
      {note && <p>{note}</p>}
      {cleared && <p>确认后将移除不适用的科目或报名比条件。</p>}
      {draft.focus && !target && !loading && !error && <p className="text-[var(--c-warn-fg)]">该年未收录所选本科专业，可更换年份或移除专业条件。</p>}
      {missingSchool && <p className="text-[var(--c-warn-fg)]">该年未收录所选院校。<Button variant="outline" onClick={() => update({ school: '' })}>移除院校<X size={14} /></Button></p>}
    </div>
  );
  const footer = (
    <div className="flex w-full items-center gap-2">
      {quick ? <Button size="lg" variant="outline" onClick={close}>取消</Button>
        : <Button size="lg" variant="outline" onClick={reset}><RotateCcw size={16} />重置</Button>}
      {error ? <Button size="lg" className="min-w-0 flex-1" onClick={retryPlans}>重新加载</Button> : (
        <Button size="lg" disabled={loading} className="min-w-0 flex-1" onClick={applyFilters}>
          <span aria-live="polite">{loading ? '正在查询…' : `查看 ${result.list.length} 条计划`}</span>
        </Button>
      )}
    </div>
  );

  if (quick) return (
    <DialogBody footer={footer}>
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 font-semibold">考生类别</legend>
          <div className="candidate-choices grid-cols-3">
            {TRACKS.map((choice) => (
              <button type="button" key={choice.value} aria-pressed={track === choice.value}
                onClick={() => update({ track: choice.value })}>{choice.label}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-semibold">招生年份</legend>
          <div className="candidate-choices tnum grid-cols-4">
            {YEARS.map((choice) => (
              <button type="button" key={choice.value} aria-pressed={String(year) === choice.value}
                onClick={() => update({ year: choice.value })}>{choice.value}</button>
            ))}
          </div>
        </fieldset>
        {summary}
        {error && <p role="alert" className="text-destructive">{error}</p>}
      </div>
    </DialogBody>
  );

  return (
    <DialogBody footer={footer}>
      <div className="@container space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <CandidateOptions track={track} year={year} update={update} />
        </div>
        {summary}
        {draft.focus && (
          <div className="flex items-center justify-between gap-2 text-sm">
            {target ? (
              <Button className="h-auto min-h-11 whitespace-normal text-left" variant="secondary" onClick={() => update({ focus: '', view: '' })}>
                本科专业 · {target.major}<X size={14} />
              </Button>
            ) : !loading && !error && <Button variant="outline" onClick={() => update({ focus: '' })}>移除本科专业<X size={14} /></Button>}
          </div>
        )}
        <SearchField
          label="院校或专业"
          hasClear
          placeholder="输入院校或本科专业名称"
          value={filters.keyword}
          onChange={(value) => update({ keyword: value })}
        />
        <div className="space-y-2">
          <p className="flex items-baseline gap-2 text-sm font-semibold">院校性质<span className="text-xs font-normal text-muted-foreground">民办含独立学院</span></p>
          <FilterOptions<QueryFilters['schoolType']>
            label="院校性质"
            value={filters.schoolType}
            size={narrow ? 'sm' : 'md'}
            options={(['all', '公办', '民办'] as const).map((value) => {
              const name = value === 'all' ? '全部' : value;
              return { value, label: `${name} ${result.typeCounts[value]}` };
            })}
            onChange={(type) => update(schoolTypePatch(type, draft.tier))}
          />
        </div>
        <SelectField
          label="招生院校"
          hasSearch
          searchPlaceholder="搜索院校名称"
          emptySearchText="未找到可选院校"
          hasClear
          isDisabled={!schoolOptions.length}
          placeholder={loading ? '正在查询…' : error ? '院校加载失败' : schoolOptions.length ? '不限院校' : '没有符合条件的院校'}
          value={missingSchool ? null : selectedSchoolId || null}
          options={schoolOptions.map((s) => ({ value: s.id, label: `${s.name} · ${s.count} 个专业` }))}
          onChange={(id) => update({ school: id ?? '' })}
        />
        {(filters.tier !== 'all' || filters.exactCourse) && (
          <div className="flex flex-wrap gap-1.5">
            {filters.exactCourse && (
              <Button className="h-auto min-h-11 max-w-full whitespace-normal break-words" variant="secondary" size="sm" onClick={() => update({ course: '', exactCourse: '' })}>
                同考科目 · {filters.courseQuery}<X size={14} />
              </Button>
            )}
            {filters.tier !== 'all' && (
              <Button className="h-auto min-h-11 max-w-full whitespace-normal break-words" variant="secondary" size="sm" onClick={() => update({ tier: '' })}>
                {filters.tier === 'valuePrivate' ? '民办 · 学费 ≤ 20,000 元' : '普通计划报名比 ≥ 65%'}<X size={14} />
              </Button>
            )}
          </div>
        )}
        <div className="grid gap-3 @min-[17.5rem]:grid-cols-2 @max-[21rem]:[&_.select-field]:px-2">
          <SelectField
            label="所在城市"
            hasClear
            placeholder="不限城市"
            value={filters.city || null}
            options={facetOptions(result.cities, filters.city)}
            onChange={(v) => update({ city: v ?? '' })}
            containerClassName="w-full min-w-0"
          />
          <SelectField
            label="学费上限"
            hasClear
            placeholder="不限学费"
            value={filters.maxTuition ? String(filters.maxTuition) : null}
            options={filters.maxTuition && !TUITION.some((t) => t.value === String(filters.maxTuition))
              ? [...TUITION, { value: String(filters.maxTuition), label: `≤ ${filters.maxTuition.toLocaleString('zh-CN')} 元` }]
              : TUITION}
            onChange={(v) => {
              update({ maxTuition: v ?? '', priced: v ? '1' : '' });
            }}
            containerClassName="w-full min-w-0"
          />
          <SelectField
            label="学科门类"
            hasClear
            placeholder="不限门类"
            value={filters.category || null}
            options={facetOptions(result.categories, filters.category)}
            onChange={(v) => update({ category: v ?? '' })}
            containerClassName="w-full min-w-0"
          />
          {withCourses && <SelectField
            label="数学科目"
            value={filters.excludeMath ? 'exclude' : filters.requireMath ? 'require' : 'all'}
            options={[
              { value: 'all', label: '不限' },
              { value: 'exclude', label: '不考数学' },
              { value: 'require', label: '含数学' },
            ]}
            onChange={(value) => update({
              excludeMath: value === 'exclude' ? '1' : '',
              requireMath: value === 'require' ? '1' : '',
            })}
            containerClassName="w-full min-w-0"
          />}
        </div>
        {filters.maxTuition != null && filters.maxTuition >= 6000 && filters.schoolType !== '民办' && (
          <Checkbox label="也看未单列学费的公办计划" value={!filters.publishedTuitionOnly}
            onChange={(checked) => update({ priced: checked ? '' : '1' })} />
        )}
        <Details defaultIsOpen={advanced} trigger={<span className="font-semibold">{withCourses ? '考试科目与更多条件' : '更多条件'}</span>}>
          <div className="space-y-3 pb-3">
            {year >= 2021 && (track === 'regular' || track === 'all') && (
              <SelectField label="普通计划报名比" hasClear placeholder="不限比值"
                value={filters.rateBand === 'all' ? null : filters.rateBand}
                options={RATE_BANDS.map(({ level, range }) => ({ value: level, label: range }))}
                onChange={(band) => update({ rateBand: band ?? '', tier: draft.tier === 'relaxed' ? '' : draft.tier })} />
            )}
            {withCourses && <>
              <SearchField
                label="考试科目"
                hasClear
                placeholder="科目或教材"
                value={filters.courseQuery}
                onChange={(value) => update({ course: value, exactCourse: '' })}
              />
              <SelectField
                label="英语分值权重"
                hasClear
                placeholder="不限权重"
                value={filters.englishWeight === 'all' ? null : filters.englishWeight}
                options={ENGLISH_WEIGHT_OPTIONS}
                onChange={(v) => {
                  const ew = (v as QueryFilters['englishWeight']) ?? 'all';
                  update({ englishWeight: ew === 'all' ? '' : ew });
                }}
                containerClassName="w-full min-w-0"
              />
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-[var(--c-fg-sub)]">
                <span>专业课</span>
                <FilterOptions<QueryFilters['courseCount']>
                  label="专业课门数"
                  value={filters.courseCount}
                  onChange={(value) => update({ courseCount: value === 'all' ? '' : value })}
                  options={[
                    { value: 'all', label: '不限' },
                    { value: '1', label: '1 门' },
                    { value: '2', label: '2 门' },
                  ]}
                />
              </div>
              {year > 2022 && <Checkbox label="专业课与上年一致且未发现教材变更" value={filters.onlyStable} onChange={(checked) => update({ onlyStable: checked ? '1' : '' })} />}
            </>}
            {offersTrack(track, year) && <Checkbox label="仅看名额大于零的计划" value={filters.onlyPositive} onChange={(checked) => update({ includeEmpty: checked ? '' : '1' })} />}
            {!loading && diag.topCourses.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--c-border)] pt-3 text-sm">
                <span className="text-[var(--c-muted-fg)]">常考科目</span>
                {diag.topCourses.map((c) => {
                  const active = filters.exactCourse && filters.courseQuery.trim() === c.course;
                  return (
                    <Button
                      key={c.course}
                      className="h-auto min-h-11 max-w-full whitespace-normal break-words"
                      size="sm"
                      variant={active ? 'default' : 'outline'}
                      aria-pressed={active}
                      onClick={() => update({ course: active ? '' : c.course, exactCourse: active ? '' : '1' })}
                    >
                      {c.course} · {c.schools} 校
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        </Details>
        {error && <p role="alert" className="text-sm text-[var(--c-danger)]">{error}</p>}
      </div>
    </DialogBody>
  );
}
