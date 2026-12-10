'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, Segmented } from 'antd';
import { ChevronRight } from 'lucide-react';
import { POLICY_MARK_LINES } from '@/lib/zsb/metrics';
import { SimpleChart } from '@/components/ui/simple-chart';

export type HomeTrendPoint = {
  year: number;
  planTotal: number | null;
  applicantsTotal: number | null;
  planRegularPublic: number | null;
  planRegularPrivate: number | null;
  publicSharePct: number | null;
};

const fmt = (n: number | null | undefined) =>
  typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '未公布';

export function HomeTrends({ rows }: { rows: HomeTrendPoint[] }) {
  const [tab, setTab] = useState<'scale' | 'split'>('scale');
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const peakPub = rows.find((r) => r.year === 2021)?.planRegularPublic ?? null;
  const diff = last?.planTotal != null && prev?.planTotal != null ? last.planTotal - prev.planTotal : null;

  return (
    <Card
      title="十年招生与公办结构演变"
      extra={
        <Segmented<'scale' | 'split'>
          size="small"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'scale', label: '计划 vs 报名' },
            { value: 'split', label: '公办 vs 民办' },
          ]}
        />
      }
    >
      {last && (
        <p className="tnum mb-3 text-xs leading-5 text-[var(--c-muted-fg)]">
          {tab === 'scale' ? (
            <>
              {last.year} 总计划 {fmt(last.planTotal)} 人
              {diff !== null && `（较上年 ${diff >= 0 ? '+' : ''}${fmt(diff)}）`}
              {' · '}网报 {fmt(last.applicantsTotal)} 人
            </>
          ) : (
            <>
              公办普通计划由 2021 年 {fmt(peakPub)} 降至 {last.year} 年 {fmt(last.planRegularPublic)} 人（占比 {last.publicSharePct ?? '—'}%）
            </>
          )}
        </p>
      )}

      <div key={tab} className="soft-reveal">
        {tab === 'scale' ? (
          <SimpleChart
            height={264}
            markLines={POLICY_MARK_LINES}
            xData={rows.map((r) => r.year)}
            series={[
              { name: '招生总计划', data: rows.map((r) => r.planTotal), color: '#1c5bd6' },
              { name: '报名总人数', data: rows.map((r) => r.applicantsTotal), color: '#d46b17' },
            ]}
          />
        ) : (
          <SimpleChart
            height={264}
            unit="人"
            rightUnit="%"
            markLines={POLICY_MARK_LINES}
            xData={rows.map((r) => r.year)}
            series={[
              { name: '公办普通计划', data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 'reg', color: '#0f8564' },
              { name: '民办普通计划', data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 'reg', color: '#9fb3d1' },
              { name: '公办占比', data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d46b17' },
            ]}
          />
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--c-border)] pt-3 text-xs text-[var(--c-muted-fg)]">
        <span>2016—2026 年湖北省教育厅年度文件及高校简章汇总（虚线为关键政策节点）</span>
        <Link href="/trends" className="group inline-flex items-center gap-0.5 font-medium text-[var(--c-accent)] transition-colors hover:text-[var(--c-accent-hover)]">
          完整趋势与补录分析 <ChevronRight size={14} strokeWidth={1.9} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}
