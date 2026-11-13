import React from 'react';
import { MockScenario } from '../services/planService';

export interface BackendStatus {
  isChecking: boolean;
  isOnline: boolean;
  message: string;
  dataMode?: string;
}

interface NavbarProps {
  dataSourceMode: 'backend' | 'mock';
  onDataSourceModeChange: (mode: 'backend' | 'mock') => void;
  backendStatus: BackendStatus;
  onRefreshBackendStatus: () => void;
  currentScenario: MockScenario;
  onScenarioChange: (scenario: MockScenario) => void;
  onReset: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  dataSourceMode,
  onDataSourceModeChange,
  backendStatus,
  onRefreshBackendStatus,
  currentScenario,
  onScenarioChange,
  onReset,
}) => {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" onClick={onReset} title="Trang chủ SE214">
          <div className="brand-monogram">
            <span>S</span>
          </div>
          <div>
            <div className="brand-title">SE214 Travel Planner</div>
            <span className="brand-subtitle">Multi-Agent Architecture &middot; Vietnam Itineraries</span>
          </div>
        </div>

        <div className="navbar-actions">
          {/* Mode Switcher: Backend vs Mock */}
          <div className="mode-toggle-group" title="Chuyển đổi giữa chế độ gọi Backend /api/v2 thật và dữ liệu mẫu">
            <button
              type="button"
              className={`mode-toggle-btn ${dataSourceMode === 'backend' ? 'active' : ''}`}
              onClick={() => onDataSourceModeChange('backend')}
            >
              <span style={{ fontSize: '0.625rem' }}>🟢</span>
              Backend API (/api/v2)
            </button>
            <button
              type="button"
              className={`mode-toggle-btn ${dataSourceMode === 'mock' ? 'active' : ''}`}
              onClick={() => onDataSourceModeChange('mock')}
            >
              <span style={{ fontSize: '0.625rem' }}>🟡</span>
              Dữ liệu mẫu
            </button>
          </div>

          {/* If Backend mode, show connection status badge */}
          {dataSourceMode === 'backend' && (
            <div className="backend-status-container" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {backendStatus.isChecking ? (
                <span className="badge badge-neutral" style={{ fontSize: '0.75rem' }}>
                  <span className="spinner" style={{ width: '10px', height: '10px', borderWidth: '1px' }}></span>
                  Đang kiểm tra...
                </span>
              ) : backendStatus.isOnline ? (
                <span
                  className="badge badge-feasible"
                  style={{ fontSize: '0.75rem', cursor: 'default' }}
                  title={`Backend đang hoạt động ở chế độ: ${backendStatus.dataMode || 'v2'}`}
                >
                  ● Backend: Sẵn sàng ({backendStatus.dataMode || 'v2'})
                </span>
              ) : (
                <span
                  className="badge badge-infeasible"
                  style={{ fontSize: '0.75rem', cursor: 'pointer' }}
                  title={`${backendStatus.message} - Bấm để thử kết nối lại`}
                  onClick={onRefreshBackendStatus}
                >
                  ▲ Backend: Chưa kết nối
                </span>
              )}

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onRefreshBackendStatus}
                title="Kiểm tra lại kết nối backend (port 8000)"
                style={{ padding: '4px 6px', fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}
              >
                ↻
              </button>
            </div>
          )}

          {/* If Mock mode, show Scenario picker */}
          {dataSourceMode === 'mock' && (
            <div className="scenario-bar">
              <span className="scenario-label">Kịch bản:</span>
              <select
                className="scenario-select"
                value={currentScenario}
                onChange={(e) => onScenarioChange(e.target.value as MockScenario)}
              >
                <optgroup label="Kịch bản Hợp lệ (HTTP 200)">
                  <option value="complete_feasible">Hà Nội → Ninh Bình (Đầy đủ &amp; Khả thi)</option>
                  <option value="partial_unverified">Đà Nẵng → Hội An (Thiếu dữ liệu giá vé)</option>
                </optgroup>
                <optgroup label="Kiểm tra response đến sai thứ tự">
                  <option value="race_slow">Race probe: response cũ chậm (4 giây)</option>
                  <option value="race_fast">Race probe: response mới nhanh</option>
                </optgroup>
                <optgroup label="Kịch bản Vi phạm (Feasibility Violation - HTTP 200)">
                  <option value="infeasible_budget">Hà Nội → Sa Pa (Vượt ngân sách nhóm)</option>
                  <option value="infeasible_time">Hà Nội ↔ Sa Pa 1N (Vượt trần thời gian di chuyển)</option>
                  <option value="no_data">Địa danh hẻo lánh (Không có dữ liệu POI)</option>
                </optgroup>
                <optgroup label="Xử lý Lỗi &amp; Hạ tầng (HTTP Errors)">
                  <option value="error_422_ambiguous">Lỗi 422: Địa danh mơ hồ (Cần làm rõ)</option>
                  <option value="error_422_invalid">Lỗi 422: Dữ liệu nhập không hợp lệ</option>
                  <option value="error_429_ratelimit">Lỗi 429: Vượt trần 2 plan đồng thời (Retry-After)</option>
                  <option value="error_503_quota">Lỗi 503: Hết hạn ngạch OpenRouteService</option>
                  <option value="error_503_unavailable">Lỗi 503: Dịch vụ bản đồ gián đoạn</option>
                  <option value="error_503_resource_budget">Lỗi 503: Hết hạn mức vòng lặp sửa</option>
                  <option value="error_504_timeout">Lỗi 504: Quá thời gian xử lý (90s)</option>
                  <option value="error_500_internal">Lỗi 500: Lỗi máy chủ ngoài dự kiến</option>
                </optgroup>
              </select>
            </div>
          )}

          <button className="btn btn-secondary btn-sm" onClick={onReset} type="button">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
              <path d="M21 3v5h-5"/>
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
              <path d="M8 16H3v5"/>
            </svg>
            Nhập lại
          </button>
        </div>
      </div>
    </header>
  );
};
