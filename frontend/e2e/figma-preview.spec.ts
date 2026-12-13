import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const home = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const planner = new URL('/?view=planner', home).href;
const submit = (page: Page) => page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' });
const exportPlan = (page: Page) => page.getByRole('button', { name: /Xuất hồ sơ/ });
const budget = (page: Page) => page.getByLabel(/Tổng ngân sách toàn nhóm/);
const route = '**/api/v2/plans';
const fixture = (name: string) => JSON.parse(readFileSync(
  new URL('../src/fixtures/' + name + '.json', import.meta.url), 'utf8',
));

async function accessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(results.violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.route(/https?:\/\/[^/]*(openstreetmap|cartocdn|arcgisonline|maptiler)\./, r => r.abort());
});

test('TC-00: public landing, interactive sample presets, navigation and JSON export', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', r => { if (r.url().includes('/api/')) requests.push(r.url()); });
  await page.goto(home);
  await expect(page.locator('.qa-controls, .scenario-select, .backend-status-container')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(/Aeonex|Qutenza|98%|\+32%/i);
  await expect(page.getByText('Dạo Phố cổ Hoa Lư bên hồ Kỳ Lân')).toBeVisible();
  await page.getByRole('button', {name:'Ngày 2'}).click();
  await expect(page.getByText('Khu di tích lịch sử Cố đô Hoa Lư')).toBeVisible();
  await page.getByLabel('Chọn tuyến mẫu').selectOption('1');
  await expect(page.getByText('Chùa Linh Ứng – Bãi Bụt Sơn Trà')).toBeVisible();
  await page.getByLabel('Chọn tuyến mẫu').selectOption('2');
  await page.getByRole('button', {name:'Ngày 3'}).click();
  expect(requests).toEqual([]);
  await page.getByRole('button', {name:'Dùng lịch mẫu này'}).click();
  await expect(page).toHaveURL(planner);
  await expect(budget(page)).toHaveValue('8500000');
  await expect(page.locator('.trip-summary')).toContainText('07:00 – 21:00');
  await expect(page.getByRole('button', {name:'3 ngày'})).toHaveAttribute('aria-pressed','true');
  await page.goBack();
  await expect(page.getByRole('button', {name:'Lên lịch trình ngay'})).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(planner);
  await page.reload();
  await page.getByRole('button', { name: /VietRoute, trang chủ/ }).click();
  await page.getByRole('button', {name:'Lên lịch trình ngay'}).click();
  const result = page.waitForResponse(r => r.url().endsWith('/plans'));
  await submit(page).click();
  const payload = await (await result).json();
  await expect(page.locator('.hero__badges')).toContainText('Dữ liệu mẫu');
  await expect(page.locator('.qa-controls, [data-testid="map2d-apikey-btn"]')).toHaveCount(0);
  const download = page.waitForEvent('download');
  await exportPlan(page).click();
  expect(JSON.parse(readFileSync(await (await download).path(), 'utf8'))).toEqual(payload);
});

test('keyboard, focus return, reduced motion and WCAG checks on public screens', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(home);
  await accessible(page);
  await page.getByRole('button', {name:'Lên lịch trình ngay'}).press('Enter');
  await page.getByRole('button', {name:/Tùy chọn nâng cao/}).click();
  await accessible(page);
  await submit(page).click();
  await expect(exportPlan(page)).toBeVisible();
  await expect(page.getByRole('region', {name:'Bản đồ hành trình 2D'})).toHaveAttribute('data-offline','true');
  await accessible(page);
  const edit = page.getByRole('button',{name:/Sửa toàn bộ/});
  await edit.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await accessible(page);
  await page.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await page.getByTestId('view-mode-list').click();
  await accessible(page);
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test('layout and playback controls at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({width,height:812});
    const fits = async () => {
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    };
    await page.goto(home);
    await fits();
    if (width < 920) {
      const menu = page.getByRole('button',{name:'Danh mục'});
      await menu.click();
      await expect(page.getByRole('navigation')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
    }
    await page.getByRole('button',{name:'Lên lịch trình ngay'}).click();
    await fits();
    const day = await page.getByRole('button',{name:'5 ngày'}).boundingBox();
    expect(day?.width).toBeGreaterThanOrEqual(44);
    await page.getByRole('button',{name:/Tùy chọn nâng cao/}).click();
    await page.getByRole('checkbox',{name:/Tự ước tính đơn giá/}).check();
    await fits();
    await page.getByRole('checkbox',{name:/Tự ước tính đơn giá/}).uncheck();
    await submit(page).click();
    const map = page.getByRole('region',{name:'Bản đồ hành trình 2D'});
    await expect(map).toHaveAttribute('data-offline','true');
    await fits();
    const play = page.getByTestId('map2d-play-btn');
    const area = (await map.boundingBox())!;
    const control = (await play.boundingBox())!;
    expect(control.y + control.height).toBeLessThanOrEqual(area.y + area.height);
    await page.getByTestId('view-mode-list').click();
    await fits();
    await page.getByRole('button',{name:/Sửa toàn bộ/}).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await fits();
  });
}

