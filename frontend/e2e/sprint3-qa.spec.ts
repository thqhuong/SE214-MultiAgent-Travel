import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { PlanRequest, PlanResponse } from '../src/types/plan';

function fixturePlan(name: string): PlanResponse {
  return JSON.parse(readFileSync(new URL(`../src/fixtures/${name}.json`, import.meta.url), 'utf8'));
}

const guideResponse = fixturePlan('response_complete_feasible');
const partialResponse = fixturePlan('response_partial_unverified');
const infeasibleResponse = fixturePlan('response_infeasible_budget');

const url = process.env.E2E_LIVE_URL || 'http://127.0.0.1:3000';
const plans = '**/api/v2/plans';
const submitLabel = 'Lập Kế Hoạch Chuyến Đi';
const exportLabel = /Xuất hồ sơ hành trình/;

test.beforeEach(async ({ page }) => {
  // Sprint 3 exercises REST behavior, including its response/error fixtures.
  await page.route('**/api/v2/plans/stream', route => route.fulfill({ status: 404 }));
});

test('invalid API origins are rejected before attempting a request', async ({ page }) => {
  await page.route('**://example.invalid/**', (route) => route.abort());
  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await expect(page.locator('.backend-status-container')).toContainText('Sẵn sàng (fixture)');
  const result = await page.evaluate(async () => {
    const modulePath = '/src/services/planService.ts';
    const { planService } = await import(modulePath);
    const original = planService.getApiBaseUrl();
    const checks = [];
    try {
      for (const value of ['http://example.invalid', 'https://example.invalid/api/v2']) {
        planService.setApiBaseUrl(value);
        checks.push(await planService.checkBackendHealth());
      }
    } finally {
      planService.setApiBaseUrl(original);
    }
    return checks;
  });
  for (const status of result) {
    expect(status.state).toBe('offline');
    expect(status.message).toContain('VITE_API_BASE_URL');
  }
});

test('429 prevents immediate resubmission and honors both retry-delay formats', async ({ page }) => {
  await page.clock.install();
  let requests = 0;
  await page.route(plans, async (route) => {
    requests++;
    if (requests > 2) {
      await route.continue();
      return;
    }
    await route.fulfill({
      status: 429,
      headers: requests === 1 ? { 'Retry-After': '3' } : {},
      json: {
        request_id: 'scrum39-limit',
        error: {
          code: 'REQUEST_LIMIT_REACHED',
          message: 'Hệ thống đang quá tải.',
          retryable: true,
          details: { retry_after_s: requests === 1 ? 60 : 2 },
        },
      },
    });
  });
  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await page.clock.pauseAt(new Date(Date.now() + 2_000));
  const submit = page.getByRole('button', { name: submitLabel });
  for (const wait of [3, 2]) {
    await submit.click();
    await expect(page.getByText(/Hệ thống đang quá tải/)).toBeVisible();
    await expect(page.getByText(`Thời gian chờ thử lại: ${wait} giây`, { exact: true })).toBeVisible();
    await expect(submit).toBeDisabled();
    await page.clock.fastForward(wait * 1000);
    await expect(submit).toBeEnabled();
  }
  expect(requests).toBe(2);
  await submit.click();
  await expect(page.getByRole('button', { name: exportLabel })).toBeVisible();
  expect(requests).toBe(3);
});

for (const { status, code, label } of [
  { status: 503, code: 'PROVIDER_UNAVAILABLE', label: 'Dịch vụ tạm ngưng (503)' },
  { status: 504, code: 'PROVIDER_TIMEOUT', label: 'Quá thời gian chờ (504)' },
  { status: 504, code: 'UPSTREAM_TIMEOUT', label: 'Quá thời gian chờ (504)' },
]) {
  test(`${code} on replan keeps the prior result and retries the same payload`, async ({ page }) => {
    const requests: PlanRequest[] = [];
    await page.route(plans, async (route) => {
      requests.push(route.request().postDataJSON());
      if (requests.length === 2) {
        await route.fulfill({
          status,
          json: { request_id: 'scrum39-upstream', error: { code, message: 'Lỗi dịch vụ kiểm thử.', retryable: true } },
        });
      } else {
        await route.continue();
      }
    });
    await page.goto(new URL("/?view=planner&devtools=1", url).href);
    await page.getByRole('button', { name: submitLabel }).click();
    await expect(page.getByRole('button', { name: exportLabel })).toBeVisible();
    await page.getByRole('button', { name: /Sửa toàn bộ điều kiện/i }).click();
    await page.locator('.modal .form-field').filter({ hasText: 'Tổng ngân sách toàn nhóm' })
      .getByRole('spinbutton').fill('7000000');
    await page.getByRole('button', { name: 'Tính toán lại' }).click();
    await expect(page.getByText(label, { exact: false })).toBeVisible();
    await expect(page.getByText('Kết quả lượt tính trước đó')).toBeVisible();
    await expect(page.getByRole('button', { name: exportLabel })).toBeVisible();
    await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect.poll(() => requests.length).toBe(3);
    expect(requests[2]).toEqual(requests[1]);
    await expect(page.getByText('Kết quả lượt tính trước đó')).toHaveCount(0);
    await expect(page.getByRole('button', { name: exportLabel })).toBeVisible();
  });
}

