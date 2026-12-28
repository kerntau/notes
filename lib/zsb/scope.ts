import { CATEGORY_SYNONYMS, resolveJuniorMajor, type ResolvedJuniorMajor } from './vocational';
import { vocationalNameKey } from './vocational-aliases.mjs';

export type ScopeKind = 'unrestricted' | 'listed' | 'unavailable';

type ScopeTerms = {
  items: string[];
  codes: string[];
  classTerms: string[];
};

export type ParsedScope = ScopeTerms & {
  kind: ScopeKind;
  raw: string;
  excluded?: ScopeTerms;
  excludedCategories?: string[];
  sameNameOnly?: boolean;
  nonArtOnly?: boolean;
  directions?: string[];
  needsReview?: boolean;
};

const EMPTY = /^(?:未公布|暂无|无|-|—|\/)?$/;
const UNRESTRICTED =
  /不限|不限定|不作限定|无限制|无专业限制|不做限制|所有专科(?:专业)?均可|不受专科(?:阶段)?(?:所学)?专业限制|外均可报[考名]|^均可报考/;
const EXCLUSION = /除[^，。；]{1,50}外|除外|不含|非艺术|不包括/;
const QUALIFICATION = /注册公司|营业执照|法人|获奖|奖项|等奖|须持有|资格证|须有证明|需提供|须提供|运动员技术等级|需CET|需大学英语|技能大赛免试/;
const DIRECTION = /[\u4e00-\u9fa5]+[（(](?:舞蹈|语文|畜牧|软件|商务英语、市场营销类)[）)]/g;
const VAGUE = /等[）)]|等$|机械(?:制造)?大类|电气类或机电类|土木建筑类专业|^艺术类$|^英语$|人工智能等$|相同|相近|相关|一致|原则上|同类|跨专业|条件|特长|艺考|文理兼收|理工|理科生|艺术文理|工学类|经管类|经济管理类|学科门类|符合(?:专业)?大类|语言类（|英语语言|日语语言|教育学类|财经贸易类|文史类|专科等|专业类$|非体育类/;
const CATEGORY_CODES = new Map(
  Object.entries(CATEGORY_SYNONYMS).flatMap(([code, names]) => names.map((name) => [name, code] as const)),
);

/** 归一化专业名，保留“医学”和“医学技术”等名称之间的区别。 */
export function normalizeName(value: string): string {
  return vocationalNameKey(String(value ?? '').replace(/[。；;，,、]\s*$/, ''));
}

export type UnrestrictedKind = 'strict' | 'conditional' | 'none';

/** 区分严格不限专业和仍有排除条款、前置资格的计划。 */
export function classifyUnrestrictedScope(raw: string | null | undefined): UnrestrictedKind {
  const text = String(raw ?? '').trim();
  if (!UNRESTRICTED.test(text)) return 'none';
  return EXCLUSION.test(text) || QUALIFICATION.test(text) || /仅限|满足其中|但须|需满足/.test(text)
    ? 'conditional' : 'strict';
}

/** 将共用范围中的“报考某专业，专科专业须为……”限制到对应本科专业。 */
function forMajor(text: string, major: string): string {
  const common: string[] = [];
  for (const clause of text.split(/[；;。]/)) {
    const specific = clause.match(/^报考(.+?)专业(?:的考生其)?[，,]?专科阶段所学专业须为(.+)$/);
    if (!specific) common.push(clause);
    else if (normalizeName(specific[1]) === normalizeName(major)) return specific[2];
  }
  return common.join('；');
}

// 例如“装备制造大类：自动化类”仅列明子类，不能把标题也当成允许的大类。
function expandSubsets(text: string): string {
  return text
    .replace(/《职业教育专业目录[（(]\d{4}版[）)]》/g, '')
    // “某大类全部专业”与“某大类中的甲、乙”必须区分，后者只保留子项。
    .replace(/[（(](?:专业代码)?\d{2}开头[）)]全部专业/g, '所有专业')
    .replace(/[\u4e00-\u9fa5]+大类[（(](?:专业代码)?\d{2}开头[）)]中的/g, '、')
    .replace(/[（(](\d{6}[a-zA-Z]?)[）)]/g, '、$1、')
    .replace(/相关专业[（(]含([^）)]+)[）)]/g, '相关专业、$1、')
    .replace(/及(?:其[他它]?)?(?:相关|相近)专业$/, '')
    .replace(/高职[（(]专科[）)]专业目录[（(]\d{4}版[）)]|高职高专阶段所学专业属/g, '')
    .replace(/(大类)\d+个专业/g, '$1')
    .replace(/大类下所有专业/g, '大类')
    .replace(/有关的专业[（(]([^）)]+)[）)]/g, '有关的专业、$1')
    .replace(/(?:\d{2})?[\u4e00-\u9fa5]+大类[：:]/g, '、')
    .replace(/(?<!\d)(?:\d{2}[\u4e00-\u9fa5]+|(?:\d{4})?[\u4e00-\u9fa5]+类)[（(]含?([^）)]+)[）)]/g,
      (full, content: string) => {
        if (/^备注|简章原文|^(?:原文|如)[：:]?/.test(content)) return full.split(/[（(]/)[0];
        // 分类缩写只在括号内作为完整分项补全，不能改写“产品艺术设计”等专业名。
        const names = content.replace(/^(?:含|包括)/, '').split(/[、/]/).map((term) => {
          if (term === '民族文化') return '民族文化艺术类';
          return /^(艺术设计|表演艺术|文化服务|轻化工|纺织服装)$/.test(term) ? term + '类' : term;
        });
        return '、' + names.join('、') + '、';
      })
    .replace(/[（(][^）)]*[）)]/g, '');
}

