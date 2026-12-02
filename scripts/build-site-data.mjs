// 将 content/data 标准化层构建为站点静态 JSON（public/data/），完整保留报录比、补录、单科线、变迁与 2027 研判。
// 用法：node scripts/build-site-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pinyin } from 'pinyin-pro';

/** 生成用于前端毫秒级拼音/简拼检索的无音调全拼与首字母缩写。 */
function buildPinyinFields(text) {
  const clean = String(text ?? '').trim();
  if (!clean) return { py: '', pyInit: '' };
  const py = pinyin(clean, { toneType: 'none', type: 'array', nonZh: 'consecutive' })
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const pyInit = pinyin(clean, { pattern: 'first', toneType: 'none', type: 'array', nonZh: 'consecutive' })
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return { py, pyInit };
}

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'content/data');
const OUT = path.join(ROOT, 'public/data');
const BADGE_MANIFEST = path.join(ROOT, 'public/badges/manifest.json');

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));
const readJsonOpt = (file, fallback) => {
  const full = path.join(DATA, file);
  return fs.existsSync(full) ? JSON.parse(fs.readFileSync(full, 'utf8')) : fallback;
};
const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });

const cleanText = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return !s || /^(未公布|未采集|暂无|-|—|无)$/.test(s) ? null : s;
};

/** 清洗教材与科目中的双书名号（如《《C程序设计》（第五版）》→《C程序设计》（第五版））。 */
const cleanBookText = (v) => {
  const s = cleanText(v);
  if (!s) return null;
  return s
    .replace(/《《([^》]+)》([^《》]*)》/g, '《$1》$2')
    .replace(/《《/g, '《')
    .replace(/》》/g, '》')
    .trim();
};

/** 补全原始数据缺失的专业国标代码（同名本科专业跨校/跨年标准国标代码回填 + 兜底映射）并统一后缀字母大写。 */
const FALLBACK_MAJOR_CODE = {
  养老服务管理: '120414T',
};
const inferredCodeByMajor = new Map();
const normalizeRawCode = (code) => {
  const raw = cleanText(code);
  return raw ? raw.replace(/([a-z])/g, (m) => m.toUpperCase()) : null;
};
const normalizeMajorCode = (code, majorName) =>
  normalizeRawCode(code) ?? inferredCodeByMajor.get(majorName) ?? FALLBACK_MAJOR_CODE[majorName] ?? null;

function parseNum(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim();
  if (!s || /^(未公布|未采集|无|—|-)$/.test(s)) return null;
  // 处理 "21.72%（原值0.2172）" 这类带括号原值的百分比
  const head = s.split(/[（(]/)[0].trim();
  const matches = head.match(/-?\d[\d,]*(?:\.\d+)?/g);
  if (!matches || matches.length !== 1) return null;
  const n = Number(matches[0].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(6, '0');
}

const usedIds = new Map();
function stableId(prefix, key) {
  const base = `${prefix}_${fnv1a(key)}`;
  let id = base;
  let i = 1;
  while (usedIds.has(id) && usedIds.get(id) !== key) id = `${base}${i++}`;
  usedIds.set(id, key);
  return id;
}

const DISCIPLINES = {
  '01': '哲学', '02': '经济学', '03': '法学', '04': '教育学', '05': '文学', '06': '历史学',
  '07': '理学', '08': '工学', '09': '农学', '10': '医学', '11': '军事学', '12': '管理学',
  '13': '艺术学', '14': '交叉学科',
};
function majorCategory(code) {
  if (!code) return null;
  const parts = String(code).split('/').map((s) => s.trim()).filter(Boolean);
  const cats = parts.map((p) => DISCIPLINES[(p.length === 5 ? `0${p}` : p).slice(0, 2)]).filter(Boolean);
  return cats.length ? cats[0] : null;
}

function cleanCourseShort(raw) {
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

const badgeManifest = fs.existsSync(BADGE_MANIFEST)
  ? JSON.parse(fs.readFileSync(BADGE_MANIFEST, 'utf8'))
  : {};

const transitionsRaw = readJson('transitions.json');
const aliasMap = new Map();
for (const t of transitionsRaw) {
  const m = String(t.school ?? '').match(/^(.+?)（原(.+?)）$/);
  if (m && m[1].trim() && m[2].trim() && m[1].trim() !== m[2].trim()) {
    aliasMap.set(m[2].trim(), m[1].trim());
  }
}
function canonicalSchool(name) {
  let cur = String(name ?? '').replace(/（原.+?）$/, '').trim();
  for (let i = 0; i < 10 && aliasMap.has(cur); i++) cur = aliasMap.get(cur);
  return cur;
}

const meta = readJson('meta.json');
const annualRaw = readJson('annual.json');
const schoolsRaw = readJson('schools.json');
const policiesRaw = readJsonOpt('policies.json', []);
const majorApplicantsMap = readJsonOpt('major-applicants.json', {});
const scores2026Raw = readJsonOpt('scores-2026.json', []);
const plansRaw = meta.majorYears.flatMap((y) => readJson(`majors/${y}.json`));
const examsRaw = meta.examYears.flatMap((y) => readJson(`exams/${y}.json`));

// 统计每个本科专业的标准国标代码（按出现频次最高者回填同年/他校未标注代码的同名专业）
{
  const freqByMajor = new Map();
  for (const r of plansRaw) {
    const mName = String(r.major ?? '').trim();
    const c = normalizeRawCode(r.code);
    if (!mName || !c) continue;
    let m = freqByMajor.get(mName);
    if (!m) {
      m = new Map();
      freqByMajor.set(mName, m);
    }
    m.set(c, (m.get(c) ?? 0) + 1);
  }
  for (const [mName, counts] of freqByMajor.entries()) {
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    if (best) inferredCodeByMajor.set(mName, best[0]);
  }
}

const normMatchKey = (s) =>
  String(s ?? '')
    .replace(/[（()）\s\u3000]/g, '')
    .replace(/（原.+?）$/, '')
    .toLowerCase();

const policyByYear = new Map(policiesRaw.map((p) => [Number(p.year), p]));

const schoolNames = [...new Set([
  ...schoolsRaw.map((r) => canonicalSchool(r.school)),
  ...plansRaw.map((r) => canonicalSchool(r.school)),
  ...examsRaw.map((r) => canonicalSchool(r.school)),
])].sort((a, b) => a.localeCompare(b, 'zh-CN'));
const schoolIdByName = new Map(schoolNames.map((n) => [n, stableId('sch', n)]));

const majorNames = [...new Set(plansRaw.map((r) => String(r.major ?? '').trim()).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'zh-CN'));
const majorIdByName = new Map(majorNames.map((n) => [n, stableId('maj', n)]));

// 解析院校备注中的分项计划（如 "普通570+专项167+技能23+退役40=800人"）
function parseSchoolNoteTracks(note) {
  if (!note) return {};
  const pick = (re) => {
    const m = String(note).match(re);
    return m ? Number(m[1]) : null;
  };
  return {
    regular: pick(/普通(?:考生)?\s*(\d+)/),
    special: pick(/专项(?:计划)?\s*(\d+)/),
    veteran: pick(/退役(?:士兵)?\s*(\d+)/),
    skill: pick(/技能(?:免试)?\s*(\d+)/),
    applicantsRegular: pick(/普通考生报名\s*(\d+)/),
    applicantsVeteran: pick(/退役士兵报名\s*(\d+)/),
  };
}

const schoolYearInfo = new Map();
for (const r of schoolsRaw) {
  const canonical = canonicalSchool(r.school);
  const id = schoolIdByName.get(canonical);
  schoolYearInfo.set(`${r.year}|${id}`, {
    type: cleanText(r.type),
    location: cleanText(r.location),
    authority: cleanText(r.authority),
    majorsCount: parseNum(r.majorsCount),
    planNum: parseNum(r.plan),
    applicantsNum: parseNum(r.applicants),
    admittedNum: parseNum(r.admitted),
    admitRateNum: parseNum(r.admitRate),
    line: cleanText(r.line),
    tuition: cleanText(r.tuition),
    note: cleanText(r.note),
    rawName: String(r.school ?? '').trim(),
  });
}

// 考试科目索引（按 year|schoolId|major）
const examByKey = new Map();
for (const e of examsRaw) {
  const sid = schoolIdByName.get(canonicalSchool(e.school));
  const major = String(e.major ?? '').trim();
  if (!sid || !major) continue;
  examByKey.set(`${Number(e.year)}|${sid}|${major}`, {
    publicCourse: cleanText(e.publicCourse),
    course1: cleanText(e.course1),
    course2: cleanText(e.course2),
    books: cleanText(e.books),
    totalScoreNum: parseNum(e.totalScore),
    questionLimit: cleanText(e.questionLimit),
    line: cleanText(e.line),
  });
}

// 2026 分数线与单科控制线索引（按 year|normSchool|normMajor）
const scoreByKey = new Map();
const scoresBySchoolId = new Map();
for (const s of scores2026Raw) {
  const year = Number(s.year) || 2026;
  const school = canonicalSchool(s.school);
  const schoolId = schoolIdByName.get(school) ?? null;
  const major = String(s.major ?? '').trim();
  if (!school || !major) continue;
  const rec = {
    year,
    school,
    schoolId,
    major,
    totalScore: typeof s.totalScore === 'number' && Number.isFinite(s.totalScore) ? s.totalScore : null,
    regularMinScore: typeof s.regularMinScore === 'number' && Number.isFinite(s.regularMinScore) ? s.regularMinScore : null,
    regularMinEnglish: typeof s.regularMinEnglish === 'number' && Number.isFinite(s.regularMinEnglish) ? s.regularMinEnglish : null,
    regularMinMajorCourse: typeof s.regularMinMajorCourse === 'number' && Number.isFinite(s.regularMinMajorCourse) ? s.regularMinMajorCourse : null,
    regularAdmitted: typeof s.regularAdmitted === 'number' && Number.isFinite(s.regularAdmitted) ? s.regularAdmitted : null,
    specialMinScore: typeof s.specialMinScore === 'number' && Number.isFinite(s.specialMinScore) ? s.specialMinScore : null,
    specialAdmitted: typeof s.specialAdmitted === 'number' && Number.isFinite(s.specialAdmitted) ? s.specialAdmitted : null,
    veteranMinScore: typeof s.veteranMinScore === 'number' && Number.isFinite(s.veteranMinScore) ? s.veteranMinScore : null,
    suppMinScore: typeof s.suppMinScore === 'number' && Number.isFinite(s.suppMinScore) ? s.suppMinScore : null,
    singleCourseLine: cleanText(s.singleCourseLine),
    sourceUrl: cleanText(s.sourceUrl),
    note: cleanText(s.note),
  };
  scoreByKey.set(`${year}|${normMatchKey(school)}|${normMatchKey(major)}`, rec);
  if (schoolId) {
    if (!scoresBySchoolId.has(schoolId)) scoresBySchoolId.set(schoolId, []);
    scoresBySchoolId.get(schoolId).push(rec);
  }
}

const generalizeLine = (line) => {
  const cleaned = String(line).replace(/大学英语/g, '英语').trim();
  const parts = cleaned.split(/[，,；;]/).map((p) => p.trim()).filter(Boolean);
  const engParts = [];
  const profThresholds = [];
  let volumeNote = '';
  for (const part of parts) {
    const volMatch = part.match(/[（(]([^）)]*分卷[^）)]*)[）)]/);
    if (volMatch && !volumeNote) volumeNote = volMatch[1];
    const core = part.replace(/[（(][^）)]*[）)]/g, '').trim();
    if (/^英语/.test(core)) {
      engParts.push(core);
    } else {
      const m = core.match(/≥\s*(\d+(?:\.\d+)?)/);
      if (m) profThresholds.push(Number(m[1]));
    }
  }
  if (engParts.length && profThresholds.length) {
    const minP = Math.min(...profThresholds);
    const maxP = Math.max(...profThresholds);
    const profText =
      profThresholds.length >= 2 && minP === maxP
        ? `专业课各≥${minP}`
        : minP === maxP
          ? `专业课≥${minP}`
          : `专业课≥${minP}—${maxP}`;
    return `${engParts[0]}，${profText}${volumeNote ? `（${volumeNote}）` : ''}`;
  }
  return cleaned;
};

