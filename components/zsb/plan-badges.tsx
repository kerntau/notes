'use client';

// 计划条目共用的办学性质标签、匹配度标签、稳定性/英语权重标签与网报口径说明。

import { Tag, Tooltip } from 'antd';
import { useI18n } from '@/lib/i18n';
import type { Locale } from '@/lib/ui-settings';
import { describeEnglishWeight, getStabilityMeta } from '@/lib/zsb/metrics';
import { computeEnglishWeight, type ExamStability, type MatchKey, type Track } from '@/lib/zsb/query';
import { cn } from '@/components/ui/cn';

/** 专业可报匹配度统一语义配置（供查可报、院校详情、专业详情共用）。 */
export const MATCH_META: Record<MatchKey, { label: string; shortLabel: string; labelEn: string; shortLabelEn: string; color: string }> = {
  yes: { label: '专业明确可报', shortLabel: '明确可报', labelEn: 'Direct Match', shortLabelEn: 'Direct', color: 'green' },
  category: { label: '所属大类覆盖', shortLabel: '大类覆盖', labelEn: 'Category Match', shortLabelEn: 'Category', color: 'purple' },
  unrestricted: { label: '不限专业', shortLabel: '不限专业', labelEn: 'Open Major', shortLabelEn: 'Open', color: 'blue' },
};

/** 办学性质标签（公办翡翠绿，民办中性灰），全站统一尺寸与视觉重量。 */
export function SchoolTypeTag({
  type,
  className,
}: {
  type?: string | null;
  className?: string;
}) {
  const { trSchoolType } = useI18n();
  if (!type) return null;
  return (
    <Tag color={type === '公办' ? 'green' : 'default'} className={cn('m-0 shrink-0 text-xs', className)}>
      {trSchoolType(type)}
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
  const { isEn } = useI18n();
  if (!level || level === 'no') return null;
  const meta = MATCH_META[level];
  const label = compact ? (isEn ? meta.shortLabelEn : meta.shortLabel) : (isEn ? meta.labelEn : meta.label);
  return (
    <Tag color={meta.color} className="m-0 text-xs">
      {label}
      {!compact && reason ? ` · ${reason}` : ''}
    </Tag>
  );
}

/** 生成统一的「计划/报名比」口径悬停说明，供 PlanMetric.rateScopeNote 复用。 */
export function buildRateScopeNote({
  track = 'regular',
  applicantsSource,
  planIncludesAllTracks = false,
  locale = 'zh',
}: {
  track?: Track;
  applicantsSource?: 'official' | 'third_party' | null;
  planIncludesAllTracks?: boolean;
  locale?: Locale;
}): string | undefined {
  const en = locale === 'en';
  const parts: string[] = [];
  if (track === 'all' || planIncludesAllTracks) {
    parts.push(
      en
        ? 'Ratio is computed using Regular quota ÷ Regular applicants (excluding Special/Veteran/Skills seats)'
        : '计划/报名比按普通考生计划 ÷ 普通考生网报人数口径计算（不含专项/退役/技能单列计划）',
    );
  }
  if (applicantsSource === 'official') {
    parts.push(en ? 'Applicant source: Official notice' : '网报数来源：官方公告');
  } else if (applicantsSource === 'third_party') {
    parts.push(
      en
        ? 'Applicant source: Public third-party aggregation (for reference only)'
        : '网报数来源：第三方公开汇总，仅供志愿热度参考',
    );
  }
  return parts.length ? parts.join(en ? '; ' : '；') : undefined;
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
  const { locale } = useI18n();
  const stability = getStabilityMeta(examStability, examStabilityNote, locale);
  const weightPct = computeEnglishWeight({ examTotalScoreNum, examPublicCourse });
  const weight = describeEnglishWeight(weightPct, locale);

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
