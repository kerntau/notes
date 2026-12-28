// 全站统一模糊搜索引擎：五级相关性打分（精确/前缀 → 简称/曾用名/旧称 → 拼音/首字母 → 有序子序列 → 1字容错）+ 空格多词组合。
// 注意：本模块仅用于检索召回与输入纠偏，不参与 scope.ts 的确定性报考资格判定。

import type { SearchIndexEntry } from './data';

export type SearchMatchKind =
  | 'exact'
  | 'prefix'
  | 'code'
  | 'course'
  | 'short_alias'
  | 'old_alias'
  | 'pinyin'
  | 'contains'
  | 'subseq'
  | 'fuzzy'
  | 'multi';

export type SearchHit<T = SearchIndexEntry> = {
  item: T;
  score: number;
  matchKind: SearchMatchKind;
  matchedTerm?: string;
  matchIndices?: number[];
};

export const MATCH_KIND_LABEL: Partial<Record<SearchMatchKind, string>> = {
  short_alias: '简称',
  old_alias: '曾用名',
  code: '代码',
  pinyin: '拼音',
  subseq: '模糊',
  fuzzy: '容错',
  multi: '多词',
};

/** 规范化检索词：全角转半角、去多余空白、转小写。 */
export function normalizeQuery(raw: string): string {
  return String(raw ?? '')
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    .replace(/[（()）·•\-—–,，、/／]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function compact(raw: string): string {
  return normalizeQuery(raw).replace(/\s+/g, '');
}

/** 回车和点击查询只自动接受唯一的完整名称、代码、别名或拼音，重名时保留原文供选择。 */
export function resolveSearchEntry(entries: SearchIndexEntry[], raw: string): SearchIndexEntry | null {
  const key = compact(raw);
  if (!key) return null;
  const exact = entries.filter((entry) => compact(entry.name) === key || entry.code?.toLowerCase() === key
    || entry.codes?.some((code) => code.toLowerCase() === key));
  if (exact.length) return exact.length === 1 ? exact[0] : null;
  const aliases = entries.filter((entry) =>
    entry.shortAliases.some((value) => compact(value) === key)
    || entry.oldAliases.some((value) => compact(value) === key)
    || entry.py === key || entry.pyInit === key
    || entry.aliasPy.includes(key) || entry.aliasPyInit.includes(key));
  return aliases.length === 1 ? aliases[0] : null;
}

/** 计算有序子序列命中位置（例如 "湖理" 命中 "湖北理工学院" 的 [0, 2]）。 */
export function matchSubsequenceIndices(target: string, query: string): number[] | null {
  if (!query || query.length > target.length) return null;
  const t = target.toLowerCase();
  const q = query.toLowerCase();
  const indices: number[] = [];
  let qi = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti += 1) {
    if (t[ti] === q[qi]) {
      indices.push(ti);
      qi += 1;
    }
  }
  return qi === q.length ? indices : null;
}

/** 限制上限的编辑距离（仅判断距离是否 <= maxDist，极快）。 */
function boundedLevenshtein(a: string, b: string, maxDist = 1): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev = new Array<number>(n + 1);
  let cur = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;

  for (let i = 1; i <= m; i += 1) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      cur[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}

/** 在较长文本中滑动窗口检测 1 字容错（如 "机械制照" 命中 "机械制造及其自动化"）。 */
function fuzzySubstringHit(target: string, query: string): number[] | null {
  const t = target.toLowerCase();
  const q = query.toLowerCase();
  if (q.length < 3 || t.length < 3) return null;
  const winMin = Math.max(2, q.length - 1);
  const winMax = Math.min(t.length, q.length + 1);
  for (let len = q.length; len <= winMax; len += 1) {
    for (let i = 0; i + len <= t.length; i += 1) {
      if (boundedLevenshtein(t.slice(i, i + len), q, 1) <= 1) {
        return Array.from({ length: len }, (_, k) => i + k);
      }
    }
  }
  for (let len = winMin; len < q.length; len += 1) {
    for (let i = 0; i + len <= t.length; i += 1) {
      if (boundedLevenshtein(t.slice(i, i + len), q, 1) <= 1) {
        return Array.from({ length: len }, (_, k) => i + k);
      }
    }
  }
  return null;
}

function contiguousIndices(start: number, length: number): number[] {
  return Array.from({ length }, (_, i) => start + i);
}

/** 针对单个词条计算单个检索词的最高匹配分。 */
function scoreSingleToken(entry: SearchIndexEntry, q: string): Omit<SearchHit<SearchIndexEntry>, 'item'> | null {
  if (!q) return null;

  const nameLower = entry.name.toLowerCase();
  const isAscii = /^[a-z0-9]+$/.test(q);

  // T1: 标准名称精确 / 前缀 / 国标代码
  if (nameLower === q) {
    return { score: 100, matchKind: 'exact', matchIndices: contiguousIndices(0, entry.name.length) };
  }
  if (nameLower.startsWith(q)) {
    return { score: 95, matchKind: 'prefix', matchIndices: contiguousIndices(0, q.length) };
  }
  if (entry.code?.toLowerCase().startsWith(q)) return { score: 94, matchKind: 'code', matchedTerm: entry.code };
  for (const code of entry.codes ?? []) {
    if (code.toLowerCase().startsWith(q)) return { score: 94, matchKind: 'code', matchedTerm: code };
  }

  // T2: 常用简称与官方旧称/曾用名
  for (const alias of entry.shortAliases ?? []) {
    const al = alias.toLowerCase();
    if (al === q) return { score: 92, matchKind: 'short_alias', matchedTerm: alias };
    if (al.startsWith(q) || al.includes(q)) {
      return { score: 88, matchKind: 'short_alias', matchedTerm: alias };
    }
  }
  for (const old of entry.oldAliases ?? []) {
    const ol = old.toLowerCase();
    if (ol === q) return { score: 90, matchKind: 'old_alias', matchedTerm: old };
    if (ol.includes(q)) return { score: 85, matchKind: 'old_alias', matchedTerm: old };
  }

  // 标准名连续包含
  const containsIdx = nameLower.indexOf(q);
  if (containsIdx >= 0) {
    const densityBonus = Math.min(8, Math.round((q.length / Math.max(1, nameLower.length)) * 10));
    return {
      score: 78 + densityBonus,
      matchKind: 'contains',
      matchIndices: contiguousIndices(containsIdx, q.length),
    };
  }

  // T3: 拼音与首字母命中（仅纯 ASCII 字母/数字检索词启用，避免汉字误触）
  if (isAscii) {
    if (entry.pyInit && (entry.pyInit === q || entry.pyInit.startsWith(q))) {
      return { score: 86, matchKind: 'pinyin', matchedTerm: entry.pyInit };
    }
    if (entry.py && (entry.py === q || entry.py.startsWith(q))) {
      return { score: 84, matchKind: 'pinyin' };
    }
    if (entry.aliasPyInit?.some((p) => p === q || p.startsWith(q))) {
      return { score: 82, matchKind: 'pinyin' };
    }
    if (entry.aliasPy?.some((p) => p === q || p.startsWith(q))) {
      return { score: 80, matchKind: 'pinyin' };
    }
    if (q.length >= 2 && (entry.pyInit?.includes(q) || entry.py?.includes(q))) {
      return { score: 74, matchKind: 'pinyin' };
    }
    if (q.length >= 2 && entry.aliasPyInit?.some((p) => p.includes(q))) {
      return { score: 72, matchKind: 'pinyin' };
    }
  }

  // 完整科目名优先于长名称里的片段，保留原始课名用于打开对应院校清单。
  let partial: string | undefined;
  for (const course of entry.courses ?? []) {
    const text = compact(course);
    if (text === q) return { score: 79, matchKind: 'course', matchedTerm: course };
    if (!partial && text.includes(q)) partial = course;
  }
  if (partial) return { score: 66, matchKind: 'course', matchedTerm: partial };
  // 附加字段命中（城市、性质、大类、亮点标签）
  for (const extra of entry.extraTokens ?? []) {
    const el = extra.toLowerCase();
    if (el === q) return { score: 72, matchKind: 'contains', matchedTerm: extra };
    if (el.includes(q)) return { score: 66, matchKind: 'contains', matchedTerm: extra };
  }

  // T4: 有序子序列跳字命中（如 "湖理" → 湖北理工学院，"大数会计" → 大数据与会计）
  if (!isAscii && q.length >= 2) {
    const subIdx = matchSubsequenceIndices(entry.name, q);
    if (subIdx) {
      const span = subIdx[subIdx.length - 1] - subIdx[0] + 1;
      const compactBonus = Math.max(0, 10 - (span - q.length) * 2);
      return { score: 62 + compactBonus, matchKind: 'subseq', matchIndices: subIdx };
    }
    for (const old of entry.oldAliases ?? []) {
      if (matchSubsequenceIndices(old, q)) {
        return { score: 60, matchKind: 'old_alias', matchedTerm: old };
      }
    }
  }

  // T5: 轻度容错（Levenshtein 编辑距离 <= 1，需 >= 3 字）
  if (!isAscii && q.length >= 3) {
    const fuzzyIdx = fuzzySubstringHit(entry.name, q);
    if (fuzzyIdx) {
      return { score: 48, matchKind: 'fuzzy', matchIndices: fuzzyIdx };
    }
    for (const old of entry.oldAliases ?? []) {
      if (fuzzySubstringHit(old, q)) {
        return { score: 45, matchKind: 'fuzzy', matchedTerm: old };
      }
    }
  }

  return null;
}

/** 对搜索索引条目打分，支持空格拆分多关键词（AND 组合）。 */
export function scoreSearchEntry(entry: SearchIndexEntry, rawQuery: string): SearchHit<SearchIndexEntry> | null {
  return scoreTokens(entry, normalizeQuery(rawQuery).split(' '));
}

function scoreTokens(entry: SearchIndexEntry, tokens: string[]): SearchHit | null {
  if (tokens.length === 1) {
    const single = scoreSingleToken(entry, tokens[0]);
    if (!single) return null;
    return { item: entry, ...single };
  }

  // 先尝试合并整串（解决用户不小心在词中间多敲空格，如 "湖北 师范"）
  const joinedHit = scoreSingleToken(entry, tokens.join(''));
  let sumScore = 0;
  let allHit = true;
  let course: string | undefined;
  const combinedIndices = new Set<number>();
  for (const t of tokens) {
    const h = scoreSingleToken(entry, t);
    if (!h) {
      allHit = false;
      break;
    }
    sumScore += h.score;
    if (h.matchKind === 'course') course = h.matchedTerm;
    h.matchIndices?.forEach((idx) => combinedIndices.add(idx));
  }

  if (allHit) {
    const avg = Math.round(sumScore / tokens.length);
    const multiScore = Math.max(avg, joinedHit?.score ?? 0);
    return {
      item: entry,
      score: multiScore,
      matchKind: joinedHit && joinedHit.score >= avg + 4 ? joinedHit.matchKind : course ? 'course' : 'multi',
      matchedTerm: joinedHit?.matchedTerm ?? course,
      matchIndices: combinedIndices.size > 0 ? [...combinedIndices].sort((a, b) => a - b) : joinedHit?.matchIndices,
    };
  }
  return joinedHit ? { item: entry, ...joinedHit } : null;
}

/** 在索引列表中检索并按相关度排序（同分在招优先、名称更短优先）。 */
export function searchEntries<T extends SearchIndexEntry>(
  entries: T[],
  rawQuery: string,
  limit = 8,
): SearchHit<T>[] {
  const hits: SearchHit<T>[] = [];
  const tokens = normalizeQuery(rawQuery).split(' ');
  if (!tokens[0]) return hits;
  for (const entry of entries) {
    const scored = scoreTokens(entry, tokens);
    if (scored) hits.push(scored as SearchHit<T>);
  }
  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aAct = a.item.isActive === false ? 0 : 1;
    const bAct = b.item.isActive === false ? 0 : 1;
    if (bAct !== aAct) return bAct - aAct;
    if (a.item.name.length !== b.item.name.length) return a.item.name.length - b.item.name.length;
    return a.item.name.localeCompare(b.item.name, 'zh-CN');
  });
  return limit > 0 ? hits.slice(0, limit) : hits;
}

