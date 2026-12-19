import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanRequest, PlanResponse } from '../src/types/plan';

const response: PlanResponse = JSON.parse(readFileSync(
  new URL('../src/fixtures/response_complete_feasible.json', import.meta.url), 'utf8',
));

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:4153';
const departureLabel = 'Giờ xuất phát liên tỉnh (Ngày 1)';
const submitLabel = 'Lập Kế Hoạch Chuyến Đi';

test.beforeEach(async ({ page }) => {
  await page.goto(new URL('/?view=planner&devtools=1', url).href);
  await expect(page.locator('.backend-status-container')).toContainText('Sẵn sàng (fixture)');
});

test('validates departure independently of the sightseeing window and supports clearing it', async ({ page }) => {
  const requests: PlanRequest[] = [];
  const result = structuredClone(response);
  const visit = result.days.flatMap(day => day.stops).find(stop => stop.kind === 'poi');
  if (!visit) throw new Error('Expected a fixture visit');
  visit.estimated_cost_per_person_vnd = { lower: 10000, upper: 20000 };
  visit.estimated_cost_group_vnd = { lower: 40000, upper: 80000 };
  visit.cost_note = 'Chi phí vé từ fixture';
  await page.route('**/api/v2/plans', async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ json: result });
  });
  const departure = page.getByLabel(departureLabel);
  await expect(departure).toHaveValue('06:00');
  await page.getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  await page.getByLabel('Giờ bắt đầu tham quan (Ngày 2+)').fill('08:00');
  await page.getByLabel(/Giờ kết thúc ngày/).fill('21:00');
  await departure.fill('5:30');
  await page.getByRole('button', { name: submitLabel }).click();
  await expect(page.getByText('Giờ xuất phát liên tỉnh phải theo định dạng HH:mm.')).toBeVisible();
  await departure.fill('22:00');
  await page.getByRole('button', { name: submitLabel }).click();
  await expect(page.getByText('Giờ xuất phát liên tỉnh phải trước giờ kết thúc trong ngày.')).toBeVisible();
  expect(requests).toHaveLength(0);
  await departure.fill(' 05:30 ');
  await page.getByRole('button', { name: submitLabel }).click();
  await expect(page.getByRole('button', { name: /Sửa toàn bộ/ })).toBeVisible();
  expect(requests[0].constraints).toMatchObject({ day_start: '08:00', intercity_departure_time: '05:30' });
  await page.getByTestId('view-mode-list').click();
  await expect(page.getByTitle('Chi phí vé từ fixture')).toContainText(/\/người.*nhóm 4 người/);

  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByLabel(departureLabel)).toHaveValue('05:30');
  await drawer.getByLabel(departureLabel).fill('06:20');
  await drawer.locator('button[type=submit]').click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1].constraints.intercity_departure_time).toBe('06:20');
  await expect(page.getByRole('button', { name: /Sửa toàn bộ/ })).toBeEnabled();
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  await expect(drawer.getByLabel(departureLabel)).toHaveValue('06:20');
  await drawer.getByLabel(departureLabel).fill('');
  await drawer.locator('button[type=submit]').click();
  await expect.poll(() => requests.length).toBe(3);
  expect(requests[2].constraints.intercity_departure_time).toBeNull();
  await expect(page.getByRole('button', { name: /Sửa toàn bộ/ })).toBeVisible();
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  await expect(drawer.getByLabel(departureLabel)).toHaveValue('');
});

test('presets reset the departure and same-province selections omit the old value', async ({ page }) => {
  const departure = page.getByLabel(departureLabel);
  await departure.fill('05:30');
  await page.getByRole('group', { name: 'Gợi ý chuyến đi dài ngày' }).getByRole('button').last().click();
  await expect(departure).toHaveValue('06:00');
  await departure.fill('07:00');
  const destination = page.getByRole('combobox', { name: /điểm đến du lịch/i });
  await destination.fill('Hải Châu');
  await expect(departure).toHaveCount(0);
  await page.getByRole('option', { name: /Hải Châu/ }).click();
  await page.getByRole('combobox', { name: /xuất phát/i }).fill('Đà Nẵng');
  await page.getByRole('option', { name: 'Đà Nẵng', exact: true }).click();
  await expect(departure).toHaveCount(0);
  await page.getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  await expect(page.getByLabel('Giờ bắt đầu mỗi ngày')).toBeVisible();
  const request = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/v2/plans'));
  await page.route('**/api/v2/plans', route => route.fulfill({ json: response }));
  await page.getByRole('button', { name: submitLabel }).click();
  expect((await request).postDataJSON().constraints.intercity_departure_time).toBeNull();
});
