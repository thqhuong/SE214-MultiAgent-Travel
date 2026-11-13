import React, { useState, useEffect } from 'react';
import { PlanRequest } from '../types/plan';
import { validatePlanRequest } from '../validation/planRequest';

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
            backgroundColor: 'var(--color-infeasible-bg)',
            border: '1px solid var(--color-infeasible-border)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: '10px',
            fontSize: '0.8125rem',
            color: 'var(--color-infeasible-ink)',
          }}
        >
          {validationError}
        </div>
      )}

      {/* Control Bar */}
      <div className="replan-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div className="replan-bar-left">
          <span>Tinh chỉnh nhanh:</span>
        </div>

        <div className="replan-inputs-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div className="replan-input-group">
            <label>Ngân sách:</label>
            <input
              type="number"
              step={500000}
              className="replan-mini-input"
              style={{ width: '130px' }}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(parseInt(e.target.value) || 0)}
              disabled={isRecalculating}
            />
          </div>

          <div className="replan-input-group">
            <label>Số ngày:</label>
            <input
              type="number"
              min={1}
              max={5}
              className="replan-mini-input"
              style={{ width: '56px' }}
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value) || 1)}
              disabled={isRecalculating}
            />
          </div>

          <div className="replan-input-group">
            <label>Số người:</label>
            <input
              type="number"
              min={1}
              max={10}
              className="replan-mini-input"
              style={{ width: '56px' }}
              value={travelers}
              onChange={(e) => setTravelers(parseInt(e.target.value) || 1)}
              disabled={isRecalculating}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleApply}
            disabled={isRecalculating}
          >
            {isRecalculating ? 'Đang tính toán...' : 'Áp dụng nhanh'}
          </button>

          {onOpenDrawer && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenDrawer}
              disabled={isRecalculating}
            >
              Sửa toàn bộ điều kiện &rarr;
            </button>
          )}
          {isRecalculating && onCancelReplan && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCancelReplan}>
              Hủy tính toán
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
