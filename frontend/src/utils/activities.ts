import type { ItineraryDay, Stop } from '../types/plan';

export const paceOptions = [
  { value: 'relaxed', label: 'Thư thả', range: '2–3' },
  { value: 'balanced', label: 'Cân bằng', range: '3–4' },
  { value: 'intensive', label: 'Khám phá tối đa', range: '4–5' },
] as const;

export function activityLabel(stop: Stop) {
  if (stop.purpose === 'meal') {
    return stop.meal_slot
      ? { breakfast: 'Ăn sáng', lunch: 'Ăn trưa', dinner: 'Ăn tối' }[stop.meal_slot]
      : 'Ăn uống';
  }
  if (stop.purpose === 'cafe') return 'Cà phê';
  if (stop.purpose === 'evening') return 'Buổi tối';
  return 'Tham quan';
}

function duration(minutes: number | null) {
  if (minutes == null) return 'Chưa rõ';
  if (minutes < 60) return minutes + ' phút';
  const rest = minutes % 60;
  return Math.floor(minutes / 60) + ' giờ' + (rest ? ' ' + rest + '′' : '');
}

export function dayTotals(day: ItineraryDay) {
  const travel = day.legs.some(leg => !leg.duration_minutes_range)
    ? null
    : day.legs.reduce((sum, leg) =>
      sum + (leg.duration_minutes_range?.upper ?? 0) + leg.buffer_minutes, 0);
  let food = 0, visits = 0, rest = 0;
  for (const stop of day.stops) {
    if (stop.kind === 'break') rest += stop.visit_minutes;
    else if (stop.purpose === 'meal' || stop.purpose === 'cafe') food += stop.visit_minutes;
    else if (stop.kind === 'poi') visits += stop.visit_minutes;
  }
  return [
    { key: 'travel', label: 'Di chuyển', value: duration(travel) },
    { key: 'visits', label: 'Tham quan', value: duration(visits) },
    { key: 'food', label: 'Ăn uống', value: duration(food) },
    { key: 'rest', label: 'Nghỉ', value: duration(rest) },
  ] as const;
}
