import React, { useEffect } from 'react';
import { PlanRequest } from '../types/plan';
import { TripInputForm } from './TripInputForm';
import { X } from 'lucide-react';

interface EditCriteriaDrawerProps {
  isOpen: boolean;
  currentRequest: PlanRequest;
  onClose: () => void;
  onSubmit: (updatedRequest: PlanRequest) => void;
  isLoading?: boolean;
  showLivePriceHint?: boolean;
}

export const EditCriteriaDrawer: React.FC<EditCriteriaDrawerProps> = ({
  isOpen,
  currentRequest,
  onClose,
  onSubmit,
  isLoading = false,
  showLivePriceHint = false,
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
      className="modal-overlay modal-overlay--drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        {/* Drawer Header */}
        <div className="modal__head">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span className="chip chip--warn" style={{ textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: '11px' }}>
              BẢN NHÁP · CHƯA ÁP DỤNG
            </span>
            <button
              type="button"
              className="btn-ghost"
              onClick={onClose}
              style={{
                width: '36px',
                height: '36px',
                padding: 0,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
              }}
              title="Đóng (Esc)"
            >
              <X size={18} />
            </button>
          </div>

          <h2 style={{ margin: '4px 0 6px', fontSize: '20px', fontWeight: 700, color: 'var(--ink)' }}>
            Sửa điều kiện chuyến đi
          </h2>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
            Kết quả hiện tại đang giữ nguyên phía dưới. Bạn có thể thay đổi bất kỳ thông tin nào và bấm &ldquo;Tính toán lại&rdquo;.
          </p>
        </div>

        {/* Drawer Body */}
        <div className="modal__body">
          <TripInputForm
            initialValues={currentRequest}
            variant="drawer"
            onSubmit={(req) => {
              onSubmit(req);
            }}
            onCancel={onClose}
            isLoading={isLoading}
            showLivePriceHint={showLivePriceHint}
          />
        </div>
      </div>
    </div>
  );
};
