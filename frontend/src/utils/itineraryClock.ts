import { activityLabel } from './activities';
import { ItineraryDay, Leg, PlanResponse, Stop } from '../types/plan';

export interface ClockProjectedStop {
  arrival: string | null;
  departure: string | null;
  arrivalMin?: number | null;
  departureMin?: number | null;
  estimated: boolean;
}

export interface ClockProjectedLeg {
  departure: string | null;
  arrival: string | null;
  departureMin?: number | null;
  arrivalMin?: number | null;
  estimated: boolean;
  refMinutesRange: { lower: number; upper: number } | null;
  estKm: number | null;
  boardingRunClock?: string | null;
}

export interface MapStopEntry {
  stop: Stop;
  latLng: [number, number];
  arrivalMin: number;
  departureMin: number;
  arrivalLabel: string;
  departureLabel: string;
  poiIndex: number | null;
}

export interface MapLegEntry {
  leg: Leg;
  fromStop: MapStopEntry;
  toStop: MapStopEntry;
  fromLatLng: [number, number];
  toLatLng: [number, number];
  startMin: number;
  endMin: number;
  startLabel: string;
  endLabel: string;
  mode: string;
  scope: 'intercity' | 'local';
  isSameLocationZeroMove: boolean;
  distanceKm: number;
  path: TravelPath;
}

export interface SegmentCameraTarget {
  segmentKey: string;
  boundsPoints: [number, number][];
  maxZoom: number;
}

export type PlaybackStepKind = 'pre_move' | 'moving' | 'at_stop_hold';

export interface PlaybackStep {
  id: string;
  kind: PlaybackStepKind;
  durationMs: number;
  startMin: number;
  endMin: number;
  stopId: string | null;
  legId: string | null;
  path?: TravelPath;
  mode: string;
  fromLatLng: [number, number];
  toLatLng: [number, number];
  phaseBadge: string;
  headline: string;
  subline: string;
}

export interface DayMapTimeline {
  dayNumber: number;
  stops: MapStopEntry[];
  legs: MapLegEntry[];
  dayStartMin: number;
  dayEndMin: number;
}

export type ClockActivityPhase = 'moving' | 'at_stop' | 'waiting';

