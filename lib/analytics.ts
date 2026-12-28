// 统计聚合工具：统一「未公布 / null / 含单位文本」解析，禁止把缺失当 0。
// 供图表、汇总、对比托盘共用同一口径：可计算行数 + 覆盖率始终跟随结果。

/** 解析为数字；null/未公布/无数字 → null */
export function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s || s === '未公布' || s === '—' || s === '-') return null;
  const values = s.split(/[（(]/)[0].match(/-?\d[\d,]*(?:\.\d+)?/g);
  if (values?.length !== 1) return null;
  const n = Number(values[0].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 一串值里有多少有值，覆盖率 */
export function coverage(values: ReadonlyArray<unknown>): { have: number; total: number; ratio: number } {
  const have = values.filter((v) => num(v) !== null).length;
  return { have, total: values.length, ratio: values.length ? have / values.length : 0 };
}

/** 计划 vs 报名可得率：录取率只输出有值年份 */
export function planApplyRatio(plan: number | null, applicants: number | null): number | null {
  if (plan === null || applicants === null || applicants === 0) return null;
  return Math.round((plan / applicants) * 10000) / 100;
}

export type Series = { name: string; values: (number | null)[] };

/** 折线数据：缺失年份断开（null 不连线） */
export function toLine(rows: ReadonlyArray<Record<string, unknown>>, field: string): { x: number[]; y: (number | null)[] } {
  const x: number[] = [];
  const y: (number | null)[] = [];
  for (const r of rows) {
    x.push(Number(r.year));
    y.push(num(r[field]));
  }
  return { x, y };
}

/** 按 key 分组并求和一个数值字段 */
export function groupSum<T extends Record<string, unknown>>(rows: T[], key: string, field: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) {
    const k = String(r[key]);
    const v = num(r[field]);
    if (v === null) continue;
    out[k] = (out[k] ?? 0) + v;
  }
  return out;
}

/** 按 key 聚合为排名数组 */
export function topBy<T extends Record<string, unknown>>(
  rows: T[],
  key: string,
  field: string,
  n = 10,
): { label: string; value: number }[] {
  const sums = groupSum(rows, key, field);
  return Object.entries(sums)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}

/** 百分比（分母 0 或缺失 → null） */
export function pct(part: number | null, whole: number | null): number | null {
  if (part === null || whole === null || whole === 0) return null;
  return Math.round((part / whole) * 1000) / 10;
}

export const fmt = (v: number | null, unit = ''): string =>
  v === null ? '未公布' : v.toLocaleString('zh-CN') + unit;
