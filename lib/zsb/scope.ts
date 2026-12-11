// 确定性报考范围解析与匹配（结合教育部高职专科标准三级目录）：
// 仅返回 3 种确定性官方口径：
//   1. yes（专业明确命中：简章列出该专业名、国标代码或 2021 更名前官方旧称）
//   2. category（所属大类/专业类覆盖：简章明确列出该专业在国标目录中所属的精确专业类或大类）
//   3. unrestricted（不限专业：简章明确不限专科专业，且无注册公司/获奖等前置硬门槛）
// 绝不把模糊「相同或相近专业」或未公布条目误判为可报！

import { CATEGORY_SYNONYMS, type ResolvedJuniorMajor } from './vocational';

export type ScopeKind = 'unrestricted' | 'listed' | 'unavailable';

export type ParsedScope = {
  kind: ScopeKind;
  items: string[];
  codes: string[];
  classTerms: string[];
  raw: string;
};

const EMPTY = /^(?:未公布|暂无|无|-|—|\/)?$/;

/** 归一化专业名：去掉前导国标代码、方向括号、空白与尾部「专业」二字。 */
export function normalizeName(value: string): string {
  return String(value ?? '')
    .replace(/^\d{4,6}[A-Za-z]?\s*/, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[。；;，,、]$/, '')
    .replace(/专业$/, '')
    .toLowerCase();
}

const UNRESTRICTED =
  /(^|[，,。；;：:])(不限|不限定|不作限定|无限制|专业不限|不限专业|不限专科专业|均可报考|所有专科(?:专业)?均可)|不受专科(?:阶段)?(?:所学)?专业限制/;

const CONDITIONAL_UNRESTRICTED =
  /(注册公司|营业执照|法人|获奖者|满足其中一个|除.{1,10}(?:外|以外)|须持有|资格证|仅限.{1,12}类)/;

function splitItems(text: string): string[] {
  return text
    .split(/[、，,；;。\/]|以及|或者|或|和|等/)
    .map((part) => part
      .trim()
      .replace(/^\d{4,6}[A-Za-z]?\s*/, '')
      .replace(/^[\d.、）)\s]+/, '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/(等|等专业)$/, '')
      .replace(/(均可|可|可以)?(报考|报名|填报)$/, '')
      .replace(/专业$/, '')
      .trim())
    .filter((part) => {
      if (part.length < 2 || part.length > 24) return false;
      if (/\d/.test(part)) return false;
      if (/^(报考|考生|须|应|需|要求|条件|材料|以上|其中|同时|相同|相近|相关|不限|原则上)/.test(part)) return false;
      if (/(大类|专业类|门类|相同或相近|相近|相关|理工类|文史类|工学类|经管类)$/.test(part)) return false;
      return true;
    });
}

function extractCodes(text: string): string[] {
  const hits = text.match(/\b\d{2,6}[A-Za-z]?\b/g) ?? [];
  return [...new Set(hits.map((c) => c.toUpperCase()))];
}

function extractClassTerms(text: string): string[] {
  const out = new Set<string>();
  const matches = text.match(/(?:\d{2,4})?[\u4e00-\u9fa5]{2,14}(?:大类|专业类|类)/g) ?? [];
  for (const m of matches) {
    const clean = m
      .replace(/^\d{2,4}/, '')
      .replace(/^(限|含|及|和|或|等|与|为|属|属于|以及|专科|高职|相关|相近|相同|所有|报考|本科)/, '')
      .trim();
    if (clean.length < 3) continue;
    // 排除非国标泛指词
    if (/^(相同或相近|相近|相关|理工|文史|工学|农学|理学|文学|法学|医学|管理|经济|教育|艺术|历史|哲学|专业|专科|本科|大)类$/.test(clean)) {
      continue;
    }
    out.add(clean);
  }
  return [...out];
}

export function parseScope(raw: string | null | undefined): ParsedScope {
  const text = String(raw ?? '').replace(/\r?\n/g, '；').trim();
  if (EMPTY.test(text)) return { kind: 'unavailable', items: [], codes: [], classTerms: [], raw: text };
  if (UNRESTRICTED.test(text) && !CONDITIONAL_UNRESTRICTED.test(text)) {
    return { kind: 'unrestricted', items: [], codes: [], classTerms: [], raw: text };
  }
  const items = splitItems(text);
  const codes = extractCodes(text);
  const classTerms = extractClassTerms(text);
  if (items.length === 0 && codes.length === 0 && classTerms.length === 0) {
    return { kind: 'unavailable', items: [], codes: [], classTerms: [], raw: text };
  }
  return { kind: 'listed', items, codes, classTerms, raw: text };
}

export type UnrestrictedKind = 'strict' | 'conditional' | 'none';

/**
 * 判断一条简章报考范围是否属于「不限专业」及是否附带除外/前置条件：
 * - 'strict'：零门槛纯不限专业（所有专科专业均可报考）
 * - 'conditional'：虽写不限专业，但附带除外专业大类或前置条件（如除文化艺术类外不限、注册公司/获奖等）
 * - 'none'：非不限专业
 */
