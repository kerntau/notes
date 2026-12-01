// 全站统一检索索引与智能排序引擎（零外部依赖，客户端懒加载并内存复用）：
// 覆盖 811 个专科目录、53 所招生高校、203 个本科专业、高频专业课科目、11 个地市与核心频道直达；
// 支持拼音全拼/简拼、常用简称扩展、空格多词组合过滤（如「公办 武汉」）、跨类相关性排序与最近搜索记录。

import { loadMajors, loadSchools, loadVocationalIndex } from './data';
import { scoreFuzzyMatch } from './fuzzy-match';

export type SearchScope = 'all' | 'junior' | 'school' | 'major' | 'course';

export type SearchGroup = 'junior' | 'school' | 'major' | 'course' | 'city' | 'shortcut';

export type IndexSchool = {
  id: string;
  name: string;
  type: string | null;
  location: string | null;
  badge: string | null;
  isActive2026: boolean;
  latestPlan: number | null;
  py?: string;
  pyInit?: string;
  aliases: string[];
};

export type IndexMajor = {
  id: string;
  name: string;
  code: string | null;
  majorCategory: string | null;
  latestSchoolCount: number;
  latestPlan: number | null;
  topCourses: string[];
  py?: string;
  pyInit?: string;
};

export type IndexJunior = {
  name: string;
  code: string;
  majorClass: string;
  category: string;
  py?: string;
  pyInit?: string;
  aliases: string[];
};

export type IndexCourse = {
  name: string;
  majorCount: number;
  aliases: string[];
};

export type IndexCity = {
  city: string;
  short: string;
  schoolCount: number;
  publicCount: number;
  py: string;
  pyInit: string;
};

export type GlobalSearchIndex = {
  schools: IndexSchool[];
  majors: IndexMajor[];
  juniors: IndexJunior[];
  courses: IndexCourse[];
  cities: IndexCity[];
};

export type SearchHit = {
  id: string;
  group: SearchGroup;
  title: string;
  meta: string;
  href: string;
  score: number;
  juniorName?: string;
  school?: IndexSchool;
};

export type SearchResult = {
  hits: SearchHit[];
  counts: Record<SearchScope, number>;
};

const RECENT_KEY = 'zsb_global_recent_search_v1';
const MAX_RECENT = 5;

// 湖北专升本高频简称与口语别名映射
const QUERY_ALIAS_MAP: Record<string, string> = {
  计科: '计算机科学与技术',
  软工: '软件工程',
  高数: '高等数学',
  大语: '大学语文',
  计基: '计算机基础',
  解剖: '人体解剖学',
  汉语言: '汉语言文学',
  湖师大: '湖北师范大学',
  湖二师: '湖北第二师范学院',
  武商院: '武汉商学院',
  湖经: '湖北经济学院',
  湖汽: '湖北汽车工业学院',
  江大: '江汉大学',
  长大: '长江大学',
  三峡: '三峡大学',
  湖医: '湖北医药学院',
  湖理工: '湖北理工学院',
  湖科: '湖北科技学院',
  湖民大: '湖北民族大学',
  黄师: '黄冈师范学院',
  汉师: '汉江师范学院',
  荆楚: '荆楚理工学院',
  湖文理: '湖北文理学院',
  湖工: '湖北工程学院',
};

const COURSE_ALIAS_RULES: { match: RegExp; aliases: string[] }[] = [
  { match: /高等数学/, aliases: ['高数', 'gs', 'gaoshu', '数学'] },
  { match: /c\s*语言|c\s*程序设计/i, aliases: ['c语言', 'c', 'cyy', 'c语言程序设计'] },
  { match: /数据结构/, aliases: ['sjjg', '数据结构'] },
  { match: /管理学/, aliases: ['glx', '管理学'] },
  { match: /会计/, aliases: ['kj', '基础会计', '会计学'] },
  { match: /大学语文/, aliases: ['大语', 'dyw', '语文'] },
  { match: /解剖/, aliases: ['解剖', '人体解剖学', 'jp'] },
  { match: /护理/, aliases: ['护理学基础', 'hl'] },
  { match: /计算机基础|信息技术/, aliases: ['计基', 'jsjjc', '计算机基础'] },
  { match: /电路|电工/, aliases: ['电路', '电工电子'] },
  { match: /机械/, aliases: ['机械设计', '机械制图', 'jx'] },
];

