import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const IS_CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: IS_CI,
  retries: IS_CI ? 1 : 0,
  workers: IS_CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: IS_CI
    ? [
        {
          name: 'mobile-safari',
          use: { ...devices['iPhone 14'] },
        },
        {
          name: 'mobile-chrome',
          use: { ...devices['Pixel 7'] },
        },
        {
          name: 'desktop-chrome',
          use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
        },
      ]
    : [
        {
          // 本地默认复用系统 Chrome 免下载 200MB 二进制；CI 环境自动覆盖 iPhone WebKit + 安卓/桌面 Chromium
          name: 'mobile-chrome',
          use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, channel: 'chrome' },
        },
        {
          name: 'desktop-chrome',
          use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel: 'chrome' },
        },
      ],
  webServer: {
    command: `node ./node_modules/serve/build/main.js out -l ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !IS_CI,
    timeout: 30_000,
  },
});
