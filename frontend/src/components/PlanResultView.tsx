import { buildDayMapTimeline } from '../utils/itineraryClock';
import { activityLabel, dayTotals, paceOptions } from '../utils/activities';
import React, { useId, useMemo, useState } from 'react';
import { PlanResponse, PlanRequest, Stop, ItineraryDay, Leg, CostItem, MoneyRange } from '../types/plan';
import { ItineraryMap2D, type MapSelection } from './ItineraryMap2D';
import {
  Clock,
  Bike,
  Car,
  Bus,
  TrainFront,
  Plane,
  Footprints,
  Navigation,
  CalendarDays,
  ChevronDown,
  Landmark,
  MapPin,
  Utensils,
  Armchair,
  Wallet,
  BookOpen,
  ChevronRight,
  Download,
  TriangleAlert,
  Map as MapIcon,
  List,
  Check,
  Sparkles,
} from 'lucide-react';

const COST_LABELS: Record<string, string> = {
  'C-OUT': 'Di chuyển chiều đi',
  'C-RETURN': 'Di chuyển chiều về',
  'C-LOCAL': 'Di chuyển tại điểm đến',
  'C-STAY': 'Lưu trú',
  'C-FOOD': 'Ăn uống',
  'C-ACTIVITY': 'Vé tham quan và trải nghiệm',
  'C-OTHER': 'Chi phí khác',
};

const COST_CATEGORY_LABELS: Record<CostItem['category'], string> = {
  transport: 'Di chuyển',
  stay: 'Lưu trú',
  food: 'Ăn uống',
  activity: 'Tham quan và trải nghiệm',
  other: 'Chi phí khác',
};

const COST_UNITS: Record<string, { quantity: string; price: string }> = {
  group_leg: { quantity: 'chặng', price: 'chặng (cả nhóm)' },
  person_leg: { quantity: 'chặng tính theo người', price: 'người mỗi chặng' },
  group_trip: { quantity: 'chuyến', price: 'chuyến (cả nhóm)' },
  room_night: { quantity: 'đêm phòng', price: 'đêm phòng' },
  person_meal: { quantity: 'bữa ăn', price: 'bữa mỗi người' },
  person_visit: { quantity: 'lượt tham quan', price: 'lượt mỗi người' },
};

type PricedStop = Stop & {
  estimated_cost_per_person_vnd?: MoneyRange | null;
  estimated_cost_group_vnd?: MoneyRange | null;
  cost_note?: string | null;
};

const budgetGroups = [
  ['Lưu trú', 'C-STAY'],
  ['Ăn uống', 'C-FOOD'],
  ['Di chuyển', 'C-OUT', 'C-RETURN', 'C-LOCAL'],
  ['Vé tham quan', 'C-ACTIVITY'],
] as const;

function validRange(range?: MoneyRange | null): range is MoneyRange {
  return !!range && Number.isFinite(range.lower) && Number.isFinite(range.upper)
    && range.lower >= 0 && range.upper >= range.lower;
}

function groupAmount(items: CostItem[], ids: readonly string[]): MoneyRange | null {
  const sum = { lower: 0, upper: 0 };
  for (const id of ids) {
    const item = items.find(entry => entry.cost_id === id);
    if (!item || item.evidence_level === 'unavailable' || !validRange(item.amount_range_vnd)) return null;
    sum.lower += item.amount_range_vnd.lower;
    sum.upper += item.amount_range_vnd.upper;
  }
  return sum;
}

function costLabel(id: string, item?: CostItem): string {
  return COST_LABELS[id] || item?.name || (item && COST_CATEGORY_LABELS[item.category]) || 'Khoản chi phí';
}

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

