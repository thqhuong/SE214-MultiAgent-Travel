import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const capabilities = {
  status: 'ok',
  data_mode: 'live',
  intercity_modes: [{ mode: 'car', capability: 'supported' }],
  local_modes: [{ mode: 'car', capability: 'supported' }],
};

test('capabilities can wait through a 35-second cold start', async ({ page }) => {
  test.setTimeout(55_000);
  await page.route('**/api/v2/capabilities', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 35_000));
    await route.fulfill({ json: capabilities });
  });

  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  const badge = page.locator('.backend-status-container');
  await expect(badge).toContainText('Máy chủ có thể đang khởi động');
  await expect(badge).toContainText('Backend: Sẵn sàng (live)', { timeout: 42_000 });
});

test('live prices are optional and the cost ledger uses Vietnamese labels', async ({ page }) => {
  const plan: PlanResponse = JSON.parse(readFileSync(
    new URL('../src/fixtures/response_complete_feasible.json', import.meta.url), 'utf8',
  ));
  plan.data_mode = 'live';
  const transport = plan.budget.items[0];
  const stay = plan.budget.items[1];
  plan.budget.items = [
    { ...transport, cost_id: 'C-OUT', name: undefined, quantity: 2, unit: 'person_leg' },
    {
      ...transport, cost_id: 'C-RETURN', name: undefined, quantity: 0, unit: 'group_leg',
      amount_range_vnd: { lower: 0, upper: 0 }, evidence_level: 'not_applicable',
    },
    {
      ...stay, cost_id: 'C-STAY', name: undefined, quantity: 1, unit: 'room_night',
      amount_range_vnd: null, evidence_level: 'unavailable',
    },
  ];
  plan.budget.missing_cost_ids = ['C-STAY'];
  plan.budget.total_range_vnd = null;
  plan.budget.within_budget = null;
  await page.route('**/api/v2/capabilities', (route) => route.fulfill({ json: capabilities }));
  let priceAssumptions: unknown;
  await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
  await page.route('**/api/v2/plans', async (route) => {
    priceAssumptions = route.request().postDataJSON().price_assumptions;
    await route.fulfill({ json: plan });
  });

  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await expect(page.locator('.backend-status-container')).toContainText('Sẵn sàng (live)');
  await page.getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  const override = page.getByRole('checkbox', { name: /Tự ước tính đơn giá/ });
  await expect(override).toHaveAccessibleDescription(/đơn giá tham khảo/);
  await expect(override).not.toBeChecked();

  await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
  const ledger = page.locator('.cost-list');
  await expect(page.locator('.alert-missing')).toBeVisible();
  await expect(ledger).toBeHidden();
  await page.getByRole('button', {name: 'Mở rộng chi tiết chi phí'}).click();
  await expect(ledger).toBeVisible();
  await expect(ledger).toContainText('Di chuyển chiều đi');
  await expect(ledger).toContainText('người mỗi chặng');
  await expect(ledger).toContainText('Di chuyển chiều về');
  await expect(ledger).toContainText('Không áp dụng (0đ)');
  await expect(ledger).toContainText('1 đêm phòng');
  await expect(ledger).toContainText('Chưa có dữ liệu');
  await expect(page.locator('.alert-missing')).toContainText('Lưu trú');
  await expect(ledger).not.toContainText(/person_leg|group_leg|room_night/);
  expect(priceAssumptions).toBeNull();

  await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/ }).click();
  await page.locator('.modal').getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  const drawerOverride = page.locator('.modal').getByRole('checkbox', { name: /Tự ước tính đơn giá/ });
  await expect(drawerOverride).toHaveAccessibleDescription(/đơn giá tham khảo/);
  await drawerOverride.check();
  await page.locator('.modal').getByRole('button', { name: 'Tính toán lại', exact: true }).click();
  await expect.poll(() => priceAssumptions).toMatchObject({
    food_per_person_meal_vnd: { range_vnd: { lower: 80_000, upper: 100_000 } },
  });
});
