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
  await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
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
  await page.getByRole('button', {name:'Ngày 5'}).click();
  await expect(page.getByText('Thăm nhà cổ Bình Thủy')).toBeVisible();
  expect(requests).toEqual([]);
  await page.getByRole('button', {name:'Dùng lịch mẫu này'}).click();
  await expect(page).toHaveURL(planner);
  await expect(budget(page)).toHaveValue('19000000');
  await expect(page.locator('.trip-summary')).toContainText('07:00 – 21:00');
  await expect(page.getByRole('button', {name:'5 ngày',exact:true})).toHaveAttribute('aria-pressed','true');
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

test('sample controls keep the destination, image, days and budget in sync without the API', async ({page}) => {
  const calls: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) calls.push(request.url());
  });
  await page.goto(home);
  await page.getByRole('link', { name: 'Xem lịch mẫu' }).click();
  const preview = page.getByRole('article', { name: 'Lịch trình mẫu' });
  await expect(preview).toBeInViewport();
  const next = preview.getByRole('button', { name: 'Tuyến mẫu tiếp theo' });
  const previous = preview.getByRole('button', { name: 'Tuyến mẫu trước' });
  const select = preview.getByLabel('Chọn tuyến mẫu');
  const image = preview.getByRole('img');
  const check = async (index: string, destination: string, slug: string, days: number, limit: string) => {
    await expect(select).toHaveValue(index);
    await expect(preview.getByText(destination + ', Việt Nam')).toBeVisible();
    await expect(image).toHaveAttribute('alt', new RegExp(destination));
    await expect.poll(() => image.evaluate((img: HTMLImageElement) =>
      img.naturalWidth > 0 ? img.currentSrc : '')).toContain('/landing/' + slug + '-');
    await expect(preview.getByRole('button', { name: /^Ngày / })).toHaveCount(days);
    await expect(preview.getByRole('button', { name: 'Ngày 1' })).toHaveAttribute('aria-pressed', 'true');
    await expect(preview.getByText(limit, { exact: false })).toBeVisible();
  };
  await check('0', 'Ninh Bình', 'ninh-binh', 3, '11.000.000');
  await previous.click();
  await check('2', 'Cần Thơ', 'can-tho', 5, '19.000.000');
  await preview.getByRole('button', { name: 'Ngày 5' }).click();
  await next.press('Enter');
  await check('0', 'Ninh Bình', 'ninh-binh', 3, '11.000.000');
  await select.selectOption('1');
  await check('1', 'Đà Nẵng', 'da-nang', 4, '9.000.000');
  expect(calls).toEqual([]);
});