function parseTerms(text: string): ScopeTerms {
  const items = new Set<string>();
  const codes = new Set<string>();
  const classTerms = new Set<string>();
  const segments = expandSubsets(text)
    .replace(/(?<=类)及|及(?=[^、，；]{2,6}类)|(?<!森林)和/g, '、')
    .replace(/(?:各|所有)专业及/g, '、')
    .split(/[、，,；;。/：:]|以及|或者|或|等/);
  for (const segment of segments) {
    const part = segment.trim().replace(/^(?:仅限|限|含|前置学历专业需|高职高专为|第?\d+[.）)])/, '')
      .replace(/(?:均可|可|可以)?(?:报考|报名|填报)$/, '').trim();
    if (!part) continue;
    const code = part.match(/^(\d{6}[A-Za-z]?|\d{4}|\d{2})(?!\d)/)?.[1];
    const name = normalizeName(code ? part.slice(code.length) : part).replace(/专科$/, '');
    if (code && (code.length >= 4 || !name || CATEGORY_CODES.get(name.replace(/大类.*$/, '') + '大类') === code)) {
      codes.add(code.toUpperCase());
    }
    if (name.length < 2 || name.length > 24 || /\d/.test(name) || code?.length === 2) continue;
    if (/^(报考|考生|须|应当|应为|需|要求|条件|以上|其中|同时|相同|相近|相关|不限|原则上|专业不限|其他|参加过)/.test(name)) continue;
    const cls = name.match(/^(.+?类)(?:所有|各|中的相关|相关|专业|有关|考生|$)/)?.[1];
    if (cls) classTerms.add(cls);
    else if (!/相同|相近|相关|不限|限制|阶段|考生|均可|理工科|文理兼收|除外/.test(name)) items.add(name);
  }
  return { items: [...items], codes: [...codes], classTerms: [...classTerms] };
}

/** 解析简章报考范围，原文保留用于核实，明确允许项与排除项分别保存。 */
export function parseScope(raw: string | null | undefined, major = ''): ParsedScope {
  const text = String(raw ?? '').replace(/\r?\n/g, '；').trim();
  const empty = { raw: text, items: [], codes: [], classTerms: [] };
  if (EMPTY.test(text) || /未列专科专业对照表/.test(text)) return { ...empty, kind: 'unavailable' };
  const unrestricted = classifyUnrestrictedScope(text);
  if (unrestricted === 'strict') return { ...empty, kind: 'unrestricted' };

  let applicable = forMajor(text, major);
  const review: ParsedScope = { ...empty, kind: 'listed', needsReview: true };
  if (!applicable) return review;
  if (QUALIFICATION.test(applicable)) {
    // “除甲、乙以外，其他专业需获奖”仅甲乙可直接匹配，其他专业要核实资格。
    const exempt = applicable.match(/除([^，。；]+?)以?外[，,]其他专业/);
    if (exempt) return { ...review, ...parseTerms(exempt[1]) };
    const [listed, alternative] = applicable.split(/[。；;](?=其他(?:跨)?专业|获国家)/);
    return alternative && !QUALIFICATION.test(listed) ? { ...review, ...parseTerms(listed) } : review;
  }
  if (/专业(?:名称)?(?:保持)?(?:相同|一致)/.test(applicable) && !/相近|相关/.test(applicable)) {
    return { ...review, items: major ? [normalizeName(major)] : [], sameNameOnly: true };
  }

  const excluded = applicable.match(/除([^，,；;。]+?)以?外/)?.[1]
    ?? applicable.match(/(?:不含|不包括)([^）)；;。]+)/)?.[1]
    ?? applicable.match(/(?:^|[，,（(])([^，,（(）)；;。]+?)除外/)?.[1];
  const excludedTerms = excluded ? parseTerms(excluded.replace(/有关专业$/, '')) : undefined;
  if (excluded) {
    if (unrestricted === 'conditional') {
      const names = excluded.replace(/有关专业$/, '').split(/[、和或]/);
      const codes = names.map((name) => CATEGORY_CODES.get(name.trim()));
      return codes.every((code) => code != null)
        ? { ...review, excludedCategories: codes, excluded: excludedTerms }
        : { ...review, excluded: excludedTerms };
    }
    applicable = applicable.replace(/[（(][^）)]*(?:除外|不含|不包括)[^）)]*[）)]/g, '')
      .replace(/除[^，,；;。]+?以?外/, '').replace(excluded, '');
  }
  if (unrestricted === 'conditional') return review;
  // 只采用明列的教育、语言专业类，其他相近或艺术方向交由考生向招办核实。
  if (/非艺术/.test(applicable)) {
    if (!/^教育类、语言类及其他相近专业/.test(applicable)) return review;
    return { ...review, nonArtOnly: true, classTerms: ['教育类', '语言类'] };
  }
  // 专业名称在目录中可能不含培养方向。不能用“小学教育”代替“小学教育（语文）”。
  const directions = applicable.match(DIRECTION) ?? undefined;
  const terms = parseTerms(directions ? applicable.replace(DIRECTION, '、') : applicable);
  const hasTerms = terms.items.length || terms.codes.length || terms.classTerms.length;
  return {
    ...terms, raw: text, kind: 'listed',
    excluded: excludedTerms,
    directions,
    needsReview: !!directions || !hasTerms || VAGUE.test(applicable),
  };
}

