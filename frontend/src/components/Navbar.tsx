import { VietRouteMark } from './Icons';
import React from 'react';
import { BackendConnection, MockScenario } from '../services/planService';
import { ArrowRight, ArrowUpRight, Loader2, Menu, RefreshCw, X } from 'lucide-react';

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
  home: boolean;
  devTools: boolean;
  onHome: () => void;
  onReset: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  dataSourceMode,
  onDataSourceModeChange,
  backendStatus,
  onRefreshBackendStatus,
  currentScenario,
  onScenarioChange,
  home, devTools, onHome, onReset,
}) => {
  const [open, setOpen] = React.useState(false);
  const toggle = React.useRef<HTMLButtonElement>(null);
  const start = () => { setOpen(false); onReset(); };
  return (
    <>
      <a href="#content" className="skip">Đến nội dung chính</a>
      <header className={home ? 'mast mast--home' : 'mast'} onKeyDown={e => {
        if (e.key === 'Escape' && open) { setOpen(false); toggle.current?.focus(); }
      }} onBlur={e => {
        if (open && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}>
        <div className="wrap">
          <button className="wordmark" onClick={() => { setOpen(false); onHome(); }} aria-label="VietRoute, trang chủ">
            <VietRouteMark size={32} />VietRoute
          </button>
          {home && <>
            <button className="menu-toggle" ref={toggle} aria-label="Danh mục" aria-expanded={open}
              aria-controls="links" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
            <nav id="links" className={open ? 'opened' : ''} onClick={() => setOpen(false)}>
              <a href="#sample">Lịch trình mẫu</a>
              <a href="#guide">Cách hoạt động</a>
              <a href="#faq">Hỏi đáp</a>
            </nav>
          </>}
          {!home && !devTools && <div className="connection" role="status">
            {backendStatus.isChecking ? 'Đang kết nối · Máy chủ có thể đang khởi động'
              : backendStatus.state === 'offline' ? 'Chưa kết nối máy chủ'
              : backendStatus.state === 'limited' ? backendStatus.providerHint || 'Dữ liệu tuyến hạn chế'
              : backendStatus.dataMode === 'fixture' ? 'Dữ liệu mẫu' : 'Dữ liệu trực tiếp'}
            <button onClick={onRefreshBackendStatus} aria-label="Kiểm tra lại kết nối" disabled={backendStatus.isChecking}><RefreshCw size={15}/></button>
          </div>}
          <button className="action" onClick={start}>
            {home ? <>Lên lịch trình <ArrowUpRight size={17}/></> : <>Nhập lại <ArrowRight size={17}/></>}
          </button>
        </div>
      </header>
      {!home && devTools && <div className="qa-controls">
          {/* Mode Switcher: Backend vs Mock */}
          <div className="mode-toggle-group" title="Chuyển đổi giữa chế độ gọi Backend /api/v2 thật và dữ liệu mẫu">
            <button
              type="button"
              className={`mode-toggle-btn ${dataSourceMode === 'backend' ? 'active' : ''}`}
              onClick={() => onDataSourceModeChange('backend')}
            >
              Backend API (/api/v2)
            </button>
            <button
              type="button"
              className={`mode-toggle-btn ${dataSourceMode === 'mock' ? 'active' : ''}`}
              onClick={() => onDataSourceModeChange('mock')}
            >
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
              <select aria-label="Kịch bản kiểm thử"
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
      </div>}
    </>
  );
};
