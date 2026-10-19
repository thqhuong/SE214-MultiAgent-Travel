import React from 'react';

export interface PlaceCandidate {
  place_id: string;
  name: string;
  province: string;
  description?: string;
  coordinates?: [number, number];
}

interface DisambiguationModalProps {
  query: string;
  field: 'origin' | 'destination';
  candidates: PlaceCandidate[];
  onSelect: (candidate: PlaceCandidate) => void;
  onCancel: () => void;
}

export const DisambiguationModal: React.FC<DisambiguationModalProps> = ({
  query,
  field,
  candidates,
  onSelect,
  onCancel,
}) => {
  const fieldLabel = field === 'origin' ? 'Điểm xuất phát' : 'Điểm đến du lịch';

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span className="badge badge-unverified">Cần làm rõ địa danh (HTTP 422)</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onCancel}
              style={{ fontSize: '1rem', padding: '2px 6px' }}
            >
              ✕
            </button>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-ink)', margin: '0 0 6px 0' }}>
            Xác định chính xác {fieldLabel}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-ink-secondary)', margin: 0 }}>
            Từ khóa <strong>&ldquo;{query}&rdquo;</strong> có nhiều đơn vị hành chính phù hợp. Vui lòng chọn địa điểm chuẩn xác để hệ thống tính toán tuyến đường.
          </p>
        </div>

        {/* Candidate Cards List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
          {candidates.map((cand) => (
            <div
              key={cand.place_id}
              onClick={() => onSelect(cand)}
              style={{
                padding: '14px 18px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-surface)',
                cursor: 'pointer',
                transition: 'all var(--duration-fast) var(--ease-out)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-ink)';
                e.currentTarget.style.backgroundColor = 'var(--color-paper-warm)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border)';
                e.currentTarget.style.backgroundColor = 'var(--color-surface)';
              }}
            >
              <div>
                <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--color-ink)' }}>
                  {cand.name}
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-ink-secondary)', marginTop: '2px' }}>
                  {cand.province} &middot; {cand.description || 'Việt Nam'}
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm">
                Chọn
              </button>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Hủy bỏ
          </button>
        </div>
      </div>
    </div>
  );
};
