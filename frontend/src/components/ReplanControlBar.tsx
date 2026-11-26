import React, { useState, useEffect } from 'react';
import { PlanRequest } from '../types/plan';
import { validatePlanRequest } from '../validation/planRequest';
import { CalendarIcon, SlidersIcon, UsersIcon, WalletIcon } from './Icons';

interface ReplanControlBarProps {
  currentRequest: PlanRequest;
  isRecalculating: boolean;
  onApplyReplan: (updatedRequest: PlanRequest) => void;
  onOpenDrawer?: () => void;
  onCancelReplan?: () => void;
}

export const ReplanControlBar: React.FC<ReplanControlBarProps> = ({
  currentRequest,
  isRecalculating,
  onApplyReplan,
  onOpenDrawer,
  onCancelReplan,
}) => {
  const [budgetVnd, setBudgetVnd] = useState<number>(currentRequest.budget_vnd);
  const [days, setDays] = useState<number>(currentRequest.days);
  const [travelers, setTravelers] = useState<number>(currentRequest.travelers);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setBudgetVnd(currentRequest.budget_vnd);
    setDays(currentRequest.days);
    setTravelers(currentRequest.travelers);
    setValidationError(null);
  }, [currentRequest]);

  const handleApply = () => {
    const updated: PlanRequest = {
      ...currentRequest,
      budget_vnd: budgetVnd,
      days,
      travelers,
    };

    const val = validatePlanRequest(updated);
    if (!val.isValid) {
      const firstErr = Object.values(val.errors)[0];
      setValidationError(firstErr || 'Thông số chưa hợp lệ.');
      return;
    }

    setValidationError(null);
    onApplyReplan(updated);
  };

  return (
    <div style={{ marginBottom: '20px' }}>
      {validationError && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            border: '1px solid var(--danger-line)',
            borderRadius: 'var(--r-xs)',
            padding: '10px 16px',
            marginBottom: '10px',
            fontSize: '13px',
            color: 'var(--danger-ink)',
          }}
        >
          {validationError}
        </div>
      )}

      <div className="quickbar">
        <span className="quickbar__title">Tinh chỉnh nhanh</span>

        <div className="quickbar__fields">
          <label className="field-inline">
            <WalletIcon size={15} />
            <span>Ngân sách:</span>
            <input
              type="number"
              step={500000}
              style={{ width: '106px' }}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(parseInt(e.target.value, 10) || 0)}
              disabled={isRecalculating}
            />
            <span style={{ fontWeight: 600, color: 'var(--ink-muted)' }}>₫</span>
          </label>

          <label className="field-inline">
            <CalendarIcon size={15} />
            <span>Số ngày:</span>
            <input
              type="number"
              min={1}
              max={5}
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value, 10) || 1)}
              disabled={isRecalculating}
            />
          </label>

          <label className="field-inline">
            <UsersIcon size={15} />
            <span>Số người:</span>
            <input
              type="number"
              min={1}
              max={10}
              value={travelers}
              onChange={(e) => setTravelers(parseInt(e.target.value, 10) || 1)}
              disabled={isRecalculating}
            />
          </label>

          <button type="button" className="btn-primary btn-sm" onClick={handleApply} disabled={isRecalculating}>
            {isRecalculating ? 'Đang tính toán...' : 'Áp dụng nhanh'}
          </button>

          {onOpenDrawer && (
            <button type="button" className="btn-secondary btn-sm" onClick={onOpenDrawer} disabled={isRecalculating}>
              <SlidersIcon size={14} />
              <span>Sửa toàn bộ điều kiện</span>
            </button>
          )}

          {isRecalculating && onCancelReplan && (
            <button type="button" className="btn-secondary btn-sm" onClick={onCancelReplan}>
              Hủy tính toán
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
