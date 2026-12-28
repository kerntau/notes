'use client';

// 计划条目共用的稳定性标签、英语权重标签与网报口径说明辅助函数。

import { Tooltip } from '@/components/ui/tooltip';
import { StatusTag } from '@/components/ui/status-tag';
import { describeEnglishWeight, getStabilityMeta } from '@/lib/zsb/metrics';
import { computeEnglishWeight, type ExamStability, type Track } from '@/lib/zsb/query';

/** 说明计划与报名的统计范围和来源。 */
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
    parts.push('计划报名比为普通计划人数除以普通网报人数，不含专项、退役士兵及技能免试计划');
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
        <Tooltip content={weight.detail}>
          <StatusTag className="m-0 cursor-help text-xs">{weight.short}</StatusTag>
        </Tooltip>
      )}
      {stability && (
        <Tooltip content={stability.tip}>
          <StatusTag color={stability.color} className="m-0 cursor-help text-xs">
            {stability.label}
          </StatusTag>
        </Tooltip>
      )}
    </>
  );
}
