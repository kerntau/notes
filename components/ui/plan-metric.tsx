'use client';

// 计划 × 报名 × 计划/报名比紧凑视觉指标块：桌面端靠右纵排，移动端通栏三格。
// 统一竞争色阶与口径提示（区分普通赛道 vs 非普通赛道，并对 >100% 报名不足计划给出明确语义说明）。

import { Progress, Tooltip } from 'antd';
import { getRateVisual } from '@/lib/zsb/metrics';
import { cn } from './cn';

function fmt(n: number | null | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—';
}

export function PlanMetric({
  plan,
  planLabel,
  applicants,
  ratePct,
  subText,
  hideRateReason,
  rateScopeNote,
}: {
  plan: number | null | undefined;
  planLabel: string;
  applicants?: number | null;
  ratePct?: number | null;
  subText?: string | null;
  /** 非普通赛道（专项/退役/技能）不混挂普通考生报名人数，传此文案替代展示。 */
  hideRateReason?: string | null;
  /** 鼠标悬停补充说明计算口径（如总计划 vs 普通计划/普通报名）。 */
  rateScopeNote?: string | null;
}) {
  const rv = getRateVisual(ratePct);
  const pctWidth = ratePct != null ? Math.min(100, Math.max(6, Math.round(ratePct))) : 0;
  const showDemand = !hideRateReason && applicants != null;
  const tooltipText = [rv.hint, rateScopeNote].filter(Boolean).join('；');

  return (
    <div className="tnum shrink-0 sm:w-[152px]">
      <div className="grid grid-cols-3 divide-x divide-[var(--c-border)] rounded-md border border-[var(--c-border)] bg-[var(--c-bg)] py-2 text-center sm:hidden">
        <div className="min-w-0 px-2">
          <p className="truncate text-xs text-[var(--c-muted-fg)]">{planLabel}</p>
          <p className="mt-0.5 whitespace-nowrap text-sm font-bold text-[var(--c-fg)]">{fmt(plan)}</p>
        </div>
        <div className="min-w-0 px-2">
          <p className="truncate text-xs text-[var(--c-muted-fg)]">{hideRateReason ? '报名口径' : '普通报名'}</p>
          <p className="mt-0.5 whitespace-nowrap text-sm font-bold text-[var(--c-fg)]">
            {showDemand ? fmt(applicants) : '—'}
          </p>
        </div>
        <div className="min-w-0 px-2">
          <p className="truncate text-xs text-[var(--c-muted-fg)]">计划/报名</p>
          <p className={cn('mt-0.5 whitespace-nowrap text-sm font-bold', showDemand ? rv.textClass : 'text-[var(--c-muted-fg)]')}>
            {showDemand && ratePct != null ? `${ratePct}%` : '—'}
          </p>
        </div>
      </div>

      <div className="hidden sm:flex sm:flex-col sm:items-end">
        <div className="flex items-baseline gap-1 whitespace-nowrap">
          <span className="font-mono text-xl font-bold tracking-tight text-[var(--c-fg)]">{fmt(plan)}</span>
          <span className="text-xs text-[var(--c-muted-fg)]">人</span>
        </div>
        <p className="text-right text-xs text-[var(--c-muted-fg)]">{subText ?? planLabel}</p>

        {hideRateReason ? (
          <Tooltip title="全省网报人数按普通考生分专业统计，专项/退役/技能赛道无对应分专业网报明细，不混算报录比">
            <p className="mt-2 text-right text-xs text-[var(--c-muted-fg)]">{hideRateReason}</p>
          </Tooltip>
        ) : showDemand ? (
          <Tooltip title={tooltipText}>
            <div className="mt-2 w-full cursor-help space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--c-muted-fg)]">{fmt(applicants)} 报</span>
                <span className={cn('font-semibold', rv.textClass)}>
                  {ratePct != null ? `${ratePct}%` : '—'}
                  {ratePct != null && ratePct >= 100 && <span className="ml-0.5 font-normal">·足额</span>}
                </span>
              </div>
              <Progress
                percent={pctWidth}
                showInfo={false}
                size={['100%', 6]}
                strokeColor={rv.stroke}
                railColor="#edf1f7"
                className="!m-0 !leading-none"
              />
            </div>
          </Tooltip>
        ) : (
          <p className="mt-2 text-xs text-[var(--c-muted-fg)]">报名未公布</p>
        )}
      </div>
    </div>
  );
}
