import React, { useEffect, useState } from 'react';
import { CheckCircleIcon, VietRouteMark } from './Icons';

interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  dataSourceMode?: 'backend' | 'mock';
  hasPreviousPlan?: boolean;
  onCancel?: () => void;
}

export const PlanningLoadingView: React.FC<PlanningLoadingViewProps> = ({
  origin,
  destination,
  days,
  hasPreviousPlan = false,
  onCancel,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  const steps = [
    {
      title: 'Tiếp nhận & chuẩn hóa điều kiện chuyến đi',
      desc: 'Coordinator Agent xác định tọa độ xuất phát, điểm đến và khung giờ hoạt động.',
    },
    {
      title: 'Đối chiếu địa điểm & ma trận chặng di chuyển',
      desc: 'POI & Planning Agent chọn lọc điểm dừng phù hợp sở thích và tính thời lượng chặng.',
    },
    {
      title: 'Cân đối chi phí & kiểm định độc lập',
      desc: 'Budget Agent lập bảng kê nhóm và PlanValidator rà soát tính khả thi toàn hành trình.',
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div style={{ maxWidth: '660px', margin: '48px auto' }}>
      {hasPreviousPlan && (
        <div
          style={{
            backgroundColor: 'var(--surface-band)',
            border: '1px solid var(--line)',
            color: 'var(--ink-2)',
            borderRadius: 'var(--r-xs)',
            padding: '12px 16px',
            marginBottom: '18px',
            fontSize: '13.5px',
            textAlign: 'center',
          }}
        >
          Kế hoạch trước đó đang được bảo toàn. Nếu lượt tính mới gặp gián đoạn, kết quả cũ sẽ được giữ nguyên.
        </div>
      )}

      <div className="vr-card dot-grid-bg" style={{ padding: '40px 32px', textAlign: 'center' }}>
        <div style={{ position: 'relative', width: '72px', height: '72px', margin: '0 auto 20px', display: 'grid', placeItems: 'center' }}>
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none" style={{ position: 'absolute', inset: 0 }}>
            <circle cx="36" cy="36" r="32" stroke="var(--line)" strokeWidth="2.5" />
            <circle
              cx="36"
              cy="36"
              r="32"
              stroke="var(--primary)"
              strokeWidth="2.5"
              strokeDasharray="200"
              strokeDashoffset="72"
              strokeLinecap="round"
              className="vr-spinner"
            />
          </svg>
          <VietRouteMark size={26} />
        </div>

        <span className="vr-tag">
          <span className="vr-tag-dot" />
          <span>Đang điều phối Multi-Agent</span>
        </span>

        <h2 style={{ fontSize: '28px', fontWeight: 600, marginTop: '14px' }}>
          Lập lịch trình {days} ngày: {origin} &rarr; {destination}
        </h2>
        <p style={{ fontSize: '14.5px', color: 'var(--ink-muted)', marginTop: '8px' }}>
          Đang chờ phản hồi từ API để tổng hợp từng chặng di chuyển và bảng kê chi phí nhóm.
        </p>

        <div
          role="status"
          aria-live="polite"
          style={{
            marginTop: '26px',
            padding: '20px',
            borderRadius: 'var(--r-xs)',
            background: '#FFFFFF',
            border: '1px solid var(--line)',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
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
                  opacity: isDone || isCurrent ? 1 : 0.42,
                  transition: 'opacity 320ms var(--ease)',
                }}
              >
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    backgroundColor: isDone ? 'var(--primary)' : isCurrent ? 'var(--primary-tint)' : 'transparent',
                    border: `1.5px solid ${isDone || isCurrent ? 'var(--primary)' : 'var(--line-strong)'}`,
                    color: isDone ? '#FFFFFF' : 'var(--primary)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    flexShrink: 0,
                    marginTop: '2px',
                  }}
                >
                  {isDone ? <CheckCircleIcon size={14} /> : idx + 1}
                </div>
                <div>
                  <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--ink)' }}>{step.title}</div>
                  <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '2px' }}>{step.desc}</div>
                </div>
              </div>
            );
          })}
        </div>

        {onCancel && (
          <div style={{ marginTop: '22px' }}>
            <button type="button" className="btn-secondary btn-sm" onClick={onCancel}>
              Hủy yêu cầu
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
