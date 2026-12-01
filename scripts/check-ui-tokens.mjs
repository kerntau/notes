#!/usr/bin/env node
// 界面守卫：字号、圆角、版心宽度与组件库只允许走现代湖北政务 × Base UI 令牌体系。
// 命中即失败，避免回流旧组件库（antd / semi-ui）及 text-[Npx] / rounded-2xl / 硬编码色值等散落取值。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOTS = ['app', 'components'];
const SKIP_DIRS = new Set(['node_modules', '.next', 'out', 'ui']);

/** 版心只允许三档令牌；表格单元格等窄列宽度不受限制。 */
const wideMaxWidth = (line) => {
  const match = line.match(/max-w-\[(\d+)px\]/);
  return Boolean(match && Number(match[1]) >= 700);
};

const RULES = [
  { name: '字号写死', test: /text-\[\d+px\]/ },
  { name: '圆角越级', test: /rounded-(2xl|3xl)\b/ },
  { name: '版心写死', test: /max-w-\[\d+px\]/, when: wideMaxWidth },
  { name: '旧组件库回流', test: /@\/components\/tremor|from ['"]antd['"]|from ['"]@douyinfe\/semi-ui(?:\/[^'"]*)?['"]/ },
  { name: '硬编码色值', test: /(?:bg|text|border)-\[#[0-9a-fA-F]{3,8}\]/ },
  { name: '箭头图标不统一（统一使用 ActionLink / ChevronRight）', test: /\bArrowRight\b/ },
  { name: '外链图标散写（统一使用 ExternalActionLink）', test: /\bExternalLink\b/ },
  { name: '表格原语散写（统一使用 DataTable）', test: /<Table\b/ },
  { name: '折叠栏内联覆盖（统一使用 Collapsible 原语）', test: /\[&_\.(?:ant|semi)-collapse-/ },
];

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (name.endsWith('.tsx')) out.push(full);
  }
  return out;
}

const hits = [];
for (const root of ROOTS) {
  for (const file of walk(root)) {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, index) => {
      for (const rule of RULES) {
        if (!rule.test.test(line)) continue;
        if (rule.when && !rule.when(line)) continue;
        hits.push({ file: relative(process.cwd(), file), line: index + 1, rule: rule.name, text: line.trim().slice(0, 120) });
      }
    });
  }
}

if (hits.length) {
  console.error(`界面令牌检查未通过：${hits.length} 处`);
  for (const hit of hits) console.error(`  ${hit.file}:${hit.line} [${hit.rule}] ${hit.text}`);
  process.exit(1);
}
console.log('界面令牌检查通过');
