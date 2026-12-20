import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';
import {
  buildDayMapTimeline, buildDayPlaybackSteps, evaluateClockAtMinute,
  evaluatePlaybackStep, positionOnPath, resolveStopCoordinates, travelPath,
} from '../src/utils/itineraryClock';

const planner = new URL('/?view=planner', process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000').href;
const fixture = (): PlanResponse => JSON.parse(readFileSync(
  new URL('../src/fixtures/response_complete_feasible.json', import.meta.url), 'utf8',
));
// A synthetic detour through [20.64, 106.20] between the first two fixture stops.
const curve = 'ccj_CwsaeSb{jAgpbA~mjAz{u@';

// These tests control the REST response and inspect the resulting request body.
test.beforeEach(async ({ page }) => {
  await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
});

test('curved route uses distance for both clock scrubbing and paced movement', () => {
  const plan = fixture();
  const day = plan.days[0];
  day.legs[0].route_polyline = curve;
  const timeline = buildDayMapTimeline(day, plan, {}, {}, '07:45');
  const leg = timeline.legs[0];
  expect(leg.path.routed).toBe(true);
  expect(leg.path.points[1]).toEqual([20.64, 106.2]);
  const minute = leg.startMin + 51;
  const progress = 51 / (leg.endMin - leg.startMin);
  const step = buildDayPlaybackSteps(timeline).find(s => s.kind === 'moving')!;
  const manual = evaluateClockAtMinute(timeline, minute);
  const moving = evaluatePlaybackStep(step, progress);
  expect(manual.vehicleLatLng).toEqual(moving.vehicleLatLng);
  expect(manual.vehicleLatLng![1]).toBeGreaterThan(106.1);
  expect(positionOnPath(leg.path, 1).point).toEqual([20.2536, 105.9189]);
});

test('malformed paths fall back safely and missing POIs do not appear at the destination', () => {
  const plan = fixture();
  const { stops, legs } = plan.days[0];
  for (const route_polyline of [null, '', '????', '???', '!!!!!!', '~~~~~~~', curve.slice(0, -1)]) {
    const path = travelPath({ ...legs[0], route_polyline }, [21.0285,105.8542], [20.2536,105.9189]);
    expect(path.routed).toBe(false);
    expect(path.points).toHaveLength(2);
  }
  expect(resolveStopCoordinates({ ...stops[1], coordinates: null }, stops, plan)).toBeNull();
  const pause = { ...stops[2], coordinates: null, location_ref_stop_id: stops[1].stop_id };
  expect(resolveStopCoordinates(pause, stops, plan)).toEqual([20.2536, 105.9189]);
  const zero = { ...legs[0], distance_meters: 0, buffer_minutes: 0,
    duration_minutes_range: { lower: 0, upper: 0 } };
  const timeline = buildDayMapTimeline({ ...plan.days[0], legs: [zero] }, plan, {}, {}, '07:45');
  expect(buildDayPlaybackSteps(timeline).some(s => s.kind === 'moving')).toBe(false);
});

test('place suggestions debounce, drop stale results and submit the selected province', async ({ page }) => {
  const queries: string[] = [];
  await page.route('**/api/v2/places/search?*', async route => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get('limit')).toBe('5');
    const q = url.searchParams.get('q')!;
    queries.push(q);
    if (q === 'Nin') await new Promise(resolve => setTimeout(resolve, 950));
    await route.fulfill({ json: { places: Array.from({ length: 6 }, (_, i) => ({
      name: q === 'Nin' ? 'Old result' : 'Hoa Lư', province: 'Ninh Bình', place_id: String(i),
    })) } });
  });
  await page.route('**/api/v2/plans', r => r.fulfill({ json: fixture() }));
  await page.goto(planner);
  const field = page.getByLabel(/Điểm đến du lịch/);
  await field.fill('Ni');
  await page.waitForTimeout(550);
  expect(queries).toHaveLength(0);
  await field.fill('Nin');
  await expect.poll(() => queries.length).toBe(1);
  await field.fill('Hoa');
  await field.fill('Hoa Lư');
  await expect(page.getByRole('option').and(page.locator('li'))).toHaveCount(5);
  await page.waitForTimeout(550);
  expect(queries).toEqual(['Nin', 'Hoa Lư']);
  await expect(page.getByRole('listbox')).not.toContainText('Old result');
  await field.press('ArrowDown');
  await field.press('Enter');
  const req = page.waitForRequest('**/api/v2/plans');
  await page.locator('button[type=submit]').last().click();
  expect((await req).postDataJSON().destination).toEqual({ query: 'Hoa Lư', province: 'Ninh Bình' });
});

