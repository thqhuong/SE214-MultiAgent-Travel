import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import type { PlanRequest } from '../src/types/plan';

const LIVE_URL = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const MOCK_RESPONDER_URL = process.env.E2E_MOCK_URL || 'http://127.0.0.1:3001';

const ambiguousDestination = {
  request_id: 'e2e-ambiguous',
  error: {
    code: 'LOCATION_AMBIGUOUS',
    message: 'Vui lòng chọn điểm đến.',
    retryable: false,
    details: {
      field: 'destination',
      ambiguous_query: 'Chọn Ninh Bình',
      suggestions: [{ query: 'Ninh Bình', province: 'Ninh Bình', label: 'Ninh Bình' }],
    },
  },
};

const timeoutResponse = {
  request_id: 'e2e-timeout',
  error: { code: 'PROVIDER_TIMEOUT', message: 'Backend quá thời gian chờ.', retryable: true },
};

test.describe('SE214 Sprint 2 Frontend <-> /api/v2 E2E Verification (Issue #14 / SCRUM-21 & SCRUM-24)', () => {
  test.beforeEach(async ({ page }) => {
    // Keep these REST requests observable by the existing fixtures and assertions.
    await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
  });

  test('TC-01 & TC-02: Mode Switcher and Live Capabilities Handshake', async ({ page }) => {
    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);

    // TC-02: Handshake badge shows Backend ready with fixture mode
    const readyBadge = page.locator('.backend-status-container');
    await expect(readyBadge).toContainText('Backend: Sẵn sàng (fixture)');

    // TC-01: Switch to Mock mode and back to Backend mode
    await page.getByRole('button', { name: /Dữ liệu mẫu/i }).click();
    await expect(page.locator('.scenario-select')).toBeVisible();

    await page.getByRole('button', { name: /Backend API \(\/api\/v2\)/i }).click();
    await expect(page.locator('.scenario-select')).toHaveCount(0);
    await expect(readyBadge).toContainText('Backend: Sẵn sàng (fixture)');
  });

  test('TC-03: Create Complete & Feasible Plan from Live FastAPI /api/v2 Coordinator', async ({ page }) => {
    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);
    await expect(page.locator('.backend-status-container')).toContainText('Backend: Sẵn sàng (fixture)');

    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();

    // Result view renders with complete & feasible plan from CoordinatorPlanServiceV2
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();
    await expect(page.getByText('Ninh Bình').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Ngày 1/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Ngày 2/i })).toBeVisible();
    await expect(page.getByText(/5\.020\.000/).first()).toBeVisible();
  });

  test('Capabilities distinguish an unavailable catalog from a connection failure', async ({ page }) => {
    let response: 'unavailable' | 'offline' | 'ready' = 'unavailable';
    await page.route('**/api/v2/capabilities', async (route) => {
      if (response === 'offline') {
        await route.abort();
      } else if (response === 'ready') {
        await route.continue();
      } else {
        await route.fulfill({ json: {
          status: 'ok',
          data_mode: 'live',
          intercity_modes: [{ mode: 'car', capability: 'unavailable' }],
          local_modes: [{ mode: 'walk', capability: 'unavailable' }],
        } });
      }
    });

    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);
    const badge = page.locator('.backend-status-container');
    const refresh = page.getByRole('button', { name: 'Kiểm tra lại kết nối backend' });
    await expect(badge).toContainText('Backend: Thiếu dữ liệu tuyến (live)');

    response = 'offline';
    await refresh.click();
    await expect(badge).toContainText('Backend: Chưa kết nối');

    response = 'ready';
    await refresh.click();
    await expect(badge).toContainText('Backend: Sẵn sàng (fixture)');
  });

  test('TC-04 & TC-08: Fail-Honest on Backend 503 and Field Errors on Backend 422', async ({ page }) => {
    await page.goto(new URL("/?view=planner&devtools=1", MOCK_RESPONDER_URL).href);
    await expect(page.locator('.backend-status-container')).toContainText('Backend: Sẵn sàng (fixture)');

    const destInput = page.locator('input[placeholder*="Ninh Bình"]');

    // TC-04: [FAIL-503] shows error banner and does NOT silently fall back to mock result
    await destInput.fill('[FAIL-503] Ninh Bình');
    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();

    await expect(page.getByText(/Lỗi gửi yêu cầu:/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toHaveCount(0);

    // TC-08: [FAIL-422] highlights field errors returned from backend 422 response
    await destInput.fill('[FAIL-422] Ninh Bình');
    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();

    await expect(page.getByText(/Lỗi gửi yêu cầu:/i)).toBeVisible();
    await expect(page.locator('.form-error-msg').first()).toBeVisible();
  });

  test('TC-05: Retain Previous Plan on Replan Failure (503) and Recover on Retry (200)', async ({ page }) => {
    await page.goto(new URL("/?view=planner&devtools=1", MOCK_RESPONDER_URL).href);
    await expect(page.locator('.backend-status-container')).toContainText('Backend: Sẵn sàng (fixture)');

    // Step 1: Create initial valid plan
    const destInput = page.locator('input[placeholder*="Ninh Bình"]');
    await destInput.fill('[FAST] Ninh Bình');
    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();

    // Step 2: Open Edit Criteria Drawer and trigger [FAIL-ONCE] replan
    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    const drawerDestInput = page.locator('.modal input[placeholder*="Ninh Bình"]');
    // The responder keeps one fail-once counter per destination for its lifetime.
    await drawerDestInput.fill(`[FAIL-ONCE] Ninh Bình ${randomUUID()}`);
    await page.getByRole('button', { name: 'Tính toán lại' }).click();

    // Step 3: Verify previous plan is 100% retained with warning badge and top error banner
    await expect(
      page.getByText(/Tính toán lại không thành công\. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới\./i)
    ).toBeVisible();
    await expect(page.getByText(/Kết quả lượt tính trước đó/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();

    // Step 4: Wait for 1s Retry-After countdown and click "Thử lại"
    const retryBtn = page.getByRole('button', { name: /^Thử lại$/i });
    await expect(retryBtn).toBeEnabled({ timeout: 5000 });
    await retryBtn.click();

    // Verify error banner and retained-plan warning badge disappear after successful retry
    await expect(
      page.getByText(/Tính toán lại không thành công\. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới\./i)
    ).toHaveCount(0);
    await expect(page.getByText(/Kết quả lượt tính trước đó/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();
  });

  test('TC-06: Cancel In-Flight Request Safely Returns to Form with Inputs Intact', async ({ page }) => {
    await page.goto(new URL("/?view=planner&devtools=1", MOCK_RESPONDER_URL).href);
    await expect(page.locator('.backend-status-container')).toContainText('Backend: Sẵn sàng (fixture)');

    const destInput = page.locator('input[placeholder*="Ninh Bình"]');
    await destInput.fill('[SLOW] Ninh Bình');
    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();

    // Verify loading state appears, then cancel immediately
    await expect(page.getByText(/Đang chờ phản hồi từ API/i)).toBeVisible();
    await page.getByRole('button', { name: /Hủy yêu cầu/i }).click();

    // Verify return to form with user input preserved
    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();
    await expect(page.locator('input[placeholder*="Ninh Bình"]')).toHaveValue('[SLOW] Ninh Bình');
  });

  test('An ambiguous new trip uses its own input after a failed replan', async ({ page }) => {
    const requests: PlanRequest[] = [];
    await page.route('**/api/v2/plans', async (route) => {
      const request: PlanRequest = route.request().postDataJSON();
      requests.push(request);
      if (request.destination.query === 'Chọn Ninh Bình') {
        await route.fulfill({ status: 422, json: ambiguousDestination });
      } else if (request.budget_vnd === 8000000) {
        await route.fulfill({ status: 504, json: timeoutResponse });
      } else {
        await route.continue();
      }
    });
    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);
    const submit = page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' });
    const exportPlan = page.getByRole('button', { name: /Xuất hồ sơ hành trình/ });
    const budget = (parent: string) => page.locator(parent)
      .locator('.form-field').filter({ hasText: 'Tổng ngân sách toàn nhóm' }).getByRole('spinbutton');
    await submit.click();
    await expect(exportPlan).toBeVisible();

    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    await budget('.modal').fill('8000000');
    await page.getByRole('button', { name: 'Tính toán lại' }).click();
    await expect(page.getByText('Kết quả lượt tính trước đó')).toBeVisible();

    await page.getByRole('button', {name:'Nhập lại'}).click();
    await budget('main').fill('7000000');
    await page.locator('input[placeholder*="Ninh Bình"]').fill('Chọn Ninh Bình');
    await submit.click();
    await page.getByRole('radio', { name: /Ninh Bình/i }).check();
    await page.getByRole('button', { name: 'Xác nhận chọn' }).click();
    await expect.poll(() => requests.length).toBe(4);
    expect(requests[3]).toEqual({
      ...requests[2],
      destination: { query: 'Ninh Bình', province: 'Ninh Bình' },
    });
    await expect(exportPlan).toBeVisible();
  });

  test('A clarified replan that times out keeps the previous criteria and retries the clarified payload', async ({ page }) => {
    const requests: PlanRequest[] = [];
    await page.route('**/api/v2/plans', async (route) => {
      const request: PlanRequest = route.request().postDataJSON();
      requests.push(request);
      if (requests.length === 2) {
        await route.fulfill({ status: 422, json: ambiguousDestination });
      } else if (requests.length === 3) {
        await route.fulfill({ status: 504, json: timeoutResponse });
      } else {
        await route.continue();
      }
    });
    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);
    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình/ })).toBeVisible();
    const edit = page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i });
    const budget = page.locator('.modal .form-field')
      .filter({ hasText: 'Tổng ngân sách toàn nhóm' }).getByRole('spinbutton');
    await edit.click();
    const appliedBudget = await budget.inputValue();
    await budget.fill('7000000');
    await page.getByRole('button', { name: 'Tính toán lại' }).click();
    await page.getByRole('radio', { name: /Ninh Bình/i }).check();
    await page.getByRole('button', { name: 'Xác nhận chọn' }).click();
    await expect(page.getByText(/Quá thời gian chờ \(504\)/i)).toBeVisible();
    await expect(page.getByText('Kết quả lượt tính trước đó')).toBeVisible();

    await edit.click();
    await expect(budget).toHaveValue(appliedBudget);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect.poll(() => requests.length).toBe(4);
    expect(requests[3]).toEqual({
      ...requests[1],
      budget_vnd: 7000000,
      destination: { query: 'Ninh Bình', province: 'Ninh Bình' },
    });
    await expect(page.getByText('Kết quả lượt tính trước đó')).toHaveCount(0);
    await edit.click();
    await expect(budget).toHaveValue('7000000');
  });

  test('Initial validation blocks invalid input and a client deadline returns to the filled form', async ({ page }) => {
    await page.addInitScript(() => {
      const nativeTimeout = AbortSignal.timeout.bind(AbortSignal);
      // Shorten only the production plan deadline so the actual browser abort path runs.
      AbortSignal.timeout = (duration) => nativeTimeout(duration === 95_000 ? 300 : duration);
    });
    const requests: PlanRequest[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/api/v2/plans')) {
        requests.push(request.postDataJSON());
      }
    });
    await page.goto(new URL("/?view=planner&devtools=1", MOCK_RESPONDER_URL).href);
    const submit = page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' });
    const budget = page.locator('main .form-field')
      .filter({ hasText: 'Tổng ngân sách toàn nhóm' }).getByRole('spinbutton');
    await budget.fill('0');
    await submit.click();
    await expect(page.locator('.form-error-msg').first()).toBeVisible();
    expect(requests).toHaveLength(0);

    const destination = page.locator('input[placeholder*="Ninh Bình"]');
    await budget.fill('7000000');
    await destination.fill('[SLOW] Ninh Bình');
    await submit.click();
    await expect(page.getByText(/Backend chưa trả kết quả trong thời hạn chờ/i)).toBeVisible();
    await expect(budget).toHaveValue('7000000');
    await expect(destination).toHaveValue('[SLOW] Ninh Bình');
    expect(requests).toHaveLength(1);
  });

  test('Changed places discard old provinces and zero-minute constraints survive replan', async ({ page }) => {
    const requests: PlanRequest[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST' && request.url().endsWith('/api/v2/plans')) {
        requests.push(request.postDataJSON());
      }
    });
    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);
    await page.locator('input[placeholder*="Ninh Bình"]').fill('Hòa Bình');
    await page.getByRole('button', { name: /Tùy chọn nâng cao/i }).click();
    const minutes = (label: string) => page.getByText(label, { exact: true })
      .locator('..').getByRole('spinbutton');
    const bufferLabel = 'Đệm chuyển chặng (phút)';
    const restLabel = 'Nghỉ ngơi tối thiểu/ngày (phút)';
    await minutes(bufferLabel).fill('0');
    await minutes(restLabel).fill('0');
    await page.getByRole('checkbox', { name: /Tự ước tính đơn giá/i }).check();
    for (const price of await page.getByPlaceholder(/^(Từ|Đến) \(VND\)$/).all()) {
      await price.fill('0');
    }
    await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0]).toMatchObject({
      destination: { query: 'Hòa Bình', province: null },
      constraints: { transfer_buffer_minutes: 0, min_break_minutes_per_day: 0 },
      price_assumptions: {
        food_per_person_meal_vnd: { range_vnd: { lower: 0, upper: 0 } },
        stay_per_room_night_vnd: { range_vnd: { lower: 0, upper: 0 } },
      },
    });

    // Resolve the ambiguity through the real fixture catalog, then reopen the accepted request.
    await page.getByRole('radio', { name: /Thành phố Hòa Bình/i }).check();
    await page.getByRole('button', { name: 'Xác nhận chọn' }).click();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình/ })).toBeVisible();
    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    await page.getByRole('button', { name: /Tùy chọn nâng cao/i }).click();
    await expect(minutes(bufferLabel)).toHaveValue('0');
    await expect(minutes(restLabel)).toHaveValue('0');
    await page.getByRole('button', { name: 'Tính toán lại' }).click();
    await expect.poll(() => requests.length).toBe(3);
    expect(requests[2]).toEqual(requests[1]);
  });

  test('TC-07: Sequence Guard Prevents Delayed Old Response (race_slow) from Overwriting Newer Response (race_fast)', async ({ page }) => {
    await page.goto(new URL("/?view=planner&devtools=1", LIVE_URL).href);
    await page.getByRole('button', { name: /Dữ liệu mẫu/i }).click();

    const scenarioSelect = page.locator('.scenario-select');
    await expect(scenarioSelect).toBeVisible();

    // Trigger slow request (4000ms, ignores abort) then immediately trigger fast request (100ms)
    await scenarioSelect.selectOption('race_slow');
    await scenarioSelect.selectOption('race_fast');

    // Fast response should render within ~500ms
    await expect(page.getByText(/Kết quả mới \(race_fast\)/i).first()).toBeVisible();

    // Wait 4.3 seconds for race_slow to resolve and confirm it does NOT overwrite race_fast
    await page.waitForTimeout(4300);
    await expect(page.getByText(/Kết quả mới \(race_fast\)/i).first()).toBeVisible();
    await expect(page.getByText(/Kết quả cũ \(race_slow\)/i)).toHaveCount(0);
  });
});
