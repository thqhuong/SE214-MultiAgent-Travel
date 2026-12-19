/**
 * SE214 - Plan Service (API Client v2 & Mock Adapter)
 * Designed for seamless transition from Sprint 1 (Mock) to Sprint 2 (Live API v2)
 */

import { PlanRequest, PlanResponse, ErrorEnvelope, ApiError, DataMode } from '../types/plan';
import { mockFixtures } from '../fixtures';

export interface AgentProgressEvent {
  step_id: string;
  stage: 'coordinator' | 'poi' | 'rag' | 'planning' | 'budget' | 'validator' | 'repair' | 'improve';
  from_agent: string;
  to_agent: string;
  status: 'running' | 'done' | 'retry' | 'fallback';
  message: string;
  metrics?: Record<string, unknown>;
  elapsed_ms?: number;
}

interface PlanProgress {
  onEvent: (event: AgentProgressEvent) => void;
  onFallback: () => void;
}

function getRetryAfter(data: ErrorEnvelope, header?: string | null): number | undefined {
  const details = data?.error?.details;
  const seconds = header && /^\d+$/.test(header)
    ? Number(header)
    : details?.retry_after_seconds ?? details?.retry_after_s;
  return typeof seconds === 'number' && Number.isSafeInteger(seconds) && seconds >= 0 ? seconds : undefined;
}

function isPlan(value: unknown): value is PlanResponse {
  const plan = value as Partial<PlanResponse> | null;
  return typeof plan?.request_id === 'string' && Boolean(plan.resolved_locations) &&
    Array.isArray(plan.days) && plan.days.every(day => Array.isArray(day?.stops) && Array.isArray(day.legs));
}

