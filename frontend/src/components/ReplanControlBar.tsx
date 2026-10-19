import React, { useState } from 'react';
import { PlanRequest } from '../types/plan';

interface ReplanControlBarProps {
  currentRequest: PlanRequest;
  isRecalculating: boolean;
  replanError: string | null;
  onApplyReplan: (updatedRequest: PlanRequest) => void;
  onCancel: () => void;
}

export const ReplanControlBar: React.FC<ReplanControlBarProps> = ({
  currentRequest,
  isRecalculating,
  replanError,
  onApplyReplan,
  onCancel,
}) => {
  const [budgetVnd, setBudgetVnd] = useState<number>(currentRequest.budget_vnd);
  const [days, setDays] = useState<number>(currentRequest.days);
  const [travelers, setTravelers] = useState<number>(currentRequest.travelers);

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val) + 'đ';
  };

  const handleApply = () => {
    const updated: PlanRequest = {
      ...currentRequest,
      budget_vnd: budgetVnd,
      days,
      travelers,
    };
    onApplyReplan(updated);
  };

  return (
    <div style={{ marginBottom: '24px' }}>
      {/* If error occurred during recalculation while keeping previous plan */}
      {replanError && (
        <div
          style={{
            backgroundColor: 'var(--color-unverified-bg)',
            border: '1px solid var(--color-unverified-border)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 18px',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.875rem',
            color: 'var(--color-unverified-ink)',
          }}
        >
          <div>
            <strong>Lưu ý:</strong> {replanError}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCancel}
            style={{ color: 'var(--color-unverified-ink)', textDecoration: 'underline' }}
          >
            Đóng
          </button>
        </div>
      )}

      {/* Control Bar */}
      <div className="replan-bar">
        <div className="replan-bar-left">
          <span>Tinh chỉnh điều kiện:</span>
        </div>

        <div className="replan-inputs-row">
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
              style={{ width: '60px' }}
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
              style={{ width: '60px' }}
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
            {isRecalculating ? 'Đang tính toán lại...' : 'Cập nhật lịch trình'}
          </button>
        </div>
      </div>
    </div>
  );
};
