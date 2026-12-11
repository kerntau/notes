// 为全部 203 个本科专业与 14 个学科门类逐一生成简约现代渐变微立体 SVG 图标。
// 内置双门禁：100% 覆盖校验 + 203/203 图形内容零重复校验。
// 用法：node scripts/build-major-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { renderIconSvg } from './icons/renderer.mjs';
import { ENGINEERING_ICONS } from './icons/engineering.mjs';
import { ARTS_ICONS } from './icons/arts.mjs';
import { MANAGEMENT_ICONS } from './icons/management.mjs';
import { MED_LIT_ECON_ICONS } from './icons/med-lit-econ.mjs';
import { CATEGORY_ICONS, SCI_EDU_OTHER_ICONS } from './icons/sci-edu-other.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const MAJORS_PATH = path.join(ROOT, 'public/data/majors.json');
const OUT_MAJORS = path.join(ROOT, 'public/icons/majors');
const OUT_CATS = path.join(ROOT, 'public/icons/categories');
const CODE_OUT_MANIFEST = path.join(ROOT, 'lib/zsb/major-icon-map.ts');

const ALL_SPECS = {
  ...ENGINEERING_ICONS,
  ...ARTS_ICONS,
  ...MANAGEMENT_ICONS,
  ...MED_LIT_ECON_ICONS,
  ...SCI_EDU_OTHER_ICONS,
};

const CAT_SLUG = {
  哲学: 'philosophy',
  经济学: 'economics',
  法学: 'law',
  教育学: 'education',
  文学: 'literature',
  历史学: 'history',
  理学: 'science',
  工学: 'engineering',
  农学: 'agriculture',
  医学: 'medicine',
  军事学: 'military',
  管理学: 'management',
  艺术学: 'art',
  交叉学科: 'interdisciplinary',
};

function main() {
  const majors = JSON.parse(fs.readFileSync(MAJORS_PATH, 'utf8'));
  const missing = [];
  const bodyHashMap = new Map();
  const duplicates = [];

  fs.rmSync(OUT_MAJORS, { recursive: true, force: true });
  fs.rmSync(OUT_CATS, { recursive: true, force: true });
  fs.mkdirSync(OUT_MAJORS, { recursive: true });
  fs.mkdirSync(OUT_CATS, { recursive: true });

  const nameToId = {};

  for (const m of majors) {
    const spec = ALL_SPECS[m.name];
    if (!spec) {
      missing.push(`${m.name} (${m.id})`);
      continue;
    }
    const bodyKey = crypto.createHash('sha256').update(spec.body.replace(/\s+/g, ' ').trim()).digest('hex');
    if (bodyHashMap.has(bodyKey)) {
      duplicates.push(`${m.name} 与 ${bodyHashMap.get(bodyKey)} 图形重复`);
    } else {
      bodyHashMap.set(bodyKey, m.name);
    }

    const svg = renderIconSvg(spec.palette, spec.body);
    fs.writeFileSync(path.join(OUT_MAJORS, `${m.id}.svg`), svg, 'utf8');
    nameToId[m.name] = m.id;
  }

  if (missing.length > 0) {
    throw new Error(`以下 ${missing.length} 个专业缺少专属图标定义：\n${missing.join('\n')}`);
  }
  if (duplicates.length > 0) {
    throw new Error(`发现 ${duplicates.length} 组重复图形：\n${duplicates.join('\n')}`);
  }

  // 生成 14 个学科门类专属微立体图标
  for (const [catName, slug] of Object.entries(CAT_SLUG)) {
    const spec = CATEGORY_ICONS[catName];
    if (!spec) throw new Error(`缺少学科门类图标：${catName}`);
    const svg = renderIconSvg(spec.palette, spec.body);
    fs.writeFileSync(path.join(OUT_CATS, `${slug}.svg`), svg, 'utf8');
  }

  // 生成轻量静态 TS 映射（仅约 5KB，零 SVG 字符串进 JS bundle）
  const tsLines = [
    '// 由 scripts/build-major-icons.mjs 自动生成，请勿手改。',
    `export const MAJOR_ICON_ID_BY_NAME: Record<string, string> = ${JSON.stringify(nameToId, null, 2)};`,
    `export const CATEGORY_ICON_SLUG: Record<string, string> = ${JSON.stringify(CAT_SLUG, null, 2)};`,
    '',
  ];
  fs.writeFileSync(CODE_OUT_MANIFEST, tsLines.join('\n'), 'utf8');

  console.log('Major icons built & verified:', {
    majors: majors.length,
    uniqueBodies: bodyHashMap.size,
    categories: Object.keys(CAT_SLUG).length,
  });
}

main();
