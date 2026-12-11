// 双源 53 校档案导入与融合脚本：
// 以「湖北专升本53所院校档案_2017-2026」为主数据源，自动抽取融合「...-1」目录中的增量实务字段与来源链接，
// 输出标准化 JSON 至 content/profiles/schools/<校名>.json 与 content/profiles/methodology.json。
// 用法：node scripts/import-school-profiles.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const MAIN_DIR = process.env.PROFILE_MAIN_DIR || 'C:/Users/chenv/Desktop/学习与专升本/zsb/湖北专升本53所院校档案_2017-2026/院校档案';
const SUPP_DIR = process.env.PROFILE_SUPP_DIR || 'C:/Users/chenv/Desktop/学习与专升本/zsb/湖北专升本53所院校档案_2017-2026-1/院校档案';
const OUT_DIR = path.join(ROOT, 'content/profiles');
const OUT_SCHOOLS_DIR = path.join(OUT_DIR, 'schools');

function walkMd(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMd(full));
    else if (entry.name.endsWith('.md') && !['数据调查说明.md', '院校档案索引.md'].includes(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** 解析简易 YAML frontmatter。 */
function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: raw };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1).trim();
    }
    if (val === 'null' || val === '' || val === '~') meta[key] = null;
    else if (/^\d+$/.test(val)) meta[key] = Number(val);
    else meta[key] = val;
  }
  return { meta, body: match[2] };
}

/** 将正文按 H2（## ）切分为键值映射。 */
function splitH2Sections(body) {
  const sections = {};
  const lines = body.split(/\r?\n/);
  let curKey = '__intro__';
  let buf = [];
  const flush = () => {
    const text = buf.join('\n').trim();
    if (text) sections[curKey] = text;
    buf = [];
  };
  for (const line of lines) {
    const m = line.match(/^##\s+(.+)$/);
    if (m) {
      flush();
      curKey = m[1].trim();
    } else {
      buf.push(line);
    }
  }
  flush();
  return sections;
}

/** 清洗正文里的脚注引用标记，保留可读自然文本。 */
function stripInlineCitations(text) {
  if (!text) return '';
  return String(text)
    // 移除 （[1](https://...)） 或 ([1](https://...))
    .replace(/[（(]\s*\[\d+\]\(https?:\/\/[^)]+\)\s*[）)]/g, '')
    // 移除独立 [1](https://...)
    .replace(/\[\d+\]\(https?:\/\/[^)]+\)/g, '')
    // 移除 [^1] 或 [1][2]
    .replace(/\[\^?\d+\]/g, '')
    // 保留普通 markdown 链接文字：[文字](url) -> 文字
    .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, '$1')
    // 移除档案内部字段术语（如 `founded` 置 null）
    .replace(/[；;，,]?\s*`?[a-z_]+`?\s*置\s*null\.?/gi, '')
    .replace(/[（(]\s*[）)]/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/** 将纯文本节拆分为干净的段落/要点数组（跳过 Markdown 大表格，表格另由结构化主表展示）。 */
function toParagraphs(sectionText, { stripTables = true, stripBold = false } = {}) {
  if (!sectionText) return [];
  const lines = sectionText.split(/\r?\n/);
  const out = [];
  let para = [];
  const flushPara = () => {
    const joined = stripInlineCitations(para.join(' ').trim());
    if (joined) out.push(stripBold ? joined.replace(/\*\*/g, '') : joined);
    para = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushPara();
      continue;
    }
    if (stripTables && (line.startsWith('|') || /^\|?[-:\s|]+\|?$/.test(line))) {
      flushPara();
      continue;
    }
    if (/^###\s+/.test(line)) {
      flushPara();
      const heading = stripInlineCitations(line.replace(/^###\s+/, ''));
      if (heading) out.push(`【${heading}】`);
      continue;
    }
    if (/^[-*•]\s+/.test(line) || /^\d+[.、]\s+/.test(line)) {
      flushPara();
      const item = stripInlineCitations(line.replace(/^([-*•]|\d+[.、])\s+/, ''));
      if (item) out.push(stripBold ? item.replace(/\*\*/g, '') : item);
      continue;
    }
    if (line.startsWith('>')) {
      flushPara();
      const q = stripInlineCitations(line.replace(/^>\s*/, ''));
      if (q) out.push(stripBold ? q.replace(/\*\*/g, '') : q);
      continue;
    }
    para.push(line);
  }
  flushPara();
  return out;
}

/** 判断来源链接属于官方原始 / 官方转载 / 第三方线索。 */
function classifySourceTier(url, title, support) {
  const u = (url || '').toLowerCase();
  const text = `${title} ${support}`.toLowerCase();
  if (
    /第三方|hbzsb\.com|hbzkw\.com|exueshi\.com|kuke|xdf|offcn|hb191\.com|sohu\.com|zhihu\.com|163\.com|qq\.com\/s|baijiahao|eol\.cn|gaokao\.cn|dxsbb\.com|zsb\.cn|51sxue|chsi\.com\.cn\/zsb/.test(u) ||
    /第三方|培训机构|转载|汇总|转录/.test(text)
  ) {
    if (/高校官网转载|省厅.*转载|政府.*转载|镜像|阳光高考|gaokao\.chsi\.com\.cn|xxgk/.test(text) || /gaokao\.chsi\.com\.cn/.test(u)) {
      return 'repost';
    }
    return 'third_party';
  }
  if (/\.edu\.cn|\.gov\.cn/.test(u)) {
    if (/转载|镜像/.test(text)) return 'repost';
    return 'official';
  }
  if (/阳光高考|信息公开/.test(text)) return 'repost';
  return 'third_party';
}

function normalizeUrl(url) {
  return String(url || '')
    .trim()
    .replace(/[，。；、,.)）>]+$/, '')
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/+$/, '');
}

