/**
 * SE214 - Multi-Agent Travel Planner
 * TypeScript domain and API v2 definitions based on docs/architecture/api-contract-v1.md
 */

export type TripType = 'round_trip' | 'one_way';

export type IntercityTransportMode = 'suggest' | 'car' | 'motorbike' | 'coach' | 'train' | 'flight' | 'walk' | 'other';
export type LocalTransportMode = 'suggest' | 'car' | 'motorbike' | 'walk' | 'other';

export interface PlaceQuery {
  query: string;
  province?: string | null;
}

export interface ResolvedPlace {
  place_id: string;
  name: string;
  province: string;
  country_code: 'VN';
  coordinates: [number, number]; // [lon, lat]
  source_ids: string[];
}

export interface PreferenceInput<T extends string> {
  preference: T;
  label: string | null;
}

export interface TripConstraints {
  day_start: string; // "HH:mm", e.g. "08:00"
  day_end: string;   // "HH:mm", e.g. "18:00"
  intercity_departure_time?: string | null;
  max_daily_travel_minutes: number; // 30 - 720
  transfer_buffer_minutes: number;  // 0 - 60
  min_break_minutes_per_day: number;// 0 - 180
}

export interface CostPreferences {
  room_people: number; // 1 - 4, default 2
  meals_per_person_per_day: number; // 1 - 3, default 3
}

export interface MoneyRange {
  lower: number; // integer >= 0
  upper: number; // integer >= lower
}

export interface UserPrice {
  range_vnd: MoneyRange;
  assumption: string;
}

export interface PriceAssumptions {
  food_per_person_meal_vnd?: UserPrice | null;
  stay_per_room_night_vnd?: UserPrice | null;
}

export type InterestTag = 'nature' | 'culture' | 'food' | 'family' | 'relaxation' | 'adventure';

export type Pace = 'relaxed' | 'balanced' | 'intensive';

export const PREFERENCE_NOTE_LIMIT = 300;

export type ExtraKind = 'visit' | 'cafe' | 'evening';

export interface PlanRequest {
  interpret_with_gemini?: boolean;
  extra_activity?: {
    day: number;
    kind: ExtraKind;
    baseline: { poi_id: string; visit_minutes: number; purpose: NonNullable<Stop['purpose']>; meal_slot?: Stop['meal_slot'] }[][];
  };
  preference_note?: string;
  pace?: Pace;
  origin: PlaceQuery;
  destination: PlaceQuery;
  trip_type: TripType;
  days: number;       // 1 - 5
  travelers: number;  // 1 - 10
  budget_vnd: number; // integer > 0
  interests: InterestTag[];
  transport: {
    intercity: PreferenceInput<IntercityTransportMode>;
    local: PreferenceInput<LocalTransportMode>;
  };
  constraints: TripConstraints;
  cost_preferences: CostPreferences;
  price_assumptions?: PriceAssumptions | null;
  start_date?: string | null; // "YYYY-MM-DD"
}

// Response Structures
export type PlanStatus = 'complete' | 'partial' | 'no_data';
export type FeasibilityStatus = 'feasible' | 'unverified' | 'infeasible';
export type DataMode = 'live' | 'fixture';

export type RouteSupport = 'supported' | 'unavailable' | 'not_applicable';

export interface ModeSelection {
  requested_mode: string;
  selected_mode: string;
  route_support: RouteSupport;
  reason: string;
}

export type StopKind = 'origin_anchor' | 'destination_anchor' | 'stay_area_anchor' | 'poi' | 'break';

export interface Stop {
  purpose?: 'visit' | 'meal' | 'cafe' | 'evening';
  meal_slot?: 'breakfast' | 'lunch' | 'dinner';
  stop_id: string;
  kind: StopKind;
  place_id: string | null;
  poi_id: string | null;
  location_ref_stop_id: string | null;
  name: string;
  coordinates: [number, number] | null;
  arrival_time: string | null;   // "HH:mm"
  departure_time: string | null; // "HH:mm"
  visit_minutes: number;
  visit_minutes_range: MoneyRange | null;
  estimated_cost_per_person_vnd?: MoneyRange | null;
  estimated_cost_group_vnd?: MoneyRange | null;
  cost_note?: string | null;
  opening_hours: string | null;
  source_ids: string[];
  assumption_ids: string[];
}

export interface Leg {
  route_polyline?: string | null;
  leg_id: string;
  from_stop_id: string;
  to_stop_id: string;
  scope: 'intercity' | 'local';
  mode: string;
  route_support: RouteSupport;
  distance_meters: number | null;
  duration_minutes_range: MoneyRange | null;
  buffer_minutes: number;
  departure_time: string | null;
  arrival_time: string | null;
  source_ids: string[];
  assumption_ids: string[];
}

export interface ItineraryDay {
  available_extras?: ExtraKind[];
  free_time_reason?: string;
  day_number: number;
  date: string | null;
  theme?: string;
  stops: Stop[];
  legs: Leg[];
}

export type CostCategory = 'transport' | 'stay' | 'food' | 'activity' | 'other';
export type EvidenceLevel = 'verified' | 'estimate' | 'unavailable' | 'not_applicable';

