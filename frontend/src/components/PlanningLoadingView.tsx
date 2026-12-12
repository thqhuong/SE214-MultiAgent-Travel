interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  dataSourceMode: 'backend' | 'mock';
  hasPreviousPlan?: boolean;
  onCancel?: () => void;
}

export function PlanningLoadingView({
  origin,
  destination,
  days,
  dataSourceMode,
  hasPreviousPlan = false,
  onCancel,
}: PlanningLoadingViewProps) {
  return (
    <section className="route-loading" aria-labelledby="route-loading-title">
      <div className="route-loading-header">
        <div role="status">
          <h1 id="route-loading-title">Đang lập lịch {days} ngày</h1>
          <p>{origin} → {destination}</p>
          {dataSourceMode === 'backend' ? (
            <p><strong>Đang chờ phản hồi từ API</strong>. Nếu máy chủ vừa nghỉ, quá trình khởi động có thể cần thêm thời gian.</p>
          ) : (
            <p>Đang chuẩn bị lịch trình từ dữ liệu mẫu.</p>
          )}
        </div>
        {onCancel && (
          <button className="btn btn-secondary" type="button" onClick={onCancel}>Hủy yêu cầu</button>
        )}
      </div>
      {hasPreviousPlan && <p className="route-replan-status">Hủy để quay lại lịch trình trước đó.</p>}
      <div className="route-loading-grid" aria-hidden="true">
        <div className="route-loading-panel">
          <div className="route-skeleton route-skeleton-title" />
          {[0, 1, 2].map((index) => (
            <div className="route-loading-row" key={index}>
              <div className="route-skeleton route-skeleton-time" />
              <div className="route-skeleton route-skeleton-stop" />
            </div>
          ))}
        </div>
        <div className="route-loading-panel route-loading-cost">
          <div className="route-skeleton route-skeleton-title" />
          <div className="route-skeleton route-skeleton-total" />
          <div className="route-skeleton route-skeleton-line" />
          <div className="route-skeleton route-skeleton-line" />
        </div>
      </div>
    </section>
  );
}