// 对 2026 年全校采用统一单科控制线规则的院校，提取校级统一控线以补齐 scores-2026.json 未逐条列出的同校在招专业
const uniformSchoolScore2026 = new Map();
for (const [sid, list] of scoresBySchoolId.entries()) {
  const genLines = [...new Set(list.map((s) => s.singleCourseLine).filter(Boolean).map(generalizeLine))];
  const coreLines = [...new Set(genLines.map((l) => l.replace(/[（(][^）)]*[）)]/g, '').trim()))];
  const totals = [...new Set(list.map((s) => s.totalScore).filter((n) => typeof n === 'number'))];
  if (coreLines.length === 1 && genLines.length > 0) {
    // 优先选用附带卷面分值说明的泛化控线（如「英语≥30，专业课≥45（150分卷）」）
    const bestLine = [...genLines].sort((a, b) => b.length - a.length)[0];
    uniformSchoolScore2026.set(sid, {
      singleCourseLine: bestLine,
      totalScore: totals.length === 1 ? totals[0] : null,
      sourceUrl: list.find((s) => s.sourceUrl)?.sourceUrl ?? null,
    });
  }
}
const isPlaceholderExamLine = (line) =>
  !line || /^正式录取前公布单科最低录取控制线|^普通考生总分=英语100分\+专业课/.test(String(line).trim());

