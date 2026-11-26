// 将湖北专升本数据（CSV/Markdown）转换为站点 JSON，并生成文档页。
// 用法：node scripts/build-data.mjs
// 数据源默认：C:/Users/chenv/Desktop/zsb/csv 与 .../_work/raw，报告在 zsb 根目录。
import fs from 'node:fs';
import path from 'node:path';

const ZSB = process.env.ZSB_DIR || 'C:/Users/chenv/Desktop/zsb';
const OUT = process.env.ZSB_OUT || path.join(ZSB, 'csv');
const RAW = process.env.ZSB_RAW || path.join(ZSB, '_work/raw');
const REPORT = process.env.ZSB_REPORT || path.join(ZSB, '湖北普通专升本2016-2026研究报告.md');
const ROOT = path.resolve(import.meta.dirname, '..');
const DATA = path.join(ROOT, 'content/data');
const PAGES = path.join(DATA, 'pages');

function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function readCsv(file) {
  const rows = parseCsv(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const head = rows[0];
  return rows.slice(1).filter((r) => r.some((x) => x !== '')).map((r) => {
    const o = {};
    head.forEach((h, i) => { o[h] = (r[i] ?? '').trim(); });
    return o;
  });
}
const num = (s) => {
  if (s === '' || s == null) return null;
  const n = Number(String(s).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};
const val = (s) => (s === '' || s == null ? null : s);
const CONF = { high: '高', medium: '中', low: '低' };
const conf = (s) => { const v = val(s); return v ? (CONF[v] ?? v) : null; };
const normSchoolType = (t) => {
  if (!t) return null;
  if (t.includes('公')) return '公办';
  if (t.includes('民') || t.includes('独立') || t.includes('民办')) return '民办';
  return t.trim();
};
const writeJson = (file, data) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 0), 'utf8');
};

// ---------- B 年度总表 ----------
const annualRows = readCsv(path.join(OUT, 'B_annual.csv')).map((r) => ({
  year: Number(r['年份']),
  schoolsTotal: val(r['招生院校总数']),
  publicSchools: val(r['公办院校数']),
  privateSchools: val(r['民办院校数']),
  planTotal: val(r['招生计划总数']),
  planRegular: val(r['普通考生计划']),
  planSpecial: val(r['专项计划']),
  planVeteran: val(r['退役士兵计划']),
  planSkill: val(r['技能大赛免试计划']),
  applicantsTotal: val(r['报名总人数']),
  applicantsRegular: val(r['普通考生报名人数']),
  approvedTotal: val(r['审核通过人数']),
  admittedTotal: val(r['录取总人数']),
  admitRateOverall: val(r['整体录取率']),
  admitRatePublic: val(r['公办录取率']),
  admitRatePrivate: val(r['民办录取率']),
  suppPlan: val(r['补录计划数']),
  suppApplicants: val(r['补录报名人数']),
  suppAdmitted: val(r['补录录取人数']),
  suppRate: val(r['补录录取率']),
  regTime: val(r['报名时间']),
  examTime: val(r['考试时间']),
  examSubjects: val(r['考试科目']),
  volunteerRule: val(r['志愿规则']),
  note: val(r['备注']),
}));
for (const row of annualRows) {
  const f = path.join(RAW, `policy_${row.year}.json`);
  if (fs.existsSync(f)) {
    const p = JSON.parse(fs.readFileSync(f, 'utf8'));
    row.docTitle = p.doc?.title || null;
    row.docNumber = p.doc?.doc_number || null;
    row.docDate = p.doc?.publish_date || null;
    row.docUrl = p.doc?.url || null;
  }
}
writeJson(path.join(DATA, 'annual.json'), annualRows);

// ---------- 学校类型（供 E 表补充办学性质） ----------
const schoolType = {};
for (const y of [2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026]) {
  const f = path.join(RAW, `schools_${y}.json`);
  if (!fs.existsSync(f)) continue;
  const s = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const x of s.schools || []) schoolType[`${y}|${String(x.name).trim()}`] = normSchoolType(x.type || null);
}

// ---------- C 院校表 ----------
const schoolsRows = readCsv(path.join(OUT, 'C_schools.csv')).map((r) => ({
  year: Number(r['年份']),
  school: r['院校名称'],
  type: normSchoolType(val(r['公办民办'])),
  authority: val(r['主管部门']),
  location: val(r['所在地']),
  majorsCount: val(r['招生专业数']),
  plan: val(r['招生计划数']),
  applicants: val(r['报名人数']),
  admitted: val(r['录取人数']),
  admitRate: val(r['录取率']),
  line: val(r['校线或专业线']),
  tuition: val(r['学费']),
  confidence: conf(r["数据置信度"]),
  note: val(r['备注']),
  sourceText: val(r['来源']),
  sourceUrl: null,
}));
writeJson(path.join(DATA, 'schools.json'), schoolsRows);

