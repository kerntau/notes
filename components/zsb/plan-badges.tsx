'use client';

// 计划条目共用的稳定性标签、英语权重标签与网报口径说明辅助函数。

import { Tag, Tooltip } from 'antd';
import { describeEnglishWeight, getStabilityMeta } from '@/lib/zsb/metrics';
import { computeEnglishWeight, type ExamStability, type Track } from '@/lib/zsb/query';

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
