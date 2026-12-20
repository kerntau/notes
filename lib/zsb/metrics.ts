// 全站统一指标语义与口径标准：竞争度色阶、≥100% 口径说明、科目稳定性标签与英语分值权重。

import type { ExamStability } from './query';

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
      hint: '暂未采集到该条目的网报人数，无法计算计划/报名比',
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
      stroke: '#0f8564',
      tagColor: 'green',
    };
  }
  if (ratePct >= 65) {
    return {
      level: 'relaxed',
      label: '相对宽松',
      hint: `计划/报名比 ${ratePct}%（≥65% 相对宽松，接近或高于全省 2026 整体水平 69.4%）`,
      textClass: 'text-[var(--c-emerald)]',
      stroke: '#0f8564',
      tagColor: 'green',
    };
  }
  if (ratePct >= 30) {
    return {
      level: 'moderate',
      label: '竞争适中',
      hint: `计划/报名比 ${ratePct}%（30% 至不足 65%，接近 2026 公办平均水平 32.4%）`,
      textClass: 'text-[var(--c-accent)]',
      stroke: '#1c5bd6',
      tagColor: 'blue',
    };
  }
  return {
    level: 'tight',
    label: '竞争激烈',
    hint: `计划/报名比 ${ratePct}%（<30% 属高竞争赛道，报录比约 ${(100 / Math.max(0.1, ratePct)).toFixed(1)}:1）`,
    textClass: 'text-[var(--c-amber)]',
    stroke: '#d46b17',
    tagColor: 'orange',
  };
}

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
      tip: note ?? '近 2—3 年考试科目与核心教材保持一致，可放心沿用往年复习规划',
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
    label: '新开专业',
    color: 'purple',
    tip: note ?? '近期新增招生专业，暂无往年考情与报录比对照',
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

/** 全省 2026 基准线（用于个体格局诊断对照）。 */
export const PROVINCE_BENCHMARK_2026 = {
  publicSharePct: 19.3,
  overallRatePct: 69.4,
  publicRatePct: 32.4,
  privateRatePct: 86.1,
};

/** 关键制度节点（供历年趋势图叠加因果标线）。 */
export const POLICY_MARK_LINES = [
  { x: 2020, label: '2020 统考扩招', color: '#0f8564' },
  { x: 2024, label: '2024 无选择题', color: '#1c5bd6' },
  { x: 2026, label: '2026 双单科30%线', color: '#d46b17' },
];

/** 报录比色阶图例（全站统一标准）。 */
export const RATE_LEGEND_ITEMS = [
  { label: '<30% 激烈', dotClass: 'bg-[var(--c-amber)]' },
  { label: '30% 至不足 65% 适中', dotClass: 'bg-[var(--c-accent)]' },
  { label: '65% 至不足 100% 宽松', dotClass: 'bg-[var(--c-emerald)]' },
  { label: '≥100% 计划数不低于报名人数', dotClass: 'bg-[var(--c-emerald)] ring-2 ring-[var(--c-emerald)]/30' },
];

/** 基于最新年度数据动态生成 2027 备考判断核心数字卡片，消除页面硬编码。 */
export function buildGuidanceMetrics(latest?: {
  year?: number | null;
  publicSharePct?: number | null;
  applicantsTotal?: number | null;
  suppPlan?: number | null;
} | null): Record<string, { value: string; unit: string; compact: string }> {
  const yr = latest?.year ?? 2026;
  const pubShare = latest?.publicSharePct != null ? `${latest.publicSharePct}%` : '—';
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
    单科门槛: { value: '≥30%', unit: '双单科省控线', compact: '双科≥30%' },
    志愿机制: { value: '1×1', unit: '限报 1 校 1 专业', compact: '1校1专业' },
    补录机会: { value: suppStr, unit: `${yr} 补录计划`, compact: suppStr === '—' ? '—' : `${suppStr}人` },
    免试专项: { value: '3 通道', unit: '专项 · 退役 · 技能', compact: '3类通道' },
  };
}