export interface CostItem {
  cost_id: string;
  category: CostCategory;
  name?: string; // Display name for UI
  basis_refs: string[];
  required: boolean;
  quantity: number | null;
  unit: string; // 'group_leg' | 'group_trip' | 'room_night' | 'person_meal' | 'person_visit'
  unit_price_range_vnd: MoneyRange | null;
  amount_range_vnd: MoneyRange | null;
  evidence_level: EvidenceLevel;
  source_ids: string[];
  assumption_ids: string[];
}

export interface QuantityBasis {
  room_count: number;
  nights: number;
  person_meals: number;
}

export interface BudgetSummary {
  items: CostItem[];
  quantity_basis: QuantityBasis;
  manifest_complete: boolean;
  missing_cost_ids: string[];
  known_subtotal_range_vnd: MoneyRange;
  total_range_vnd: MoneyRange | null;
  within_budget: boolean | null;
}

export type SourceKind = 'geocoding' | 'poi' | 'route' | 'price' | 'rag' | 'policy';
export type ProvenanceMode = 'live' | 'snapshot' | 'catalog' | 'user';

export interface SourceRef {
  id: string;
  provider: string;
  kind: SourceKind;
  url: string | null;
  retrieved_at: string;
  source_updated_at: string | null;
  attribution: string;
  provenance_mode: ProvenanceMode;
}

export type AssumptionKind = 'timing' | 'access' | 'stay_area' | 'price' | 'quantity' | 'not_applicable';

export interface Assumption {
  assumption_id: string;
  kind: AssumptionKind;
  text: string;
  source_ids: string[];
}

export interface ChunkRef {
  citation_id: string;
  document_id: string;
  chunk_id: string;
  corpus_version: string;
  title: string;
  source_url: string | null;
  license: string;
  source_updated_at: string | null;
  excerpt: string;
}

export interface Explanation {
  explanation_id: string;
  text: string;
  source_ids: string[];
  citation_ids: string[];
  assumption_ids: string[];
}

export interface Violation {
  code: string;
  affected_refs: string[];
  observed: Record<string, unknown>;
  limit: Record<string, unknown>;
  message: string;
}

export interface UnknownRequirement {
  code: string;
  affected_refs: string[];
  requirement: string;
  message: string;
}

export interface SoftScore {
  interest_match: number;
  travel_minutes_upper: number | null;
  budget_upper_vnd: number | null;
}

export interface ValidationReport {
  candidate_id: string;
  feasibility: FeasibilityStatus;
  violations: Violation[];
  unknowns: UnknownRequirement[];
  soft_score: SoftScore;
}

export interface PlanWarning {
  code: string;
  message: string;
  affected_refs: string[];
}

export interface ResourceUsage {
  external_http_calls: number;
  model_calls: number;
  total_tokens: number;
  elapsed_ms: number;
  repair_rounds: number;
  termination_reason: 'accepted' | 'no_progress' | 'repair_limit' | 'resource_limit' | 'no_data';
}

export interface PlanResponse {
  pace?: Pace;
  request_id: string;
  generated_at: string;
  timezone: string;
  status: PlanStatus;
  feasibility: FeasibilityStatus;
  data_mode: DataMode;
  resolved_locations: {
    origin: ResolvedPlace;
    destination: ResolvedPlace;
    relation: 'same_province' | 'cross_province';
  };
  transport: {
    intercity: ModeSelection;
    local: ModeSelection;
  };
  days: ItineraryDay[];
  budget: BudgetSummary;
  sources: SourceRef[];
  assumptions: Assumption[];
  rag_citations: ChunkRef[];
  explanations: Explanation[];
  validation: ValidationReport;
  validation_findings?: Array<Pick<Violation, 'code' | 'message'> & { requirement?: string }>;
  warnings: PlanWarning[];
  resource_usage: ResourceUsage;
}

// Error Envelope format
export type ErrorCode =
  | 'STREAM_RESULT_UNAVAILABLE'
  | 'STREAM_CANCELLED'
  | 'INVALID_INPUT'
  | 'OUTSIDE_VIETNAM'
  | 'LOCATION_AMBIGUOUS'
  | 'REQUEST_LIMIT_REACHED'
  | 'PROVIDER_QUOTA_EXHAUSTED'
  | 'PROVIDER_UNAVAILABLE'
  | 'UPSTREAM_TIMEOUT'
  | 'PROVIDER_TIMEOUT'
  | 'REQUEST_DEADLINE_EXCEEDED'
  | 'RESOURCE_BUDGET_EXHAUSTED'
  | 'INTERNAL_ERROR';

export interface FieldErrorItem {
  field: string;
  message: string;
}

export interface ApiErrorDetail {
  retry_after?: number | null;
  code: ErrorCode;
  message: string;
  retryable: boolean;
  details?: {
    field?: 'origin' | 'destination' | string;
    fields?: string[];
    field_errors?: FieldErrorItem[];
    ambiguous_query?: string;
    suggestions?: AmbiguitySuggestion[];
    retry_after_seconds?: number;
    retry_after_s?: number;
    [key: string]: unknown;
  } | null;
}

export interface ErrorEnvelope {
  request_id: string;
  error: ApiErrorDetail;
}

export interface AmbiguitySuggestion {
  query: string;
  province: string;
  label?: string;
}

export interface ApiError {
  status: number;
  data: ErrorEnvelope;
  retryAfterSeconds?: number;
}

// UI State Management Types
export type UIWorkflowState =
  | 'FORM_INPUT'
  | 'DISAMBIGUATION'
  | 'PLANNING_LOADING'
  | 'PLAN_RESULT'
  | 'ERROR_VIEW';

