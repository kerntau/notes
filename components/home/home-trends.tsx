'use client';

import { useState } from 'react';
import { Segmented } from '@/components/ui/segmented';
import { useI18n } from '@/lib/i18n';
import { getPolicyMarkLines } from '@/lib/zsb/metrics';
import { ActionLink } from '@/components/ui/action-link';
import { SimpleChart } from '@/components/ui/simple-chart';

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
    <section aria-labelledby="home-trends-title" className="semi-card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--c-border)] pb-3.5">
        <h2 id="home-trends-title" className="text-lg font-semibold text-[var(--c-fg)]">
          {t('十年招生与公办结构演变', '10-Year Quota & Public-Share Trend')}
        </h2>
        <Segmented<'scale' | 'split'>
          size="small"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'scale', label: t('计划 vs 报名', 'Quota vs Apps') },
            { value: 'split', label: t('公办 vs 民办', 'Public vs Private') },
          ]}
        />
      </div>

      <div className="space-y-3">
        {last && (
          <p className="tnum text-sm leading-relaxed text-[var(--c-fg-sub)]">
            {tab === 'scale' ? (
              t(
                `${last.year} 年总计划 ${fmt(last.planTotal, '未公布')} 人${diff !== null ? `（较上年 ${diff >= 0 ? '+' : ''}${fmt(diff)}）` : ''}，全省网报 ${fmt(last.applicantsTotal, '未公布')} 人。`,
                `${last.year} total quota ${fmt(last.planTotal, 'N/A')}${diff !== null ? ` (${diff >= 0 ? '+' : ''}${fmt(diff)} YoY)` : ''}, ${fmt(last.applicantsTotal, 'N/A')} applicants.`,
              )
            ) : (
              t(
                `公办普通计划由 2021 年 ${fmt(peakPub, '未公布')} 人降至 ${last.year} 年 ${fmt(last.planRegularPublic, '未公布')} 人（占普通计划 ${last.publicSharePct ?? '—'}%）。`,
                `Public regular seats shifted from ${fmt(peakPub, 'N/A')} in 2021 to ${fmt(last.planRegularPublic, 'N/A')} in ${last.year} (${last.publicSharePct ?? '—'}% share).`,
              )
            )}
          </p>
        )}

        <SimpleChart
          height={252}
          unit="人"
          rightUnit={tab === 'split' ? '%' : undefined}
          markLines={getPolicyMarkLines(locale)}
          xData={rows.map((r) => r.year)}
          series={
            tab === 'scale'
              ? [
                  { name: t('招生总计划', 'Total Quota'), data: rows.map((r) => r.planTotal), color: '#0064fa' },
                  { name: t('报名总人数', 'Total Applicants'), data: rows.map((r) => r.applicantsTotal), color: '#00897b' },
                ]
              : [
                  { name: t('公办普通计划', 'Public Regular'), data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 'reg', color: '#0064fa' },
                  { name: t('民办普通计划', 'Private Regular'), data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 'reg', color: '#9fb3d1' },
                  { name: t('公办占比', 'Public Share'), data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#00897b' },
                ]
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-3 text-xs text-[var(--c-muted-fg)]">
          <span>{t('来源：2016—2026 湖北省教育厅及各高校公开简章（虚线标注关键政策节点）', 'Source: 2016–2026 provincial & university charters (dashed lines mark policy milestones)')}</span>
          <ActionLink href="/trends">{t('完整趋势与补录分析', 'Full Trends & Clearing Analysis')}</ActionLink>
        </div>
      </div>
    </section>
  );
}
