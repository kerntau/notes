/** @type {import('next').NextConfig} */
const rawBase = process.env.NEXT_PUBLIC_BASE_PATH || '';
const basePath = rawBase && rawBase !== '/' ? `/${rawBase.replace(/^\/+|\/+$/g, '')}` : '';

const config = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  basePath: basePath || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  experimental: {
    agentUpgrade: 'security',
    optimizePackageImports: ['@base-ui/react', 'lucide-react'],
    // 禁用跨 chunk 单字母导出名混淆，防止滚动发版或 WebView 混用新旧分块时触发 (0, T.s) is not a function
    turbopackMangleExportNames: false,
  },
};

export default config;
