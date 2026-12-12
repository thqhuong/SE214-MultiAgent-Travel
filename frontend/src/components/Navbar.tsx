import React from 'react';
import { BackendConnection, MockScenario } from '../services/planService';
import { Loader2, RefreshCw, RotateCcw } from 'lucide-react';

export interface BackendStatus extends BackendConnection {
  isChecking: boolean;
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
    <header className="app-header">
      <div className="app-header__inner">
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
                <span className="badge badge-neutral" role="status" style={{ fontSize: '0.75rem', whiteSpace: 'normal' }}>
                  <Loader2 size={12} className="animate-spin" />
                  Đang kết nối · Máy chủ có thể đang khởi động
                </span>
              ) : backendStatus.state === 'ready' ? (
                <span
                  className="badge badge-feasible"
                  style={{ fontSize: '0.75rem', cursor: 'default' }}
                  title={`Backend đang hoạt động ở chế độ: ${backendStatus.dataMode || 'v2'}`}
                >
                  ● Backend: Sẵn sàng ({backendStatus.dataMode || 'v2'})
                </span>
              ) : backendStatus.state === 'limited' ? (
                <span className="badge badge-unverified" style={{ fontSize: '0.75rem' }} title={backendStatus.message}>
                  ▲ Backend: Thiếu dữ liệu tuyến ({backendStatus.dataMode})
                </span>
              ) : (
                <span
                  className="badge badge-infeasible"
                  style={{ fontSize: '0.75rem', cursor: 'pointer' }}
                  title={`${backendStatus.message} - Bấm để thử kết nối lại`}
                  role="status"
                  onClick={onRefreshBackendStatus}
                >
                  ▲ Backend: Chưa kết nối
                </span>
              )}

              <button
                type="button"
                className="btn-ghost"
                onClick={onRefreshBackendStatus}
                disabled={backendStatus.isChecking}
                title="Kiểm tra lại kết nối backend"
                aria-label="Kiểm tra lại kết nối backend"
                style={{ padding: '6px 8px', fontSize: '12px' }}
              >
                <RefreshCw size={13} />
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
                  <option value="complete_feasible">Hà Nội → Ninh Bình (4 người, 6 triệu)</option>
                  <option value="complete_feasible_2d2p">TC-01: 2 người, 2 ngày (2.460.000đ / 3 triệu)</option>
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

          <button className="btn-ghost" onClick={onReset} type="button">
            <RotateCcw size={16} />
            <span>Nhập lại</span>
          </button>
        </div>
      </div>
    </header>
  );
};
