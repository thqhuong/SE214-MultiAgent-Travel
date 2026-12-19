import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';

const home = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const planner = new URL('/?view=planner', home).href;
const submit = (page: Page) => page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' });

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
});

function example(name = 'response_complete_feasible'): PlanResponse {
  return JSON.parse(readFileSync(new URL('../src/fixtures/' + name + '.json', import.meta.url), 'utf8'));
}

async function openResult(page: Page, plan: PlanResponse) {
  await page.route('**/api/v2/plans', route => route.fulfill({ json: plan }));
  await page.goto(planner);
  await submit(page).click();
  await expect(page.locator('.plan-result')).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(/https?:\/\/[^/]*(openstreetmap|cartocdn|arcgisonline|maptiler)\./, route => route.abort());
});

test('mobile summary edits preset fields in place, including the collapsed day window', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(home);
  await page.getByRole('button', { name: 'Dùng lịch mẫu này' }).click();
  await expect(page.locator('.preset-choice')).toContainText('Đã điền theo mẫu Hà Nội → Ninh Bình');
  await expect(page.locator('.form-presets-bar')).toBeHidden();
  const summary = page.getByRole('complementary', { name: 'Tóm tắt chuyến đi' });
  const toggle = summary.getByRole('button', { name: /Ninh Bình.*3 ngày/ });
  await expect(toggle).toBeInViewport();
  await toggle.click();
  await summary.getByRole('button', { name: 'Thời lượng 3 ngày' }).click();
  await expect(page.getByRole('button', { name: '3 ngày', exact: true })).toBeFocused();
  await summary.getByRole('button', { name: /Khung giờ/ }).click();
  const start = page.getByLabel('Giờ bắt đầu tham quan (Ngày 2+)');
  await expect(start).toBeFocused();
  await start.fill('08:15');
  await summary.getByRole('button', { name: /Xuất phát ngày 1/ }).click();
  const departure = page.getByLabel('Giờ xuất phát liên tỉnh (Ngày 1)');
  await expect(departure).toBeFocused();
  await departure.fill('05:30');
  await expect(summary).toContainText('05:30');
  await summary.getByRole('button', { name: 'Nhóm 4 người' }).click();
  await expect(page.getByRole('button', { name: 'Giảm số người' })).toBeFocused();
  await page.getByRole('button', { name: 'Tăng số người' }).click();
  await expect(summary).toContainText('2.200.000 ₫');
  await expect(summary).toContainText('08:15 – 21:00');
  await expect(page.getByLabel(/Tổng ngân sách toàn nhóm/)).toHaveValue('11000000');
  await expect(toggle).toContainText('5 người');
});

test('an invalid price assumption reopens the right section and puts focus on the field', async ({ page }) => {
  await page.goto(planner);
  const advanced = page.getByRole('button', { name: 'Tùy chọn nâng cao' });
  await advanced.click();
  await page.getByRole('checkbox', { name: /Tự ước tính đơn giá/ }).check();
  const note = page.getByLabel('Căn cứ giá phòng');
  await note.fill('x');
  await advanced.click();
  await submit(page).click();
  await expect(advanced).toHaveAttribute('aria-expanded', 'true');
  await expect(note).toBeFocused();
  await expect(page.getByRole('alert')).toContainText('Ghi chú mức giá');
  await note.fill('Giá phòng tham khảo');
  await submit(page).click();
  await expect(page.locator('.plan-result')).toBeVisible();
});

test('a nested validation error from the API points to the hidden field and keeps the trip', async ({ page }) => {
  const message = 'Giờ kết thúc cần được điều chỉnh.';
  await page.route('**/api/v2/plans', route => route.fulfill({
    status: 422,
    json: { error: { code: 'VALIDATION_ERROR', message,
      details: { field_errors: [{ field: 'constraints.day_end', message }] } } },
  }));
  await page.goto(planner);
  const budget = page.getByLabel(/Tổng ngân sách toàn nhóm/);
  await budget.fill('7900000');
  await submit(page).click();
  const end = page.getByLabel(/Giờ kết thúc ngày/);
  await expect(end).toBeFocused();
  await expect(end).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('.extra').getByRole('alert')).toHaveText(message);
  await expect(budget).toHaveValue('7900000');
});

