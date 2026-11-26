// 将 content/data 标准化层转换为 BI 发布层（public/data/v1）。
// 只读 content/data，不修改原始数据；发布层可随时重建。
// 用法：node scripts/build-warehouse.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'content/data');
const OUT = path.join(ROOT, 'public/data/v1');
const SCHEMA_VERSION = 1;

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(DATA, file), 'utf8'));
const ensureDir = (dir) => fs.mkdirSync(dir, { recursive: true });
const isMissing = (v) =>
  v === null || v === undefined || String(v).trim() === '' || String(v).trim() === '未公布';

/** 严格数字解析：只接受「整个字段恰好一个数字」，避免把多专业学费串拼成一个数。 */
function parseNumber(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (!s || /^(未公布|未采集|无|—|-)$/.test(s)) return null;
  const matches = s.match(/-?\d[\d,]*(?:\.\d+)?/g);
  if (!matches || matches.length !== 1) return null;
  const n = Number(matches[0].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 百分比解析：只接受恰好一个带 % 的数字。 */
function parsePercent(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  const matches = s.match(/(-?\d+(?:\.\d+)?)\s*%/g);
  if (!matches || matches.length !== 1) return null;
  const n = Number(matches[0].replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

const text = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
};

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

/** 按专业代码前两位推导学科门类；复合代码只有门类一致时才给出。 */
function majorCategory(code) {
  if (!code) return null;
  const parts = String(code).split('/').map((s) => s.trim()).filter(Boolean);
  const cats = parts.map((p) => DISCIPLINES[(p.length === 5 ? `0${p}` : p).slice(0, 2)]).filter(Boolean);
  if (!cats.length) return null;
  return new Set(cats).size === 1 ? cats[0] : null;
}

function majorCodeGroup(code) {
  const s = String(code ?? '').trim();
  if (/^\d{5}$/.test(s)) return `0${s}`;
  return /^\d{6}[TK]?$/.test(s) ? s : null;
}

function sumOrNull(values) {
  let sum = 0;
  let have = 0;
  for (const v of values) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      sum += v;
      have++;
    }
  }
  return have === 0 ? null : Math.round(sum * 100) / 100;
}

const numFields = (row, fields) => {
  const out = { ...row };
  for (const f of fields) out[`${f}Num`] = parseNumber(row[f]);
  return out;
};

// ---------- 院校别名（只采用 transitions 中明确的「（原…）」） ----------
const transitions = readJson('transitions.json');
const aliasToCanonical = new Map();
for (const t of transitions) {
  const m = String(t.school ?? '').match(/^(.+?)（原(.+?)）$/);
  if (!m) continue;
  const canonical = m[1].trim();
  const alias = m[2].trim();
  if (!canonical || !alias || canonical === alias) continue;
  aliasToCanonical.set(alias, canonical);
}
function canonicalSchool(name) {
  let cur = String(name ?? '').trim();
  for (let i = 0; i < 10 && aliasToCanonical.has(cur); i++) cur = aliasToCanonical.get(cur);
  return cur;
}

// ---------- 读取标准化层 ----------
const meta = readJson('meta.json');
const annualRaw = readJson('annual.json');
const schoolsRaw = readJson('schools.json');
const entitiesRaw = readJson('entities.json');
const checksRaw = readJson('checks.json');
const sourcesRaw = readJson('sources.json');
const examDates = readJson('exam-dates.json');
const plansRaw = [];
for (const y of meta.majorYears) plansRaw.push(...readJson(`majors/${y}.json`));
const examsRaw = [];
for (const y of meta.examYears) examsRaw.push(...readJson(`exams/${y}.json`));

// ---------- 预生成稳定 ID ----------
const canonicalSchoolNames = [...new Set([
  ...schoolsRaw.map((r) => canonicalSchool(r.school)),
  ...plansRaw.map((r) => canonicalSchool(r.school)),
  ...examsRaw.map((r) => canonicalSchool(r.school)),
])].sort((a, b) => a.localeCompare(b, 'zh-CN'));
const schoolIdByName = new Map(canonicalSchoolNames.map((n) => [n, stableId('sch', n)]));

const majorNames = [...new Set(plansRaw.map((r) => String(r.major ?? '').trim()).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'zh-CN'));
const majorIdByName = new Map(majorNames.map((n) => [n, stableId('maj', n)]));

// ---------- 院校年度 ----------
const SCHOOL_NUMERIC = ['majorsCount', 'plan', 'applicants', 'admitted'];
const schools = schoolsRaw.map((r) => {
  const rawName = String(r.school ?? '').trim();
  const canonical = canonicalSchool(rawName);
  const row = numFields(r, SCHOOL_NUMERIC);
  row.schoolRaw = rawName;
  row.school = canonical;
  row.schoolId = schoolIdByName.get(canonical);
  row.admitRateNum = parsePercent(r.admitRate);
  row.tuitionNum = parseNumber(r.tuition);
  row.sourceUrl = text(r.sourceUrl);
  row.searchText = [r.school, r.authority, r.location, r.line, r.tuition, r.note, r.sourceText].filter(Boolean).join(' ');
  return row;
});

const schoolYearMap = new Map();
for (const r of schools) schoolYearMap.set(`${r.year}|${r.schoolRaw}`, r);
const schoolYearById = new Map();
for (const r of schools) schoolYearById.set(`${r.year}|${r.schoolId}`, r);

// ---------- 分专业计划 ----------
const PLAN_NUMERIC = ['planRegular', 'planSpecial', 'planVeteran', 'planSkill', 'planTotal', 'tuition', 'applicants', 'admitted', 'minScore', 'englishLine', 'subjectLine'];
function planCategoryOf(r) {
  const comps = [
    ['普通', parseNumber(r.planRegular)],
    ['专项', parseNumber(r.planSpecial)],
    ['退役', parseNumber(r.planVeteran)],
    ['技能', parseNumber(r.planSkill)],
  ].filter(([, v]) => v !== null && v !== 0);
  const total = parseNumber(r.planTotal);
  if (comps.length === 1 && total === comps[0][1]) return comps[0][0];
  if (comps.length === 0) return '未分类';
  return '全口径';
}

const plans = plansRaw.map((r) => {
  const rawName = String(r.school ?? '').trim();
  const canonical = canonicalSchool(rawName);
  const schoolId = schoolIdByName.get(canonical);
  const major = String(r.major ?? '').trim();
  const year = Number(r.year);
  const schoolYear = schoolYearMap.get(`${year}|${rawName}`) ?? schoolYearById.get(`${year}|${schoolId}`);
  const row = numFields(r, PLAN_NUMERIC);
  row.schoolRaw = rawName;
  row.school = canonical;
  row.schoolId = schoolId;
  row.type = text(r.type) ?? schoolYear?.type ?? null;
  row.location = schoolYear?.location ?? null;
  row.authority = schoolYear?.authority ?? null;
  row.major = major;
  row.majorId = majorIdByName.get(major);
  row.majorCodeGroup = majorCodeGroup(r.code);
  row.majorCategory = majorCategory(r.code);
  row.planCategory = planCategoryOf(r);
  row.planRowId = stableId('pln', [year, schoolId, major, row.planCategory, row.planTotalNum, row.planRegularNum, row.planSpecialNum, row.planVeteranNum, row.planSkillNum].join('|'));
  row.courseText = [r.publicCourse, r.course1, r.course2].filter(Boolean).join('；');
  row.searchText = [r.school, r.major, r.code, r.courses, r.books, r.scope, r.note, r.sourceType, r.type].filter(Boolean).join(' ');
  return row;
});

// ---------- 考试科目 ----------
const exams = examsRaw.map((r) => {
  const rawName = String(r.school ?? '').trim();
  const canonical = canonicalSchool(rawName);
  const schoolId = schoolIdByName.get(canonical);
  const major = String(r.major ?? '').trim();
  const year = Number(r.year);
  const schoolYear = schoolYearMap.get(`${year}|${rawName}`) ?? schoolYearById.get(`${year}|${schoolId}`);
  const row = numFields(r, ['totalScore']);
  row.schoolRaw = rawName;
  row.school = canonical;
  row.schoolId = schoolId;
  row.type = text(r.type) ?? schoolYear?.type ?? null;
  row.location = schoolYear?.location ?? null;
  row.major = major;
  row.majorId = majorIdByName.get(major);
  row.majorCategory = majorCategory(plans.find((p) => p.year === year && p.schoolId === schoolId && p.major === major)?.code);
  row.examRowId = stableId('exm', [year, schoolId, major].join('|'));
  row.courseText = [r.publicCourse, r.course1, r.course2].filter(Boolean).join('；');
  row.searchText = [r.school, r.major, r.publicCourse, r.course1, r.course2, r.books, r.line].filter(Boolean).join(' ');
  return row;
});

// ---------- 跨数据集关联：把考试科目挂到计划行（按 year+schoolId+major） ----------
const examByKey = new Map(exams.map((e) => [`${e.year}|${e.schoolId}|${e.major}`, e]));
for (const p of plans) {
  const e = examByKey.get(`${p.year}|${p.schoolId}|${p.major}`);
  p.examPublicCourse = e?.publicCourse ?? null;
  p.examCourse1 = e?.course1 ?? null;
  p.examCourse2 = e?.course2 ?? null;
  p.examBooks = e?.books ?? null;
  p.examTotalScoreNum = e?.totalScoreNum ?? null;
  p.examSourceUrl = e?.sourceUrl ?? null;
}

// ---------- 年度总表 / 年度政策 ----------
const ANNUAL_NUMERIC = ['schoolsTotal', 'publicSchools', 'privateSchools', 'planTotal', 'planRegular', 'planSpecial', 'planVeteran', 'planSkill', 'applicantsTotal', 'applicantsRegular', 'approvedTotal', 'admittedTotal', 'admitRateOverall', 'admitRatePublic', 'admitRatePrivate', 'suppPlan', 'suppApplicants', 'suppAdmitted', 'suppRate'];
const annual = annualRaw.map((r) => {
  const row = numFields(r, ANNUAL_NUMERIC);
  for (const f of ['admitRateOverall', 'admitRatePublic', 'admitRatePrivate', 'suppRate']) {
    row[`${f}Num`] = parsePercent(r[f]);
  }
  row.year = Number(r.year);
  row.searchText = [r.year, r.note, r.docTitle, r.examSubjects, r.volunteerRule].filter(Boolean).join(' ');
  return row;
});
const policy = annual.map((r) => ({
  year: r.year,
  docTitle: r.docTitle,
  docNumber: r.docNumber,
  docDate: r.docDate,
  docUrl: r.docUrl,
  regTime: r.regTime,
  examTime: r.examTime,
  examSubjects: r.examSubjects,
  volunteerRule: r.volunteerRule,
  note: r.note,
  planTotalNum: r.planTotalNum,
  schoolsTotalNum: r.schoolsTotalNum,
  searchText: [r.year, r.docTitle, r.docNumber, r.regTime, r.examTime, r.examSubjects, r.volunteerRule, r.note].filter(Boolean).join(' '),
}));

// ---------- 专业实体 ----------
const majorAgg = new Map();
for (const r of plans) {
  let e = majorAgg.get(r.majorId);
  if (!e) {
    e = {
      id: r.majorId, name: r.major, code: r.code ?? null, codes: new Set(),
      majorCategory: r.majorCategory, years: new Set(), schoolIds: new Set(),
      planTotal: 0, planByType: {}, planByYear: {}, rows: 0,
    };
    majorAgg.set(r.majorId, e);
  }
  e.rows++;
  e.years.add(r.year);
  if (r.schoolId) e.schoolIds.add(r.schoolId);
  if (r.code) e.codes.add(String(r.code));
  if (!e.majorCategory && r.majorCategory) e.majorCategory = r.majorCategory;
  if (r.planTotalNum !== null) {
    e.planTotal += r.planTotalNum;
    e.planByYear[r.year] = (e.planByYear[r.year] ?? 0) + r.planTotalNum;
    const t = r.type ?? '未知';
    e.planByType[t] = (e.planByType[t] ?? 0) + r.planTotalNum;
  }
}
const majors = [...majorAgg.values()].map((e) => {
  const years = [...e.years].sort((a, b) => a - b);
  return {
    id: e.id,
    name: e.name,
    code: e.code,
    codes: [...e.codes].sort(),
    majorCategory: e.majorCategory,
    firstYear: years[0] ?? null,
    lastYear: years[years.length - 1] ?? null,
    years,
    yearCount: years.length,
    schoolCount: e.schoolIds.size,
    planTotal: Math.round(e.planTotal * 100) / 100,
    planByType: e.planByType,
    planByYear: e.planByYear,
    rows: e.rows,
    searchText: [e.name, e.code, e.majorCategory, years.join(' ')].filter(Boolean).join(' '),
  };
}).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

// ---------- 院校实体 ----------
const schoolAgg = new Map();
for (const name of canonicalSchoolNames) {
  schoolAgg.set(name, {
    id: schoolIdByName.get(name), name, aliases: [], years: new Set(),
    namesByYear: {}, latest: null, planTotal: 0, majorIds: new Set(),
  });
}
for (const [alias, canonical] of aliasToCanonical) {
  const e = schoolAgg.get(canonical);
  if (e && !e.aliases.includes(alias)) e.aliases.push(alias);
}
for (const r of schools) {
  const e = schoolAgg.get(r.school);
  if (!e) continue;
  e.years.add(r.year);
  e.namesByYear[r.year] = r.schoolRaw;
  if (!e.latest || r.year > e.latest.year) e.latest = r;
  if (r.planNum !== null) e.planTotal += r.planNum;
}
for (const p of plans) {
  const e = schoolAgg.get(p.school);
  if (e && p.majorId) e.majorIds.add(p.majorId);
}
const schoolEntities = [...schoolAgg.values()].map((e) => {
  const years = [...e.years].sort((a, b) => a - b);
  const latest = e.latest;
  return {
    id: e.id,
    name: e.name,
    aliases: e.aliases.sort((a, b) => a.localeCompare(b, 'zh-CN')),
    years,
    firstYear: years[0] ?? null,
    lastYear: years[years.length - 1] ?? null,
    namesByYear: e.namesByYear,
    type: latest?.type ?? null,
    location: latest?.location ?? null,
    authority: latest?.authority ?? null,
    planTotal: Math.round(e.planTotal * 100) / 100,
    majorCount: e.majorIds.size,
    status: years[years.length - 1] === 2026 ? '2026 在招' : `2026 未列入（最后 ${years[years.length - 1] ?? '—'}）`,
  };
}).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

// ---------- 索引 ----------
const schoolYearsIndex = {};
for (const r of schools) {
  (schoolYearsIndex[r.schoolId] ??= []).push({
    year: r.year, name: r.schoolRaw, plan: r.planNum,
    majorsCount: r.majorsCountNum, type: r.type, location: r.location,
  });
}
for (const id of Object.keys(schoolYearsIndex)) {
  schoolYearsIndex[id].sort((a, b) => a.year - b.year);
}

const majorSchoolsIndex = {};
for (const r of plans) {
  const bySchool = (majorSchoolsIndex[r.majorId] ??= new Map());
  let e = bySchool.get(r.schoolId);
  if (!e) {
    e = { schoolId: r.schoolId, school: r.school, years: new Set(), planTotal: 0 };
    bySchool.set(r.schoolId, e);
  }
  e.years.add(r.year);
  if (r.planTotalNum !== null) e.planTotal += r.planTotalNum;
}
const majorSchools = {};
for (const [majorId, bySchool] of Object.entries(majorSchoolsIndex)) {
  majorSchools[majorId] = [...bySchool.values()]
    .map((e) => ({ ...e, years: [...e.years].sort((a, b) => a - b) }))
    .sort((a, b) => b.planTotal - a.planTotal);
}

// ---------- 发布文件 ----------
function writeJson(file, data, pretty = false) {
  const full = path.join(OUT, file);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, JSON.stringify(data, null, pretty ? 2 : 0), 'utf8');
}