// ---------- 学校类型字典与列表（供实体页 / 筛选前瞻） ----------
const latestSchoolType = {};
for (const r of schoolsRows.slice().sort((a, b) => b.year - a.year)) {
  if (r.type && latestSchoolType[r.school] === undefined) latestSchoolType[r.school] = r.type;
}

// ---------- D 分专业计划 ----------
const yearSource = {};
for (const y of [2016, 2017, 2018, 2019, 2020, 2021]) {
  const f = path.join(RAW, `policy_${y}.json`);
  if (!fs.existsSync(f)) continue;
  const list = JSON.parse(fs.readFileSync(f, 'utf8')).sources || [];
  const pick = list.find((x) => /附件1|分专业|招生专业计划/.test(x.title || '')) || list.find((x) => x.type === 'official');
  if (pick && pick.url) yearSource[y] = pick.url;
}
const majorRows = readCsv(path.join(OUT, 'D_majors.csv')).map((r) => ({
  year: Number(r['年份']),
  school: r['院校'],
  type: normSchoolType(val(r['办学性质'])) || schoolType[`${r['年份']}|${r['院校']}`] || null,
  major: r['专业名称'],
  code: val(r['专业代码']),
  planRegular: val(r['普通计划']),
  planSpecial: val(r['专项计划']),
  planVeteran: val(r['退役士兵计划']),
  planSkill: val(r['技能免试计划']),
  planTotal: val(r['计划合计']),
  tuition: val(r['学费(元/年)']),
  applicants: val(r['报名人数']),
  admitted: val(r['录取人数']),
  minScore: val(r['最低录取分']),
  englishLine: val(r['英语单科线']),
  subjectLine: val(r['专业课单科线']),
  courses: val(r['考试科目']),
  books: val(r['参考教材']),
  scope: val(r['报考范围']),
  confidence: conf(r["数据置信度"]),
  sourceType: (() => {
    const raw = r['来源类型'];
    if (!raw) return null;
    if (raw !== 'third_party') return '官方';
    return /省教育厅附件/.test(r['备注'] || '') ? '官方转载' : '第三方统计';
  })(),
  sourceUrl: val(r['来源链接']) || yearSource[Number(r['年份'])] || null,
  note: val(r['备注']),
}));
const majorYears = [...new Set(majorRows.map((r) => r.year))].sort((a, b) => a - b);
for (const y of majorYears) writeJson(path.join(DATA, 'majors', `${y}.json`), majorRows.filter((r) => r.year === y));

// ---------- E 考试科目 ----------
const examRows = readCsv(path.join(OUT, 'E_exam.csv')).map((r) => ({
  year: Number(r['年份']),
  school: r['院校'],
  type: normSchoolType(schoolType[`${r['年份']}|${r['院校']}`]),
  major: r['专业名称'],
  publicCourse: val(r['公共课']),
  course1: val(r['专业课1']),
  course2: val(r['专业课2']),
  totalScore: val(r['总分']),
  questionLimit: val(r['题型限制']),
  books: val(r['参考教材']),
  line: val(r['录取单科线']),
  confidence: conf(r["数据置信度"]),
  sourceUrl: val(r['来源链接']),
}));
const examYears = [...new Set(examRows.map((r) => r.year))].sort((a, b) => a - b);
for (const y of examYears) writeJson(path.join(DATA, 'exams', `${y}.json`), examRows.filter((r) => r.year === y));

// ---------- 缺失粒度 ----------
for (const row of annualRows) {
  for (const k of Object.keys(row)) {
    if (row[k] === '') row[k] = null;
  }
}

// ---------- F 院校变迁 ----------
const transitionRows = readCsv(path.join(OUT, 'F_transitions.csv')).map((r) => ({
  school: r['院校'],
  year: val(r['年份']),
  event: val(r['事件类型']),
  detail: r['说明'],
  source: val(r['来源']),
}));
writeJson(path.join(DATA, 'transitions.json'), transitionRows);