/** 解析「信息来源」章节的每一条链接。 */
function parseSources(sectionText, origin) {
  if (!sectionText) return [];
  const items = [];
  for (const rawLine of sectionText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('>')) continue;
    const cleaned = line.replace(/^(\[\^\d+\]:|\d+[.、]|[-*•])\s*/, '').trim();
    // 形式 1: [标题](url) —— 说明
    let title = '';
    let url = '';
    let support = '';
    const mdMatch = cleaned.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*(?:[—–-]{1,2}|[,，:：])?\s*(.*)$/);
    if (mdMatch) {
      title = mdMatch[1].trim();
      url = mdMatch[2].trim();
      support = mdMatch[3].trim();
    } else {
      // 形式 2: 标题 [分隔] https://... [分隔] 说明
      const urlMatch = cleaned.match(/(https?:\/\/[^\s)）>，,;；]+)/);
      if (!urlMatch) continue;
      url = urlMatch[1].trim();
      const idx = cleaned.indexOf(url);
      title = cleaned.slice(0, idx).replace(/[（(《\s—–,:：·，,.-]+$/g, '').replace(/^[（(]/g, '').trim();
      support = cleaned.slice(idx + url.length).replace(/^[\s)）>—–,:：，,.。-]+/g, '').trim();
    }
    url = url.replace(/[，。；、,.)）>]+$/, '');
    if (!url.startsWith('http')) continue;
    title = title.replace(/[，,；;：:。.\s]+$/g, '').trim();
    if (!title) title = url.replace(/^https?:\/\//, '').split('/')[0];
    support = stripInlineCitations(support)
      .replace(/^[\s，,；;：:—–-]+/, '')
      .replace(/^支撑[:：]?\s*/, '')
      .replace(/[；;，,]\s*[^；;，,]*见\s*[。.]?$/, '')
      .trim();
    items.push({
      title,
      url,
      support: support || null,
      tier: classifySourceTier(url, title, support),
      from: origin,
    });
  }
  return items;
}

/** 合并两份来源清单并按归一化 URL 去重。 */
function mergeSources(mainSources, suppSources) {
  const map = new Map();
  for (const s of mainSources) {
    const key = normalizeUrl(s.url);
    if (!map.has(key)) map.set(key, { ...s });
  }
  for (const s of suppSources) {
    const key = normalizeUrl(s.url);
    const existing = map.get(key);
    if (existing) {
      existing.from = 'both';
      if (!existing.support && s.support) existing.support = s.support;
    } else {
      map.set(key, { ...s });
    }
  }
  const tierOrder = { official: 0, repost: 1, third_party: 2 };
  return [...map.values()].sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);
}

