import React, { useEffect, useState } from 'react';

interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  dataSourceMode: 'backend' | 'mock';
  hasPreviousPlan?: boolean;
  onCancel?: () => void;
}

export const PlanningLoadingView: React.FC<PlanningLoadingViewProps> = ({
  origin,
  destination,
  days,
  dataSourceMode,
  hasPreviousPlan = false,
  onCancel,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  // 3 high-level UX steps (Thu An spec) paired with architectural agents (HƯỚNG design)
  const steps = [
    {
      title: 'Tiếp nhận điều kiện chuyến đi',
      desc: 'Coordinator Agent tiếp nhận và chuẩn hóa các ràng buộc chuyến đi...',
    },
    {
      title: 'Đang đối chiếu địa điểm & chặng di chuyển',
      desc: 'Geocoding, POI & Planning Agent tìm kiếm điểm tham quan và tính toán ma trận cự ly...',
    },
    {
      title: 'Cân đối chi phí và xây dựng lịch trình',
      desc: 'Budget Agent & PlanValidator lập manifest chi phí và kiểm định độc lập các ràng buộc...',
    },
  ];

  useEffect(() => {
    if (dataSourceMode === 'backend') return;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 600);
    return () => clearInterval(timer);
  }, [dataSourceMode]);

  return (
    <div style={{ maxWidth: '640px', margin: '40px auto', textAlign: 'center' }}>
      {hasPreviousPlan && (
        <div
          style={{
            backgroundColor: 'var(--color-paper-warm)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-ink-secondary)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: '20px',
            fontSize: '0.8125rem',
          }}
        >
          Kế hoạch trước đó đang được lưu tạm thời. Nếu lượt tính mới bị lỗi, hệ thống sẽ khôi phục kết quả cũ.
        </div>
      )}

      {/* Spinner */}
      <div style={{ position: 'relative', width: '64px', height: '64px', margin: '0 auto 20px auto' }}>
        <svg width="64" height="64" viewBox="0 0 72 72" fill="none">
          <circle cx="36" cy="36" r="32" stroke="var(--color-border)" strokeWidth="3" />
          <circle
            cx="36"
            cy="36"
            r="32"
            stroke="var(--color-ink)"
            strokeWidth="3"
            strokeDasharray="200"
            strokeDashoffset="60"
            strokeLinecap="round"
            style={{
              animation: 'spin 1.4s cubic-bezier(0.4, 0, 0.2, 1) infinite',
              transformOrigin: 'center',
            }}
          />
        </svg>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div style={{ marginBottom: '8px' }}>
        <span className="badge badge-neutral" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          ĐANG XỬ LÝ · MULTI-AGENT
        </span>
      </div>

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.625rem', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '8px' }}>
        Lập Lịch Trình {days} Ngày ({origin} &rarr; {destination})
      </h2>
      {dataSourceMode === 'backend' && <p style={{ fontSize: '0.875rem', color: 'var(--color-ink-secondary)', marginBottom: '28px', lineHeight: 1.5 }}>Đã gửi yêu cầu tới backend. Sau một thời gian không hoạt động, backend có thể cần thêm thời gian để khởi động.</p>}
      <p style={{ fontSize: '0.875rem', color: 'var(--color-ink-secondary)', marginBottom: '28px', lineHeight: 1.5, display: dataSourceMode === 'mock' ? undefined : 'none' }}>
        Đang tìm kiếm địa điểm tham quan & tối ưu lịch trình theo ngân sách... Quá trình có thể mất từ 30–90 giây, vui lòng không tải lại trang.
      </p>

      {/* Stepper Card */}
      {dataSourceMode === 'backend' && (
        <div className="card" role="status" aria-live="polite" style={{ padding: '24px', textAlign: 'left', backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)', marginBottom: '20px' }}>
          <strong>Đang chờ phản hồi từ API</strong>
          <div style={{ fontSize: '0.8125rem', color: 'var(--color-ink-muted)', marginTop: '6px' }}>
            Có thể hủy yêu cầu bất cứ lúc nào. Lỗi từ API sẽ được hiển thị để bạn xử lý.
          </div>
        </div>
      )}
      {dataSourceMode === 'mock' && (
      <div
        className="card"
        style={{
          padding: '24px',
          textAlign: 'left',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {steps.map((step, idx) => {
            const isDone = idx < stepIndex;
            const isCurrent = idx === stepIndex;

            return (
              <div
                key={step.title}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  opacity: isDone || isCurrent ? 1 : 0.4,
                  transition: 'opacity 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    backgroundColor: isDone ? 'var(--color-ink)' : isCurrent ? 'var(--color-paper-warm)' : 'transparent',
                    border: `1.5px solid ${isDone || isCurrent ? 'var(--color-ink)' : 'var(--color-border)'}`,
                    color: isDone ? '#FFFFFF' : 'var(--color-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  {isDone ? '✓' : idx + 1}
                </div>

                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: '0.9375rem',
                      fontWeight: 600,
                      color: isCurrent ? 'var(--color-ink)' : 'var(--color-ink-readable)',
                    }}
                  >
                    {step.title}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-ink-muted)', marginTop: '2px' }}>
                    {step.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Cancel Button */}
      {onCancel && (
        <div style={{ marginBottom: '16px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancel}
            style={{ padding: '8px 20px' }}
          >
            Hủy yêu cầu
          </button>
        </div>
      )}

      {/* Transparency Note */}
      <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', display: dataSourceMode === 'mock' ? undefined : 'none' }}>
        Tiến trình mô phỏng tĩnh · Chưa gọi API live · Warm deadline: 90 giây
      </div>
      {dataSourceMode === 'backend' && <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>API: POST /api/v2/plans</div>}
    </div>
  );
};