export interface ClockActivityState {
  phase: ClockActivityPhase;
  currentMin: number;
  formattedTime: string;
  periodLabel: string;
  headline: string;
  subline: string;
  activeStopId: string | null;
  activeLegId: string | null;
  vehicleLatLng: [number, number] | null;
  vehicleMode: string;
  legProgress: number;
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

export function modeLabelVi(mode: string, customLabel?: string | null): string {
  if (mode === 'other' && customLabel) return customLabel;
  return MODE_LABELS_VI[mode] ?? mode;
}

export function isBicycleCustomLabel(label?: string | null): boolean {
  if (!label) return false;
  const norm = label
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return /\b(xe dap|dap xe|dap|bicycle|bike|cycle|cycling)\b/.test(norm);
}

const MINUTES_PER_DAY = 24 * 60;
const CLOCK_WITH_DAY_OFFSET_RE = /^(\d{1,2}):(\d{2})(?:\s*\(\+(\d+)\s*ngày\))?$/;

export function clockToMinutes(clock: string | null | undefined): number | null {
  if (!clock) return null;
  const match = CLOCK_WITH_DAY_OFFSET_RE.exec(clock.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  const extraDays = match[3] ? Number(match[3]) : 0;
  if (h < 0 || h > 23 || m < 0 || m > 59 || extraDays < 0) {
    return null;
  }
  return extraDays * MINUTES_PER_DAY + h * 60 + m;
}

export function minutesToTimeOfDay(total: number): string {
  const safe = Math.max(0, Math.round(total));
  const mod = safe % MINUTES_PER_DAY;
  const h = Math.floor(mod / 60);
  const m = mod % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function minutesToClock(total: number): string {
  const safe = Math.max(0, Math.round(total));
  const dayOffset = Math.floor(safe / MINUTES_PER_DAY);
  const hhmm = minutesToTimeOfDay(safe);
  return dayOffset > 0 ? `${hhmm} (+${dayOffset} ngày)` : hhmm;
}

export function periodOfDayVi(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const mod = safe % MINUTES_PER_DAY;
  const dayOffset = Math.floor(safe / MINUTES_PER_DAY);
  let period = 'Buổi tối';
  if (mod < 11 * 60) period = 'Buổi sáng';
  else if (mod < 13 * 60 + 30) period = 'Buổi trưa';
  else if (mod < 18 * 60) period = 'Buổi chiều';
  return dayOffset > 0 ? `${period} (+${dayOffset} ngày)` : period;
}

export function lonLatToLatLng(coords: [number, number]): [number, number] {
  return [coords[1], coords[0]];
}

export function approxDistanceKm(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLon = (b[1] - a[1]) * rad;
  const lat1 = a[0] * rad;
  const lat2 = b[0] * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function computeBearingDeg(from: [number, number], to: [number, number]): number {
  const rad = Math.PI / 180;
  const dLon = (to[1] - from[1]) * rad;
  const lat1 = from[0] * rad;
  const lat2 = to[0] * rad;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

type LatLng = [number, number];

export interface TravelPath {
  points: LatLng[];
  cumulative: number[];
  routed: boolean;
  referenceRoad?: boolean;
  flightArc?: boolean;
}

// Smooth quadratic arc for simulated flights. Bows deterministically eastward for N-S routes
// (or southward/northward for E-W routes) so both directions share a realistic Vietnam corridor
// without cutting across Laos or Cambodia.
export function buildFlightArcPoints(start: LatLng, end: LatLng, segments = 40): LatLng[] {
  const midLat = (start[0] + end[0]) / 2;
  const midLon = (start[1] + end[1]) / 2;
  const cosLat = Math.max(0.2, Math.cos((midLat * Math.PI) / 180));
  const dx = (end[1] - start[1]) * cosLat;
  const dy = end[0] - start[0];
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) return [start, end];

  let ctrlLat = midLat;
  let ctrlLon = midLon;
  if (Math.abs(dy) >= Math.abs(dx)) {
    const bend = Math.min(4.8, Math.max(0.5, dist * 0.46));
    ctrlLon = midLon + bend / cosLat;
  } else {
    const bend = Math.min(2.4, Math.max(0.3, dist * 0.25));
    if (midLat < 12) {
      ctrlLat = midLat - bend;
      ctrlLon = midLon + (bend * 0.35) / cosLat;
    } else {
      ctrlLat = midLat + bend;
    }
  }

  const points: LatLng[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const inv = 1 - t;
    points.push([
      inv * inv * start[0] + 2 * inv * t * ctrlLat + t * t * end[0],
      inv * inv * start[1] + 2 * inv * t * ctrlLon + t * t * end[1],
    ]);
  }
  return points;
}

// ORS JSON uses delta-encoded latitude/longitude pairs at 1e-5 degree precision.
// Reject truncated, oversized or geographically impossible geometry as a whole.
function decodePath(encoded: string): LatLng[] {
  if (encoded.length > 500_000) return [];
  let cursor = 0;
  function delta(): number {
    let value = 0;
    for (let shift = 0; shift <= 25 && cursor < encoded.length; shift += 5) {
      const digit = encoded.charCodeAt(cursor++) - 63;
      if (digit < 0 || digit > 63) return NaN;
      value += (digit & 31) * 2 ** shift;
      if (digit < 32) return value & 1 ? -(value + 1) / 2 : value / 2;
    }
    return NaN;
  }
  const points: LatLng[] = [];
  let lat = 0;
  let lon = 0;
  while (cursor < encoded.length) {
    lat += delta();
    lon += delta();
    if (!(Math.abs(lat) <= 9e6 && Math.abs(lon) <= 18e6)) return [];
    points.push([lat / 1e5, lon / 1e5]);
  }
  return points;
}

export function travelPath(leg: Leg, start: LatLng, end: LatLng): TravelPath {
  const hasPolyline = typeof leg.route_polyline === 'string';
  const decoded = hasPolyline ? decodePath(leg.route_polyline!) : [];
  const isReferenceRoadCandidate =
    leg.route_support === 'unavailable' &&
    leg.scope === 'intercity' &&
    (leg.mode === 'coach' || leg.mode === 'motorbike');
  // ORS may snap a POI to a nearby road. Ignore reversed or unrelated paths.
  // For unrouted intercity road references (coach/motorbike), allow a wider hub-to-center snap
  // when the geometry still travels in the requested direction.
  const validGeometry = decoded.length >= 2 && (
    leg.route_support === 'supported'
      ? approxDistanceKm(start, decoded[0]) <= 2 && approxDistanceKm(end, decoded[decoded.length - 1]) <= 2
      : isReferenceRoadCandidate &&
        approxDistanceKm(start, decoded[0]) <= 20 &&
        approxDistanceKm(end, decoded[decoded.length - 1]) <= 20 &&
        approxDistanceKm(start, decoded[0]) <= approxDistanceKm(start, decoded[decoded.length - 1])
  );
  const routed = validGeometry && leg.route_support === 'supported';
  const referenceRoad = validGeometry && isReferenceRoadCandidate;
  const flightArc = !validGeometry && leg.mode === 'flight';
  const points = validGeometry ? decoded : flightArc ? buildFlightArcPoints(start, end) : [start, end];
  const cumulative = [0];
  for (let i = 1; i < points.length; i++) {
    cumulative.push(cumulative[i - 1] + approxDistanceKm(points[i - 1], points[i]));
  }
  if (validGeometry && cumulative[cumulative.length - 1] === 0) {
    return { points: [start, end], cumulative: [0, approxDistanceKm(start, end)], routed: false };
  }
  return {
    points,
    cumulative,
    routed,
    ...(referenceRoad ? { referenceRoad: true } : {}),
    ...(flightArc ? { flightArc: true } : {}),
  };
}

// Scrubbing and animated playback share the same distance-based clock.
export function positionOnPath(path: TravelPath, progress: number) {
  const { points, cumulative } = path;
  let lo = 0;
  let hi = points.length - 1;
  const target = Math.min(1, Math.max(0, progress)) * cumulative[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (cumulative[mid] < target) lo = mid;
    else hi = mid;
  }
  const fraction = (target - cumulative[lo]) / (cumulative[hi] - cumulative[lo] || 1);
  const a = points[lo];
  const b = points[hi];
  const point: LatLng = [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
  return { point, next: hi, bearing: computeBearingDeg(a, b) };
}

function isValidCoordinates(coords: [number, number] | null | undefined): coords is [number, number] {
  return (
    Array.isArray(coords) &&
    coords.length === 2 &&
    Number.isFinite(coords[0]) &&
    Number.isFinite(coords[1]) &&
    Math.abs(coords[0]) <= 180 &&
    Math.abs(coords[1]) <= 90
  );
}

export function resolveStopCoordinates(
  stop: Stop,
  allStops: Stop[],
  plan: PlanResponse
): [number, number] | null {
  if (isValidCoordinates(stop.coordinates)) {
    return lonLatToLatLng(stop.coordinates);
  }
  if (stop.location_ref_stop_id) {
    const refStop = allStops.find((s) => s.stop_id === stop.location_ref_stop_id);
    if (refStop && isValidCoordinates(refStop.coordinates)) {
      return lonLatToLatLng(refStop.coordinates);
    }
  }
  const origCoords = plan.resolved_locations?.origin?.coordinates;
  const destCoords = plan.resolved_locations?.destination?.coordinates;
  if (stop.kind === 'origin_anchor' && isValidCoordinates(origCoords)) {
    return lonLatToLatLng(origCoords);
  }
  if (
    (stop.kind === 'destination_anchor' || stop.kind === 'stay_area_anchor') &&
    isValidCoordinates(destCoords)
  ) {
    return lonLatToLatLng(destCoords);
  }
  return null;
}

/**
 * Separates overlapping markers slightly (e.g. a lunch break anchored at the same coordinate as a POI)
 * while preserving the primary coordinates for the first marker at that spot.
 */
function spreadDuplicateLatLng(
  items: Array<{ stop: Stop; rawLatLng: [number, number] }>
): [number, number][] {
  const placed: [number, number][] = [];
  const result: [number, number][] = [];

  for (const item of items) {
    const [baseLat, baseLon] = item.rawLatLng;
    let collisionCount = 0;
    for (const prev of placed) {
      if (Math.abs(prev[0] - baseLat) < 0.00025 && Math.abs(prev[1] - baseLon) < 0.00025) {
        collisionCount += 1;
      }
    }
    placed.push(item.rawLatLng);

    if (collisionCount === 0) {
      result.push(item.rawLatLng);
    } else {
      const angleRad = ((collisionCount * 65) % 360) * (Math.PI / 180);
      const radius = 0.0011;
      result.push([
        baseLat + Math.sin(angleRad) * radius,
        baseLon + Math.cos(angleRad) * radius,
      ]);
    }
  }

  return result;
}

export function buildDayMapTimeline(
  day: ItineraryDay | undefined,
  plan: PlanResponse,
  stopClocks: Record<string, ClockProjectedStop>,
  legClocks: Record<string, ClockProjectedLeg>,
  defaultDayStart: string
): DayMapTimeline {
  const dayNumber = day?.day_number ?? 1;
  if (!day || !day.stops?.length) {
    const fallbackStart = clockToMinutes(defaultDayStart) ?? 7 * 60;
    return {
      dayNumber,
      stops: [],
      legs: [],
      dayStartMin: fallbackStart,
      dayEndMin: fallbackStart + 60,
    };
  }

  const withCoords: Array<{ stop: Stop; rawLatLng: [number, number] }> = [];
  for (const stop of day.stops) {
    const latLng = resolveStopCoordinates(stop, day.stops, plan);
    if (latLng) {
      withCoords.push({ stop, rawLatLng: latLng });
    }
  }

  if (withCoords.length === 0) {
    const fallbackStart = clockToMinutes(defaultDayStart) ?? 7 * 60;
    return {
      dayNumber,
      stops: [],
      legs: [],
      dayStartMin: fallbackStart,
      dayEndMin: fallbackStart + 60,
    };
  }

  const spreadLatLngs = spreadDuplicateLatLng(withCoords);
  const fallbackClock = clockToMinutes(defaultDayStart) ?? 7 * 60;
  let runningCursor = fallbackClock;
  let poiCounter = 0;
  const legByTo = new Map<string, Leg>();
  for (const leg of day.legs || []) {
    legByTo.set(leg.to_stop_id, leg);
  }

  const mapStops: MapStopEntry[] = withCoords.map((item, idx) => {
    const { stop } = item;
    const projected = stopClocks[stop.stop_id];
    const arrivalStr = projected?.arrival ?? stop.arrival_time ?? stop.departure_time ?? null;
    const incomingLeg = idx > 0 ? legByTo.get(stop.stop_id) : undefined;
    const fallbackArr =
      incomingLeg?.duration_minutes_range != null
        ? runningCursor + incomingLeg.duration_minutes_range.upper + (incomingLeg.buffer_minutes || 0)
        : runningCursor;
    const arrMin = projected?.arrivalMin ?? clockToMinutes(arrivalStr) ?? fallbackArr;
    const depStr = projected?.departure ?? stop.departure_time ?? null;
    const parsedDep = projected?.departureMin ?? clockToMinutes(depStr);
    const depMin =
      parsedDep !== null && parsedDep >= arrMin
        ? parsedDep
        : arrMin + Math.max(0, stop.visit_minutes || 0);

    runningCursor = Math.max(runningCursor, depMin);
    const poiIndex = stop.kind === 'poi' && stop.purpose !== 'meal' && stop.purpose !== 'cafe' ? ++poiCounter : null;

    return {
      stop,
      latLng: spreadLatLngs[idx],
      arrivalMin: arrMin,
      departureMin: depMin,
      arrivalLabel: arrivalStr ?? minutesToClock(arrMin),
      departureLabel: depStr ?? minutesToClock(depMin),
      poiIndex,
    };
  });

  const stopById = new Map<string, MapStopEntry>();
  for (const entry of mapStops) {
    stopById.set(entry.stop.stop_id, entry);
  }

  const mapLegs: MapLegEntry[] = [];
  for (const leg of day.legs || []) {
    const fromStop = stopById.get(leg.from_stop_id);
    const toStop = stopById.get(leg.to_stop_id);
    if (!fromStop || !toStop) continue;

    const legClock = legClocks[leg.leg_id];
    const startStr = legClock?.departure ?? leg.departure_time ?? fromStop.departureLabel;
    const endStr = legClock?.arrival ?? leg.arrival_time ?? toStop.arrivalLabel;

    const isSameLocationZeroMove = Boolean(
      leg.distance_meters === 0 &&
        leg.duration_minutes_range?.upper === 0 &&
        leg.buffer_minutes === 0
    );

    const startMin = legClock?.departureMin ?? clockToMinutes(startStr) ?? fromStop.departureMin;
    let endMin = legClock?.arrivalMin ?? clockToMinutes(endStr) ?? toStop.arrivalMin;
    if (endMin <= startMin && leg.duration_minutes_range && !isSameLocationZeroMove) {
      endMin = startMin + leg.duration_minutes_range.upper + (leg.buffer_minutes || 0);
    } else if (endMin < startMin) {
      endMin = startMin;
    }

    const distanceKm =
      leg.distance_meters != null
        ? leg.distance_meters / 1000
        : approxDistanceKm(fromStop.latLng, toStop.latLng);


    mapLegs.push({
      leg,
      fromStop,
      toStop,
      fromLatLng: fromStop.latLng,
      toLatLng: toStop.latLng,
      startMin,
      endMin,
      startLabel: minutesToClock(startMin),
      endLabel: minutesToClock(endMin),
      mode: leg.mode,
      scope: leg.scope,
      isSameLocationZeroMove,
      distanceKm,
      path: travelPath(leg, fromStop.latLng, toStop.latLng),
    });
  }

  const allStarts = [
    ...mapStops.map((s) => s.arrivalMin),
    ...mapLegs.map((l) => l.startMin),
  ];
  const allEnds = [
    ...mapStops.map((s) => s.departureMin),
    ...mapLegs.map((l) => l.endMin),
  ];

  const dayStartMin = Math.min(...allStarts);
  const rawEnd = Math.max(...allEnds);
  const dayEndMin = Math.max(dayStartMin + 30, rawEnd);

  return {
    dayNumber,
    stops: mapStops,
    legs: mapLegs,
    dayStartMin,
    dayEndMin,
  };
}

function stopActivityHeadline(entry: MapStopEntry): string {
  const { stop } = entry;
  if (stop.purpose && stop.purpose !== 'visit') return activityLabel(stop) + ' · ' + stop.name;
  switch (stop.kind) {
    case 'poi':
      return `Đang tham quan · ${stop.name}`;
    case 'break':
      return `Nghỉ tại chỗ · ${stop.name}`;
    case 'stay_area_anchor':
      return `Lưu trú · ${stop.name}`;
    case 'origin_anchor':
      return `Mốc hành trình · ${stop.name}`;
    default:
      return `Điểm đón / trả · ${stop.name}`;
  }
}

function stopActivitySubline(entry: MapStopEntry): string {
  if (entry.stop.visit_minutes > 0) {
    return `${entry.arrivalLabel} – ${entry.departureLabel} (${entry.stop.visit_minutes} phút)`;
  }
  return `Mốc thời gian ${entry.arrivalLabel}`;
}

export function evaluateClockAtMinute(
  timeline: DayMapTimeline,
  currentMin: number,
  customIntercityLabel?: string | null,
  customLocalLabel?: string | null,
  pinnedStopId?: string | null
): ClockActivityState {
  const clamped = Math.max(timeline.dayStartMin, Math.min(timeline.dayEndMin, Math.round(currentMin)));
  const formattedTime = minutesToTimeOfDay(clamped);
  const periodLabel = periodOfDayVi(clamped);

  if (timeline.stops.length === 0) {
    return {
      phase: 'waiting',
      currentMin: clamped,
      formattedTime,
      periodLabel,
      headline: 'Chưa có tọa độ điểm dừng trong ngày',
      subline: 'Không có dữ liệu định vị cho ngày này',
      activeStopId: null,
      activeLegId: null,
      vehicleLatLng: null,
      vehicleMode: 'car',
      legProgress: 0,
    };
  }

  // Prefer the selected stop at a shared arrival/departure minute.
  if (pinnedStopId) {
    const pinned = timeline.stops.find(
      (s) => s.stop.stop_id === pinnedStopId && clamped >= s.arrivalMin && clamped <= s.departureMin
    );
    if (pinned) {
      return {
        phase: 'at_stop',
        currentMin: clamped,
        formattedTime,
        periodLabel,
        headline: stopActivityHeadline(pinned),
        subline: stopActivitySubline(pinned),
        activeStopId: pinned.stop.stop_id,
        activeLegId: null,
        vehicleLatLng: pinned.latLng,
        vehicleMode: timeline.legs[0]?.mode || 'car',
        legProgress: 0,
      };
    }
  }

  // 1. Check if currently traveling on a leg
  for (const mapLeg of timeline.legs) {
    if (!mapLeg.isSameLocationZeroMove && mapLeg.endMin > mapLeg.startMin) {
      if (clamped >= mapLeg.startMin && clamped < mapLeg.endMin) {
        const progress = Math.max(
          0,
          Math.min(1, (clamped - mapLeg.startMin) / (mapLeg.endMin - mapLeg.startMin))
        );
        const { point } = positionOnPath(mapLeg.path, progress);
        const modeText = modeLabelVi(
          mapLeg.mode,
          mapLeg.scope === 'intercity' ? customIntercityLabel : customLocalLabel
        );
        const scopeText = mapLeg.scope === 'intercity' ? 'Chặng liên tỉnh' : 'Chặng nội vùng';
        return {
          phase: 'moving',
          currentMin: clamped,
          formattedTime,
          periodLabel,
          headline: `Đang di chuyển (${modeText}) → ${mapLeg.toStop.stop.name}`,
          subline: `${scopeText} · ${mapLeg.startLabel} → ${mapLeg.endLabel}`,
          activeStopId: null,
          activeLegId: mapLeg.leg.leg_id,
          vehicleLatLng: point,
          vehicleMode: mapLeg.mode,
          legProgress: progress,
        };
      }
    }
  }

  // 2. Check if currently at a stop (prefer non-zero visit stops first on exact boundary)
  const matchingStops = timeline.stops.filter(
    (s) => clamped >= s.arrivalMin && clamped <= s.departureMin
  );
  if (matchingStops.length > 0) {
    const preferred =
      matchingStops.find((s) => s.departureMin > s.arrivalMin && clamped < s.departureMin) ??
      matchingStops[matchingStops.length - 1];
    return {
      phase: 'at_stop',
      currentMin: clamped,
      formattedTime,
      periodLabel,
      headline: stopActivityHeadline(preferred),
      subline: stopActivitySubline(preferred),
      activeStopId: preferred.stop.stop_id,
      activeLegId: null,
      vehicleLatLng: preferred.latLng,
      vehicleMode: timeline.legs[0]?.mode || 'car',
      legProgress: 0,
    };
  }

  // 3. Gap / buffer between stops
  let previousStop = timeline.stops[0];
  let nextStop: MapStopEntry | null = null;
  for (const s of timeline.stops) {
    if (s.departureMin <= clamped) {
      previousStop = s;
    } else if (!nextStop && s.arrivalMin > clamped) {
      nextStop = s;
    }
  }

  if (clamped >= timeline.stops[timeline.stops.length - 1].departureMin) {
    const lastStop = timeline.stops[timeline.stops.length - 1];
    return {
      phase: 'at_stop',
      currentMin: clamped,
      formattedTime,
      periodLabel,
      headline: stopActivityHeadline(lastStop),
      subline: stopActivitySubline(lastStop),
      activeStopId: lastStop.stop.stop_id,
      activeLegId: null,
      vehicleLatLng: lastStop.latLng,
      vehicleMode: timeline.legs[timeline.legs.length - 1]?.mode || 'car',
      legProgress: 1,
    };
  }

  return {
    phase: 'waiting',
    currentMin: clamped,
    formattedTime,
    periodLabel,
    headline: `Khoảng nghỉ / đệm · ${previousStop.stop.name}`,
    subline: nextStop ? `Chuẩn bị tới ${nextStop.stop.name} lúc ${nextStop.arrivalLabel}` : `Từ ${previousStop.departureLabel}`,
    activeStopId: previousStop.stop.stop_id,
    activeLegId: null,
    vehicleLatLng: previousStop.latLng,
    vehicleMode: timeline.legs[0]?.mode || 'car',
    legProgress: 0,
  };
}

function zoomForDistanceKm(km: number): number {
  if (km < 2) return 16;
  if (km <= 10) return 15;
  if (km <= 35) return 13;
  return 11;
}

export function computeSegmentCameraTarget(
  timeline: DayMapTimeline,
  clockState: ClockActivityState,
  selectedRoute?: MapLegEntry
): SegmentCameraTarget | null {
  if (timeline.stops.length === 0) return null;

  const leg = selectedRoute ?? (clockState.phase === 'moving'
    ? timeline.legs.find(entry => entry.leg.leg_id === clockState.activeLegId)
    : undefined);
  if (leg) {
    if (leg.isSameLocationZeroMove) {
      return {
        segmentKey: `stop:${leg.fromStop.stop.stop_id}`,
        boundsPoints: [leg.fromLatLng],
        maxZoom: 15,
      };
    }
    return {
      segmentKey: `leg:${leg.leg.leg_id}`,
      boundsPoints: leg.path.points,
      maxZoom: zoomForDistanceKm(leg.distanceKm),
    };
  }

  const targetStopId = clockState.activeStopId;
  const stop =
    (targetStopId ? timeline.stops.find((s) => s.stop.stop_id === targetStopId) : undefined) ??
    timeline.stops[0];

  const outgoingLocal = timeline.legs.find(
    (l) =>
      !l.isSameLocationZeroMove &&
      l.distanceKm <= 22 &&
      l.fromStop.stop.stop_id === stop.stop.stop_id
  );
  if (outgoingLocal) {
    return {
      segmentKey: `stop:${stop.stop.stop_id}`,
      boundsPoints: outgoingLocal.path.points,
      maxZoom: 15,
    };
  }

  const incomingLocal = timeline.legs.find(
    (l) =>
      !l.isSameLocationZeroMove &&
      l.distanceKm <= 22 &&
      l.toStop.stop.stop_id === stop.stop.stop_id
  );
  if (incomingLocal) {
    return {
      segmentKey: `stop:${stop.stop.stop_id}`,
      boundsPoints: incomingLocal.path.points,
      maxZoom: 15,
    };
  }

  return {
    segmentKey: `stop:${stop.stop.stop_id}`,
    boundsPoints: [stop.latLng],
    maxZoom: 13,
  };
}

const PRE_MOVE_HOLD_MS = 650;
const POST_ARRIVE_HOLD_MS = 3000;

function moveDurationMsForLeg(durationMinutes: number): number {
  if (durationMinutes <= 20) return 3500;
  if (durationMinutes <= 60) return 4500;
  return 5500;
}

export function buildDayPlaybackSteps(
  timeline: DayMapTimeline,
  customIntercityLabel?: string | null,
  customLocalLabel?: string | null
): PlaybackStep[] {
  if (timeline.stops.length === 0) return [];

  const steps: PlaybackStep[] = [];
  const firstStop = timeline.stops[0];

  if (timeline.legs.length === 0) {
    steps.push({
      id: `hold-${firstStop.stop.stop_id}`,
      kind: 'at_stop_hold',
      durationMs: POST_ARRIVE_HOLD_MS,
      startMin: firstStop.arrivalMin,
      endMin: firstStop.arrivalMin,
      stopId: firstStop.stop.stop_id,
      legId: null,
      mode: 'car',
      fromLatLng: firstStop.latLng,
      toLatLng: firstStop.latLng,
      phaseBadge: 'Đã đến điểm',
      headline: stopActivityHeadline(firstStop),
      subline: stopActivitySubline(firstStop),
    });
    return steps;
  }

  if (firstStop.stop.visit_minutes > 0) {
    steps.push({
      id: `hold-start-${firstStop.stop.stop_id}`,
      kind: 'at_stop_hold',
      durationMs: POST_ARRIVE_HOLD_MS,
      startMin: firstStop.arrivalMin,
      endMin: firstStop.arrivalMin,
      stopId: firstStop.stop.stop_id,
      legId: null,
      mode: timeline.legs[0]?.mode || 'car',
      fromLatLng: firstStop.latLng,
      toLatLng: firstStop.latLng,
      phaseBadge: 'Đã đến điểm',
      headline: stopActivityHeadline(firstStop),
      subline: stopActivitySubline(firstStop),
    });
  }

  for (const mapLeg of timeline.legs) {
    const modeText = modeLabelVi(
      mapLeg.mode,
      mapLeg.scope === 'intercity' ? customIntercityLabel : customLocalLabel
    );
    const scopeText = mapLeg.scope === 'intercity' ? 'Chặng liên tỉnh' : 'Chặng nội vùng';

    if (!mapLeg.isSameLocationZeroMove && mapLeg.endMin > mapLeg.startMin) {
      steps.push({
        id: `pre-${mapLeg.leg.leg_id}`,
        kind: 'pre_move',
        durationMs: PRE_MOVE_HOLD_MS,
        startMin: mapLeg.startMin,
        endMin: mapLeg.startMin,
        stopId: null,
        legId: mapLeg.leg.leg_id,
        mode: mapLeg.mode,
        fromLatLng: mapLeg.fromLatLng,
        toLatLng: mapLeg.fromLatLng,
        phaseBadge: 'Chuẩn bị khởi hành',
        headline: `Chuẩn bị di chuyển (${modeText}) → ${mapLeg.toStop.stop.name}`,
        subline: `${mapLeg.startLabel} → ${mapLeg.endLabel} · Khởi hành sau giây lát...`,
      });

      steps.push({
        id: `move-${mapLeg.leg.leg_id}`,
        kind: 'moving',
        path: mapLeg.path,
        durationMs: moveDurationMsForLeg(mapLeg.endMin - mapLeg.startMin),
        startMin: mapLeg.startMin,
        endMin: mapLeg.endMin,
        stopId: null,
        legId: mapLeg.leg.leg_id,
        mode: mapLeg.mode,
        fromLatLng: mapLeg.fromLatLng,
        toLatLng: mapLeg.toLatLng,
        phaseBadge: 'Đang di chuyển',
        headline: `Đang di chuyển (${modeText}) → ${mapLeg.toStop.stop.name}`,
        subline: `${scopeText} · ${mapLeg.startLabel} → ${mapLeg.endLabel}`,
      });
    }

    steps.push({
      id: `hold-${mapLeg.toStop.stop.stop_id}-${mapLeg.leg.leg_id}`,
      kind: 'at_stop_hold',
      durationMs: POST_ARRIVE_HOLD_MS,
      startMin: mapLeg.toStop.arrivalMin,
      endMin: mapLeg.toStop.arrivalMin,
      stopId: mapLeg.toStop.stop.stop_id,
      legId: null,
      mode: mapLeg.mode,
      fromLatLng: mapLeg.toStop.latLng,
      toLatLng: mapLeg.toStop.latLng,
      phaseBadge: 'Đã đến điểm',
      headline: stopActivityHeadline(mapLeg.toStop),
      subline: stopActivitySubline(mapLeg.toStop),
    });
  }

  return steps;
}

export function findInitialPlaybackStepIndex(
  steps: PlaybackStep[],
  currentMin: number
): number {
  if (steps.length === 0) return 0;
  const idx = steps.findIndex((s) => s.endMin >= currentMin);
  if (idx === -1 || idx >= steps.length - 1) return 0;
  return idx;
}

export function evaluatePlaybackStep(
  step: PlaybackStep,
  progress01: number
): ClockActivityState {
  const t = Math.max(0, Math.min(1, progress01));
  if (step.kind === 'moving') {
    const curMin = step.startMin + (step.endMin - step.startMin) * t;
    const rounded = Math.round(curMin);
    const vLat = step.fromLatLng[0] + (step.toLatLng[0] - step.fromLatLng[0]) * t;
    const vLon = step.fromLatLng[1] + (step.toLatLng[1] - step.fromLatLng[1]) * t;
    return {
      phase: 'moving',
      currentMin: rounded,
      formattedTime: minutesToTimeOfDay(rounded),
      periodLabel: periodOfDayVi(rounded),
      headline: step.headline,
      subline: step.subline,
      activeStopId: null,
      activeLegId: step.legId,
      vehicleLatLng: step.path ? positionOnPath(step.path, t).point : [vLat, vLon],
      vehicleMode: step.mode,
      legProgress: t,
    };
  }

  if (step.kind === 'pre_move') {
    const rounded = Math.round(step.startMin);
    return {
      phase: 'moving',
      currentMin: rounded,
      formattedTime: minutesToTimeOfDay(rounded),
      periodLabel: periodOfDayVi(rounded),
      headline: step.headline,
      subline: step.subline,
      activeStopId: null,
      activeLegId: step.legId,
      vehicleLatLng: step.fromLatLng,
      vehicleMode: step.mode,
      legProgress: 0,
    };
  }

  const rounded = Math.round(step.startMin);
  return {
    phase: 'at_stop',
    currentMin: rounded,
    formattedTime: minutesToTimeOfDay(rounded),
    periodLabel: periodOfDayVi(rounded),
    headline: step.headline,
    subline: step.subline,
    activeStopId: step.stopId,
    activeLegId: null,
    vehicleLatLng: step.toLatLng,
    vehicleMode: step.mode,
    legProgress: 0,
  };
}
