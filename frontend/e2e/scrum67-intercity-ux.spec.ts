import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';
import {
  buildFlightArcPoints,
  isBicycleCustomLabel,
  travelPath,
} from '../src/utils/itineraryClock';

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

function fixturePlan(name: string): PlanResponse {
  return JSON.parse(readFileSync(new URL(`../src/fixtures/${name}.json`, import.meta.url), 'utf8'));
}

function encodePolyline(points: Array<[number, number]>): string {
  const encodeValue = (value: number) => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    let out = '';
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
    return out;
  };
  let lastLat = 0;
  let lastLon = 0;
  let encoded = '';
  for (const [lat, lon] of points) {
    const iLat = Math.round(lat * 1e5);
    const iLon = Math.round(lon * 1e5);
    encoded += encodeValue(iLat - lastLat) + encodeValue(iLon - lastLon);
    lastLat = iLat;
    lastLon = iLon;
  }
  return encoded;
}

test.describe('SCRUM-67: Intercity route UX and extreme walk warning', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
    await page.route('**/*openstreetmap.org/**', route =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );
    await page.route('**/*cartocdn.com/**', route =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );
  });

  test('flight arc bends eastward over Vietnam corridor for both Hanoi <-> HCMC directions', () => {
    const noiBai: [number, number] = [21.2162, 105.8025];
    const tanSonNhat: [number, number] = [10.8136, 106.6626];

    const southArc = buildFlightArcPoints(noiBai, tanSonNhat);
    const northArc = buildFlightArcPoints(tanSonNhat, noiBai);

    expect(southArc.length).toBeGreaterThan(20);
    expect(northArc.length).toBe(southArc.length);
    const midSouth = southArc[Math.floor(southArc.length / 2)];
    const midNorth = northArc[Math.floor(northArc.length / 2)];
    // Midpoint stays East of Laos/Vietnam border (~108.0E+, off the Da Nang coast).
    expect(midSouth[1]).toBeGreaterThanOrEqual(108.0);
    expect(midNorth[1]).toBeGreaterThanOrEqual(108.0);
    expect(midSouth[1]).toBeCloseTo(midNorth[1], 4);
  });

  test('coach reference polyline is rendered even when bus station hub is several km from city center', () => {
    const base = fixturePlan('response_complete_feasible');
    const centerStart: [number, number] = [21.0278, 105.8342];
    const centerEnd: [number, number] = [10.8231, 106.6297];
    // Simulate bus hubs ~6-8 km away from city centers
    const hubStart: [number, number] = [20.9794, 105.8414];
    const hubEnd: [number, number] = [10.7418, 106.6194];
    const poly = encodePolyline([centerStart, [16.0544, 108.2022], centerEnd]);

    const refLeg = {
      ...base.days[0].legs[0],
      scope: 'intercity' as const,
      mode: 'coach',
      route_support: 'unavailable' as const,
      distance_meters: null,
      duration_minutes_range: null,
      route_polyline: poly,
    };

    const path = travelPath(refLeg, hubStart, hubEnd);
    expect(path.routed).toBe(false);
    expect(path.referenceRoad).toBe(true);
    expect(path.points.length).toBe(3);
    expect(path.points[1][1]).toBeCloseTo(108.2022, 3);

    // Reversed polyline must still be rejected
    const reversed = travelPath(refLeg, hubEnd, hubStart);
    expect(reversed.referenceRoad).toBeUndefined();
    expect(reversed.points).toHaveLength(2);
  });

  test('custom label bicycle helper distinguishes bicycle from other vehicles', () => {
    expect(isBicycleCustomLabel('Xe đạp')).toBe(true);
    expect(isBicycleCustomLabel('xe dap the thao')).toBe(true);
    expect(isBicycleCustomLabel('Bicycle')).toBe(true);
    expect(isBicycleCustomLabel('Thuyền')).toBe(false);
    expect(isBicycleCustomLabel('Tàu thủy')).toBe(false);
    expect(isBicycleCustomLabel(null)).toBe(false);
  });

  test('TripInputForm shows subtle 50 km walk hint only for cross-province walking', async ({ page }) => {
    await page.goto(new URL('/?view=planner', url).href);
    const intercitySelect = page.getByLabel('Phương tiện liên tỉnh');
    await intercitySelect.selectOption('walk');
    const hint = page.getByTestId('intercity-walk-hint');
    await expect(hint).toBeVisible();
    await expect(hint).toContainText('50 km');

    // Switch to another mode -> hint hides
    await intercitySelect.selectOption('coach');
    await expect(hint).toBeHidden();

    // Switch to same province + walk -> hint stays hidden
    await page.getByLabel(/Điểm xuất phát/).fill('Hà Nội');
    await page.getByLabel(/Điểm đến du lịch/).fill('Hà Nội');
    await intercitySelect.selectOption('walk');
    await expect(hint).toBeHidden();
  });

  test('flight displays air distance and simulated flight arc legend instead of 1655 km road distance', async ({ page }) => {
    const base = fixturePlan('response_complete_feasible');
    const hn: [number, number] = [105.8025, 21.2162];
    const hcm: [number, number] = [106.6626, 10.8136];
    const flightPlan: PlanResponse = {
      ...base,
      data_mode: 'live',
      resolved_locations: {
        origin: { ...base.resolved_locations.origin, name: 'Hà Nội', province: 'Hà Nội', coordinates: hn },
        destination: { ...base.resolved_locations.destination, name: 'TP. Hồ Chí Minh', province: 'TP. Hồ Chí Minh', coordinates: hcm },
        relation: 'cross_province',
      },
      transport: {
        intercity: { requested_mode: 'flight', selected_mode: 'flight', route_support: 'unavailable', reason: 'no airline API' },
        local: base.transport.local,
      },
      days: [
        {
          ...base.days[0],
          stops: [
            { ...base.days[0].stops[0], kind: 'origin_anchor', name: 'Sân bay Nội Bài', coordinates: hn, arrival_time: '07:00', departure_time: '07:00', visit_minutes: 0 },
            { ...base.days[0].stops[1], kind: 'destination_anchor', name: 'Sân bay Tân Sơn Nhất', coordinates: hcm, arrival_time: null, departure_time: null, visit_minutes: 0 },
          ],
          legs: [
            {
              ...base.days[0].legs[0],
              from_stop_id: base.days[0].stops[0].stop_id,
              to_stop_id: base.days[0].stops[1].stop_id,
              scope: 'intercity',
              mode: 'flight',
              route_support: 'unavailable',
              distance_meters: null,
              duration_minutes_range: null,
              route_polyline: null,
              departure_time: '07:00',
              arrival_time: null,
            },
          ],
        },
      ],
      explanations: [
        {
          explanation_id: 'E-ROAD-REF',
          text: 'Tham khảo đường bộ bằng ô tô: khoảng 1655 km, 1240–1300 phút.',
          source_ids: [],
          citation_ids: [],
          assumption_ids: [],
        },
      ],
    };

    await page.route('**/api/v2/plans', route => route.fulfill({ json: flightPlan }));
    await page.goto(new URL('/?view=planner', url).href);
    await page.getByLabel('Phương tiện liên tỉnh').selectOption('flight');
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();

    await expect(page.locator('.tl-move__meta')).toContainText('đường chim bay');
    await expect(page.locator('.tl-move__meta')).not.toContainText('1655');
    await expect(page.locator('.map2d-legend')).toContainText('Đường bay mô phỏng');
  });

  test('other mode omits fabricated road duration and uses bicycle or compass icon', async ({ page }) => {
    const base = fixturePlan('response_complete_feasible');
    const hn: [number, number] = [105.8342, 21.0278];
    const hcm: [number, number] = [106.6297, 10.8231];
    const makeOtherPlan = (): PlanResponse => ({
      ...base,
      data_mode: 'live',
      resolved_locations: {
        origin: { ...base.resolved_locations.origin, name: 'Hà Nội', province: 'Hà Nội', coordinates: hn },
        destination: { ...base.resolved_locations.destination, name: 'TP. Hồ Chí Minh', province: 'TP. Hồ Chí Minh', coordinates: hcm },
        relation: 'cross_province',
      },
      transport: {
        intercity: { requested_mode: 'other', selected_mode: 'other', route_support: 'unavailable', reason: 'custom' },
        local: base.transport.local,
      },
      days: [
        {
          ...base.days[0],
          stops: [
            { ...base.days[0].stops[0], kind: 'origin_anchor', name: 'Hà Nội', coordinates: hn, arrival_time: '07:00', departure_time: '07:00', visit_minutes: 0 },
            { ...base.days[0].stops[1], kind: 'destination_anchor', name: 'TP. Hồ Chí Minh', coordinates: hcm, arrival_time: null, departure_time: null, visit_minutes: 0 },
          ],
          legs: [
            {
              ...base.days[0].legs[0],
              from_stop_id: base.days[0].stops[0].stop_id,
              to_stop_id: base.days[0].stops[1].stop_id,
              scope: 'intercity',
              mode: 'other',
              route_support: 'unavailable',
              distance_meters: null,
              duration_minutes_range: null,
              route_polyline: null,
              departure_time: '07:00',
              arrival_time: null,
            },
          ],
        },
      ],
      explanations: [
        {
          explanation_id: 'E-ROAD-REF',
          text: 'Tham khảo đường bộ bằng ô tô: khoảng 1655 km, 1240–1300 phút.',
          source_ids: [],
          citation_ids: [],
          assumption_ids: [],
        },
      ],
    });

    await page.route('**/api/v2/plans', route => route.fulfill({ json: makeOtherPlan() }));

    // Case 1: "Xe đạp" -> bike icon, no fabricated ~21h estimate
    await page.goto(new URL('/?view=planner', url).href);
    await page.getByLabel('Phương tiện liên tỉnh').selectOption('other');
    await page.getByLabel('Phương tiện liên tỉnh khác').fill('Xe đạp');
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();

    await expect(page.locator('.tl-move__meta')).toContainText('Chưa ước tính thời gian cho phương tiện tự nhập');
    await expect(page.locator('.tl-move__meta')).not.toContainText('Ước tính');
    await expect(page.locator('.tl-move__clock')).toHaveCount(0);
    await expect(page.locator('.tl-item .tl-time').nth(1)).toContainText('Tự chủ động');
    await expect(page.locator('.tl-move__body svg.lucide-bike')).toBeVisible();

    // Case 2: "Thuyền" -> compass icon (not car)
    await page.goto(new URL('/?view=planner', url).href);
    await page.getByLabel('Phương tiện liên tỉnh').selectOption('other');
    await page.getByLabel('Phương tiện liên tỉnh khác').fill('Thuyền');
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();

    await expect(page.locator('.tl-move__body svg.lucide-compass')).toBeVisible();
    await expect(page.locator('.tl-move__body svg.lucide-car')).toHaveCount(0);
  });

  test('WALK_DISTANCE_EXTREME displays prominent banner with edit transport action', async ({ page }) => {
    const base = fixturePlan('response_complete_feasible');
    const walkPlan: PlanResponse = {
      ...base,
      data_mode: 'live',
      feasibility: 'infeasible',
      validation: { ...base.validation, feasibility: 'infeasible' },
      warnings: [
        {
          code: 'WALK_DISTANCE_EXTREME',
          message: 'Chặng đi bộ liên tỉnh quá xa (~1742 km), không khả thi cho lịch trình 1–5 ngày. Vui lòng đổi phương tiện.',
          affected_refs: ['D1-L1'],
        },
      ],
    };

    await page.route('**/api/v2/plans', route => route.fulfill({ json: walkPlan }));
    await page.goto(new URL('/?view=planner', url).href);
    await page.getByLabel('Phương tiện liên tỉnh').selectOption('walk');
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();

    const banner = page.getByTestId('walk-distance-warning');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('1742 km');
    await expect(banner.getByRole('button', { name: 'Đổi phương tiện' })).toBeVisible();
  });
});
