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

for (const f of ['manifest.json', 'schools.json', 'majors.json', 'annual.json', 'transitions.json', 'insights.json', 'vocational.json', 'plans/2026.json']) {
  ok(fs.existsSync(path.join(OUT, 'data', f)), `缺少静态数据 out/data/${f}`);
}
for (const asset of ['logo.svg', 'og-image.png', 'favicon.ico', 'favicon-32x32.png', 'favicon-48x48.png', 'favicon-192x192.png', 'apple-touch-icon.png', 'badges/manifest.json']) {
  ok(fs.existsSync(path.join(OUT, asset)), `缺少静态资源 out/${asset}`);
}

const schools = JSON.parse(fs.readFileSync(path.join(OUT, 'data/schools.json'), 'utf8'));
const majors = JSON.parse(fs.readFileSync(path.join(OUT, 'data/majors.json'), 'utf8'));
ok(schools.length >= 45 && Boolean(routeFile(`schools/${schools[0]?.id}`)), '缺少院校详情页');
ok(majors.length >= 150 && Boolean(routeFile(`majors/${majors[0]?.id}`)), '缺少专业详情页');

const indexHtml = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
ok(indexHtml.includes('2027 湖北专升本招考实录'), '首页缺少站点标题');
ok(indexHtml.includes('<main '), '首页缺少语义化 <main> 地标');
ok(!indexHtml.includes('localhost:'), '首页含 localhost 引用');
ok(indexHtml.includes('rel="canonical"'), '首页缺少 canonical 链接');
ok(indexHtml.includes('name="theme-color"'), '首页缺少 theme-color 元标签');
ok(indexHtml.includes('property="og:image"'), '首页缺少 og:image 社交卡片标签');
ok(indexHtml.includes('application/ld+json'), '首页缺少 JSON-LD 结构化数据');
ok(indexHtml.includes('2027 湖北专升本常见问题'), '首页缺少与 FAQPage 一致的可见 FAQ 内容');
const notFoundHtml = fs.readFileSync(routeFile('404'), 'utf8');
ok(notFoundHtml.includes('noindex'), '404 页面缺少 noindex 元标签');

ok(fs.existsSync(path.join(OUT, 'robots.txt')), '缺少 out/robots.txt');
ok(fs.existsSync(path.join(OUT, 'sitemap.xml')), '缺少 out/sitemap.xml');
ok(fs.existsSync(path.join(OUT, 'llms.txt')), '缺少 out/llms.txt');
if (fs.existsSync(path.join(OUT, 'llms.txt'))) {
  const llmsTxt = fs.readFileSync(path.join(OUT, 'llms.txt'), 'utf8');
  ok(!llmsTxt.includes('localhost:'), 'llms.txt 含 localhost 引用');
  ok(llmsTxt.includes(`/schools/${schools[0]?.id}/`), 'llms.txt 缺少院校链接');
}
if (fs.existsSync(path.join(OUT, 'sitemap.xml'))) {
  const sitemapXml = fs.readFileSync(path.join(OUT, 'sitemap.xml'), 'utf8');
  ok(!sitemapXml.includes('localhost:'), 'sitemap.xml 含 localhost 引用');
  ok(sitemapXml.includes(`/schools/${schools[0]?.id}/`), 'sitemap.xml 缺少院校详情页 URL');
  ok(sitemapXml.includes(`/majors/${majors[0]?.id}/`), 'sitemap.xml 缺少专业详情页 URL');
}
const schoolsHtml = fs.readFileSync(routeFile('schools'), 'utf8');
ok(schoolsHtml.includes(`/schools/${schools[0]?.id}`), '院校库静态 HTML 缺少直出院校内链');
const eligibleHtml = fs.readFileSync(routeFile('eligible'), 'utf8');
ok(eligibleHtml.includes('查可报常见问题'), '查可报页面静态 HTML 缺少导引与 FAQ 内容');
const analysisHtml = fs.readFileSync(routeFile('analysis'), 'utf8');
ok(analysisHtml.includes('湖北专升本择校常见问题'), '择校分析页面静态 HTML 缺少基准说明与 FAQ 内容');
const trendsHtml = fs.readFileSync(routeFile('trends'), 'utf8');
ok(trendsHtml.includes('2026 分专业录取分数线') && trendsHtml.includes('2016—2026 湖北专升本院校变迁记录'), '政策趋势页静态 HTML 缺少多标签完整内容');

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
