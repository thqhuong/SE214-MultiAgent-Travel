import { expect, test } from '@playwright/test';

const url = process.env.E2E_SMOKE_URL || process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const apiOrigin = process.env.E2E_SMOKE_API_ORIGIN;
const mode = process.env.E2E_SMOKE_DATA_MODE || 'fixture';

test('deployed build can reach API v2 @smoke', async ({ page }) => {
  test.setTimeout(70_000);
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

  // Deployed live smoke confirms browser connectivity without consuming plan quota.
  if (mode !== 'fixture') return;
  const plan = page.waitForResponse((reply) =>
    reply.url() === `${origin}/api/v2/plans` && reply.request().method() === 'POST');
  await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
  const result = await plan;
  expect(result.ok()).toBe(true);
  expect(await result.json()).toMatchObject({ data_mode: 'fixture' });
  await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình/ })).toBeVisible();
});