const CITY_PY_MAP: Record<string, { short: string; py: string; pyInit: string }> = {
  武汉市: { short: '武汉', py: 'wuhan', pyInit: 'wh' },
  十堰市: { short: '十堰', py: 'shiyan', pyInit: 'sy' },
  襄阳市: { short: '襄阳', py: 'xiangyang', pyInit: 'xy' },
  宜昌市: { short: '宜昌', py: 'yichang', pyInit: 'yc' },
  荆州市: { short: '荆州', py: 'jingzhou', pyInit: 'jz' },
  黄石市: { short: '黄石', py: 'huangshi', pyInit: 'hs' },
  孝感市: { short: '孝感', py: 'xiaogan', pyInit: 'xg' },
  恩施州: { short: '恩施', py: 'enshi', pyInit: 'es' },
  黄冈市: { short: '黄冈', py: 'huanggang', pyInit: 'hg' },
  荆门市: { short: '荆门', py: 'jingmen', pyInit: 'jm' },
  咸宁市: { short: '咸宁', py: 'xianning', pyInit: 'xn' },
};

type ShortcutItem = {
  id: string;
  zh: string;
  en: string;
  metaZh: string;
  metaEn: string;
  href: string;
  keywords: string[];
};

const SITE_SHORTCUTS: ShortcutItem[] = [
  {
    id: 'sc-scores',
    zh: '2026 分数线与 48 校单科控线',
    en: '2026 Cutoffs & 48 School Floors',
    metaZh: '分数线实录',
    metaEn: 'Scores',
    href: '/trends/?tab=scores2026',
    keywords: ['分数线', '控线', '录取线', '单科线', '湖师大录取线', '最低分', 'fsx', 'kx'],
  },
  {
    id: 'sc-policy',
    zh: '2026 省教育厅招生政策与补录',
    en: '2026 Official Policy & Clearing',
    metaZh: '政策文件',
    metaEn: 'Policy',
    href: '/trends/?tab=policy2026',
    keywords: ['政策', '补录', '通知', '鄂教高', '报名时间', '考试时间', 'zc', 'bl'],
  },
  {
    id: 'sc-analysis',
    zh: '择校分析与同考科目备选池',
    en: 'Strategy & Shared-Exam Pool',
    metaZh: '择校诊断',
    metaEn: 'Analysis',
    href: '/analysis/',
    keywords: ['择校', '同考', '报录比', '公办对比', '分析', 'zx', 'blb'],
  },
];

export const HOT_SEARCH_CHIPS = [
  { labelZh: '计算机应用技术', labelEn: 'Computer Tech', query: '计算机应用技术' },
  { labelZh: '护理', labelEn: 'Nursing', query: '护理' },
  { labelZh: '湖北师范大学', labelEn: 'HBNU', query: '湖北师范大学' },
  { labelZh: 'C语言', labelEn: 'C Language', query: 'C语言' },
  { labelZh: '分数线', labelEn: 'Cutoffs', query: '分数线' },
] as const;

let cachedIndex: GlobalSearchIndex | null = null;
let inflightPromise: Promise<GlobalSearchIndex> | null = null;

export function loadGlobalSearchIndex(): Promise<GlobalSearchIndex> {
  if (cachedIndex) return Promise.resolve(cachedIndex);
  if (inflightPromise) return inflightPromise;

  inflightPromise = Promise.all([loadSchools(), loadMajors(), loadVocationalIndex()])
    .then(([schoolsRaw, majorsRaw, vocRaw]) => {
      const schools: IndexSchool[] = schoolsRaw.map((x) => ({
        id: x.id,
        name: x.name,
        type: x.type,
        location: x.location,
        badge: x.badge,
        isActive2026: x.isActive2026,
        latestPlan: x.latestPlan,
        py: x.py,
        pyInit: x.pyInit,
        aliases: x.aliases ?? [],
      }));

      const majors: IndexMajor[] = majorsRaw.map((x) => ({
        id: x.id,
        name: x.name,
        code: x.code,
        majorCategory: x.majorCategory,
        latestSchoolCount: x.latestSchoolCount,
        latestPlan: x.latestPlan,
        topCourses: x.topCourses ?? [],
        py: x.py,
        pyInit: x.pyInit,
      }));

      const juniors: IndexJunior[] = vocRaw.items.map((x) => ({
        name: x.name,
        code: x.code,
        majorClass: x.majorClass,
        category: x.category,
        py: x.py,
        pyInit: x.pyInit,
        aliases: x.aliases ?? [],
      }));

      // 从本科专业高频考试科目聚合出可直达的考试科目索引
      const courseFreq = new Map<string, number>();
      for (const m of majors) {
        for (const raw of m.topCourses) {
          const clean = raw.replace(/^《|》$/g, '').trim();
          if (clean.length < 2 || clean.length > 24) continue;
          courseFreq.set(clean, (courseFreq.get(clean) ?? 0) + 1);
        }
      }
      const courses: IndexCourse[] = [...courseFreq.entries()]
        .map(([name, majorCount]) => {
          const aliases: string[] = [];
          for (const rule of COURSE_ALIAS_RULES) {
            if (rule.match.test(name)) aliases.push(...rule.aliases);
          }
          return { name, majorCount, aliases };
        })
        .sort((a, b) => b.majorCount - a.majorCount);

      // 聚合 11 个在招地市索引
      const cityAcc = new Map<string, { schoolCount: number; publicCount: number }>();
      for (const s of schools) {
        if (!s.isActive2026 || !s.location) continue;
        const entry = cityAcc.get(s.location) ?? { schoolCount: 0, publicCount: 0 };
        entry.schoolCount += 1;
        if (s.type === '公办') entry.publicCount += 1;
        cityAcc.set(s.location, entry);
      }
      const cities: IndexCity[] = [...cityAcc.entries()]
        .map(([city, stat]) => {
          const meta = CITY_PY_MAP[city] ?? { short: city.replace(/市|州$/, ''), py: '', pyInit: '' };
          return {
            city,
            short: meta.short,
            schoolCount: stat.schoolCount,
            publicCount: stat.publicCount,
            py: meta.py,
            pyInit: meta.pyInit,
          };
        })
        .sort((a, b) => b.schoolCount - a.schoolCount);

      cachedIndex = { schools, majors, juniors, courses, cities };
      return cachedIndex;
    })
    .catch((err) => {
      inflightPromise = null;
      throw err;
    });

  return inflightPromise;
}

