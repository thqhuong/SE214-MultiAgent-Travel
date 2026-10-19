import React, { useEffect } from 'react';
import { PlanRequest } from '../types/plan';
import { TripInputForm } from './TripInputForm';

interface EditCriteriaDrawerProps {
  isOpen: boolean;
  currentRequest: PlanRequest;
  onClose: () => void;
  onSubmit: (updatedRequest: PlanRequest) => void;
  isLoading?: boolean;
}

export const EditCriteriaDrawer: React.FC<EditCriteriaDrawerProps> = ({
  isOpen,
  currentRequest,
  onClose,
  onSubmit,
  isLoading = false,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(3px)',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>

      <div
        style={{
          width: '100%',
          maxWidth: '680px',
          height: '100%',
          backgroundColor: 'var(--color-surface)',
          boxShadow: '-8px 0 32px rgba(0, 0, 0, 0.15)',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideInRight 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: '24px 28px',
            borderBottom: '1px solid var(--color-border)',
            position: 'sticky',
            top: 0,
            backgroundColor: 'var(--color-surface)',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span
              className="badge badge-unverified"
              style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}
            >
              BẢN NHÁP · CHƯA ÁP DỤNG
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
              style={{ fontSize: '1.25rem', padding: '2px 8px', color: 'var(--color-ink-secondary)' }}
              title="Đóng (Esc)"
            >
              ✕
            </button>
          </div>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-ink)', margin: '0 0 6px 0' }}>
            Sửa điều kiện chuyến đi
          </h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-ink-secondary)', margin: 0, lineHeight: 1.5 }}>
            Kết quả hiện tại đang giữ nguyên phía dưới. Bạn có thể thay đổi bất kỳ thông tin nào và bấm &ldquo;Tính toán lại&rdquo;.
          </p>
        </div>

        {/* Drawer Body */}
        <div style={{ padding: '24px 28px 48px 28px', flex: 1 }}>
          <TripInputForm
            initialValues={currentRequest}
            variant="drawer"
            onSubmit={(req) => {
              onSubmit(req);
            }}
            onCancel={onClose}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
};