test('day and leg survive a round trip to the map, a missing price, and its evidence', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const plan = example();
  const stay = plan.budget.items.find(item => item.category === 'stay')!;
  stay.amount_range_vnd = null;
  stay.evidence_level = 'unavailable';
  plan.explanations = [];
  plan.status = 'partial';
  plan.feasibility = 'unverified';
  plan.budget.missing_cost_ids = [stay.cost_id];
  plan.budget.within_budget = null;
  plan.budget.total_range_vnd = null;
  plan.budget.known_subtotal_range_vnd = { lower: 3720000, upper: 4200000 };
  await openResult(page, plan);
  await expect(page.locator('.route-header')).toContainText('Còn thiếu giá 1 khoản');
  await expect(page.locator('.day-glance')).toContainText('Trống');
  const next = page.getByRole('button', { name: 'Ngày 2', exact: true });
  await next.click();
  await expect(page.locator('.day-glance')).toContainText('Về lúc 17:45');
  const travel = page.locator('.tl-move .timeline-map-target').last();
  await travel.click();
  await expect(page.locator('.map2d-viewport')).toBeInViewport({ ratio: 0.9 });
  await expect(travel).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Xem bảng chi phí' }).click();
  await expect(page.locator('#ledger')).toBeInViewport();
  await expect(page.locator('.total__value')).toContainText('3.720.000đ');
  await expect(page.getByText('Trong ngân sách')).toHaveCount(0);
  await page.locator('.alert-missing').getByRole('button', { name: 'Phòng khách sạn' }).click();
  const item = page.locator('.cost-row').filter({ hasText: 'Phòng khách sạn' });
  await expect(item).toBeFocused();
  await expect(item.locator('.cost-basis')).toContainText('Giá phòng khách sạn là mức giá tham khảo');
  await expect(item.locator('.cost-basis')).toContainText('Chưa có nguồn xác nhận giá');
  await expect(page.locator('.cost-basis').getByRole('link', { name: 'trangan-portal' })).toHaveAttribute('href', 'https://disantrangan.vn');
  await expect(next).toBeInViewport();
  await page.getByRole('button', { name: 'Về chặng đang xem' }).click();
  await expect(travel).toBeFocused();
  await expect(travel).toBeInViewport();
  await expect(travel).toHaveAttribute('aria-pressed', 'true');
  await expect(next).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('view-mode-list').click();
  await page.getByTestId('view-mode-visual2d').click();
  await expect(travel).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Ngày 1', exact: true }).click();
  await expect(page.locator('.return-selection')).toHaveCount(0);
});

test('unverified price links to its explanation without claiming a zero price', async ({ page }) => {
  await openResult(page, example('response_partial_unverified'));
  await expect(page.locator('.total__value')).toHaveText('150.000đ – 200.000đ');
  await page.locator('.alert-missing button').click();
  const cost = page.locator('.cost-row:focus');
  await expect(cost).toContainText('Chưa có nguồn xác nhận giá');
  await expect(cost.locator('.cost-row__price')).toHaveText('Chưa có dữ liệu');
  await expect(page.locator('.hero__badges')).toContainText('Chưa xác minh');
  await expect(page.locator('.hero__badges')).toContainText('Dữ liệu thiếu một phần');
});

test('choosing a map route also selects its timeline row', async ({ page }) => {
  await openResult(page, example());
  const paths = page.locator('.map2d-viewport path.simulated-leg, .map2d-viewport path.ors-route');
  await expect.poll(() => paths.count()).toBeGreaterThan(1);
  await paths.first().dispatchEvent('click');
  await expect(paths).toHaveCount(1);
  const highlighted = page.locator('.tl-move .timeline-map-target[aria-pressed=true]');
  await expect(highlighted).toBeInViewport();
  await page.getByRole('button', { name: 'Về chặng đang xem' }).click();
  await expect(highlighted).toBeFocused();
});
