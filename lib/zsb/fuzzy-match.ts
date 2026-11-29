// 零依赖毫秒级中文 + 拼音全拼 + 简拼首字母 + 模糊容错匹配引擎。
// 构建脚本预生成 py（无音调全拼）与 pyInit（首字母缩写），运行时直接打分排序。

export type PinyinFields = {
  py?: string | null;
  pyInit?: string | null;
};

function normQuery(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s\u3000''-]+/g, '');
}

/** 判断 needle 是否为 haystack 的有序子序列（容错跳字匹配，如 "hbsdx" 命中 "hbsfdx"）。 */
function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 2 || needle.length > haystack.length) return false;
  let j = 0;
  for (let i = 0; i < haystack.length && j < needle.length; i++) {
    if (haystack[i] === needle[j]) j += 1;
  }
  return j === needle.length;
}

/** 轻量 1 字符编辑距离容错（仅针对 ≥3 字符的纯字母或中文，防止短词误召回）。 */
function withinOneEdit(a: string, b: string): boolean {
  if (a.length < 3 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) i += 1;
      else if (b.length > a.length) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/**
 * 计算查询词与候选条目的匹配得分（0 = 不命中；分值越高越靠前）：
 * - 精确相等：120
 * - 文本前缀命中：100
 * - 文本子串命中：85
 * - 首字母精确/前缀命中：78 / 72
 * - 全拼前缀/子串命中：68 / 60
 * - 首字母子串/子序列或 1 字符拼写容错：45 / 35
 */
export function scoreFuzzyMatch(
  query: string,
  primaryText: string,
  extras: (string | null | undefined)[] = [],
  pinyin?: PinyinFields | null,
): number {
  const raw = query.trim().toLowerCase();
  if (!raw) return 1;

  const q = normQuery(raw);
  const p = primaryText.toLowerCase();
  const pNorm = normQuery(primaryText);

  if (p === raw || pNorm === q) return 120;
  if (p.startsWith(raw) || pNorm.startsWith(q)) return 100;
  if (p.includes(raw) || pNorm.includes(q)) return 85;

  const pyInit = (pinyin?.pyInit ?? '').toLowerCase();
  const py = (pinyin?.py ?? '').toLowerCase();
  const isAscii = /^[a-z0-9]+$/.test(q);

  if (isAscii && (pyInit || py)) {
    if (pyInit === q) return 78;
    if (pyInit.startsWith(q)) return 72;
    if (py.startsWith(q)) return 68;
    if (pyInit.includes(q)) return 62;
    if (py.includes(q)) return 58;
    if (q.length >= 2 && isSubsequence(q, pyInit)) return 46;
    if (q.length >= 3 && withinOneEdit(q, pyInit)) return 36;
  }

  for (const extra of extras) {
    if (!extra) continue;
    const e = extra.toLowerCase();
    if (e.includes(raw)) return 65;
  }

  // 中文多字跳字容错（如“湖师大”命中“湖北师范大学”）
  if (!isAscii && q.length >= 2 && isSubsequence(q, pNorm)) return 42;
  if (!isAscii && q.length >= 3 && withinOneEdit(q, pNorm)) return 32;

  return 0;
}

export function matchesFuzzy(
  query: string,
  primaryText: string,
  extras: (string | null | undefined)[] = [],
  pinyin?: PinyinFields | null,
): boolean {
  return scoreFuzzyMatch(query, primaryText, extras, pinyin) > 0;
}
