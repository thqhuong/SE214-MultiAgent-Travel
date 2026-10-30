/**
 * SE214 - Plan Service (API Client v2 & Mock Adapter)
 * Designed for seamless transition from Sprint 1 (Mock) to Sprint 2 (Live API v2)
 */

import { PlanRequest, PlanResponse, ErrorEnvelope, ApiError } from '../types/plan';
import { mockFixtures } from '../fixtures';

export type MockScenario =
  | 'complete_feasible'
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
  | 'error_500_internal';

export interface CapabilitiesResponse {
  status: string;
  checked_at: string;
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

class PlanService {
  private apiBaseUrl: string;
  private useMock: boolean = true;
  private currentScenario: MockScenario = 'complete_feasible';
  private mockDelayMs: number = 1800; // Simulate agent planning latency

  constructor() {
    const envUrl = (import.meta as any).env?.VITE_API_BASE_URL;
    // If explicitly set, strip trailing slash. If empty/unset, use empty string to leverage Vite proxy (/api)
    this.apiBaseUrl = envUrl ? envUrl.replace(/\/+$/, '') : '';

    const defaultSource = (import.meta as any).env?.VITE_DEFAULT_DATA_SOURCE;
    if (defaultSource === 'backend') {
      this.useMock = false;
    } else if (defaultSource === 'mock') {
      this.useMock = true;
    }
  }

  public setApiBaseUrl(url: string): void {
    this.apiBaseUrl = url.trim().replace(/\/+$/, '');
  }

  public getApiBaseUrl(): string {
    return this.apiBaseUrl;
  }

  /**
   * Health check and capabilities handshake with Backend
   */
  public async checkBackendHealth(): Promise<{ ok: boolean; message: string; dataMode?: string }> {
    try {
      const url = `${this.apiBaseUrl}/api/v2/capabilities`;
      const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(4000) });
      if (!res.ok) {
        return { ok: false, message: `Backend phản hồi mã HTTP ${res.status}` };
      }
      const data = await res.json();
      return { ok: true, message: 'Backend sẵn sàng', dataMode: data.data_mode };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Không thể kết nối Backend' };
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
      res = await fetch(`${this.apiBaseUrl}/api/v2/capabilities`);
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
  public async searchPlaces(query: string): Promise<Array<{ place_id: string; name: string; province: string }>> {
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
      res = await fetch(`${this.apiBaseUrl}/api/v2/places/search?q=${encodeURIComponent(query)}&limit=5`);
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
    signal?: AbortSignal
  ): Promise<PlanResponse> {
    const scenario = overrideScenario || this.currentScenario;

    if (this.useMock) {
      // Simulate network / processing delay with cancellation support
      await new Promise<void>((resolve, reject) => {
        if (signal?.aborted) {
          reject(new DOMException('Yêu cầu đã bị hủy', 'AbortError'));
          return;
        }

        const timer = setTimeout(() => {
          resolve();
        }, this.mockDelayMs);

        signal?.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new DOMException('Yêu cầu đã bị hủy', 'AbortError'));
        });
      });

      switch (scenario) {
        case 'complete_feasible':
          return {
            ...mockFixtures.responses.completeFeasible,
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
    try {
      res = await fetch(`${this.apiBaseUrl}/api/v2/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal,
      });
    } catch (networkErr: any) {
      if (networkErr.name === 'AbortError') {
        throw networkErr;
      }
      const apiErr: ApiError = {
        status: 0,
        data: {
          request_id: `err-${Date.now()}`,
          error: {
            code: 'PROVIDER_UNAVAILABLE',
            message: `Không thể kết nối tới Backend tại '${this.apiBaseUrl || 'cùng host (proxy)'}'. Vui lòng kiểm tra xem máy chủ backend đã khởi động chưa.`,
            retryable: true,
            details: { original_error: networkErr.message },
          },
        },
      };
      throw apiErr;
    }

    let body: any;
    try {
      body = await res.json();
    } catch {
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
      const retryAfterHeader = res.headers.get('Retry-After');
      const retryAfterSeconds = retryAfterHeader ? parseInt(retryAfterHeader, 10) || undefined : undefined;
      const apiErr: ApiError = {
        status: res.status,
        data: body as ErrorEnvelope,
        retryAfterSeconds,
      };
      throw apiErr;
    }

    return body as PlanResponse;
  }
}

export const planService = new PlanService();
