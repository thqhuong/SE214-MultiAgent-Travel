import { CalendarDays, Car, Clock, CornerDownLeft, List, Map as MapIcon, MapPin, Wallet } from 'lucide-react';
import type { ItineraryDay } from '../types/plan';
import type { MapSelection } from './ItineraryMap2D';
import { dayTotals } from '../utils/activities';

type Mode = 'visual2d' | 'list';

interface Props {
  days: ItineraryDay[];
  activeDay: ItineraryDay;
  onDay: (day: number) => void;
  viewMode: Mode;
  onMode: (mode: Mode) => void;
  remaining: string;
  selection: MapSelection;
  onReturn: () => void;
  onBudget: () => void;
}

export function ItineraryNavigation({ days, activeDay, onDay, viewMode, onMode, remaining, selection, onReturn, onBudget }: Props) {
  const hasMap = viewMode === 'visual2d';
  const [travel] = dayTotals(activeDay);
  return (
    <div className="result-navigation">
      <div className="day-controls">
        <div className="days-switch" data-count={days.length} role="group" aria-label="Chọn ngày trong lịch trình">
          {days.map(day => (
            <button key={day.day_number} type="button" aria-pressed={activeDay.day_number === day.day_number}
              aria-label={'Ngày ' + day.day_number} className="day-tab" onClick={() => onDay(day.day_number)}>
              <CalendarDays size={17} aria-hidden="true" />
              <span><span className="day-prefix">Ngày </span>{day.day_number}</span>
            </button>
          ))}
        </div>
        <div className="result-view-switcher" role="tablist" aria-label="Chế độ hiển thị lịch trình"
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const tabs = event.currentTarget.querySelectorAll('button');
            const target = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : hasMap ? 1 : 0;
            tabs[target].focus();
            tabs[target].click();
          }}>
          <button
            type="button"
            role="tab" aria-label="Bản đồ 2D"
            aria-selected={viewMode === 'visual2d'}
            tabIndex={hasMap ? 0 : -1}
            data-testid="view-mode-visual2d"
            className={`result-view-tab ${viewMode === 'visual2d' ? 'is-active' : ''}`}
            onClick={() => onMode('visual2d')}
          >
            <MapIcon size={15} aria-hidden="true" />
            <span>Bản đồ 2D</span>
          </button>
          <button
            type="button"
            role="tab" aria-label="Danh sách"
            aria-selected={viewMode === 'list'}
            tabIndex={hasMap ? -1 : 0}
            data-testid="view-mode-list"
            onClick={() => onMode('list')}
            className={`result-view-tab ${viewMode === 'list' ? 'is-active' : ''}`}
          >
            <List size={15} aria-hidden="true" />
            <span>Danh sách</span>
          </button>
        </div>
      </div>
      <div className="day-glance">
        <div aria-live="polite" aria-atomic="true">
          <span><MapPin size={15} />{activeDay.stops.length} điểm</span>
          <span title="Di chuyển, gồm cả thời gian dự phòng"><Car size={15} /><span className="glance-label">Di chuyển </span>{travel.value}</span>
          <span title="Khoảng trống sau điểm dừng cuối cùng trong khung giờ đã chọn"><Clock size={15} />{remaining}</span>
        </div>
        <button type="button" onClick={onBudget} aria-label="Xem bảng chi phí"><Wallet size={16} /><span>Chi phí</span></button>
      </div>
      {selection && hasMap && (
        <button type="button" className="return-selection" onClick={onReturn}>
          <CornerDownLeft size={16} />
          {selection.kind === 'leg' ? 'Về chặng đang xem' : 'Về điểm đang xem'}
        </button>
      )}
    </div>
  );
}
