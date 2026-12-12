import { expect, test } from '@playwright/test';

const baseUrl = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const landingUrl = new URL('/', baseUrl).href;
const plannerUrl = new URL('/planner', baseUrl).href;

test('landing reads the sample locally and planner supports browser navigation', async ({ page }) => {
  const landingApiCalls: string[] = [];
  const listener = (request: { url: () => string }) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) landingApiCalls.push(request.url());
  };
  page.on('request', listener);
  await page.goto(landingUrl);
  await expect(page.getByRole('heading', { name: 'Lên lịch cho chuyến đi của bạn' })).toBeVisible();
  await page.getByRole('link', { name: 'Xem lịch trình mẫu', exact: true }).click();
  await expect(page).toHaveURL(/#lich-trinh-mau$/);
  const example = page.locator('#lich-trinh-mau');
  await expect(example).toContainText('Dữ liệu mẫu');
  await expect(example).toContainText('2 ngày');
  await expect(example).toContainText('2 người');
  expect(landingApiCalls).toEqual([]);
  page.off('request', listener);

  await page.locator('.route-hero').getByRole('link', { name: 'Lập chuyến đi' }).click();
  await expect(page).toHaveURL(plannerUrl);
  await expect(page.getByRole('heading', { name: 'Lập chuyến đi', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Điểm xuất phát/)).toBeVisible();
  await page.goBack();
  await expect(example).toBeVisible();
  await page.goForward();
  await expect(page.getByLabel(/Điểm xuất phát/)).toBeVisible();
});

for (const width of [375, 768, 1440]) {
  test(`landing, planner, and result fit ${width}px with reduced motion`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const checkWidth = async () => {
      const actual = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(actual).toBeLessThanOrEqual(width);
      await page.evaluate(() => document.fonts.ready);
    };

    await page.goto(landingUrl);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.route-hero-copy')).toHaveCSS('animation-name', 'none');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#noi-dung')).toBeFocused();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await checkWidth();
    await page.screenshot({ path: testInfo.outputPath('landing.png'), fullPage: true });

    await page.goto(plannerUrl);
    const destination = page.getByLabel(/Điểm đến du lịch/);
    await destination.fill('');
    const submit = page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' });
    await submit.click();
    await expect(destination).toBeFocused();
    await expect(destination).toHaveAttribute('aria-invalid', 'true');
    await destination.fill('Ninh Bình');
    await page.getByText('Tùy chỉnh chuyến đi', { exact: true }).click();
    await expect(page.getByLabel('Phương tiện liên tỉnh', { exact: true })).toBeVisible();
    await checkWidth();
    await page.screenshot({ path: testInfo.outputPath('planner.png'), fullPage: true });

    await page.getByRole('button', { name: 'Dữ liệu mẫu', exact: true }).click();
    await submit.click();
    await expect(page.getByRole('heading', { name: /Đang lập lịch/ })).toBeVisible();
    await expect(page.locator('.route-skeleton-title').first()).toHaveCSS('background-color', 'rgb(240, 231, 203)');
    await expect(page.getByRole('button', { name: 'Hủy yêu cầu' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình/ })).toBeVisible();
    const result = page.locator('.route-result-summary');
    await expect(result).toContainText('Tính khả thi');
    await expect(result).toContainText('Độ đầy đủ dữ liệu');
    await expect(page.locator('.citations')).toBeVisible();
    await checkWidth();
    await page.screenshot({ path: testInfo.outputPath('result.png'), fullPage: true });
  });
}
