// 构建期共用工具：清洗、稳定 ID、规范校名、零依赖拼音首字母与高频简称词典。
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const DATA_DIR = path.join(ROOT, 'content/data');
export const PROFILES_DIR = path.join(ROOT, 'content/profiles');
export const OUT_DIR = path.join(ROOT, 'public/data');
export const BADGE_MANIFEST_PATH = path.join(ROOT, 'public/badges/manifest.json');

export const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
export const readJsonOpt = (file, fallback) => {
  const full = path.join(DATA_DIR, file);
  return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : fallback;
};
export const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });

export const cleanText = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return !s || /^(未公布|未采集|暂无|-|—|无)$/.test(s) ? null : s;
};

/** 清洗教材与科目中的双书名号（如《《C程序设计》（第五版）》→《C程序设计》（第五版））。 */
export const cleanBookText = (v) => {
  const s = cleanText(v);
  if (!s) return null;
  return s
    .replace(/《《([^》]+)》([^《》]*)》/g, '《$1》$2')
    .replace(/《《/g, '《')
    .replace(/》》/g, '》')
    .trim();
};

const FALLBACK_MAJOR_CODE = {
  养老服务管理: '120414T',
};
export const normalizeMajorCode = (code, majorName) => {
  const raw = cleanText(code) ?? FALLBACK_MAJOR_CODE[majorName] ?? null;
  if (!raw) return null;
  return raw.replace(/([a-z])/g, (m) => m.toUpperCase());
};

