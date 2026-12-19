import type { BudgetSummary, CostItem, MoneyRange } from '../types/plan';

export function formatVnd(value: number | null | undefined): string {
  return value == null ? 'Chưa có dữ liệu' : value.toLocaleString('vi-VN') + 'đ';
}

export function formatRange(range?: MoneyRange | null): string {
  if (!validRange(range)) return 'Chưa có dữ liệu';
  if (range.lower === range.upper) return formatVnd(range.lower);
  return `${formatVnd(range.lower)} – ${formatVnd(range.upper)}`;
}

export function validRange(range?: MoneyRange | null): range is MoneyRange {
  return !!range && Number.isFinite(range.lower) && Number.isFinite(range.upper)
    && range.lower >= 0 && range.upper >= range.lower;
}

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

export function costLabel(id: string, item?: CostItem): string {
  return COST_LABELS[id] || item?.name || (item && COST_CATEGORY_LABELS[item.category]) || 'Khoản chi phí';
}

export function budgetOverview(budget: BudgetSummary) {
  const { items, total_range_vnd, known_subtotal_range_vnd } = budget;
  // Some no-data responses use ALL as a sentinel, not an actual line item.
  const missing = new Set(budget.missing_cost_ids.filter(id => id !== 'ALL'));
  for (const item of items) {
    if (item.required && item.evidence_level !== 'not_applicable' &&
      (item.evidence_level === 'unavailable' || !validRange(item.amount_range_vnd))) {
      missing.add(item.cost_id);
    }
  }
  const complete = budget.manifest_complete && !missing.size && validRange(total_range_vnd);
  const hasPrices = items.some(item => !missing.has(item.cost_id) && item.evidence_level !== 'not_applicable' &&
    item.evidence_level !== 'unavailable' && validRange(item.amount_range_vnd));
  const known = hasPrices && validRange(known_subtotal_range_vnd) ? known_subtotal_range_vnd : null;
  return {
    missing: [...missing],
    total: complete ? total_range_vnd : null,
    known,
    within: complete || budget.within_budget === false ? budget.within_budget : null,
  };
}

export function groupAmount(items: CostItem[], category: CostItem['category'], missing: string[]): MoneyRange | null {
  const entries = items.filter(item => item.category === category);
  if (!entries.length) return null;
  const sum = { lower: 0, upper: 0 };
  for (const item of entries) {
    if (missing.includes(item.cost_id) || item.evidence_level === 'unavailable' || !validRange(item.amount_range_vnd)) return null;
    sum.lower += item.amount_range_vnd.lower;
    sum.upper += item.amount_range_vnd.upper;
  }
  return sum;
}
