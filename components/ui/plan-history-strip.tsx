'use client';

// 「院校 × 专业」历年计划、报名人数与最低分走势条 + AntD Collapse 历年明细表。

import { Collapse, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { PlanHistoryPoint } from '@/lib/zsb/query';
import { getRateTextClass } from '@/lib/zsb/metrics';
import { cn } from './cn';

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

function ratePct(plan: number | null | undefined, app: number | null | undefined): number | null {
  if (!plan || plan <= 0 || !app || app <= 0) return null;
  return Math.round((plan / app) * 1000) / 10;
}

export function PlanHistoryStrip({
  history,
  activeYear,
  mode = 'total',
  maxRecent = 5,
}: {
  history?: PlanHistoryPoint[];
  activeYear: number;
  mode?: 'total' | 'regular';
  maxRecent?: number;
}) {
  if (!history || history.length === 0) return null;

  const recent = history.slice(-maxRecent);
  const valOf = (pt: PlanHistoryPoint) => (mode === 'regular' ? (pt.regular ?? pt.total) : (pt.total ?? pt.regular));
  const maxVal = Math.max(1, ...recent.map((pt) => valOf(pt) ?? 0));
  const anyApplicants = recent.some((pt) => pt.applicants != null);

  const idxActive = history.findIndex((h) => h.year === activeYear);
  const curPt = idxActive >= 0 ? history[idxActive] : history[history.length - 1];
  const prevPt = idxActive > 0 ? history[idxActive - 1] : null;
  const curVal = curPt ? valOf(curPt) : null;
  const prevVal = prevPt ? valOf(prevPt) : null;
  const delta = curVal !== null && prevVal !== null ? curVal - prevVal : null;
  const isNewInYear = idxActive === 0 && history.length === 1 && activeYear >= 2022;

  const hasExtraDetail = history.length > 1 || history.some((h) => h.applicants != null || h.admitted != null || h.minScore != null);

  const columns: ColumnsType<PlanHistoryPoint> = [
    { title: '年份', dataIndex: 'year', key: 'year', width: 64, render: (y: number) => <span className="font-mono font-semibold">{y}</span> },
    { title: '总计划', dataIndex: 'total', key: 'total', align: 'right', render: (v) => <span className="tnum font-mono">{fmt(v)}</span> },
    { title: '普通', dataIndex: 'regular', key: 'regular', align: 'right', render: (v) => <span className="tnum font-mono">{fmt(v)}</span> },
    { title: '报名', dataIndex: 'applicants', key: 'applicants', align: 'right', render: (v) => <span className="tnum font-mono">{v != null ? fmt(v) : '—'}</span> },
    {
      title: '计划/报名',
      key: 'rate',
      align: 'right',
      render: (_, pt) => {
        const r = ratePct(pt.regular ?? pt.total, pt.applicants);
        if (r == null) return '—';
        return (
          <span className={cn('tnum font-mono font-semibold', getRateTextClass(r))}>
            {r}%
          </span>
        );
      },
    },
    { title: '实录', dataIndex: 'admitted', key: 'admitted', align: 'right', render: (v) => <span className="tnum font-mono">{v != null ? fmt(v) : '—'}</span> },
    {
      title: '最低分',
      dataIndex: 'minScore',
      key: 'minScore',
      align: 'right',
      render: (v) => (v != null ? <span className="tnum font-mono font-semibold text-[var(--c-emerald)]">{v}</span> : '—'),
    },
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--c-muted-fg)]">
          {anyApplicants ? '历年(计划/报)：' : '历年计划：'}
        </span>
        {recent.map((pt) => {
          const v = valOf(pt);
          const isCur = pt.year === activeYear;
          const barW = v != null && v > 0 ? Math.max(14, Math.round((v / maxVal) * 100)) : 0;
          const r = ratePct(pt.regular ?? pt.total, pt.applicants);
          return (
            <span
              key={pt.year}
              title={`${pt.year}年 总计划 ${fmt(pt.total)} 人${pt.regular != null ? `（普通 ${fmt(pt.regular)}）` : ''}${pt.applicants != null ? ` · 报名 ${fmt(pt.applicants)} 人` : ''}${r != null ? ` · 计划/报名 ${r}%` : ''}${pt.minScore != null ? ` · 最低分 ${pt.minScore}` : ''}`}
              className={cn(
                'tnum relative inline-flex items-center gap-1 overflow-hidden rounded-sm border px-2 py-0.5 text-xs leading-5',
                isCur
                  ? 'border-[var(--c-accent)]/40 bg-[var(--c-accent-soft)] font-semibold text-[var(--c-accent)]'
                  : 'border-[var(--c-border)] bg-[var(--c-bg)] text-[var(--c-fg-sub)]',
              )}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-0 left-0 h-[2px]"
                style={{
                  width: `${barW}%`,
                  backgroundColor: isCur ? 'var(--c-accent)' : 'var(--c-border-strong)',
                }}
              />
              <span className="font-mono opacity-65">&apos;{String(pt.year).slice(2)}</span>
              <span>{fmt(v)}</span>
              {pt.applicants != null && (
                <span className={isCur ? 'opacity-75' : 'text-[var(--c-muted-fg)]'}>
                  /{fmt(pt.applicants)}
                </span>
              )}
            </span>
          );
        })}

        {isNewInYear ? (
          <Tag color="blue" className="m-0 text-xs">{activeYear} 新增</Tag>
        ) : delta !== null && delta !== 0 ? (
          <Tag color={delta > 0 ? 'green' : 'orange'} className="tnum m-0 font-mono text-xs">
            {delta > 0 ? `+${delta}` : `${delta}`}
          </Tag>
        ) : null}
      </div>

      {hasExtraDetail && (
        <Collapse
          ghost
          size="small"
          destroyOnHidden
          className="[&_.ant-collapse-header]:!px-0 [&_.ant-collapse-header]:!py-0.5 [&_.ant-collapse-content-box]:!px-0 [&_.ant-collapse-content-box]:!pt-1.5 [&_.ant-collapse-content-box]:!pb-0"
          items={[
            {
              key: 'hist',
              label: (
                <span className="text-xs font-medium text-[var(--c-accent)]">
                  历年明细（{history[0].year}—{history[history.length - 1].year} · {history.length} 年）
                </span>
              ),
              children: (
                <Table<PlanHistoryPoint>
                  rowKey="year"
                  size="small"
                  bordered
                  columns={columns}
                  dataSource={history.slice().reverse()}
                  pagination={false}
                  scroll={{ x: 'max-content' }}
                />
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
