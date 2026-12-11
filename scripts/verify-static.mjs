// 精简静态导出验收：确认核心 5 路由、静态数据与深层详情页完整。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'out');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

ok(fs.existsSync(OUT), 'out/ 不存在，请先运行 npm run build');

const routes = ['index', 'eligible', 'analysis', 'schools', 'majors', 'trends', '404'];
const routeFile = (r) => {
  const html = path.join(OUT, `${r}.html`);
  if (fs.existsSync(html)) return html;
  const dir = path.join(OUT, r, 'index.html');
  return fs.existsSync(dir) ? dir : null;
};
for (const r of routes) ok(Boolean(routeFile(r)), `缺少静态页面 ${r}`);
ok(fs.existsSync(path.join(OUT, '.nojekyll')), '缺少 out/.nojekyll');

for (const f of ['manifest.json', 'schools.json', 'majors.json', 'annual.json', 'transitions.json', 'insights.json', 'vocational.json', 'search-index.json', 'methodology.json', 'plans/2026.json']) {
  ok(fs.existsSync(path.join(OUT, 'data', f)), `缺少静态数据 out/data/${f}`);
}
const profileDir = path.join(OUT, 'data', 'school-profiles');
const profileCount = fs.existsSync(profileDir)
  ? fs.readdirSync(profileDir).filter((f) => f.endsWith('.json')).length
  : 0;
ok(profileCount === 53, `院校档案 JSON 数量异常：期望 53，实际 ${profileCount}`);

const majorIconDir = path.join(OUT, 'icons', 'majors');
const majorIconCount = fs.existsSync(majorIconDir)
  ? fs.readdirSync(majorIconDir).filter((f) => f.endsWith('.svg')).length
  : 0;
ok(majorIconCount === 203, `专业专属图标 SVG 数量异常：期望 203，实际 ${majorIconCount}`);

const catIconDir = path.join(OUT, 'icons', 'categories');
const catIconCount = fs.existsSync(catIconDir)
  ? fs.readdirSync(catIconDir).filter((f) => f.endsWith('.svg')).length
  : 0;
ok(catIconCount === 14, `学科门类图标 SVG 数量异常：期望 14，实际 ${catIconCount}`);
for (const asset of ['logo.svg', 'favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png', 'badges/manifest.json']) {
  ok(fs.existsSync(path.join(OUT, asset)), `缺少静态资源 out/${asset}`);
}

const schools = JSON.parse(fs.readFileSync(path.join(OUT, 'data/schools.json'), 'utf8'));
const majors = JSON.parse(fs.readFileSync(path.join(OUT, 'data/majors.json'), 'utf8'));
ok(schools.length >= 45 && Boolean(routeFile(`schools/${schools[0]?.id}`)), '缺少院校详情页');
ok(majors.length >= 150 && Boolean(routeFile(`majors/${majors[0]?.id}`)), '缺少专业详情页');

const indexHtml = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
ok(indexHtml.includes('2027 湖北专升本'), '首页缺少站点标题');
ok(!indexHtml.includes('localhost:'), '首页含 localhost 引用');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [p];
});
const files = fs.existsSync(OUT) ? walk(OUT) : [];
const sizeMB = Math.round(files.reduce((s, f) => s + fs.statSync(f).size, 0) / 1024 / 1024 * 10) / 10;

if (errors.length) {
  console.error('静态验收失败：');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log('static verify passed', { routes: routes.length, schools: schools.length, majors: majors.length, files: files.length, sizeMB });
