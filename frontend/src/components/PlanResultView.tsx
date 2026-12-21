import {
  buildDayMapTimeline,
  clockToMinutes,
  isBicycleCustomLabel,
  minutesToClock,
  type ClockProjectedStop,
  type ClockProjectedLeg,
} from '../utils/itineraryClock';
import { activityLabel, dayTotals, formatDuration } from '../utils/activities';
import React, { useMemo, useState } from 'react';
import { PlanResponse, PlanRequest, Stop, ItineraryDay, Leg, MoneyRange } from '../types/plan';
import { BudgetLedger } from './BudgetLedger';
import { ItineraryNavigation } from './ItineraryNavigation';
import { ResultDetails } from './ResultDetails';
import { budgetOverview, formatVnd, formatRange, validRange } from '../utils/tripBudget';
import { ItineraryMap2D, type MapSelection } from './ItineraryMap2D';
import {
  Clock,
  Bike,
  Car,
  Bus,
  TrainFront,
  Plane,
  Footprints,
  Compass,
  Navigation,
  CalendarDays,
  ChevronDown,
  Landmark,
  Utensils,
  Armchair,
  BookOpen,
  ArrowDownRight,
  TriangleAlert,
  Check,
  Sparkles,
} from 'lucide-react';

type PricedStop = Stop & {
  estimated_cost_per_person_vnd?: MoneyRange | null;
  estimated_cost_group_vnd?: MoneyRange | null;
  cost_note?: string | null;
};

const MODE_LABELS_VI: Record<string, string> = {
  car: 'Ô tô',
  motorbike: 'Xe máy',
  coach: 'Xe khách',
  train: 'Tàu hỏa',
  flight: 'Máy bay',
  walk: 'Đi bộ',
  other: 'Phương tiện khác',
};

const PLACE_DISPLAY_VI: Record<string, string> = {
  hanoi: 'Hà Nội',
  'ho chi minh city': 'TP. Hồ Chí Minh',
  'ho chi minh': 'TP. Hồ Chí Minh',
  'ninh binh': 'Ninh Bình',
  'da nang': 'Đà Nẵng',
  'hoi an': 'Hội An',
  'can tho': 'Cần Thơ',
  hue: 'Huế',
  'da lat': 'Đà Lạt',
  'nha trang': 'Nha Trang',
  'ha long': 'Hạ Long',
  'sa pa': 'Sa Pa',
  sapa: 'Sa Pa',
  'phu quoc': 'Phú Quốc',
  'vung tau': 'Vũng Tàu',
  'quy nhon': 'Quy Nhơn',
  'quang ngai': 'Quảng Ngãi',
  'hai phong': 'Hải Phòng',
  'hoa binh': 'Hòa Bình',
  'bac lieu': 'Bạc Liêu',
};

function viPlaceName(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return PLACE_DISPLAY_VI[key] ?? raw;
}

function formatModeVi(mode: string, customLabel?: string | null): string {
  if (mode === 'other' && customLabel) return customLabel;
  return MODE_LABELS_VI[mode] ?? mode;
}

function boardingVerbVi(mode: string): string {
  switch (mode) {
    case 'flight':
      return 'cất cánh';
    case 'coach':
      return 'xe chạy';
    case 'train':
      return 'tàu chạy';
    default:
      return 'khởi hành';
  }
}

function renderModeIcon(mode: string, customLabel?: string | null) {
  switch (mode) {
    case 'motorbike':
      return <Bike size={16} />;
    case 'coach':
      return <Bus size={16} />;
    case 'train':
      return <TrainFront size={16} />;
    case 'flight':
      return <Plane size={16} />;
    case 'walk':
      return <Footprints size={16} />;
    case 'other':
      return isBicycleCustomLabel(customLabel) ? <Bike size={16} /> : <Compass size={16} />;
    default:
      return <Car size={16} />;
  }
}

function getDayTitle(
  dayNumber: number,
  totalDays: number,
  tripType: string,
  originName: string,
  destName: string,
  theme?: string
): string {
  if (theme) return theme;
  const samePlace = originName.trim().toLowerCase() === destName.trim().toLowerCase();
  if (totalDays <= 1) {
    return samePlace ? `Khám phá ${destName}` : `Di chuyển & khám phá ${destName}`;
  }
  if (dayNumber === 1) {
    return samePlace ? `Khởi hành & tham quan ${destName}` : `Khởi hành đến ${destName}`;
  }
  if (dayNumber === totalDays) {
    return tripType === 'round_trip'
      ? `Tham quan ${destName} & trở về ${originName}`
      : `Tham quan & kết thúc tại ${destName}`;
  }
  return `Khám phá trọng tâm ${destName}`;
}

function formatProjectedClock(total: number | null): string | null {
  if (total === null || total < 0) return null;
  return minutesToClock(total);
}

