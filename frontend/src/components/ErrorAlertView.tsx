import React, { useState, useEffect } from 'react';
import { ErrorEnvelope } from '../types/plan';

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
          httpStatus: 429,
          badgeClass: 'badge-unverified',
          badgeText: 'Hệ thống bận (429)',
          title: 'Quá tải số lượt xử lý đồng thời',
          desc: 'Hệ thống đang xử lý nhiều yêu cầu cùng lúc (tối đa 2 plan đồng thời). Vui lòng thử lại sau giây lát.',
          canRetry: true,
        };
      case 'PROVIDER_QUOTA_EXHAUSTED':
        return {
          httpStatus: 503,
          badgeClass: 'badge-unverified',
          badgeText: 'Hết hạn ngạch dịch vụ (503)',
          title: 'Dịch vụ bản đồ đạt giới hạn trong ngày',
          desc: 'Dịch vụ bản đồ bên ngoài (OpenRouteService Free tier) tạm thời đạt trần hạn mức quota trong ngày. Bạn có thể thử lại vào ngày mai hoặc liên hệ quản trị viên.',
          canRetry: false, // Per Thu An rule: Quota exhausted must NOT offer immediate retry
        };
      case 'PROVIDER_UNAVAILABLE':
        return {
          httpStatus: 503,
          badgeClass: 'badge-unverified',
          badgeText: 'Dịch vụ tạm ngưng (503)',
          title: 'Dịch vụ dữ liệu gián đoạn',
          desc: 'Nhà cung cấp dữ liệu bản đồ hoặc POI tạm thời không phản hồi. Vui lòng thử lại sau giây lát.',
          canRetry: true,
        };
      case 'RESOURCE_BUDGET_EXHAUSTED':
        return {
          httpStatus: 503,
          badgeClass: 'badge-unverified',
          badgeText: 'Hết tài nguyên sửa chữa (503)',
          title: 'Yêu cầu phức tạp so với hạn mức xử lý',
          desc: 'Hệ thống đã thực hiện 2 vòng lặp sửa chữa nhưng chưa tìm được phương án thỏa mãn toàn bộ ràng buộc. Bạn có thể nới lỏng điều kiện (tăng ngân sách hoặc thời gian di chuyển) và thử lại.',
          canRetry: true,
        };
      case 'UPSTREAM_TIMEOUT':
      case 'PROVIDER_TIMEOUT':
      case 'REQUEST_DEADLINE_EXCEEDED':
        return {
          httpStatus: 504,
          badgeClass: 'badge-infeasible',
          badgeText: 'Quá thời gian chờ (504)',
          title: 'Quá thời hạn xử lý',
          desc: error.message || 'Quá thời gian xử lý. Bạn có thể thử lại để gửi một lượt xử lý mới.',
          canRetry: true,
        };
      case 'INVALID_INPUT':
      case 'OUTSIDE_VIETNAM':
      case 'LOCATION_AMBIGUOUS':
        return {
          httpStatus: 422,
          badgeClass: 'badge-infeasible',
          badgeText: 'Dữ liệu không hợp lệ (422)',
          title: 'Thông tin chuyến đi chưa hợp lệ',
          desc: error.message || 'Một số thông tin nhập vào chưa đúng định dạng hoặc điểm đến nằm ngoài lãnh thổ Việt Nam.',
          canRetry: false,
        };
      case 'INTERNAL_ERROR':
      default:
        return {
          httpStatus: 500,
          badgeClass: 'badge-infeasible',
          badgeText: `Lỗi máy chủ (${error.code || '500'})`,
          title: 'Đã xảy ra lỗi hệ thống ngoài dự kiến',
          desc: error.message || 'Đã xảy ra lỗi máy chủ trong quá trình điều phối Multi-Agent. Vui lòng thử lại sau.',
          canRetry: true,
        };
    }
  };

  const meta = getErrorMeta();

  // BANNER VARIANT (Used atop Result View when recalculation fails)
  if (variant === 'banner') {
    return (
      <div
        style={{
          backgroundColor: 'var(--color-infeasible-bg)',
          border: '1px solid var(--color-infeasible-border)',
          borderRadius: 'var(--radius-md)',
          padding: '16px 20px',
          marginBottom: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          color: 'var(--color-infeasible-ink)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className={`badge ${meta.badgeClass}`} style={{ fontSize: '0.75rem' }}>
              {meta.httpStatus} — {meta.badgeText}
            </span>
            <strong style={{ fontSize: '0.9375rem' }}>
              Tính toán lại không thành công. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới.
            </strong>
          </div>
          {onDismiss && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onDismiss}
              style={{ color: 'var(--color-infeasible-ink)', padding: '2px 8px' }}
            >
              ✕
            </button>
          )}
        </div>

        <p style={{ margin: 0, fontSize: '0.875rem', lineHeight: 1.5, opacity: 0.9 }}>
          {meta.desc}
        </p>

        {countdown !== null && countdown > 0 && (
          <div style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
            Thời gian chờ thử lại: {countdown} giây
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
          {meta.canRetry && onRetry && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onRetry}
              disabled={countdown !== null && countdown > 0}
            >
              Thử lại
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onDismiss}
            >
              Đóng thông báo
            </button>
          )}
        </div>
      </div>
    );
  }

  // PANEL VARIANT (Full Page Error View)
  return (
    <div style={{ maxWidth: '720px', margin: '40px auto', padding: '0 16px' }}>
      {retainedPlanTitle && (
        <div
          style={{
            padding: '12px 18px',
            backgroundColor: 'var(--color-paper-warm)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            marginBottom: '20px',
            fontSize: '0.875rem',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <strong>Kế hoạch trước đó:</strong> {retainedPlanTitle} (được bảo toàn trong bộ nhớ)
        </div>
      )}

      <div
        className="card"
        style={{
          padding: '36px',
          borderLeft: '4px solid var(--color-infeasible-border)',
          backgroundColor: 'var(--color-surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <span className={`badge ${meta.badgeClass}`} style={{ fontSize: '0.8125rem' }}>
            {meta.badgeText}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', fontFamily: 'var(--font-mono)' }}>
            Mã yêu cầu: {envelope.request_id}
          </span>
        </div>

        <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--color-ink)', margin: '0 0 10px 0' }}>
          {meta.title}
        </h2>
        <p style={{ fontSize: '0.9375rem', color: 'var(--color-ink-readable)', margin: 0, lineHeight: 1.6 }}>
          {meta.desc}
        </p>

        {/* Countdown notice for 429 */}
        {countdown !== null && (
          <div
            style={{
              marginTop: '16px',
              padding: '12px 16px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-unverified-bg)',
              border: '1px solid var(--color-unverified-border)',
              fontSize: '0.875rem',
              color: 'var(--color-unverified-ink)',
            }}
          >
            {countdown > 0 ? (
              <span>Sẵn sàng gửi lại sau: <strong>{countdown} giây</strong></span>
            ) : (
              <span>Đã hết thời gian chờ, bạn có thể bấm &ldquo;Thử lại&rdquo; ngay bây giờ.</span>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ marginTop: '28px', display: 'flex', gap: '12px', alignItems: 'center' }}>
          {meta.canRetry && onRetry && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRetry}
              disabled={countdown !== null && countdown > 0}
            >
              Thử lại ngay
            </button>
          )}

          {onBackToForm && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onBackToForm}
            >
              Quay lại biểu mẫu nhập
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
