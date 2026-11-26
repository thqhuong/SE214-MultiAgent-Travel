import React, { useState, useEffect } from 'react';
import { MockScenario } from '../services/planService';
import {
  ArrowRightIcon,
  CloseIcon,
  MenuIcon,
  RefreshIcon,
  RotateCcwIcon,
  VietRouteMark,
} from './Icons';

export interface BackendStatus {
  isChecking: boolean;
  isOnline: boolean;
  message: string;
  dataMode?: string;
}

export type ActiveAppView = 'LANDING' | 'FORM' | 'LOADING' | 'RESULT';
export type LandingSectionId = 'features' | 'sample-itinerary' | 'how-it-works' | 'integrations' | 'faq';

interface NavbarProps {
  activeView: ActiveAppView;
  onNavigateLanding: () => void;
  onStartPlanning: () => void;
  onNavigateSection: (sectionId: LandingSectionId) => void;
  onReset: () => void;
  showDevTools?: boolean;
  dataSourceMode: 'backend' | 'mock';
  onDataSourceModeChange: (mode: 'backend' | 'mock') => void;
  backendStatus: BackendStatus;
  onRefreshBackendStatus: () => void;
  currentScenario: MockScenario;
  onScenarioChange: (scenario: MockScenario) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigateLanding,
  onStartPlanning,
  onNavigateSection,
  onReset,
  showDevTools = false,
  dataSourceMode,
  onDataSourceModeChange,
  backendStatus,
  onRefreshBackendStatus,
  currentScenario,
  onScenarioChange,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleMobileAction = (fn: () => void) => {
    setMobileOpen(false);
    fn();
  };

