'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card } from '@heroui/react';
import { ArrowRight } from 'lucide-react';
import type { AnnualRow } from '@/lib/zsb/data';
import { SimpleChart } from '@/components/ui/simple-chart';
import { HeroTabs } from '@/components/ui/hero-controls';

const fmt = (n: number | null) => (n !== null ? n.toLocaleString('zh-CN') : '未公布');

export function HomeTrends({ rows }: { rows: AnnualRow[] }) {
  const [tab, setTab] = useState('scale');
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const diff = last?.planTotal != null && prev?.planTotal != null ? last.planTotal - prev.planTotal : null;

  return (
    <Card className="ui-surface h-full rounded-lg p-5">
      <Card.Content className="flex h-full flex-col justify-between gap-4 p-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-md font-bold tracking-tight text-[var(--c-fg)]">十年招生与公办结构演变</h2>
            {last && (
              <p className="tnum mt-1 text-xs text-[var(--c-muted-fg)]">
                {tab === 'scale' ? (
                  <>
                    2026 总计划 {fmt(last.planTotal)} 人
                    {diff !== null && `（较上年 ${diff >= 0 ? '+' : ''}${fmt(diff)}）`}
                    {' · '}网报 {fmt(last.applicantsTotal)} 人
                  </>
                ) : (
                  <>
                    公办普通计划由 2021 年 16,034 降至 2026 年 {fmt(last.planRegularPublic)} 人（占比 {last.publicSharePct ?? '—'}%）
                  </>
                )}
              </p>
            )}
          </div>

          <HeroTabs
            value={tab}
            onChange={setTab}
            ariaLabel="切换首页趋势图"
            items={[
              { value: 'scale', label: '计划 vs 报名' },
              { value: 'split', label: '公办 vs 民办' },
            ]}
          />
        </div>

        {tab === 'scale' ? (
          <SimpleChart
            height={290}
            xData={rows.map((r) => r.year)}
            series={[
              { name: '招生总计划', data: rows.map((r) => r.planTotal), color: '#1652e0' },
              { name: '报名总人数', data: rows.map((r) => r.applicantsTotal), color: '#059669' },
            ]}
          />
        ) : (
          <SimpleChart
            height={290}
            unit="人"
            rightUnit="%"
            xData={rows.map((r) => r.year)}
            series={[
              { name: '公办普通计划', data: rows.map((r) => r.planRegularPublic), type: 'bar', stack: 'reg', color: '#047857' },
              { name: '民办普通计划', data: rows.map((r) => r.planRegularPrivate), type: 'bar', stack: 'reg', color: '#6366f1' },
              { name: '公办占比', data: rows.map((r) => r.publicSharePct), type: 'line', yAxisIndex: 1, unit: '%', color: '#d97706' },
            ]}
          />
        )}

        <div className="flex items-center justify-between border-t border-[var(--c-border)] pt-3 text-xs text-[var(--c-muted-fg)]">
          <span>涵盖 2016—2026 年 11 届省教育厅通知与招生简章汇总</span>
          <Link href="/trends" className="inline-flex items-center gap-1 font-medium text-[var(--c-accent)] hover:underline">
            完整趋势与补录分析 <ArrowRight size={13} strokeWidth={1.8} aria-hidden />
          </Link>
        </div>
      </Card.Content>
    </Card>
  );
}