// 合并同校同专业同年的计划拆行，完整挂载科目、教材、单科线、题型限制、报名/录取与备注
const addNum = (a, b) => {
  const ha = typeof a === 'number';
  const hb = typeof b === 'number';
  return !ha && !hb ? null : (ha ? a : 0) + (hb ? b : 0);
};
const mergedPlanMap = new Map();
for (const r of plansRaw) {
  const year = Number(r.year);
  const school = canonicalSchool(r.school);
  const schoolId = schoolIdByName.get(school);
  const major = String(r.major ?? '').trim();
  const majorId = majorIdByName.get(major);
  if (!schoolId || !majorId) continue;

  const sy = schoolYearInfo.get(`${year}|${schoolId}`);
  const key = `${year}|${schoolId}|${majorId}`;
  const prev = mergedPlanMap.get(key);
  const total = parseNum(r.planTotal);
  const reg = parseNum(r.planRegular);
  const spec = parseNum(r.planSpecial);
  const vet = parseNum(r.planVeteran);
  const skill = parseNum(r.planSkill);
  const tuitionNum = parseNum(r.tuition);
  const rawApplicants = parseNum(r.applicants);
  const lookupApplicants = majorApplicantsMap[`${year}|${normMatchKey(school)}|${normMatchKey(major)}`] ?? null;
  const applicantsNum = rawApplicants ?? lookupApplicants;
  const applicantsSource = rawApplicants != null
    ? (/官方|简章|省厅|教育厅|院校/.test(String(r.sourceType ?? '')) ? 'official' : 'third_party')
    : lookupApplicants != null
      ? 'third_party'
      : null;
  const sc = scoreByKey.get(`${year}|${normMatchKey(school)}|${normMatchKey(major)}`) ?? null;
  const uniSc = !sc && year === 2026 ? (uniformSchoolScore2026.get(schoolId) ?? null) : null;
  const admittedNum = parseNum(r.admitted) ?? sc?.regularAdmitted ?? null;
  const minScoreNum = parseNum(r.minScore) ?? sc?.regularMinScore ?? null;

  if (!prev) {
    const ex = examByKey.get(`${year}|${schoolId}|${major}`);
    const badgeFile = badgeManifest[schoolId] ?? null;
    const normCode = normalizeMajorCode(r.code, major);
    const resolvedExamLine =
      sc?.singleCourseLine ??
      (uniSc && isPlaceholderExamLine(ex?.line) ? uniSc.singleCourseLine : (ex?.line ?? null));
    mergedPlanMap.set(key, {
      year,
      school,
      schoolId,
      schoolBadge: badgeFile ? `/badges/${badgeFile}` : null,
      type: cleanText(r.type) ?? sy?.type ?? null,
      location: sy?.location ?? null,
      major,
      majorId,
      code: normCode,
      majorCategory: majorCategory(normCode),
      planTotalNum: total,
      planRegularNum: reg,
      planSpecialNum: spec,
      planVeteranNum: vet,
      planSkillNum: skill,
      applicantsNum,
      applicantsSource,
      admittedNum,
      specialAdmittedNum: sc?.specialAdmitted ?? null,
      minScoreNum,
      minEnglishNum: sc?.regularMinEnglish ?? null,
      minMajorCourseNum: sc?.regularMinMajorCourse ?? null,
      specialMinScoreNum: sc?.specialMinScore ?? null,
      veteranMinScoreNum: sc?.veteranMinScore ?? null,
      suppMinScoreNum: sc?.suppMinScore ?? null,
      tuition: cleanText(r.tuition),
      tuitionNum,
      scope: cleanText(r.scope),
      sourceType: cleanText(r.sourceType),
      sourceUrl: cleanText(r.sourceUrl),
      note: cleanText(r.note),
      examPublicCourse: ex?.publicCourse ?? null,
      examCourse1: cleanBookText(ex?.course1),
      examCourse2: cleanBookText(ex?.course2),
      examBooks: cleanBookText(ex?.books) ?? cleanBookText(r.books),
      examTotalScoreNum: ex?.totalScoreNum ?? sc?.totalScore ?? uniSc?.totalScore ?? null,
      examQuestionLimit: ex?.questionLimit ?? null,
      examLine: resolvedExamLine,
      scoreNote: sc?.note ?? null,
      scoreSourceUrl: sc?.sourceUrl ?? uniSc?.sourceUrl ?? null,
    });
  } else {
    prev.planTotalNum = addNum(prev.planTotalNum, total);
    prev.planRegularNum = addNum(prev.planRegularNum, reg);
    prev.planSpecialNum = addNum(prev.planSpecialNum, spec);
    prev.planVeteranNum = addNum(prev.planVeteranNum, vet);
    prev.planSkillNum = addNum(prev.planSkillNum, skill);
    if (prev.applicantsNum == null && applicantsNum != null) {
      prev.applicantsNum = applicantsNum;
      prev.applicantsSource = applicantsSource;
    }
    if (prev.admittedNum == null && admittedNum != null) prev.admittedNum = admittedNum;
    if (prev.minScoreNum == null && minScoreNum != null) prev.minScoreNum = minScoreNum;
    if (prev.specialAdmittedNum == null && sc?.specialAdmitted != null) prev.specialAdmittedNum = sc.specialAdmitted;
    if (prev.minEnglishNum == null && sc?.regularMinEnglish != null) prev.minEnglishNum = sc.regularMinEnglish;
    if (prev.minMajorCourseNum == null && sc?.regularMinMajorCourse != null) prev.minMajorCourseNum = sc.regularMinMajorCourse;
    if (prev.specialMinScoreNum == null && sc?.specialMinScore != null) prev.specialMinScoreNum = sc.specialMinScore;
    if (prev.veteranMinScoreNum == null && sc?.veteranMinScore != null) prev.veteranMinScoreNum = sc.veteranMinScore;
    if (prev.suppMinScoreNum == null && sc?.suppMinScore != null) prev.suppMinScoreNum = sc.suppMinScore;
    if (prev.examTotalScoreNum == null && sc?.totalScore != null) prev.examTotalScoreNum = sc.totalScore;
    if (!prev.examLine && sc?.singleCourseLine) prev.examLine = sc.singleCourseLine;
    if (!prev.scoreNote && sc?.note) prev.scoreNote = sc.note;
    if (!prev.scoreSourceUrl && sc?.sourceUrl) prev.scoreSourceUrl = sc.sourceUrl;
    if (!prev.scope) prev.scope = cleanText(r.scope);
    if (!prev.sourceUrl) prev.sourceUrl = cleanText(r.sourceUrl);
    if (!prev.note) prev.note = cleanText(r.note);
    if (prev.tuitionNum == null && tuitionNum != null) {
      prev.tuitionNum = tuitionNum;
      prev.tuition = cleanText(r.tuition);
    }
  }
}
const allPlans = [...mergedPlanMap.values()];

// 为每一条「院校 × 专业」构建完整历年人数与科目序列（2016—2026 计划 / 普通 / 报名 / 录取 / 最低分 / 科目稳定性）
const extractBookTitles = (raw) => {
  if (!raw) return [];
  const hits = [...String(raw).matchAll(/《([^》]+)》/g)]
    .map((m) => m[1].replace(/[（(][^）)]*[）)]/g, '').replace(/第[一二三四五六七八九十\d]+版/g, '').replace(/[\s\u3000·\-—]/g, '').toLowerCase())
    .filter((t) => t.length >= 2);
  return [...new Set(hits)];
};