test('a direct link to the guide lands on the right section after the lazy import', async ({ page }) => {
  await page.goto(new URL('#guide', home).href);
  const guide = page.locator('#guide');
  await expect(guide.getByRole('heading', { level: 2 })).toBeInViewport();
  await expect.poll(() => guide.getByRole('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Về đầu trang' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
});

test('mobile navigation, FAQ, credits and the closing call to action', async ({page}) => {
  await page.setViewportSize({width: 375, height: 812});
  await page.goto(home);
  const menu = page.getByRole('button', {name: 'Danh mục'});
  await menu.click();
  await page.getByRole('navigation').getByRole('link', { name: 'Hỏi đáp' }).click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#faq')).toBeInViewport();
  const questions = page.locator('#faq button');
  await expect(questions).toHaveCount(6);
  for (const button of await questions.all()) {
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const answer = page.locator(`[id="${await button.getAttribute('aria-controls')}"]`);
    await expect(answer).toBeVisible();
    await button.press('Space');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(answer).toBeHidden();
  }
  await page.getByText('Nguồn hình ảnh').click();
  await expect(page.getByRole('link', {name: 'CC BY-SA 4.0'})).toBeVisible();
  await page.getByRole('button', { name: 'Bắt đầu lên lịch trình' }).click();
  await expect(page).toHaveURL(planner);
  await expect(submit(page)).toBeVisible();
});

test('keyboard, focus return, reduced motion and WCAG checks on public screens', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(home);
  await expect(page.locator('#faq')).toBeVisible();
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
    const day = await page.getByRole('button',{name:'5 ngày',exact:true}).boundingBox();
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
  await expect(page.getByRole('button', { name: 'Mở rộng chi tiết chi phí' })).toHaveCount(0);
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
  await page.getByRole('button',{name:'5 ngày',exact:true}).click();
  await page.getByRole('button',{name:'Một chiều', exact:true}).click();
  await budget(page).fill('11000000');
  await page.route(route, r => r.fulfill({status:500,json:fixture('error_500_internal')}));
  const request = page.waitForRequest(r => r.url().endsWith('/plans'));
  await submit(page).click();
  expect((await request).postDataJSON()).toMatchObject({travelers:10,days:5,trip_type:'one_way',budget_vnd:11000000});
  await expect(page.getByRole('alert').first()).toContainText('500');
  await expect(budget(page)).toHaveValue('11000000');
  await expect(page.getByRole('button',{name:'Một chiều',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(exportPlan(page)).toHaveCount(0);
});

test('new trips use 07:00–21:00 and custom hours survive editing', async ({ page }) => {
  await page.goto(planner);
  const summary = page.locator('.trip-summary');
  await expect(summary).toContainText('07:00 – 21:00');
  for (const preset of await page.locator('.form-preset-btn').all()) {
    await preset.click();
    await expect(summary).toContainText('07:00 – 21:00');
    await page.getByRole('button', { name: 'Đổi mẫu' }).click();
  }
  await page.locator('.form-preset-btn').first().click();
  await page.getByRole('button', { name: /Tùy chọn nâng cao/ }).click();
  const start = page.getByLabel('Giờ bắt đầu tham quan (Ngày 2+)');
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
    pace: 'intensive', travelers: 4, days: 3, constraints: { day_start: '07:00', day_end: '21:00' },
  });
  await expect(page.locator('.day-totals')).toContainText('Ăn uống');
  await expect(page.locator('.meal-ledger')).toBeHidden();
  await page.getByRole('button', {name: 'Mở rộng chi tiết chi phí'}).click();
  await expect(page.locator('.meal-ledger')).toBeVisible();
  await expect(page.locator('.meal-ledger')).toContainText('24 suất ăn');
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
  await expect(page.locator('.pace-field, .trip-note')).toHaveCount(0);
  const posted = page.waitForRequest(route);
  await submit(page).click();
  const body = (await posted).postDataJSON();
  expect(body).not.toHaveProperty('pace');
  expect(body).not.toHaveProperty('preference_note');
  await expect(exportPlan(page)).toBeVisible();
});

test('result summaries stay visible while each detail panel opens independently', async ({page}) => {
  const plan = fixture('response_complete_feasible');
  plan.transport.local.reason = 'Dùng dữ liệu tuyến OpenRouteService.';
  const guide = plan.rag_citations[0];
  plan.explanations.push({ explanation_id: 'E-RAG-1', text: guide.excerpt, citation_ids: [guide.citation_id] });
  await page.route(route, r => r.fulfill({json: plan}));
  await page.goto(planner);
  await submit(page).click();

  const brief = page.locator('.trip-brief');
  const costs = page.locator('#ledger');
  const notes = brief.locator('.trip-brief__notes');
  const prices = costs.locator('.cost-list');
  const excerpt = page.locator('.citations blockquote');
  await expect(page.locator('.day-totals dd')).toHaveCount(4);
  await expect(page.getByRole('button', {name: 'Ngày 1', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await expect(brief.locator('.trip-mode-pill strong')).toHaveCount(2);
  await expect(brief).not.toContainText(/OpenRouteService/i);
  await expect(page.locator('.timeline')).not.toContainText('Nguồn:');
  await expect(costs.locator('.total__value')).toBeVisible();
  await expect(costs.locator('.total__head')).toContainText('Trong ngân sách');
  await expect(page.getByRole('heading', {name: guide.title})).toBeVisible();
  for (const detail of [notes, prices, excerpt]) await expect(detail).toBeHidden();

  await brief.locator('.trip-mode-pill').first().click();
  await expect(notes).toBeHidden();
  const transport = brief.getByRole('button', {name: /chi tiết hành trình/});
  await transport.press('Enter');
  await expect(transport).toHaveAttribute('aria-expanded', 'true');
  await expect(notes).toBeVisible();
  await expect(notes).toContainText(plan.explanations[0].text);
  await expect(notes).not.toContainText(guide.excerpt);
  await expect(prices).toBeHidden();
  await expect(excerpt).toBeHidden();
  await costs.getByRole('button', {name: 'Mở rộng chi tiết chi phí'}).click();
  await expect(prices).toBeVisible();
  await expect(notes).toBeVisible();
  await transport.press('Space');
  await expect(notes).toBeHidden();
  await expect(brief.locator('.trip-mode-pill').last()).toBeVisible();
  await page.getByRole('button', {name: 'Mở rộng ' + guide.title}).click();
  await expect(excerpt).toBeVisible();
  await accessible(page);
  await page.setViewportSize({width: 320, height: 812});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await costs.getByRole('button', {name: 'Thu gọn chi tiết chi phí'}).click();
  await expect(prices).toBeHidden();
  await expect(costs.locator('.total__value')).toBeVisible();
  await expect(excerpt).toBeVisible();
  await page.getByTestId('view-mode-list').click();
  await expect(page.locator('.timeline-map-target')).toHaveCount(0);
});

test.describe('Mobile itinerary', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

  test('tapping a timeline row on a phone brings the single selected route into view', async ({page}) => {
    await page.goto(planner);
    await submit(page).click();
    const map = page.locator('.map2d-viewport');
    const target = page.locator('.tl-move .timeline-map-target').last();
    await expect(target).toBeVisible();
    const summary = await page.locator('.day-summary').boundingBox();
    expect(summary!.y + summary!.height).toBeLessThan((await map.boundingBox())!.y);
    await target.scrollIntoViewIfNeeded();
    await expect(map).not.toBeInViewport();
    await target.tap();
    await expect(target).toHaveAttribute('aria-pressed', 'true');
    await expect(map).toBeInViewport({ ratio: 0.9 });
    await expect(map.locator('path.simulated-leg, path.ors-route')).toHaveCount(1);
    await page.getByRole('button', {name: 'Ngày 2', exact: true}).click();
    await expect(page.locator('#day-heading')).toContainText('Ngày 2');
    await expect(page.locator('.timeline-map-target[aria-pressed=true]')).toHaveCount(0);
    await expect.poll(() => map.locator('path.simulated-leg, path.ors-route').count()).toBeGreaterThan(1);
  });
});

test('each multi-day example pre-fills the same trip from both entry points', async ({page}) => {
  const presets = [
    ['Hà Nội', 'Ninh Bình', '11000000', 3, 4],
    ['Hội An', 'Đà Nẵng', '9000000', 4, 2],
    ['Thành phố Hồ Chí Minh', 'Cần Thơ', '19000000', 5, 4],
  ] as const;
  for (const [index, [origin, destination, limit, days, travelers]] of presets.entries()) {
    await page.goto(home);
    await page.getByLabel('Chọn tuyến mẫu').selectOption(String(index));
    const tabs = page.getByRole('group', { name: 'Ngày trong lịch mẫu' }).getByRole('button');
    await expect(tabs).toHaveCount(days);
    for (const tab of await tabs.all()) {
      await tab.click();
      await expect(page.locator('.sample-stops li').nth(4)).toBeVisible();
    }
    await page.getByRole('button', { name: 'Dùng lịch mẫu này' }).click();
    for (const fromForm of [false, true]) {
      if (fromForm) {
        await expect(page.locator('.form-presets-bar')).toBeHidden();
        await page.getByRole('button', { name: 'Đổi mẫu' }).click();
        await page.locator('.form-preset-btn').nth((index + 1) % presets.length).click();
        await page.getByRole('button', { name: 'Đổi mẫu' }).click();
        await page.locator('.form-preset-btn').nth(index).click();
      }
      await expect(page.getByLabel(/Điểm xuất phát/).first()).toHaveValue(origin);
      await expect(page.getByLabel(/Điểm đến du lịch/).first()).toHaveValue(destination);
      await expect(budget(page)).toHaveValue(limit);
      await expect(page.locator('.trip-summary')).toContainText(`${days} ngày · ${travelers} người`);
    }
  }
});

test('a private note survives preset, editing and recalculation, with no raw text in exports', async ({page}) => {
  const noteText = 'Mình muốn ngắm cảnh sông nước, tránh leo núi.';
  const result = fixture('response_complete_feasible');
  const summary = 'Điểm phù hợp trong lịch gồm Tràng An.';
  result.explanations.push({explanation_id: 'E-PREFERENCES', text: summary});
  const requests: Record<string, unknown>[] = [];
  await page.route(route, r => {
    requests.push(r.request().postDataJSON());
    return r.fulfill({json:result});
  });
  await page.goto(planner);
  const note = page.getByRole('textbox', {name:/Bạn muốn bổ sung/});
  await expect(note).toHaveAttribute('maxlength', '300');
  await note.fill('Liên hệ 090.123.4567');
  await submit(page).click();
  await expect(note).toHaveAttribute('aria-invalid','true');
  expect(requests).toHaveLength(0);
  await note.fill('  ' + noteText + '  ');
  await page.locator('.form-preset-btn').first().click();
  await submit(page).click();
  await expect(page.locator('.preference-summary')).toContainText(summary);
  await expect(page.locator('.trip-brief')).not.toContainText(summary);
  expect(requests[0]).toMatchObject({preference_note: noteText, days: 3, budget_vnd: 11000000});
  const download = page.waitForEvent('download');
  await exportPlan(page).click();
  expect(readFileSync(await (await download).path(), 'utf8')).not.toContain(noteText);
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  await expect(note).toHaveValue(noteText);
  await note.fill('   ');
  await page.getByRole('button', {name:'Tính toán lại', exact:true}).click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1]).not.toHaveProperty('preference_note');
  expect(requests[1]).not.toHaveProperty('interpret_with_gemini');
});


test('Gemini auto-analysis, wish disclosure and an unsuccessful optional edit on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/api/v2/capabilities', async handler => {
    const original = await handler.fetch();
    const caps = await original.json();
    await handler.fulfill({ json: { ...caps, supports_gemini_preferences: true, supports_extra_activity: true } });
  });
  const result = fixture('response_complete_feasible');
  result.explanations.push(
    {explanation_id:'E-PREFERENCES', text:'Điểm phù hợp trong lịch gồm Tràng An.'},
    {explanation_id:'E-WISH-0', text:'Gemini đã phân tích mong muốn của bạn.'},
    {explanation_id:'E-WISH-1', text:'Ưu tiên đi thuyền.'},
    {explanation_id:'E-WISH-2', text:'Đã xếp đi thuyền tại Tràng An.'},
    {explanation_id:'E-WISH-3', text:'Chưa xếp được hoạt động mua quà.'},
  );
  result.days[0].free_time_reason = 'Bạn còn thời gian tự do.';
  result.days[0].available_extras = ['visit', 'cafe', 'evening'];
  let releaseFirst!: () => void;
  const firstPending = new Promise<void>(resolve => { releaseFirst = resolve; });
  const requests: any[] = [];
  await page.route(route, async handler => {
    requests.push(handler.request().postDataJSON());
    if (requests.length === 1) await firstPending;
    await handler.fulfill({ json: result });
  });
  await page.goto(planner);
  await expect(page.locator('.trip-note input[type="checkbox"]')).toHaveCount(0);
  await expect(page.locator('.trip-note__hint')).toContainText('Gemini (Google) sẽ phân tích ghi chú');
  const noteInput = page.getByRole('textbox', { name: /Bạn muốn bổ sung/ });
  await noteInput.click();
  await noteInput.pressSequentially('Muốn đi thuyền, chiều thư thả.');
  expect(requests).toHaveLength(0);
  await accessible(page);
  await submit(page).click();
  await expect(page.getByText('Đang phân tích mong muốn của bạn…')).toBeVisible();
  releaseFirst();
  const note = page.getByText('Đã xếp đi thuyền tại Tràng An.');
  await expect(page.locator('.wish-result')).toBeVisible();
  expect(requests[0].interpret_with_gemini).toBe(true);
  await expect(note).toBeHidden();
  await page.getByText('Theo ghi chú của bạn').click();
  await expect(note).toBeVisible();
  await expect(page.locator('.wish-result__item--confirmed .wish-result__icon--ok')).toHaveCount(1);
  await expect(page.locator('.wish-result__item--caveat .wish-result__icon--ok')).toHaveCount(0);
  await expect(page.locator('.trip-brief')).not.toContainText('Gemini');
  await page.getByRole('button', { name: 'Giữ thời gian tự do' }).click();
  await expect(page.getByRole('button', { name: 'Thêm cà phê' })).toHaveCount(0);
  expect(requests.length).toBe(1);
  await page.getByRole('button', { name: 'Xem lại gợi ý' }).click();
  await page.getByRole('button', { name: 'Thêm cà phê' }).click();
  await expect(page.getByText(/Chưa thể thêm hoạt động phù hợp/)).toBeVisible();
  expect(requests[1].extra_activity).toMatchObject({ day: 1, kind: 'cafe' });
  expect(requests[1].extra_activity.baseline.length).toBe(result.days.length);
  await expect(note).toBeVisible();
  await page.getByRole('button', { name: 'Sửa mong muốn' }).click();
  await expect(page.getByRole('dialog').locator('.trip-note input[type="checkbox"]')).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Chỉ xử lý trong VietRoute' }).click();
  await expect(page.getByRole('dialog')).toContainText('Chỉ xử lý ghi chú trong VietRoute');
  await page.getByRole('button', {name:'Tính toán lại', exact:true}).click();
  await expect.poll(() => requests.length).toBe(3);
  expect(requests[2].preference_note).toBe('Muốn đi thuyền, chiều thư thả.');
  expect(requests[2]).not.toHaveProperty('interpret_with_gemini');
  expect(requests[2]).not.toHaveProperty('extra_activity');
});

