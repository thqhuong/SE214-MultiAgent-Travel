import { useId, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronRight, Clock, MapPin, Route, Users, Wallet } from 'lucide-react';
import { showcases } from '../fixtures/showcases';
import type { PlanRequest } from '../types/plan';
import { destinationImage, photos } from '../utils/tripPhotos';

type Preset = typeof showcases[number];

export function TripPresets({ selected, onApply }: {
  selected?: Preset;
  onApply: (request: PlanRequest) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <div className="trip-presets">
      <div className={'preset-choice' + (selected ? '' : ' preset-choice--initial')}>
        {selected && <span><Check size={17} />Đã điền theo mẫu {selected.tabLabel}</span>}
        <button ref={toggle} type="button" onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded} aria-controls={listId}>
          {!selected && <span className="preset-images" aria-hidden="true">
            {showcases.map(({ id }) => <img key={id} src={'/images/landing/' + photos[id].file + '-720.webp'} alt="" />)}
          </span>}
          {expanded ? 'Thu gọn' : selected ? 'Đổi mẫu' : 'Xem ' + showcases.length + ' lịch mẫu'} <ChevronDown size={16} />
        </button>
      </div>
      <div className="form-presets-bar" id={listId} role="group" aria-label="Gợi ý chuyến đi dài ngày"
        hidden={!!selected && !expanded}>
        {showcases.map(({ id, presetRequest: trip, tabLabel }) => (
          <button type="button" className="form-preset-btn" key={id}
            aria-current={selected?.id === id ? 'true' : undefined}
            onClick={() => {
              onApply(trip);
              setExpanded(false);
              requestAnimationFrame(() => toggle.current?.focus({ preventScroll: true }));
            }}>
            <img src={'/images/landing/' + photos[id].file + '-720.webp'} alt="" />
            <span><strong>{tabLabel}</strong>{trip.days} ngày · {trip.travelers} người · {money(trip.budget_vnd)}</span>
            {selected?.id === id ? <Check size={18} /> : <ArrowUpRight size={18} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function money(value: number) {
  return Number.isFinite(value) && value > 0 ? value.toLocaleString('vi-VN') + ' ₫' : 'Chưa nhập';
}

export type TripField = 'origin' | 'destination' | 'days' | 'travelers' | 'budgetVnd' | 'dayStart' | 'intercityDeparture' | 'tripType' | 'pace';

export function TripOverview({ trip, pace, onEdit }: {
  trip: PlanRequest;
  pace?: string;
  onEdit: (field: TripField) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const from = trip.origin.query || 'Điểm đi';
  const to = trip.destination.query || 'Điểm đến';
  const info = `${trip.days} ngày · ${trip.travelers} người`;
  const average = Math.floor(trip.budget_vnd / trip.travelers);
  const rows = [
    ['origin', 'Điểm đi', from, MapPin],
    ['destination', 'Điểm đến', to, MapPin],
    ['days', 'Thời lượng', trip.days + ' ngày', CalendarDays],
    ['travelers', 'Nhóm', trip.travelers + ' người', Users],
    ['tripType', 'Hành trình', trip.trip_type === 'round_trip' ? 'Khứ hồi' : 'Một chiều', Route],
    ['pace', 'Nhịp độ', pace, Route],
    ['intercityDeparture', 'Xuất phát ngày 1', trip.constraints.intercity_departure_time, Clock],
    ['dayStart', 'Khung giờ', trip.constraints.day_start + ' – ' + trip.constraints.day_end, Clock],
  ] as const;
  return (
    <aside className="trip-summary" aria-label="Tóm tắt chuyến đi">
      <button className="summary-toggle" type="button" aria-controls={panelId} aria-expanded={open}
        onClick={() => setOpen(!open)}>
        <img src={destinationImage(to)} alt="" />
        <span><strong>{to}</strong>{info} · {money(trip.budget_vnd)}</span>
        <ChevronDown size={18} />
      </button>
      <div id={panelId} className="summary-content">
        <div className="summary-cover">
          <img src={destinationImage(to)} alt="" />
          <div>
            <h2>{from} <ArrowRight size={20} /> {to}</h2>
            <p>{info}</p>
          </div>
        </div>
        <div className="summary-body">
          <h3>Tóm tắt chuyến đi</h3>
          {rows.map(([field, label, value, Icon]) => value && (
            <button key={field} type="button" onClick={() => onEdit(field)} className={'summary-row summary-' + field}>
              <Icon size={16} /><span>{label}</span><strong>{value}</strong><ChevronRight size={15} />
            </button>
          ))}
          <div className="summary-price">
            <button type="button" className="summary-row" onClick={() => onEdit('budgetVnd')}>
              <Wallet size={16} /><span>Ngân sách nhóm</span><strong>{money(trip.budget_vnd)}</strong><ChevronRight size={15} />
            </button>
            <div aria-live="polite" aria-atomic="true">
              <span>Bình quân mỗi người</span>
              <strong>{Number.isFinite(trip.budget_vnd) && trip.budget_vnd > 0 && trip.travelers > 0 ? average.toLocaleString('vi-VN') + ' ₫' : '—'}</strong>
            </div>
          </div>
          <p>Khoản nào chưa có giá sẽ được ghi riêng trong dự toán.</p>
        </div>
      </div>
    </aside>
  );
}