const pairHistoryMap = new Map();
const pairExamHistoryMap = new Map();
for (const p of allPlans) {
  const k = `${p.schoolId}::${p.majorId}`;
  if (!pairHistoryMap.has(k)) pairHistoryMap.set(k, []);
  const entry = {
    year: p.year,
    total: p.planTotalNum,
    regular: p.planRegularNum,
  };
  if (p.applicantsNum != null) entry.applicants = p.applicantsNum;
  if (p.admittedNum != null) entry.admitted = p.admittedNum;
  if (p.minScoreNum != null) entry.minScore = p.minScoreNum;
  pairHistoryMap.get(k).push(entry);

  const courses = [cleanCourseShort(p.examCourse1), cleanCourseShort(p.examCourse2)].filter(Boolean);
  if (courses.length > 0) {
    if (!pairExamHistoryMap.has(k)) pairExamHistoryMap.set(k, []);
    pairExamHistoryMap.get(k).push({
      year: p.year,
      courses,
      courseKey: [...courses].sort((a, b) => a.localeCompare(b, 'zh-CN')).join('|'),
      bookTitles: extractBookTitles(p.examBooks),
    });
  }
}
for (const arr of pairHistoryMap.values()) {
  arr.sort((a, b) => a.year - b.year);
}
for (const arr of pairExamHistoryMap.values()) {
  arr.sort((a, b) => a.year - b.year);
}
for (const p of allPlans) {
  const sy = schoolYearInfo.get(`${p.year}|${p.schoolId}`);
  const noteTracks = parseSchoolNoteTracks(sy?.note);
  const pairKey = `${p.schoolId}::${p.majorId}`;
  p.history = pairHistoryMap.get(pairKey) ?? [];

  // 计算专业课/教材稳定性（基于截至当年的 2022—2026 考试科目记录）
  const examHist = (pairExamHistoryMap.get(pairKey) ?? []).filter((e) => e.year <= p.year);
  const curExam = examHist.find((e) => e.year === p.year) ?? null;
  const prevExams = examHist.filter((e) => e.year < p.year);
  if (curExam && prevExams.length > 0) {
    const prev = prevExams[prevExams.length - 1];
    if (curExam.courseKey !== prev.courseKey) {
      p.examStability = 'course_changed';
      p.examStabilityNote = `较 ${prev.year} 年更换专业课（原：${prev.courses.join(' + ')}）`;
    } else {
      let streak = 1;
      for (let i = prevExams.length - 1; i >= 0; i -= 1) {
        if (prevExams[i].courseKey === curExam.courseKey) streak += 1;
        else break;
      }
      const hasBookOverlap =
        curExam.bookTitles.length === 0 ||
        prev.bookTitles.length === 0 ||
        curExam.bookTitles.some((t) => prev.bookTitles.some((pt) => pt === t || pt.includes(t) || t.includes(pt)));
      if (!hasBookOverlap) {
        p.examStability = 'book_changed';
        p.examStabilityNote = `专业课连续 ${streak} 年一致，但 ${p.year} 年更换参考教材`;
      } else {
        p.examStability = 'stable';
        p.examStabilityNote = streak >= 3 ? `近 ${streak} 年专业课稳定` : `连续 ${streak} 年专业课一致`;
      }
    }
  } else if (curExam && p.history.length === 1 && p.year >= 2023) {
    p.examStability = 'new';
    p.examStabilityNote = `${p.year} 年新增招生，暂无往年科目对照`;
  } else {
    p.examStability = null;
    p.examStabilityNote = null;
  }

  // 计算本专业精确计划/报名比（优先使用普通计划÷普通报名，与全省公布口径完全对齐）
  const basePlan = p.planRegularNum ?? p.planTotalNum;
  if (basePlan != null && basePlan > 0 && p.applicantsNum != null && p.applicantsNum > 0) {
    p.planRatePct = Math.round((basePlan / p.applicantsNum) * 1000) / 10;
    p.applyRatio = Math.round((p.applicantsNum / basePlan) * 100) / 100;
  } else {
    p.planRatePct = null;
    p.applyRatio = null;
  }
  // 附带同年校级计划/报名比作为补充参考
  if (noteTracks.regular != null && noteTracks.applicantsRegular != null && noteTracks.applicantsRegular > 0) {
    p.schoolPlanRate = Math.round((noteTracks.regular / noteTracks.applicantsRegular) * 1000) / 10;
  } else if (sy?.planNum != null && sy?.applicantsNum != null && sy.applicantsNum > 0) {
    p.schoolPlanRate = Math.round((sy.planNum / sy.applicantsNum) * 1000) / 10;
  } else {
    p.schoolPlanRate = null;
  }
}

// 整理院校变迁并绑定 schoolId
const transitions = transitionsRaw
  .map((t, idx) => {
    const canon = canonicalSchool(t.school);
    const schoolId = schoolIdByName.get(canon) ?? null;
    const badgeFile = schoolId ? (badgeManifest[schoolId] ?? null) : null;
    return {
      id: `tr_${idx + 1}`,
      school: canon,
      rawSchool: String(t.school ?? '').trim(),
      schoolId,
      schoolBadge: badgeFile ? `/badges/${badgeFile}` : null,
      year: Number(t.year) || null,
      event: cleanText(t.event) ?? '其他',
      detail: cleanText(t.detail) ?? '',
    };
  })
  .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.school.localeCompare(b.school, 'zh-CN'));

const transitionsBySchool = new Map();
for (const tr of transitions) {
  if (!tr.schoolId) continue;
  if (!transitionsBySchool.has(tr.schoolId)) transitionsBySchool.set(tr.schoolId, []);
  transitionsBySchool.get(tr.schoolId).push({ year: tr.year, event: tr.event, detail: tr.detail });
}

// 聚合院校实体（完整保留历年计划、报名、录取率、分项计划、学费区间与变迁）
const schoolAgg = new Map();
for (const name of schoolNames) {
  const id = schoolIdByName.get(name);
  const badgeFile = badgeManifest[id] ?? null;
  schoolAgg.set(id, {
    id,
    name,
    badge: badgeFile ? `/badges/${badgeFile}` : null,
    aliases: new Set(),
    years: new Set(),
    majors: new Set(),
    latestMajors: new Set(),
    type: null,
    location: null,
    authority: null,
    planByYear: {},
    applicantsByYear: {},
    admitRateByYear: {},
    planTotal: 0,
    tuitionsLatest: [],
    latestTracksFromPlans: { regular: 0, special: 0, veteran: 0, skill: 0 },
  });
}

for (const r of schoolsRaw) {
  const canonical = canonicalSchool(r.school);
  const id = schoolIdByName.get(canonical);
  const e = schoolAgg.get(id);
  if (!e) continue;
  const raw = String(r.school ?? '').trim();
  if (raw && raw !== canonical) e.aliases.add(raw);
  const y = Number(r.year);
  e.years.add(y);
  if (cleanText(r.type)) e.type = cleanText(r.type);
  if (cleanText(r.location)) e.location = cleanText(r.location);
  if (cleanText(r.authority)) e.authority = cleanText(r.authority);
  const p = parseNum(r.plan);
  if (p !== null) {
    e.planTotal += p;
    e.planByYear[y] = (e.planByYear[y] ?? 0) + p;
  }
  const app = parseNum(r.applicants);
  if (app !== null) e.applicantsByYear[y] = app;
  const rate = parseNum(r.admitRate);
  if (rate !== null) e.admitRateByYear[y] = rate;
}

for (const p of allPlans) {
  const e = schoolAgg.get(p.schoolId);
  if (!e) continue;
  e.years.add(p.year);
  e.majors.add(p.major);
  if (!e.type && p.type) e.type = p.type;
  if (!e.location && p.location) e.location = p.location;
  if (e.planByYear[p.year] == null && p.planTotalNum != null) {
    e.planByYear[p.year] = (e.planByYear[p.year] ?? 0) + p.planTotalNum;
  }
}