if (!OUT.replace(/\\/g, '/').endsWith('/public/data/v1')) {
  throw new Error(`拒绝清理非发布目录：${OUT}`);
}
fs.rmSync(OUT, { recursive: true, force: true });

writeJson('annual.json', annual);
writeJson('policy.json', policy);
writeJson('schools.json', schools);
writeJson('majors.json', majors);
writeJson('dimensions/schools.json', schoolEntities);
writeJson('dimensions/majors.json', majors);
writeJson('indexes/school-years.json', schoolYearsIndex);
writeJson('indexes/major-schools.json', majorSchools);
writeJson('indexes/years.json', {
  majorYears: meta.majorYears,
  examYears: meta.examYears,
  schoolYears: meta.schoolYears,
  countsByYear: Object.fromEntries(meta.majorYears.map((y) => [y, {
    schools: schools.filter((r) => r.year === y).length,
    plans: plans.filter((r) => r.year === y).length,
    planPrograms: new Set(plans.filter((r) => r.year === y).map((r) => `${r.schoolId}|${r.major}`)).size,
    exams: exams.filter((r) => r.year === y).length,
  }])),
});

// 维度取值索引：筛选器/搜索框直接使用，避免前端全量加载。
const VALUE_DIMS = {
  annual: { year: 'year' },
  schools: { year: 'year', school: 'school', type: 'type', location: 'location', authority: 'authority', confidence: 'confidence' },
  plans: { year: 'year', school: 'school', major: 'major', type: 'type', location: 'location', majorCategory: 'majorCategory', planCategory: 'planCategory', sourceType: 'sourceType', confidence: 'confidence', publicCourse: 'examPublicCourse' },
  exams: { year: 'year', school: 'school', major: 'major', type: 'type', location: 'location', majorCategory: 'majorCategory', confidence: 'confidence', publicCourse: 'publicCourse', course1: 'course1', course2: 'course2' },
  majors: { major: 'name', code: 'code', majorCategory: 'majorCategory' },
  policy: { year: 'year' },
};
const DATASET_ROWS_FOR_VALUES = { annual, schools, plans, exams, majors, policy };
const valueIndex = {};
for (const [ds, dims] of Object.entries(VALUE_DIMS)) {
  valueIndex[ds] = {};
  for (const [dimId, field] of Object.entries(dims)) {
    const counts = new Map();
    for (const row of DATASET_ROWS_FOR_VALUES[ds]) {
      const raw = row[field];
      const v = isMissing(raw) ? '未公布' : raw;
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
    const list = [...counts.entries()].map(([value, count]) => ({ value, count }));
    list.sort((a, b) => {
      if (typeof a.value === 'number' && typeof b.value === 'number') return a.value - b.value;
      return String(a.value).localeCompare(String(b.value), 'zh-CN', { numeric: true });
    });
    valueIndex[ds][dimId] = list;
  }
}
writeJson('indexes/values.json', valueIndex);

for (const y of meta.majorYears) writeJson(`plans/${y}.json`, plans.filter((r) => r.year === y));
for (const y of meta.examYears) writeJson(`exams/${y}.json`, exams.filter((r) => r.year === y));

// 支撑数据：校验表补院校属性，不覆盖原始字段。
const checks = checksRaw.map((r) => {
  const rawName = String(r.school ?? '').trim();
  const canonical = canonicalSchool(rawName);
  const sy = schoolYearById.get(`${r.year}|${schoolIdByName.get(canonical)}`);
  return {
    ...r,
    schoolRaw: rawName,
    school: canonical,
    schoolId: schoolIdByName.get(canonical),
    type: text(r.type) ?? sy?.type ?? null,
    location: sy?.location ?? null,
    confidenceRaw: r.confidence,
    confidence: r.confidence,
  };
});
writeJson('support/checks.json', checks);
writeJson('support/sources.json', sourcesRaw);
writeJson('support/transitions.json', transitions.map((t) => {
  const canonical = canonicalSchool(String(t.school ?? '').replace(/（原.*?）$/, ''));
  return { ...t, school: canonical, schoolId: schoolIdByName.get(canonical) ?? null };
}));
writeJson('support/exam-dates.json', examDates);

// ---------- 质量与字典 ----------
const FIELD_META = [
  ...['year', 'schoolsTotal', 'publicSchools', 'privateSchools', 'planTotal', 'planRegular', 'planSpecial', 'planVeteran', 'planSkill', 'applicantsTotal', 'applicantsRegular', 'approvedTotal', 'admittedTotal', 'admitRateOverall', 'admitRatePublic', 'admitRatePrivate', 'suppPlan', 'suppApplicants', 'suppAdmitted', 'suppRate'].map((f) => ({ dataset: 'annual', field: f })),
  ...['year', 'school', 'schoolId', 'type', 'authority', 'location', 'majorsCount', 'plan', 'applicants', 'admitted', 'admitRate', 'tuition', 'confidence', 'sourceText'].map((f) => ({ dataset: 'schools', field: f })),
  ...['year', 'school', 'schoolId', 'type', 'location', 'major', 'majorId', 'code', 'majorCategory', 'planCategory', 'planRegular', 'planSpecial', 'planVeteran', 'planSkill', 'planTotal', 'tuition', 'applicants', 'admitted', 'minScore', 'scope', 'courses', 'books', 'sourceType', 'confidence', 'examPublicCourse'].map((f) => ({ dataset: 'plans', field: f })),
  ...['year', 'school', 'schoolId', 'type', 'major', 'majorId', 'publicCourse', 'course1', 'course2', 'totalScore', 'books', 'line', 'confidence'].map((f) => ({ dataset: 'exams', field: f })),
  ...['year', 'docTitle', 'docNumber', 'docDate', 'docUrl', 'regTime', 'examTime', 'examSubjects', 'volunteerRule', 'note'].map((f) => ({ dataset: 'policy', field: f })),
  ...['name', 'code', 'majorCategory', 'firstYear', 'lastYear', 'schoolCount', 'planTotal'].map((f) => ({ dataset: 'majors', field: f })),
];
const DATASET_ROWS = { annual, schools, plans, exams, policy, majors };
const qualityDatasets = {};
for (const [ds, rows] of Object.entries(DATASET_ROWS)) {
  const fields = {};
  for (const fm of FIELD_META.filter((x) => x.dataset === ds)) {
    const values = rows.map((r) => r[`${fm.field}Num`] ?? r[fm.field]);
    const have = values.filter((v) => !isMissing(v)).length;
    fields[fm.field] = { have, total: rows.length, ratio: rows.length ? Math.round(have / rows.length * 1000) / 1000 : 0 };
  }
  qualityDatasets[ds] = { rows: rows.length, fields };
}
qualityDatasets.plans.uniqueKeys = {
  rows: plans.length,
  uniquePlanRowId: new Set(plans.map((r) => r.planRowId)).size,
  duplicateBusinessKeys: plans.length - new Set(plans.map((r) => `${r.year}|${r.schoolId}|${r.major}|${r.planCategory}`)).size,
};
qualityDatasets.exams.uniqueKeys = {
  rows: exams.length,
  uniqueExamRowId: new Set(exams.map((r) => r.examRowId)).size,
  duplicateBusinessKeys: exams.length - new Set(exams.map((r) => `${r.year}|${r.schoolId}|${r.major}`)).size,
};
qualityDatasets.schools.uniqueKeys = {
  rows: schools.length,
  duplicateBusinessKeys: schools.length - new Set(schools.map((r) => `${r.year}|${r.schoolId}`)).size,
};

const reconciliation = meta.majorYears.map((year) => {
  const a = annual.find((r) => r.year === year);
  return {
    year,
    annualPlan: a?.planTotalNum ?? null,
    schoolsPlan: sumOrNull(schools.filter((r) => r.year === year).map((r) => r.planNum)),
    plansPlan: sumOrNull(plans.filter((r) => r.year === year).map((r) => r.planTotalNum)),
    annualApplicants: a?.applicantsTotalNum ?? null,
    schoolsApplicants: sumOrNull(schools.filter((r) => r.year === year).map((r) => r.applicantsNum)),
    plansApplicants: sumOrNull(plans.filter((r) => r.year === year).map((r) => r.applicantsNum)),
    annualAdmitted: a?.admittedTotalNum ?? null,
    schoolsAdmitted: sumOrNull(schools.filter((r) => r.year === year).map((r) => r.admittedNum)),
    plansAdmitted: sumOrNull(plans.filter((r) => r.year === year).map((r) => r.admittedNum)),
  };
}).map((r) => ({
  ...r,
  diffAnnualSchoolsPlan: r.annualPlan !== null && r.schoolsPlan !== null ? r.annualPlan - r.schoolsPlan : null,
  diffAnnualPlansPlan: r.annualPlan !== null && r.plansPlan !== null ? r.annualPlan - r.plansPlan : null,
}));

const countBy = (rows, field) => rows.reduce((o, r) => {
  const k = r[field] ?? '未标注';
  o[k] = (o[k] ?? 0) + 1;
  return o;
}, {});

const quality = {
  generatedAt: new Date().toISOString(),
  datasets: qualityDatasets,
  reconciliation,
  sourceTypes: {
    plans: countBy(plans, 'sourceType'),
    sources: countBy(sourcesRaw, 'type'),
  },
  confidence: {
    schools: countBy(schools, 'confidence'),
    plans: countBy(plans, 'confidence'),
    exams: countBy(exams, 'confidence'),
    checks: countBy(checks, 'confidence'),
    checksAnomalies: checks.filter((r) => !['高', '中', '低'].includes(String(r.confidence))).map((r) => ({ year: r.year, school: r.school, confidence: r.confidence })),
  },
  checks: {
    rows: checks.length,
    status: countBy(checks, 'status'),
    caliber: countBy(checks, 'caliber'),
    typeMissing: checks.filter((r) => !r.type).length,
  },
  aliases: {
    count: aliasToCanonical.size,
    pairs: [...aliasToCanonical.entries()].map(([alias, canonical]) => ({ alias, canonical })),
  },
  limitations: [
    '计划数不等于录取人数；2023—2026 年录取总人数官方未公布。',
    '2022—2026 年年度总表计划总数为第三方统计；与院校表、分专业表合计存在差额。',
    '院校表 sourceUrl 全为空，sourceText 仅为年份级引用串，无法逐校回溯。',
    '2021 年分专业表按计划类别拆行，业务键须包含 planCategory，计数须去重。',
    'schools 与 plans、exams 粒度不同，禁止跨表相加替代。',
    '专科专业到本科专业只依据报考范围原文，不推断报考资格。',
    'schools 表学费常为多专业金额串，数值解析仅在单值时可计算。',
  ],
};

const DICT_LABELS = {
  year: ['年份', 'number', '年'], school: ['院校', 'text', ''], schoolId: ['院校 ID', 'text', ''],
  type: ['办学性质', 'enum', ''], location: ['所在地', 'text', ''], authority: ['主管部门', 'text', ''],
  majorsCount: ['招生专业数', 'number', '个'], plan: ['招生计划数', 'number', '人'],
  applicants: ['报名人数', 'number', '人'], admitted: ['录取人数', 'number', '人'],
  admitRate: ['录取率（原表）', 'text', '%'], tuition: ['学费', 'text', '元/年'],
  confidence: ['置信度', 'enum', ''], sourceText: ['来源引用', 'text', ''],
  major: ['专业', 'text', ''], majorId: ['专业 ID', 'text', ''], code: ['专业代码', 'text', ''],
  majorCategory: ['学科门类', 'enum', '（按专业代码前两位推导）'], planCategory: ['计划类别', 'enum', ''],
  planRegular: ['普通计划', 'number', '人'], planSpecial: ['专项计划', 'number', '人'],
  planVeteran: ['退役士兵计划', 'number', '人'], planSkill: ['技能大赛免试计划', 'number', '人'],
  planTotal: ['计划合计', 'number', '人'], minScore: ['最低录取分', 'text', '分'],
  scope: ['报考范围', 'text', ''], courses: ['考试科目', 'text', ''], books: ['参考教材', 'text', ''],
  sourceType: ['来源类型', 'enum', ''], publicCourse: ['公共课', 'text', ''], examPublicCourse: ['已关联公共课', 'text', ''],
  course1: ['专业课 1', 'text', ''], course2: ['专业课 2', 'text', ''], totalScore: ['总分', 'number', '分'],
  line: ['录取单科线', 'text', ''],
  schoolsTotal: ['招生院校数', 'number', '所'], publicSchools: ['公办院校数', 'number', '所'],
  privateSchools: ['民办院校数', 'number', '所'], applicantsTotal: ['报名总人数', 'number', '人'],
  applicantsRegular: ['普通考生报名人数', 'number', '人'], approvedTotal: ['审核通过人数', 'number', '人'],
  admittedTotal: ['录取总人数', 'number', '人'], admitRateOverall: ['整体录取率', 'text', '%'],
  admitRatePublic: ['公办录取率', 'text', '%'], admitRatePrivate: ['民办录取率', 'text', '%'],
  suppPlan: ['补录计划数', 'number', '人'], suppApplicants: ['补录报名人数', 'number', '人'],
  suppAdmitted: ['补录录取人数', 'number', '人'], suppRate: ['补录录取率', 'text', '%'],
  docTitle: ['政策文件名称', 'text', ''], docNumber: ['文号', 'text', ''], docDate: ['发布日期', 'text', ''],
  docUrl: ['原文链接', 'text', ''], regTime: ['报名时间', 'text', ''], examTime: ['考试时间', 'text', ''],
  examSubjects: ['考试科目（政策）', 'text', ''], volunteerRule: ['志愿规则', 'text', ''],
  note: ['备注', 'text', ''], name: ['名称', 'text', ''], firstYear: ['首次招生年份', 'number', '年'],
  lastYear: ['最近招生年份', 'number', '年'], schoolCount: ['开设院校数', 'number', '所'],
};
const dictionary = FIELD_META.map(({ dataset, field }) => {
  const [label, type, unit] = DICT_LABELS[field] ?? [field, 'text', ''];
  return {
    dataset, field, label, type, unit,
    missing: field === 'planTotal' ? '无' : '未公布/空值为 null',
    source: field.startsWith('exam')
      ? 'content/data/exams/<year>.json（按 year+schoolId+major 关联）'
      : `content/data/${dataset === 'plans' ? 'majors/<year>.json' : dataset === 'exams' ? 'exams/<year>.json' : `${dataset}.json`}`,
    note: field === 'majorCategory' ? '按教育部专业代码前两位推导，仅作分组维度' : '',
  };
});
writeJson('dictionary.json', dictionary, true);
writeJson('quality.json', quality, true);

// ---------- manifest ----------
const dataFiles = [];
for (const dir of ['majors', 'exams']) {
  for (const y of dir === 'majors' ? meta.majorYears : meta.examYears) dataFiles.push(path.join(DATA, dir, `${y}.json`));
}
for (const f of ['meta.json', 'annual.json', 'schools.json', 'entities.json', 'metrics.json', 'transitions.json', 'sources.json', 'checks.json', 'exam-dates.json']) dataFiles.push(path.join(DATA, f));
const hash = crypto.createHash('sha1');
for (const f of dataFiles.sort()) hash.update(fs.readFileSync(f));
// 发布层结构变化（脚本改动）也必须换版本，避免浏览器缓存旧派生数据
hash.update(fs.readFileSync(path.join(ROOT, 'scripts/build-warehouse.mjs')));
hash.update(String(SCHEMA_VERSION));
const version = hash.digest('hex').slice(0, 12);

const listFiles = (dir, base = OUT) => {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) out.push(...listFiles(p, base));
    else out.push({ path: path.relative(base, p).replace(/\\/g, '/'), bytes: st.size });
  }
  return out;
};
const files = listFiles(OUT).sort((a, b) => a.path.localeCompare(b.path));

