'use client';

// 计划条目共用的办学性质微标、匹配度状态标、科目元信息与网报口径说明。
// 现代政务风格：精密 4px 圆角 + 低饱和软底色块 + 状态圆点，清晰直观、扫读效率高。

import { Tooltip } from '@/components/ui/tooltip';
import { useI18n } from '@/lib/i18n';
import type { Locale } from '@/lib/ui-settings';
import { describeEnglishWeight, getStabilityMeta } from '@/lib/zsb/metrics';
import { computeEnglishWeight, type ExamStability, type MatchKey, type Track } from '@/lib/zsb/query';
import { cn } from '@/components/ui/cn';

/** 专业可报匹配度统一语义配置（供查可报、院校详情、专业详情共用）。 */
export const MATCH_META: Record<
  MatchKey,
  {
    label: string;
    shortLabel: string;
    labelEn: string;
    shortLabelEn: string;
    dotClass: string;
    borderClass: string;
    bgClass: string;
    textClass: string;
  }
> = {
  yes: {
    label: '专业明确可报',
    shortLabel: '明确可报',
    labelEn: 'Direct Match',
    shortLabelEn: 'Direct',
    dotClass: 'bg-[var(--c-emerald)]',
    borderClass: 'border-transparent',
    bgClass: 'bg-[var(--c-emerald-soft)]',
    textClass: 'text-[var(--c-emerald)]',
  },
  category: {
    label: '所属大类覆盖',
    shortLabel: '大类覆盖',
    labelEn: 'Category Match',
    shortLabelEn: 'Category',
    dotClass: 'bg-[var(--c-accent)]',
    borderClass: 'border-transparent',
    bgClass: 'bg-[var(--c-accent-soft)]',
    textClass: 'text-[var(--c-accent)]',
  },
  unrestricted: {
    label: '不限专业',
    shortLabel: '不限专业',
    labelEn: 'Open Major',
    shortLabelEn: 'Open',
    dotClass: 'bg-[var(--c-fg-sub)]',
    borderClass: 'border-transparent',
    bgClass: 'bg-[var(--c-surface)]',
    textClass: 'text-[var(--c-fg-sub)]',
  },
};

/** 办学性质微标：低饱和软底徽章 + 精致状态点。 */
export function SchoolTypeTag({
  type,
  className,
}: {
  type?: string | null;
  className?: string;
}) {
  const { trSchoolType } = useI18n();
  if (!type) return null;
  const isPublic = type === '公办';
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium leading-4',
        isPublic
          ? 'bg-[var(--c-accent-soft)] text-[var(--c-accent)]'
          : 'bg-[var(--c-surface)] text-[var(--c-fg-sub)]',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'inline-block h-1.5 w-1.5 shrink-0 rounded-full',
          isPublic ? 'bg-[var(--c-accent)]' : 'bg-[var(--c-muted-fg)]',
        )}
      />
      <span>{trSchoolType(type)}</span>
    </span>
  );
}

/** 专科可报匹配度主状态标：柔和软底徽章 + 状态点。 */
export function MatchLevelTag({
  level,
  reason,
  compact = false,
}: {
  level?: MatchKey | 'no' | null;
  reason?: string | null;
  compact?: boolean;
}) {
  const { isEn, trMatchReason } = useI18n();
  if (!level || level === 'no') return null;
  const meta = MATCH_META[level];
  const label = compact ? (isEn ? meta.shortLabelEn : meta.shortLabel) : (isEn ? meta.labelEn : meta.label);
  const localizedReason = trMatchReason(reason);
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium leading-4',
        meta.bgClass,
        meta.textClass,
      )}
    >
      <span aria-hidden className={cn('inline-block h-1.5 w-1.5 shrink-0 rounded-full', meta.dotClass)} />
      <span>
        {label}
        {!compact && localizedReason ? (isEn ? ` (${localizedReason})` : `（${localizedReason}）`) : ''}
      </span>
    </span>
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

/**
 * 渲染英语分值占比 + 专业课/教材稳定性元信息。
 */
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

  const isWarning = examStability === 'book_changed' || examStability === 'course_changed';
  const isNew = examStability === 'new';

  return (
    <span className="inline-flex flex-wrap items-center gap-x-2.5 text-sm">
      {weight && (
        <Tooltip content={weight.detail}>
          <span className="cursor-help text-[var(--c-muted-fg)] underline decoration-dotted underline-offset-2">
            {weight.short}
          </span>
        </Tooltip>
      )}
      {weight && stability && (
        <span className="h-3 w-px bg-[var(--c-border-strong)]" aria-hidden />
      )}
      {stability && (
        <Tooltip content={stability.tip}>
          <span
            className={cn(
              'inline-flex cursor-help items-center gap-1',
              isWarning
                ? 'font-medium text-[var(--c-amber)]'
                : isNew
                  ? 'font-medium text-[var(--c-accent)]'
                  : 'text-[var(--c-muted-fg)]',
            )}
          >
            {(isWarning || isNew) && (
              <span
                aria-hidden
                className={cn(
                  'inline-block h-1.5 w-1.5 rounded-full',
                  isWarning ? 'bg-[var(--c-amber)]' : 'bg-[var(--c-accent)]',
                )}
              />
            )}
            <span>{stability.label}</span>
          </span>
        </Tooltip>
      )}
    </span>
  );
}