// ---------- 来源清单 ----------
const sourceRows = readCsv(path.join(OUT, 'sources_all.csv')).map((r) => ({
  id: r['编号'],
  title: r['标题'],
  url: val(r['链接']),
  date: val(r['发布日期']),
  type: r['来源类型'] === 'third_party' ? '第三方统计' : (r['来源类型'] === 'official' ? '官方' : (val(r['来源类型']) || null)),
  scope: val(r['涉及年份/对象']),
}));
writeJson(path.join(DATA, 'sources.json'), sourceRows);

// ---------- 校级校验 ----------
const checkRows = readCsv(path.join(OUT, 'school_year_check.csv')).map((r) => ({
  year: Number(r['年份']),
  school: r['院校'],
  type: val(r['办学性质']),
  rows: val(r['专业行数']),
  rowsWithPlan: val(r['有计划行数']),
  sumRegular: val(r['普通合计']),
  sumSpecial: val(r['专项合计']),
  sumVeteran: val(r['退役合计']),
  sumSkill: val(r['技能合计']),
  sumAll: val(r['全口径合计']),
  cPlan: val(r['C表计划']),
  caliber: val(r['最接近口径']),
  caliberValue: val(r['最接近值']),
  diff: val(r['差额']),
  status: r['判定'],
  confidence: conf(r["置信度"]),
}));
writeJson(path.join(DATA, 'checks.json'), checkRows);

// ---------- 考试日期 ----------
writeJson(path.join(DATA, 'exam-dates.json'), {
  history: [
    { year: 2016, date: '2016-06-25', note: '6月25日，26日续考' },
    { year: 2017, date: '2017-06-03', note: '6月3日，4日续考' },
    { year: 2018, date: '2018-06-23', note: '6月23日，24日续考' },
    { year: 2019, date: '2019-06-22', note: '6月22日，23日续考' },
    { year: 2020, date: '2020-07-28', note: '疫情年，7月28日考试' },
    { year: 2021, date: '2021-06-19', note: '' },
    { year: 2022, date: '2022-05-08', note: '' },
    { year: 2023, date: '2023-05-07', note: '' },
    { year: 2024, date: '2024-04-30', note: '原定4月27日，调整至4月30日' },
    { year: 2025, date: '2025-04-18', note: '' },
    { year: 2026, date: '2026-04-17', note: '' },
  ],
  upcoming: [
    { year: 2027, label: '考试', date: '2027-04-17', status: '预计', note: '按4月中旬规律预估，待省教育厅公布' },
    { year: 2028, label: '考试', date: '2028-04-15', status: '预计', note: '按4月中旬规律预估，待省教育厅公布' },
    { year: 2029, label: '考试', date: '2029-04-21', status: '预计', note: '按4月中旬规律预估，待省教育厅公布' },
  ],
});

// ---------- meta ----------
const majorsByYear = Object.fromEntries(majorYears.map((y) => [y, majorRows.filter((r) => r.year === y).length]));
const has = (v) => v !== null && v !== undefined && String(v).trim() !== '';
const yearCover = (rows, field) => {
  const by = {};
  for (const r of rows) {
    if (!by[r.year]) by[r.year] = { year: r.year, have: 0, total: 0 };
    by[r.year].total++;
    if (has(r[field])) by[r.year].have++;
  }
  return Object.values(by).sort((a, b) => a.year - b.year);
};
function metric(id, name, opts = {}) {
  return {
    id,
    name,
    unit: opts.unit || '人',
    table: opts.table || 'annual',
    field: opts.field || id,
    kind: opts.kind || 'number',
    caliber: opts.caliber || '官方或第三方官方口径',
    source: opts.source || ['B_annual.csv'],
    coverage: opts.coverage || null,
  };
}
const metrics = [
  metric('schools', '招生院校数', { unit: '所', table: 'annual', field: 'schoolsTotal', kind: 'count' }),
  metric('planTotal', '招生计划总数', { unit: '人', table: 'annual', field: 'planTotal' }),
  metric('planRegular', '普通考生计划', { unit: '人', table: 'annual', field: 'planRegular' }),
  metric('planSpecial', '专项计划', { unit: '人', table: 'annual', field: 'planSpecial' }),
  metric('planVeteran', '退役士兵计划', { unit: '人', table: 'annual', field: 'planVeteran' }),
  metric('planSkill', '技能大赛免试计划', { unit: '人', table: 'annual', field: 'planSkill' }),
  metric('applicantsTotal', '报名人数', { unit: '人', table: 'annual', field: 'applicantsTotal', caliber: '第三方统计为主' }),
  metric('approvedTotal', '审核通过人数', { unit: '人', table: 'annual', field: 'approvedTotal', caliber: '官方未公布为主' }),
  metric('admittedTotal', '录取人数', { unit: '人', table: 'annual', field: 'admittedTotal', caliber: '2023 起官方未公布' }),
  metric('admitRateOverall', '整体录取率', { unit: '%', table: 'annual', field: 'admitRateOverall', kind: 'percent' }),
];
// 覆盖率：annual（全部指标），schools/majors 关键列
const coverage = {};
for (const m of metrics) coverage[m.id] = yearCover(annualRows, m.field);
coverage['schoolPlan'] = yearCover(schoolsRows, 'plan');
coverage['schoolApplicants'] = yearCover(schoolsRows, 'applicants');
coverage['schoolAdmitted'] = yearCover(schoolsRows, 'admitted');
coverage['majorPlan'] = yearCover(majorRows, 'planTotal');
coverage['majorApplicants'] = yearCover(majorRows, 'applicants');
coverage['majorAdmitted'] = yearCover(majorRows, 'admitted');
coverage['majorEnglishLine'] = yearCover(majorRows, 'englishLine');
coverage['majorSubjectLine'] = yearCover(majorRows, 'subjectLine');

