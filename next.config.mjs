import { existsSync, readFileSync } from 'node:fs';

const rawBase = process.env.NEXT_PUBLIC_BASE_PATH || '';
const basePath = rawBase && rawBase !== '/' ? `/${rawBase.replace(/^\/+|\/+$/g, '')}` : '';

// 静态页面使用与构建数据相同的版本号，首屏查询无需串行请求清单。
const manifestFile = new URL('./public/data/manifest.json', import.meta.url);
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {};

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  basePath: basePath || undefined,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_DATA_VERSION: manifest.version || '',
    NEXT_PUBLIC_MEDIA_VERSION: manifest.mediaVersion || '',
  },
  experimental: {
    agentUpgrade: 'security',
    // 禁用跨 chunk 单字母导出名混淆，防止滚动发版或 WebView 混用新旧分块时触发 (0, T.s) is not a function
    turbopackMangleExportNames: false,
  },
};

export default config;
