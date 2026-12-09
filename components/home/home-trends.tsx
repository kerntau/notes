'use client';

// 首页十年招生与公办结构趋势板：标题与视图切换外置画布节头，卡内极净聚焦图表。

import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { getPolicyMarkLines } from '@/lib/zsb/metrics';
import { ActionLink } from '@/components/ui/action-link';
import { SimpleChart } from '@/components/ui/simple-chart';
import { cn } from '@/components/ui/cn';

export type HomeTrendPoint = {
  year: number;
  planTotal: number | null;
  applicantsTotal: number | null;
  planRegularPublic: number | null;
  planRegularPrivate: number | null;
  publicSharePct: number | null;
};

export function HomeTrends({ rows }: { rows: HomeTrendPoint[] }) {
  const { t, fmt, locale } = useI18n();
  const [tab, setTab] = useState<'scale' | 'split'>('scale');
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const peakPub = rows.find((r) => r.year === 2021)?.planRegularPublic ?? null;
  const diff = last?.planTotal != null && prev?.planTotal != null ? last.planTotal - prev.planTotal : null;

  return (
    <div aria-labelledby="home-trends-title" className="space-y-3">
      <div className="section-head">
        <h2 id="home-trends-title" className="text-base font-semibold text-[var(--c-fg)] sm:text-lg">
          {t('十年招生与公办结构演变', '10-Year Quota & Public-Share Trend')}
        </h2>

        <div role="tablist" aria-label={t('趋势视角切换', 'Trend view')} className="flex items-center gap-1">
          {(
            [
              { value: 'scale', label: t('计划 vs 报名', 'Quota vs Apps') },
              { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
            ] as const
          ).map((item) => {
            const active = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.value)}
                className={cn(
                  'cursor-pointer rounded-sm px-2 py-1 text-xs transition-colors',
                  active
                    ? 'bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                    : 'text-[var(--c-muted-fg)] hover:text-[var(--c-fg)]',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="civic-card space-y-4 p-4 sm:p-5">
        {last && (
          <p className="tnum text-sm leading-relaxed text-[var(--c-fg-sub)]">
            {tab === 'scale'
              ? t(
                  `${last.year} 年总计划 ${fmt(last.planTotal, '未公布')} 人${diff !== null ? `（较上年 ${diff >= 0 ? '+' : ''}${fmt(diff)}）` : ''}，全省网报 ${fmt(last.applicantsTotal, '未公布')} 人。`,
                  `${last.year} total quota ${fmt(last.planTotal, 'N/A')}${diff !== null ? ` (${diff >= 0 ? '+' : ''}${fmt(diff)} YoY)` : ''}, ${fmt(last.applicantsTotal, 'N/A')} applicants.`,
                )
              : t(
                  `公办普通计划由 2021 年 ${fmt(peakPub, '未公布')} 人降至 ${last.year} 年 ${fmt(last.planRegularPublic, '未公布')} 人（占普通计划 ${last.publicSharePct ?? '—'}%）。`,
                  `Public regular seats shifted from ${fmt(peakPub, 'N/A')} in 2021 to ${fmt(last.planRegularPublic, 'N/A')} in ${last.year} (${last.publicSharePct ?? '—'}% share).`,
                )}
          </p>
        )}

        <SimpleChart
          height={244}
          unit="人"
          rightUnit={tab === 'split' ? '%' : undefined}
          markLines={getPolicyMarkLines(locale)}
          xData={rows.map((r) => r.year)}
          series={
            tab === 'scale'
              ? [
                  { name: t('招生总计划', 'Total Quota'), data: rows.map((r) => r.planTotal), color: '#1b457d' },
                  { name: t('报名总人数', 'Total Applicants'), data: rows.map((r) => r.applicantsTotal), color: '#cc7e0d' },
                ]
              : [
                  { name: t('公办普通计划', 'Public Regular'), data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 'reg', color: '#1b457d' },
                  { name: t('民办普通计划', 'Private Regular'), data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 'reg', color: '#9fb3d1' },
                  { name: t('公办占比', 'Public Share'), data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#0f766e' },
                ]
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--c-muted-fg)]">
          <span>{t('虚线标注 2020 / 2024 / 2026 关键政策节点', 'Dashed lines mark 2020 / 2024 / 2026 policy milestones')}</span>
          <ActionLink href="/trends" className="text-xs">
            {t('完整趋势与补录分析', 'Full Trends & Clearing')}
          </ActionLink>
        </div>
      </div>
    </div>
  );
}
