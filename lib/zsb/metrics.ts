// 全站统一指标语义与口径标准：竞争度色阶、≥100% 口径说明、科目稳定性标签与英语分值权重。

import type { ExamStability } from './query';

/** 图表使用同一套数据配色，名额和报名人数在各页保持一致。 */
export const CHART_COLORS = {
  plan: '#204f9e', applicants: '#b9581a', regular: '#008270', rate: '#934721',
  public: '#087363', private: '#658fc9', privateLine: '#3268ab', admitted: '#07846f', muted: '#687c94',
} as const;

const numberFormat = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 });
const percentageFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 计划、报名、费用和分数沿用原始精度，缺失值不补零。 */
export function formatNumber(value?: number | null): string {
  return typeof value === 'number' && Number.isFinite(value) ? numberFormat.format(value) : '—';
}

/** 区间的两端沿用数值精度与千分位，同价只显示一个数。 */
export function formatRange(value?: number | readonly [number, number] | null): string | null {
  if (value == null) return null;
  const [min, max] = typeof value === 'number' ? [value, value] : value;
  if (!Number.isFinite(min) || !Number.isFinite(max)) return null;
  return min === max ? formatNumber(min) : `${formatNumber(min)}–${formatNumber(max)}`;
}

/** 学费、住宿费与合计费用按年显示。 */
export function formatAnnualFee(value?: number | readonly [number, number] | null): string | null {
  const amount = formatRange(value);
  return amount == null ? null : `${amount} 元/年`;
}

/** 输入为已换算为百分数的数值。列表与图表均保留一位小数。 */
export function formatPercent(value?: number | null): string {
  return typeof value === 'number' && Number.isFinite(value) ? percentageFormat.format(value) + '%' : '—';
}

/** 仅在分子和同口径的分母均有记录时计算比例。 */
export function percentOf(part: number | null | undefined, base: number | null | undefined): number | null {
  return part != null && base != null && Number.isFinite(part) && Number.isFinite(base) && base > 0
    ? part / base * 100 : null;
}

export type RateLevel = 'none' | 'tight' | 'moderate' | 'relaxed' | 'surplus';

export type RateVisual = {
  level: RateLevel;
  label: string;
  hint: string;
  textClass: string;
  stroke: string;
  tagColor: string;
};

/**
 * 全站统一「计划 / 报名比」语义与色阶：
 * - < 30%：红海竞争（琥珀橙）
 * - 30% – 64.9%：竞争适中（品牌蓝）
 * - 65% – 99.9%：相对宽松（翡翠绿）
 * - ≥ 100%：计划数达到或超过报名人数
 */
export function getRateVisual(ratePct: number | null | undefined): RateVisual {
  if (typeof ratePct !== 'number' || !Number.isFinite(ratePct)) {
    return {
      level: 'none',
      label: '未公布',
      hint: '缺少可比的普通计划或普通网报人数，无法计算计划/报名比',
      textClass: 'text-[var(--c-muted-fg)]',
      stroke: '#cbd5e4',
      tagColor: 'default',
    };
  }
  if (ratePct >= 100) {
    return {
      level: 'surplus',
      label: ratePct === 100 ? '计划与报名持平' : '计划多于报名',
      hint: ratePct === 100
        ? '计划/报名比为 100%，计划数与报名人数持平。实际录取以院校公告为准。'
        : `计划/报名比为 ${ratePct}%，计划数多于报名人数。录取和补录以院校公告为准。`,
      textClass: 'text-[var(--c-emerald)]',
      stroke: CHART_COLORS.regular,
      tagColor: 'green',
    };
  }
  if (ratePct >= 65) {
    return {
      level: 'relaxed',
      label: '相对宽松',
      hint: `计划/报名比 ${ratePct}%（65% 至不足 100%，相对宽松）`,
      textClass: 'text-[var(--c-emerald)]',
      stroke: CHART_COLORS.regular,
      tagColor: 'green',
    };
  }
  if (ratePct >= 30) {
    return {
      level: 'moderate',
      label: '竞争适中',
      hint: `计划/报名比 ${ratePct}%（30% 至不足 65%，竞争适中）`,
      textClass: 'text-[var(--c-accent)]',
      stroke: CHART_COLORS.plan,
      tagColor: 'blue',
    };
  }
  return {
    level: 'tight',
    label: '竞争激烈',
    hint: `计划/报名比 ${ratePct}%（不足 30%，竞争激烈）`,
    textClass: 'text-[var(--c-amber)]',
    stroke: CHART_COLORS.applicants,
    tagColor: 'orange',
  };
}

/** 获取计划报名比的竞争程度颜色。 */
export function getRateTextClass(ratePct: number | null | undefined): string {
  return getRateVisual(ratePct).textClass;
}