async function readPlanStream(
  body: ReadableStream<Uint8Array>,
  signal: AbortSignal,
  onEvent?: PlanProgress['onEvent'],
): Promise<PlanResponse | ApiError | undefined> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) return;
      pending += decoder.decode(value, { stream: true });

      // Keep the trailing partial frame, including a CRLF split between reads.
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop() ?? '';
      for (const frame of frames) {
        const lines = frame.split(/\r?\n/);
        const event = lines.find(line => line.startsWith('event:'))?.slice(6).trim();
        if (event !== 'agent_event' && event !== 'plan_result' && event !== 'plan_error') continue;
        const data = lines.filter(line => line.startsWith('data:'))
          .map(line => line.slice(5).replace(/^ /, '')).join('\n');
        let payload: unknown;
        try {
          payload = JSON.parse(data);
        } catch {
          // A malformed progress frame can be ignored. A malformed terminal frame
          // leaves the stream without a result, so the normal REST fallback applies.
          continue;
        }
        if (typeof payload !== 'object' || payload === null) continue;
        if (event === 'agent_event') {
          const progress = payload as Partial<AgentProgressEvent>;
          if (typeof progress.step_id === 'string' && typeof progress.stage === 'string' &&
              typeof progress.from_agent === 'string' && typeof progress.to_agent === 'string' &&
              typeof progress.message === 'string' && progress.status &&
              ['running', 'done', 'retry', 'fallback'].includes(progress.status)) {
            onEvent?.(progress as AgentProgressEvent);
          }
        } else if (event === 'plan_result') {
          if (isPlan(payload)) return payload;
        } else {
          const { status_code, ...envelope } = payload as Partial<ErrorEnvelope> & { status_code?: number };
          if (typeof status_code === 'number' && typeof envelope.request_id === 'string' &&
              typeof envelope.error?.code === 'string' && typeof envelope.error.message === 'string') {
            const data = envelope as ErrorEnvelope;
            const delay = data.error.retry_after;
            const retryAfter = typeof delay === 'number' ? String(delay) : undefined;
            return { status: status_code, data, retryAfterSeconds: getRetryAfter(data, retryAfter) };
          }
        }
      }
    }
  } catch (error) {
    if (signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) throw error;
    // A transport error after receiving headers is an interrupted stream.
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export type MockScenario =
  | 'complete_feasible'
  | 'complete_feasible_2d2p'
  | 'partial_unverified'
  | 'infeasible_budget'
  | 'infeasible_time'
  | 'no_data'
  | 'error_422_invalid'
  | 'error_422_ambiguous'
  | 'error_429_ratelimit'
  | 'error_503_quota'
  | 'error_503_unavailable'
  | 'error_503_resource_budget'
  | 'error_504_timeout'
  | 'error_500_internal'
  | 'race_slow'
  | 'race_fast';

export interface CapabilitiesResponse {
  supports_pace?: boolean;
  supports_preference_note?: boolean;
  supports_gemini_preferences?: boolean;
  supports_extra_activity?: boolean;
  status: 'ok';
  data_mode: DataMode;
  checked_at: string;
  providers?: Array<{ name: string; status: 'configured' | 'unavailable' }>;
  intercity_modes: Array<{ mode: string; capability: string }>;
  local_modes: Array<{ mode: string; capability: string }>;
  limits: {
    external_http_calls: number;
    model_calls: number;
    total_tokens: number;
    warm_deadline_seconds: number;
    max_concurrent_plans: number;
  };
}

export interface BackendConnection {
  state: 'ready' | 'limited' | 'offline';
  message: string;
  dataMode?: DataMode;
  providerHint?: string;
}

const BACKEND_HEALTH_TIMEOUT_MS = 40_000;

class PlanService {
  private apiBaseUrl = '';
  public supportsPace = false;
  public supportsPreferenceNote = false;
  public supportsGeminiPreferences = false;
  public supportsExtraActivity = false;
  private invalidApiBaseUrl = false;
  private useMock: boolean = false;
  private currentScenario: MockScenario = 'complete_feasible';
  private mockDelayMs: number = 1800; // Simulate agent planning latency

  constructor() {
    const envUrl = (import.meta as any).env?.VITE_API_BASE_URL;
    this.setApiBaseUrl(envUrl ?? '');

    const defaultSource = (import.meta as any).env?.VITE_DEFAULT_DATA_SOURCE;
    if (defaultSource === 'backend') {
      this.useMock = false;
    } else if (defaultSource === 'mock') {
      this.useMock = true;
    }

    const useMockEnv = (import.meta as any).env?.VITE_USE_MOCK;
    if (useMockEnv === 'false') {
      this.useMock = false;
    } else if (useMockEnv === 'true') {
      this.useMock = true;
    }
  }

  public setApiBaseUrl(url: string): void {
    this.supportsPace = false;
    this.supportsPreferenceNote = false;
    this.supportsGeminiPreferences = false;
    this.supportsExtraActivity = false;
    this.apiBaseUrl = '';
    this.invalidApiBaseUrl = false;
    if (!url.trim()) return;
    try {
      const parsed = new URL(url.trim());
      const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
      if (
        (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && loopback)) ||
        parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash
      ) {
        this.invalidApiBaseUrl = true;
        return;
      }
      this.apiBaseUrl = parsed.origin;
    } catch {
      this.invalidApiBaseUrl = true;
    }
  }

  public getApiBaseUrl(): string {
    return this.apiBaseUrl;
  }

  private apiUrl(path: string): string {
    if (this.invalidApiBaseUrl) {
      throw new Error('VITE_API_BASE_URL phải là origin HTTPS hoặc HTTP loopback.');
    }
    return this.apiBaseUrl + path;
  }

  /**
   * Health check and capabilities handshake with Backend
   */
  public async checkBackendHealth(signal?: AbortSignal): Promise<BackendConnection> {
    const timeoutSignal = AbortSignal.timeout(BACKEND_HEALTH_TIMEOUT_MS);
    try {
      const url = this.apiUrl('/api/v2/capabilities');
      const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
      const res = await fetch(url, { method: 'GET', signal: requestSignal });
      if (!res.ok) {
        return { state: 'offline', message: `Backend phản hồi mã HTTP ${res.status}` };
      }
      const data: Partial<CapabilitiesResponse> | null = await res.json();
      if (
        data?.status !== 'ok' ||
        (data.data_mode !== 'fixture' && data.data_mode !== 'live') ||
        !Array.isArray(data.intercity_modes) ||
        !Array.isArray(data.local_modes)
      ) {
        return { state: 'offline', message: 'Backend trả thông tin năng lực không hợp lệ.' };
      }
      this.supportsPace = data.supports_pace === true;
      this.supportsPreferenceNote = data.supports_preference_note === true;
      this.supportsGeminiPreferences = data.supports_gemini_preferences === true && this.supportsPreferenceNote;
      this.supportsExtraActivity = data.supports_extra_activity === true;
      const hasRoutes = [...data.intercity_modes, ...data.local_modes]
        .some(({ capability }) => capability === 'supported');
      const configured = (name: string) =>
        data.providers?.some(provider => provider.name === name && provider.status === 'configured');
      const providerHint = data.data_mode !== 'live' || !data.providers ? undefined
        : !configured('openrouteservice') ? 'Chưa kết nối nguồn địa danh ORS'
        : !configured('gemini') ? 'Gemini chưa sẵn sàng · Dùng lịch dự phòng' : undefined;
      return {
        providerHint,
        state: hasRoutes && !providerHint ? 'ready' : 'limited',
        message: hasRoutes ? 'Backend sẵn sàng' : 'Backend đã kết nối nhưng chưa báo phương tiện nào có dữ liệu tuyến.',
        dataMode: data.data_mode,
      };
    } catch (err: any) {
      if (signal?.aborted) return { state: 'offline', message: 'Đã hủy kiểm tra backend' };
      if (timeoutSignal.aborted) {
        return { state: 'offline', message: 'Máy chủ chưa phản hồi sau 40 giây. Bạn có thể kiểm tra lại.' };
      }
      return { state: 'offline', message: err?.message || 'Không thể kết nối Backend' };
    }
  }

  public setUseMock(useMock: boolean): void {
    this.useMock = useMock;
  }

  public isUsingMock(): boolean {
    return this.useMock;
  }

  public setMockScenario(scenario: MockScenario): void {
    this.currentScenario = scenario;
  }

  public getMockScenario(): MockScenario {
    return this.currentScenario;
  }

  public setMockDelay(ms: number): void {
    this.mockDelayMs = ms;
  }

  /**
   * Fetch capabilities from API v2 or mock
   */
  public async getCapabilities(): Promise<CapabilitiesResponse> {
    if (this.useMock) {
      return {
        status: 'ok',
        data_mode: 'fixture',
        checked_at: new Date().toISOString(),
        intercity_modes: [
          { mode: 'car', capability: 'supported' },
          { mode: 'coach', capability: 'supported' },
          { mode: 'train', capability: 'road_reference_only' },
          { mode: 'flight', capability: 'road_reference_only' },
          { mode: 'motorbike', capability: 'supported' },
          { mode: 'walk', capability: 'supported' },
        ],
        local_modes: [
          { mode: 'car', capability: 'supported' },
          { mode: 'motorbike', capability: 'supported' },
          { mode: 'walk', capability: 'supported' },
        ],
        limits: {
          external_http_calls: 32,
          model_calls: 5,
          total_tokens: 16000,
          warm_deadline_seconds: 90,
          max_concurrent_plans: 2,
        },
      };
    }

    let res: Response;
    try {
      res = await fetch(this.apiUrl('/api/v2/capabilities'));
    } catch (networkErr: any) {
      throw new Error(`Không thể kết nối Backend (${this.apiBaseUrl || 'proxy'}): ${networkErr?.message || 'Lỗi mạng'}`);
    }
    if (!res.ok) {
      throw new Error(`Lỗi từ backend: ${res.status} ${res.statusText}`);
    }
    return res.json();
  }

  /**
   * Search places for autocompletion
   */
  public async searchPlaces(query: string, signal?: AbortSignal): Promise<Array<{ place_id: string; name: string; province: string }>> {
    const q = query.trim().toLowerCase();
    if (this.useMock) {
      const mockPlaces = [
        { place_id: 'P-HN', name: 'Hà Nội', province: 'Hà Nội' },
        { place_id: 'P-NB', name: 'Ninh Bình', province: 'Ninh Bình' },
        { place_id: 'P-DN', name: 'Đà Nẵng', province: 'Đà Nẵng' },
        { place_id: 'P-HA', name: 'Hội An', province: 'Quảng Nam' },
        { place_id: 'P-SP', name: 'Sa Pa', province: 'Lào Cai' },
        { place_id: 'P-DL', name: 'Đà Lạt', province: 'Lâm Đồng' },
        { place_id: 'P-NT', name: 'Nha Trang', province: 'Khánh Hòa' },
        { place_id: 'P-HCM', name: 'Hồ Chí Minh', province: 'Thành phố Hồ Chí Minh' },
        { place_id: 'P-HB-CITY', name: 'Thành phố Hòa Bình', province: 'Hòa Bình' },
        { place_id: 'P-HB-BAC-LIEU', name: 'Huyện Hòa Bình', province: 'Bạc Liêu' },
      ];
      return mockPlaces.filter(p => p.name.toLowerCase().includes(q) || p.province.toLowerCase().includes(q));
    }

    let res: Response;
    try {
      const timeout = AbortSignal.timeout(10_000);
      res = await fetch(this.apiUrl(`/api/v2/places/search?q=${encodeURIComponent(query.trim())}&limit=5`), {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
    } catch (networkErr: any) {
      throw new Error(`Không thể kết nối tìm kiếm địa danh: ${networkErr?.message || 'Lỗi mạng'}`);
    }
    if (!res.ok) {
      throw new Error(`Place search failed: ${res.statusText}`);
    }
    const data = await res.json();
    return data.places || [];
  }

  /**
   * Generate travel plan (Main Planner endpoint)
   */
  public async generatePlan(
    request: PlanRequest,
    overrideScenario?: MockScenario,
    signal?: AbortSignal,
    progress?: PlanProgress,
  ): Promise<PlanResponse> {
    const scenario = overrideScenario || this.currentScenario;

    if (this.useMock) {
      const isSlowRaceProbe = scenario === 'race_slow';
      const delayMs = isSlowRaceProbe ? 4000 : scenario === 'race_fast' ? 100 : this.mockDelayMs;

      // The slow race probe deliberately ignores abort so the App sequence guard
      // can be exercised when a newer response wins first.
      await new Promise<void>((resolve, reject) => {
        if (signal?.aborted && !isSlowRaceProbe) {
          reject(new DOMException('Yêu cầu đã bị hủy', 'AbortError'));
          return;
        }

        const timer = setTimeout(() => {
          signal?.removeEventListener('abort', abortRequest);
          resolve();
        }, delayMs);

        const abortRequest = () => {
          clearTimeout(timer);
          reject(new DOMException('Yêu cầu đã bị hủy', 'AbortError'));
        };
        if (!isSlowRaceProbe) signal?.addEventListener('abort', abortRequest, { once: true });
      });

      switch (scenario) {
        case 'race_slow':
        case 'race_fast': {
          const raceResult: PlanResponse = {
            ...mockFixtures.responses.completeFeasible,
            request_id: `interaction-${scenario}-${Date.now()}`,
            generated_at: new Date().toISOString(),
            resolved_locations: {
              ...mockFixtures.responses.completeFeasible.resolved_locations,
              destination: {
                ...mockFixtures.responses.completeFeasible.resolved_locations.destination,
                name: scenario === 'race_fast' ? 'Kết quả mới (race_fast)' : 'Kết quả cũ (race_slow)',
              },
            },
          };
          return raceResult;
        }

        case 'complete_feasible':
          return {
            ...mockFixtures.responses.completeFeasible,
            request_id: `req-${Date.now()}`,
            generated_at: new Date().toISOString(),
          };

        case 'complete_feasible_2d2p':
          return {
            ...mockFixtures.responses.completeFeasible2d2p,
            request_id: `req-${Date.now()}`,
            generated_at: new Date().toISOString(),
          };

        case 'partial_unverified':
          return {
            ...mockFixtures.responses.partialUnverified,
            request_id: `req-${Date.now()}`,
            generated_at: new Date().toISOString(),
          };

        case 'infeasible_budget':
          return {
            ...mockFixtures.responses.infeasibleBudget,
            request_id: `req-${Date.now()}`,
            generated_at: new Date().toISOString(),
          };

        case 'infeasible_time':
          return {
            ...mockFixtures.responses.infeasibleTime,
            request_id: `req-${Date.now()}`,
            generated_at: new Date().toISOString(),
          };

        case 'no_data':
          return {
            ...mockFixtures.responses.noData,
            request_id: `req-${Date.now()}`,
            generated_at: new Date().toISOString(),
          };

        case 'error_422_invalid':
          throw { status: 422, data: mockFixtures.errors.invalidInput } as ApiError;

        case 'error_422_ambiguous':
          throw { status: 422, data: mockFixtures.errors.locationAmbiguous } as ApiError;

        case 'error_429_ratelimit':
          throw { status: 429, data: mockFixtures.errors.rateLimit, retryAfterSeconds: 30 } as ApiError;

        case 'error_503_quota':
          throw { status: 503, data: mockFixtures.errors.quotaExhausted } as ApiError;

        case 'error_503_unavailable':
          throw { status: 503, data: mockFixtures.errors.providerUnavailable, retryAfterSeconds: 15 } as ApiError;

        case 'error_503_resource_budget':
          throw { status: 503, data: mockFixtures.errors.resourceBudgetExhausted } as ApiError;

        case 'error_504_timeout':
          throw { status: 504, data: mockFixtures.errors.timeout } as ApiError;

        case 'error_500_internal':
          throw { status: 500, data: mockFixtures.errors.internal } as ApiError;

        default:
          return mockFixtures.responses.completeFeasible;
      }
    }

    // Live API call with robust fail-honest network error handling
    let res: Response;
    const timeoutSignal = AbortSignal.timeout(95_000);
    const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;
    const trimmedNote = this.supportsPreferenceNote ? request.preference_note?.trim() || undefined : undefined;
    const interpretWithGemini =
      this.supportsGeminiPreferences && trimmedNote && request.interpret_with_gemini !== false
        ? true
        : undefined;
    const send = (stream: boolean, resume?: string | null) => {
      requestSignal.throwIfAborted();
      const path = stream ? '/api/v2/plans/stream' : resume ? '/api/v2/plans/resume' : '/api/v2/plans';
      const query = resume ? '?resume=' + encodeURIComponent(resume) : '';
      return fetch(this.apiUrl(path) + query, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(stream ? { Accept: 'text/event-stream' } : {}),
        },
        body: JSON.stringify({
          ...request,
          pace: this.supportsPace ? request.pace : undefined,
          interpret_with_gemini: interpretWithGemini,
          extra_activity: this.supportsExtraActivity ? request.extra_activity : undefined,
          preference_note: trimmedNote,
        }),
        signal: requestSignal,
      });
    };
    let terminal: PlanResponse | ApiError | undefined;
    try {
      res = await send(true);
      const unsupported = res.status === 404 || res.status === 405;
      if (unsupported || res.ok) {
        const contentType = res.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
        const isStream = !unsupported && contentType === 'text/event-stream';
        if (isStream && res.body) {
          terminal = await readPlanStream(res.body, requestSignal, progress?.onEvent);
        } else if (!unsupported && contentType === 'application/json') {
          const value = await res.json().catch(() => undefined);
          if (isPlan(value)) terminal = value;
        } else {
          await res.body?.cancel();
        }
        requestSignal.throwIfAborted();
        if (!terminal) {
          progress?.onFallback();
          // A stream worker may still be running. Rejoin it rather than spending quota twice.
          const resume = isStream ? res.headers.get('X-Request-ID') : null;
          if (isStream && !resume) {
            terminal = {
              status: 409,
              data: { request_id: 'interrupted-stream', error: {
                code: 'STREAM_RESULT_UNAVAILABLE', retryable: true, details: null,
                message: 'Mất kết nối và thiếu mã để nối lại. Vui lòng kiểm tra rồi thử lại.',
              } },
            };
          } else {
            res = await send(false, resume);
          }
        }
      }
    } catch (networkErr: any) {
      if (signal?.aborted || networkErr?.name === 'AbortError') {
        throw networkErr;
      }
      if (timeoutSignal.aborted) {
        throw {
          status: 504,
          data: {
            request_id: `err-${Date.now()}`,
            error: {
              code: 'REQUEST_DEADLINE_EXCEEDED',
              message: 'Backend chưa trả kết quả trong thời hạn chờ 95 giây. Bạn có thể gửi lại yêu cầu.',
              retryable: true,
              details: null,
            },
          },
        } as ApiError;
      }
      const apiErr: ApiError = {
        status: 0,
        data: {
          request_id: `err-${Date.now()}`,
          error: {
            code: 'PROVIDER_UNAVAILABLE',
            message: this.invalidApiBaseUrl ? networkErr.message : `Không thể kết nối tới Backend tại '${this.apiBaseUrl || 'cùng host (proxy)'}'. Vui lòng kiểm tra xem máy chủ backend đã khởi động chưa.`,
            retryable: true,
            details: { original_error: networkErr.message },
          },
        },
      };
      throw apiErr;
    }

    if (terminal) {
      if ('data' in terminal) throw terminal;
      return terminal;
    }

    let body: any;
    try {
      body = await res.json();
    } catch {
      if (signal?.aborted) throw new DOMException('Yêu cầu đã bị hủy', 'AbortError');
      if (timeoutSignal.aborted) {
        throw {
          status: 504,
          data: {
            request_id: `err-${Date.now()}`,
            error: {
              code: 'REQUEST_DEADLINE_EXCEEDED',
              message: 'Backend chưa trả kết quả trong thời hạn chờ 95 giây. Bạn có thể gửi lại yêu cầu.',
              retryable: true,
              details: null,
            },
          },
        } as ApiError;
      }
      const apiErr: ApiError = {
        status: res.status,
        data: {
          request_id: `err-${Date.now()}`,
          error: {
            code: 'INTERNAL_ERROR',
            message: `Backend phản hồi không phải định dạng JSON (mã HTTP ${res.status}).`,
            retryable: true,
            details: null,
          },
        },
      };
      throw apiErr;
    }

    if (!res.ok) {
      const errorData = body as ErrorEnvelope;
      const retryAfterSeconds = getRetryAfter(errorData, res.headers.get('Retry-After'));
      if (retryAfterSeconds !== undefined && errorData?.error) {
        errorData.error.details = {
          ...(errorData.error.details || {}),
          retry_after_seconds: retryAfterSeconds,
        };
      }
      const apiErr: ApiError = {
        status: res.status,
        data: errorData,
        retryAfterSeconds,
      };
      throw apiErr;
    }

    return body as PlanResponse;
  }
}

export const planService = new PlanService();