function haversineKm(c1: [number, number], c2: [number, number]): number {
  const rad = Math.PI / 180;
  const dLon = (c2[0] - c1[0]) * rad;
  const dLat = (c2[1] - c1[1]) * rad;
  const lat1 = c1[1] * rad;
  const lat2 = c2[1] * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

function formatRefDurationVi(lowerMin: number, upperMin: number): string {
  const fmt = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} phút`;
    if (m === 0) return `${h}g`;
    return `${h}g${String(m).padStart(2, '0')}`;
  };
  return lowerMin === upperMin ? fmt(lowerMin) : `${fmt(lowerMin)}–${fmt(upperMin)}`;
}

function computeProjectedDayTimeline(
  day: ItineraryDay | undefined,
  plan: PlanResponse,
  request: PlanRequest
): {
  stopClocks: Record<string, ClockProjectedStop>;
  legClocks: Record<string, ClockProjectedLeg>;
} {
  const stopClocks: Record<string, ClockProjectedStop> = {};
  const legClocks: Record<string, ClockProjectedLeg> = {};
  if (!day || !day.stops?.length) return { stopClocks, legClocks };

  const isLive = plan.data_mode === 'live';
  const origCoords = plan.resolved_locations?.origin?.coordinates;
  const destCoords = plan.resolved_locations?.destination?.coordinates;
  const roadExp = plan.explanations?.find((e) => e.explanation_id === 'E-ROAD-REF')?.text;
  const roadKmMatch = roadExp?.match(/khoảng\s+(\d+)\s*km/i);
  const roadDurMatch = roadExp?.match(/(\d+)\s*[–-]\s*(\d+)\s*phút/i);
  const parsedRoadKm = roadKmMatch ? Number(roadKmMatch[1]) : null;
  const parsedRoadLowerMin = roadDurMatch ? Number(roadDurMatch[1]) : null;
  const parsedRoadUpperMin = roadDurMatch ? Number(roadDurMatch[2]) : null;
  const straightKm = origCoords && destCoords ? haversineKm(origCoords, destCoords) : null;
  const estKm =
    parsedRoadKm ?? (straightKm !== null ? Math.max(1, Math.round(straightKm * 1.25)) : null);

  let clock = clockToMinutes(day.stops[0].arrival_time) ?? clockToMinutes(request.constraints.day_start);
  let usingEstimated = false;

  const legByFrom = new Map<string, Leg>();
  for (const l of day.legs || []) {
    legByFrom.set(l.from_stop_id, l);
  }

  for (let i = 0; i < day.stops.length; i++) {
    const stop = day.stops[i];
    if (stop.arrival_time && stop.departure_time) {
      const arrMin = clockToMinutes(stop.arrival_time);
      const depMin = clockToMinutes(stop.departure_time);
      clock = depMin;
      usingEstimated = false;
      stopClocks[stop.stop_id] = {
        arrival: stop.arrival_time,
        departure: stop.departure_time,
        arrivalMin: arrMin,
        departureMin: depMin,
        estimated: false,
      };
    } else if (clock !== null && (isLive || clock >= 24 * 60)) {
      if (clock < 24 * 60) usingEstimated = true;
      const arrMin = clock;
      const depMin = clock + (stop.visit_minutes || 0);
      clock = depMin;
      stopClocks[stop.stop_id] = {
        arrival: formatProjectedClock(arrMin),
        departure: formatProjectedClock(depMin),
        arrivalMin: arrMin,
        departureMin: depMin,
        estimated: usingEstimated,
      };
    } else {
      stopClocks[stop.stop_id] = {
        arrival: stop.arrival_time,
        departure: stop.departure_time,
        arrivalMin: clockToMinutes(stop.arrival_time),
        departureMin: clockToMinutes(stop.departure_time),
        estimated: false,
      };
    }

    const leg = legByFrom.get(stop.stop_id);
    if (!leg) continue;

    if (leg.departure_time && leg.arrival_time && leg.duration_minutes_range) {
      const depMin = clockToMinutes(leg.departure_time);
      const arrMin = clockToMinutes(leg.arrival_time);
      legClocks[leg.leg_id] = {
        departure: leg.departure_time,
        arrival: leg.arrival_time,
        departureMin: depMin,
        arrivalMin: arrMin,
        estimated: false,
        refMinutesRange: null,
        estKm: leg.distance_meters != null ? Math.round(leg.distance_meters / 1000) : null,
      };
      clock = arrMin;
      usingEstimated = false;
    } else if (
      leg.duration_minutes_range &&
      clock !== null &&
      (isLive || clock + leg.duration_minutes_range.upper + leg.buffer_minutes >= 24 * 60)
    ) {
      const depMin = clock;
      const step = leg.duration_minutes_range.upper + leg.buffer_minutes;
      const arrMin = clock + step;
      clock = arrMin;
      legClocks[leg.leg_id] = {
        departure: formatProjectedClock(depMin),
        arrival: formatProjectedClock(arrMin),
        departureMin: depMin,
        arrivalMin: arrMin,
        estimated: usingEstimated,
        refMinutesRange: null,
        estKm: leg.distance_meters != null ? Math.round(leg.distance_meters / 1000) : null,
      };
    } else if (isLive && clock !== null && leg.scope === 'intercity' && estKm !== null) {
      if (leg.mode === 'other') {
        clock = null;
        legClocks[leg.leg_id] = {
          departure: leg.departure_time,
          arrival: null,
          departureMin: clockToMinutes(leg.departure_time),
          arrivalMin: null,
          estimated: false,
          refMinutesRange: null,
          estKm,
        };
        continue;
      }
      usingEstimated = true;
      const depMin = clock;
      const nextStop = day.stops[i + 1];
      const flightAirKm =
        leg.mode === 'flight'
          ? stop.coordinates && nextStop?.coordinates
            ? Math.max(1, Math.round(haversineKm(stop.coordinates, nextStop.coordinates)))
            : straightKm !== null
            ? Math.max(1, Math.round(straightKm))
            : estKm
          : null;
      let boarding = 0;
      let low = 45;
      let high = 65;
      let egress = 0;
      if (leg.mode === 'coach') {
        boarding = 25;
        low =
          parsedRoadLowerMin !== null
            ? parsedRoadLowerMin + 15
            : Math.max(25, Math.round(estKm * 1.1));
        high =
          parsedRoadUpperMin !== null
            ? parsedRoadUpperMin + 35
            : Math.max(low + 15, Math.round(estKm * 1.35));
        egress = 5;
      } else if (leg.mode === 'train') {
        boarding = 30;
        low = Math.max(60, Math.round((estKm / 52) * 60));
        high = Math.max(low + 20, Math.round((estKm / 42) * 60));
        egress = 10;
      } else if (leg.mode === 'flight') {
        const airKm = flightAirKm ?? estKm;
        boarding = 90;
        if (airKm < 260) {
          low = 45;
          high = 75;
          egress = 20;
        } else {
          const airMin = Math.round((airKm / 700) * 60) + 15;
          low = Math.max(60, airMin);
          high = low + 20;
          egress = 25;
        }
      } else {
        low =
          parsedRoadLowerMin !== null
            ? parsedRoadLowerMin + 10
            : Math.max(20, Math.round(estKm * 1.25));
        high =
          parsedRoadUpperMin !== null
            ? parsedRoadUpperMin + 30
            : Math.max(low + 15, Math.round(estKm * 1.55));
      }
      const boardingRunClock = boarding > 0 ? formatProjectedClock(depMin + boarding) : null;
      const mid = Math.floor((low + high) / 2);
      const arrMin = depMin + boarding + mid + egress;
      clock = arrMin;
      legClocks[leg.leg_id] = {
        departure: formatProjectedClock(depMin),
        arrival: formatProjectedClock(arrMin),
        departureMin: depMin,
        arrivalMin: arrMin,
        estimated: true,
        refMinutesRange: { lower: low, upper: high },
        estKm: flightAirKm ?? estKm,
        boardingRunClock,
      };
    } else if (isLive && clock !== null && leg.scope === 'local') {
      if (leg.mode === 'other') {
        clock = null;
        legClocks[leg.leg_id] = {
          departure: leg.departure_time,
          arrival: null,
          departureMin: clockToMinutes(leg.departure_time),
          arrivalMin: null,
          estimated: false,
          refMinutesRange: null,
          estKm: null,
        };
        continue;
      }
      usingEstimated = true;
      const depMin = clock;
      const arrMin = depMin + 10 + (leg.buffer_minutes || 15);
      clock = arrMin;
      legClocks[leg.leg_id] = {
        departure: formatProjectedClock(depMin),
        arrival: formatProjectedClock(arrMin),
        departureMin: depMin,
        arrivalMin: arrMin,
        estimated: true,
        refMinutesRange: { lower: 8, upper: 15 },
        estKm: 3,
      };
    } else {
      legClocks[leg.leg_id] = {
        departure: leg.departure_time,
        arrival: leg.arrival_time,
        departureMin: clockToMinutes(leg.departure_time),
        arrivalMin: clockToMinutes(leg.arrival_time),
        estimated: usingEstimated,
        refMinutesRange: null,
        estKm: null,
      };
    }
  }
  return { stopClocks, legClocks };
}

// Only count the unused end of the daily window. Transit gaps can include buffers.
function freeTimeLabel(
  day: ItineraryDay,
  end: string,
  stopClocks?: Record<string, ClockProjectedStop>
) {
  const last = day.stops[day.stops.length - 1];
  const until = clockToMinutes(end);
  const projectedLast = last ? stopClocks?.[last.stop_id] : undefined;
  const finish =
    last?.departure_time ??
    projectedLast?.departure ??
    (last?.visit_minutes === 0 ? (last.arrival_time ?? projectedLast?.arrival) : null);
  const at =
    projectedLast?.departureMin ??
    (last?.visit_minutes === 0 ? projectedLast?.arrivalMin : null) ??
    clockToMinutes(finish);
  if (at === null || until === null) return 'Chưa rõ giờ trống';
  if (last.kind === 'origin_anchor') return 'Về lúc ' + finish;
  if (at >= until) return 'Hết giờ trống';
  return 'Trống ' + formatDuration(until - at);
}

function showLedger() {
  const ledger = document.getElementById('ledger');
  ledger?.focus({ preventScroll: true });
  ledger?.scrollIntoView({ block: 'start' });
}

interface PlanResultViewProps {
  initialDay?: number;
  plan: PlanResponse;
  request: PlanRequest;
  controls: React.ReactNode;
  onEditCriteria: () => void;
  onExport: () => void;
  onQuickReplan?: (updated: PlanRequest) => void;
  isRecalculating?: boolean;
  isRetainedPreviousPlan?: boolean;
}

function wishLineKind(text: string): 'confirmed' | 'gemini' | 'caveat' | 'preference' {
  if (/^Đã (?:xếp|bỏ qua)\b/i.test(text)) return 'confirmed';
  if (/^Gemini đã phân tích\b/i.test(text)) return 'gemini';
  if (/^(?:Chưa |Lịch vẫn có |Một số điều kiện|Gemini chưa |Ghi chú có nội dung)/i.test(text)) {
    return 'caveat';
  }
  return 'preference';
}

const timeIcons = { travel: Car, visits: Landmark, food: Utensils, rest: Armchair };

export const PlanResultView: React.FC<PlanResultViewProps> = ({
  plan,
  request,
  controls,
  onEditCriteria,
  onExport,
  onQuickReplan,
  initialDay,
  isRecalculating = false,
  isRetainedPreviousPlan = false,
}) => {
  const defaultDay = initialDay ?? plan.days?.[0]?.day_number ?? 1;
  const [activeDayNumber, setActiveDayNumber] = useState<number>(defaultDay);
  const [viewMode, setViewMode] = useState<'visual2d' | 'list'>('visual2d');
  const [mapSelection, setMapSelection] = useState<MapSelection>(null);
  const mapPane = React.useRef<HTMLElement>(null);
  const [mapActiveStopId, setMapActiveStopId] = useState<string | null>(null);

  const timeline = React.useRef<HTMLOListElement>(null);
  const daySummary = React.useRef<HTMLElement>(null);
  const showTimelineItem = React.useCallback((focus: boolean) => {
    const target = timeline.current?.querySelector<HTMLButtonElement>('.timeline-map-target[aria-pressed=true]');
    if (focus) target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  }, []);

  const selectTimelineItem = (item: MapSelection) => {
    setMapSelection(item);
    if (window.matchMedia('(max-width: 1024px)').matches) {
      requestAnimationFrame(() => {
        const viewport = mapPane.current?.querySelector('.map2d-viewport');
        viewport?.scrollIntoView({ block: 'center' });
      });
    }
  };

  const selectFromMap = React.useCallback((item: MapSelection) => {
    setMapSelection(item);
    if (item && window.matchMedia('(min-width: 1025px)').matches) {
      requestAnimationFrame(() => showTimelineItem(false));
    }
  }, [showTimelineItem]);

  const handleSelectDay = (dayNum: number) => {
    if (dayNum === activeDayNumber) return;
    if ((daySummary.current?.getBoundingClientRect().top ?? 0) < 0) {
      requestAnimationFrame(() => daySummary.current?.scrollIntoView({ block: 'start' }));
    }
    setActiveDayNumber(dayNum);
    setMapSelection(null);
    setMapActiveStopId(null);
  };

  const activeDay = plan.days?.find((d) => d.day_number === activeDayNumber) || plan.days?.[0];

  const overview = budgetOverview(plan.budget);
  const originName = viPlaceName(plan.resolved_locations?.origin?.name || request.origin.query);
  const destName = viPlaceName(plan.resolved_locations?.destination?.name || request.destination.query);
  const totalDays = plan.days?.length || request.days;
  const intercityLabel = formatModeVi(
    plan.transport?.intercity?.selected_mode || request.transport.intercity.preference,
    request.transport.intercity.label
  );
  const localLabel = formatModeVi(
    plan.transport?.local?.selected_mode || request.transport.local.preference,
    request.transport.local.label
  );
  const sameProvince = plan.resolved_locations?.relation === 'same_province';
  const isLiveMode = plan.data_mode === 'live';
  const usedFallback = isLiveMode && plan.warnings?.some(warning =>
    ['MODEL_UNAVAILABLE', 'LLM_OUTPUT_INVALID_FALLBACK', 'LLM_FALLBACK_BEST_SAFE'].includes(warning.code));
  const projectedDay = useMemo(
    () => computeProjectedDayTimeline(activeDay, plan, request),
    [activeDay, plan, request]
  );

  const qa = new URLSearchParams(location.search).get('devtools') === '1';
  const feasibilityBadgeLabel = {
    feasible: 'Khả thi', infeasible: 'Không khả thi', unverified: 'Chưa xác minh',
  }[plan.feasibility];
  const statusBadgeLabel = {
    complete: 'Dữ liệu đầy đủ', partial: 'Dữ liệu thiếu một phần', no_data: 'Chưa có dữ liệu',
  }[plan.status];
  const qaLabel = (value: string) => qa ? ' (' + value[0].toUpperCase() + value.slice(1) + ')' : '';
  const hasMap = viewMode === 'visual2d' && !!activeDay;
  const mapTimeline = useMemo(
    () => hasMap ? buildDayMapTimeline(
      activeDay, plan, projectedDay.stopClocks, projectedDay.legClocks, request.constraints.day_start
    ) : null,
    [hasMap, activeDay, plan, projectedDay, request.constraints.day_start]
  );

  const preferenceResult = plan.explanations?.find(note => note.explanation_id === 'E-PREFERENCES');
  const wishDetails = (plan.explanations ?? []).filter(note => note.explanation_id.startsWith('E-WISH-'));
  const usedGeminiWish = wishDetails.some(line => line.text.startsWith('Gemini đã phân tích'));
  const [freeDays, setFreeDays] = useState<number[]>([]);
  const tripNotes = (plan.explanations ?? []).filter(note => note !== preferenceResult && !wishDetails.includes(note) && (
    !note.explanation_id.startsWith('E-RAG-') ||
    !note.citation_ids?.some(id => plan.rag_citations?.some(c => c.citation_id === id))
  ));
  const renderStopPrice = (stop: PricedStop) => {
    if (stop.kind !== 'poi') return null;
    const person = stop.estimated_cost_per_person_vnd;
    const group = stop.estimated_cost_group_vnd;
    const note = stop.cost_note?.trim();
    let price: string;
    if ((validRange(person) && person.upper === 0) || note?.toLowerCase().includes('miễn phí')) {
      price = 'Chi phí dự kiến: Miễn phí vào cổng';
    } else if (validRange(person)) {
      price = `Dự kiến: ${formatRange(person)}/người`;
      if (validRange(group)) price += ` · ${formatRange(group)} (nhóm ${request.travelers} người)`;
    } else if (validRange(group)) {
      price = `Dự kiến cả nhóm: ${formatRange(group)}`;
    } else if (note) {
      price = note;
    } else {
      return null;
    }
    return <p className="tl-card__price" title={note || undefined}>{price}</p>;
  };

  const budgetLedgerCard = <BudgetLedger plan={plan} request={request} overview={overview} onExport={onExport} />;

  return (
    <div
      className={`plan-result ${hasMap ? 'plan-result--visual-2d' : ''}`}
      aria-busy={isRecalculating}
    >
      <section className="route-header">
        <div>
          <p>{request.trip_type === 'round_trip' ? 'Khứ hồi' : 'Một chiều'} · {request.days} ngày · {request.travelers} người</p>
          <h1>{originName} → <em>{destName}</em></h1>
          <div className="hero__badges">
            <span>{isLiveMode ? 'Dữ liệu trực tiếp' : 'Dữ liệu mẫu'}</span>
            {usedFallback && <span role="status">Lịch dự phòng · Kiểm tra cảnh báo</span>}
            <span data-state={plan.feasibility}>{feasibilityBadgeLabel}{qaLabel(plan.feasibility)}</span>
            <span data-state={plan.status}>{statusBadgeLabel}{qaLabel(plan.status)}</span>
            {isRetainedPreviousPlan && <strong>Kết quả lượt tính trước đó</strong>}
          </div>
        </div>
        <a href="#ledger" onClick={event => { event.preventDefault(); showLedger(); }}>
          <span>{overview.total ? 'Dự toán cả nhóm' : overview.known ? 'Tạm tính các khoản đã biết' : 'Chưa đủ giá'}</span>
          <strong>{formatRange(overview.total ?? overview.known)}</strong>
          <span>Ngân sách {formatVnd(request.budget_vnd)}</span>
          {overview.missing.length > 0 && <span className="route-missing">Còn thiếu giá {overview.missing.length} khoản</span>}
          <ArrowDownRight size={19} />
        </a>
      </section>
      {controls}
      {plan.warnings?.find(w => w.code === 'WALK_DISTANCE_EXTREME') && (() => {
        const extremeWalkWarning = plan.warnings.find(w => w.code === 'WALK_DISTANCE_EXTREME')!;
        return (
          <div className="walk-warning-banner" role="alert" data-testid="walk-distance-warning">
            <TriangleAlert size={18} aria-hidden="true" />
            <div className="walk-warning-banner__body">
              <strong>Cảnh báo đi bộ đường dài</strong>
              <p>{extremeWalkWarning.message}</p>
            </div>
            <button
              type="button"
              className="btn-secondary walk-warning-banner__action"
              onClick={onEditCriteria}
              disabled={isRecalculating}
            >
              Đổi phương tiện
            </button>
          </div>
        );
      })()}
      {preferenceResult && (wishDetails.length ? (
        <details className="preference-summary wish-result">
          <summary>
            <span>
              <strong className="wish-result__title">
                {usedGeminiWish && <Sparkles size={15} className="wish-result__sparkle" aria-hidden="true" />}
                Theo ghi chú của bạn
              </strong>
              {preferenceResult.text}
            </span>
            <ChevronDown aria-hidden="true" size={20} />
          </summary>
          <ul className="wish-result__list">
            {wishDetails.map(line => {
              const kind = wishLineKind(line.text);
              return (
                <li key={line.explanation_id} className={`wish-result__item wish-result__item--${kind}`}>
                  {kind === 'confirmed' ? (
                    <Check size={15} className="wish-result__icon wish-result__icon--ok" aria-hidden="true" />
                  ) : kind === 'gemini' ? (
                    <Sparkles size={14} className="wish-result__icon wish-result__icon--gemini" aria-hidden="true" />
                  ) : kind === 'caveat' ? (
                    <TriangleAlert size={14} className="wish-result__icon wish-result__icon--note" aria-hidden="true" />
                  ) : (
                    <span className="wish-result__dot" aria-hidden="true" />
                  )}
                  <span>{line.text}</span>
                </li>
              );
            })}
          </ul>
          <button type="button" className="wish-edit" onClick={onEditCriteria} disabled={isRecalculating}>
            Sửa mong muốn
          </button>
        </details>
      ) : (
        <p className="preference-summary"><strong>Theo ghi chú của bạn</strong> {preferenceResult.text}</p>
      ))}
      {activeDay && (
        <ItineraryNavigation days={plan.days} activeDay={activeDay} onDay={handleSelectDay}
          viewMode={viewMode} onMode={mode => {
            if (mode !== viewMode) {
              setMapActiveStopId(null);
              setViewMode(mode);
            }
          }}
          remaining={freeTimeLabel(activeDay, request.constraints.day_end, projectedDay.stopClocks)}
          selection={mapSelection} onReturn={() => showTimelineItem(true)} onBudget={showLedger} />
      )}
      {/* Main Grid: 50/50 trong chế độ Bản đồ 2D, hoặc (1fr | 380px) trong chế độ Danh sách */}
      <div className={`layout ${hasMap ? 'layout--visual-2d' : ''}`}>
        {/* The map follows the summary on small screens and stays beside the timeline on desktop. */}
        <section style={{ minWidth: 0 }}>
          {activeDay && (
            <div>
              <section ref={daySummary} className="day-summary" aria-labelledby="day-heading">
                <div className="day-summary__head">
                  <h2 id="day-heading">
                    Ngày {activeDay.day_number} ·{' '}
                    {getDayTitle(
                      activeDay.day_number,
                      totalDays,
                      request.trip_type,
                      originName,
                      destName,
                      activeDay.theme
                    )}
                  </h2>
                  {activeDay.date && <span><CalendarDays size={16} />
                    {new Date(activeDay.date + 'T00:00:00').toLocaleDateString('vi-VN')}
                  </span>}
                </div>
                <dl className="day-totals" aria-label="Phân bổ thời gian trong ngày">
                  {dayTotals(activeDay).map(({ key, label, value }) => {
                    const Icon = timeIcons[key];
                    return (
                      <div key={key} className={`day-total day-total--${key}`}>
                        <dt title={key === 'travel' ? 'Gồm thời gian dự phòng mỗi chặng' : undefined}>
                          <Icon size={17} aria-hidden="true" />{label}
                        </dt>
                        <dd>{value}</dd>
                      </div>
                    );
                  })}
                </dl>
              </section>
              {activeDay.free_time_reason && (
                <div className="free-time">
                  {freeDays.includes(activeDay.day_number) ? 'Bạn đã chọn giữ thời gian tự do.' : activeDay.free_time_reason}
                  {!!activeDay.available_extras?.length && onQuickReplan && (
                    <div className="wish-options" aria-label="Điều chỉnh thời gian tự do" role="group">
                      {!freeDays.includes(activeDay.day_number) && activeDay.available_extras.map(kind => (
                        <button key={kind} type="button" disabled={isRecalculating} onClick={() => onQuickReplan({
                          ...request, extra_activity: {
                            day: activeDay.day_number, kind,
                            baseline: plan.days.map(day => day.stops.flatMap(stop => stop.poi_id ? [{
                              poi_id: stop.poi_id, visit_minutes: stop.visit_minutes,
                              purpose: stop.purpose ?? 'visit', meal_slot: stop.meal_slot,
                            }] : [])),
                          },
                        })}>
                          {{ visit: 'Thêm điểm tham quan', cafe: 'Thêm cà phê', evening: 'Thêm hoạt động tối' }[kind]}
                        </button>
                      ))}
                      <button type="button" className="wish-edit" disabled={isRecalculating} onClick={() =>
                        setFreeDays(prev => prev.includes(activeDay.day_number)
                          ? prev.filter(n => n !== activeDay.day_number) : [...prev, activeDay.day_number])}>
                        {freeDays.includes(activeDay.day_number) ? 'Xem lại gợi ý' : 'Giữ thời gian tự do'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {mapTimeline && (
                <aside ref={mapPane} className="visual-map-pane" style={{ minWidth: 0 }}>
                  <ItineraryMap2D
                    dayTimeline={mapTimeline}
                    request={request}
                    selection={mapSelection}
                    onSelect={selectFromMap}
                    onActiveStopChange={setMapActiveStopId}
                  />
                </aside>
              )}

              {/* 8. Timeline Sequence (3 Columns: Time | Rail + Dot | Card) */}
              <ol className="timeline" ref={timeline}>
                {activeDay.stops?.map((stop: Stop, idx: number) => {
                  const connectingLeg = activeDay.legs?.find((l) => l.from_stop_id === stop.stop_id);
                  const isLastStop = idx === (activeDay.stops?.length || 0) - 1;
                  const stopType =
                    stop.purpose === 'meal' || stop.purpose === 'cafe' ? 'food'
                      : stop.purpose === 'evening' ? 'evening'
                      : stop.kind === 'origin_anchor'
                      ? 'depart'
                      : stop.kind === 'break'
                      ? 'food'
                      : stop.kind === 'stay_area_anchor'
                      ? 'stay'
                      : 'visit';

                  const stopClock = projectedDay.stopClocks[stop.stop_id];
                  const shownArr = stopClock?.arrival ?? stop.arrival_time ?? stop.departure_time;
                  const shownDep = stopClock?.departure ?? stop.departure_time;
                  const isEstimatedClock = Boolean(stopClock?.estimated);
                  const shownArrLabel = shownArr ? (isEstimatedClock ? `~${shownArr}` : shownArr) : null;
                  const shownDepLabel = shownDep ? (isEstimatedClock ? `~${shownDep}` : shownDep) : null;

                  const timeSubLabel =
                    stop.visit_minutes === 0
                      ? isEstimatedClock
                        ? 'Dự kiến tham khảo'
                        : stop.kind === 'origin_anchor'
                        ? idx === 0
                          ? 'Khởi hành'
                          : 'Về đến nơi'
                        : stop.kind === 'stay_area_anchor'
                        ? idx === 0
                          ? 'Xuất phát'
                          : 'Nghỉ đêm'
                        : idx === 0 || isLastStop
                        ? 'Kết thúc'
                        : 'Điểm đón/đến'
                      : shownArrLabel && shownDepLabel
                      ? isEstimatedClock
                        ? `→ ${shownDepLabel} · dự kiến`
                        : `→ ${shownDepLabel}`
                      : '';

                  const legClock = connectingLeg ? projectedDay.legClocks[connectingLeg.leg_id] : undefined;
                  const legModeText = connectingLeg
                    ? formatModeVi(
                        connectingLeg.mode,
                        connectingLeg.scope === 'intercity'
                          ? request.transport.intercity.label
                          : request.transport.local.label
                      )
                    : '';

                  const isSameLocationZeroMove = Boolean(
                    connectingLeg &&
                      connectingLeg.distance_meters === 0 &&
                      connectingLeg.duration_minutes_range?.upper === 0 &&
                      connectingLeg.buffer_minutes === 0
                  );

                  const isStopHighlighted = mapSelection
                    ? mapSelection.kind === 'stop' && mapSelection.id === stop.stop_id
                    : hasMap && mapActiveStopId === stop.stop_id;

                  return (
                    <React.Fragment key={stop.stop_id}>
                      <li
                        className={`tl-item${isStopHighlighted ? ' is-map-highlighted' : ''}`}
                        data-type={stopType}
                      >
                        {mapTimeline?.stops.some(entry => entry.stop.stop_id === stop.stop_id) && (
                          <button type="button" className="timeline-map-target"
                            aria-label={`Xem ${stop.name} trên bản đồ`}
                            aria-pressed={mapSelection?.kind === 'stop' && mapSelection.id === stop.stop_id}
                            onClick={() => selectTimelineItem({ kind: 'stop', id: stop.stop_id })}
                          />
                        )}
                        {/* Cột 1: Giờ */}
                        <div className={`tl-time ${isEstimatedClock ? 'tl-time--estimated' : ''}`}>
                          <strong>
                            {shownArrLabel ||
                              (connectingLeg?.mode === 'other' || plan.transport?.intercity?.selected_mode === 'other'
                                ? 'Tự chủ động'
                                : connectingLeg?.mode === 'motorbike'
                                ? 'Theo thực tế'
                                : 'Theo lịch hãng')}
                          </strong>
                          <span>
                            {shownArrLabel ? timeSubLabel : 'Chưa xác định giờ'}
                          </span>
                        </div>

                        {/* Cột 2: Đường ray & chấm */}
                        <div className="tl-rail">
                          <span className="tl-dot" />
                        </div>

                        {/* Cột 3: Card thông tin điểm dừng */}
                        <article className="tl-card">
                          <header className="tl-card__head">
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <h3 style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                {stop.name}
                              </h3>
                              {stop.opening_hours && (
                                <p className="tl-card__sub">
                                  {stop.opening_hours === '00:00-23:59'
                                    ? 'Giờ mở cửa: Cả ngày (24/7)'
                                    : `Giờ mở cửa tham khảo: ${stop.opening_hours}`}
                                </p>
                              )}
                              {plan.data_mode === 'live' &&
                                stop.kind === 'poi' &&
                                stop.name.toLowerCase().includes('chợ nổi cái răng') &&
                                stop.arrival_time && stop.arrival_time > '07:30' &&
                                request.constraints.day_start > '05:30' &&
                                onQuickReplan && (
                                  <div className="tl-early-tip">
                                    <span>
                                      Chợ họp sung nhất 05:30–07:30. Lịch hiện tại đến bến lúc{' '}
                                      {stop.arrival_time}.
                                    </span>
                                    <button
                                      type="button"
                                      className="tl-early-tip__btn"
                                      disabled={isRecalculating}
                                      onClick={() =>
                                        onQuickReplan({
                                          ...request,
                                          constraints: {
                                            ...request.constraints,
                                            day_start: '05:30',
                                          },
                                        })
                                      }
                                    >
                                      Đổi xuất phát sớm 05:30 &amp; tính lại
                                    </button>
                                  </div>
                                )}
                            </div>

                            <span className={`tag tag--${stopType}`}>
                              {stop.kind === 'poi'
                                ? activityLabel(stop)
                                : stop.kind === 'stay_area_anchor'
                                ? 'Lưu trú'
                                : stop.kind === 'break'
                                ? 'Nghỉ tại chỗ'
                                : stop.kind === 'origin_anchor'
                                ? idx === 0
                                  ? 'Xuất phát'
                                  : 'Về đến'
                                : 'Điểm trung chuyển'}
                            </span>
                          </header>

                          <footer className="tl-card__foot">
                            <span>
                              <Clock size={14} style={{ verticalAlign: '-2px', marginRight: '4px', color: 'var(--ink-muted)' }} />
                              {stop.visit_minutes > 0 ? (
                                <>
                                  Thời lượng dự kiến: <b>{stop.visit_minutes} phút</b>
                                </>
                              ) : (
                                <b>
                                  {stop.kind === 'stay_area_anchor'
                                    ? 'Mốc khu vực lưu trú trung tâm'
                                    : stop.kind === 'origin_anchor'
                                    ? 'Mốc xuất phát / kết thúc chuyến đi'
                                    : 'Mốc điểm đón / trả chính'}
                                </b>
                              )}
                            </span>
                          </footer>
                          {renderStopPrice(stop)}
                        </article>
                      </li>

                      {/* Đoạn di chuyển kết nối (Leg) */}
                      {connectingLeg && !isLastStop && (
                        <li
                          className={`tl-move${mapSelection?.kind === 'leg' && mapSelection.id === connectingLeg.leg_id ? ' is-map-highlighted' : ''}`}
                        >
                          {mapTimeline?.legs.some(entry => entry.leg.leg_id === connectingLeg.leg_id && !entry.isSameLocationZeroMove) && (
                            <button type="button" className="timeline-map-target"
                              aria-label={`Xem chặng từ ${stop.name} đến ${activeDay.stops[idx + 1].name} trên bản đồ`}
                              aria-pressed={mapSelection?.kind === 'leg' && mapSelection.id === connectingLeg.leg_id}
                              onClick={() => selectTimelineItem({ kind: 'leg', id: connectingLeg.leg_id })}
                            />
                          )}
                          <div className="tl-time" />
                          <div className="tl-rail tl-rail--dashed" />
                          <div className="tl-move__body">
                            {isSameLocationZeroMove ? (
                              <span className="tl-move__same">
                                Tại cùng khu vực · Không phát sinh chặng di chuyển
                              </span>
                            ) : (
                              <>
                                {renderModeIcon(
                                  connectingLeg.mode,
                                  connectingLeg.scope === 'intercity'
                                    ? request.transport.intercity.label
                                    : request.transport.local.label
                                )}
                                <span style={{ fontWeight: 600 }}>
                                  {connectingLeg.scope === 'intercity'
                                    ? 'Chặng liên tỉnh'
                                    : 'Chặng nội vùng'}{' '}
                                  &middot; {legModeText}
                                </span>

                                {legClock?.departure && legClock?.arrival && (
                                  <span
                                    className={`tl-move__clock ${
                                      legClock.estimated ? 'tl-move__clock--estimated' : ''
                                    }`}
                                  >
                                    {legClock.boardingRunClock
                                      ? `Có mặt ${legClock.departure} (${boardingVerbVi(connectingLeg.mode)} ~${legClock.boardingRunClock}) → ~${legClock.arrival} (dự kiến)`
                                      : `${legClock.estimated ? `~${legClock.departure}` : legClock.departure} → ${
                                          legClock.estimated ? `~${legClock.arrival}` : legClock.arrival
                                        }${legClock.estimated ? ' (dự kiến)' : ''}`}
                                  </span>
                                )}

                                <span className="tl-move__meta">
                                  {(connectingLeg.distance_meters !== null &&
                                    connectingLeg.distance_meters !== undefined) ? (
                                    <span>{(connectingLeg.distance_meters / 1000).toFixed(1)} km</span>
                                  ) : legClock?.estKm ? (
                                    <span>
                                      ~{legClock.estKm} km {connectingLeg.mode === 'flight' ? 'đường chim bay' : 'tham khảo'}
                                    </span>
                                  ) : null}
                                  {(connectingLeg.distance_meters != null || legClock?.estKm) &&
                                  (connectingLeg.duration_minutes_range || legClock?.refMinutesRange || connectingLeg.mode === 'other')
                                    ? ' · '
                                    : ''}
                                  {connectingLeg.duration_minutes_range ? (
                                    <span>
                                      ~
                                      {connectingLeg.duration_minutes_range.lower ===
                                      connectingLeg.duration_minutes_range.upper
                                        ? connectingLeg.duration_minutes_range.lower
                                        : `${connectingLeg.duration_minutes_range.lower}–${connectingLeg.duration_minutes_range.upper}`}{' '}
                                      phút
                                    </span>
                                  ) : legClock?.refMinutesRange ? (
                                    <span style={{ color: 'var(--warn-ink)' }}>
                                      Ước tính {formatRefDurationVi(legClock.refMinutesRange.lower, legClock.refMinutesRange.upper)}
                                      {connectingLeg.scope === 'local'
                                        ? ' (ước tính nội vùng)'
                                        : connectingLeg.mode === 'motorbike'
                                        ? ' (tùy tốc độ & dừng nghỉ)'
                                        : ' (xác nhận giờ vé thực tế)'}
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--warn-ink)', fontStyle: 'italic' }}>
                                      {connectingLeg.mode === 'other'
                                        ? 'Chưa ước tính thời gian cho phương tiện tự nhập (tự cân đối theo thực tế)'
                                        : connectingLeg.mode === 'motorbike'
                                        ? 'Thời gian tự lái tham khảo ở mục Hướng dẫn phía trên'
                                        : `Chưa có lịch chạy trực tuyến cho ${legModeText} (xem khung giờ tham khảo phía trên)`}
                                    </span>
                                  )}
                                  {connectingLeg.duration_minutes_range &&
                                    connectingLeg.buffer_minutes > 0 && (
                                      <span> · +{connectingLeg.buffer_minutes} phút dự phòng</span>
                                    )}
                                </span>
                              </>
                            )}
                          </div>
                        </li>
                      )}
                    </React.Fragment>
                  );
                })}
              </ol>
            </div>
          )}

          {(!activeDay || !activeDay.stops || activeDay.stops.length === 0) && (
            <div
              className="card"
              style={{ padding: '40px', textAlign: 'center', backgroundColor: 'var(--surface-alt)' }}
            >
              <h2>Chưa có lịch trình phù hợp</h2>
              <section aria-label="Bản đồ hành trình 2D">
                <p>Chưa có lộ trình tọa độ cho ngày này.</p>
              </section>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-2)', maxWidth: '44ch', margin: '0 auto 16px' }}>
                Chưa đủ dữ liệu về điểm tham quan hoặc tuyến đường ở đây. Thử một địa danh lân cận hoặc điều chỉnh yêu cầu.
              </p>
              <button className="btn-secondary" onClick={onEditCriteria} type="button">
                Đổi địa danh khác
              </button>
            </div>
          )}
          {activeDay && <article className="trip-brief" aria-label="Phương tiện và hướng dẫn hành trình">
            <ResultDetails
              label="chi tiết hành trình"
              heading={<h2><Navigation size={18} aria-hidden="true" />Phương tiện, điểm đón/trả &amp; khung giờ dự kiến</h2>}
              summary={
                <div className="trip-brief__modes">
                  {!sameProvince && (
                    <div className="trip-mode-pill">
                      <span className="trip-mode-pill__icon">
                        {renderModeIcon(
                          plan.transport?.intercity?.selected_mode || 'car',
                          request.transport.intercity.label
                        )}
                      </span>
                      <div className="trip-mode-pill__title">
                        Di chuyển liên tỉnh: <strong>{intercityLabel}</strong>
                      </div>
                    </div>
                  )}
                  <div className="trip-mode-pill">
                    <span className="trip-mode-pill__icon">
                      {renderModeIcon(
                        plan.transport?.local?.selected_mode || 'car',
                        request.transport.local.label
                      )}
                    </span>
                    <div className="trip-mode-pill__title">
                      Di chuyển tại {destName}: <strong>{localLabel}</strong>
                    </div>
                  </div>
                </div>
              }
            >
              {tripNotes.length > 0 && (
                <ul className="trip-brief__notes">
                  {tripNotes.map(note => <li key={note.explanation_id}>{note.text}</li>)}
                </ul>
              )}
            </ResultDetails>
          </article>}

          {hasMap && (
            <div className="visual-left-budget">
              {budgetLedgerCard}
            </div>
          )}

          <section className="citations" aria-labelledby="citation-heading">
            <h2 id="citation-heading"><BookOpen size={19} aria-hidden="true" />Trích dẫn hướng dẫn du lịch</h2>
            {plan.rag_citations?.length ? (
              <ul>
                {plan.rag_citations.map((citation) => (
                  <li key={citation.citation_id}>
                    <ResultDetails label={citation.title} heading={<h3>{citation.title}</h3>}>
                      <blockquote>{citation.excerpt}</blockquote>
                      <p>{citation.source_url && /^https?:\/\//i.test(citation.source_url)
                        ? <a href={citation.source_url}>Nguồn của {citation.title}</a>
                        : citation.document_id}</p>
                      <p>Giấy phép: {citation.license}</p>
                    </ResultDetails>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Chưa có trích dẫn phù hợp cho hành trình này.</p>
            )}
          </section>
        </section>

        {!hasMap && (
          <aside style={{ minWidth: 0 }}>
            {budgetLedgerCard}
          </aside>
        )}
      </div>
    </div>
  );
};
