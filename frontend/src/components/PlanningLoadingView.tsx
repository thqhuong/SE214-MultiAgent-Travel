import { VietRouteMark } from './Icons';

interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  dataSourceMode: 'backend' | 'mock';
  onCancel: () => void;
}

export function PlanningLoadingView({ origin, destination, days, dataSourceMode, onCancel }: PlanningLoadingViewProps) {
  return (
    <section className="waiting">
      <VietRouteMark size={40}/>
      <h1>{origin} → {destination}</h1>
      <div role="status">
        <p>Đang lập lịch trình {days} ngày</p>
        {dataSourceMode === 'backend'
          ? <p>Đang chờ phản hồi từ API. Sau một thời gian không hoạt động, backend có thể cần thêm thời gian để khởi động.</p>
          : <p>Đang tải kịch bản mẫu trên máy này.</p>}
      </div>
      <button type="button" className="btn btn-secondary" onClick={onCancel}>Hủy yêu cầu</button>
      <div className="skeleton" aria-hidden="true"><span/><span/><span/></div>
    </section>
  );
}
