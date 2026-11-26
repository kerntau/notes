// 静态导出验收：路由、数据资源、Worker、深层详情页与资源路径。
// 用法：npm run build && npm run verify:static
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'out');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

ok(fs.existsSync(OUT), 'out/ 不存在，请先运行 npm run build');

const routes = ['index', 'explore', 'dashboard', 'schools', 'majors', 'compare', 'trends', 'policy', 'quality', 'sources', 'transitions', 'annual', 'exams', 'docs', 'docs/majors', '404'];
const routeFile = (r) => {
  const html = path.join(OUT, `${r}.html`);
  if (fs.existsSync(html)) return html;
  const dir = path.join(OUT, r, 'index.html');
  if (fs.existsSync(dir)) return dir;
  return null;
};
for (const r of routes) {
  ok(Boolean(routeFile(r)), `缺少静态页面 out/${r}.html 或 out/${r}/index.html`);
}
ok(fs.existsSync(path.join(OUT, '.nojekyll')), '缺少 out/.nojekyll（GitHub Pages 会忽略 _next）');

const dataFiles = ['manifest.json', 'annual.json', 'schools.json', 'majors.json', 'policy.json', 'quality.json', 'dictionary.json', 'indexes/values.json', 'indexes/school-years.json', 'indexes/major-schools.json', 'plans/2026.json', 'exams/2026.json', 'support/checks.json', 'support/sources.json', 'support/transitions.json', 'support/exam-dates.json'];
for (const f of dataFiles) {
  ok(fs.existsSync(path.join(OUT, 'data/v1', f)), `缺少发布层数据 out/data/v1/${f}`);
}
ok(fs.existsSync(path.join(OUT, 'workers/bi-worker.js')), '缺少 Worker out/workers/bi-worker.js');
for (const r of ['explore', 'dashboard', 'schools', 'majors', 'compare', 'trends']) {
  ok(fs.existsSync(path.join(OUT, r, `__next.${r}.__PAGE__.txt`)), `缺少 RSC 预取文件 out/${r}/__next.${r}.__PAGE__.txt`);
}

let manifest = null;
try {
  manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'data/v1/manifest.json'), 'utf8'));
} catch {
  errors.push('manifest.json 无法解析');
}
if (manifest) {
  ok(manifest.schemaVersion === 1, 'manifest.schemaVersion 不是 1');
  ok(typeof manifest.version === 'string' && manifest.version.length >= 8, 'manifest.version 缺失');
  ok(manifest.counts.plans === 6261, `分专业计划数应为 6261，实际 ${manifest.counts.plans}`);
  ok(manifest.counts.exams === 3356, `考试科目数应为 3356，实际 ${manifest.counts.exams}`);
  ok(manifest.counts.schoolEntities === 53, `院校实体数应为 53，实际 ${manifest.counts.schoolEntities}`);

  const schools = JSON.parse(fs.readFileSync(path.join(OUT, 'data/v1/dimensions/schools.json'), 'utf8'));
  const majors = JSON.parse(fs.readFileSync(path.join(OUT, 'data/v1/dimensions/majors.json'), 'utf8'));
  const sid = schools[0]?.id;
  const mid = majors[0]?.id;
  ok(Boolean(sid) && Boolean(routeFile(`schools/${sid}`)), `缺少院校详情页 ${sid}`);
  ok(Boolean(mid) && Boolean(routeFile(`majors/${mid}`)), `缺少专业详情页 ${mid}`);
  ok(Boolean(sid) && fs.existsSync(path.join(OUT, 'schools', sid, '__next.schools.$d$id.__PAGE__.txt')), `缺少院校详情 RSC 预取 ${sid}`);
  ok(Boolean(mid) && fs.existsSync(path.join(OUT, 'majors', mid, '__next.majors.$d$id.__PAGE__.txt')), `缺少专业详情 RSC 预取 ${mid}`);
  for (const f of manifest.files ?? []) {
    ok(fs.existsSync(path.join(OUT, 'data/v1', f.path)), `manifest 列出的数据文件缺失：${f.path}`);
  }
}

const indexHtml = path.join(OUT, 'index.html');
if (fs.existsSync(indexHtml)) {
  const html = fs.readFileSync(indexHtml, 'utf8');
  ok(html.includes('湖北专升本数据站'), '首页 HTML 缺少站点标题');
  ok(!html.includes('localhost:'), '首页 HTML 含 localhost 资源路径');
  ok(html.includes('/_next/'), '首页 HTML 未引用 /_next/ 静态资源');
}

const exploreHtml = path.join(OUT, 'explore.html');
if (fs.existsSync(exploreHtml)) {
  const html = fs.readFileSync(exploreHtml, 'utf8');
  ok(html.includes('数据探索'), '数据探索 HTML 缺少标题');
}

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [p];
});
const outFiles = fs.existsSync(OUT) ? walk(OUT) : [];
const bytes = outFiles.reduce((s, f) => s + fs.statSync(f).size, 0);

if (errors.length) {
  console.error('静态验收失败：');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log('static verify passed', {
  files: outFiles.length,
  sizeMB: Math.round(bytes / 1024 / 1024 * 10) / 10,
  version: manifest?.version,
  routes: routes.length,
  dataFiles: dataFiles.length,
});
