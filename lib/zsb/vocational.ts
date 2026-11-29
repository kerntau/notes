// 教育部《职业教育专业目录（2021年）》高职（专科）标准三级目录（19大类 → 97专业类 → 811专科专业）
// 以及 2021 新旧专业名官方对照与标准专业类/大类别名映射。

export type VocationalMajor = {
  code: string;
  name: string;
  py?: string;
  pyInit?: string;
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

/**
 * 教育部 2021 年新版目录常见高职专科新旧专业名对照表（按新版 6 位专业代码映射旧称/常见简称）。
 * 覆盖湖北专升本 2022—2026 年招生简章中高频沿用旧目录名称的专业。
 */
export const VOCATIONAL_OLD_NAMES: Record<string, string[]> = {
  // 51 电子与信息大类（5102 计算机类 / 5101 电子信息类 / 5103 通信类）
  '510201': ['计算机信息管理', '计算机系统与维护'],
  '510202': ['网络系统管理'],
  '510203': ['软件与信息服务'],
  '510204': ['计算机多媒体技术', '数字媒体应用技术'],
  '510205': ['大数据技术与应用'],
  '510206': ['云计算技术与应用'],
  '510207': ['信息安全与管理'],
  '510208': ['虚拟现实应用技术'],
  '510209': ['人工智能技术服务'],
  '510210': ['嵌入式技术与应用'],
  '510211': ['工业互联网技术'],
  '510213': ['移动互联应用技术'],
  '510101': ['电子信息工程'],
  '510102': ['电子工艺与管理'],
  '510103': ['物联网应用'],
  '510105': ['微电子技术'],
  '510301': ['通信技术', '移动通信技术'],
  '510302': ['移动通信技术'],
  // 52 医药卫生大类
  '520201': ['护理学'],
  '520202': ['助产学'],
  '520101K': ['临床医学'],
  '520102K': ['口腔医学'],
  '520301': ['药学'],
  '520410': ['中药学'],
  '520501': ['医学检验'],
  '520502': ['医学影像'],
  '520507': ['口腔医学技术'],
  '520601': ['康复治疗学'],
  // 53 财经商贸大类
  '530301': ['财务管理'],
  '530302': ['会计', '会计电算化', '会计信息管理'],
  '530303': ['审计'],
  '530201': ['金融管理', '金融与证券'],
  '530202': ['证券与期货', '投资与理财'],
  '530205': ['互联网金融'],
  '530501': ['国际贸易实务'],
  '530502': ['国际经济与贸易'],
  '530601': ['工商企业管理'],
  '530605': ['市场营销'],
  '530701': ['电子商务技术'],
  '530702': ['跨境电商'],
  '530703': ['移动商务'],
  '530802': ['物流管理'],
  // 54 旅游大类
  '540101': ['旅游管理'],
  '540102': ['导游服务'],
  '540106': ['酒店管理'],
  '540107': ['景区开发与管理'],
  '540112': ['会展策划与管理'],
  // 55 文化艺术大类
  '550101': ['艺术设计'],
  '550102': ['视觉传播设计与制作', '广告设计与制作', '平面设计'],
  '550103': ['数字媒体艺术'],
  '550104': ['产品设计'],
  '550105': ['服装设计'],
  '550106': ['室内艺术设计', '展示艺术设计', '建筑室内设计'],
  '550115': ['动漫设计', '游戏设计'],
  '550201': ['音乐表演'],
  '550202': ['舞蹈表演'],
  '550204': ['影视表演'],
  // 56 新闻传播大类
  '560101': ['新闻采编与制作'],
  '560201': ['播音与主持艺术'],
  '560202': ['广播影视节目制作'],
  '560204': ['影视编导'],
  '560213': ['摄影摄像技术'],
  // 57 教育与体育大类
  '570102K': ['幼儿教育', '学前教育'],
  '570103K': ['小学教育'],
  '570104K': ['语文教育'],
  '570105K': ['数学教育'],
  '570106K': ['英语教育'],
  '570110K': ['音乐教育'],
  '570111K': ['美术教育'],
  '570112K': ['体育教育'],
  '570201': ['商务英语'],
  '570202': ['应用英语'],
  '570203': ['旅游英语'],
  '570301': ['社会体育'],
  // 46 装备制造大类 / 44 土木建筑 / 50 交通运输 / 59 公共管理
  '460104': ['机械制造与自动化', '机械设计与制造'],
  '460301': ['机电一体化'],
  '460306': ['电气自动化技术'],
  '460305': ['工业机器人'],
  '460702': ['新能源汽车运用与维修'],
  '500211': ['汽车运用与维修技术'],
  '440301': ['建筑工程'],
  '440501': ['工程造价'],
  '440502': ['建设工程管理'],
  '440106': ['室内设计技术'],
  '590101': ['社会工作', '社区管理与服务'],
  '590202': ['文秘', '秘书'],
  '590206': ['行政管理'],
  '590301': ['老年服务与管理'],
  '590302': ['家政服务与管理'],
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

function norm(s: string): string {
  return String(s ?? '')
    .replace(/^\d{4,6}[A-Za-z]?\s*/, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/专业$/, '')
    .toLowerCase();
}

export type VocationalIndex = {
  byCode: Map<string, VocationalMajor>;
  byName: Map<string, VocationalMajor>;
  byAlias: Map<string, VocationalMajor>;
  items: VocationalMajor[];
};

export function buildVocationalIndex(items: VocationalMajor[]): VocationalIndex {
  const byCode = new Map<string, VocationalMajor>();
  const byName = new Map<string, VocationalMajor>();
  const byAlias = new Map<string, VocationalMajor>();

  for (const raw of items) {
    const aliases = [...new Set([...(raw.aliases ?? []), ...(VOCATIONAL_OLD_NAMES[raw.code] ?? [])])];
    const item: VocationalMajor = { ...raw, aliases };
    byCode.set(item.code.toUpperCase(), item);
    byName.set(norm(item.name), item);
    for (const a of aliases) {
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
  const codeMatch = trimmed.match(/^(\d{6}[A-Za-z]?)/);
  let hit = codeMatch ? index.byCode.get(codeMatch[1].toUpperCase()) : undefined;

  // 2. 精确新版名称命中
  const n = norm(trimmed);
  if (!hit && n) hit = index.byName.get(n);

  // 3. 精确官方旧称命中（如 信息安全与管理 → 510207 信息安全技术应用）
  if (!hit && n) hit = index.byAlias.get(n);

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
