import { Sparkles } from 'lucide-react';
import { VietRouteMark } from './Icons';

interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  dataSourceMode: 'backend' | 'mock';
  analyzingPreferences?: boolean;
  onCancel: () => void;
}

export function PlanningLoadingView({
  origin,
  destination,
  days,
  dataSourceMode,
  analyzingPreferences = false,
  onCancel,
}: PlanningLoadingViewProps) {
  return (
    <section className="waiting">
      <VietRouteMark size={40}/>
      <h1>{origin} → {destination}</h1>
      <div role="status">
        <p>Đang lập lịch trình {days} ngày</p>
        {analyzingPreferences && (
          <p className="waiting__gemini">
            <Sparkles size={15} aria-hidden="true" />
            <span>Đang phân tích mong muốn của bạn…</span>
          </p>
        )}
        {dataSourceMode === 'backend'
          ? <p>Đang chờ phản hồi từ API. Sau một thời gian không hoạt động, backend có thể cần thêm thời gian để khởi động.</p>
          : <p>Đang tải kịch bản mẫu trên máy này.</p>}
      </div>
      <button type="button" className="btn btn-secondary" onClick={onCancel}>Hủy yêu cầu</button>
      <div className="skeleton" aria-hidden="true"><span/><span/><span/></div>
    </section>
  );
}
