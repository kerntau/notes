#!/usr/bin/env node
// 构建期静态图片瘦身：使用 sharp 将 public/badges/ 与 public/images/ 转为高质量 WebP（保留原文件作为兜底）。
// 用法：node scripts/optimize-images.mjs

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const TARGETS = [
  { dir: path.join(ROOT, 'public/badges'), maxWidth: 192, quality: 82 },
  { dir: path.join(ROOT, 'public/images'), maxWidth: 1600, quality: 80 },
];

const SRC_EXT = /\.(?:jpe?g|png)$/i;

let converted = 0;
let skipped = 0;
let savedBytes = 0;

for (const { dir, maxWidth, quality } of TARGETS) {
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir)) {
    if (!SRC_EXT.test(name)) continue;
    const src = path.join(dir, name);
    const dest = path.join(dir, name.replace(SRC_EXT, '.webp'));
    const srcStat = fs.statSync(src);

    if (fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= srcStat.mtimeMs) {
      skipped += 1;
      continue;
    }

    await sharp(src)
      .resize({ width: maxWidth, withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toFile(dest);

    const destStat = fs.statSync(dest);
    savedBytes += Math.max(0, srcStat.size - destStat.size);
    converted += 1;
  }
}

console.log('images optimized', {
  converted,
  skipped,
  savedKB: Math.round(savedBytes / 1024),
});
