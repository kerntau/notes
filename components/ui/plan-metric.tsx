'use client';

// 计划 × 报名 × 计划/报名比紧凑视觉指标块：桌面端靠右纵排，移动端通栏三格。

import { Progress } from 'antd';
import { cn } from './cn';

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

function rateTone(rate: number | null | undefined): { text: string; stroke: string } {
  if (rate == null) return { text: 'text-[var(--c-muted-fg)]', stroke: '#cbd5e4' };
  if (rate < 25) return { text: 'text-[var(--c-amber)]', stroke: '#d46b17' };
  if (rate >= 65) return { text: 'text-[var(--c-emerald)]', stroke: '#0f8564' };
  return { text: 'text-[var(--c-accent)]', stroke: '#1c5bd6' };
}

export function PlanMetric({
  plan,
  planLabel,
  applicants,
  ratePct,
  subText,
}: {
  plan: number | null | undefined;
  planLabel: string;
  applicants?: number | null;
  ratePct?: number | null;
  subText?: string | null;
}) {
  const tone = rateTone(ratePct);
  const pctWidth = ratePct != null ? Math.min(100, Math.max(6, Math.round(ratePct))) : 0;

  return (
    <div className="tnum shrink-0 sm:w-[148px]">
      <div className="grid grid-cols-3 divide-x divide-[var(--c-border)] border border-[var(--c-border)] bg-[var(--c-bg)] py-2 text-center sm:hidden">
        <div className="px-2">
          <p className="text-xs text-[var(--c-muted-fg)]">{planLabel}</p>
          <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">{fmt(plan)}</p>
        </div>
        <div className="px-2">
          <p className="text-xs text-[var(--c-muted-fg)]">报名人数</p>
          <p className="mt-0.5 text-sm font-bold text-[var(--c-fg)]">
            {applicants != null ? fmt(applicants) : '—'}
          </p>
        </div>
        <div className="px-2">
          <p className="text-xs text-[var(--c-muted-fg)]">计划/报名</p>
          <p className={cn('mt-0.5 text-sm font-bold', tone.text)}>
            {ratePct != null ? `${ratePct}%` : '—'}
          </p>
        </div>
      </div>

      <div className="hidden sm:flex sm:flex-col sm:items-end">
        <div className="flex items-baseline gap-1">
          <span className="font-mono text-xl font-bold tracking-tight text-[var(--c-fg)]">{fmt(plan)}</span>
          <span className="text-xs text-[var(--c-muted-fg)]">人</span>
        </div>
        <p className="text-xs text-[var(--c-muted-fg)]">{subText ?? planLabel}</p>

        {applicants != null ? (
          <div className="mt-2 w-full space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[var(--c-muted-fg)]">{fmt(applicants)} 报</span>
              <span className={cn('font-semibold', tone.text)}>
                {ratePct != null ? `${ratePct}%` : '—'}
              </span>
            </div>
            <Progress
              percent={pctWidth}
              showInfo={false}
              size={['100%', 6]}
              strokeColor={tone.stroke}
              railColor="#edf1f7"
              className="!m-0 !leading-none"
            />
          </div>
        ) : (
          <p className="mt-2 text-xs text-[var(--c-muted-fg)]">报名未公布</p>
        )}
      </div>
    </div>
  );
}