writeJson(path.join(DATA, 'metrics.json'), { metrics, coverage });

// ---------- 实体字典 ----------
const schoolRowsLatest = {};
for (const r of schoolsRows.slice().sort((a, b) => b.year - a.year)) {
  if (!schoolRowsLatest[r.school]) schoolRowsLatest[r.school] = r;
}
const schoolNames = Object.keys(schoolRowsLatest).sort((a, b) => a.localeCompare(b, 'zh-CN'));
const schoolDict = schoolNames.map((name) => {
  const r = schoolRowsLatest[name];
  return { name, type: latestSchoolType[name] || r.type || null, location: r.location, majorsCount: r.majorsCount };
});
const majorSet = new Map();
for (const r of majorRows) {
  if (!majorSet.has(r.major)) {
    majorSet.set(r.major, { name: r.major, code: r.code || null, years: new Set([r.year]), types: {}, count: 0, planSum: 0 });
  }
  const e = majorSet.get(r.major);
  e.years.add(r.year); e.count++;
  const t = r.type || '未知';
  e.types[t] = (e.types[t] || 0) + (Number(r.planTotal) || 0);
}
const majorDict = [...majorSet.values()].map((e) => ({
  name: e.name,
  code: e.code,
  years: [...e.years].sort(),
  count: e.count,
  planByType: e.types,
})).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
writeJson(path.join(DATA, 'entities.json'), { schools: schoolDict, majors: majorDict });
const examsByYear = Object.fromEntries(examYears.map((y) => [y, examRows.filter((r) => r.year === y).length]));
writeJson(path.join(DATA, 'meta.json'), {
  generatedAt: new Date().toISOString(),
  counts: {
    annual: annualRows.length,
    schools: schoolsRows.length,
    majors: majorRows.length,
    exams: examRows.length,
    transitions: transitionRows.length,
    sources: sourceRows.length,
    checks: checkRows.length,
  },
  majorYears,
  examYears,
  majorsByYear,
  examsByYear,
  schoolYears: [...new Set(schoolsRows.map((r) => r.year))].sort((a, b) => a - b),
});

// ---------- 按年加载器 ----------
const imports = (list, dir, name) => list.map((y) =>
  `  '${y}': () => import('@/content/data/${dir}/${y}.json').then((m) => m.default as ${name}[]),`).join('\n');
const registryTs = `// 由 scripts/build-data.mjs 生成，请勿手改。
import type { ExamRow, MajorRow } from './data-types';

export const majorYears = ${JSON.stringify(majorYears)} as const;
export const examYears = ${JSON.stringify(examYears)} as const;

export const majorTables: Record<string, () => Promise<MajorRow[]>> = {
${imports(majorYears, 'majors', 'MajorRow')}
};

export const examTables: Record<string, () => Promise<ExamRow[]>> = {
${imports(examYears, 'exams', 'ExamRow')}
};
`;
fs.mkdirSync(path.join(ROOT, 'lib'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'lib/data-tables.ts'), registryTs, 'utf8');

// ---------- 文档页 ----------
const report = fs.readFileSync(REPORT, 'utf8').replace(/^\uFEFF/, '');
const section = (start, end) => {
  const a = report.indexOf(start);
  const b = end ? report.indexOf(end, a + start.length) : report.length;
  return a >= 0 ? report.slice(a, b >= 0 ? b : report.length).trim() : '';
};