test('auto-Gemini omits blank notes, preserves local-only mode on quick replan, and handles fallback cleanly', async ({ page }) => {
  await page.route('**/api/v2/capabilities', async handler => {
    const caps = await (await handler.fetch()).json();
    await handler.fulfill({ json: { ...caps, supports_gemini_preferences: true, supports_extra_activity: true } });
  });
  const result = fixture('response_complete_feasible');
  result.explanations.push(
    { explanation_id: 'E-PREFERENCES', text: 'Điểm phù hợp trong lịch gồm Tràng An.' },
    { explanation_id: 'E-WISH-0', text: 'Gemini chưa phân tích được ghi chú. VietRoute đã đối chiếu với danh mục.' },
  );
  result.warnings.push({ code: 'MODEL_UNAVAILABLE', message: 'Gemini tạm thời không phản hồi.', affected_refs: [] });

  let holdBlank!: () => void;
  const blankPending = new Promise<void>(resolve => { holdBlank = resolve; });
  const requests: any[] = [];
  await page.route(route, async handler => {
    requests.push(handler.request().postDataJSON());
    if (requests.length === 1) await blankPending;
    await handler.fulfill({ json: result });
  });

  await page.goto(planner);
  await expect(page.locator('.trip-note input[type="checkbox"]')).toHaveCount(0);
  const noteInput = page.getByRole('textbox', { name: /Bạn muốn bổ sung/ });

  // 1. Whitespace-only note must omit both preference_note and interpret_with_gemini, and hide Gemini wait badge.
  await noteInput.fill('   ');
  await submit(page).click();
  await expect(page.getByText('Đang lập lịch trình')).toBeVisible();
  await expect(page.getByText('Đang phân tích mong muốn của bạn…')).toHaveCount(0);
  holdBlank();
  await expect(page.locator('.wish-result')).toBeVisible();
  expect(requests[0]).not.toHaveProperty('preference_note');
  expect(requests[0]).not.toHaveProperty('interpret_with_gemini');

  // 2. Opting into local-only must persist across quick replan and drawer edits.
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  await page.getByRole('dialog').getByRole('textbox', { name: /Bạn muốn bổ sung/ }).fill('Muốn đi thuyền');
  await page.getByRole('dialog').getByRole('button', { name: 'Chỉ xử lý trong VietRoute' }).click();
  await accessible(page);
  await page.getByRole('button', { name: 'Tính toán lại', exact: true }).click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1].preference_note).toBe('Muốn đi thuyền');
  expect(requests[1]).not.toHaveProperty('interpret_with_gemini');

  // Quick replan keeps local-only preference without retroactively sending to Gemini.
  await page.locator('.quickbar').getByLabel(/Ngân sách/).fill('12000000');
  await page.getByRole('button', { name: 'Áp dụng nhanh' }).click();
  await expect.poll(() => requests.length).toBe(3);
  expect(requests[2].preference_note).toBe('Muốn đi thuyền');
  expect(requests[2]).not.toHaveProperty('interpret_with_gemini');

  // Reopening drawer still keeps local-only until user switches back to Gemini.
  await page.getByRole('button', { name: /Sửa toàn bộ/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Chỉ xử lý ghi chú trong VietRoute');
  await page.getByRole('dialog').getByRole('button', { name: 'Dùng Gemini phân tích' }).click();
  await page.getByRole('button', { name: 'Tính toán lại', exact: true }).click();
  await expect.poll(() => requests.length).toBe(4);
  expect(requests[3].interpret_with_gemini).toBe(true);

  // Fallback notice has no fulfilled checkmark.
  await page.getByText('Theo ghi chú của bạn').click();
  await expect(page.getByText('Gemini chưa phân tích được ghi chú. VietRoute đã đối chiếu với danh mục.')).toBeVisible();
  await expect(page.locator('.wish-result__icon--ok')).toHaveCount(0);
  await expect(page.locator('.wish-result__icon--note')).toHaveCount(1);

  // Fixture / disabled Gemini backend hides Gemini prompt and never sends interpret_with_gemini.
  await page.route('**/api/v2/capabilities', r => r.fulfill({ json: {
    status: 'ok', data_mode: 'fixture', supports_preference_note: true, supports_gemini_preferences: false,
    intercity_modes: [{ mode: 'car', capability: 'supported' }], local_modes: [],
  }}));
  await page.goto(planner);
  await expect(page.locator('.trip-note')).not.toContainText('Gemini');
  await expect(page.getByRole('button', { name: 'Chỉ xử lý trong VietRoute' })).toHaveCount(0);
  await page.getByRole('textbox', { name: /Bạn muốn bổ sung/ }).fill('Muốn đi thuyền');
  await submit(page).click();
  await expect.poll(() => requests.length).toBe(5);
  expect(requests[4].preference_note).toBe('Muốn đi thuyền');
  expect(requests[4]).not.toHaveProperty('interpret_with_gemini');
});


