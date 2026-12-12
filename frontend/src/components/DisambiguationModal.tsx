import { TripDialog } from './TripDialog';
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
    <TripDialog title={'Làm rõ ' + fieldLabel} onCancel={onCancel}>
      <p>Có nhiều địa điểm phù hợp với “{query}”. Hãy chọn đúng tỉnh, thành trước khi tiếp tục.</p>
      {suggestions.map((item, idx) => (
        <label key={idx}>
          <input type="radio" name="place" checked={selectedIdx === idx} onChange={() => setSelectedIdx(idx)}/>
          {item.label || [item.query, item.province].filter(Boolean).join(', ')}
        </label>
      ))}
      <div className="form-submit">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Hủy</button>
        <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={selectedIdx === null}>Xác nhận chọn</button>
      </div>
    </TripDialog>
  );
};