test('the backend suggests multiple places and the chosen province is sent back', async ({ page }) => {
  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await page.locator('input[placeholder*="Ninh Bình"]').fill('Hòa Bình');
  const ambiguous = page.waitForResponse((response) =>
    response.url().endsWith('/api/v2/plans') && response.status() === 422);
  await page.getByRole('button', { name: submitLabel }).click();
  const failure = await (await ambiguous).json();
  expect(failure.error.code).toBe('LOCATION_AMBIGUOUS');
  await expect(page.getByRole('dialog').getByRole('radio')).toHaveCount(2);
  const confirm = page.getByRole('button', { name: 'Xác nhận chọn' });
  await expect(confirm).toBeDisabled();
  await page.getByRole('radio', { name: /Thành phố Hòa Bình/ }).check();
  const accepted = page.waitForResponse((response) => response.url().endsWith('/api/v2/plans') && response.ok());
  await confirm.click();
  expect((await accepted).request().postDataJSON()).toMatchObject({
    destination: { query: 'Hòa Bình', province: 'Hòa Bình' },
  });
  await expect(page.getByRole('button', { name: exportLabel })).toBeVisible();
});

test('renders RAG citation text, attribution and independent result statuses', async ({ page }) => {
  const plan = { ...partialResponse, rag_citations: guideResponse.rag_citations };
  await page.route(plans, (route) => route.fulfill({ json: plan }));
  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await page.getByRole('button', { name: submitLabel }).click();
  const badges = page.locator('.hero__badges');
  await expect(badges).toContainText('Chưa xác minh (Unverified)');
  await expect(badges).toContainText('Dữ liệu thiếu một phần (Partial)');
  const citations = page.getByRole('region', { name: 'Trích dẫn hướng dẫn du lịch' });
  for (const citation of plan.rag_citations) {
    await expect(citations.getByRole('heading', { name: citation.title })).toBeVisible();
    const excerpt = citations.getByText(citation.excerpt, {exact: true});
    await expect(excerpt).toBeHidden();
    await citations.getByRole('button', { name: 'Mở rộng ' + citation.title }).click();
    await expect(excerpt).toBeVisible();
    await expect(citations).toContainText(citation.license);
    await expect(citations.getByRole('link', { name: `Nguồn của ${citation.title}` }))
      .toHaveAttribute('href', citation.source_url);
  }
});

test('renders an infeasible result with the empty RAG state', async ({ page }) => {
  await page.route(plans, (route) => route.fulfill({ json: infeasibleResponse }));
  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await page.getByRole('button', { name: submitLabel }).click();
  await expect(page.locator('.hero__badges')).toContainText('Không khả thi (Infeasible)');
  await expect(page.getByRole('region', { name: 'Trích dẫn hướng dẫn du lịch' }))
    .toContainText('Chưa có trích dẫn phù hợp cho hành trình này.');
});

test('a delayed backend shows a truthful and cancellable cold-start message', async ({ page }) => {
  let releaseResponse!: () => void;
  const responseReady = new Promise<void>((resolve) => { releaseResponse = resolve; });
  await page.goto(new URL("/?view=planner&devtools=1", url).href);
  await page.route(plans, async (route) => {
    await responseReady;
    await route.fulfill({ json: guideResponse });
  });
  await page.getByRole('button', { name: submitLabel }).click();
  try {
    await expect(page.getByText(/backend có thể cần thêm thời gian để khởi động/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Hủy yêu cầu/ })).toBeVisible();
  } finally {
    releaseResponse();
  }
  await expect(page.getByRole('button', { name: exportLabel })).toBeVisible();
});
