import React, { useState } from 'react';
import { AmbiguitySuggestion } from '../types/plan';
import { ArrowRightIcon, CloseIcon, MapPinIcon } from './Icons';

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
    if (chosen) onSelect(chosen);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '520px' }}>
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span className="vr-tag">
              <MapPinIcon size={14} style={{ color: 'var(--primary)' }} />
              <span>Xác nhận địa danh</span>
            </span>
            <button
              type="button"
              className="btn-ghost"
              onClick={onCancel}
              aria-label="Đóng"
              style={{ width: '34px', height: '34px', padding: 0 }}
            >
              <CloseIcon size={17} />
            </button>
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 600, marginBottom: '6px' }}>
            Làm rõ {fieldLabel} của bạn
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
            Tìm thấy nhiều địa phương trùng tên cho từ khóa <strong>&ldquo;{query}&rdquo;</strong>. Hãy chọn đúng nơi bạn muốn đến:
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '22px' }}>
          {suggestions.map((item, idx) => (
            <label
              key={`${item.query}-${item.province}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: 'var(--r-xs)',
                border: `1.5px solid ${selectedIdx === idx ? 'var(--primary)' : 'var(--line)'}`,
                backgroundColor: selectedIdx === idx ? 'var(--primary-tint)' : 'var(--surface)',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="ambiguity_suggestion"
                checked={selectedIdx === idx}
                onChange={() => setSelectedIdx(idx)}
                style={{ width: '17px', height: '17px', accentColor: 'var(--primary)' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--ink)' }}>
                  {item.label || `${item.query}, ${item.province}`}
                </div>
                {item.province && (
                  <div style={{ fontSize: '12.5px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                    Tỉnh / Thành phố: <strong>{item.province}</strong>
                  </div>
                )}
              </div>
            </label>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="btn-secondary btn-sm" onClick={onCancel}>
            Hủy
          </button>
          <button type="button" className="btn-primary btn-sm" onClick={handleConfirm} disabled={selectedIdx === null}>
            <span>Xác nhận chọn</span>
            <ArrowRightIcon size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