test('adding an activity keeps the selected day and sends only visit facts', async ({ page }) => {
  await page.route('**/api/v2/capabilities', async handler => {
    const caps = await (await handler.fetch()).json();
    await handler.fulfill({ json: { ...caps, supports_extra_activity: true } });
  });
  const result = fixture('response_complete_feasible');
  const day = result.days[1];
  day.free_time_reason = 'Bạn còn thời gian tự do.';
  day.available_extras = ['visit'];
  let extra;
  await page.route(route, handler => {
    extra = handler.request().postDataJSON().extra_activity;
    if (extra) {
      result.request_id = 'revised-extra';
      const original = day.stops.find((s: any) => s.poi_id);
      day.stops.splice(-1, 0, { ...original, poi_id: 'unique-extra', stop_id: 'extra', purpose: 'visit', name: 'Công viên ven hồ' });
    }
    return handler.fulfill({ json: result });
  });
  await page.goto(planner);
  await submit(page).click();
  await page.getByRole('button', { name: 'Ngày 2', exact: true }).click();
  await page.getByRole('button', {name:'Thêm điểm tham quan'}).click();
  await expect(page.getByText(/Đã thêm hoạt động vào ngày 2/)).toBeVisible();
  expect(extra).toMatchObject({day:2,kind:'visit'});
  expect(JSON.stringify(extra)).not.toMatch(/coordinates|price|preference_note|arrival_time/);
  await expect(page.getByRole('button', { name: 'Ngày 2', exact: true })).toHaveAttribute('aria-pressed','true');
});
