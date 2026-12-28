// 静态导出验收，核对可独立访问的档案、公开数据与收录地址。
import fs from 'node:fs';
import path from 'node:path';
import { majorCategory } from './build/helpers.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'out');
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

ok(fs.existsSync(OUT), 'out/ 不存在，请先运行 npm run build');

const routes = ['index', 'eligible', 'analysis', 'schools', 'majors', 'trends', 'eligible/quotas', 'trends/scores', '404'];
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
const annual = JSON.parse(fs.readFileSync(path.join(OUT, 'data/annual.json'), 'utf8'));
for (const [kind, rows] of [['schools', schools], ['majors', majors]]) {
  for (const { id } of rows) ok(routeFile(`${kind}/${id}`), `缺少招生档案 ${kind}/${id}`);
}
const categories = new Map();
const missingCodes = [];
for (const { year } of annual) {
  ok(routeFile('trends/' + year), `缺少 ${year} 年政策`);
  ok(fs.existsSync(path.join(OUT, 'data/lookup', year + '.json')), `缺少 ${year} 年查询索引`);
  const rows = JSON.parse(fs.readFileSync(path.join(OUT, 'data/plans', year + '.json'), 'utf8'));
  for (const row of rows) {
    if (!row.code) {
      missingCodes.push(row);
      continue;
    }
    const category = majorCategory(row.code);
    ok(row.majorCategory === category, `${year} 年${row.school}${row.major}的门类与代码不符`);
    if (!category) continue;
    if (!categories.has(row.majorId)) categories.set(row.majorId, new Set());
    categories.get(row.majorId).add(category);
  }
}
for (const row of missingCodes) {
  const known = categories.get(row.majorId);
  const expected = known?.size === 1 ? [...known][0] : null;
  ok(row.majorCategory === expected, `${row.year} 年${row.school}${row.major}缺少代码，门类应取历年唯一值或留空`);
}

const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://cot.wiki').origin;
const base = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/^\/+|\/+$/g, '');
const site = origin + (base ? '/' + base : '');
const robots = fs.readFileSync(path.join(OUT, 'robots.txt'), 'utf8');
ok(robots.includes('Sitemap: ' + site + '/sitemap.xml'), 'robots.txt 的站点地图地址不一致');
const xml = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
const locations = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
const sitemap = new Set(locations);
ok(sitemap.size === locations.length, '站点地图有重复项');

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [p];
});
const files = fs.existsSync(OUT) ? walk(OUT) : [];
const sizeMB = Math.round(files.reduce((s, f) => s + fs.statSync(f).size, 0) / 1024 / 1024 * 10) / 10;

const titles = new Set();
const descriptions = new Set();
for (const file of files.filter((name) => name.endsWith('.html'))) {
  const html = fs.readFileSync(file, 'utf8');
  const rel = path.relative(OUT, file).split(path.sep).join('/');
  if (/^(404[./]|_not-found\/)/.test(rel)) {
    ok(/<meta name="robots" content="[^"]*noindex/.test(html), `错误页未取消索引 ${rel}`);
    continue;
  }
  const url = site + '/' + rel.replace(/index\.html$/, '');
  ok(sitemap.delete(url), `站点地图缺失 ${url}`);
  ok(html.includes(`<link rel="canonical" href="${url}"`), `规范地址错误 ${rel}`);
  ok(html.includes(`<meta property="og:url" content="${url}"`), `分享地址错误 ${rel}`);
  ok(html.includes('<meta name="twitter:image"') && html.includes('<meta property="og:image"'), `分享图片缺失 ${rel}`);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  ok(title && !titles.has(title), `标题缺失或重复 ${rel}`);
  ok(description && !descriptions.has(description), `摘要缺失或重复 ${rel}`);
  titles.add(title);
  descriptions.add(description);
  ok(html.match(/<h1[ >]/g)?.length === 1, `一级标题异常 ${rel}`);
  const graph = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
  ok(graph && JSON.parse(graph)['@graph']?.some((node) => node.url === url), `结构化数据缺失或地址错误 ${rel}`);
}
ok(!sitemap.size, `站点地图含未生成的页面：${[...sitemap].slice(0, 3).join('、')}`);

if (errors.length) {
  console.error('静态验收失败：');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log('static verify passed', { routes: titles.size, schools: schools.length, majors: majors.length, files: files.length, sizeMB });