export function getStabilityMeta(
  stability: ExamStability | null | undefined,
  note?: string | null,
): { label: string; color: string; tip: string } | null {
  if (!stability) return null;
  if (stability === 'stable') {
    return {
      label: '科目稳定',
      color: 'cyan',
      tip: note ?? '已收录的最近两次科目名称相同，备考时请另行核对考试大纲与教材版本',
    };
  }
  if (stability === 'book_changed') {
    return {
      label: '教材有变',
      color: 'gold',
      tip: note ?? '专业课名称一致，但最新年份参考教材有调整，备考前请核对最新书目',
    };
  }
  if (stability === 'course_changed') {
    return {
      label: '科目曾变更',
      color: 'orange',
      tip: note ?? '最新年份更换过专业课考试科目，存在一定考纲变动风险',
    };
  }
  return {
    label: '首次收录',
    color: 'purple',
    tip: note ?? '此前未收录同校同专业的考试科目，无法判断是否首次开设',
  };
}

export function describeEnglishWeight(weightPct: number | null | undefined): {
  short: string;
  detail: string;
} | null {
  if (typeof weightPct !== 'number' || !Number.isFinite(weightPct)) return null;
  if (weightPct >= 45) {
    return {
      short: `英语占 ${weightPct}%`,
      detail: `英语统考占总分 ${weightPct}%（高英语权重），英语基础好的考生更具优势`,
    };
  }
  if (weightPct <= 35) {
    return {
      short: `英语占 ${weightPct}%`,
      detail: `英语统考占总分 ${weightPct}%（专业课主导），更利好专业课强、英语一般的考生`,
    };
  }
  return {
    short: `英语占 ${weightPct}%`,
    detail: `英语统考占总分 ${weightPct}%，英语与专业课权重较为均衡`,
  };
}

/** 关键制度节点（供历年趋势图叠加因果标线）。 */
export const POLICY_MARK_LINES = [
  { x: 2020, label: '2020 统考扩招', color: '#0f8564' },
  { x: 2024, label: '2024 无选择题', color: CHART_COLORS.plan },
  { x: 2026, label: '2026 单科控制线', color: CHART_COLORS.applicants },
];

/** 普通计划报名比的分档与图例，供筛选、分析和图表复用。 */
export const RATE_LEGEND_ITEMS = [
  { level: 'tight', range: '低于 30%', label: '<30% 激烈', dotClass: 'bg-[var(--c-amber)]' },
  { level: 'moderate', range: '30% 至不足 65%', label: '30% 至不足 65% 适中', dotClass: 'bg-[var(--c-accent)]' },
  { level: 'relaxed', range: '65% 至不足 100%', label: '65% 至不足 100% 宽松', dotClass: 'bg-[var(--c-emerald)]' },
  { level: 'surplus', range: '100% 及以上', label: '≥100% 计划数不低于报名人数', dotClass: 'bg-[var(--c-emerald)] ring-2 ring-[var(--c-emerald)]/30' },
] as const;

export const RATE_BANDS = [
  ...RATE_LEGEND_ITEMS,
  { level: 'none', range: '缺少可比数据', label: '缺少可比数据', dotClass: 'bg-[var(--c-border-strong)]' },
] as const;

/** 基于最新年度数据动态生成 2027 备考判断核心数字卡片，消除页面硬编码。 */
export function buildGuidanceMetrics(latest?: {
  year?: number | null;
  publicSharePct?: number | null;
  applicantsTotal?: number | null;
  suppPlan?: number | null;
} | null): Record<string, { value: string; unit: string; compact: string }> {
  const yr = latest?.year ?? 2026;
  const pubShare = formatPercent(latest?.publicSharePct);
  const appWan =
    latest?.applicantsTotal != null && Number.isFinite(latest.applicantsTotal)
      ? `${(latest.applicantsTotal / 10000).toFixed(2)}万`
      : '—';
  const suppStr =
    latest?.suppPlan != null && Number.isFinite(latest.suppPlan)
      ? latest.suppPlan.toLocaleString('zh-CN')
      : '—';

  return {
    公办格局: { value: pubShare, unit: '公办普通占比', compact: pubShare },
    总量走势: { value: appWan, unit: `${yr} 网报人数`, compact: appWan },
    单科门槛: { value: '≥30%', unit: '常见专业课控制线', compact: '双科≥30%' },
    志愿机制: { value: '1×1', unit: '限报 1 校 1 专业', compact: '1校1专业' },
    补录机会: { value: suppStr, unit: `${yr} 补录计划`, compact: suppStr === '—' ? '—' : `${suppStr}人` },
    免试专项: { value: '3 通道', unit: '专项 · 退役 · 技能', compact: '3类通道' },
  };
}
