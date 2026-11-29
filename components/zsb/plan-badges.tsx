'use client';

// 计划条目共用的办学性质标签、匹配度标签、稳定性/英语权重标签与网报口径说明。

import { Tag, Tooltip } from 'antd';
import { describeEnglishWeight, getStabilityMeta } from '@/lib/zsb/metrics';
import { computeEnglishWeight, type ExamStability, type MatchKey, type Track } from '@/lib/zsb/query';
import { cn } from '@/components/ui/cn';

/** 专业可报匹配度统一语义配置（供查可报、院校详情、专业详情共用）。 */
export const MATCH_META: Record<MatchKey, { label: string; shortLabel: string; color: string }> = {
  yes: { label: '专业明确可报', shortLabel: '明确可报', color: 'green' },
  category: { label: '所属大类覆盖', shortLabel: '大类覆盖', color: 'purple' },
  unrestricted: { label: '不限专业', shortLabel: '不限专业', color: 'blue' },
};

/** 办学性质标签（公办翡翠绿，民办中性灰），全站统一尺寸与视觉重量。 */
export function SchoolTypeTag({
  type,
  className,
}: {
  type?: string | null;
  className?: string;
}) {
  if (!type) return null;
  return (
    <Tag color={type === '公办' ? 'green' : 'default'} className={cn('m-0 shrink-0 text-xs', className)}>
      {type}
    </Tag>
  );
}

/** 专科可报匹配度标签。 */
export function MatchLevelTag({
  level,
  reason,
  compact = false,
}: {
  level?: MatchKey | 'no' | null;
  reason?: string | null;
  compact?: boolean;
}) {
  if (!level || level === 'no') return null;
  const meta = MATCH_META[level];
  return (
    <Tag color={meta.color} className="m-0 text-xs">
      {compact ? meta.shortLabel : meta.label}
      {!compact && reason ? ` · ${reason}` : ''}
    </Tag>
  );
}

/** 生成统一的「计划/报名比」口径悬停说明，供 PlanMetric.rateScopeNote 复用。 */
export function buildRateScopeNote({
  track = 'regular',
  applicantsSource,
  planIncludesAllTracks = false,
}: {
  track?: Track;
  applicantsSource?: 'official' | 'third_party' | null;
  planIncludesAllTracks?: boolean;
}): string | undefined {
  const parts: string[] = [];
  if (track === 'all' || planIncludesAllTracks) {
    parts.push('计划/报名比按普通考生计划 ÷ 普通考生网报人数口径计算（不含专项/退役/技能单列计划）');
  }
  if (applicantsSource === 'official') {
    parts.push('网报数来源：官方公告');
  } else if (applicantsSource === 'third_party') {
    parts.push('网报数来源：第三方公开汇总，仅供志愿热度参考');
  }
  return parts.length ? parts.join('；') : undefined;
}

/** 渲染专业课/教材稳定性徽标 + 英语分值占比徽标。 */
export function ExamMetaTags({
  examStability,
  examStabilityNote,
  examTotalScoreNum,
  examPublicCourse,
}: {
  examStability?: ExamStability | null;
  examStabilityNote?: string | null;
  examTotalScoreNum?: number | null;
  examPublicCourse?: string | null;
}) {
  const stability = getStabilityMeta(examStability, examStabilityNote);
  const weightPct = computeEnglishWeight({ examTotalScoreNum, examPublicCourse });
  const weight = describeEnglishWeight(weightPct);

  if (!stability && !weight) return null;

  return (
    <>
      {weight && (
        <Tooltip title={weight.detail}>
          <Tag className="m-0 cursor-help text-xs">{weight.short}</Tag>
        </Tooltip>
      )}
      {stability && (
        <Tooltip title={stability.tip}>
          <Tag color={stability.color} className="m-0 cursor-help text-xs">
            {stability.label}
          </Tag>
        </Tooltip>
      )}
    </>
  );
}