const schools = [...schoolAgg.values()].map((e) => {
  const years = [...e.years].sort((a, b) => a - b);
  const lastYear = years[years.length - 1] ?? null;
  const isActive2026 = lastYear === 2026;
  const syLatest = lastYear ? schoolYearInfo.get(`${lastYear}|${e.id}`) : null;
  const latestPlans = lastYear ? allPlans.filter((p) => p.schoolId === e.id && p.year === lastYear) : [];

  const tuitions = latestPlans.map((p) => p.tuitionNum).filter((n) => typeof n === 'number' && n > 0);
  const tuitionRange = tuitions.length ? [Math.min(...tuitions), Math.max(...tuitions)] : null;

  const noteTracks = parseSchoolNoteTracks(syLatest?.note);
  const sumField = (k) => {
    const vals = latestPlans.map((p) => p[k]).filter((n) => typeof n === 'number');
    return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
  };

  const latestPlan = lastYear ? (e.planByYear[lastYear] ?? null) : null;
  const latestApplicants = lastYear ? (e.applicantsByYear[lastYear] ?? null) : null;
  const latestPlanRegular = noteTracks.regular ?? sumField('planRegularNum');
  const latestPlanSpecial = noteTracks.special ?? sumField('planSpecialNum');
  const latestPlanVeteran = noteTracks.veteran ?? sumField('planVeteranNum');
  const latestPlanSkill = noteTracks.skill ?? sumField('planSkillNum');

  // 2026 校级计划/报名比（优先使用口径一致的普通考生计划/普通考生报名，次选全口径计划/报名）
  let latestPlanRate = null;
  let latestApplyRatio = null;
  if (noteTracks.regular != null && noteTracks.applicantsRegular != null && noteTracks.applicantsRegular > 0) {
    latestPlanRate = Math.round((noteTracks.regular / noteTracks.applicantsRegular) * 1000) / 10;
    latestApplyRatio = Math.round((noteTracks.applicantsRegular / Math.max(1, noteTracks.regular)) * 100) / 100;
  } else if (latestPlan != null && latestApplicants != null && latestApplicants > 0) {
    latestPlanRate = Math.round((latestPlan / latestApplicants) * 1000) / 10;
    latestApplyRatio = Math.round((latestApplicants / Math.max(1, latestPlan)) * 100) / 100;
  }

  const schoolScoreList = scoresBySchoolId.get(e.id) ?? [];
  const schoolMinScores = schoolScoreList.map((s) => s.regularMinScore).filter((n) => typeof n === 'number');
  const scoreMinRange2026 = schoolMinScores.length ? [Math.min(...schoolMinScores), Math.max(...schoolMinScores)] : null;
  const uniqueScoreLines = [...new Set(schoolScoreList.map((s) => s.singleCourseLine).filter(Boolean))];
  let scoreLine2026 = null;
  if (uniqueScoreLines.length === 1) {
    scoreLine2026 = uniqueScoreLines[0];
  } else if (uniqueScoreLines.length > 1) {
    const genSet = [...new Set(uniqueScoreLines.map(generalizeLine))];
    if (genSet.length === 1) {
      scoreLine2026 = `${genSet[0]}（按各专业科目划定）`;
    } else {
      const engNums = uniqueScoreLines
        .map((l) => l.match(/英语\s*≥\s*(\d+(?:\.\d+)?)/)?.[1])
        .filter(Boolean)
        .map(Number);
      const profNums = uniqueScoreLines.flatMap((l) =>
        l
          .split(/[，,；;]/)
          .filter((seg) => !/英语/.test(seg))
          .map((seg) => seg.match(/≥\s*(\d+(?:\.\d+)?)/)?.[1])
          .filter(Boolean)
          .map(Number),
      );
      const engLabel = engNums.length
        ? (Math.min(...engNums) === Math.max(...engNums) ? `英语≥${Math.min(...engNums)}` : `英语≥${Math.min(...engNums)}—${Math.max(...engNums)}`)
        : '英语≥30';
      const profLabel = profNums.length
        ? (Math.min(...profNums) === Math.max(...profNums)
            ? `专业课≥${Math.min(...profNums)}`
            : `专业课≥${Math.min(...profNums)}—${Math.max(...profNums)}（按卷面分值划定）`)
        : '专业课按卷面30%划定';
      scoreLine2026 = `${engLabel}，${profLabel}（各专业详见明细）`;
    }
  }
  const scoreSourceUrl2026 = schoolScoreList.find((s) => s.sourceUrl)?.sourceUrl ?? null;
  const scoreNote2026 = schoolScoreList.find((s) => s.note)?.note ?? null;

  // 预计算最近一年的扩缩招、新开、停招与科目变动异动摘要（对比上一在招年份）
  const prevYear = years.length >= 2 ? years[years.length - 2] : null;
  const prevYearPlans = prevYear ? allPlans.filter((p) => p.schoolId === e.id && p.year === prevYear) : [];
  let latestChanges = null;
  if (lastYear && prevYear && prevYear === lastYear - 1) {
    const prevPlanTotal = e.planByYear[prevYear] ?? null;
    const planDelta = latestPlan != null && prevPlanTotal != null ? latestPlan - prevPlanTotal : null;
    const planDeltaPct =
      planDelta != null && prevPlanTotal && prevPlanTotal > 0
        ? Math.round((planDelta / prevPlanTotal) * 1000) / 10
        : null;
    const prevByMajor = new Map(prevYearPlans.map((p) => [p.majorId, p]));
    const curByMajor = new Map(latestPlans.map((p) => [p.majorId, p]));
    let expandedMajors = 0;
    let shrunkMajors = 0;
    const addedMajors = [];
    const removedMajors = [];
    for (const cur of latestPlans) {
      const prev = prevByMajor.get(cur.majorId);
      if (!prev) {
        addedMajors.push(cur.major);
      } else {
        const curN = cur.planRegularNum ?? cur.planTotalNum;
        const prevN = prev.planRegularNum ?? prev.planTotalNum;
        if (curN != null && prevN != null) {
          if (curN > prevN) expandedMajors += 1;
          else if (curN < prevN) shrunkMajors += 1;
        }
      }
    }
    for (const prev of prevYearPlans) {
      if (!curByMajor.has(prev.majorId)) removedMajors.push(prev.major);
    }
    const examChangedMajors = latestPlans.filter(
      (p) => p.examStability === 'course_changed' || p.examStability === 'book_changed',
    ).length;
    latestChanges = {
      prevYear,
      planDelta,
      planDeltaPct,
      expandedMajors,
      shrunkMajors,
      addedMajors,
      removedMajors,
      examChangedMajors,
    };
  }

  const pyFields = buildPinyinFields(e.name);
  return {
    id: e.id,
    name: e.name,
    py: pyFields.py,
    pyInit: pyFields.pyInit,
    badge: e.badge,
    aliases: [...e.aliases].sort(),
    years,
    firstYear: years[0] ?? null,
    lastYear,
    isActive2026,
    type: e.type,
    location: e.location,
    authority: e.authority,
    majorCount: e.majors.size,
    latestMajorCount: syLatest?.majorsCount ?? latestPlans.length,
    planTotal: Math.round(e.planTotal),
    latestPlan,
    latestPlanRegular,
    latestPlanSpecial,
    latestPlanVeteran,
    latestPlanSkill,
    latestApplicants,
    latestApplicantsRegular: noteTracks.applicantsRegular ?? null,
    latestPlanRate,
    latestApplyRatio,
    admitRate2025: e.admitRateByYear[2025] ?? null,
    tuitionRange,
    latestTuitionText: syLatest?.tuition ?? null,
    latestLine: scoreLine2026 ?? syLatest?.line ?? null,
    scoreMinRange2026,
    scoreSourceUrl2026,
    scoreNote2026,
    latestChanges,
    latestNote: syLatest?.note ?? null,
    planByYear: e.planByYear,
    applicantsByYear: e.applicantsByYear,
    admitRateByYear: e.admitRateByYear,
    transitions: transitionsBySchool.get(e.id) ?? [],
    status: isActive2026 ? '2026在招' : (lastYear ? `已停招（最近${lastYear}年）` : '已停招'),
  };
});

// 聚合专业实体（新增 2026 公办/民办拆分、学费区间、高频考试科目）
const majorAgg = new Map();
for (const p of allPlans) {
  let e = majorAgg.get(p.majorId);
  if (!e) {
    e = {
      id: p.majorId,
      name: p.major,
      code: p.code,
      majorCategory: p.majorCategory,
      years: new Set(),
      schools: new Set(),
      planByYear: {},
      publicPlanByYear: {},
      privatePlanByYear: {},
      applicantsByYear: {},
      planTotal: 0,
    };
    majorAgg.set(p.majorId, e);
  }
  e.years.add(p.year);
  e.schools.add(p.schoolId);
  if (!e.code && p.code) e.code = p.code;
  if (!e.majorCategory && p.majorCategory) e.majorCategory = p.majorCategory;
  if (p.planTotalNum != null) {
    e.planTotal += p.planTotalNum;
    e.planByYear[p.year] = (e.planByYear[p.year] ?? 0) + p.planTotalNum;
    if (p.type === '公办') e.publicPlanByYear[p.year] = (e.publicPlanByYear[p.year] ?? 0) + p.planTotalNum;
    else e.privatePlanByYear[p.year] = (e.privatePlanByYear[p.year] ?? 0) + p.planTotalNum;
  }
  if (p.applicantsNum != null) {
    e.applicantsByYear[p.year] = (e.applicantsByYear[p.year] ?? 0) + p.applicantsNum;
  }
}