function parseMdTables(text) {
  const tables = [];
  let cur = null;
  for (const line of text.split(/\r?\n/)) {
    if (line.trim().startsWith('|')) {
      const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((s) => s.trim());
      if (!cur) { cur = { header: cells, rows: [] }; tables.push(cur); }
      else if (cells.every((c) => /^:?-{3,}:?$/.test(c))) continue;
      else cur.rows.push(cells);
    } else cur = null;
  }
  return tables;
}
const mdTable = (header, rows) => {
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n');
};

// A 政策：A1 + A2 拆成 4 张主题表
{
  const aSec = section('# A 政策时间线', '# B 年度总表');
  const tables = parseMdTables(aSec);
  const a1 = tables.find((t) => t.header.includes('文件名称'));
  const a2 = tables.find((t) => t.header.includes('报考条件'));
  const sourceBlock = aSec.slice(aSec.lastIndexOf('## 来源')).trim();
  const intro = aSec.split('## A1')[0].replace(/^#.*\r?\n/, '').trim();
  const idx = (name) => a2.header.indexOf(name);
  const groups = [
    { title: 'A2-1 报考资格与考生类别', fields: ['报考条件', '考生类别'] },
    { title: 'A2-2 报名与资格审核', fields: ['报名平台与时间', '报名费', '资格审核', '志愿数'] },
    { title: 'A2-3 考试科目与时间', fields: ['考试科目与分值', '考试时间'] },
    { title: 'A2-4 录取、学制与费用', fields: ['录取规则', '学制与证书', '学费与资助', '院校管理与重大事件', '来源'] },
  ];
  const parts = [
    '## A1 年度文件表',
    mdTable(a1.header, a1.rows),
    '',
    '## A2 政策要点（按主题拆表）',
    '同一份年度通知的字段较多，按「报考资格 / 报名 / 考试 / 录取与培养」拆为四张表，年份对齐，便于横向比较。',
  ];
  for (const g of groups) {
    parts.push('', `### ${g.title}`, mdTable(['年份', ...g.fields], a2.rows.map((r) => [r[0], ...g.fields.map((f) => r[idx(f)] ?? '')])));
  }
  parts.push('', sourceBlock);
  const fm = `---\ntitle: "A 政策时间线"\ndescription: "2016—2026 年湖北省普通专升本年度文件、报考条件、考试与录取规则"\n---\n\n`;
  fs.mkdirSync(PAGES, { recursive: true });
  fs.writeFileSync(path.join(PAGES, 'policy.md'), intro + String.fromCharCode(10) + String.fromCharCode(10) + parts.join(String.fromCharCode(10)) + String.fromCharCode(10), 'utf8');
}

// H 质量：H 全文 + conflicts 摘要
{
  const hSec = section('# H 数据质量说明', '# 来源清单');
  const body = hSec.replace(/^#\s+.*\r?\n/, '').trim();
  const conflicts = fs.readFileSync(path.join(RAW, 'conflicts.md'), 'utf8').replace(/^\uFEFF/, '');
  const lines = conflicts.split(/\r?\n/);
  const items = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\*\*(C\d{2})\s+(.+?)\*\*\s*$/);
    if (!m) continue;
    let note = '';
    for (let j = i + 1; j < Math.min(i + 10, lines.length); j++) {
      const n = lines[j].match(/^- 说明：(.+)$/);
      if (n) { note = n[1].trim(); break; }
    }
    items.push([m[1], m[2], note]);
  }
  const summary = mdTable(['编号', '冲突', '说明'], items.slice(0, 16));
  const qb = [
    body,
    '',
    '## 口径冲突摘要',
    '',
    '以下为冲突清单的前 16 条；完整 49 条见本地 `_work/raw/conflicts.md`，站点不复制全文。',
    '',
    summary,
  ].join('\n');
  const fm = `---\ntitle: "H 数据质量"\ndescription: "官方未公布字段、第三方依赖、口径冲突、置信度与抽样核验"\n---\n\n`;
  fs.mkdirSync(PAGES, { recursive: true });
  fs.writeFileSync(path.join(PAGES, 'quality.md'), qb + String.fromCharCode(10), 'utf8');
}

console.log('data built', {
  annual: annualRows.length,
  schools: schoolsRows.length,
  majors: majorRows.length,
  exams: examRows.length,
  transitions: transitionRows.length,
  sources: sourceRows.length,
  checks: checkRows.length,
  majorYears,
  examYears,
});