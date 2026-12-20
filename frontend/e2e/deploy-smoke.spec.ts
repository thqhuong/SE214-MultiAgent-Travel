import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function completedPlan(page: Page, origin: string) {
  const reply = await page.waitForResponse(res => {
    const api = new URL(res.url());
    return api.origin === origin && ['/api/v2/plans', '/api/v2/plans/stream'].includes(api.pathname)
      && res.request().method() === 'POST' && ![404, 405].includes(res.status());
  }, { timeout: 97_000 });
  expect(reply.status()).toBe(200);
  const exportButton = page.getByRole('button', { name: /Xuất hồ sơ hành trình/ });
  await expect(exportButton).toBeVisible({ timeout: 97_000 });
  const download = page.waitForEvent('download');
  await exportButton.click();
  return JSON.parse(await readFile(await (await download).path(), 'utf8'));
}

const url = process.env.E2E_SMOKE_URL || process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const apiOrigin = process.env.E2E_SMOKE_API_ORIGIN;
const mode = process.env.E2E_SMOKE_DATA_MODE || 'fixture';

test('deployed build can reach API v2 @smoke', async ({ page }) => {
  const submitLivePlan = mode === 'live' && process.env.E2E_LIVE_PLAN === '1';
  test.setTimeout(submitLivePlan ? 180_000 : 70_000);
  expect(['fixture', 'live']).toContain(mode);
  const origin = new URL(apiOrigin || url).origin;
  const capabilities = page.waitForResponse((response) =>
    response.url() === `${origin}/api/v2/capabilities`, { timeout: 45_000 });
  const home = await page.goto(new URL("/?view=planner&devtools=1", url).href);
  expect(home?.ok()).toBe(true);
  const response = await capabilities;
  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: 'ok', data_mode: mode });
  await expect(page.locator('.backend-status-container'))
    .toContainText(`Backend: Sẵn sàng (${mode})`);

  // Only a deliberate opt-in may spend ORS/Gemini quota on a real itinerary.
  if (mode === 'live') {
    const { providers } = await response.json();
    for (const name of ['openrouteservice', 'gemini']) {
      expect(providers).toContainEqual(expect.objectContaining({ name, status: 'configured' }));
    }
    if (!submitLivePlan) return;
    await page.goto(new URL('/?view=planner', url).href);
    await expect(page.locator('.connection')).toContainText('Dữ liệu trực tiếp', { timeout: 45_000 });
    await page.getByRole('button', { name: '3 ngày', exact: true }).click();
    const minus = page.getByRole('button', { name: 'Giảm số người' });
    await minus.click();
    await minus.click();
    await page.getByLabel(/Tổng ngân sách toàn nhóm/).fill('7000000');
    await page.getByRole('button', { name: /Ẩm thực địa phương/ }).click();
    const result = completedPlan(page, origin);
    await page.locator('button[type=submit]').last().click();
    const body = await result;
    expect(body).toMatchObject({ data_mode: 'live', feasibility: 'feasible' });
    expect(body.validation.violations).toEqual([]);
    expect(body.warnings.map((w: { code: string }) => w.code)).not.toContain('MODEL_UNAVAILABLE');
    expect(body.sources).toContainEqual(expect.objectContaining({
      provider: 'openrouteservice', kind: 'route', provenance_mode: 'live',
    }));
    const usage = body.resource_usage;
    expect(usage.model_calls).toBeGreaterThan(0);
    expect(usage.model_calls).toBeLessThanOrEqual(5);
    expect(usage.total_tokens).toBeLessThanOrEqual(16_000);
    expect(usage.external_http_calls).toBeLessThanOrEqual(32);
    expect(usage.elapsed_ms).toBeLessThanOrEqual(90_000);
    await expect(page.locator('.map2d-card')).toHaveAttribute('data-routed-legs', /^[1-9]/);
    console.log('Live plan usage', usage);
    return;
  }
  const plan = completedPlan(page, origin);
  await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
  expect(await plan).toMatchObject({ data_mode: 'fixture' });
  await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình/ })).toBeVisible();
});
