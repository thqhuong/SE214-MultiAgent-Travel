import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';

function fixturePlan(name: string): PlanResponse {
  return JSON.parse(readFileSync(new URL(`../src/fixtures/${name}.json`, import.meta.url), 'utf8'));
}

// Minimal 1x1 transparent PNG so tile tests are deterministic without depending on external CDNs
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const submitLabel = 'Lập Kế Hoạch Chuyến Đi';

test.describe('SCRUM-49: Interactive 2D Itinerary Map, Segment Auto-Zoom & Dual View Modes', () => {
  test('renders 50/50 2D visual view with real tiles by default and switches cleanly to list view', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.route('**/*openstreetmap.org/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );
    await page.route('**/*cartocdn.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );

    await page.goto(new URL("/?view=planner&devtools=1", url).href);
    await page.getByRole('button', { name: submitLabel }).click();

    const visualTab = page.getByTestId('view-mode-visual2d');
    const listTab = page.getByTestId('view-mode-list');
    await expect(visualTab).toHaveAttribute('aria-selected', 'true');
    await expect(listTab).toHaveAttribute('aria-selected', 'false');

    const mapRegion = page.getByRole('region', { name: 'Bản đồ hành trình 2D' });
    await expect(mapRegion).toBeVisible();
    await expect(mapRegion).toHaveAttribute('data-offline', 'false');
    await expect(mapRegion).toContainText('Bản đồ lộ trình · Ngày 1');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(/^\d{2}:\d{2}$/);
    await expect(page.getByTestId('map2d-clock-activity')).toContainText(/Hà Nội|Ninh Bình/);

    // Verify fixed 50% right-half viewport (stays pinned while left column scrolls)
    const mapBoxBefore = await mapRegion.boundingBox();
    expect(mapBoxBefore).not.toBeNull();
    if (mapBoxBefore) {
      expect(mapBoxBefore.width).toBeGreaterThanOrEqual(1440 * 0.48);
      expect(mapBoxBefore.x).toBeGreaterThanOrEqual(700);
      expect(mapBoxBefore.height).toBeGreaterThanOrEqual(780);
    }

    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(100);
    const mapBoxAfter = await mapRegion.boundingBox();
    expect(mapBoxAfter).not.toBeNull();
    if (mapBoxBefore && mapBoxAfter) {
      expect(Math.abs(mapBoxAfter.y - mapBoxBefore.y)).toBeLessThanOrEqual(2);
      expect(Math.abs(mapBoxAfter.x - mapBoxBefore.x)).toBeLessThanOrEqual(2);
    }
    await page.evaluate(() => window.scrollTo(0, 0));

    // POI markers 1, 2 and budget ledger remain visible
    await expect(mapRegion.locator('.map2d-pin', { hasText: '1' })).toBeVisible();
    await expect(mapRegion.locator('.map2d-pin', { hasText: '2' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bản Kê Chi Phí Toàn Nhóm' })).toBeVisible();
    await expect(page.getByText(/5\.020\.000/).first()).toBeVisible();

    // Switch to "Xem dạng danh sách" -> hides 2D map, preserves standard list + budget sidebar
    await listTab.click();
    await expect(listTab).toHaveAttribute('aria-selected', 'true');
    await expect(mapRegion).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Bản Kê Chi Phí Toàn Nhóm' })).toBeVisible();
    await expect(page.locator('.tl-item').first()).toBeVisible();

    // Switch back to "Xem lịch trình 2D trực quan"
    await visualTab.click();
    await expect(mapRegion).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('auto-zooms per segment (intercity wide vs local zoomed-in) only on activation, with day and API key controls', async ({ page }) => {
    await page.route('**/*openstreetmap.org/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );
    await page.route('**/*maptiler.com/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );

    await page.goto(new URL("/?view=planner&devtools=1", url).href);
    await page.getByRole('button', { name: submitLabel }).click();

    const mapRegion = page.getByRole('region', { name: 'Bản đồ hành trình 2D' });
    await expect(mapRegion).toBeVisible();

    // Initial intercity segment Hanoi -> Ninh Binh zooms out (zoom <= 11)
    await expect.poll(async () => Number(await mapRegion.getAttribute('data-zoom'))).toBeLessThanOrEqual(11);

    // Hovering and tabbing must not change the route, time or viewport.
    const firstPoi = page
      .locator('.tl-item')
      .filter({ has: page.locator('.tag', { hasText: /^Tham quan$/ }) })
      .first();
    await expect(firstPoi).toBeVisible();
    const poiClock = (await firstPoi.locator('.tl-time strong').innerText()).replace(/^~/, '').trim();
    const poiName = (await firstPoi.locator('h3').innerText()).trim();

    const time = page.getByTestId('map2d-clock-time');
    const initialTime = await time.innerText();
    const paths = mapRegion.locator('path.simulated-leg, path.ors-route');
    await expect.poll(() => paths.count()).toBeGreaterThan(1);
    const routeCount = await paths.count();
    const firstLeg = page.locator('.tl-move .timeline-map-target').first();
    const poiButton = firstPoi.locator('.timeline-map-target');
    await firstPoi.hover();
    await poiButton.focus();
    await expect(time).toHaveText(initialTime);
    await expect(paths).toHaveCount(routeCount);
    await expect(firstPoi).not.toHaveClass(/is-map-highlighted/);

    await firstPoi.click();
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(poiClock);
    await expect(page.getByTestId('map2d-clock-activity')).toContainText(`Đang tham quan · ${poiName}`);
    await expect.poll(async () => Number(await mapRegion.getAttribute('data-zoom'))).toBeGreaterThanOrEqual(12);

    await expect(paths).toHaveCount(1);
    await firstLeg.hover();
    await firstLeg.focus();
    await expect(time).toHaveText(poiClock);
    await expect(poiButton).toHaveAttribute('aria-pressed', 'true');
    await firstLeg.click();
    await expect(firstLeg).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('map2d-clock-activity')).toContainText('Đang di chuyển');
    await expect(time).not.toHaveText(poiClock);
    await expect(paths).toHaveCount(1);
    await poiButton.press('Enter');
    await expect(time).toHaveText(poiClock);

    // Click "Toàn tuyến" to fit whole day bounds, then re-enable "Tự zoom theo chặng"
    await page.getByTestId('map2d-fitall-btn').click();
    await expect(paths).toHaveCount(routeCount);
    await expect.poll(async () => Number(await mapRegion.getAttribute('data-zoom'))).toBeLessThanOrEqual(11);
    await page.getByTestId('map2d-autozoom-btn').click();

    // Test optional MapTiler API key UI save & clear
    await page.getByTestId('map2d-apikey-btn').click();
    await page.getByTestId('map2d-apikey-input').fill('test_demo_key_123');
    await page.getByTestId('map2d-apikey-save').click();
    await expect(page.getByTestId('map2d-apikey-btn')).toContainText('MapTiler');
    await page.getByTestId('map2d-apikey-btn').click();
    await page.getByTestId('map2d-apikey-clear').click();
    await expect(page.getByTestId('map2d-apikey-btn')).toContainText('API Key');

    // Switch to Day 2 -> header and clock update cleanly
    await page.getByRole('button', { name: /Ngày 2/i }).click();
    await expect(mapRegion).toContainText('Bản đồ lộ trình · Ngày 2');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(/^\d{2}:\d{2}$/);
  });

  test('supports time scrubber dragging and 3-beat paced play/pause simulation', async ({ page }) => {
    await page.route('**/*openstreetmap.org/**', (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );

    await page.goto(new URL("/?view=planner&devtools=1", url).href);
    await page.getByRole('button', { name: submitLabel }).click();

    const slider = page.getByTestId('map2d-time-slider');
    await expect(slider).toBeVisible();

    const selected = page.locator('.tl-item .timeline-map-target').last();
    await selected.press('Space');
    await expect(selected).toHaveAttribute('aria-pressed', 'true');
    const minVal = Number(await slider.getAttribute('min'));
    const midMoveVal = String(minVal + 30);
    await slider.fill(midMoveVal);
    await expect(selected).toHaveAttribute('aria-pressed', 'false');

    const expectedH = String(Math.floor(Number(midMoveVal) / 60)).padStart(2, '0');
    const expectedM = String(Number(midMoveVal) % 60).padStart(2, '0');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(`${expectedH}:${expectedM}`);
    await expect(page.getByTestId('map2d-clock-activity')).toContainText('Đang di chuyển');
    await expect(page.getByTestId('map2d-vehicle')).toBeVisible();

    // Scrubbing into a leg and playing must not jump back to its start.
    const toggle = page.getByTestId('map2d-play-btn');
    await toggle.click();
    await expect.poll(async () => Number(await slider.inputValue()), { timeout: 950 })
      .toBeGreaterThan(Number(midMoveVal));
    await toggle.click();

    // Advance across a slow frame without losing elapsed time at 1x.
    await slider.fill(String(minVal));
    await page.clock.install();
    await toggle.click();
    await page.clock.fastForward(1200);
    await expect.poll(async () => Number(await slider.inputValue()), { timeout: 600 })
      .toBeGreaterThan(minVal);
    await toggle.click();

    // Reset to start of day and switch to 2x to verify pre_move -> moving -> at_stop_hold
    await slider.fill(String(minVal));
    const startClockText = await page.getByTestId('map2d-clock-time').innerText();
    await page.getByTestId('map2d-speed-btn').click();
    await expect(page.getByTestId('map2d-speed-btn')).toHaveText('2x');

    const playBtn = page.getByTestId('map2d-play-btn');
    await playBtn.click();

    // The departure badge briefly keeps the clock steady.
    const phaseBadge = page.getByTestId('map2d-playback-phase');
    await expect(phaseBadge).toHaveText('Chuẩn bị khởi hành');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(startClockText);

    // Beat 2: Moving animation advances clock smoothly with vehicle visible
    await expect(phaseBadge).toHaveText('Đang di chuyển', { timeout: 1_100 });
    await expect(page.getByTestId('map2d-vehicle')).toBeVisible();
    await expect.poll(async () => page.getByTestId('map2d-clock-time').innerText()).not.toBe(startClockText);

    // Beat 3: Arrival hold locks on destination arrival time
    await expect(phaseBadge).toHaveText('Đã đến điểm', { timeout: 6_000 });
    await playBtn.click();
  });

  test('degrades gracefully when offline (tiles blocked) and when plan is infeasible/empty', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Abort external map tiles to simulate offline hall / blocked tile CDN
    await page.route('**/*cartocdn.com/**', (route) => route.abort());
    await page.route('**/*openstreetmap.org/**', (route) => route.abort());
    await page.route('**/*arcgisonline.com/**', (route) => route.abort());
    await page.route('**/*maptiler.com/**', (route) => route.abort());

    await page.goto(new URL("/?view=planner&devtools=1", url).href);
    await page.getByRole('button', { name: submitLabel }).click();

    const mapRegion = page.getByRole('region', { name: 'Bản đồ hành trình 2D' });
    await expect(mapRegion).toBeVisible();
    await expect(mapRegion).toHaveAttribute('data-offline', 'true', { timeout: 8_000 });
    await expect(mapRegion).toContainText('Sơ đồ tọa độ (Offline)');
    await expect(mapRegion.locator('.map2d-pin', { hasText: '1' })).toBeVisible();

    // Switch route to return infeasible budget fixture -> map renders clean empty fallback
    const infeasiblePlan = {
      ...fixturePlan('response_infeasible_budget'),
      days: [],
    };
    await page.route('**/api/v2/plans', (route) => route.fulfill({ json: infeasiblePlan }));
    await page.route('**/api/v2/plans/stream', (route) => route.fulfill({ status: 404 }));
    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    await page.getByRole('button', { name: 'Tính toán lại' }).click();

    await expect(page.locator('.hero__badges')).toContainText('Không khả thi (Infeasible)');
    await expect(mapRegion).toContainText('Chưa có lộ trình tọa độ cho ngày này.');
    expect(errors).toEqual([]);
  });
});
