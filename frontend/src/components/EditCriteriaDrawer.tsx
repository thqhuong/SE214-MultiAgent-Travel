import React, { useEffect } from 'react';
import { PlanRequest } from '../types/plan';
import { TripInputForm } from './TripInputForm';
import { CloseIcon } from './Icons';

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
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-overlay modal-overlay--drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="modal__head">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span className="vr-tag">Bản nháp điều chỉnh</span>
            <button
              type="button"
              className="btn-ghost"
              onClick={onClose}
              style={{ width: '34px', height: '34px', padding: 0 }}
              title="Đóng (Esc)"
              aria-label="Đóng cửa sổ chỉnh sửa"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 600 }}>Sửa điều kiện chuyến đi</h2>
          <p style={{ marginTop: '4px', fontSize: '13.5px', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
            Kết quả hiện tại được giữ nguyên phía dưới. Thay đổi các tiêu chí bên dưới và bấm &ldquo;Tính toán lại&rdquo;.
          </p>
        </div>

        <div className="modal__body">
          <TripInputForm
            initialValues={currentRequest}
            variant="drawer"
            onSubmit={onSubmit}
            onCancel={onClose}
            isLoading={isLoading}
          />
        </div>
      </div>
    </div>
  );
};
