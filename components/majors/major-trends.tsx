'use client';

import { useMemo, useState } from 'react';
import { FilterOptions } from '@/components/ui/filter-options';
import { SimpleChart, type SeriesInput } from '@/components/ui/simple-chart';
import { TrendYear } from '@/components/ui/trend-year';
import { buildCourseClusters } from '@/lib/zsb/analysis';
import type { MajorEntity } from '@/lib/zsb/data';
import { CHART_COLORS, formatAnnualFee, formatPercent, POLICY_MARK_LINES } from '@/lib/zsb/metrics';
import { calcWeightedRate, buildItems, schoolCategoryOf, type PlanRow } from '@/lib/zsb/query';
import { summarizeAdmissions } from '@/lib/zsb/school-comparison';

type Indicator = 'split' | 'demand';

/** 在专业趋势内预览其他年份，进入该年度的招生院校后再改变外层的筛选。 */
export function MajorTrends({ entity, plansByYear, initialYear, onVisit }: {
  entity: MajorEntity;
  plansByYear: Record<number, PlanRow[]>;
  initialYear: number;
  onVisit: (year: number) => void;
}) {
  const [tab, setTab] = useState<Indicator>('split');
  const [year, setYear] = useState(initialYear);
  const { years } = entity;
  const records = useMemo(() => years.map((year) => {
    const plans = buildItems(plansByYear[year] ?? [], year, 'all', '');
    const summary = summarizeAdmissions(plans);
    const publicCount = plans.filter(({ row }) => schoolCategoryOf(row) === '公办').length;
    const rate = calcWeightedRate(plans);
    const paired = rate.sampleRows > 0 ? { plan: rate.planSum, applicants: rate.applicantsSum } : null;
    return { year, paired, publicCount, privateCount: plans.length - publicCount, plans, ...summary };
  }), [years, plansByYear]);
  const hasDemand = records.some((item) => item.paired);
  const series = useMemo<SeriesInput[]>(() => {
    if (tab === 'demand') {
      return [
        { name: '可比普通计划', data: records.map((r) => r.paired?.plan ?? null), type: 'bar', color: CHART_COLORS.plan },
        { name: '可比普通报名', data: records.map((r) => r.paired?.applicants ?? null), type: 'line', color: CHART_COLORS.applicants },
      ];
    }
    // 按原表保留没列计划的年份，院校数由下方说明独立展示。
    return [
      { name: '公办计划', data: years.map((y) => entity.publicPlanByYear[y] ?? null), type: 'bar', stack: 'maj', color: CHART_COLORS.public },
      { name: '民办计划', data: years.map((y) => entity.privatePlanByYear[y] ?? null), type: 'bar', stack: 'maj', color: CHART_COLORS.private },
    ];
  }, [tab, entity, years, records]);
  const selected = records.find((item) => item.year === year);
  const subjects = useMemo(() => buildCourseClusters(selected?.plans ?? []).slice(0, 3).map((item) => item.course), [selected]);
  if (!selected) return null;
  const tuition = formatAnnualFee(selected.tuition);
  return (
    <div className="major-trends tnum">
      {years.length > 1 && (
        <>
          <p className="mb-4 text-sm text-balance text-muted-foreground">
            {entity.firstYear}—{entity.lastYear} 年
            {entity.lastYear && entity.firstYear && entity.lastYear - entity.firstYear + 1 !== entity.yearCount && ' · 招生 ' + entity.yearCount + ' 年'}
            {' · '}{entity.schoolCount} 所招生院校
          </p>
          {hasDemand && (
            <FilterOptions<Indicator> label="趋势指标" size="sm" value={tab} onChange={setTab}
              options={[{ value: 'split', label: '公办与民办' }, { value: 'demand', label: '计划与报名' }]} />
          )}
          <SimpleChart range height={250} markLines={POLICY_MARK_LINES} xData={years} series={series}
            activeYear={year} onYearSelect={(value) => { if (years.includes(value)) setYear(value); }} />
          {tab === 'demand' && (
            <p className="mt-2 text-xs text-muted-foreground">
              图中只统计同时公布普通计划与普通报名的院校。{year} 年{selected.sample} 所可比，共 {selected.plans.length} 所招生。
            </p>
          )}
          <TrendYear years={years} year={year} target="院校" onChange={setYear} onVisit={onVisit}
            label={tab === 'demand' ? '普通计划' : '总计划'} plan={tab === 'demand' ? selected.regular : entity.planByYear[year]} />
        </>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 py-4 text-sm leading-relaxed text-secondary-foreground"
        aria-live="polite" aria-label={year + ' 年专业概况'}>
        <dt>{years.length > 1 ? '招生院校' : year + ' 年'}</dt><dd>公办 {selected.publicCount} 所，民办 {selected.privateCount} 所</dd>
        {selected.ratePct != null && (
          <>
            <dt>计划报名比</dt>
            <dd>{formatPercent(selected.ratePct)}（{selected.partial ? selected.sample + ' 所可比院校的普通考生' : '普通考生'}）</dd>
          </>
        )}
        {subjects.length > 0 && <><dt>常见专业课</dt><dd>{subjects.join('、')}</dd></>}
        {tuition && <><dt>已公布学费</dt><dd>{tuition}</dd></>}
      </dl>
    </div>
  );
}
