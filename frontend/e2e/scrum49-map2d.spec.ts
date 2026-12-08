import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';

function fixturePlan(name: string): PlanResponse {
  return JSON.parse(readFileSync(new URL(`../src/fixtures/${name}.json`, import.meta.url), 'utf8'));
}

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const submitLabel = 'Lập Kế Hoạch Chuyến Đi';

test.describe('SCRUM-49: Interactive 2D Itinerary Map & Journey Clock', () => {
  test('renders 2D map, journey clock, numbered POI pins and preserves budget ledger', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(url);
    await page.getByRole('button', { name: submitLabel }).click();

    const mapRegion = page.getByRole('region', { name: 'Bản đồ hành trình 2D' });
    await expect(mapRegion).toBeVisible();
    await expect(mapRegion).toContainText('Bản đồ lộ trình · Ngày 1');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(/^\d{2}:\d{2}$/);
    await expect(page.getByTestId('map2d-clock-activity')).toContainText(/Hà Nội|Ninh Bình/);

    // POI markers 1 and 2 are rendered on the map
    await expect(mapRegion.locator('.map2d-pin', { hasText: '1' })).toBeVisible();
    await expect(mapRegion.locator('.map2d-pin', { hasText: '2' })).toBeVisible();

    // Budget ledger remains intact right below the map
    await expect(page.getByRole('heading', { name: 'Bản Kê Chi Phí Toàn Nhóm' })).toBeVisible();
    await expect(page.getByText(/5\.020\.000/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('syncs clock and map highlight on timeline hover and day switch', async ({ page }) => {
    await page.goto(url);
    await page.getByRole('button', { name: submitLabel }).click();

    const mapRegion = page.getByRole('region', { name: 'Bản đồ hành trình 2D' });
    await expect(mapRegion).toBeVisible();

    // Hover first sightseeing POI stop on left timeline -> clock jumps to that POI's arrival time & highlights it
    const firstPoi = page
      .locator('.tl-item')
      .filter({ has: page.locator('.tag', { hasText: /^Tham quan$/ }) })
      .first();
    await expect(firstPoi).toBeVisible();
    const poiClock = (await firstPoi.locator('.tl-time strong').innerText()).replace(/^~/, '').trim();
    const poiName = (await firstPoi.locator('h3').innerText()).trim();

    await firstPoi.hover();
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(poiClock);
    await expect(page.getByTestId('map2d-clock-activity')).toContainText(`Đang tham quan · ${poiName}`);

    // Hover first connecting leg -> shows moving phase + vehicle marker
    await page.locator('.tl-move').first().hover();
    await expect(page.getByTestId('map2d-clock-activity')).toContainText('Đang di chuyển');
    await expect(page.getByTestId('map2d-vehicle')).toBeVisible();

    // Switch to Day 2 -> header and clock update cleanly
    await page.getByRole('button', { name: /Ngày 2/i }).click();
    await expect(mapRegion).toContainText('Bản đồ lộ trình · Ngày 2');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(/^\d{2}:\d{2}$/);
  });

  test('supports time scrubber dragging and play/pause simulation', async ({ page }) => {
    await page.goto(url);
    await page.getByRole('button', { name: submitLabel }).click();

    const slider = page.getByTestId('map2d-time-slider');
    await expect(slider).toBeVisible();

    const minVal = Number(await slider.getAttribute('min'));
    const midMoveVal = String(minVal + 30);
    await slider.fill(midMoveVal);

    const expectedH = String(Math.floor(Number(midMoveVal) / 60)).padStart(2, '0');
    const expectedM = String(Number(midMoveVal) % 60).padStart(2, '0');
    await expect(page.getByTestId('map2d-clock-time')).toHaveText(`${expectedH}:${expectedM}`);
    await expect(page.getByTestId('map2d-clock-activity')).toContainText('Đang di chuyển');
    await expect(page.getByTestId('map2d-vehicle')).toBeVisible();

    // Click Play button and verify clock advances
    const playBtn = page.getByTestId('map2d-play-btn');
    await playBtn.click();
    await page.waitForTimeout(450);
    const timeAfterPlay = await page.getByTestId('map2d-clock-time').innerText();
    expect(timeAfterPlay > `${expectedH}:${expectedM}`).toBe(true);
    await playBtn.click();
  });

  test('degrades gracefully when offline (tiles blocked) and when plan is infeasible/empty', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Abort external map tiles to simulate offline hall / blocked tile CDN
    await page.route('**/*cartocdn.com/**', (route) => route.abort());
    await page.route('**/*openstreetmap.org/**', (route) => route.abort());

    await page.goto(url);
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
    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    await page.getByRole('button', { name: 'Tính toán lại' }).click();

    await expect(page.locator('.hero__badges')).toContainText('Không khả thi (Infeasible)');
    await expect(mapRegion).toContainText('Chưa có lộ trình tọa độ cho ngày này.');
    expect(errors).toEqual([]);
  });
});
