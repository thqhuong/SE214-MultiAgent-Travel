import React, { useEffect, useState } from 'react';

interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  hasPreviousPlan?: boolean;
}

export const PlanningLoadingView: React.FC<PlanningLoadingViewProps> = ({
  origin,
  destination,
  days,
  hasPreviousPlan = false,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  const steps = [
    { title: 'Coordinator Agent', desc: 'Đang tiếp nhận và phân tích các ràng buộc chuyến đi...' },
    { title: 'Geocoding & POI Agent', desc: 'Truy xuất tọa độ OpenStreetMap & danh mục điểm tham quan có chứng cứ...' },
    { title: 'Planning Agent', desc: 'Tính toán chặng di chuyển OpenRouteService và phân bổ thời gian nghỉ...' },
    { title: 'Budget Agent', desc: 'Xây dựng manifest chi phí (xe, phòng, ăn uống, vé tham quan)...' },
    { title: 'PlanValidator Code', desc: 'Xác thực độc lập tính khả thi theo ràng buộc ngân sách và timeline...' },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 450);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ maxWidth: '640px', margin: '60px auto', textAlign: 'center' }}>
      {hasPreviousPlan && (
        <div
          style={{
            backgroundColor: 'var(--color-paper-warm)',
            border: '1px solid var(--color-border)',
            color: 'var(--color-ink-secondary)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: '24px',
            fontSize: '0.8125rem',
          }}
        >
          Kế hoạch trước đó đang được lưu tạm thời trong bộ nhớ.
        </div>
      )}

      {/* Architectural Pulse Circle (Zero external libs, pure SVG) */}
      <div style={{ position: 'relative', width: '72px', height: '72px', margin: '0 auto 24px auto' }}>
        <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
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

      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '8px' }}>
        Đang Xây Dựng Lịch Trình {days} Ngày
      </h2>
      <p style={{ fontSize: '0.9375rem', color: 'var(--color-ink-secondary)', marginBottom: '36px' }}>
        Tối ưu hóa hành trình từ <strong>{origin}</strong> tới <strong>{destination}</strong>
      </p>

      {/* Multi-Agent Sequential Checklist */}
      <div
        className="card"
        style={{
          padding: '24px',
          textAlign: 'left',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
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
                  opacity: isDone || isCurrent ? 1 : 0.35,
                  transition: 'opacity 0.2s ease',
                }}
              >
                <div
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    backgroundColor: isDone ? 'var(--color-ink)' : isCurrent ? 'var(--color-paper-warm)' : 'transparent',
                    border: `1.5px solid ${isDone || isCurrent ? 'var(--color-ink)' : 'var(--color-border)'}`,
                    color: isDone ? '#FFFFFF' : 'var(--color-ink)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '10px',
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
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: isCurrent ? 'var(--color-ink)' : 'var(--color-ink-readable)',
                    }}
                  >
                    {step.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
                    {step.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          marginTop: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          fontSize: '0.75rem',
          color: 'var(--color-ink-muted)',
        }}
      >
        <span>Thời gian chờ tối đa (Warm deadline): 90 giây</span>
      </div>
    </div>
  );
};
