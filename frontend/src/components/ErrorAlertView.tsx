import React, { useState, useEffect } from 'react';
import { ErrorEnvelope } from '../types/plan';

interface ErrorAlertViewProps {
  envelope: ErrorEnvelope;
  onRetry?: () => void;
  onBackToForm?: () => void;
  retainedPlanTitle?: string | null;
}

export const ErrorAlertView: React.FC<ErrorAlertViewProps> = ({
  envelope,
  onRetry,
  onBackToForm,
  retainedPlanTitle,
}) => {
  const error = envelope.error;

  const [countdown, setCountdown] = useState<number | null>(() => {
    if (error.code === 'REQUEST_LIMIT_REACHED') {
      const details = error.details as { retry_after_seconds?: number } | undefined;
      return details?.retry_after_seconds ?? 30;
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

  const getErrorStyle = () => {
    switch (error.code) {
      case 'PROVIDER_QUOTA_EXHAUSTED':
        return {
          badgeClass: 'badge-unverified',
          badgeText: 'Hết hạn ngạch dịch vụ (503)',
        };
      case 'REQUEST_LIMIT_REACHED':
        return {
          badgeClass: 'badge-unverified',
          badgeText: 'Hệ thống bận (429)',
        };
      case 'REQUEST_DEADLINE_EXCEEDED':
        return {
          badgeClass: 'badge-infeasible',
          badgeText: 'Quá thời gian xử lý (504)',
        };
      case 'INVALID_INPUT':
        return {
          badgeClass: 'badge-infeasible',
          badgeText: 'Dữ liệu không hợp lệ (422)',
        };
      default:
        return {
          badgeClass: 'badge-infeasible',
          badgeText: `Lỗi hệ thống (${error.code})`,
        };
    }
  };

  const style = getErrorStyle();
  const validationErrors =
    error.code === 'INVALID_INPUT' && Array.isArray((error.details as any)?.validation_errors)
      ? ((error.details as any).validation_errors as Array<{ loc: string[]; msg: string; type: string }>)
      : null;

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
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.875rem',
            color: 'var(--color-ink-secondary)',
          }}
        >
          <span>
            <strong>Kế hoạch trước đó vẫn được lưu giữ:</strong> {retainedPlanTitle}
          </span>
          <span className="badge badge-neutral" style={{ fontSize: '0.75rem' }}>
            Không mất dữ liệu
          </span>
        </div>
      )}

      <div
        className="card"
        style={{
          border: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-surface)',
          padding: '36px',
          borderRadius: 'var(--radius-lg)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '20px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span className={`badge ${style.badgeClass}`}>{style.badgeText}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', fontFamily: 'var(--font-mono)' }}>
                Mã: {error.code}
              </span>
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-ink)', margin: '0 0 8px 0' }}>
              {error.message}
            </h2>
            <p style={{ fontSize: '0.9375rem', color: 'var(--color-ink-readable)', margin: 0, lineHeight: 1.6 }}>
              {error.code === 'PROVIDER_QUOTA_EXHAUSTED' && (
                <>
                  Hạn ngạch dịch vụ OpenRouteService hoặc Google Gemini miễn phí trong ngày đã chạm trần. Hệ thống tuân
                  thủ nguyên tắc không tự sinh dữ liệu giả mạo khi nguồn API chính thống không phản hồi.
                </>
              )}
              {error.code === 'REQUEST_LIMIT_REACHED' && (
                <>
                  Hệ thống đang phục vụ tối đa giới hạn 2 lịch trình đồng thời để đảm bảo độ tin cậy và kiểm định chất
                  lượng tính toán. Vui lòng thử lại sau ít giây.
                </>
              )}
              {error.code === 'REQUEST_DEADLINE_EXCEEDED' && (
                <>
                  Thời gian tổng hợp lịch trình và kiểm định các ràng buộc di chuyển vượt quá thời gian chờ (90 giây).
                  Bạn có thể bấm &quot;Thử lại&quot; để gửi lại lượt xử lý mới.
                </>
              )}
              {error.code === 'INVALID_INPUT' && (
                <>Một số thông tin nhập vào chưa thỏa mãn ràng buộc nghiệp vụ. Vui lòng kiểm tra danh sách chi tiết dưới đây.</>
              )}
            </p>
          </div>
        </div>

        {/* Validation Errors List if any */}
        {validationErrors && validationErrors.length > 0 && (
          <div
            style={{
              margin: '20px 0',
              padding: '16px 20px',
              backgroundColor: 'var(--color-paper-warm)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-infeasible-ink)', marginBottom: '8px' }}>
              Chi tiết lỗi xác thực dữ liệu:
            </div>
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.875rem', color: 'var(--color-ink-readable)' }}>
              {validationErrors.map((err, idx) => (
                <li key={idx} style={{ marginBottom: '6px' }}>
                  <code style={{ color: 'var(--color-ink)', fontWeight: 600 }}>{err.loc.join('.')}</code>:{' '}
                  {err.msg}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Countdown for 429 */}
        {error.code === 'REQUEST_LIMIT_REACHED' && countdown !== null && (
          <div
            style={{
              margin: '20px 0',
              padding: '12px 18px',
              backgroundColor: 'var(--color-unverified-bg)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-unverified-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: '0.875rem', color: 'var(--color-unverified-ink)' }}>
              {countdown > 0 ? (
                <span>
                  Sẵn sàng gửi lại sau: <strong>{countdown} giây</strong>
                </span>
              ) : (
                <span style={{ color: 'var(--color-feasible-ink)', fontWeight: 600 }}>
                  Đã hết thời gian chờ, bạn có thể bấm &quot;Thử lại&quot; ngay bây giờ.
                </span>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', marginTop: '28px' }}>
          {onBackToForm && (
            <button type="button" className="btn btn-secondary" onClick={onBackToForm}>
              &larr; Quay lại chỉnh sửa
            </button>
          )}

          {onRetry && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRetry}
              disabled={error.code === 'REQUEST_LIMIT_REACHED' && countdown !== null && countdown > 0}
            >
              Thử lại ngay
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