const manifest = {
  schemaVersion: SCHEMA_VERSION,
  version,
  generatedAt: new Date().toISOString(),
  sourceLayer: 'content/data（由 scripts/build-data.mjs 从本地 csv/ 与 _work/raw 生成）',
  counts: {
    annual: annual.length,
    schools: schools.length,
    plans: plans.length,
    exams: exams.length,
    majors: majors.length,
    schoolEntities: schoolEntities.length,
    sources: sourcesRaw.length,
    checks: checks.length,
    transitions: transitions.length,
    aliases: aliasToCanonical.size,
  },
  years: {
    major: meta.majorYears,
    exam: meta.examYears,
    school: meta.schoolYears,
  },
  datasets: {
    annual: { label: '年度总表', grain: '年份', rows: annual.length, shard: 'annual.json' },
    schools: { label: '院校年度', grain: '年份 × 院校', rows: schools.length, shard: 'schools.json' },
    plans: { label: '招生计划', grain: '年份 × 院校 × 专业 × 计划类别', rows: plans.length, shard: 'plans/{year}.json' },
    exams: { label: '考试科目', grain: '年份 × 院校 × 专业', rows: exams.length, shard: 'exams/{year}.json' },
    majors: { label: '专业目录', grain: '专业', rows: majors.length, shard: 'majors.json' },
    policy: { label: '年度政策', grain: '年份', rows: policy.length, shard: 'policy.json' },
  },
  relations: [
    { from: 'plans', to: 'dimensions.schools', via: 'schoolId', cardinality: 'n:1' },
    { from: 'plans', to: 'dimensions.majors', via: 'majorId', cardinality: 'n:1' },
    { from: 'exams', to: 'plans', via: 'year + schoolId + major', cardinality: '1:0..n' },
    { from: 'schools', to: 'support.checks', via: 'year + schoolId', cardinality: '1:1' },
    { from: 'support.transitions', to: 'dimensions.schools', via: 'alias', cardinality: 'n:1' },
    { from: 'support.sources', to: 'plans', via: 'sourceUrl（文本，非外键）', cardinality: '1:n' },
  ],
  files,
};
writeJson('manifest.json', manifest, true);

