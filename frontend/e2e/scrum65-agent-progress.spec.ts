import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { AgentProgressEvent } from '../src/services/planService';

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../src/fixtures/${name}.json`, import.meta.url), 'utf8'));
const response = fixture('response_complete_feasible');
const rateLimit = fixture('error_429_rate_limit');

const base = process.env.E2E_LIVE_URL || 'http://127.0.0.1:4153';
const streamUrl = '**/api/v2/plans/stream';
const restUrl = '**/api/v2/plans';
const progress = 'Dòng chảy phối hợp Multi-Agent';
const resultButton = /Xuất hồ sơ hành trình/;

async function submit(page: Page) {
  await page.goto(new URL('/?view=planner&devtools=1', base).href);
  await expect(page.locator('.backend-status-container')).toContainText('Sẵn sàng (fixture)');
  await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
}

function frame(event: string, data: unknown) {
  return `event: ${event}\r\ndata: ${JSON.stringify(data)}\r\n\r\n`;
}

const steps: AgentProgressEvent[] = [
  { step_id: 'poi', stage: 'poi', from_agent: 'CoordinatorAgent', to_agent: 'POIAgent',
    status: 'running', message: 'Đang tìm điểm tham quan' },
  { step_id: 'planning', stage: 'planning', from_agent: 'POIAgent', to_agent: 'PlanningAgent',
    status: 'done', message: 'Đã lập lịch trình', elapsed_ms: 120 },
  { step_id: 'budget', stage: 'budget', from_agent: 'BudgetAgent', to_agent: 'PlanValidator',
    status: 'retry', message: 'Kiểm tra lại ngân sách' },
];

interface TestStream {
  push: (parts: number[][]) => void;
  close: () => void;
  aborted: boolean;
  accept: string | null;
}

async function installStream(page: Page) {
  await page.addInitScript(() => {
    const fetchOriginal = window.fetch;
    window.fetch = async (input, init) => {
      if (!String(input).endsWith('/api/v2/plans/stream')) return fetchOriginal(input, init);
      const signal = init?.signal;
      const state: TestStream = {
        push: () => {}, close: () => {}, aborted: false,
        accept: new Headers(init?.headers).get('Accept'),
      };
      Object.assign(window, { testPlanStream: state });
      return new Response(new ReadableStream<Uint8Array>({
        start(controller) {
          state.push = parts => parts.forEach(bytes => controller.enqueue(Uint8Array.from(bytes)));
          state.close = () => controller.close();
          signal?.addEventListener('abort', () => {
            state.aborted = true;
            controller.error(signal.reason);
          }, { once: true });
        },
      }), { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Request-ID': 'sample' } });
    };
  });
}

async function send(page: Page, parts: Uint8Array[]) {
  await page.evaluate(bytes => {
    (window as Window & { testPlanStream: TestStream }).testPlanStream.push(bytes);
  }, parts.map(value => Array.from(value)));
}

test('renders three SSE progress events before the result, including split frames and UTF-8', async ({ page }) => {
  await installStream(page);
  let restCalls = 0;
  await page.route(restUrl, route => { restCalls++; return route.abort(); });
  await submit(page);
  await expect(page.getByText(/Đang chờ phản hồi từ API/)).toBeVisible();
  await expect(page.getByRole('region', { name: progress })).toHaveCount(0);
  expect(await page.evaluate(() => (window as Window & { testPlanStream: TestStream }).testPlanStream.accept))
    .toBe('text/event-stream');
  const first = new TextEncoder().encode(frame('agent_event', steps[0]));
  const split = first.findIndex(byte => byte >= 0xc0) + 1;
  await send(page, [first.slice(0, split), first.slice(split, -1)]);
  await send(page, [Uint8Array.of(first[first.length - 1]), new TextEncoder().encode(
    ': heartbeat\n\nevent: agent_event\ndata: {bad}\n\n' +
    frame('agent_event', steps[1]) + frame('agent_event', steps[2]),
  )]);
  const flow = page.getByRole('region', { name: progress });
  for (const step of steps) await expect(flow.getByText(step.message)).toBeVisible();
  await expect(flow.getByText(/120 ms/)).toBeVisible();
  await expect(flow.getByText('Đang thử lại')).toBeVisible();
  await expect(page.getByRole('button', { name: resultButton })).toHaveCount(0);
  await send(page, [new TextEncoder().encode(frame('plan_result', response))]);
  await expect(page.getByRole('button', { name: resultButton })).toBeVisible();
  expect(restCalls).toBe(0);
});

test('animates the wait without inventing steps and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await installStream(page);
  await submit(page);
  const plane = page.locator('.waiting__plane');
  const position = () => plane.evaluate(el => el.getBoundingClientRect().x);
  const start = await position();
  await expect.poll(position).not.toBe(start);
  await expect(page.getByRole('region', { name: progress })).toHaveCount(0);

  await send(page, [new TextEncoder().encode(frame('agent_event', steps[0]))]);
  const step = page.getByRole('listitem').filter({ hasText: steps[0].message });
  await expect(step).toBeVisible();
  await expect.poll(() => step.evaluate(el => el.getAnimations({ subtree: true })
    .some(animation => animation.effect?.getTiming().iterations === Infinity))).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => page.locator('.waiting').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(step).toBeVisible();
});

test('keeps the newest event and cancel action in view on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await installStream(page);
  await page.goto(base);
  await page.getByLabel('Chọn tuyến mẫu').selectOption('2');
  await page.getByRole('button', { name: 'Dùng lịch mẫu này' }).click();
  await page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' }).click();
  await expect(page.getByText(/Đang chờ phản hồi từ API/)).toBeVisible();
  await send(page, steps.map(step => new TextEncoder().encode(frame('agent_event', step))));
  const list = page.getByRole('region', { name: progress }).getByRole('list');
  await expect(list.getByText(steps[2].message)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Hủy yêu cầu' })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await list.focus();
  await page.keyboard.press('End');
  await expect(list.getByText(steps[0].message)).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Hủy yêu cầu' }).click();
  await expect(page.getByRole('button', { name: 'Lập kế hoạch chuyến đi' })).toBeVisible();
});

for (const status of [404, 405, 200]) {
  test(`falls back once from SSE HTTP ${status} without a stream`, async ({ page }) => {
    await page.route(streamUrl, route => route.fulfill({ status, json: {} }));
    let restCalls = 0;
    await page.route(restUrl, route => { restCalls++; return route.fulfill({ json: response }); });
    await submit(page);
    await expect(page.getByRole('button', { name: resultButton })).toBeVisible();
    expect(restCalls).toBe(1);
  });
}

test('interrupted stream removes progress while REST is pending', async ({ page }) => {
  await installStream(page);
  let release: () => void = () => {};
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v2/plans/resume?resume=sample', async route => {
    await pending;
    await route.fulfill({ json: response });
  });
  await submit(page);
  await send(page, [new TextEncoder().encode(frame('agent_event', steps[0]))]);
  await expect(page.getByText(steps[0].message)).toBeVisible();
  await page.evaluate(() => (window as Window & { testPlanStream: TestStream }).testPlanStream.close());
  try {
    await expect(page.getByText(/Đang chờ phản hồi từ API/)).toBeVisible();
    await expect(page.getByRole('region', { name: progress })).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.getByRole('button', { name: resultButton })).toBeVisible();
});

test('cancelling a running stream does not fall back', async ({ page }) => {
  await installStream(page);
  let restCalls = 0;
  await page.route(restUrl, route => { restCalls++; return route.abort(); });
  await submit(page);
  await send(page, [new TextEncoder().encode(frame('agent_event', steps[0]))]);
  await expect(page.getByText(steps[0].message)).toBeVisible();
  await page.getByRole('button', { name: 'Hủy yêu cầu' }).click();
  await expect(page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' })).toBeVisible();
  expect(await page.evaluate(() => (window as Window & { testPlanStream: TestStream }).testPlanStream.aborted))
    .toBe(true);
  await page.getByRole('button', { name: 'Lập Kế Hoạch Chuyến Đi' }).click();
  await expect(page.getByText(/Đang chờ phản hồi từ API/)).toBeVisible();
  await expect(page.getByText(steps[0].message)).toHaveCount(0);
  await send(page, [new TextEncoder().encode(frame('agent_event', steps[1]))]);
  await expect(page.getByText(steps[1].message)).toBeVisible();
  await expect(page.getByText(steps[0].message)).toHaveCount(0);
  await send(page, [new TextEncoder().encode(frame('plan_result', response))]);
  await expect(page.getByRole('button', { name: resultButton })).toBeVisible();
  expect(restCalls).toBe(0);
});

for (const transport of ['HTTP', 'SSE']) {
  test(`preserves a ${transport} error without falling back`, async ({ page }) => {
    const error = { ...rateLimit.error, message: 'Giới hạn yêu cầu từ backend kiểm thử' };
    if (transport === 'HTTP') {
      await page.route(streamUrl, route => route.fulfill({ status: 429, json: { ...rateLimit, error } }));
    } else {
      await installStream(page);
    }
    let restCalls = 0;
    await page.route(restUrl, route => { restCalls++; return route.abort(); });
    await submit(page);
    if (transport === 'SSE') await send(page, [
      new TextEncoder().encode(frame('plan_error', { request_id: 'stream-error', status_code: 503,
        error: { ...error, code: 'PROVIDER_UNAVAILABLE' } })),
    ]);
    await expect(page.getByText(error.message)).toBeVisible();
    expect(restCalls).toBe(0);
  });
}

test('a dropped stream without a recovery ID cannot start a duplicate plan', async ({ page }) => {
  await page.route(streamUrl, route => route.fulfill({
    headers: { 'content-type': 'text/event-stream' }, body: frame('agent_event', steps[0]),
  }));
  let restCalls = 0;
  await page.route(restUrl, route => { restCalls++; return route.abort(); });
  await submit(page);
  await expect(page.getByText(/Mất kết nối và thiếu mã/)).toBeVisible();
  expect(restCalls).toBe(0);
});

test('rejoins the original backend worker after a truncated stream', async ({ page }) => {
  let requests = 0;
  await page.route(streamUrl, route => route.fulfill({
    headers: { 'content-type': 'text/event-stream', 'x-request-id': 'fixture-id' },
    body: frame('agent_event', steps[0]),
  }));
  await page.route('**/api/v2/plans**', route => {
    if (route.request().url().endsWith('/stream')) return route.fallback();
    requests++;
    expect(new URL(route.request().url()).pathname).toBe('/api/v2/plans/resume');
    expect(new URL(route.request().url()).searchParams.get('resume')).toBe('fixture-id');
    return route.fulfill({ json: response });
  });
  await submit(page);
  await expect(page.getByRole('button', { name: resultButton })).toBeVisible();
  expect(requests).toBe(1);
});

test('the real local fixture endpoint returns a stream and completes a plan', async ({ page, request }) => {
  const stream = page.waitForResponse(response => response.url().endsWith('/api/v2/plans/stream'));
  await submit(page);
  const streamResponse = await stream;
  expect(streamResponse.headers()['content-type']).toContain('text/event-stream');
  await expect(page.getByRole('button', { name: resultButton })).toBeVisible();
  // Chromium may discard the network body once the UI cancels its reader on plan_result.
  // Verify wire frames separately, only against a confirmed fixture backend.
  const api = new URL(streamResponse.url());
  const caps = await request.get(new URL('/api/v2/capabilities', api).href);
  expect((await caps.json()).data_mode).toBe('fixture');
  const wire = await request.post(api.href, { data: streamResponse.request().postDataJSON() });
  const frames = await wire.text();
  expect(frames).toContain('event: agent_event');
  expect(frames).toContain('event: plan_result');
  expect(frames).not.toContain('event: plan_error');
});