export function classifyUnrestrictedScope(raw: string | null | undefined): UnrestrictedKind {
  const text = String(raw ?? '').replace(/\r?\n/g, '；').trim();
  if (EMPTY.test(text) || !UNRESTRICTED.test(text)) return 'none';
  return CONDITIONAL_UNRESTRICTED.test(text) ? 'conditional' : 'strict';
}

export type MatchLevel = 'yes' | 'category' | 'unrestricted' | 'no';

export type MatchDetail = {
  level: MatchLevel;
  reason: string | null;
};

function matchesNameExact(items: string[], candidate: string): boolean {
  const target = normalizeName(candidate);
  if (target.length < 2) return false;
  for (const item of items) {
    const name = normalizeName(item);
    if (name.length < 2) continue;
    if (name === target || name.includes(target) || target.includes(name)) return true;
  }
  return false;
}

/**
 * 确定性三级匹配（支持传入字符串或解析后的教育部标准专科专业对象）：
 * - 'yes'：专业明确命中（新名、6位国标代码或官方旧称）
 * - 'category'：所属精确专业类（如 5102 计算机类）或专业大类（如 51 电子与信息大类）明确覆盖
 * - 'unrestricted'：不限专业
 * - 'no'：不匹配（模糊“相同或相近”与未公布一律归为 no）
 */
export function matchScopeDetail(parsed: ParsedScope, target: string | ResolvedJuniorMajor): MatchDetail {
  if (parsed.kind === 'unrestricted') return { level: 'unrestricted', reason: '不限专科专业' };
  if (parsed.kind !== 'listed') return { level: 'no', reason: null };

  const resolved: ResolvedJuniorMajor =
    typeof target === 'string'
      ? {
          input: target,
          code: null,
          name: target,
          aliases: [],
          classCode: null,
          majorClass: null,
          categoryCode: null,
          category: null,
          isStandard: false,
        }
      : target;

  // 1. 精确 6 位国标代码命中（如 510207）
  if (resolved.code && parsed.codes.includes(resolved.code.toUpperCase())) {
    return { level: 'yes', reason: `代码 ${resolved.code}` };
  }

  // 2. 新版/输入名称直接命中
  if (matchesNameExact(parsed.items, resolved.name)) {
    return { level: 'yes', reason: null };
  }
  if (resolved.input && resolved.input !== resolved.name && matchesNameExact(parsed.items, resolved.input)) {
    return { level: 'yes', reason: null };
  }

  // 3. 教育部 2021 官方旧称命中（如 信息安全技术应用 → 命中简章旧称「信息安全与管理」）
  for (const alias of resolved.aliases) {
    if (matchesNameExact(parsed.items, alias)) {
      return { level: 'yes', reason: `对应旧称「${alias}」` };
    }
  }

  // 4. 所属精确专业类覆盖（如 5102 / 计算机类）
  if (resolved.majorClass) {
    const clsNorm = resolved.majorClass.replace(/专业类$/, '类');
    const hitByClassCode = Boolean(resolved.classCode && parsed.codes.includes(resolved.classCode));
    const hitByClassName =
      parsed.classTerms.some((t) => t === resolved.majorClass || t === clsNorm) ||
      parsed.raw.includes(resolved.majorClass);
    if (hitByClassCode || hitByClassName) {
      const label = resolved.classCode ? `${resolved.classCode} ${resolved.majorClass}` : resolved.majorClass;
      return { level: 'category', reason: label };
    }
  }

  // 5. 所属专业大类覆盖（如 51 / 电子与信息大类 / 电子信息大类）
  if (resolved.category) {
    const catVariants = [
      resolved.category,
      ...(resolved.categoryCode ? (CATEGORY_SYNONYMS[resolved.categoryCode] ?? []) : []),
    ];
    const hitByCatCode = Boolean(
      resolved.categoryCode &&
      new RegExp(`(^|[^\\d])${resolved.categoryCode}[\\u4e00-\\u9fa5]{1,10}大类`).test(parsed.raw),
    );
    const hitByCatName = catVariants.some((v) => parsed.classTerms.includes(v) || parsed.raw.includes(v));
    if (hitByCatCode || hitByCatName) {
      const label = resolved.categoryCode ? `${resolved.categoryCode} ${resolved.category}` : resolved.category;
      return { level: 'category', reason: label };
    }
  }

  return { level: 'no', reason: null };
}

export function matchScope(parsed: ParsedScope, target: string | ResolvedJuniorMajor): MatchLevel {
  return matchScopeDetail(parsed, target).level;
}

const VAGUE_SCOPE_RE =
  /(相同或相近|相近专业|相关专业|相近|相关|原则上|同类|跨专业|符合.{0,8}条件|满足其中一个|注册公司|获奖者)/;

/**
 * 对未命中确定可报（match === 'no'）的条目细分原因：
 * - 'vague'：简章使用「相同或相近专业」等模糊表述或附带前置条件，需致电招办核实
 * - 'unavailable'：简章未公布报考范围
 * - 'other'：明确限定在其他专业/大类，与当前专科不符
 */
export function classifyUnmatchedScope(parsed: ParsedScope): 'vague' | 'unavailable' | 'other' {
  if (parsed.kind === 'unavailable') {
    return VAGUE_SCOPE_RE.test(parsed.raw) ? 'vague' : 'unavailable';
  }
  if (VAGUE_SCOPE_RE.test(parsed.raw)) return 'vague';
  return 'other';
}