const majors = [...majorAgg.values()].map((e) => {
  const years = [...e.years].sort((a, b) => a - b);
  const lastYear = years[years.length - 1] ?? null;
  const isActive2026 = lastYear === 2026;
  const latestRows = lastYear ? allPlans.filter((p) => p.majorId === e.id && p.year === lastYear) : [];
  const pubRows = latestRows.filter((p) => p.type === '公办');
  const priRows = latestRows.filter((p) => p.type !== '公办');

  const sumPlan = (rows, k) => rows.reduce((s, r) => s + (typeof r[k] === 'number' ? r[k] : 0), 0);
  const tuitions = latestRows.map((p) => p.tuitionNum).filter((n) => typeof n === 'number' && n > 0);
  const tuitionRange = tuitions.length ? [Math.min(...tuitions), Math.max(...tuitions)] : null;

  const latestAppRows = latestRows.filter((p) => typeof p.applicantsNum === 'number' && p.applicantsNum > 0);
  const latestApplicants = latestAppRows.length ? sumPlan(latestAppRows, 'applicantsNum') : null;
  const latestAppBasePlan = latestAppRows.length
    ? latestAppRows.reduce((s, r) => s + (r.planRegularNum ?? r.planTotalNum ?? 0), 0)
    : null;
  const latestPlanRate =
    latestApplicants && latestAppBasePlan && latestAppBasePlan > 0
      ? Math.round((latestAppBasePlan / latestApplicants) * 1000) / 10
      : null;

  const courseFreq = new Map();
  for (const r of latestRows) {
    for (const raw of [r.examCourse1, r.examCourse2]) {
      const c = cleanCourseShort(raw);
      if (c) courseFreq.set(c, (courseFreq.get(c) ?? 0) + 1);
    }
  }
  const topCourses = [...courseFreq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
    .slice(0, 3)
    .map(([name]) => name);

  const pyFields = buildPinyinFields(e.name);
  return {
    id: e.id,
    name: e.name,
    py: pyFields.py,
    pyInit: pyFields.pyInit,
    code: e.code,
    majorCategory: e.majorCategory,
    years,
    firstYear: years[0] ?? null,
    lastYear,
    isActive2026,
    yearCount: years.length,
    schoolCount: e.schools.size,
    latestSchoolCount: latestRows.length,
    latestPublicSchools: pubRows.length,
    latestPrivateSchools: priRows.length,
    planTotal: Math.round(e.planTotal),
    latestPlan: lastYear ? (e.planByYear[lastYear] ?? null) : null,
    latestPlanRegular: latestRows.length ? sumPlan(latestRows, 'planRegularNum') : null,
    latestPublicPlan: latestRows.length ? sumPlan(pubRows, 'planTotalNum') : null,
    latestPrivatePlan: latestRows.length ? sumPlan(priRows, 'planTotalNum') : null,
    latestApplicants,
    latestPlanRate,
    tuitionRange,
    topCourses,
    planByYear: e.planByYear,
    publicPlanByYear: e.publicPlanByYear,
    privatePlanByYear: e.privatePlanByYear,
    applicantsByYear: e.applicantsByYear,
  };
});

// 按年汇总公办/民办普通计划（与研究报告 G1 一致）
const publicRegularByYear = {};
const privateRegularByYear = {};
for (const p of allPlans) {
  const n = p.planRegularNum ?? p.planTotalNum ?? 0;
  if (p.type === '公办') publicRegularByYear[p.year] = (publicRegularByYear[p.year] ?? 0) + n;
  else privateRegularByYear[p.year] = (privateRegularByYear[p.year] ?? 0) + n;
}

const annual = annualRaw
  .map((r) => {
    const year = Number(r.year);
    const pol = policyByYear.get(year)?.policy ?? null;
    const planTotal = parseNum(r.planTotal);
    const applicantsTotal = parseNum(r.applicantsTotal);
    const pubReg = publicRegularByYear[year] ?? null;
    const priReg = privateRegularByYear[year] ?? null;
    const regSum = (pubReg ?? 0) + (priReg ?? 0);
    return {
      year,
      schoolsTotal: parseNum(r.schoolsTotal),
      publicSchools: parseNum(r.publicSchools),
      privateSchools: parseNum(r.privateSchools),
      planTotal,
      planRegular: parseNum(r.planRegular),
      planSpecial: parseNum(r.planSpecial),
      planVeteran: parseNum(r.planVeteran),
      planSkill: parseNum(r.planSkill),
      planRegularPublic: pubReg,
      planRegularPrivate: priReg,
      publicSharePct: regSum > 0 && pubReg != null ? Math.round((pubReg / regSum) * 1000) / 10 : null,
      applicantsTotal,
      applicantsRegular: parseNum(r.applicantsRegular),
      admittedTotal: parseNum(r.admittedTotal),
      admitRateOverall: parseNum(r.admitRateOverall),
      admitRatePublic: parseNum(r.admitRatePublic),
      admitRatePrivate: parseNum(r.admitRatePrivate),
      planApplicantRatio:
        planTotal != null && applicantsTotal != null && applicantsTotal > 0
          ? Math.round((planTotal / applicantsTotal) * 1000) / 10
          : null,
      suppPlan: parseNum(r.suppPlan),
      suppApplicants: parseNum(r.suppApplicants),
      suppRate: parseNum(r.suppRate),
      docTitle: cleanText(r.docTitle),
      docNumber: cleanText(r.docNumber),
      docDate: cleanText(r.docDate),
      docUrl: cleanText(r.docUrl),
      regTime: cleanText(r.regTime),
      examTime: cleanText(r.examTime),
      examSubjects: cleanText(r.examSubjects),
      volunteerRule: cleanText(r.volunteerRule),
      policy: pol
        ? {
            eligibility: cleanText(pol.eligibility),
            categories: cleanText(pol.categories),
            platform: cleanText(pol.registration?.platform),
            fee: cleanText(pol.registration?.fee),
            review: cleanText(pol.registration?.review),
            admission: cleanText(pol.admission),
            durationYears: cleanText(pol.duration_years),
            degree: cleanText(pol.degree),
            tuitionAid: cleanText(pol.tuition_aid),
          }
        : null,
    };
  })
  .sort((a, b) => a.year - b.year);

// 2027 备考洞察（基于研究报告 G3/G4/G5/G6 + 2026 实际数据动态汇总）
const CS_RE = /(计算机|软件工程|网络工程|物联网|数据科学与大数据|人工智能|信息安全|数字媒体技术|大数据管理与应用)/;
const csTrend = meta.majorYears.map((y) => {
  const rows = allPlans.filter((p) => p.year === y && CS_RE.test(p.major));
  const regAll = allPlans.filter((p) => p.year === y).reduce((s, r) => s + (r.planRegularNum ?? r.planTotalNum ?? 0), 0);
  const csReg = rows.reduce((s, r) => s + (r.planRegularNum ?? r.planTotalNum ?? 0), 0);
  return {
    year: y,
    rows: rows.length,
    schools: new Set(rows.map((r) => r.schoolId)).size,
    planRegular: csReg,
    sharePct: regAll > 0 ? Math.round((csReg / regAll) * 1000) / 10 : null,
  };
});

const topMajors2026 = majors
  .filter((m) => m.isActive2026 && (m.latestPlanRegular ?? 0) > 0)
  .sort((a, b) => (b.latestPlanRegular ?? 0) - (a.latestPlanRegular ?? 0))
  .slice(0, 10)
  .map((m) => ({
    id: m.id,
    name: m.name,
    majorCategory: m.majorCategory,
    planRegular: m.latestPlanRegular ?? 0,
    planTotal: m.latestPlan ?? 0,
    publicSchools: m.latestPublicSchools,
    privateSchools: m.latestPrivateSchools,
    publicPlan: m.latestPublicPlan ?? 0,
    privatePlan: m.latestPrivatePlan ?? 0,
  }));

const publishedMinScores2026 = allPlans
  .filter((p) => p.year === 2026 && p.minScoreNum != null)
  .sort((a, b) => (b.minScoreNum ?? 0) - (a.minScoreNum ?? 0) || a.major.localeCompare(b.major, 'zh-CN'))
  .map((p) => ({
    schoolId: p.schoolId,
    school: p.school,
    schoolBadge: p.schoolBadge,
    majorId: p.majorId,
    major: p.major,
    majorCategory: p.majorCategory,
    totalScore: p.examTotalScoreNum,
    minScore: p.minScoreNum,
    minEnglish: p.minEnglishNum,
    minMajorCourse: p.minMajorCourseNum,
    specialMinScore: p.specialMinScoreNum,
    veteranMinScore: p.veteranMinScoreNum,
    planRegular: p.planRegularNum,
    applicants: p.applicantsNum,
    planRatePct: p.planRatePct,
    singleCourseLine: p.examLine,
    sourceUrl: p.scoreSourceUrl,
  }));

const schoolLines2026 = schools
  .filter((s) => s.isActive2026)
  .map((s) => {
    const sRows = scoresBySchoolId.get(s.id) ?? [];
    const totals = [...new Set(sRows.map((x) => x.totalScore).filter((n) => typeof n === 'number'))].sort((a, b) => a - b);
    return {
      schoolId: s.id,
      school: s.name,
      badge: s.badge,
      type: s.type,
      location: s.location,
      totalScoreText: totals.length ? `${totals.join(' / ')} 分` : '未标注',
      singleCourseLine: s.latestLine ?? '英语≥30，专业课≥卷面30%',
      minScoreRange: s.scoreMinRange2026,
      sourceUrl: s.scoreSourceUrl2026,
    };
  })
  .sort((a, b) => {
    const aHas = a.minScoreRange ? 1 : 0;
    const bHas = b.minScoreRange ? 1 : 0;
    if (aHas !== bHas) return bHas - aHas;
    if ((a.type === '公办') !== (b.type === '公办')) return a.type === '公办' ? -1 : 1;
    return a.school.localeCompare(b.school, 'zh-CN');
  });

const insights = {
  timeline2027: [
    { step: '01', window: '1月下旬', title: '省教育厅发布工作通知', detail: '公布招生高校名单、报考资格、4类计划框架与考试日期（参照 2026-01-23 发布）' },
    { step: '02', window: '2月底', title: '退役士兵预报名 / 技能免试申请', detail: '符合退役士兵或技能大赛免试条件的考生提前完成资格预审与材料提交' },
    { step: '03', window: '3月中旬', title: '全省统一网报与资格审核', detail: '登录 zsb.e21.cn 填报 1 所高校 1 个专业，平台每日公示报考人数，未过审可更正 1 次' },
    { step: '04', window: '4月中旬', title: '全省统一考试（预计 4月17日）', detail: '上午 9:00—11:00 统考大学英语（100分），下午各校自命题专业课，全科无选择/判断题' },
    { step: '05', window: '5月上中旬', title: '查分、划单科线与拟录取公示', detail: '各校公布单科最低控制线（2026 省控英语≥30分、专业课≥卷面30%），拟录取公示 7 天' },
    { step: '06', window: '6月中旬', title: '未完成计划统一补录', detail: '首轮未录取考生可报 1 个补录专业，按英语成绩从高到低择优录取（2026 补录 4,925 人）' },
  ],
  policyNodes: [
    { year: 2020, direction: '放宽', title: '首次英语全省统考与大幅扩招', detail: '计划跃升至 35,590 人（2019 年的 2.9 倍），首次实行英语统考、补录与专项计划。' },
    { year: 2021, direction: '放宽', title: '院校数达 53 所历史峰值', detail: '总计划增至 41,370 人，公办普通计划达 16,034 人阶段高点（占 42.0%）。' },
    { year: 2022, direction: '调整', title: '退役士兵免文化课改综合考查', detail: '武汉体育学院停招；网报人数飙升至 9.75 万，计划/报名比降至 45.2% 谷底。' },
    { year: 2023, direction: '收紧', title: '网报人数 9.82 万创历史峰值', detail: '武汉纺织大学、武汉轻工大学停招；专项计划扩至防返贫监测对象。' },
    { year: 2024, direction: '收紧', title: '全科取消选择题与判断题', detail: '新增技能大赛免试通道；增加学信网学籍校验；湖北汽车工业学院科技学院停招。' },
    { year: 2025, direction: '收紧', title: '公办持续缩招、技能计划单列', detail: '公办普通计划降至 10,043 人；技能大赛免试计划单列 550 人且不调剂。' },
    { year: 2026, direction: '收紧', title: '首次实行单科最低控制线', detail: '英语 30 分、专业课卷面 30%（各校可上浮）；湖北警官学院停招，院校降至 48 所；补录计划暴增至 4,925 人。' },
  ],
  guidance2027: [
    {
      tag: '公办格局',
      title: '公办竞争仍是核心矛盾',
      body: '公办普通计划已由 2021 年 16,034 人降至 2026 年 8,704 人（-45.7%），占比仅 19.3%；2026 年公办普通计划/报名比约 32.4%，远严于总量口径。',
    },
    {
      tag: '总量走势',
      title: '总计划/报名比回升，但增量在民办',
      body: '网报人数由 2023 年 9.82 万连降三年至 2026 年 7.50 万（-23.6%），2026 全口径计划/报名比升至 69.4%；民办承担 80.7% 普通计划，需提前核对学费预算（约 1.5 万—2.8 万元/年）。',
    },
    {
      tag: '单科门槛',
      title: '英语与专业课“双过线”成硬约束',
      body: '2026 年首次要求录取前公布单科最低控制线（英语 30 分、专业课卷面 30%，各校可上浮），且全科禁设选择题、判断题，英语薄弱考生不可只押总分。',
    },
    {
      tag: '志愿机制',
      title: '单志愿规则下精准择校最关键',
      body: '湖北专升本首轮每生仅限报 1 所高校 1 个专业；网报期间平台每日公布各专业实时报名人数，提前锁定 2—3 所同考科目备选院校更从容。',
    },
    {
      tag: '补录机会',
      title: '补录按英语单科成绩择优录取',
      body: '2026 年普通考生补录计划达 4,925 人（民办占九成），补录只看英语统考成绩排序；即使首轮冲刺公办失利，高分英语仍能保留民办补录兜底机会。',
    },
    {
      tag: '免试专项',
      title: '专项、退役与技能免试通道已定型',
      body: '专项计划先于普通考生录取（未录可转普通）；退役士兵免文化课改综合考查；符合技能大赛免试获奖条件者单列计划直接免试，应优先核验资格。',
    },
  ],
  csTrend,
  topMajors2026,
  scores2026: {
    publishedMinScores: publishedMinScores2026,
    schoolLines: schoolLines2026,
  },
};

// 写入 public/data/
fs.rmSync(OUT, { recursive: true, force: true });
ensureDir(path.join(OUT, 'plans'));

const write = (rel, obj) => {
  const text = JSON.stringify(obj);
  fs.writeFileSync(path.join(OUT, rel), text, 'utf8');
  return text;
};

const rawVocCatalog = readJsonOpt('vocational-catalog.json', { source: '', count: 0, items: [] });
const vocationalCatalog = {
  ...rawVocCatalog,
  items: (rawVocCatalog.items ?? []).map((it) => ({
    ...it,
    ...buildPinyinFields(it.name),
  })),
};

const hash = crypto.createHash('sha256');
hash.update(write('schools.json', schools));
hash.update(write('majors.json', majors));
hash.update(write('annual.json', annual));
hash.update(write('transitions.json', transitions));
hash.update(write('insights.json', insights));
hash.update(write('vocational.json', vocationalCatalog));

for (const y of meta.majorYears) {
  const rows = allPlans.filter((p) => p.year === y);
  hash.update(write(`plans/${y}.json`, rows));
}

const version = hash.digest('hex').slice(0, 10);
fs.writeFileSync(
  path.join(ROOT, 'lib/zsb/data-version.ts'),
  `// 由 scripts/build-site-data.mjs 自动生成，请勿手改。\nexport const BUILD_DATA_VERSION = '${version}';\n`,
  'utf8',
);
write('manifest.json', {
  version,
  generatedAt: meta.generatedAt ?? null,
  years: meta.majorYears,
  counts: {
    schools: schools.length,
    activeSchools2026: schools.filter((s) => s.isActive2026).length,
    majors: majors.length,
    plans: allPlans.length,
    annual: annual.length,
    transitions: transitions.length,
  },
});

// 生成 AI 搜索 / GEO 标准索引文件 public/llms.txt，数据与站点构建严格同源。
const rawSiteOrigin = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
  'https://cot.wiki'
).trim();
const siteOrigin = (/^https?:\/\//i.test(rawSiteOrigin) ? rawSiteOrigin : `https://${rawSiteOrigin}`).replace(/\/+$/, '');
const rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const basePath = rawBasePath && rawBasePath !== '/' ? `/${rawBasePath.replace(/^\/+|\/+$/g, '')}` : '';
const pageUrl = (p) => `${siteOrigin}${basePath}${p}`;

const latestAnnual = annual[annual.length - 1] ?? null;
const activePublicSchools = schools
  .filter((s) => s.isActive2026 && s.type === '公办')
  .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0));
