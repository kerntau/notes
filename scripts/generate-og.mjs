// 基于站点 public/logo.svg 几何路径生成 1200×630 Open Graph 社交分享图（public/og-image.png）。
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'og-image.png');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <linearGradient id="canvasBg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0B1930" />
      <stop offset="55%" stop-color="#10294E" />
      <stop offset="100%" stop-color="#173D78" />
    </linearGradient>
    <radialGradient id="glowBlue" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(960 120) rotate(135) scale(520 380)">
      <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#3B82F6" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glowGold" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(210 560) rotate(-25) scale(420 260)">
      <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="logoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB" />
      <stop offset="100%" stop-color="#0E3AA8" />
    </linearGradient>
    <linearGradient id="logoGold" x1="12" y1="34" x2="52" y2="12" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FDE047" />
      <stop offset="100%" stop-color="#F59E0B" />
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#FFFFFF" stroke-opacity="0.045" stroke-width="1" />
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="url(#canvasBg)" />
  <rect width="1200" height="630" fill="url(#grid)" />
  <rect width="1200" height="630" fill="url(#glowBlue)" />
  <rect width="1200" height="630" fill="url(#glowGold)" />
  <rect x="28" y="28" width="1144" height="574" rx="20" stroke="#FFFFFF" stroke-opacity="0.1" stroke-width="1.5" />

  <!-- 右侧大尺寸站点 Logo 徽标 -->
  <g transform="translate(836 168)">
    <rect x="-24" y="-24" width="288" height="288" rx="64" fill="#FFFFFF" fill-opacity="0.05" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1.5" />
    <g transform="scale(3.75)">
      <rect width="64" height="64" rx="15" fill="url(#logoBg)" />
      <rect x="12" y="43" width="10" height="9" rx="2.8" fill="#93C5FD" />
      <rect x="27" y="36" width="10" height="16" rx="2.8" fill="#DBEAFE" />
      <rect x="42" y="29" width="10" height="23" rx="2.8" fill="#FFFFFF" />
      <path d="M14.5 31.8L48 16.1" stroke="url(#logoGold)" stroke-width="3.8" stroke-linecap="round" />
      <path d="M39.7 13.2L48.5 15.8L44.9 24.3" stroke="url(#logoGold)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" />
    </g>
  </g>

  <!-- 左上角品牌眉标 -->
  <g transform="translate(84 96)">
    <g transform="scale(0.6875)">
      <rect width="64" height="64" rx="15" fill="url(#logoBg)" />
      <rect x="12" y="43" width="10" height="9" rx="2.8" fill="#93C5FD" />
      <rect x="27" y="36" width="10" height="16" rx="2.8" fill="#DBEAFE" />
      <rect x="42" y="29" width="10" height="23" rx="2.8" fill="#FFFFFF" />
      <path d="M14.5 31.8L48 16.1" stroke="url(#logoGold)" stroke-width="3.8" stroke-linecap="round" />
      <path d="M39.7 13.2L48.5 15.8L44.9 24.3" stroke="url(#logoGold)" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" />
    </g>
    <text x="58" y="30" fill="#93C5FD" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="22" font-weight="600" letter-spacing="1">
      HUBEI ZSB · 公益开源招考数据平台
    </text>
  </g>

  <!-- 主标题与副标题 -->
  <text x="84" y="246" fill="#FFFFFF" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="58" font-weight="700" letter-spacing="1">
    2027 湖北专升本招考实录
  </text>
  <text x="84" y="316" fill="#CBD5E1" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="30" font-weight="400">
    院校 · 专业 · 报录比 · 分数线全景查询
  </text>

  <rect x="84" y="352" width="76" height="5" rx="2.5" fill="url(#logoGold)" />

  <!-- 核心数据标签胶囊 -->
  <g transform="translate(84 402)">
    <rect x="0" y="0" width="212" height="86" rx="12" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1" />
    <text x="20" y="37" fill="#FDE047" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="28" font-weight="700">48 所</text>
    <text x="20" y="65" fill="#CBD5E1" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15">2026 在招（公17 · 民31）</text>

    <rect x="228" y="0" width="212" height="86" rx="12" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1" />
    <text x="248" y="37" fill="#FFFFFF" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="28" font-weight="700">203 个</text>
    <text x="248" y="65" fill="#CBD5E1" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15">本科专业 · 811 专科目录</text>

    <rect x="456" y="0" width="216" height="86" rx="12" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.14" stroke-width="1" />
    <text x="476" y="37" fill="#34D399" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="28" font-weight="700">2016–2026</text>
    <text x="476" y="65" fill="#CBD5E1" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15">11 年计划 · 网报 · 控制线</text>
  </g>

  <text x="84" y="556" fill="#94A3B8" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="18">
    按专科专业查明确可报 · 同考专业课择校分析 · CC BY-NC-SA 4.0 免费开放
  </text>
</svg>`;

await sharp(Buffer.from(svg), { density: 144 })
  .resize(1200, 630)
  .png({ compressionLevel: 9, palette: true, quality: 92 })
  .toFile(OUT);

const stat = fs.statSync(OUT);
console.log(`OG image generated: ${OUT} (${(stat.size / 1024).toFixed(1)} KB)`);
