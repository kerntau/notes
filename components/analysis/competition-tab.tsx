'use client';

// 择校分析 Tab 1「竞争格局」：报录比四梯队分布 + 个人赛道/全省历年演变图。

import { useState } from 'react';
import { RateLegendTip } from '@/components/ui/rate-legend';
import { Segmented } from '@/components/ui/segmented';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';
import { useI18n } from '@/lib/i18n';
import type { RateTierStat } from '@/lib/zsb/analysis';
import { getPolicyMarkLines } from '@/lib/zsb/metrics';

export type AnalysisChartRow = {
  year: number;
  publicPlan: number;
  privatePlan: number;
  applicants: number | null;
  sharePct: number | null;
};

const RATE_LEVEL_LABEL_EN: Record<string, string> = {
  tight: 'Competitive (<30%)',
  moderate: 'Moderate (30–65%)',
  relaxed: 'Relaxed (65–100%)',
  surplus: 'Surplus (≥100%)',
  none: 'Apps N/A',
};

export function CompetitionTab({
  rateTiers,
  totalMatched,
  isProvinceMode,
  chartRows,
  latestYear,
}: {
  rateTiers: RateTierStat[];
  totalMatched: number;
  isProvinceMode: boolean;
  chartRows: AnalysisChartRow[];
  latestYear: number;
}) {
  const { t, fmt, locale, isEn } = useI18n();
  const [chartMode, setChartMode] = useState<'split' | 'demand'>('split');

  const displayTiers = rateTiers.filter((tier) => tier.level !== 'none' || tier.count > 0);

  return (
    <div className="mt-5 space-y-6">
      {/* 报录比四梯队分布 */}
      <section className="space-y-3">
        <div className="section-head">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-[var(--c-fg)]">
              {displayTiers.length === 4
                ? t('计划/报名比四梯队分布', 'Competition Tier Distribution')
                : t('计划/报名比梯队分布', 'Competition Tier Distribution')}
            </h3>
            <RateLegendTip label={t('色阶口径', 'Scale')} />
          </div>
          <span className="text-xs text-[var(--c-muted-fg)]">
            {t('按 2026 普通网报口径划分为四个竞争梯队', 'Grouped into 4 tiers by 2026 regular quota/applicant ratio')}
          </span>
        </div>

        <div
          className={cn(
            'grid grid-cols-2 gap-3',
            displayTiers.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4',
          )}
        >
          {displayTiers.map((tier, idx) => {
            const share = totalMatched ? Math.round((tier.count / totalMatched) * 100) : 0;
            const isOddLast = displayTiers.length % 2 === 1 && idx === displayTiers.length - 1;
            return (
              <div
                key={tier.level}
                className={cn(
                  'civic-card tnum min-w-0 p-4 text-sm',
                  isOddLast && 'col-span-2 lg:col-span-1',
                )}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--c-fg)]">
                    <span className={cn('inline-block h-2 w-2 shrink-0 rounded-full', tier.dotClass)} aria-hidden />
                    {isEn ? (RATE_LEVEL_LABEL_EN[tier.level] ?? tier.label) : tier.label}
                  </span>
                  <span className="text-xs text-[var(--c-muted-fg)]">{share}%</span>
                </div>
                <p className="mt-2 text-xl font-semibold leading-tight text-[var(--c-fg)]">
                  {tier.count}
                  <span className="ml-1.5 text-xs font-normal text-[var(--c-muted-fg)]">
                    {t(`条 · ${fmt(tier.seats)} 人`, `plans · ${fmt(tier.seats)}`)}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[var(--c-muted-fg)]">
                  {t(`公办 ${tier.publicCount} / 民办 ${tier.privateCount}`, `Pub ${tier.publicCount} / Pri ${tier.privateCount}`)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 个人赛道 / 全省历年演变图 */}
      <section className="civic-card space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--c-fg)]">
              {isProvinceMode
                ? t(`全省历年普通计划构成（2016—${latestYear}）`, `Provincial Regular Quota Composition (2016–${latestYear})`)
                : t(
                    `当前赛道历年招生演变（${chartRows[0]?.year ?? 2016}—${latestYear}）`,
                    `Track Historical Evolution (${chartRows[0]?.year ?? 2016}–${latestYear})`,
                  )}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--c-muted-fg)]">
              {isProvinceMode
                ? t('虚线标注 2020 统考扩招、2024 无选择题、2026 双单科 30% 控线', 'Dashed lines: 2020 expansion, 2024 no-MCQ format, 2026 dual 30% floor')
                : t('按 2026 可报院校专业组合回溯历年计划与报名走势', 'Backtested across your 2026 eligible school-major combinations')}
            </p>
          </div>
          <Segmented<'split' | 'demand'>
            size="small"
            value={chartMode}
            onChange={setChartMode}
            options={[
              { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
              {
                value: 'demand',
                label: isProvinceMode ? t('计划 vs 占比', 'Quota vs Share') : t('计划 vs 报名', 'Quota vs Apps'),
              },
            ]}
          />
        </div>

        <SimpleChart
          height={264}
          unit="人"
          rightUnit={chartMode === 'demand' ? (isProvinceMode ? '%' : '人') : undefined}
          markLines={getPolicyMarkLines(locale)}
          xData={chartRows.map((r) => r.year)}
          series={
            chartMode === 'split'
              ? [
                  { name: t('公办计划', 'Public Quota'), data: chartRows.map((r) => r.publicPlan), type: 'bar', stack: 'h', color: '#1b457d' },
                  { name: t('民办计划', 'Private Quota'), data: chartRows.map((r) => r.privatePlan), type: 'bar', stack: 'h', color: '#9fb3d1' },
                ]
              : isProvinceMode
                ? [
                    { name: t('公办普通计划', 'Public Regular'), data: chartRows.map((r) => r.publicPlan), type: 'bar', color: '#1b457d' },
                    { name: t('公办占比', 'Public Share'), data: chartRows.map((r) => r.sharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#1a56b8' },
                  ]
                : [
                    { name: t('赛道总计划', 'Track Quota'), data: chartRows.map((r) => r.publicPlan + r.privatePlan), type: 'bar', color: '#1b457d' },
                    { name: t('可比普通报名人数', 'Comparable Apps'), data: chartRows.map((r) => r.applicants), type: 'line', color: '#cc7e0d' },
                  ]
          }
        />
      </section>
    </div>
  );
}