export function parseNum(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim();
  if (!s || /^(未公布|未采集|无|—|-)$/.test(s)) return null;
  const head = s.split(/[（(]/)[0].trim();
  const matches = head.match(/-?\d[\d,]*(?:\.\d+)?/g);
  if (!matches || matches.length !== 1) return null;
  const n = Number(matches[0].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(6, '0');
}

export function createStableIdAllocator() {
  const usedIds = new Map();
  return function stableId(prefix, key) {
    const base = `${prefix}_${fnv1a(key)}`;
    let id = base;
    let i = 1;
    while (usedIds.has(id) && usedIds.get(id) !== key) id = `${base}${i++}`;
    usedIds.set(id, key);
    return id;
  };
}

export const DISCIPLINES = {
  '01': '哲学', '02': '经济学', '03': '法学', '04': '教育学', '05': '文学', '06': '历史学',
  '07': '理学', '08': '工学', '09': '农学', '10': '医学', '11': '军事学', '12': '管理学',
  '13': '艺术学', '14': '交叉学科',
};

export function majorCategory(code) {
  if (!code) return null;
  const parts = String(code).split('/').map((s) => s.trim()).filter(Boolean);
  const cats = parts.map((p) => DISCIPLINES[(p.length === 5 ? `0${p}` : p).slice(0, 2)]).filter(Boolean);
  return cats.length ? cats[0] : null;
}

export function cleanCourseShort(raw) {
  if (!raw) return null;
  const s = String(raw)
    .replace(/[《》〈〉「」『』""'']/g, '')
    .replace(/[（(][^）)]*[）)]/g, '')
    .replace(/^(专业课[12一二]?|科目[12一二]?|考试科目)\s*[:：]?\s*/i, '')
    .replace(/\d+(?:\.\d+)?\s*分(?:\s*[/／]\s*\d+\s*分钟)?/g, '')
    .replace(/\d+\s*分钟/g, '')
    .replace(/[/／\s\u3000]+$/g, '')
    .replace(/[\s\u3000]+/g, '')
    .trim();
  if (!s || /^(未公布|无|-|—|暂无|不考|免试)$/.test(s)) return null;
  return s;
}

export const normMatchKey = (s) =>
  String(s ?? '')
    .replace(/[（()）\s\u3000]/g, '')
    .replace(/（原.+?）$/, '')
    .toLowerCase();

/** 湖北 53 所专升本高校高频简称与俗称字典（供模糊搜索引擎 T2 召回）。 */
export const SCHOOL_SHORT_ALIASES = {
  长江大学: ['长大'],
  江汉大学: ['江大'],
  武汉纺织大学: ['武纺', '纺大'],
  湖北中医药大学: ['湖中医', '湖北中医', '湖中大'],
  武汉轻工大学: ['武轻', '轻工大', '轻工'],
  湖北师范大学: ['湖师大', '湖师', '湖北师大'],
  湖北汽车工业学院: ['汽院', '湖汽', '汽工院'],
  湖北民族大学: ['湖民大', '民大', '湖北民院'],
  湖北医药学院: ['湖医药', '医药学院'],
  湖北经济学院: ['湖经', '经院'],
  武汉体育学院: ['武体', '体院'],
  湖北文理学院: ['湖文理', '文理', '襄阳文理'],
  湖北工程学院: ['湖工院', '孝感学院'],
  湖北科技学院: ['湖科', '湖科院', '咸宁学院'],
  黄冈师范学院: ['黄师', '黄冈师院'],
  湖北理工学院: ['湖理工', '黄石理工'],
  湖北第二师范学院: ['湖二师', '二师', '湖北二师'],
  荆楚理工学院: ['荆楚理工', '荆理'],
  武汉商学院: ['武商', '武商院'],
  汉江师范学院: ['汉师', '汉江师院', '郧阳师专'],
  湖北警官学院: ['湖警', '警院'],
  武汉生物工程学院: ['武生院', '生院'],
  武汉东湖学院: ['东湖学院', '武东湖'],
  汉口学院: ['汉院'],
  武汉工商学院: ['武工商', '工商学院'],
  武昌理工学院: ['武昌理工', '武理工民办'],
  武昌工学院: ['武昌工', '武工'],
  文华学院: ['文华', '华科文华'],
  武汉工程科技学院: ['武工科', '地大江城'],
  武昌首义学院: ['首义', '武昌首义', '华科武昌分校'],
  武汉学院: ['武院', '中南财武汉学院'],
  湖北商贸学院: ['湖商贸', '商贸学院'],
  武汉传媒学院: ['武传', '华师传媒'],
  武汉晴川学院: ['晴川', '武大珞珈'],
  武汉华夏理工学院: ['华夏理工', '华夏', '武理华夏'],
  武汉设计工程学院: ['武设', '设计工程'],
  武汉文理学院: ['武文理', '江大文理'],
  武汉城市学院: ['武城院', '城院', '武科大城市'],
  湖北恩施学院: ['恩施学院', '湖民大科技'],
  荆州学院: ['长大工程'],
  湖北大学知行学院: ['知行', '湖大知行'],
  武汉工程大学邮电与信息工程学院: ['武工邮电', '邮电学院', '工大邮电'],
  湖北工业大学工程技术学院: ['湖工大工程', '湖工工程'],
  武汉纺织大学外经贸学院: ['纺大外经贸', '外经贸'],
  湖北经济学院法商学院: ['法商', '湖经法商'],
  武汉体育学院体育科技学院: ['武体体科', '体科院'],
  湖北医药学院药护学院: ['药护', '药护学院'],
  湖北工程学院新技术学院: ['湖工新技术', '新技术学院'],
  湖北师范大学文理学院: ['湖师文理'],
  湖北文理学院理工学院: ['湖文理理工'],
  长江大学文理学院: ['长大文理'],
  三峡大学科技学院: ['三峡科技', '三大科技'],
  湖北汽车工业学院科技学院: ['汽院科技', '湖汽科技'],
};

/** 常见本/专科专业高频简称与同义检索词（仅用于搜索召回，不改变 scope.ts 确定性判定）。 */
export const MAJOR_SHORT_ALIASES = {
  计算机科学与技术: ['计科', 'cs', '计算机'],
  软件工程: ['软工'],
  网络工程: ['网工'],
  数据科学与大数据技术: ['大数据', '数科'],
  人工智能: ['ai'],
  信息安全: ['网安', '信安'],
  物联网工程: ['物联', '物联网'],
  数字媒体技术: ['数媒技术', '数媒'],
  数字媒体艺术: ['数媒艺术', '数媒'],
  电子信息工程: ['电信', '电工'],
  电气工程及其自动化: ['电气'],
  机械设计制造及其自动化: ['机制', '机械'],
  机械电子工程: ['机电'],
  土木工程: ['土木'],
  工程造价: ['造价'],
  工程管理: ['工管'],
  视觉传达设计: ['视传'],
  环境设计: ['环艺', '环设'],
  服装与服饰设计: ['服设'],
  产品设计: ['产设'],
  汉语言文学: ['汉语言', '中文'],
  学前教育: ['幼师', '幼教', '学前'],
  小学教育: ['小教'],
  护理学: ['护理'],
  临床医学: ['临床'],
  口腔医学: ['口腔'],
  医学检验技术: ['医检', '检验'],
  医学影像技术: ['影像'],
  康复治疗学: ['康复'],
  会计学: ['会计'],
  财务管理: ['财管'],
  工商管理: ['工商'],
  市场营销: ['营销'],
  人力资源管理: ['人力', 'hr'],
  电子商务: ['电商'],
  国际经济与贸易: ['国贸'],
  行政管理: ['行管'],
  旅游管理: ['旅管'],
  物流管理: ['物流'],
  播音与主持艺术: ['播音'],
  广播电视编导: ['编导'],
  网络与新媒体: ['网新', '新媒体'],
  计算机应用技术: ['计应', '计算机应用'],
  计算机网络技术: ['计网'],
  大数据与会计: ['大数据会计', '会计', '大数会计'],
  大数据与财务管理: ['大数据财管', '财管'],
  机电一体化技术: ['机电', '机电一体化'],
  护理: ['护专', '护理专业'],
  信息安全技术应用: ['信安', '信息安全'],
  大数据技术: ['大数据'],
  软件技术: ['软件'],
  电子商务: ['电商'],
  现代物流管理: ['物流'],
  建筑工程技术: ['建工'],
};

// 基于 Node 原生 ICU zh-CN 拼音序的零依赖汉字首字母映射 + 高频多音字/专业字纠偏
const zhCollator = new Intl.Collator('zh-CN');
const PINYIN_BOUNDS = [
  ['a', '阿'], ['b', '八'], ['c', '嚓'], ['d', '咑'], ['e', '妸'], ['f', '发'],
  ['g', '旮'], ['h', '哈'], ['j', '讥'], ['k', '咔'], ['l', '拉'], ['m', '妈'],
  ['n', '拿'], ['o', '噢'], ['p', '啪'], ['q', '期'], ['r', '然'], ['s', '撒'],
  ['t', '塌'], ['w', '挖'], ['x', '昔'], ['y', '压'], ['z', '匝'],
];

/** 修正专升本高频多音字与常用字首字母及全拼。 */
const CHAR_PINYIN_OVERRIDES = {
  长: 'chang', 重: 'zhong', 藏: 'zang', 乐: 'yue', 行: 'xing', 调: 'tiao', 传: 'chuan',
  会: 'kuai', 计: 'ji', 校: 'xiao', 厦: 'xia', 朝: 'chao', 宿: 'su', 畜: 'xu', 殖: 'zhi',
  湖: 'hu', 北: 'bei', 武: 'wu', 汉: 'han', 昌: 'chang', 江: 'jiang', 师: 'shi', 范: 'fan',
  大: 'da', 学: 'xue', 院: 'yuan', 科: 'ke', 技: 'ji', 工: 'gong', 程: 'cheng', 理: 'li',
  文: 'wen', 经: 'jing', 济: 'ji', 商: 'shang', 贸: 'mao', 医: 'yi', 药: 'yao', 中: 'zhong',
  护: 'hu', 农: 'nong', 林: 'lin', 纺: 'fang', 织: 'zhi', 轻: 'qing', 体: 'ti', 育: 'yu',
  警: 'jing', 官: 'guan', 民: 'min', 族: 'zu', 汽: 'qi', 车: 'che', 业: 'ye', 传: 'chuan',
  媒: 'mei', 晴: 'qing', 川: 'chuan', 华: 'hua', 夏: 'xia', 设: 'she', 城: 'cheng', 市: 'shi',
  恩: 'en', 施: 'shi', 荆: 'jing', 州: 'zhou', 楚: 'chu', 黄: 'huang', 冈: 'gang', 襄: 'xiang',
  阳: 'yang', 十: 'shi', 堰: 'yan', 宜: 'yi', 孝: 'xiao', 感: 'gan', 咸: 'xian', 宁: 'ning',
  石: 'shi', 门: 'men', 三: 'san', 峡: 'xia', 首: 'shou', 义: 'yi', 东: 'dong', 邮: 'you',
  电: 'dian', 信: 'xin', 息: 'xi', 知: 'zhi', 法: 'fa', 生: 'sheng', 物: 'wu', 算: 'suan',
  机: 'ji', 软: 'ruan', 件: 'jian', 网: 'wang', 络: 'luo', 数: 'shu', 据: 'ju', 人: 'ren',
  智: 'zhi', 能: 'neng', 安: 'an', 全: 'quan', 联: 'lian', 气: 'qi', 自: 'zi', 动: 'dong',
  化: 'hua', 械: 'xie', 制: 'zhi', 造: 'zao', 土: 'tu', 木: 'mu', 建: 'jian', 筑: 'zhu',
  价: 'jia', 管: 'guan', 视: 'shi', 觉: 'jue', 达: 'da', 环: 'huan', 境: 'jing', 艺: 'yi',
  术: 'shu', 服: 'fu', 装: 'zhuang', 产: 'chan', 品: 'pin', 语: 'yu', 言: 'yan', 前: 'qian',
  教: 'jiao', 小: 'xiao', 英: 'ying', 临: 'lin', 床: 'chuang', 口: 'kou', 腔: 'qiang', 检: 'jian',
  验: 'yan', 影: 'ying', 像: 'xiang', 康: 'kang', 复: 'fu', 治: 'zhi', 疗: 'liao', 财: 'cai',
  务: 'wu', 场: 'chang', 营: 'ying', 销: 'xiao', 力: 'li', 资: 'zi', 源: 'yuan', 子: 'zi',
  国: 'guo', 际: 'ji', 政: 'zheng', 旅: 'lv', 游: 'you', 流: 'liu', 播: 'bo', 音: 'yin',
  主: 'zhu', 持: 'chi', 广: 'guang', 视: 'shi', 编: 'bian', 导: 'dao', 新: 'xin', 融: 'rong',
  金: 'jin', 应: 'ying', 用: 'yong', 维: 'wei', 修: 'xiu', 护: 'hu', 二: 'er', 口: 'kou',
  外: 'wai', 专: 'zhuan', 升: 'sheng', 本: 'ben', 高: 'gao', 等: 'deng', 概: 'gai', 率: 'lv',
};

const WORD_PINYIN_OVERRIDES = [
  ['会计', 'kuaiji'],
  ['重庆', 'chongqing'],
  ['音乐', 'yinyue'],
  ['行政', 'xingzheng'],
  ['银行', 'yinhang'],
  ['行业', 'hangye'],
  ['长春', 'changchun'],
  ['长江', 'changjiang'],
  ['传媒', 'chuanmei'],
  ['空调', 'kongtiao'],
  ['畜牧', 'xumu'],
  ['西藏', 'xizang'],
  ['调剂', 'tiaoji'],
];

function charInitial(ch) {
  if (/[a-z0-9]/i.test(ch)) return ch.toLowerCase();
  if (!/[\u4e00-\u9fa5]/.test(ch)) return '';
  if (CHAR_PINYIN_OVERRIDES[ch]) return CHAR_PINYIN_OVERRIDES[ch][0];
  if (zhCollator.compare(ch, PINYIN_BOUNDS[0][1]) < 0) return '';
  for (let i = PINYIN_BOUNDS.length - 1; i >= 0; i -= 1) {
    if (zhCollator.compare(ch, PINYIN_BOUNDS[i][1]) >= 0) {
      return PINYIN_BOUNDS[i][0];
    }
  }
  return '';
}

/** 计算字符串的拼音首字母与轻量全拼（高频字全拼 + 低频字首字母），供客户端毫秒级拼音搜索。 */
export function buildPinyinFields(text) {
  let s = String(text ?? '').trim();
  if (!s) return { py: '', pyInit: '' };
  let py = '';
  let pyInit = '';
  let i = 0;
  while (i < s.length) {
    let matchedWord = false;
    for (const [word, full] of WORD_PINYIN_OVERRIDES) {
      if (s.startsWith(word, i)) {
        py += full;
        // 词内每字首字母：用 CHAR_PINYIN_OVERRIDES 或近似拆分
        if (word === '会计') pyInit += 'kj';
        else if (word === '音乐') pyInit += 'yy';
        else if (word === '行政') pyInit += 'xz';
        else if (word === '长江') pyInit += 'cj';
        else if (word === '传媒') pyInit += 'cm';
        else if (word === '银行') pyInit += 'yh';
        else if (word === '行业') pyInit += 'hy';
        else if (word === '畜牧') pyInit += 'xm';
        else if (word === '调剂') pyInit += 'tj';
        else pyInit += full[0];
        i += word.length;
        matchedWord = true;
        break;
      }
    }
    if (matchedWord) continue;
    const ch = s[i];
    if (/[a-z0-9]/i.test(ch)) {
      const low = ch.toLowerCase();
      py += low;
      pyInit += low;
    } else if (/[\u4e00-\u9fa5]/.test(ch)) {
      const full = CHAR_PINYIN_OVERRIDES[ch];
      const init = charInitial(ch);
      py += full || init;
      pyInit += init;
    }
    i += 1;
  }
  return { py, pyInit };
}
