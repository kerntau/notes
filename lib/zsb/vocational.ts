// 教育部《职业教育专业目录（2021年）》高职（专科）标准三级目录（19大类 → 97专业类 → 811专科专业）
// 以及 2021 新旧专业名官方对照与标准专业类/大类别名映射。

import { vocationalNameKey as norm, withVocationalAliases } from './vocational-aliases.mjs';

export { VOCATIONAL_OLD_NAMES } from './vocational-aliases.mjs';

export type VocationalMajor = {
  code: string;
  name: string;
  categoryCode: string;
  category: string;
  classCode: string;
  majorClass: string;
  aliases?: string[];
};

export type VocationalCatalog = {
  source: string;
  count: number;
  items: VocationalMajor[];
};

export type ResolvedJuniorMajor = {
  input: string;
  code: string | null;
  name: string;
  aliases: string[];
  classCode: string | null;
  majorClass: string | null;
  categoryCode: string | null;
  category: string | null;
  isStandard: boolean;
};

/** 简章中对标准 19 大类的常见写法变体（只收录带“大类”的写法，避免与同名专业类/专业名误撞）。 */
export const CATEGORY_SYNONYMS: Record<string, string[]> = {
  '41': ['农林牧渔大类'],
  '42': ['资源环境与安全大类'],
  '43': ['能源动力与材料大类'],
  '44': ['土木建筑大类', '土建大类'],
  '45': ['水利大类'],
  '46': ['装备制造大类'],
  '47': ['生物与化工大类'],
  '48': ['轻工纺织大类'],
  '49': ['食品药品与粮食大类'],
  '50': ['交通运输大类'],
  '51': ['电子与信息大类', '电子信息大类'],
  '52': ['医药卫生大类'],
  '53': ['财经商贸大类'],
  '54': ['旅游大类'],
  '55': ['文化艺术大类'],
  '56': ['新闻传播大类'],
  '57': ['教育与体育大类'],
  '58': ['公安与司法大类'],
  '59': ['公共管理与服务大类'],
};

export type VocationalIndex = {
  byCode: Map<string, VocationalMajor>;
  byName: Map<string, VocationalMajor>;
  byAlias: Map<string, VocationalMajor>;
  items: VocationalMajor[];
};

/** 建立互不冲突的专业代码、正式名称和旧称查询索引。 */
export function buildVocationalIndex(items: VocationalMajor[]): VocationalIndex {
  const byCode = new Map<string, VocationalMajor>();
  const byName = new Map<string, VocationalMajor>();
  const byAlias = new Map<string, VocationalMajor>();

  for (const item of withVocationalAliases(items)) {
    byCode.set(item.code.toUpperCase(), item);
    byName.set(norm(item.name), item);
    for (const a of item.aliases) {
      const na = norm(a);
      if (na && !byAlias.has(na)) byAlias.set(na, item);
    }
  }
  return { byCode, byName, byAlias, items: [...byCode.values()] };
}

/** 将用户输入的专科专业名、旧称或 6 位国标代码解析为标准三级目录归属。 */
export function resolveJuniorMajor(input: string, index: VocationalIndex | null): ResolvedJuniorMajor {
  const trimmed = String(input ?? '').trim();
  if (!trimmed || !index) {
    return {
      input: trimmed,
      code: null,
      name: trimmed,
      aliases: [],
      classCode: null,
      majorClass: null,
      categoryCode: null,
      category: null,
      isStandard: false,
    };
  }

  // 1. 精确 6 位国标代码命中（如 510207 / 570102K）
  const codeMatch = trimmed.match(/^(\d{6}[A-Za-z]?)(?![\dA-Za-z])\s*(.*)$/);
  const byCode = codeMatch ? index.byCode.get(codeMatch[1].toUpperCase()) : undefined;
  const suffix = codeMatch?.[2];
  const hit = byCode && (!suffix || [byCode.name, ...(byCode.aliases ?? [])].some((name) => norm(name) === norm(suffix)))
    ? byCode
    : /^\d/.test(trimmed) ? undefined : index.byName.get(norm(trimmed)) ?? index.byAlias.get(norm(trimmed));

  if (hit) {
    const allNames = [...new Set([hit.name, ...(hit.aliases ?? [])])];
    return {
      input: trimmed,
      code: hit.code,
      name: hit.name,
      aliases: allNames.filter((x) => norm(x) !== norm(hit.name)),
      classCode: hit.classCode,
      majorClass: hit.majorClass,
      categoryCode: hit.categoryCode,
      category: hit.category,
      isStandard: true,
    };
  }

  return {
    input: trimmed,
    code: null,
    name: trimmed,
    aliases: [],
    classCode: null,
    majorClass: null,
    categoryCode: null,
    category: null,
    isStandard: false,
  };
}

export type VocationalCategoryGroup = {
  categoryCode: string;
  category: string;
  count: number;
  classes: {
    classCode: string;
    majorClass: string;
    majors: VocationalMajor[];
  }[];
};

/** 按 19 大类 → 97 专业类 → 具体专科专业分组，用于「按大类选专科专业」面板。 */
export function groupVocationalCatalog(items: VocationalMajor[]): VocationalCategoryGroup[] {
  const catMap = new Map<string, {
    categoryCode: string;
    category: string;
    count: number;
    classMap: Map<string, { classCode: string; majorClass: string; majors: VocationalMajor[] }>;
  }>();

  for (const it of items) {
    const ck = it.categoryCode || it.category;
    let cg = catMap.get(ck);
    if (!cg) {
      cg = { categoryCode: it.categoryCode, category: it.category, count: 0, classMap: new Map() };
      catMap.set(ck, cg);
    }
    cg.count += 1;
    const lk = it.classCode || it.majorClass;
    let lg = cg.classMap.get(lk);
    if (!lg) {
      lg = { classCode: it.classCode, majorClass: it.majorClass, majors: [] };
      cg.classMap.set(lk, lg);
    }
    lg.majors.push(it);
  }

  return [...catMap.values()]
    .sort((a, b) => a.categoryCode.localeCompare(b.categoryCode))
    .map((cg) => ({
      categoryCode: cg.categoryCode,
      category: cg.category,
      count: cg.count,
      classes: [...cg.classMap.values()].sort((a, b) => a.classCode.localeCompare(b.classCode)),
    }));
}
