import React from 'react';
import { MockScenario } from '../services/planService';
import { RotateCcw } from 'lucide-react';

interface NavbarProps {
  currentScenario: MockScenario;
  onScenarioChange: (scenario: MockScenario) => void;
  onReset: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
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
          {/* Quick Scenario Tester for Sprint Verification */}
          <div className="scenario-bar">
            <span className="scenario-label">Kịch bản thử nghiệm:</span>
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

          <button className="btn-ghost" onClick={onReset} type="button">
            <RotateCcw size={16} />
            <span>Nhập lại</span>
          </button>
        </div>
      </div>
    </header>
  );
};
