// 站点静态数据总构建入口：将 content/data 与 content/profiles 生成至 public/data/。
// 用法：node scripts/build-site-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  BADGE_MANIFEST_PATH,
  OUT_DIR,
  createStableIdAllocator,
  ensureDir,
  readJson,
  readJsonOpt,
} from './build/helpers.mjs';
import { loadSchoolProfiles } from './build/profiles.mjs';
import { buildEntitiesAndPlans } from './build/schools-majors.mjs';
import { buildAnnualAndInsights } from './build/insights.mjs';
import { buildSearchIndex } from './build/search-index.mjs';
import { prepareMedia } from './build/responsive-media.mjs';
import { packPlans } from '../lib/zsb/plan-archive.mjs';

const badgeManifest = fs.existsSync(BADGE_MANIFEST_PATH)
  ? JSON.parse(fs.readFileSync(BADGE_MANIFEST_PATH, 'utf8'))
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
const vocationalCatalog = readJsonOpt('vocational-catalog.json', { source: '', count: 0, items: [] });
const plansRaw = meta.majorYears.flatMap((y) => readJson(`majors/${y}.json`));
const examsRaw = meta.examYears.flatMap((y) => readJson(`exams/${y}.json`));

const policyByYear = new Map(policiesRaw.map((p) => [Number(p.year), p]));
const stableId = createStableIdAllocator();

const schoolNames = [...new Set([
  ...schoolsRaw.map((r) => canonicalSchool(r.school)),
  ...plansRaw.map((r) => canonicalSchool(r.school)),
  ...examsRaw.map((r) => canonicalSchool(r.school)),
])].sort((a, b) => a.localeCompare(b, 'zh-CN'));
const schoolIdByName = new Map(schoolNames.map((n) => [n, stableId('sch', n)]));

const majorNames = [...new Set(plansRaw.map((r) => String(r.major ?? '').trim()).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'zh-CN'));
const majorIdByName = new Map(majorNames.map((n) => [n, stableId('maj', n)]));

// 加载并校验 53 校双源融合档案
const { hotById: profileHotById, detailById: profileDetailById, methodology } = loadSchoolProfiles(
  schoolIdByName,
  canonicalSchool,
);

const { allPlans, schools, majors, transitions, scoresBySchoolId } = buildEntitiesAndPlans({
  schoolsRaw,
  plansRaw,
  examsRaw,
  transitionsRaw,
  majorApplicantsMap,
  scores2026Raw,
  badgeManifest,
  schoolNames,
  schoolIdByName,
  majorIdByName,
  canonicalSchool,
  profileHotById,
});

const { annual, insights } = buildAnnualAndInsights({
  meta,
  annualRaw,
  schoolsRaw,
  policyByYear,
  allPlans,
  schools,
  majors,
  scoresBySchoolId,
});

const searchIndex = buildSearchIndex({ schools, majors, vocationalCatalog });

// 写入 public/data/（热索引 + 分年计划 + 53 份独立冷档案 + 统一搜索索引）
fs.rmSync(OUT_DIR, { recursive: true, force: true });
ensureDir(path.join(OUT_DIR, 'plans'));
ensureDir(path.join(OUT_DIR, 'lookup'));
ensureDir(path.join(OUT_DIR, 'school-profiles'));

const write = (rel, obj) => {
  const text = JSON.stringify(obj);
  fs.writeFileSync(path.join(OUT_DIR, rel), text, 'utf8');
  return text;
};

const hash = crypto.createHash('sha256');
hash.update(write('schools.json', schools));
hash.update(write('majors.json', majors));
hash.update(write('annual.json', annual));
hash.update(write('transitions.json', transitions));
hash.update(write('insights.json', insights));
hash.update(write('vocational.json', vocationalCatalog));
hash.update(write('search-index.json', searchIndex));
hash.update(write('contacts.json', schools.map(({ id, website, zsbWebsite, admissionsPhone, phoneHours, topWarnings }) => (
  { id, website, zsbWebsite, admissionsPhone, phoneHours, topWarnings }
))));
if (methodology) hash.update(write('methodology.json', methodology));

for (const y of meta.majorYears) {
  const rows = allPlans.filter((p) => p.year === y);
  hash.update(write(`plans/${y}.json`, rows));
  hash.update(write(`lookup/${y}.json`, packPlans(rows)));
}

for (const [schoolId, detail] of profileDetailById.entries()) {
  hash.update(write(`school-profiles/${schoolId}.json`, detail));
}

const version = hash.digest('hex').slice(0, 10);
const mediaVersion = await prepareMedia(schools, OUT_DIR);
write('manifest.json', {
  version,
  mediaVersion,
  generatedAt: meta.generatedAt,
  years: meta.majorYears,
  counts: {
    schools: schools.length,
    activeSchools2026: schools.filter((s) => s.isActive2026).length,
    schoolProfiles: profileDetailById.size,
    majors: majors.length,
    plans: allPlans.length,
    annual: annual.length,
    transitions: transitions.length,
  },
});

console.log('site data built', {
  version,
  schools: schools.length,
  active2026: schools.filter((s) => s.isActive2026).length,
  profiles: profileDetailById.size,
  majors: majors.length,
  plans: allPlans.length,
  searchEntries: searchIndex.schools.length + searchIndex.majors.length + searchIndex.juniors.length,
});