/** 从正文与来源中提取专升本专题网 URL。 */
function extractZsbWebsite(website, suppText, mainText, sources) {
  const candidates = [];
  const allText = `${suppText}\n${mainText}`;
  const re = /(https?:\/\/[^\s)）>，,;；"']+)/g;
  let m;
  while ((m = re.exec(allText)) !== null) {
    const u = m[1].replace(/[，。；、,.)）>]+$/, '');
    if (/\.edu\.cn/i.test(u) && /(zsb|zs\.|zsxx|jwc|jwzx|ptzsb|zhaosheng)/i.test(u)) {
      candidates.push(u);
    }
  }
  for (const s of sources) {
    if (s.tier === 'official' && /(专升本|招生网|招生信息网|教务处)/.test(s.title)) {
      candidates.push(s.url);
    }
  }
  const hostMain = website ? website.replace(/^https?:\/\//, '').replace(/\/.*$/, '') : '';
  // 优先选首页/专栏入口页而不是深层单篇公告
  const portal = candidates.find((u) => !/detail|info\/\d+\/\d+|t\d{8}_|\.pdf|\.docx?/i.test(u) && !u.includes('jyt.hubei.gov.cn'));
  if (portal) return portal;
  const fallback = candidates.find((u) => !u.includes('jyt.hubei.gov.cn') && (!hostMain || u.includes(hostMain.replace(/^www\./, ''))));
  return fallback || null;
}

/** 抽取工作时段、投诉联系、报名费、住宿费与人间规格。 */
function extractPracticalMeta(mainFull, suppFull, costMain, costSupp, campusMain, campusSupp) {
  const combined = `${suppFull}\n${mainFull}`;
  const costText = `${costMain}\n${costSupp}\n${campusMain}\n${campusSupp}`;

  // 咨询工作时段
  const hoursMatch = combined.match(/(?:工作日|咨询时间|办公时间|上午|接听时间)[：:\s（(]*([^。；;\n）)]{4,40}(?:\d{1,2}[:：]\d{2})[^。；;\n）)]{0,25})/);
  const phoneHours = hoursMatch ? stripInlineCitations(hoursMatch[1]).replace(/[）)]+$/, '') : null;

  // 投诉电话/监督邮箱
  const complaintParts = [];
  const cPhone = combined.match(/(?:投诉|监督|举报)(?:咨询)?电话[：:\s]*([0-9\-—\s/、]{7,30})/);
  if (cPhone) complaintParts.push(`监督电话：${cPhone[1].trim()}`);
  const cEmail = combined.match(/(?:举报|投诉|监督|招生|咨询)邮箱[：:\s]*([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/);
  if (cEmail) complaintParts.push(`邮箱：${cEmail[1].trim()}`);
  const complaintContact = complaintParts.length ? complaintParts.join(' · ') : null;

  // 报名费
  const feeMatch = combined.match(/报名(?:考试)?费[：:\s为*]*([^。\n]{4,80}?元[^。\n]{0,45})/);
  const applicationFee = feeMatch
    ? stripInlineCitations(feeMatch[1]).replace(/\*\*/g, '').replace(/^[：:\s为]+/, '').replace(/[；;，,]+$/, '').trim()
    : null;

  // 住宿费解析：按句号/分号/换行拆句，避免同一行后半句“其他年份未公布”误杀真实金额
  const dormFees = [];
  const dormSentences = costText
    .split(/[。\n；;]+/)
    .filter((s) => /住宿|宿舍|人间/.test(s) && !/住宿费.*(?:未公布|暂无|未检索|未找到|不作推测|未列|未提)/.test(s));
  const dormRegex = /(\d{3,4})\s*(?:[-—–~至]\s*(\d{3,4}))?\s*元\s*(?:(?:\/|\s*每)\s*(?:生[·.]?年|生[·.]?学年|学年|年|人))?/g;
  for (const sent of dormSentences) {
    let dm;
    while ((dm = dormRegex.exec(sent)) !== null) {
      const a = Number(dm[1]);
      const b = dm[2] ? Number(dm[2]) : a;
      if (a >= 400 && a <= 3200) dormFees.push(a);
      if (b >= 400 && b <= 3200) dormFees.push(b);
    }
  }
  const dormFeeRange = dormFees.length ? [Math.min(...dormFees), Math.max(...dormFees)] : null;

  // 人间规格摘要
  const roomTypes = [...new Set([...costText.matchAll(/(\d)\s*人间/g)].map((x) => `${x[1]}人间`))].sort();
  let dormSummary = null;
  if (dormFeeRange) {
    const feeStr = dormFeeRange[0] === dormFeeRange[1]
      ? `${dormFeeRange[0].toLocaleString('zh-CN')} 元/年`
      : `${dormFeeRange[0].toLocaleString('zh-CN')}–${dormFeeRange[1].toLocaleString('zh-CN')} 元/年`;
    dormSummary = roomTypes.length ? `${roomTypes.join('/')} · ${feeStr}` : feeStr;
  } else if (roomTypes.length) {
    dormSummary = `${roomTypes.join('/')}（具体住宿费未公布）`;
  }

  return { phoneHours, complaintContact, applicationFee, dormFeeRange, dormSummary };
}

/** 提炼学校办学特征标签（仅依据可核验文本，绝不猜测）。 */
function extractHighlights(schoolCategory, overviewText, disciplineText, historyText) {
  const tags = [];
  const txt = `${overviewText}\n${disciplineText}\n${historyText}`;
  if (schoolCategory === '独立学院') tags.push('独立学院');
  if (/转设/.test(historyText) && schoolCategory === '民办') tags.push('转设民办');
  if (/博士学位授权|一级学科博士|博士点|博士后科研流动站/.test(txt) && !/无博士|未.*博士/.test(txt)) {
    tags.push('博士点');
  }
  if (/硕士学位授权点|一级学科硕士|硕士专业学位授权|有硕士点|联合培养硕士/.test(txt) && !/未列出硕士学位授权点|无硕士|未提及.*硕士|未找到硕士点/.test(txt)) {
    tags.push(/联合培养硕士/.test(txt) && !/硕士学位授权点|硕士专业学位授权/.test(txt) ? '联培硕士' : '硕士点');
  } else if (/硕士学位授予立项建设/.test(txt)) {
    tags.push('硕士立项建设');
  }
  if (/国家级?一流(?:本科)?专业/.test(txt) && !/未列国家级一流/.test(txt)) {
    tags.push('国家一流专业');
  }
  if (/省级一流(?:本科)?专业|湖北省一流(?:本科)?专业/.test(txt)) {
    tags.push('省级一流专业');
  }
  if (/ESI\s*全球前\s*1%/i.test(txt)) {
    tags.push('ESI前1%学科');
  }
  if (/本科教学工作合格评估|审核评估/.test(txt)) {
    tags.push('通过教学评估');
  }
  return [...new Set(tags)];
}

/** 从副源提取主源未覆盖的特殊限制与补充提示。 */
function extractExtraRestrictions(mainAll, suppSections) {
  const extras = [];
  const candText = [
    suppSections['学科与专业'] || '',
    suppSections['报考与录取情况'] || '',
    suppSections['报考提示'] || '',
    suppSections['学校概况'] || '',
  ].join('\n');
  for (const p of toParagraphs(candText, { stripTables: true, stripBold: true })) {
    if (/(3\+2|不接受|仅招|不举办.*辅导|不推荐.*教辅|不得转学|不得转专业|学制\s*\d\s*年|方向培养|联培)/.test(p)) {
      const key = p.slice(0, 14);
      if (!mainAll.includes(key) && p.length >= 12 && p.length <= 220) {
        extras.push(p);
      }
    }
  }
  return [...new Set(extras)].slice(0, 6);
}

/** 抽取档案中显式声明的口径差异/待核提示。 */
function extractDiscrepancyNotes(mainSections) {
  const notes = [];
  const targets = [
    mainSections['专升本招生历史（2017—2026）'] || mainSections['专升本招生历史'] || '',
    mainSections['考试科目与参考教材'] || '',
    mainSections['报考与录取情况'] || '',
  ];
  for (const block of targets) {
    for (const p of toParagraphs(block, { stripTables: true, stripBold: true })) {
      if (/口径|差异|不自行加总|待核|未公布|不可直接比较/.test(p) && p.length >= 16) {
        notes.push(p);
      }
    }
  }
  return [...new Set(notes)].slice(0, 6);
}

function getSection(sections, prefix) {
  if (sections[prefix]) return sections[prefix];
  const hitKey = Object.keys(sections).find((k) => k.startsWith(prefix));
  return hitKey ? sections[hitKey] : '';
}

function normalizeCity(city) {
  if (!city) return null;
  const c = String(city).trim();
  if (c === '武汉') return '武汉市';
  if (c === '恩施' || c === '恩施州') return '恩施土家族苗族自治州';
  if (!/(市|州)$/.test(c)) return `${c}市`;
  return c;
}

function main() {
  const mainFiles = walkMd(MAIN_DIR);
  const suppFiles = walkMd(SUPP_DIR);
  if (!mainFiles.length) {
    throw new Error(`主数据源目录未找到档案文件：${MAIN_DIR}`);
  }
  const suppByName = new Map(suppFiles.map((f) => [path.basename(f, '.md'), f]));

  fs.mkdirSync(OUT_SCHOOLS_DIR, { recursive: true });
  const summary = {
    total: 0,
    byCategory: {},
    withZsbWebsite: 0,
    withPhoneHours: 0,
    withApplicationFee: 0,
    withDormFee: 0,
    totalMergedSources: 0,
    suppMatched: 0,
  };

  for (const mainFile of mainFiles.sort()) {
    const baseName = path.basename(mainFile, '.md');
    const suppFile = suppByName.get(baseName);
    const mainRaw = fs.readFileSync(mainFile, 'utf8');
    const suppRaw = suppFile ? fs.readFileSync(suppFile, 'utf8') : '';
    if (suppFile) summary.suppMatched++;

    const { meta: mMeta, body: mBody } = parseFrontmatter(mainRaw);
    const { meta: sMeta, body: sBody } = suppRaw ? parseFrontmatter(suppRaw) : { meta: {}, body: '' };

    const mSec = splitH2Sections(mBody);
    const sSec = splitH2Sections(sBody);

    const name = mMeta.name || baseName;
    const schoolCategory = mMeta.type || sMeta.type || '民办';
    const city = normalizeCity(mMeta.city || sMeta.city);
    const founded = typeof mMeta.founded === 'number' ? mMeta.founded : (typeof sMeta.founded === 'number' ? sMeta.founded : null);
    const website = mMeta.website || sMeta.website || null;
    const admissionsPhone = mMeta.admissions_phone || sMeta.admissions_phone || null;
    const address = mMeta.address || sMeta.address || null;
    const status = mMeta.status || sMeta.status || '2026 在招';
    const confidence = mMeta.confidence || sMeta.confidence || '中';

    const mainSources = parseSources(getSection(mSec, '信息来源'), 'main');
    const suppSources = parseSources(getSection(sSec, '信息来源'), 'supp');
    const sources = mergeSources(mainSources, suppSources);

    const zsbWebsite = extractZsbWebsite(website, sBody, mBody, sources);

    const overviewText = getSection(mSec, '学校概况');
    const historyText = getSection(mSec, '历史沿革');
    const disciplineText = getSection(mSec, '学科与专业');
    const costMain = getSection(mSec, '学费与办学成本');
    const costSupp = getSection(sSec, '学费与办学成本');
    const campusMain = getSection(mSec, '校区与生活');
    const campusSupp = getSection(sSec, '校区与生活');
    const admissionMain = getSection(mSec, '报考与录取情况');
    const tipsMain = getSection(mSec, '报考提示');
    const tipsSupp = getSection(sSec, '报考提示');

    const practical = extractPracticalMeta(mBody, sBody, costMain, costSupp, campusMain, campusSupp);
    const highlights = extractHighlights(schoolCategory, overviewText, disciplineText, historyText);
    const extraRestrictions = extractExtraRestrictions(mBody, sSec);
    const discrepancyNotes = extractDiscrepancyNotes(mSec);

    const tagline = stripInlineCitations(getSection(mSec, '一句话定位') || getSection(sSec, '一句话定位'))
      .replace(/\s+/g, ' ')
      .trim() || null;

    const tips = toParagraphs(tipsMain, { stripTables: true, stripBold: false });
    // 补充副源中独有的高价值报考提示（排除重复项与已在 extraRestrictions 中的内容）
    for (const st of toParagraphs(tipsSupp, { stripTables: true, stripBold: false })) {
      const cleanSt = st.replace(/\*\*/g, '');
      if (cleanSt.length < 16 || /数据待核项/.test(cleanSt)) continue;
      const duplicated = [...tips, ...extraRestrictions].some((t) => {
        const ct = t.replace(/\*\*/g, '');
        return ct.includes(cleanSt.slice(0, 14)) || cleanSt.includes(ct.slice(0, 14));
      });
      if (!duplicated && /(3\+2|仅招|不举办|方向|跨考|单科|复核|补录)/.test(cleanSt)) {
        tips.push(st);
      }
    }

    const profile = {
      name,
      schoolCategory,
      city,
      founded,
      website,
      zsbWebsite,
      admissionsPhone,
      phoneHours: practical.phoneHours,
      complaintContact: practical.complaintContact,
      address,
      status,
      confidence,
      sourcesCount: sources.length,
      tagline,
      highlights,
      dormFeeRange: practical.dormFeeRange,
      dormSummary: practical.dormSummary,
      applicationFee: practical.applicationFee,
      sections: {
        overview: toParagraphs(overviewText),
        history: toParagraphs(historyText),
        disciplines: toParagraphs(disciplineText),
        cost: toParagraphs(costMain),
        campus: toParagraphs(campusMain),
        admissionNotes: toParagraphs(admissionMain),
        extraRestrictions,
        tips,
        discrepancyNotes,
      },
      sources,
      updatedAt: '2026-12-11',
    };

    fs.writeFileSync(path.join(OUT_SCHOOLS_DIR, `${name}.json`), JSON.stringify(profile, null, 2), 'utf8');

    summary.total++;
    summary.byCategory[schoolCategory] = (summary.byCategory[schoolCategory] || 0) + 1;
    if (zsbWebsite) summary.withZsbWebsite++;
    if (practical.phoneHours) summary.withPhoneHours++;
    if (practical.applicationFee) summary.withApplicationFee++;
    if (practical.dormFeeRange) summary.withDormFee++;
    summary.totalMergedSources += sources.length;
  }

  // 写入调查口径与缺失定义元数据
  const methodology = {
    updatedAt: '2026-12-11',
    coverage: '湖北省普通全日制专升本 53 所高校（2026 年在招 48 所 + 近年停招 5 所），覆盖 2017—2026 年共 10 个招生年度（部分含 2016 年背景参考）。',
    sourceTiers: [
      { id: 'official', label: '官方原始', detail: '湖北省教育厅文件与附件、教育考试院、教育部名单及高校官网/专升本工作网/教务处公告。' },
      { id: 'repost', label: '官方转载与存档', detail: '阳光高考平台、高校信息公开网存档、政府/高校官网转载与历史页面镜像。' },
      { id: 'third_party', label: '第三方线索', detail: '培训机构及升学站整理的汇总信息，仅作线索参考并明确标注，不替代官方原文。' },
    ],
    missingDefinitions: [
      { label: '暂无公开数据', meaning: '该年度有招生，但对应分项数据未在公开渠道披露。' },
      { label: '官方未公布', meaning: '经核查省厅或学校官方文件未发布该项字段。' },
      { label: '未找到可核验来源', meaning: '检索后未取得可核验原始文件，不代表该数据不存在。' },
      { label: '该年度未招生', meaning: '依据当年省教育厅招生院校名单确认该校未开展专升本招生。' },
    ],
    principles: [
      '招生计划数不等于实际录取人数；未公布录取数的年份不用计划数替代。',
      '2026 年仍为独立学院的院校独立标注为「独立学院」，不与母体高校或已转设民办混淆。',
      '停招院校的“停止普通专升本招生”不等于学校停办或停止普通本科招生。',
      '主站计划/报录比主表数字保持原口径不变；若新档案采集到更多实录/补录/学分制明细，在档案页并列说明。',
    ],
    stats: summary,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'methodology.json'), JSON.stringify(methodology, null, 2), 'utf8');

  console.log('Imported & merged school profiles:', JSON.stringify(summary, null, 2));
}

main();
