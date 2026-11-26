import React, { useState, useEffect } from 'react';
import { ErrorEnvelope } from '../types/plan';
import { CloseIcon } from './Icons';

interface ErrorAlertViewProps {
  envelope: ErrorEnvelope;
  onRetry?: () => void;
  onBackToForm?: () => void;
  onDismiss?: () => void;
  retainedPlanTitle?: string | null;
  variant?: 'panel' | 'banner';
  retryAfterSeconds?: number;
}

export const ErrorAlertView: React.FC<ErrorAlertViewProps> = ({
  envelope,
  onRetry,
  onBackToForm,
  onDismiss,
  retainedPlanTitle,
  variant = 'panel',
  retryAfterSeconds,
}) => {
  const error = envelope.error;

  const [countdown, setCountdown] = useState<number | null>(() => {
    if (error.code === 'REQUEST_LIMIT_REACHED' || error.code === 'PROVIDER_UNAVAILABLE') {
      const details = error.details as { retry_after_seconds?: number } | undefined;
      return retryAfterSeconds ?? details?.retry_after_seconds ?? (error.code === 'REQUEST_LIMIT_REACHED' ? 30 : null);
    }
    return null;
  });

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev !== null && prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const getErrorMeta = () => {
    switch (error.code) {
      case 'REQUEST_LIMIT_REACHED':
        return {
          badgeClass: 'badge-unverified',
          badgeText: 'Hệ thống đang bận',
          title: 'Nhiều yêu cầu đang được xử lý cùng lúc',
          desc: 'Hệ thống giới hạn tối đa 2 lịch trình xử lý đồng thời để bảo đảm tốc độ. Vui lòng thử lại sau ít giây.',
          canRetry: true,
        };
      case 'PROVIDER_QUOTA_EXHAUSTED':
        return {
          badgeClass: 'badge-unverified',
          badgeText: 'Hết hạn mức dịch vụ',
          title: 'Dịch vụ bản đồ đã đạt giới hạn trong ngày',
          desc: 'Nguồn dữ liệu bản đồ miễn phí tạm thời hết lượt truy vấn hôm nay. Bạn có thể thử lại vào ngày mai.',
          canRetry: false,
        };
      case 'PROVIDER_UNAVAILABLE':
        return {
          badgeClass: 'badge-unverified',
          badgeText: 'Dịch vụ tạm gián đoạn',
          title: 'Kết nối dữ liệu du lịch bị gián đoạn',
          desc: 'Hệ thống tạm thời chưa thể lấy dữ liệu tuyến đường hoặc điểm tham quan. Vui lòng thử lại sau giây lát.',
          canRetry: true,
        };
      case 'RESOURCE_BUDGET_EXHAUSTED':
        return {
          badgeClass: 'badge-unverified',
          badgeText: 'Vượt mức tinh chỉnh',
          title: 'Yêu cầu có quá nhiều ràng buộc xung đột',
          desc: 'Hệ thống đã thử 2 vòng điều chỉnh nhưng chưa tìm được phương án phù hợp. Hãy nới lỏng ngân sách hoặc khung giờ và thử lại.',
          canRetry: true,
        };
      case 'PROVIDER_TIMEOUT':
      case 'REQUEST_DEADLINE_EXCEEDED':
        return {
          badgeClass: 'badge-infeasible',
          badgeText: 'Quá thời gian xử lý',
          title: 'Yêu cầu vượt quá thời gian phản hồi',
          desc: 'Quá trình tổng hợp dữ liệu tuyến đường mất nhiều thời gian hơn dự kiến. Bạn có thể bấm thử lại để tạo lượt mới.',
          canRetry: true,
        };
      case 'INVALID_INPUT':
      case 'OUTSIDE_VIETNAM':
        return {
          badgeClass: 'badge-infeasible',
          badgeText: 'Thông tin chưa hợp lệ',
          title: 'Thông tin chuyến đi cần được điều chỉnh',
          desc: error.message || 'Một số thông tin nhập vào chưa đúng định dạng hoặc địa danh nằm ngoài Việt Nam.',
          canRetry: false,
        };
      case 'INTERNAL_ERROR':
      default:
        return {
          badgeClass: 'badge-infeasible',
          badgeText: 'Sự cố hệ thống',
          title: 'Đã xảy ra sự cố ngoài dự kiến',
          desc: error.message || 'Hệ thống gặp lỗi khi tổng hợp hành trình. Vui lòng thử lại sau.',
          canRetry: true,
        };
    }
  };

  const meta = getErrorMeta();

  if (variant === 'banner') {
    return (
      <div
        style={{
          marginBottom: '20px',
          backgroundColor: 'var(--danger-bg)',
          border: '1px solid var(--danger-line)',
          borderRadius: 'var(--r-xs)',
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          color: 'var(--danger-ink)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            <span className={`badge ${meta.badgeClass}`}>{meta.badgeText}</span>
            <strong style={{ fontSize: '14.5px' }}>
              Tính toán lại không thành công. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới.
            </strong>
          </div>
          {onDismiss && (
            <button
              type="button"
              className="btn-ghost"
              onClick={onDismiss}
              aria-label="Đóng thông báo"
              style={{ color: 'var(--danger-ink)', padding: '4px' }}
            >
              <CloseIcon size={16} />
            </button>
          )}
        </div>

        <p style={{ fontSize: '13.5px', lineHeight: 1.55 }}>{meta.desc}</p>

        {countdown !== null && countdown > 0 && (
          <div style={{ fontSize: '13px', fontWeight: 600 }}>Thời gian chờ thử lại: {countdown} giây</div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '2px' }}>
          {meta.canRetry && onRetry && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={onRetry}
              disabled={countdown !== null && countdown > 0}
            >
              Thử lại
            </button>
          )}
          {onDismiss && (
            <button type="button" className="btn-secondary btn-sm" onClick={onDismiss}>
              Đóng thông báo
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '720px', margin: '40px auto' }}>
      {retainedPlanTitle && (
        <div
          style={{
            padding: '12px 18px',
            backgroundColor: 'var(--surface-band)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r-xs)',
            marginBottom: '18px',
            fontSize: '13.5px',
            color: 'var(--ink-2)',
          }}
        >
          <strong>Kế hoạch trước đó:</strong> {retainedPlanTitle}
        </div>
      )}

      <div className="vr-card" style={{ padding: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <span className={`badge ${meta.badgeClass}`}>{meta.badgeText}</span>
          <span style={{ fontSize: '12px', color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}>
            {envelope.request_id}
          </span>
        </div>

        <h2 style={{ fontSize: '22px', fontWeight: 600, marginBottom: '8px' }}>{meta.title}</h2>
        <p style={{ fontSize: '14.5px', color: 'var(--ink-2)', lineHeight: 1.6 }}>{meta.desc}</p>

        {countdown !== null && (
          <div
            style={{
              marginTop: '16px',
              padding: '12px 16px',
              borderRadius: 'var(--r-xs)',
              backgroundColor: 'var(--warn-bg)',
              border: '1px solid var(--warn-line)',
              fontSize: '13.5px',
              color: 'var(--warn-ink)',
            }}
          >
            {countdown > 0 ? (
              <span>
                Sẵn sàng gửi lại sau: <strong>{countdown} giây</strong>
              </span>
            ) : (
              <span>Đã hết thời gian chờ, bạn có thể bấm &ldquo;Thử lại ngay&rdquo;.</span>
            )}
          </div>
        )}

        <div style={{ marginTop: '24px', display: 'flex', gap: '12px', alignItems: 'center' }}>
          {meta.canRetry && onRetry && (
            <button
              type="button"
              className="btn-primary"
              onClick={onRetry}
              disabled={countdown !== null && countdown > 0}
            >
              Thử lại ngay
            </button>
          )}

          {onBackToForm && (
            <button type="button" className="btn-secondary" onClick={onBackToForm}>
              Quay lại biểu mẫu nhập
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
