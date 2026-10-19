import React, { useState } from 'react';
import { AmbiguitySuggestion } from '../types/plan';

interface DisambiguationModalProps {
  query: string;
  field: 'origin' | 'destination';
  suggestions: AmbiguitySuggestion[];
  onSelect: (suggestion: AmbiguitySuggestion) => void;
  onCancel: () => void;
}

export const DisambiguationModal: React.FC<DisambiguationModalProps> = ({
  query,
  field,
  suggestions,
  onSelect,
  onCancel,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const fieldLabel = field === 'origin' ? 'điểm xuất phát' : 'điểm đến du lịch';

  const handleConfirm = () => {
    if (selectedIdx === null) return;
    const chosen = suggestions[selectedIdx];
    if (chosen) {
      onSelect(chosen);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '540px' }}>
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span className="badge badge-unverified">Làm rõ địa danh · HTTP 422</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onCancel}
              style={{ fontSize: '1rem', padding: '2px 6px' }}
            >
              ✕
            </button>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-ink)', margin: '0 0 8px 0' }}>
            Làm rõ {fieldLabel} của bạn
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-ink-secondary)', margin: 0, lineHeight: 1.5 }}>
            Chúng tôi tìm thấy nhiều địa điểm phù hợp cho từ khóa <strong>&ldquo;{query}&rdquo;</strong>. Vui lòng bấm chọn đúng nơi bạn muốn đến:
          </p>
        </div>

        {/* Radio List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
          {suggestions.map((item, idx) => (
            <label
              key={`${item.query}-${item.province}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                border: `1.5px solid ${selectedIdx === idx ? 'var(--color-ink)' : 'var(--color-border)'}`,
                backgroundColor: selectedIdx === idx ? 'var(--color-paper-warm)' : 'var(--color-surface)',
                cursor: 'pointer',
                transition: 'all var(--duration-fast) var(--ease-out)',
              }}
            >
              <input
                type="radio"
                name="ambiguity_suggestion"
                checked={selectedIdx === idx}
                onChange={() => setSelectedIdx(idx)}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-primary, #0f172a)' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--color-ink)' }}>
                  {item.label || `${item.query}, ${item.province}`}
                </div>
                {item.province && (
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-ink-secondary)', marginTop: '2px' }}>
                    Tỉnh / Thành phố: <strong>{item.province}</strong>
                  </div>
                )}
              </div>
            </label>
          ))}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={selectedIdx === null}
          >
            Xác nhận chọn
          </button>
        </div>
      </div>
    </div>
  );
};
