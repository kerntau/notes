import { expect, test, type Page } from '@playwright/test';

const ROUTES = ['/', '/eligible/', '/analysis/', '/schools/', '/majors/', '/trends/'];

async function attachErrorCollector(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];

  // 屏蔽第三方埋点脚本，避免弱网或受限环境下拖慢 networkidle 导致假超时
  await page.route(/clarity\.ms/i, (route) => route.fulfill({ status: 204, body: '' }));

  page.on('pageerror', (err) => pageErrors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
  });

  return {
    assertClean: (ctx: string) => {
      expect(pageErrors, `${ctx} 不应出现未捕获异常`).toEqual([]);
      expect(consoleErrors, `${ctx} 不应出现 console.error`).toEqual([]);
      expect(failedRequests, `${ctx} 不应出现 HTTP >= 400 请求`).toEqual([]);
    },
  };
}

async function assertHealthyLayout(page: Page, ctx: string) {
  await expect(page.locator('[data-error-boundary="true"]')).toHaveCount(0);
  await expect(page.getByText('页面加载出错')).toHaveCount(0);
  await expect(page.getByText('Minified React error')).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${ctx} 不应出现横向溢出`).toBeLessThanOrEqual(2);
}

test('全站核心路由直达加载、零报错且无横向溢出', async ({ page }) => {
  const collector = await attachErrorCollector(page);

  for (const route of ROUTES) {
    await page.goto(route, { waitUntil: 'networkidle' });
    await assertHealthyLayout(page, route);
  }

  collector.assertClean('全站路由直达');
});

test('核心交互流程：查可报、院校检索跳转、暗色模式与双语切换', async ({ page }) => {
  const collector = await attachErrorCollector(page);

  await page.goto('/', { waitUntil: 'networkidle' });
  // 等待 React 水合完成（倒计时数字就绪）后再交互，避免 WebKit 极速点击早于事件绑定
  await expect(page.getByRole('timer')).not.toContainText('--');

  // 切换暗色模式与英文，再切回中文浅色（只点击当前视口可见的顶栏按钮）
  await page.getByRole('button', { name: /切换暗色模式|Switch to dark mode/ }).locator('visible=true').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: /Switch to English/ }).locator('visible=true').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-locale', 'en');
  await page.getByRole('button', { name: /切换至简体中文/ }).locator('visible=true').first().click();
  await page.getByRole('button', { name: /切换浅色模式|Switch to light mode/ }).locator('visible=true').first().click();

  // 查可报：点选「护理」并校验结果渲染
  await page.goto('/eligible/', { waitUntil: 'networkidle' });
  await page.getByText('护理', { exact: true }).first().click();
  await expect(page.getByText(/条计划|所院校/).first()).toBeVisible({ timeout: 10_000 });
  await assertHealthyLayout(page, '/eligible/ 护理查询');

  // 院校库：搜索过滤并进入详情页
  await page.goto('/schools/', { waitUntil: 'networkidle' });
  const searchInput = page.getByPlaceholder(/搜院校名称/);
  await searchInput.fill('湖北师范');
  await page.getByRole('link', { name: /湖北师范大学/ }).first().click();
  await page.waitForURL(/\/schools\/sch_/);
  await page.waitForLoadState('networkidle');
  await assertHealthyLayout(page, '院校详情页');

  // 专业库：进入详情页
  await page.goto('/majors/', { waitUntil: 'networkidle' });
  await page.locator('a[href*="/majors/maj_"]').first().click();
  await page.waitForURL(/\/majors\/maj_/);
  await page.waitForLoadState('networkidle');
  await assertHealthyLayout(page, '专业详情页');

  collector.assertClean('核心交互流程');
});
