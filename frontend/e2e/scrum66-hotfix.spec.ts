import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanResponse } from '../src/types/plan';

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

function fixturePlan(name: string): PlanResponse {
  return JSON.parse(readFileSync(new URL(`../src/fixtures/${name}.json`, import.meta.url), 'utf8'));
}

test.describe('SCRUM-66: Pre-defense hotfix regressions', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
  });

  test('overflowing >24h intercity leg renders (+1 ngày) consistently across timeline and 2D map', async ({ page }) => {
    await page.route('**/*openstreetmap.org/**', route =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );
    await page.route('**/*cartocdn.com/**', route =>
      route.fulfill({ status: 200, contentType: 'image/png', body: PNG_1X1 })
    );

    const base = fixturePlan('response_complete_feasible');
    const longDrivePlan: PlanResponse = {
      ...base,
      data_mode: 'live',
      resolved_locations: {
        ...base.resolved_locations,
        origin: {
          ...base.resolved_locations.origin,
          name: 'Hà Nội',
          province: 'Hà Nội',
          coordinates: [105.8342, 21.0278],
        },
        destination: {
          ...base.resolved_locations.destination,
          name: 'TP. Hồ Chí Minh',
          province: 'TP. Hồ Chí Minh',
          coordinates: [106.6602, 10.7626],
        },
        relation: 'cross_province',
      },
      days: [
        {
          day_number: 1,
          theme: 'Di chuyển xuyên Việt',
          stops: [
            {
              stop_id: 'D1-S1',
              kind: 'origin_anchor',
              name: 'Trung tâm Hà Nội',
              coordinates: [105.8342, 21.0278],
              arrival_time: '06:00',
              departure_time: '06:00',
              visit_minutes: 0,
              source_ids: ['S-ORS-GEO'],
              assumption_ids: [],
            },
            {
              stop_id: 'D1-S2',
              kind: 'destination_anchor',
              name: 'Trung tâm TP. Hồ Chí Minh',
              coordinates: [106.6602, 10.7626],
              arrival_time: null,
              departure_time: null,
              visit_minutes: 60,
              source_ids: ['S-ORS-GEO'],
              assumption_ids: [],
            },
          ],
          legs: [
            {
              leg_id: 'D1-L1',
              from_stop_id: 'D1-S1',
              to_stop_id: 'D1-S2',
              scope: 'intercity',
              mode: 'car',
              route_support: 'supported',
              departure_time: '06:00',
              arrival_time: null,
              distance_meters: 1_710_000,
              duration_minutes_range: { lower: 1410, upper: 1470 },
              buffer_minutes: 15,
              source_ids: ['S-ORS-ROUTE'],
              assumption_ids: [],
            },
          ],
        },
      ],
    };

    await page.route('**/api/v2/plans', route => route.fulfill({ json: longDrivePlan }));

    await page.goto(new URL('/?view=planner', url).href);
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();

    // Left timeline computes 06:00 + 1470 + 15 = 30:45 => 06:45 (+1 ngày), not "Chưa xác định giờ"
    const timeline = page.locator('.timeline');
    await expect(timeline).toContainText('06:45 (+1 ngày)');
    await expect(timeline).not.toContainText('Chưa xác định giờ');
    await expect(timeline).not.toContainText('Theo lịch hãng');

    // 2D map slider spans full 25h+ trip (not collapsed to ~60 minutes)
    const slider = page.getByTestId('map2d-time-slider');
    await expect(slider).toBeVisible();
    const minVal = Number(await slider.getAttribute('min'));
    const maxVal = Number(await slider.getAttribute('max'));
    expect(maxVal - minVal).toBeGreaterThanOrEqual(1500);

    // Scrubber right bound includes (+1 ngày)
    await expect(page.locator('.map2d-scrubber__bounds')).toContainText('(+1 ngày)');

    // Scrubbing past midnight keeps map2d-clock-time as HH:MM and puts (+1 ngày) in period pill
    await slider.fill(String(24 * 60 + 125));
    await expect(page.getByTestId('map2d-clock-time')).toHaveText('02:05');
    await expect(page.locator('.map2d-clock-pill__period')).toContainText('(+1 ngày)');
  });

  test('numeric inputs allow clearing without stuck 0 or default values in form and quickbar', async ({ page }) => {
    await page.goto(new URL('/?view=planner', url).href);

    const budget = page.getByLabel(/Tổng ngân sách toàn nhóm/);
    await budget.fill('');
    await expect(budget).toHaveValue('');
    await budget.pressSequentially('12000000');
    await expect(budget).toHaveValue('12000000');

    // Leading zeros stripped when followed by digits
    await budget.fill('012000000');
    await expect(budget).toHaveValue('12000000');

    await page.getByRole('button', { name: 'Tùy chọn nâng cao' }).click();
    const advancedSpinLabels = [
      'Di chuyển tối đa/ngày (phút)',
      'Đệm chuyển chặng (phút)',
      'Nghỉ ngơi tối thiểu/ngày (phút)',
      'Quy ước số người mỗi phòng (1–4)',
      'Số bữa ăn nhóm/ngày (1–3)',
    ];
    for (const label of advancedSpinLabels) {
      const input = page.getByLabel(label);
      await input.fill('');
      await expect(input).toHaveValue('');
    }
    await page.getByLabel('Di chuyển tối đa/ngày (phút)').fill('300');
    await page.getByLabel('Đệm chuyển chặng (phút)').fill('20');
    await page.getByLabel('Nghỉ ngơi tối thiểu/ngày (phút)').fill('45');
    await page.getByLabel('Quy ước số người mỗi phòng (1–4)').fill('2');
    await page.getByLabel('Số bữa ăn nhóm/ngày (1–3)').fill('3');

    await page.getByRole('checkbox', { name: /Tự ước tính đơn giá/ }).check();
    for (const label of ['Giá bữa ăn thấp nhất', 'Giá bữa ăn cao nhất', 'Giá phòng thấp nhất', 'Giá phòng cao nhất']) {
      const input = page.getByLabel(label);
      await input.fill('');
      await expect(input).toHaveValue('');
    }
    await page.getByLabel('Giá bữa ăn thấp nhất').fill('50000');
    await page.getByLabel('Giá bữa ăn cao nhất').fill('100000');
    await page.getByLabel('Giá phòng thấp nhất').fill('500000');
    await page.getByLabel('Giá phòng cao nhất').fill('900000');

    // Empty budget blocks submit with 0 API calls
    let apiCalls = 0;
    await page.route('**/api/v2/plans', async route => {
      apiCalls += 1;
      await route.continue();
    });
    await budget.fill('');
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();
    await expect(page.getByText('Ngân sách phải là số tiền nguyên dương (VND).')).toBeVisible();
    expect(apiCalls).toBe(0);

    // Submit valid plan and test ReplanControlBar quickbar numeric inputs
    await budget.fill('7000000');
    await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();
    await expect(page.locator('.quickbar')).toBeVisible();

    const quickBudget = page.locator('.quickbar').getByLabel(/Ngân sách/);
    const quickDays = page.locator('.quickbar').getByLabel(/Số ngày/);
    const quickTravelers = page.locator('.quickbar').getByLabel(/Số người/);

    await quickBudget.fill('');
    await expect(quickBudget).toHaveValue('');
    await quickBudget.pressSequentially('9000000');
    await expect(quickBudget).toHaveValue('9000000');

    await quickDays.fill('');
    await expect(quickDays).toHaveValue('');
    await quickDays.pressSequentially('3');
    await expect(quickDays).toHaveValue('3');

    await quickTravelers.fill('');
    await expect(quickTravelers).toHaveValue('');
    await quickTravelers.pressSequentially('4');
    await expect(quickTravelers).toHaveValue('4');
  });

  test('frontend validation parity blocks invalid assumptions, dates, phones, and street addresses', async ({ page }) => {
    let apiCalls = 0;
    await page.route('**/api/v2/plans', async route => {
      apiCalls += 1;
      await route.fulfill({ json: fixturePlan('response_complete_feasible') });
    });

    await page.goto(new URL('/?view=planner', url).href);
    const submit = page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' });
    const destination = page.getByRole('combobox', { name: /Điểm đến du lịch/i });

    // Street address in destination
    await destination.fill('123 Lê Lợi');
    await submit.click();
    await expect(page.getByText(/địa chỉ số nhà riêng|thông tin liên hệ/)).toBeVisible();

    // Spaced phone number in destination
    await destination.fill('090 123 4567');
    await submit.click();
    await expect(page.getByText(/Điểm đến không được chứa thông tin liên hệ/)).toBeVisible();

    // 7+ consecutive digits in destination
    await destination.fill('Khu 1234567');
    await submit.click();
    await expect(page.getByText(/Điểm đến không được chứa thông tin liên hệ/)).toBeVisible();

    // Restore valid destination, test invalid calendar date via DOM (type="date" allows programmatic value)
    await destination.fill('Ninh Bình');
    await page.getByRole('button', { name: 'Tùy chọn nâng cao' }).click();
    const startDate = page.getByLabel(/Ngày khởi hành/);
    await startDate.evaluate(el => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(el, '9999-12-31');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await submit.click();
    await expect(page.getByText(/31\/12\/9999/)).toBeVisible();
    await startDate.fill('');

    // Required custom price assumption when custom prices enabled
    await page.getByRole('checkbox', { name: /Tự ước tính đơn giá/ }).check();
    await page.getByLabel('Căn cứ giá ăn uống').fill('   ');
    await submit.click();
    await expect(page.getByText('Ghi chú mức giá phải từ 2 đến 200 ký tự.')).toBeVisible();

    // Verify JS date rollover ('2026-02-31') is rejected while real dates ('2026-02-28', '2028-02-29') pass
    const dateChecks = await page.evaluate(async () => {
      const { validatePlanRequest } = await import('/src/validation/planRequest.ts');
      const { mockFixtures } = await import('/src/fixtures/index.ts');
      const base = mockFixtures.requests.roundTrip;
      return {
        rollover: Boolean(validatePlanRequest({ ...base, start_date: '2026-02-31' }).errors.start_date),
        feb28: Boolean(validatePlanRequest({ ...base, start_date: '2026-02-28' }).errors.start_date),
        leap29: Boolean(validatePlanRequest({ ...base, start_date: '2028-02-29' }).errors.start_date),
      };
    });
    expect(dateChecks).toEqual({ rollover: true, feb28: false, leap29: false });

    expect(apiCalls).toBe(0);
  });

  test('applying a preset resets stale preference note and pace', async ({ page }) => {
    await page.route('**/api/v2/capabilities', async route => {
      const orig = await route.fetch();
      await route.fulfill({ json: { ...await orig.json(), data_mode: 'live', supports_pace: true } });
    });

    await page.goto(new URL('/?view=planner', url).href);
    const note = page.getByLabel(/Bạn muốn bổ sung thông tin gì/i);
    await expect(note).toBeVisible();
    await note.fill('Không đi quá xa');

    const paceGroup = page.getByRole('group', { name: 'Nhịp độ chuyến đi' });
    await paceGroup.getByRole('radio', { name: /Khám phá tối đa/i }).check();
    await expect(paceGroup.getByRole('radio', { name: /Khám phá tối đa/i })).toBeChecked();

    await page.getByRole('group', { name: 'Gợi ý chuyến đi dài ngày' }).getByRole('button').first().click();
    await expect(note).toHaveValue('');
    await expect(paceGroup.getByRole('radio', { name: /Cân bằng/i })).toBeChecked();
  });
});