function expandAlias(token: string): string {
  return QUERY_ALIAS_MAP[token.toLowerCase()] ?? QUERY_ALIAS_MAP[token] ?? token;
}

function scoreTokens(
  tokens: string[],
  primary: string,
  extras: (string | null | undefined)[],
  pinyin?: { py?: string; pyInit?: string },
): number {
  if (tokens.length === 1) {
    const raw = tokens[0];
    const expanded = expandAlias(raw);
    const s1 = scoreFuzzyMatch(raw, primary, extras, pinyin);
    if (expanded === raw) return s1;
    const s2 = scoreFuzzyMatch(expanded, primary, extras, pinyin);
    return Math.max(s1, s2);
  }
  let total = 0;
  for (const tk of tokens) {
    const expanded = expandAlias(tk);
    const s1 = scoreFuzzyMatch(tk, primary, extras, pinyin);
    const s2 = expanded !== tk ? scoreFuzzyMatch(expanded, primary, extras, pinyin) : 0;
    const best = Math.max(s1, s2);
    if (best <= 0) return 0;
    total += best;
  }
  return Math.round(total / tokens.length) + 12;
}

export function runGlobalSearch(
  index: GlobalSearchIndex | null,
  rawQuery: string,
  scope: SearchScope,
  opts: {
    isEn: boolean;
    trSchool: (s: string) => string;
    trMajor: (s: string) => string;
    trJuniorMajor: (s: string) => string;
    trCity: (s?: string | null) => string;
    trSchoolType: (s?: string | null) => string;
  },
): SearchResult {
  const emptyCounts: Record<SearchScope, number> = { all: 0, junior: 0, school: 0, major: 0, course: 0 };
  const cleaned = rawQuery.trim();
  if (!index || !cleaned) return { hits: [], counts: emptyCounts };

  const tokens = cleaned.split(/\s+/).filter(Boolean).slice(0, 4);

  const juniorHits: SearchHit[] = [];
  for (const j of index.juniors) {
    const score = scoreTokens(tokens, j.name, [opts.trJuniorMajor(j.name), j.code, j.majorClass, j.category, ...j.aliases], j);
    if (score <= 0) continue;
    juniorHits.push({
      id: `j-${j.code}-${j.name}`,
      group: 'junior',
      title: opts.trJuniorMajor(j.name),
      meta: `${j.code} · ${opts.trJuniorMajor(j.majorClass)}`,
      href: `/eligible/?major=${encodeURIComponent(j.name)}`,
      score,
      juniorName: j.name,
    });
  }
  juniorHits.sort((a, b) => b.score - a.score);

  const schoolHits: SearchHit[] = [];
  for (const s of index.schools) {
    const score = scoreTokens(
      tokens,
      s.name,
      [opts.trSchool(s.name), ...s.aliases, s.location, opts.trCity(s.location), s.type, opts.trSchoolType(s.type)],
      s,
    );
    if (score <= 0) continue;
    const boosted = score + (s.isActive2026 ? 4 : -8);
    schoolHits.push({
      id: `s-${s.id}`,
      group: 'school',
      title: opts.trSchool(s.name),
      meta: [opts.trSchoolType(s.type), opts.trCity(s.location)].filter(Boolean).join(' · '),
      href: `/schools/${s.id}`,
      score: boosted,
      school: s,
    });
  }
  schoolHits.sort((a, b) => b.score - a.score || (b.school?.latestPlan ?? 0) - (a.school?.latestPlan ?? 0));

  const majorHits: SearchHit[] = [];
  for (const m of index.majors) {
    const score = scoreTokens(tokens, m.name, [opts.trMajor(m.name), m.code, m.majorCategory], m);
    if (score <= 0) continue;
    majorHits.push({
      id: `m-${m.id}`,
      group: 'major',
      title: opts.trMajor(m.name),
      meta: opts.isEn ? `${m.latestSchoolCount} schools` : `${m.latestSchoolCount} 校招生`,
      href: `/majors/${m.id}`,
      score,
    });
  }
  majorHits.sort((a, b) => b.score - a.score);

  const courseHits: SearchHit[] = [];
  for (const c of index.courses) {
    const score = scoreTokens(tokens, c.name, c.aliases);
    if (score <= 0) continue;
    courseHits.push({
      id: `c-${c.name}`,
      group: 'course',
      title: c.name,
      meta: opts.isEn ? `${c.majorCount} majors · Filter by exam` : `涉及 ${c.majorCount} 专业 · 按科目筛选`,
      href: `/eligible/?course=${encodeURIComponent(c.name)}`,
      score: score + (c.majorCount >= 8 ? 3 : 0),
    });
  }
  courseHits.sort((a, b) => b.score - a.score);

  const cityHits: SearchHit[] = [];
  if (tokens.length === 1) {
    for (const ct of index.cities) {
      const score = scoreTokens(tokens, ct.short, [ct.city, opts.trCity(ct.city)], { py: ct.py, pyInit: ct.pyInit });
      if (score < 70) continue;
      cityHits.push({
        id: `city-${ct.city}`,
        group: 'city',
        title: opts.isEn ? `${opts.trCity(ct.city)} Universities` : `${ct.city}高校`,
        meta: opts.isEn
          ? `${ct.schoolCount} active (${ct.publicCount} public)`
          : `在招 ${ct.schoolCount} 校 · 公办 ${ct.publicCount}`,
        href: `/schools/?city=${encodeURIComponent(ct.city)}`,
        score: score + 2,
      });
    }
    cityHits.sort((a, b) => b.score - a.score);
  }

  const shortcutHits: SearchHit[] = [];
  if (tokens.length === 1) {
    for (const sc of SITE_SHORTCUTS) {
      const score = scoreTokens(tokens, sc.zh, [sc.en, ...sc.keywords]);
      if (score < 62) continue;
      shortcutHits.push({
        id: sc.id,
        group: 'shortcut',
        title: opts.isEn ? sc.en : sc.zh,
        meta: opts.isEn ? sc.metaEn : sc.metaZh,
        href: sc.href,
        score,
      });
    }
  }

  const counts: Record<SearchScope, number> = {
    junior: juniorHits.length,
    school: schoolHits.length,
    major: majorHits.length,
    course: courseHits.length,
    all: juniorHits.length + schoolHits.length + majorHits.length + courseHits.length + cityHits.length + shortcutHits.length,
  };

  let selected: SearchHit[];
  if (scope === 'junior') {
    selected = juniorHits.slice(0, 10);
  } else if (scope === 'school') {
    selected = schoolHits.slice(0, 10);
  } else if (scope === 'major') {
    selected = majorHits.slice(0, 10);
  } else if (scope === 'course') {
    selected = courseHits.slice(0, 10);
  } else {
    // 全部模式：按每组最高相关性动态排列分组，最匹配的实体永远排在第一行（回车直达最准）
    const buckets: { top: number; items: SearchHit[] }[] = [
      { top: cityHits[0]?.score ?? -1, items: cityHits.slice(0, 2) },
      { top: shortcutHits[0]?.score ?? -1, items: shortcutHits.slice(0, 2) },
      { top: schoolHits[0]?.score ?? -1, items: schoolHits.slice(0, 4) },
      { top: juniorHits[0]?.score ?? -1, items: juniorHits.slice(0, 4) },
      { top: majorHits[0]?.score ?? -1, items: majorHits.slice(0, 3) },
      { top: courseHits[0]?.score ?? -1, items: courseHits.slice(0, 3) },
    ]
      .filter((b) => b.items.length > 0)
      .sort((a, b) => b.top - a.top);

    selected = buckets.flatMap((b) => b.items).slice(0, 10);
  }

  return { hits: selected, counts };
}

export function getRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

export function pushRecentSearch(term: string): string[] {
  const cleaned = term.trim();
  if (!cleaned || typeof window === 'undefined') return getRecentSearches();
  const next = [cleaned, ...getRecentSearches().filter((x) => x !== cleaned)].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // 忽略隐私模式写入异常
  }
  return next;
}

export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_KEY);
  } catch {
    // 忽略异常
  }
}
