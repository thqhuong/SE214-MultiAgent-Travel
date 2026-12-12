import React, { useState, useEffect } from 'react';
import { ErrorEnvelope } from '../types/plan';

interface ErrorAlertViewProps {
  envelope: ErrorEnvelope;
  onRetry?: () => void;
  onDismiss?: () => void;
  retryAfterSeconds?: number;
}

export const ErrorAlertView: React.FC<ErrorAlertViewProps> = ({
  envelope,
  onRetry,
  onDismiss,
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
          badgeText: 'Hệ thống bận (429)',
          desc: 'Hệ thống đang xử lý nhiều yêu cầu cùng lúc (tối đa 2 lịch trình đồng thời). Vui lòng thử lại sau giây lát.',
          canRetry: true,
        };
      case 'PROVIDER_QUOTA_EXHAUSTED':
        return {
          badgeText: 'Hết hạn ngạch dịch vụ (503)',
          desc: 'Dịch vụ bản đồ bên ngoài (OpenRouteService Free tier) tạm thời đạt trần hạn mức quota trong ngày. Bạn có thể thử lại vào ngày mai hoặc liên hệ quản trị viên.',
          canRetry: false, // Per Thu An rule: Quota exhausted must NOT offer immediate retry
        };
      case 'PROVIDER_UNAVAILABLE':
        return {
          badgeText: 'Dịch vụ tạm ngưng (503)',
          desc: 'Nhà cung cấp dữ liệu bản đồ hoặc POI tạm thời không phản hồi. Vui lòng thử lại sau giây lát.',
          canRetry: true,
        };
      case 'RESOURCE_BUDGET_EXHAUSTED':
        return {
          badgeText: 'Hết tài nguyên sửa chữa (503)',
          desc: 'Đã hết hạn mức xử lý. Hãy kiểm tra lại điều kiện chuyến đi trước khi gửi lại.',
          canRetry: true,
        };
      case 'UPSTREAM_TIMEOUT':
      case 'PROVIDER_TIMEOUT':
      case 'REQUEST_DEADLINE_EXCEEDED':
        return {
          badgeText: 'Quá thời gian chờ (504)',
          desc: error.message || 'Quá thời gian xử lý. Bạn có thể thử lại để gửi một lượt xử lý mới.',
          canRetry: true,
        };
      case 'INVALID_INPUT':
      case 'OUTSIDE_VIETNAM':
      case 'LOCATION_AMBIGUOUS':
        return {
          badgeText: 'Dữ liệu không hợp lệ (422)',
          desc: error.message || 'Một số thông tin nhập vào chưa đúng định dạng hoặc điểm đến nằm ngoài lãnh thổ Việt Nam.',
          canRetry: false,
        };
      case 'INTERNAL_ERROR':
      default:
        return {
          badgeText: 'Lỗi máy chủ (500)',
          desc: error.message || 'Đã xảy ra lỗi máy chủ trong quá trình điều phối Multi-Agent. Vui lòng thử lại sau.',
          canRetry: true,
        };
    }
  };

  const meta = getErrorMeta();

  return (
    <section role="alert" className="replan-alert">
      <h2>{meta.badgeText}</h2>
      <strong>Tính toán lại không thành công. Kết quả trước đó vẫn được giữ nguyên đầy đủ bên dưới.</strong>
      <p>{meta.desc}</p>
      {countdown !== null && countdown > 0 && <p>Thời gian chờ thử lại: {countdown} giây</p>}
      <div>
        {meta.canRetry && error.retryable && onRetry && (
          <button type="button" className="btn btn-primary" onClick={onRetry}
            disabled={countdown !== null && countdown > 0}>Thử lại</button>
        )}
        {onDismiss && <button type="button" className="btn btn-secondary" onClick={onDismiss}>Đóng thông báo</button>}
      </div>
    </section>
  );
};