// ---------- 校验 ----------
const errors = [];
const assert = (cond, message) => { if (!cond) errors.push(message); };
assert(plans.length === meta.counts.majors, `plans 行数 ${plans.length} 与 meta ${meta.counts.majors} 不一致`);
assert(exams.length === meta.counts.exams, `exams 行数 ${exams.length} 与 meta ${meta.counts.exams} 不一致`);
assert(schools.length === meta.counts.schools, `schools 行数 ${schools.length} 与 meta ${meta.counts.schools} 不一致`);
assert(new Set(plans.map((r) => r.planRowId)).size === plans.length, 'planRowId 存在重复');
assert(new Set(plans.map((r) => `${r.year}|${r.schoolId}|${r.major}|${r.planCategory}`)).size === plans.length, '分专业业务键存在重复');
assert(new Set(exams.map((r) => `${r.year}|${r.schoolId}|${r.major}`)).size === exams.length, '考试业务键存在重复');
assert(new Set(schools.map((r) => `${r.year}|${r.schoolId}`)).size === schools.length, '校年业务键存在重复');
for (const r of plans) {
  assert(schoolIdByName.has(r.school), `计划行院校未进入实体表：${r.school}`);
  assert(majorIdByName.has(r.major), `计划行专业未进入实体表：${r.major}`);
}
if (errors.length) {
  console.error('数据仓库校验失败：');
  for (const e of errors.slice(0, 20)) console.error(' -', e);
  process.exit(1);
}

console.log('warehouse built', {
  version,
  files: files.length,
  bytes: files.reduce((s, f) => s + f.bytes, 0),
  counts: manifest.counts,
  pages: {
    annual: annual.length, schools: schools.length, plans: plans.length, exams: exams.length,
    majors: majors.length, policy: policy.length, schoolEntities: schoolEntities.length,
  },
});