test('no data and missing prices do not imply a free or feasible trip', async ({page}) => {
  await page.route(route, r => r.fulfill({json:fixture('response_no_data')}));
  await page.goto(planner);
  await submit(page).click();
  await expect(page.getByText('Chưa có lịch trình phù hợp')).toBeVisible();
  await expect(page.locator('.hero__badges')).toContainText('Chưa xác minh');
  await expect(page.locator('.total__value')).toHaveText('Chưa có dữ liệu');
  await expect(page.locator('.route-header img, .map2d-viewport')).toHaveCount(0);
  await expect(page.getByText('Trong ngân sách')).toHaveCount(0);
});

test('failed edits preserve the original export and never retry exhausted quota', async ({ page }) => {
  await page.goto(planner);
  const response = page.waitForResponse(r=>r.url().endsWith('/plans'));
  await submit(page).click();
  const original = await (await response).json();
  await page.route(route, r=>r.fulfill({status:503,json:fixture('error_503_quota')}));
  await page.getByRole('button',{name:/Sửa toàn bộ/}).click();
  await budget(page).fill('9000000');
  await page.getByRole('button',{name:'Tính toán lại'}).click();
  await expect(page.getByRole('alert')).toContainText('Hết hạn ngạch');
  await expect(page.getByRole('button',{name:'Thử lại'})).toHaveCount(0);
  await expect(page.locator('.route-header')).toContainText('6.000.000');
  const download = page.waitForEvent('download');
  await exportPlan(page).click();
  expect(JSON.parse(readFileSync(await (await download).path(), 'utf8'))).toEqual(original);
});

test('leaving while waiting cancels navigation to a late result', async ({page}) => {
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  await page.route(route, async r => { await pending; await r.fulfill({json:fixture('response_complete_feasible')}); });
  await page.goto(home);
  await page.getByRole('button',{name:'Lên lịch trình ngay'}).click();
  await submit(page).click();
  await expect(page.getByRole('button',{name:'Hủy yêu cầu'})).toBeVisible();
  await page.goBack();
  finish();
  await expect(page.locator('.sample')).toBeVisible();
  await expect(exportPlan(page)).toHaveCount(0);
});

test('traveler and day limits, one-way and server failure keep the submitted form intact', async ({page}) => {
  await page.goto(planner);
  await page.getByRole('button',{name:'1 ngày',exact:true}).click();
  const fewer = page.getByLabel('Giảm số người');
  const more = page.getByLabel('Tăng số người');
  for (let i=0; i<3; i++) await fewer.click();
  await expect(fewer).toBeDisabled();
  for (let i=0; i<9; i++) await more.click();
  await expect(more).toBeDisabled();
  await page.getByRole('button',{name:'5 ngày'}).click();
  await page.getByRole('button',{name:'Một chiều'}).click();
  await budget(page).fill('11000000');
  await page.route(route, r => r.fulfill({status:500,json:fixture('error_500_internal')}));
  const request = page.waitForRequest(r => r.url().endsWith('/plans'));
  await submit(page).click();
  expect((await request).postDataJSON()).toMatchObject({travelers:10,days:5,trip_type:'one_way',budget_vnd:11000000});
  await expect(page.getByRole('alert').first()).toContainText('500');
  await expect(budget(page)).toHaveValue('11000000');
  await expect(page.getByRole('button',{name:'Một chiều'})).toHaveAttribute('aria-pressed','true');
  await expect(exportPlan(page)).toHaveCount(0);
});