const activePrivateSchools = schools
  .filter((s) => s.isActive2026 && s.type !== '公办')
  .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0));
const topActiveMajors = majors
  .filter((m) => m.isActive2026)
  .sort((a, b) => (b.latestPlan ?? 0) - (a.latestPlan ?? 0))
  .slice(0, 30);

const llmsLines = [
  '# 2027 湖北专升本招考实录',
  '',
  `> 湖北省普通专升本一站式公益招考查询与分析平台（${pageUrl('/')}），整理自湖北省教育厅及各招生高校公开简章与公示名单，收录 2016—2026 年共 ${schools.length} 所历年院校（2026 在招 ${activePublicSchools.length + activePrivateSchools.length} 所：公办 ${activePublicSchools.length} 所、民办 ${activePrivateSchools.length} 所）、${majors.length} 个本科专业、${vocationalCatalog.items.length} 个教育部高职专科目录及历年招生计划、网报人数、计划报名比、考试科目、参考教材与分数线。`,
  '',
  '## 核心页面与功能',
  `- [首页概览](${pageUrl('/')}): 2027 备考倒计时、湖北省 17 地市高校分布地图、2026 全省核心数据概览与高频专科直达。`,
  `- [按专科查可报专业](${pageUrl('/eligible/')}): 按教育部 2021 高职专科目录匹配「明确可报」「所属大类覆盖」「不限专业」三类计划，支持筛选学费、英语权重、同考科目与参考教材。`,
  `- [择校分析与备选梯度](${pageUrl('/analysis/')}): 针对湖北「1 校 1 专业」单志愿与双单科 30% 控制线规则，生成赛道公办占比基准、同考专业课备选池、扩缩招与改纲预警。`,
  `- [湖北专升本院校库](${pageUrl('/schools/')}): 全部 ${schools.length} 所历年招生高校完整档案（含 2026 在招 ${activePublicSchools.length + activePrivateSchools.length} 所及历年停招院校）。`,
  `- [本科招生专业库](${pageUrl('/majors/')}): ${majors.length} 个本科专业按学科门类索引，对比公办/民办校数与高频专业课。`,
  `- [历年趋势与 2027 政策参考](${pageUrl('/trends/')}): 2016—2026 招生人数/报录比/补录走势、2026 全省 48 校单科控制线与湖北师范大学 15 专业最低录取分数线、39 条院校变迁记录与 11 年省教育厅文件档案。`,
  '',
  '## 2026 全省招考核心基准与 2027 研判',
  ...(latestAnnual
    ? [
        `- 2026 年全省共 ${latestAnnual.schoolsTotal} 所本科高校招生（公办 ${latestAnnual.publicSchools} 所、民办 ${latestAnnual.privateSchools} 所），总计划 ${latestAnnual.planTotal} 人，网报总人数 ${latestAnnual.applicantsTotal} 人。`,
        `- 2026 年公办普通计划占比 ${latestAnnual.publicSharePct}%，公办参考录取率 ${latestAnnual.admitRatePublic}%，民办参考录取率 ${latestAnnual.admitRatePrivate}%；普通考生补录计划 ${latestAnnual.suppPlan} 人（补录仅按英语单科成绩排序）。`,
      ]
    : []),
  ...insights.guidance2027.map((g) => `- **${g.title}（${g.tag}）**: ${g.body}`),
  '',
  `## 2026 在招公办本科高校（${activePublicSchools.length} 所）`,
  ...activePublicSchools.map((s) => {
    const metaParts = [
      s.location ? `城市：${s.location}` : null,
      s.latestMajorCount ? `招生专业 ${s.latestMajorCount} 个` : null,
      s.latestPlan != null ? `2026 计划 ${s.latestPlan} 人` : null,
      s.latestApplicants != null ? `网报 ${s.latestApplicants} 人` : null,
      s.latestPlanRate != null ? `计划报名比 ${s.latestPlanRate}%` : null,
      s.scoreMinRange2026 ? `最低录取分 ${s.scoreMinRange2026[0]}—${s.scoreMinRange2026[1]} 分` : null,
    ].filter(Boolean);
    return `- [${s.name}](${pageUrl(`/schools/${s.id}/`)}): ${metaParts.join('，')}`;
  }),
  '',
  `## 2026 在招民办本科高校（${activePrivateSchools.length} 所）`,
  ...activePrivateSchools.map((s) => {
    const metaParts = [
      s.location ? `城市：${s.location}` : null,
      s.latestPlan != null ? `2026 计划 ${s.latestPlan} 人` : null,
      s.latestPlanRate != null ? `计划报名比 ${s.latestPlanRate}%` : null,
    ].filter(Boolean);
    return `- [${s.name}](${pageUrl(`/schools/${s.id}/`)}): ${metaParts.join('，')}`;
  }),
  '',
  '## 2026 热门本科招生专业（Top 30）',
  ...topActiveMajors.map((m) => {
    const parts = [
      m.majorCategory ? `${m.majorCategory}类` : null,
      `${m.latestSchoolCount} 校（公办 ${m.latestPublicSchools} / 民办 ${m.latestPrivateSchools}）`,
      m.latestPlan != null ? `2026 计划 ${m.latestPlan} 人` : null,
      m.latestPlanRate != null ? `计划报名比 ${m.latestPlanRate}%` : null,
      m.topCourses.length ? `常见专业课：${m.topCourses.slice(0, 3).join('、')}` : null,
    ].filter(Boolean);
    return `- [${m.name}](${pageUrl(`/majors/${m.id}/`)}): ${parts.join('，')}`;
  }),
  '',
  '## 数据口径与版权说明',
  `- 数据更新时间：${meta.generatedAt ?? '2026-11-26'}（构建版本 ${version}）`,
  '- 权威来源：湖北省教育厅官网、湖北省普通专升本报名平台（zsb.e21.cn）及各招生高校公开简章与公示名单。',
  '- 索引文件：' + `${pageUrl('/sitemap.xml')} · ${pageUrl('/robots.txt')}`,
  '',
];
fs.writeFileSync(path.join(ROOT, 'public/llms.txt'), llmsLines.join('\n'), 'utf8');

console.log('site data built', {
  version,
  schools: schools.length,
  active2026: schools.filter((s) => s.isActive2026).length,
  majors: majors.length,
  plans: allPlans.length,
  transitions: transitions.length,
});
