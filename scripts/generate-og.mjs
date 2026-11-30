// 基于现代数据编辑视觉体系生成 1200×630 Open Graph 社交分享图（public/og-image.png）。
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'og-image.png');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#E3E4E2" stroke-width="1" />
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="#F7F7F5" />
  <rect width="1200" height="630" fill="url(#grid)" />

  <!-- 顶部 6px 墨色与钴蓝数据标尺 -->
  <rect x="0" y="0" width="840" height="6" fill="#0E0F11" />
  <rect x="840" y="0" width="360" height="6" fill="#2B4EFF" />

  <!-- 左上角扁平品牌标记与眉标 -->
  <g transform="translate(80 76)">
    <g transform="scale(0.6875)">
      <rect width="64" height="64" rx="4" fill="#0E0F11" />
      <rect x="12" y="44" width="40" height="3" fill="#5A5F66" />
      <rect x="12" y="34" width="10" height="10" fill="#F4F4F2" />
      <rect x="27" y="25" width="10" height="19" fill="#F4F4F2" />
      <rect x="42" y="15" width="10" height="29" fill="#2B4EFF" />
      <rect x="12" y="15" width="10" height="3" fill="#2B4EFF" />
    </g>
    <text x="60" y="29" fill="#5A5F66" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="20" font-weight="600" letter-spacing="1.5">
      HUBEI ZSB 2027 / 公益开源招考数据实录
    </text>
  </g>

  <!-- 右侧大尺寸扁平品牌印记与坐标线 -->
  <g transform="translate(876 128)">
    <rect x="0" y="0" width="244" height="244" fill="#FFFFFF" stroke="#C9CBC7" stroke-width="1.5" />
    <g transform="translate(26 26) scale(3)">
      <rect width="64" height="64" rx="4" fill="#0E0F11" />
      <rect x="12" y="44" width="40" height="3" fill="#5A5F66" />
      <rect x="12" y="34" width="10" height="10" fill="#F4F4F2" />
      <rect x="27" y="25" width="10" height="19" fill="#F4F4F2" />
      <rect x="42" y="15" width="10" height="29" fill="#2B4EFF" />
      <rect x="12" y="15" width="10" height="3" fill="#2B4EFF" />
    </g>
    <text x="0" y="274" fill="#6B7078" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="14" font-weight="500" letter-spacing="1">
      HUBEI PROVINCE / 11 CITIES / 48 ACTIVE
    </text>
  </g>

  <!-- 主标题与副标题 -->
  <text x="80" y="226" fill="#0E0F11" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="56" font-weight="700">
    2027 湖北专升本招考实录
  </text>
  <text x="80" y="290" fill="#5A5F66" font-family="Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif" font-size="26" font-weight="400">
    院校库 / 专业库 / 可报检索 / 报录比与分数线档案
  </text>

  <line x1="80" y1="338" x2="790" y2="338" stroke="#0E0F11" stroke-width="2" />

  <!-- 通栏细线核心统计带（无圆角卡片套娃） -->
  <g transform="translate(80 374)">
    <text x="0" y="22" fill="#6B7078" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15" font-weight="500">在招本科高校</text>
    <text x="0" y="72" fill="#0E0F11" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="40" font-weight="700">48 所</text>
    <text x="0" y="102" fill="#5A5F66" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15">公办 17 所 / 民办 31 所</text>

    <line x1="230" y1="6" x2="230" y2="108" stroke="#C9CBC7" stroke-width="1" />

    <text x="260" y="22" fill="#6B7078" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15" font-weight="500">本科与专科目录</text>
    <text x="260" y="72" fill="#2B4EFF" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="40" font-weight="700">203 个</text>
    <text x="260" y="102" fill="#5A5F66" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15">覆盖 811 个专科标准专业</text>

    <line x1="510" y1="6" x2="510" y2="108" stroke="#C9CBC7" stroke-width="1" />

    <text x="540" y="22" fill="#6B7078" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15" font-weight="500">历年招考跨度</text>
    <text x="540" y="72" fill="#0E0F11" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="40" font-weight="700">2016–2026</text>
    <text x="540" y="102" fill="#5A5F66" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="15">11 年计划、网报与单科控线</text>
  </g>

  <line x1="80" y1="532" x2="1120" y2="532" stroke="#E3E4E2" stroke-width="1" />

  <text x="80" y="574" fill="#6B7078" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="17">
    按专科专业查明确可报  |  同考专业课择校分析  |  CC BY-NC-SA 4.0 免费开放
  </text>
</svg>`;

await sharp(Buffer.from(svg), { density: 144 })
  .resize(1200, 630)
  .png({ compressionLevel: 9, palette: true, quality: 92 })
  .toFile(OUT);

const stat = fs.statSync(OUT);
console.log(`OG image generated: ${OUT} (${(stat.size / 1024).toFixed(1)} KB)`);