function renderModeIcon(mode: string) {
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

interface ProjectedStopClock {
  arrival: string | null;
  departure: string | null;
  estimated: boolean;
}

interface ProjectedLegInfo {
  departure: string | null;
  arrival: string | null;
  estimated: boolean;
  refMinutesRange: { lower: number; upper: number } | null;
  estKm: number | null;
  boardingRunClock?: string | null;
}

function clockToMinutes(clock: string | null | undefined): number | null {
  if (!clock) return null;
  const [h, m] = clock.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function minutesToClock(total: number | null): string | null {
  if (total === null || total < 0 || total >= 24 * 60) return null;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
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
  stopClocks: Record<string, ProjectedStopClock>;
  legClocks: Record<string, ProjectedLegInfo>;
} {
  const stopClocks: Record<string, ProjectedStopClock> = {};
  const legClocks: Record<string, ProjectedLegInfo> = {};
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
      clock = clockToMinutes(stop.departure_time);
      usingEstimated = false;
      stopClocks[stop.stop_id] = {
        arrival: stop.arrival_time,
        departure: stop.departure_time,
        estimated: false,
      };
    } else if (isLive && clock !== null) {
      usingEstimated = true;
      const arr = minutesToClock(clock);
      const dep = minutesToClock(clock + (stop.visit_minutes || 0));
      clock = clock + (stop.visit_minutes || 0);
      stopClocks[stop.stop_id] = { arrival: arr, departure: dep, estimated: true };
    } else {
      stopClocks[stop.stop_id] = {
        arrival: stop.arrival_time,
        departure: stop.departure_time,
        estimated: false,
      };
    }

    const leg = legByFrom.get(stop.stop_id);
    if (!leg) continue;

    if (leg.departure_time && leg.arrival_time && leg.duration_minutes_range) {
      legClocks[leg.leg_id] = {
        departure: leg.departure_time,
        arrival: leg.arrival_time,
        estimated: false,
        refMinutesRange: null,
        estKm: leg.distance_meters != null ? Math.round(leg.distance_meters / 1000) : null,
      };
      clock = clockToMinutes(leg.arrival_time);
      usingEstimated = false;
    } else if (leg.duration_minutes_range && clock !== null && isLive) {
      usingEstimated = true;
      const depClock = minutesToClock(clock);
      const step = leg.duration_minutes_range.upper + leg.buffer_minutes;
      clock += step;
      legClocks[leg.leg_id] = {
        departure: depClock,
        arrival: minutesToClock(clock),
        estimated: true,
        refMinutesRange: null,
        estKm: leg.distance_meters != null ? Math.round(leg.distance_meters / 1000) : null,
      };
    } else if (isLive && clock !== null && leg.scope === 'intercity' && estKm !== null) {
      usingEstimated = true;
      const depClock = minutesToClock(clock);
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
        boarding = 90;
        if (straightKm !== null && straightKm < 260) {
          low = 45;
          high = 75;
          egress = 20;
        } else {
          const airMin = Math.round(((straightKm ?? estKm) / 700) * 60) + 15;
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
      const boardingRunClock = boarding > 0 ? minutesToClock(clock + boarding) : null;
      const mid = Math.floor((low + high) / 2);
      clock += boarding + mid + egress;
      legClocks[leg.leg_id] = {
        departure: depClock,
        arrival: minutesToClock(clock),
        estimated: true,
        refMinutesRange: { lower: low, upper: high },
        estKm,
        boardingRunClock,
      };
    } else if (isLive && clock !== null && leg.scope === 'local') {
      usingEstimated = true;
      const depClock = minutesToClock(clock);
      clock += 10 + (leg.buffer_minutes || 15);
      legClocks[leg.leg_id] = {
        departure: depClock,
        arrival: minutesToClock(clock),
        estimated: true,
        refMinutesRange: { lower: 8, upper: 15 },
        estKm: 3,
      };
    } else {
      legClocks[leg.leg_id] = {
        departure: leg.departure_time,
        arrival: leg.arrival_time,
        estimated: usingEstimated,
        refMinutesRange: null,
        estKm: null,
      };
    }
  }
  return { stopClocks, legClocks };
}

const findingGuidance: Record<string, string | undefined> = {
  BUDGET_EXCEEDED: 'Hãy tăng ngân sách nhóm hoặc rút ngắn chuyến đi.',
  MAX_DAILY_TRAVEL_EXCEEDED: 'Chọn điểm đến gần hơn hoặc tăng giới hạn di chuyển mỗi ngày.',
  DAY_WINDOW_EXCEEDED: 'Điều chỉnh giờ bắt đầu hoặc kết thúc ngày rồi tính lại.',
  NO_POI_EVIDENCE: 'Thử một địa danh lân cận để tìm điểm tham quan có nguồn.',
  MISSING_MANDATORY_COST: 'Xác nhận giá của khoản còn thiếu trước khi chốt ngân sách.',
  COST_QUOTES_MISSING: 'Xác nhận giá của khoản còn thiếu trước khi chốt ngân sách.',
};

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

function ResultDetails({ label, heading, summary, children }: {
  label: string;
  heading: React.ReactNode;
  summary?: React.ReactNode;
  children: React.ReactNode;
}) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const action = expanded ? 'Thu gọn' : 'Mở rộng';

  return (
    <>
      <div className="result-details__head">
        {heading}
        {children && (
          <button
            type="button"
            className="result-details__toggle"
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={`${action} ${label}`}
            title={`${action} ${label}`}
            onClick={() => setExpanded(open => !open)}
          >
            <ChevronDown size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {summary}
      {children && <div id={panelId} hidden={!expanded} className="result-details__body">{children}</div>}
    </>
  );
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
  const findings: NonNullable<PlanResponse['validation_findings']> = plan.validation_findings ?? [
    ...(plan.validation?.violations ?? []),
    ...(plan.validation?.unknowns ?? []),
  ];
  const defaultDay = initialDay ?? plan.days?.[0]?.day_number ?? 1;
  const [activeDayNumber, setActiveDayNumber] = useState<number>(defaultDay);
  const [viewMode, setViewMode] = useState<'visual2d' | 'list'>('visual2d');
  const [showSourcesDetails, setShowSourcesDetails] = useState<boolean>(false);
  const [mapSelection, setMapSelection] = useState<MapSelection>(null);
  const mapPane = React.useRef<HTMLElement>(null);
  const [mapActiveStopId, setMapActiveStopId] = useState<string | null>(null);

  const selectTimelineItem = (item: MapSelection) => {
    setMapSelection(item);
    if (window.matchMedia('(max-width: 1024px)').matches) {
      mapPane.current?.scrollIntoView({ block: 'nearest' });
    }
  };

  const handleSelectDay = (dayNum: number) => {
    if (dayNum === activeDayNumber) return;
    setActiveDayNumber(dayNum);
    setMapSelection(null);
    setMapActiveStopId(null);
  };

  const activeDay = plan.days?.find((d) => d.day_number === activeDayNumber) || plan.days?.[0];

  const formatVnd = (val: number | null | undefined): string => {
    if (val === null || val === undefined) return 'Chưa có dữ liệu';
    return new Intl.NumberFormat('vi-VN').format(val) + 'đ';
  };

  const formatRange = (range: { lower: number; upper: number } | null | undefined): string => {
    if (!range) return 'Chưa có dữ liệu';
    if (range.lower === range.upper) return formatVnd(range.lower);
    return `${formatVnd(range.lower)} – ${formatVnd(range.upper)}`;
  };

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
  const isNinhBinh = /ninh bình/i.test(destName);

  const preferenceResult = plan.explanations?.find(note => note.explanation_id === 'E-PREFERENCES');
  const wishDetails = (plan.explanations ?? []).filter(note => note.explanation_id.startsWith('E-WISH-'));
  const usedGeminiWish = wishDetails.some(line => line.text.startsWith('Gemini đã phân tích'));
  const [freeDays, setFreeDays] = useState<number[]>([]);
  const tripNotes = (plan.explanations ?? []).filter(note => note !== preferenceResult && !wishDetails.includes(note) && (
    !note.explanation_id.startsWith('E-RAG-') ||
    !note.citation_ids?.some(id => plan.rag_citations?.some(c => c.citation_id === id))
  ));
  const mealCount = plan.days.flatMap(d => d.stops).filter(s => s.purpose === 'meal').length;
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

  const budgetSummary = (
    <>
      <p className="sidebar__sub">
        Định mức {request.travelers} người &middot; {request.days} ngày
        {plan.pace && <> · {paceOptions.find(p => p.value === plan.pace)?.label}</>}
      </p>

      <section className="total">
        <div className="total__head">
          <span className="total__label">Dự toán chi phí</span>
          {plan.budget?.within_budget === false ? (
            <span className="chip chip--danger">Vượt ngân sách</span>
          ) : plan.budget?.within_budget === true ? (
            <span className="chip chip--ok">Trong ngân sách</span>
          ) : (
            <span className="chip chip--warn">Chưa đủ dữ liệu</span>
          )}
        </div>

        <div className="total__value money">
          {formatRange(plan.budget?.total_range_vnd)}
        </div>

        <div className="total__note">
          <span>Ngân sách nhóm: <strong>{formatVnd(request.budget_vnd)}</strong></span>
          {!plan.budget?.total_range_vnd && plan.budget?.items.some(item => item.amount_range_vnd != null) && (
            <span>Tạm tính các khoản đã biết: {formatRange(plan.budget.known_subtotal_range_vnd)}</span>
          )}
        </div>
      </section>

      <dl className="budget-groups">
        {budgetGroups.map(([label, ...ids]) => {
          const amount = groupAmount(plan.budget?.items ?? [], ids);
          return (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{amount ? formatRange(amount) : 'Chưa đủ dữ liệu'}</dd>
            </div>
          );
        })}
      </dl>

      {/* Over-budget detailed alert box */}
      {plan.budget?.within_budget === false && (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 14px',
            borderRadius: 'var(--radius-sm)',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            fontSize: '13px',
          }}
        >
          {plan.budget.total_range_vnd
            ? 'Mức dự toán cao nhất là ' + formatVnd(plan.budget.total_range_vnd.upper)
            : 'Riêng những khoản đã biết có giá từ ' + formatVnd(plan.budget.known_subtotal_range_vnd?.lower)}
          , vượt ngân sách {formatVnd(request.budget_vnd)}. Hãy xem lại số ngày hoặc các khoản dự tính.
        </div>
      )}

      {/* Missing cost items alert box (Single unified warning area) */}
      {plan.budget?.items.length > 0 && plan.budget.missing_cost_ids.length > 0 && (
        <div className="alert-missing">
          <strong>
            <TriangleAlert size={15} />
            Còn thiếu {plan.budget.missing_cost_ids.length} khoản chi phí bắt buộc:
          </strong>
          <ul>
            {plan.budget.missing_cost_ids.map((id) => {
              const missingItem = plan.budget?.items?.find((it) => it.cost_id === id);
              return (
                <li key={id}>
                  {costLabel(id, missingItem)}: <em>Chưa có giá niêm yết</em>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );

  const budgetLedgerCard = (
    <div className="sidebar" id="ledger" tabIndex={-1}>
      <ResultDetails
        label="chi tiết chi phí"
        heading={<h2 className="sidebar__title"><Wallet size={19} aria-hidden="true" />Bản kê chi phí toàn nhóm</h2>}
        summary={budgetSummary}
      >
        {(mealCount > 0 || plan.budget?.items?.length > 0) && <>
          {mealCount > 0 && <p className="meal-ledger">
            Đã chọn quán cho {mealCount} bữa. Dự toán gồm {plan.budget.quantity_basis.person_meals} suất ăn cho cả nhóm.
            {plan.days.some(d => d.stops.some(s => s.purpose === 'cafe')) && ' Cà phê được tính riêng ở chi phí khác.'}
          </p>}
          <div className="cost-list">
            {plan.budget?.items?.map((item) => {
              const isUnavailable = item.evidence_level === 'unavailable' || item.amount_range_vnd === null;
              const isNotApplicable = item.evidence_level === 'not_applicable';
              const unit = COST_UNITS[item.unit];
              const unitLabel = unit?.quantity ?? item.unit;
              const quantityLabel = item.quantity != null && (unit || !/^\d/.test(unitLabel))
                ? `${item.quantity.toLocaleString('vi-VN')} ${unitLabel}`
                : unitLabel;

              return (
                <div key={item.cost_id} className="cost-row">
                  <div style={{ minWidth: 0, flex: 1, paddingRight: '8px' }}>
                    <div
                      className="cost-row__name"
                      style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                    >
                      {costLabel(item.cost_id, item)}
                    </div>
                    <span className="cost-row__sub">
                      {quantityLabel}
                      {unit && item.unit_price_range_vnd && !isUnavailable && !isNotApplicable && (
                        <> · {formatRange(item.unit_price_range_vnd)}/{unit.price}</>
                      )}
                    </span>
                  </div>

                  <div className="cost-row__price">
                    {isUnavailable ? (
                      <span className="chip--muted">
                        Chưa có dữ liệu
                      </span>
                    ) : isNotApplicable ? (
                      <span style={{ color: 'var(--ink-muted)', fontSize: '12.5px' }}>
                        Không áp dụng (0đ)
                      </span>
                    ) : (
                      formatRange(item.amount_range_vnd)
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>}
      </ResultDetails>

      {(!!plan.warnings?.length || findings.length > 0) && (
        <div className="validator">
          <h3>Lưu ý cho chuyến đi</h3>
          {plan.warnings?.length > 0 && <ul className="finding-list">
            {plan.warnings.map((item, i) => <li key={i}>{item.message}</li>)}
          </ul>}
          {findings.length > 0 && (
            <ul className="finding-list">
              {findings.map((finding, index) => (
                <li key={`${finding.code}-${index}`}>
                  <strong>{finding.message}</strong>
                  <p>{findingGuidance[finding.code] ?? finding.requirement ?? 'Rà soát điều kiện chuyến đi rồi tính lại lịch trình.'}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {/* Toggle Sources & Assumptions Details */}
      <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--line)' }}>
        <button
          type="button"
          className="validator__toggle"
          aria-expanded={showSourcesDetails}
          onClick={() => setShowSourcesDetails(!showSourcesDetails)}
        >
          <ChevronRight
            size={15}
            style={{
              transform: showSourcesDetails ? 'rotate(90deg)' : 'none',
              transition: 'transform var(--t)',
            }}
          />
          <span>{showSourcesDetails ? 'Thu gọn căn cứ & giả định' : 'Xem căn cứ nguồn & giả định'}</span>
        </button>

        {showSourcesDetails && (
          <div style={{ marginTop: '8px', fontSize: '12.5px', color: 'var(--ink-2)' }}>
            {plan.assumptions && plan.assumptions.length > 0 && (
              <div style={{ marginBottom: '8px' }}>
                <strong style={{ color: 'var(--ink)' }}>Giả định tính toán:</strong>
                <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                  {plan.assumptions.map((a) => (
                    <li key={a.assumption_id} style={{ marginTop: '2px' }}>
                      {a.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {plan.sources && plan.sources.length > 0 && (
              <div>
                <strong style={{ color: 'var(--ink)' }}>Nguồn tham chiếu:</strong>
                <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                  {plan.sources.map((s) => (
                    <li key={s.id} style={{ marginTop: '2px' }}>
                      {s.url && /^https?:\/\//i.test(s.url)
                        ? <a href={s.url}>{s.attribution || s.provider}</a>
                        : s.attribution || s.provider}
                      {s.source_updated_at && ' · Cập nhật ' + new Date(s.source_updated_at).toLocaleDateString('vi-VN')}
                      {s.retrieved_at && ' · Truy vấn ' + new Date(s.retrieved_at).toLocaleDateString('vi-VN')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export Action */}
      <button className="btn-export" onClick={onExport} type="button">
        <Download size={16} />
        <span>Xuất hồ sơ hành trình (JSON)</span>
      </button>
    </div>
  );

  return (
    <div
      className={`plan-result ${hasMap ? 'plan-result--visual-2d' : ''}`}
      aria-busy={isRecalculating}
    >
      <section className="route-header">
        {isNinhBinh && <img src="/images/ninh_binh_hero.jpg" alt="" />}
        <div>
          <p>{request.trip_type === 'round_trip' ? 'Khứ hồi' : 'Một chiều'} · {request.days} ngày · {request.travelers} người</p>
          <h1>{originName} → {destName}</h1>
          <div className="hero__badges">
            <span>{isLiveMode ? 'Dữ liệu trực tiếp' : 'Dữ liệu mẫu'}</span>
            {usedFallback && <span role="status">Lịch dự phòng · Kiểm tra cảnh báo</span>}
            <span>{feasibilityBadgeLabel}{qaLabel(plan.feasibility)}</span>
            <span>{statusBadgeLabel}{qaLabel(plan.status)}</span>
            {isRetainedPreviousPlan && <strong>Kết quả lượt tính trước đó</strong>}
          </div>
        </div>
        <a href="#ledger" onClick={e => {
          e.preventDefault();
          document.getElementById('ledger')?.scrollIntoView({block: 'start'});
          document.getElementById('ledger')?.focus({preventScroll: true});
        }}>
          <span>{plan.budget.total_range_vnd ? 'Dự toán cả nhóm' : 'Chưa đủ giá'} ↓</span>
          <strong>{formatRange(plan.budget.total_range_vnd)}</strong>
          <span>Ngân sách {formatVnd(request.budget_vnd)}</span>
        </a>
      </section>
      {controls}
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
      {activeDay && <div className="result-navigation">
        <div className="days-switch" role="group" aria-label="Chọn ngày trong lịch trình">
          {plan.days.map(day => (
            <button key={day.day_number} type="button" aria-pressed={activeDay.day_number === day.day_number}
              className="day-tab" onClick={() => handleSelectDay(day.day_number)}>
              <CalendarDays size={17} aria-hidden="true" />
              Ngày {day.day_number}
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
            role="tab"
            aria-selected={viewMode === 'visual2d'}
            tabIndex={hasMap ? 0 : -1}
            data-testid="view-mode-visual2d"
            className={`result-view-tab ${viewMode === 'visual2d' ? 'is-active' : ''}`}
            onClick={() => setViewMode('visual2d')}
          >
            <MapIcon size={15} aria-hidden="true" />
            Bản đồ 2D
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            tabIndex={hasMap ? -1 : 0}
            data-testid="view-mode-list"
            onClick={() => {
              setMapSelection(null);
              setMapActiveStopId(null);
              setViewMode('list');
            }}
            className={`result-view-tab ${viewMode === 'list' ? 'is-active' : ''}`}
          >
            <List size={15} aria-hidden="true" />
            Danh sách
          </button>
        </div>
      </div>}
      {/* Main Grid: 50/50 trong chế độ Bản đồ 2D, hoặc (1fr | 380px) trong chế độ Danh sách */}
      <div className={`layout ${hasMap ? 'layout--visual-2d' : ''}`}>
        {/* The map follows the summary on small screens and stays beside the timeline on desktop. */}
        <section style={{ minWidth: 0 }}>
          {activeDay && <article className="trip-brief" aria-label="Phương tiện và hướng dẫn hành trình">
            <ResultDetails
              label="chi tiết hành trình"
              heading={<h2><Navigation size={18} aria-hidden="true" />Phương tiện, điểm đón/trả &amp; khung giờ dự kiến</h2>}
              summary={
                <div className="trip-brief__modes">
                  {!sameProvince && (
                    <div className="trip-mode-pill">
                      <span className="trip-mode-pill__icon">
                        {renderModeIcon(plan.transport?.intercity?.selected_mode || 'car')}
                      </span>
                      <div className="trip-mode-pill__title">
                        Di chuyển liên tỉnh: <strong>{intercityLabel}</strong>
                      </div>
                    </div>
                  )}
                  <div className="trip-mode-pill">
                    <span className="trip-mode-pill__icon">
                      {renderModeIcon(plan.transport?.local?.selected_mode || 'car')}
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

          {activeDay && (
            <div>
              <section className="day-summary" aria-labelledby="day-heading">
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
                  <span><MapPin size={16} aria-hidden="true" />{activeDay.stops.length} điểm dừng chân</span>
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
                    onSelect={setMapSelection}
                    onActiveStopChange={setMapActiveStopId}
                  />
                </aside>
              )}

              {/* 8. Timeline Sequence (3 Columns: Time | Rail + Dot | Card) */}
              <ol className="timeline">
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

                  const isStopHighlighted = hasMap && (mapSelection
                    ? mapSelection.kind === 'stop' && mapSelection.id === stop.stop_id
                    : mapActiveStopId === stop.stop_id);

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
                              (connectingLeg?.mode === 'motorbike'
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
                                request.constraints.day_start > '06:30' &&
                                onQuickReplan && (
                                  <div className="tl-early-tip">
                                    <span>
                                      Chợ họp sung nhất 05:30–07:30 (lịch đang dùng giờ bắt đầu{' '}
                                      {request.constraints.day_start}).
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
                                {renderModeIcon(connectingLeg.mode)}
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
                                    <span>~{legClock.estKm} km tham khảo</span>
                                  ) : null}
                                  {(connectingLeg.distance_meters != null || legClock?.estKm) &&
                                  (connectingLeg.duration_minutes_range || legClock?.refMinutesRange)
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
                                      {connectingLeg.mode === 'motorbike'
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