/**
 * 轻量通用文本模糊匹配：用于列表页关键词/科目筛查，支持空格多词 AND、有序子序列与 1 字容错。
 */
export function fuzzyMatchFields(
  fields: (string | null | undefined)[],
  rawQuery: string,
): boolean {
  const normalized = normalizeQuery(rawQuery);
  if (!normalized) return true;
  const cleanFields = fields
    .map((f) => String(f ?? '').trim().toLowerCase())
    .filter(Boolean);
  if (cleanFields.length === 0) return false;

  const tokens = normalized.split(' ').filter(Boolean);
  const matchOne = (token: string): boolean => {
    const q = compact(token);
    if (!q) return true;
    for (const f of cleanFields) {
      if (f.includes(q)) return true;
    }
    const isAscii = /^[a-z0-9]+$/.test(q);
    if (!isAscii && q.length >= 2) {
      for (const f of cleanFields) {
        if (matchSubsequenceIndices(f, q)) return true;
      }
    }
    if (!isAscii && q.length >= 3) {
      for (const f of cleanFields) {
        if (fuzzySubstringHit(f, q)) return true;
      }
    }
    return false;
  };

  if (tokens.every(matchOne)) return true;
  if (tokens.length > 1) return matchOne(tokens.join(''));
  return false;
}

/** 查可报页智能纠偏：为未精确命中标准目录的输入词推荐 Top N 最接近的教育部标准专科专业。 */
export function suggestJuniorMajors(
  juniorEntries: SearchIndexEntry[],
  rawQuery: string,
  limit = 5,
): SearchHit<SearchIndexEntry>[] {
  return searchEntries(juniorEntries, rawQuery, limit).filter((h) => h.score >= 45);
}
