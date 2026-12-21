import React, { useState, useEffect } from 'react';
import { PlanRequest } from '../types/plan';
import { validatePlanRequest } from '../validation/planRequest';
import { sanitizeIntegerInput, parseIntegerInput } from '../utils/numberInput';
import { Wallet, CalendarDays, Users, PencilLine } from 'lucide-react';

interface ReplanControlBarProps {
  currentRequest: PlanRequest;
  retrySeconds: number;
  isRecalculating: boolean;
  onApplyReplan: (updatedRequest: PlanRequest) => void;
  onOpenDrawer?: () => void;
  onCancelReplan?: () => void;
}

export const ReplanControlBar: React.FC<ReplanControlBarProps> = ({
  currentRequest,
  retrySeconds,
  isRecalculating,
  onApplyReplan,
  onOpenDrawer,
  onCancelReplan,
}) => {
  const [budgetVnd, setBudgetVnd] = useState<string>(String(currentRequest.budget_vnd));
  const [days, setDays] = useState<string>(String(currentRequest.days));
  const [travelers, setTravelers] = useState<string>(String(currentRequest.travelers));
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setBudgetVnd(String(currentRequest.budget_vnd));
    setDays(String(currentRequest.days));
    setTravelers(String(currentRequest.travelers));
    setValidationError(null);
  }, [currentRequest]);

  const handleApply = () => {
    const updated: PlanRequest = {
      ...currentRequest,
      budget_vnd: parseIntegerInput(budgetVnd),
      days: parseIntegerInput(days),
      travelers: parseIntegerInput(travelers),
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
        <div role="alert"
          style={{
            backgroundColor: 'var(--color-infeasible-bg)',
            border: '1px solid var(--color-infeasible-border)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 16px',
            marginBottom: '10px',
            fontSize: '0.8125rem',
            color: 'var(--color-infeasible-ink)',
          }}
        >
          {validationError}
        </div>
      )}

      {/* Quick Refinement Bar */}
      <div className="quickbar">
        <span role="status" className="quickbar__title">{isRecalculating ? 'Đang tính lại…' : retrySeconds ? 'Thử lại sau ' + retrySeconds + ' giây' : 'Tinh chỉnh nhanh'}</span>

        {onOpenDrawer && (
          <button
            type="button"
            className="edit-all"
            onClick={onOpenDrawer}
            disabled={isRecalculating || retrySeconds > 0}
          >
            <PencilLine size={15} />Sửa toàn bộ điều kiện
          </button>
        )}
        <div className="quickbar__fields">
          <label className="field-inline">
            <Wallet size={16} />
            <span>Ngân sách</span>
            <input
              type="number"
              step={500000}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(sanitizeIntegerInput(e.target.value))}
              disabled={isRecalculating || retrySeconds > 0}
            />
            <span style={{ fontWeight: 600, color: 'var(--ink-muted)' }}>₫</span>
          </label>

          <label className="field-inline field-inline--small">
            <CalendarDays size={16} />
            <span>Số ngày</span>
            <input
              type="number"
              min={1}
              max={5}
              value={days}
              onChange={(e) => setDays(sanitizeIntegerInput(e.target.value))}
              disabled={isRecalculating || retrySeconds > 0}
            />
          </label>

          <label className="field-inline field-inline--small">
            <Users size={16} />
            <span>Số người</span>
            <input
              type="number"
              min={1}
              max={10}
              value={travelers}
              onChange={(e) => setTravelers(sanitizeIntegerInput(e.target.value))}
              disabled={isRecalculating || retrySeconds > 0}
            />
          </label>

          <button
            type="button"
            className="btn-primary"
            onClick={handleApply}
            disabled={isRecalculating || retrySeconds > 0}
          >
            {isRecalculating ? 'Đang tính toán...' : 'Áp dụng nhanh'}
          </button>

          {isRecalculating && onCancelReplan && (
            <button type="button" className="btn-secondary" onClick={onCancelReplan}>
              Hủy tính toán
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