test('unavailable suggestions allow a free-text destination', async ({ page }) => {
  await page.route('**/api/v2/places/search?*', r => r.fulfill({ status: 503, json: {} }));
  await page.route('**/api/v2/plans', r => r.fulfill({ json: fixture() }));
  await page.goto(planner);
  await page.getByLabel(/Điểm đến du lịch/).fill('Ba Tơ');
  await expect(page.getByText(/Chưa tải được gợi ý/)).toBeVisible();
  const req = page.waitForRequest('**/api/v2/plans');
  await page.locator('button[type=submit]').last().click();
  expect((await req).postDataJSON().destination).toEqual({ query: 'Ba Tơ', province: null });
});

test('live model fallback, routed and simulated legs stay distinct without map tiles', async ({ page }) => {
  const response = fixture();
  response.data_mode = 'live';
  response.warnings = [{ code: 'MODEL_UNAVAILABLE', message: 'Gemini tạm ngừng.', affected_refs: [] }];
  response.days[0].legs[0].route_polyline = curve;
  await page.route(/https?:\/\/[^/]*(openstreetmap|cartocdn|arcgisonline|maptiler)\./, r => r.abort());
  await page.route('**/api/v2/capabilities', r => r.fulfill({ json: {
    status: 'ok', data_mode: 'live', intercity_modes: [{ mode: 'car', capability: 'supported' }],
    local_modes: [], providers: [{ name: 'gemini', status: 'unavailable' },
      { name: 'openrouteservice', status: 'configured' }],
  } }));
  await page.route('**/api/v2/plans', r => r.fulfill({ json: response }));
  await page.goto(planner);
  await expect(page.locator('.connection')).toContainText('Gemini chưa sẵn sàng');
  await page.locator('button[type=submit]').last().click();
  await expect(page.locator('.hero__badges')).toContainText('Lịch dự phòng');
  await expect(page.locator('.map2d-card')).toHaveAttribute('data-offline', 'true');
  await expect(page.locator('path.ors-route')).toHaveCount(1);
  expect(await page.locator('path.simulated-leg').count()).toBeGreaterThan(0);
  await page.getByTestId('view-mode-list').click();
  await expect(page.locator('.btn-export')).toBeVisible();
});

test('resizing a routed leg to phone width keeps the vehicle inside the map', async ({ page }) => {
  const response = fixture();
  response.days[0].legs[0].route_polyline = curve;
  await page.route(/https?:\/\/[^/]*(openstreetmap|cartocdn|arcgisonline|maptiler)\./, r => r.abort());
  await page.route('**/api/v2/plans', r => r.fulfill({ json: response }));
  await page.goto(planner);
  await page.locator('button[type=submit]').last().click();
  await expect(page.locator('path.ors-route')).toHaveCount(1);
  // At 07:50 the first route is already active, before the resize occurs.
  await page.getByTestId('map2d-time-slider').fill('470');
  await expect(page.getByTestId('map2d-vehicle')).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(async () => {
    const area = await page.locator('.map2d-viewport').boundingBox();
    const vehicle = await page.getByTestId('map2d-vehicle').boundingBox({ timeout: 1200 });
    return !!area && !!vehicle && vehicle.x > area.x && vehicle.y > area.y
      && vehicle.x + vehicle.width < area.x + area.width
      && vehicle.y + vehicle.height < area.y + area.height;
  }).toBe(true);
});