  return (
    <>
      <header className={`vr-navbar-wrap ${activeView === 'LANDING' ? 'vr-navbar-wrap--hero' : ''}`}>
        <nav className="vr-navbar" aria-label="Điều hướng chính">
          <button
            type="button"
            className="vr-brand"
            onClick={() => handleMobileAction(onNavigateLanding)}
            title="Về trang chủ ViệtRoute"
          >
            <VietRouteMark size={28} />
            <span>ViệtRoute</span>
          </button>

          <div className="vr-nav-links">
            <button
              type="button"
              className={`vr-nav-link ${activeView === 'LANDING' ? 'is-active' : ''}`}
              onClick={onNavigateLanding}
            >
              Trang chủ
            </button>
            <button
              type="button"
              className="vr-nav-link"
              onClick={() => onNavigateSection('features')}
            >
              Tính năng
            </button>
            <button
              type="button"
              className="vr-nav-link"
              onClick={() => onNavigateSection('sample-itinerary')}
            >
              Lịch trình mẫu
            </button>
            <button
              type="button"
              className="vr-nav-link"
              onClick={() => onNavigateSection('how-it-works')}
            >
              Quy trình
            </button>
            <button
              type="button"
              className="vr-nav-link"
              onClick={() => onNavigateSection('integrations')}
            >
              Tích hợp
            </button>
            <button
              type="button"
              className="vr-nav-link"
              onClick={() => onNavigateSection('faq')}
            >
              Hỏi đáp
            </button>
          </div>

          <div className="vr-nav-actions">
            {activeView === 'LANDING' ? (
              <button type="button" className="btn-obsidian" onClick={onStartPlanning}>
                <span>Lên lịch trình</span>
                <ArrowRightIcon size={15} />
              </button>
            ) : (
              <button type="button" className="btn-secondary btn-sm" onClick={onReset}>
                <RotateCcwIcon size={14} />
                <span>Tạo chuyến mới</span>
              </button>
            )}
          </div>

          <button
            type="button"
            className="vr-mobile-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
          >
            {mobileOpen ? <CloseIcon size={18} /> : <MenuIcon size={18} />}
          </button>
        </nav>
      </header>

      {/* Mobile Navigation Drawer */}
      <div className={`vr-mobile-drawer ${mobileOpen ? 'is-open' : ''}`} aria-hidden={!mobileOpen}>
        <button type="button" className="vr-mobile-link" onClick={() => handleMobileAction(onNavigateLanding)}>
          Trang chủ
        </button>
        <button
          type="button"
          className="vr-mobile-link"
          onClick={() => handleMobileAction(() => onNavigateSection('features'))}
        >
          Tính năng nổi bật
        </button>
        <button
          type="button"
          className="vr-mobile-link"
          onClick={() => handleMobileAction(() => onNavigateSection('sample-itinerary'))}
        >
          Lịch trình mẫu
        </button>
        <button
          type="button"
          className="vr-mobile-link"
          onClick={() => handleMobileAction(() => onNavigateSection('how-it-works'))}
        >
          Quy trình vận hành
        </button>
        <button
          type="button"
          className="vr-mobile-link"
          onClick={() => handleMobileAction(() => onNavigateSection('faq'))}
        >
          Hỏi đáp
        </button>

        <div style={{ marginTop: '16px' }}>
          <button
            type="button"
            className="btn-emerald"
            style={{ width: '100%' }}
            onClick={() => handleMobileAction(activeView === 'LANDING' ? onStartPlanning : onReset)}
          >
            <span>{activeView === 'LANDING' ? 'Lên lịch trình ngay' : 'Tạo chuyến đi mới'}</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>
      </div>

      {/* Hidden Developer & QA Dock (?devtools=1 only) */}
      {showDevTools && (
        <aside className="qa-devtools-dock" aria-label="Công cụ kiểm thử nội bộ">
          <div className="mode-toggle-group" title="Chuyển đổi nguồn dữ liệu kiểm thử">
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

          {dataSourceMode === 'backend' && (
            <div className="backend-status-container" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {backendStatus.isChecking ? (
                <span className="badge badge-neutral">Đang kiểm tra...</span>
              ) : backendStatus.isOnline ? (
                <span
                  className="badge badge-feasible"
                  title={`Backend đang hoạt động ở chế độ: ${backendStatus.dataMode || 'v2'}`}
                >
                  Backend: Sẵn sàng ({backendStatus.dataMode || 'v2'})
                </span>
              ) : (
                <span
                  className="badge badge-infeasible"
                  style={{ cursor: 'pointer' }}
                  title={`${backendStatus.message} - Bấm để thử kết nối lại`}
                  onClick={onRefreshBackendStatus}
                >
                  Backend: Chưa kết nối
                </span>
              )}

              <button
                type="button"
                className="btn-ghost"
                onClick={onRefreshBackendStatus}
                title="Kiểm tra lại kết nối backend"
                aria-label="Kiểm tra lại kết nối backend"
                style={{ padding: '4px 6px' }}
              >
                <RefreshIcon size={13} />
              </button>
            </div>
          )}

          {dataSourceMode === 'mock' && (
            <select
              className="scenario-select"
              value={currentScenario}
              onChange={(e) => onScenarioChange(e.target.value as MockScenario)}
              aria-label="Chọn kịch bản dữ liệu mẫu"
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
              <optgroup label="Kịch bản Vi phạm (HTTP 200)">
                <option value="infeasible_budget">Hà Nội → Sa Pa (Vượt ngân sách nhóm)</option>
                <option value="infeasible_time">Hà Nội ↔ Sa Pa 1N (Vượt trần thời gian)</option>
                <option value="no_data">Địa danh hẻo lánh (Không có POI)</option>
              </optgroup>
              <optgroup label="Xử lý Lỗi (HTTP Errors)">
                <option value="error_422_ambiguous">Lỗi 422: Địa danh mơ hồ</option>
                <option value="error_422_invalid">Lỗi 422: Dữ liệu không hợp lệ</option>
                <option value="error_429_ratelimit">Lỗi 429: Vượt trần 2 plan đồng thời</option>
                <option value="error_503_quota">Lỗi 503: Hết hạn ngạch bản đồ</option>
                <option value="error_503_unavailable">Lỗi 503: Dịch vụ gián đoạn</option>
                <option value="error_503_resource_budget">Lỗi 503: Hết hạn mức sửa</option>
                <option value="error_504_timeout">Lỗi 504: Quá thời gian xử lý</option>
                <option value="error_500_internal">Lỗi 500: Lỗi máy chủ</option>
              </optgroup>
            </select>
          )}
        </aside>
      )}
    </>
  );
};