export type MatchLevel = 'yes' | 'category' | 'unrestricted' | 'no';

export type MatchDetail = {
  level: MatchLevel;
  reason: string | null;
};

function matchTerms(terms: ScopeTerms, resolved: ResolvedJuniorMajor): MatchDetail | null {
  if (resolved.code && terms.codes.includes(resolved.code.toUpperCase())) {
    return { level: 'yes', reason: `代码 ${resolved.code}` };
  }
  if (terms.items.includes(normalizeName(resolved.name))) return { level: 'yes', reason: null };
  for (const alias of resolved.aliases) {
    if (terms.items.includes(normalizeName(alias))) {
      return { level: 'yes', reason: `对应旧称「${alias}」` };
    }
  }
  if (resolved.majorClass && (
    (resolved.classCode && terms.codes.includes(resolved.classCode))
    || terms.classTerms.includes(resolved.majorClass)
  )) {
    return { level: 'category', reason: [resolved.classCode, resolved.majorClass].filter(Boolean).join(' ') };
  }
  if (resolved.category && (
    (resolved.categoryCode && terms.codes.includes(resolved.categoryCode))
    || terms.classTerms.includes(resolved.category)
    || terms.classTerms.some((term) => CATEGORY_CODES.get(term) === resolved.categoryCode)
  )) {
    return { level: 'category', reason: [resolved.categoryCode, resolved.category].filter(Boolean).join(' ') };
  }
  return null;
}

/** 仅接受完整代码、正式名称、已确认旧称或明确的大类覆盖。排除条件优先。 */
export function matchScopeDetail(parsed: ParsedScope, target: string | ResolvedJuniorMajor): MatchDetail {
  if (parsed.kind === 'unrestricted') return { level: 'unrestricted', reason: '不限专科专业' };
  const no: MatchDetail = { level: 'no', reason: null };
  if (parsed.kind === 'unavailable') return no;

  const resolved = typeof target === 'string' ? resolveJuniorMajor(target, null) : target;
  if (!resolved.isStandard && /^\d/.test(resolved.input)) return no;
  if (parsed.nonArtOnly && /艺术|美术|音乐|舞蹈|表演/.test(resolved.name)) return no;
  if (parsed.sameNameOnly) {
    return parsed.items.includes(normalizeName(resolved.name)) ? { level: 'yes', reason: '与报考专业同名' } : no;
  }
  if (parsed.excluded && matchTerms(parsed.excluded, resolved)) return no;
  if (parsed.directions) {
    const input = resolved.input.replace(/\(/g, '（').replace(/\)/g, '）');
    for (const term of parsed.directions) {
      if (term === input) return { level: 'yes', reason: '符合列明的专业方向' };
      if (normalizeName(term) === normalizeName(resolved.name)) return no;
    }
  }
  if (parsed.excludedCategories) {
    return resolved.categoryCode && !parsed.excludedCategories.includes(resolved.categoryCode)
      ? { level: 'category', reason: `${resolved.category}不在排除范围` } : no;
  }
  return matchTerms(parsed, resolved) ?? no;
}

/** 只返回匹配等级。 */
export function matchScope(parsed: ParsedScope, target: string | ResolvedJuniorMajor): MatchLevel {
  return matchScopeDetail(parsed, target).level;
}

/** 空白和未公布与已提供原文但需要核实的情形分别展示。 */
export function classifyUnmatchedScope(
  parsed: ParsedScope,
  target?: ResolvedJuniorMajor | null,
): 'vague' | 'unavailable' | 'other' {
  if (parsed.kind === 'unavailable') return 'unavailable';
  if (target && parsed.excluded && matchTerms(parsed.excluded, target)) return 'other';
  if (target && parsed.nonArtOnly && /艺术|美术|音乐|舞蹈|表演/.test(target.name)) return 'other';
  return parsed.needsReview ? 'vague' : 'other';
}
