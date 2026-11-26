import { test, expect } from '@playwright/test';

const LIVE_URL = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const MOCK_RESPONDER_URL = process.env.E2E_MOCK_URL || 'http://127.0.0.1:3001';

test.describe('SE214 ViệtRoute Frontend & /api/v2 E2E Verification (SCRUM-21, SCRUM-24 & SCRUM-29)', () => {
  test('TC-00: VietRoute Landing Page, Sample Itinerary Simulation, Zero Brand Leak, and Zero Public Mock Clutter', async ({ page }) => {
    await page.goto(LIVE_URL);

    // Public UI must show VietRoute Landing Page with "Lên lịch trình ngay" and ZERO forbidden template brand or mock controls
    await expect(page.getByRole('button', { name: /Lên lịch trình ngay/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Dữ liệu mẫu/i })).toHaveCount(0);
    await expect(page.locator('.backend-status-container')).toHaveCount(0);

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.toLowerCase()).not.toContain('aeonex');
    expect(bodyText.toLowerCase()).not.toContain('qutenza');

    // Switch Day 2 & route tab in Interactive Sample Itinerary Simulation
    await page.getByRole('button', { name: /Ngày 2 · Tam Cốc/i }).click();
    await expect(page.getByText(/Đỉnh Ngọa Long – Hang Múa/i)).toBeVisible();

    await page.getByRole('tab', { name: /Hải Châu → Sơn Trà/i }).click();
    await expect(page.getByText(/Chùa Linh Ứng – Bãi Bụt Sơn Trà/i)).toBeVisible();

    // Click Hero CTA "Lên lịch trình ngay" to enter Planner Studio
    await page.getByRole('button', { name: /Lên lịch trình ngay/i }).first().click();
    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();

    // Submit trip and confirm clean Result Dossier renders without fixture banner
    await page.getByRole('button', { name: /Lập Kế Hoạch Chuyến Đi/i }).click();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();
    await expect(page.getByText(/Dữ liệu mẫu \(Fixture\)/i)).toHaveCount(0);
  });

  test('TC-01 & TC-02: QA Devtools Mode Switcher and Live Capabilities Handshake (?devtools=1)', async ({ page }) => {
    await page.goto(`${LIVE_URL}/?view=planner&devtools=1`);

    const readyBadge = page.locator('.backend-status-container');
    await expect(readyBadge).toContainText('Backend: Sẵn sàng (fixture)');

    await page.getByRole('button', { name: /Dữ liệu mẫu/i }).click();
    await expect(page.locator('.scenario-select')).toBeVisible();

    await page.getByRole('button', { name: /Backend API \(\/api\/v2\)/i }).click();
    await expect(page.locator('.scenario-select')).toHaveCount(0);
    await expect(readyBadge).toContainText('Backend: Sẵn sàng (fixture)');
  });

  test('TC-03: Create Complete & Feasible Plan from Landing CTA via FastAPI /api/v2', async ({ page }) => {
    await page.goto(LIVE_URL);

    await page.getByRole('button', { name: /Lên lịch trình ngay/i }).first().click();
    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();

    await page.getByRole('button', { name: /Lập Kế Hoạch Chuyến Đi/i }).click();

    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();
    await expect(page.getByText('Ninh Bình').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /Ngày 1/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Ngày 2/i })).toBeVisible();
    await expect(page.getByText(/5\.020\.000/).first()).toBeVisible();
  });

  test('TC-04 & TC-08: Fail-Honest on Backend 503 and Field Errors on Backend 422', async ({ page }) => {
    await page.goto(`${MOCK_RESPONDER_URL}/?view=planner`);
    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();

    const destInput = page.locator('input[placeholder*="Ninh Bình"]');

    await destInput.fill('[FAIL-503] Ninh Bình');
    await page.getByRole('button', { name: /Lập Kế Hoạch Chuyến Đi/i }).click();

    await expect(page.getByText(/Lỗi gửi yêu cầu:/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toHaveCount(0);

    await destInput.fill('[FAIL-422] Ninh Bình');
    await page.getByRole('button', { name: /Lập Kế Hoạch Chuyến Đi/i }).click();

    await expect(page.getByText(/Lỗi gửi yêu cầu:/i)).toBeVisible();
    await expect(page.locator('.form-error-msg').first()).toBeVisible();
  });

  test('TC-05: Retain Previous Plan on Replan Failure (503) and Recover on Retry (200)', async ({ page }) => {
    await page.goto(`${MOCK_RESPONDER_URL}/?view=planner`);
    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();

    const destInput = page.locator('input[placeholder*="Ninh Bình"]');
    await destInput.fill('[FAST] Ninh Bình');
    await page.getByRole('button', { name: /Lập Kế Hoạch Chuyến Đi/i }).click();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();

    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    const drawerDestInput = page.locator('.modal input[placeholder*="Ninh Bình"]');
    await drawerDestInput.fill('[FAIL-ONCE] Ninh Bình');
    await page.getByRole('button', { name: /Tính toán lại/i }).click();

    await expect(
      page.getByText(/Tính toán lại không thành công\. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới\./i)
    ).toBeVisible();
    await expect(page.getByText(/Kết quả lượt tính trước đó/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();

    const retryBtn = page.getByRole('button', { name: /^Thử lại$/i });
    await expect(retryBtn).toBeEnabled({ timeout: 5000 });
    await retryBtn.click();

    await expect(
      page.getByText(/Tính toán lại không thành công\. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới\./i)
    ).toHaveCount(0);
    await expect(page.getByText(/Kết quả lượt tính trước đó/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Xuất hồ sơ hành trình \(JSON\)/i })).toBeVisible();
  });

  test('TC-06: Cancel In-Flight Request Safely Returns to Form with Inputs Intact', async ({ page }) => {
    await page.goto(`${MOCK_RESPONDER_URL}/?view=planner`);
    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();

    const destInput = page.locator('input[placeholder*="Ninh Bình"]');
    await destInput.fill('[SLOW] Ninh Bình');
    await page.getByRole('button', { name: /Lập Kế Hoạch Chuyến Đi/i }).click();

    await expect(page.getByText(/Đang chờ phản hồi từ API/i)).toBeVisible();
    await page.getByRole('button', { name: /Hủy yêu cầu/i }).click();

    await expect(page.getByRole('heading', { name: /Thiết Lập Điều Kiện Chuyến Đi/i })).toBeVisible();
    await expect(page.locator('input[placeholder*="Ninh Bình"]')).toHaveValue('[SLOW] Ninh Bình');
  });

  test('TC-07: Sequence Guard Prevents Delayed Old Response (race_slow) from Overwriting Newer Response (race_fast)', async ({ page }) => {
    await page.goto(`${LIVE_URL}/?view=planner&devtools=1`);
    await page.getByRole('button', { name: /Dữ liệu mẫu/i }).click();

    const scenarioSelect = page.locator('.scenario-select');
    await expect(scenarioSelect).toBeVisible();

    await scenarioSelect.selectOption('race_slow');
    await scenarioSelect.selectOption('race_fast');

    await expect(page.getByText(/Kết quả mới \(race_fast\)/i).first()).toBeVisible();

    await page.waitForTimeout(4300);
    await expect(page.getByText(/Kết quả mới \(race_fast\)/i).first()).toBeVisible();
    await expect(page.getByText(/Kết quả cũ \(race_slow\)/i)).toHaveCount(0);
  });
});