test('new trips use 07:00–21:00 and custom hours survive editing', async ({ page }) => {
  await page.goto(planner);
  const summary = page.locator('.trip-summary');
  await expect(summary).toContainText('07:00 – 21:00');
  for (const preset of await page.locator('.form-preset-btn').all()) {
    await preset.click();
    await expect(summary).toContainText('07:00 – 21:00');
  }
  await page.locator('.form-preset-btn').first().click();
  await page.getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  const start = page.getByLabel(/Giờ bắt đầu ngày/);
  const end = page.getByLabel(/Giờ kết thúc ngày/);
  await expect(start).toHaveValue('07:00');
  await expect(end).toHaveValue('21:00');
  await start.fill('08:15');
  await end.fill('19:30');
  const request = page.waitForRequest(route);
  await submit(page).click();
  expect((await request).postDataJSON().constraints).toMatchObject({
    day_start: '08:15', day_end: '19:30',
  });
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  if (!await start.isVisible()) {
    await page.getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  }
  await expect(start).toHaveValue('08:15');
  await expect(end).toHaveValue('19:30');
});

test('pace survives the preset, edit and export, activities drive markers and totals', async ({ page }) => {
  const result = fixture('response_complete_feasible');
  result.data_mode = 'live';
  result.pace = 'intensive';
  const day = result.days[0];
  Object.assign(day.stops[1], { name: 'Quán ăn kiểm thử', purpose: 'meal', meal_slot: 'lunch' });
  Object.assign(day.stops[4], { name: 'Dạo phố kiểm thử', purpose: 'evening' });
  await page.route(route, r => r.fulfill({ json: result }));
  await page.route('**/api/v2/capabilities', r=>r.fulfill({ json: {
    status: 'ok', data_mode: 'live', supports_pace: true,
    intercity_modes: [{ mode: 'car', capability: 'supported' }], local_modes: [],
  }}));
  await page.goto(planner);
  await expect(page.getByRole('radio', { name: /Cân bằng/ })).toBeChecked();
  await page.getByRole('radio', { name: /Khám phá tối đa/ }).check();
  await page.locator('.form-preset-btn').first().click();
  const posted = page.waitForRequest(route);
  await submit(page).click();
  expect((await posted).postDataJSON()).toMatchObject({
    pace: 'intensive', travelers: 4, days: 2, constraints: { day_start: '07:00', day_end: '21:00' },
  });
  await expect(page.locator('.day-totals')).toContainText('Ăn uống');
  await expect(page.locator('.meal-ledger').first()).toContainText('24 suất ăn');
  await expect(page.locator('.map2d-pin--evening')).toHaveCount(1);
  await page.getByRole('button', { name: 'Toàn tuyến trong ngày' }).click();
  await page.locator('.map2d-pin--meal').click();
  await expect(page.locator('.map2d-card')).toContainText('Ăn trưa · Quán ăn kiểm thử');
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  await expect(page.getByRole('dialog').getByRole('radio', { name: /Khám phá tối đa/ })).toBeChecked();
  await page.keyboard.press('Escape');
  const download = page.waitForEvent('download');
  await exportPlan(page).click();
  expect(JSON.parse(readFileSync(await (await download).path(), 'utf8'))).toEqual(result);
});

test('an older API receives exactly the legacy request shape', async ({ page }) => {
  await page.route('**/api/v2/capabilities', r=>r.fulfill({ json: {
    status: 'ok', data_mode: 'live', intercity_modes: [{ mode: 'car', capability: 'supported' }],
    local_modes: [],
  }}));
  await page.route(route, r=>r.fulfill({json: fixture('response_complete_feasible')}));
  await page.goto(planner);
  await expect(page.locator('.connection')).toContainText('trực tiếp');
  await expect(page.locator('.pace-field')).toHaveCount(0);
  const posted = page.waitForRequest(route);
  await submit(page).click();
  expect((await posted).postDataJSON()).not.toHaveProperty('pace');
  await expect(exportPlan(page)).toBeVisible();
});
