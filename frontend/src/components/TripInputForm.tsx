import React, { useState, useEffect } from 'react';
import {
  PlanRequest,
  TripType,
  IntercityTransportMode,
  LocalTransportMode,
  InterestTag,
  TripConstraints,
  CostPreferences,
  PriceAssumptions,
} from '../types/plan';
import { mockFixtures } from '../fixtures';
import { validatePlanRequest, FieldErrors } from '../validation/planRequest';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  MapPinIcon,
  ShieldCheckIcon,
  UsersIcon,
  WalletIcon,
} from './Icons';

interface TripInputFormProps {
  initialValues?: Partial<PlanRequest>;
  onSubmit: (request: PlanRequest) => void;
  onCancel?: () => void;
  onBackToLanding?: () => void;
  isLoading?: boolean;
  variant?: 'page' | 'drawer';
  serverBannerError?: string | null;
  serverFieldErrors?: Record<string, string>;
}

const INTEREST_OPTIONS: Array<{ tag: InterestTag; label: string }> = [
  { tag: 'culture', label: 'Văn hóa & Lịch sử' },
  { tag: 'food', label: 'Ẩm thực địa phương' },
  { tag: 'nature', label: 'Thiên nhiên & Danh thắng' },
  { tag: 'relaxation', label: 'Nghỉ dưỡng & Thư giãn' },
  { tag: 'family', label: 'Gia đình & Trẻ nhỏ' },
  { tag: 'adventure', label: 'Khám phá & Trải nghiệm' },
];

const INTERCITY_LABELS: Record<IntercityTransportMode, string> = {
  suggest: 'Hệ thống gợi ý',
  car: 'Ô tô du lịch',
  coach: 'Xe khách / Limousine',
  train: 'Tàu hỏa',
  motorbike: 'Xe máy',
  flight: 'Máy bay',
  walk: 'Đi bộ',
  other: 'Phương tiện khác',
};

const LOCAL_LABELS: Record<LocalTransportMode, string> = {
  suggest: 'Hệ thống gợi ý',
  car: 'Xe ô tô / Taxi',
  motorbike: 'Xe máy thuê',
  walk: 'Đi bộ / Dạo bộ',
  other: 'Phương tiện khác',
};

export const TripInputForm: React.FC<TripInputFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  onBackToLanding,
  isLoading = false,
  variant = 'page',
  serverBannerError,
  serverFieldErrors,
}) => {
  const defaults = mockFixtures.requests.roundTrip;

  const [origin, setOrigin] = useState(initialValues?.origin?.query || defaults.origin.query);
  const [originProvince, setOriginProvince] = useState(
    initialValues?.origin?.province || defaults.origin.province || ''
  );
  const [destination, setDestination] = useState(
    initialValues?.destination?.query || defaults.destination.query
  );
  const [destProvince, setDestProvince] = useState(
    initialValues?.destination?.province || defaults.destination.province || ''
  );
  const [tripType, setTripType] = useState<TripType>(initialValues?.trip_type || defaults.trip_type);
  const [days, setDays] = useState<number>(initialValues?.days || defaults.days);
  const [travelers, setTravelers] = useState<number>(initialValues?.travelers || defaults.travelers);
  const [budgetVnd, setBudgetVnd] = useState<number>(initialValues?.budget_vnd || defaults.budget_vnd);

  const [intercityMode, setIntercityMode] = useState<IntercityTransportMode>(
    initialValues?.transport?.intercity?.preference || defaults.transport.intercity.preference
  );
  const [intercityLabel, setIntercityLabel] = useState<string>(
    initialValues?.transport?.intercity?.label || ''
  );
  const [localMode, setLocalMode] = useState<LocalTransportMode>(
    initialValues?.transport?.local?.preference || defaults.transport.local.preference
  );
  const [localLabel, setLocalLabel] = useState<string>(
    initialValues?.transport?.local?.label || ''
  );

  const [selectedInterests, setSelectedInterests] = useState<InterestTag[]>(
    initialValues?.interests || defaults.interests
  );

  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [dayStart, setDayStart] = useState<string>(
    initialValues?.constraints?.day_start || defaults.constraints.day_start
  );
  const [dayEnd, setDayEnd] = useState<string>(
    initialValues?.constraints?.day_end || defaults.constraints.day_end
  );
  const [maxDailyTravel, setMaxDailyTravel] = useState<number>(
    initialValues?.constraints?.max_daily_travel_minutes || defaults.constraints.max_daily_travel_minutes
  );
  const [transferBuffer, setTransferBuffer] = useState<number>(
    initialValues?.constraints?.transfer_buffer_minutes || defaults.constraints.transfer_buffer_minutes
  );
  const [minBreak, setMinBreak] = useState<number>(
    initialValues?.constraints?.min_break_minutes_per_day || defaults.constraints.min_break_minutes_per_day
  );
  const [roomPeople, setRoomPeople] = useState<number>(
    initialValues?.cost_preferences?.room_people || defaults.cost_preferences.room_people
  );
  const [mealsPerDay, setMealsPerDay] = useState<number>(
    initialValues?.cost_preferences?.meals_per_person_per_day ||
      defaults.cost_preferences.meals_per_person_per_day
  );
  const [startDate, setStartDate] = useState<string>(initialValues?.start_date || '');

  const [enableCustomPrices, setEnableCustomPrices] = useState<boolean>(!!initialValues?.price_assumptions);
  const [foodLower, setFoodLower] = useState<number>(
    initialValues?.price_assumptions?.food_per_person_meal_vnd?.range_vnd?.lower || 80000
  );
  const [foodUpper, setFoodUpper] = useState<number>(
    initialValues?.price_assumptions?.food_per_person_meal_vnd?.range_vnd?.upper || 100000
  );
  const [foodNote, setFoodNote] = useState<string>(
    initialValues?.price_assumptions?.food_per_person_meal_vnd?.assumption || 'Ước tính suất ăn trung bình'
  );
  const [stayLower, setStayLower] = useState<number>(
    initialValues?.price_assumptions?.stay_per_room_night_vnd?.range_vnd?.lower || 600000
  );
  const [stayUpper, setStayUpper] = useState<number>(
    initialValues?.price_assumptions?.stay_per_room_night_vnd?.range_vnd?.upper || 800000
  );
  const [stayNote, setStayNote] = useState<string>(
    initialValues?.price_assumptions?.stay_per_room_night_vnd?.assumption || 'Khách sạn trung tâm tiêu chuẩn'
  );

  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientWarnings, setClientWarnings] = useState<FieldErrors>({});

  useEffect(() => {
    if (!initialValues) return;
    if (initialValues.origin?.query !== undefined) setOrigin(initialValues.origin.query);
    setOriginProvince(initialValues.origin?.province || '');
    if (initialValues.destination?.query !== undefined) setDestination(initialValues.destination.query);
    setDestProvince(initialValues.destination?.province || '');
    if (initialValues.trip_type) setTripType(initialValues.trip_type);
    if (initialValues.days !== undefined) setDays(initialValues.days);
    if (initialValues.travelers !== undefined) setTravelers(initialValues.travelers);
    if (initialValues.budget_vnd !== undefined) setBudgetVnd(initialValues.budget_vnd);
    if (initialValues.transport?.intercity) {
      setIntercityMode(initialValues.transport.intercity.preference);
      setIntercityLabel(initialValues.transport.intercity.label || '');
    }
    if (initialValues.transport?.local) {
      setLocalMode(initialValues.transport.local.preference);
      setLocalLabel(initialValues.transport.local.label || '');
    }
    if (initialValues.interests) setSelectedInterests(initialValues.interests);
    if (initialValues.constraints) {
      setDayStart(initialValues.constraints.day_start);
      setDayEnd(initialValues.constraints.day_end);
      setMaxDailyTravel(initialValues.constraints.max_daily_travel_minutes);
      setTransferBuffer(initialValues.constraints.transfer_buffer_minutes);
      setMinBreak(initialValues.constraints.min_break_minutes_per_day);
    }
    if (initialValues.cost_preferences) {
      setRoomPeople(initialValues.cost_preferences.room_people);
      setMealsPerDay(initialValues.cost_preferences.meals_per_person_per_day);
    }
    setStartDate(initialValues.start_date || '');
    setEnableCustomPrices(!!initialValues.price_assumptions);
  }, [initialValues]);

  const buildFullRequest = (): PlanRequest => {
    const constraints: TripConstraints = {
      day_start: dayStart,
      day_end: dayEnd,
      max_daily_travel_minutes: maxDailyTravel,
      transfer_buffer_minutes: transferBuffer,
      min_break_minutes_per_day: minBreak,
    };

    const cost_preferences: CostPreferences = {
      room_people: roomPeople,
      meals_per_person_per_day: mealsPerDay,
    };

    let price_assumptions: PriceAssumptions | null = null;
    if (enableCustomPrices) {
      price_assumptions = {
        food_per_person_meal_vnd: {
          range_vnd: { lower: foodLower, upper: foodUpper },
          assumption: foodNote,
        },
        stay_per_room_night_vnd: {
          range_vnd: { lower: stayLower, upper: stayUpper },
          assumption: stayNote,
        },
      };
    }

    return {
      origin: { query: origin.trim(), province: originProvince.trim() || null },
      destination: { query: destination.trim(), province: destProvince.trim() || null },
      trip_type: tripType,
      days,
      travelers,
      budget_vnd: budgetVnd,
      interests: selectedInterests,
      transport: {
        intercity: {
          preference: intercityMode,
          label: intercityMode === 'other' ? intercityLabel.trim() || null : null,
        },
        local: {
          preference: localMode,
          label: localMode === 'other' ? localLabel.trim() || null : null,
        },
      },
      constraints,
      cost_preferences,
      price_assumptions,
      start_date: startDate ? startDate : null,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullRequest = buildFullRequest();
    const result = validatePlanRequest(fullRequest);

    setClientErrors(result.errors);
    setClientWarnings(result.warnings);

    if (!result.isValid) return;
    onSubmit(fullRequest);
  };

  const handleApplyPreset = (preset: 'round_trip' | 'one_way' | 'one_way_custom') => {
    const p =
      preset === 'round_trip'
        ? mockFixtures.requests.roundTrip
        : preset === 'one_way'
        ? mockFixtures.requests.oneWay
        : mockFixtures.requests.oneWayCustomPrices;

    setOrigin(p.origin.query);
    setOriginProvince(p.origin.province || '');
    setDestination(p.destination.query);
    setDestProvince(p.destination.province || '');
    setTripType(p.trip_type);
    setDays(p.days);
    setTravelers(p.travelers);
    setBudgetVnd(p.budget_vnd);
    setIntercityMode(p.transport.intercity.preference);
    setIntercityLabel(p.transport.intercity.label || '');
    setLocalMode(p.transport.local.preference);
    setLocalLabel(p.transport.local.label || '');
    setSelectedInterests(p.interests);
    setStartDate(p.start_date || '');

    if (preset === 'one_way_custom' && p.price_assumptions) {
      setEnableCustomPrices(true);
      if (p.price_assumptions.food_per_person_meal_vnd) {
        setFoodLower(p.price_assumptions.food_per_person_meal_vnd.range_vnd.lower);
        setFoodUpper(p.price_assumptions.food_per_person_meal_vnd.range_vnd.upper);
        setFoodNote(p.price_assumptions.food_per_person_meal_vnd.assumption);
      }
      if (p.price_assumptions.stay_per_room_night_vnd) {
        setStayLower(p.price_assumptions.stay_per_room_night_vnd.range_vnd.lower);
        setStayUpper(p.price_assumptions.stay_per_room_night_vnd.range_vnd.upper);
        setStayNote(p.price_assumptions.stay_per_room_night_vnd.assumption);
      }
    } else {
      setEnableCustomPrices(false);
    }

    setClientErrors({});
    setClientWarnings({});
  };

  const toggleInterest = (tag: InterestTag) => {
    if (selectedInterests.includes(tag)) {
      setSelectedInterests(selectedInterests.filter((t) => t !== tag));
    } else {
      if (selectedInterests.length >= 5) return;
      setSelectedInterests([...selectedInterests, tag]);
    }
  };

  const mergedErrors = { ...clientErrors, ...serverFieldErrors };
  const formattedBudget = new Intl.NumberFormat('vi-VN').format(budgetVnd);
  const perPersonBudget = travelers > 0 ? Math.round(budgetVnd / travelers) : budgetVnd;

  const formBody = (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        {/* Origin */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Điểm xuất phát *</label>
          <input
            type="text"
            className={`form-input ${mergedErrors.origin ? 'has-error' : ''}`}
            placeholder="Ví dụ: Hà Nội, TP. Hồ Chí Minh..."
            value={origin}
            onChange={(e) => {
              setOrigin(e.target.value);
              setOriginProvince('');
            }}
          />
          {mergedErrors.origin && <span className="form-error-msg">{mergedErrors.origin}</span>}
        </div>

        {/* Destination */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Điểm đến du lịch *</label>
          <input
            type="text"
            className={`form-input ${mergedErrors.destination ? 'has-error' : ''}`}
            placeholder="Ví dụ: Ninh Bình, Cần Thơ, Đà Nẵng..."
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              setDestProvince('');
            }}
          />
          {mergedErrors.destination && <span className="form-error-msg">{mergedErrors.destination}</span>}
        </div>

        {/* Days */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Số ngày (1 – 5 ngày) *</label>
          <div className="chip-group">
            {[1, 2, 3, 4, 5].map((d) => (
              <button
                key={d}
                type="button"
                className={`chip-option ${days === d ? 'is-active' : ''}`}
                aria-pressed={days === d}
                onClick={() => setDays(d)}
              >
                {d}N
              </button>
            ))}
          </div>
          {mergedErrors.days && <span className="form-error-msg">{mergedErrors.days}</span>}
        </div>

        {/* Travelers */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Số người tham gia (1 – 10) *</label>
          <div className="stepper">
            <button
              type="button"
              onClick={() => setTravelers((prev) => Math.max(1, prev - 1))}
              disabled={travelers <= 1}
              aria-label="Giảm số người"
            >
              &minus;
            </button>
            <output>{travelers} người</output>
            <button
              type="button"
              onClick={() => setTravelers((prev) => Math.min(10, prev + 1))}
              disabled={travelers >= 10}
              aria-label="Tăng số người"
            >
              &#43;
            </button>
          </div>
          {mergedErrors.travelers && <span className="form-error-msg">{mergedErrors.travelers}</span>}
        </div>

        {/* Trip Type */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Loại chuyến đi</label>
          <div className="segmented">
            <button
              type="button"
              className={`segmented-option ${tripType === 'round_trip' ? 'active is-active' : ''}`}
              aria-pressed={tripType === 'round_trip'}
              onClick={() => setTripType('round_trip')}
            >
              Khứ hồi
            </button>
            <button
              type="button"
              className={`segmented-option ${tripType === 'one_way' ? 'active is-active' : ''}`}
              aria-pressed={tripType === 'one_way'}
              onClick={() => setTripType('one_way')}
            >
              Một chiều
            </button>
          </div>
          <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
            Số ngày đã bao gồm thời gian di chuyển đi và về.
          </span>
        </div>

        {/* Budget */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Tổng ngân sách toàn nhóm (VND) *</label>
          <input
            type="number"
            step={100000}
            className={`form-input ${mergedErrors.budget_vnd ? 'has-error' : ''}`}
            value={budgetVnd}
            onChange={(e) => setBudgetVnd(parseInt(e.target.value, 10) || 0)}
          />
          <div style={{ fontSize: '12.5px', color: 'var(--primary)', fontWeight: 600 }}>
            Tương đương: <span className="money">{formattedBudget} đ</span>
          </div>
          {mergedErrors.budget_vnd && <span className="form-error-msg">{mergedErrors.budget_vnd}</span>}
        </div>

        {/* Intercity Transport */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Phương tiện liên tỉnh</label>
          <select
            className="form-select"
            value={intercityMode}
            onChange={(e) => setIntercityMode(e.target.value as IntercityTransportMode)}
          >
            <option value="suggest">Gợi ý cho tôi</option>
            <option value="car">Ô tô du lịch</option>
            <option value="coach">Xe khách / Limousine</option>
            <option value="train">Tàu hỏa</option>
            <option value="motorbike">Xe máy</option>
            <option value="flight">Máy bay</option>
            <option value="walk">Đi bộ</option>
            <option value="other">Khác</option>
          </select>
          {intercityMode === 'other' && (
            <div style={{ marginTop: '6px' }}>
              <input
                type="text"
                className={`form-input ${mergedErrors.intercity_label ? 'has-error' : ''}`}
                placeholder="Nhập tên phương tiện liên tỉnh..."
                value={intercityLabel}
                onChange={(e) => setIntercityLabel(e.target.value)}
              />
              {mergedErrors.intercity_label && <span className="form-error-msg">{mergedErrors.intercity_label}</span>}
            </div>
          )}
        </div>

        {/* Local Transport */}
        <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
          <label className="form-label">Phương tiện tại điểm đến</label>
          <select
            className="form-select"
            value={localMode}
            onChange={(e) => setLocalMode(e.target.value as LocalTransportMode)}
          >
            <option value="suggest">Gợi ý cho tôi</option>
            <option value="car">Xe ô tô / Taxi</option>
            <option value="motorbike">Xe máy thuê</option>
            <option value="walk">Đi bộ / Dạo bộ</option>
            <option value="other">Khác</option>
          </select>
          {localMode === 'other' && (
            <div style={{ marginTop: '6px' }}>
              <input
                type="text"
                className={`form-input ${mergedErrors.local_label ? 'has-error' : ''}`}
                placeholder="Nhập tên phương tiện tại chỗ..."
                value={localLabel}
                onChange={(e) => setLocalLabel(e.target.value)}
              />
              {mergedErrors.local_label && <span className="form-error-msg">{mergedErrors.local_label}</span>}
            </div>
          )}
        </div>

        {/* Interests */}
        <div className="form-field" style={{ gridColumn: 'span 12' }}>
          <label className="form-label">Sở thích &amp; Trải nghiệm ưu tiên (chọn tối đa 5 thẻ)</label>
          <div className="tag-chips-wrap">
            {INTEREST_OPTIONS.map((item) => (
              <button
                key={item.tag}
                type="button"
                aria-pressed={selectedInterests.includes(item.tag)}
                className={`tag-chip ${selectedInterests.includes(item.tag) ? 'active' : ''}`}
                onClick={() => toggleInterest(item.tag)}
              >
                {item.label}
              </button>
            ))}
          </div>
          {mergedErrors.interests && <span className="form-error-msg">{mergedErrors.interests}</span>}
        </div>

        {/* Advanced Toggle */}
        <div className="form-field" style={{ gridColumn: 'span 12', marginTop: '4px' }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{ justifyContent: 'flex-start', paddingLeft: 0, color: 'var(--ink)' }}
          >
            {showAdvanced ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
            <span>Tùy chọn nâng cao (Khung giờ, giới hạn di chuyển, ngày khởi hành)</span>
          </button>
        </div>

        {showAdvanced && (
          <div
            style={{
              gridColumn: 'span 12',
              backgroundColor: 'var(--surface-band)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--r-sm)',
              padding: '18px',
              display: 'grid',
              gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
              gap: '14px',
            }}
          >
            <div style={{ gridColumn: 'span 6' }}>
              <label className="form-label">Giờ bắt đầu ngày (HH:mm)</label>
              <input type="time" className="form-input" value={dayStart} onChange={(e) => setDayStart(e.target.value)} />
            </div>
            <div style={{ gridColumn: 'span 6' }}>
              <label className="form-label">Giờ kết thúc ngày (HH:mm)</label>
              <input type="time" className="form-input" value={dayEnd} onChange={(e) => setDayEnd(e.target.value)} />
            </div>
            {mergedErrors.day_window && (
              <div style={{ gridColumn: 'span 12' }}>
                <span className="form-error-msg">{mergedErrors.day_window}</span>
              </div>
            )}

            <div style={{ gridColumn: 'span 4' }}>
              <label className="form-label">Di chuyển tối đa/ngày (phút)</label>
              <input
                type="number"
                min={30}
                max={720}
                className="form-input"
                value={maxDailyTravel}
                onChange={(e) => setMaxDailyTravel(parseInt(e.target.value, 10) || 240)}
              />
              {mergedErrors.max_daily_travel_minutes && (
                <span className="form-error-msg">{mergedErrors.max_daily_travel_minutes}</span>
              )}
            </div>

            <div style={{ gridColumn: 'span 4' }}>
              <label className="form-label">Đệm chuyển chặng (phút)</label>
              <input
                type="number"
                min={0}
                max={60}
                className="form-input"
                value={transferBuffer}
                onChange={(e) => setTransferBuffer(parseInt(e.target.value, 10) || 15)}
              />
              {mergedErrors.transfer_buffer_minutes && (
                <span className="form-error-msg">{mergedErrors.transfer_buffer_minutes}</span>
              )}
            </div>

            <div style={{ gridColumn: 'span 4' }}>
              <label className="form-label">Nghỉ tối thiểu/ngày (phút)</label>
              <input
                type="number"
                min={0}
                max={180}
                className="form-input"
                value={minBreak}
                onChange={(e) => setMinBreak(parseInt(e.target.value, 10) || 60)}
              />
              {mergedErrors.min_break_minutes_per_day && (
                <span className="form-error-msg">{mergedErrors.min_break_minutes_per_day}</span>
              )}
            </div>

            <div style={{ gridColumn: 'span 6' }}>
              <label className="form-label">Số người mỗi phòng (1–4)</label>
              <input
                type="number"
                min={1}
                max={4}
                className="form-input"
                value={roomPeople}
                onChange={(e) => setRoomPeople(parseInt(e.target.value, 10) || 2)}
              />
              {mergedErrors.room_people && <span className="form-error-msg">{mergedErrors.room_people}</span>}
            </div>

            <div style={{ gridColumn: 'span 6' }}>
              <label className="form-label">Số bữa ăn/người/ngày (1–3)</label>
              <input
                type="number"
                min={1}
                max={3}
                className="form-input"
                value={mealsPerDay}
                onChange={(e) => setMealsPerDay(parseInt(e.target.value, 10) || 3)}
              />
              {mergedErrors.meals_per_person_per_day && (
                <span className="form-error-msg">{mergedErrors.meals_per_person_per_day}</span>
              )}
            </div>

            <div style={{ gridColumn: 'span 12' }}>
              <label className="form-label">Ngày khởi hành (tùy chọn)</label>
              <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <span style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '4px', display: 'block' }}>
                Để trống để lập lịch tương đối theo Ngày 1, Ngày 2...
              </span>
              {mergedErrors.start_date && <span className="form-error-msg">{mergedErrors.start_date}</span>}
              {clientWarnings.start_date && (
                <span style={{ fontSize: '12px', color: 'var(--warn-ink)', display: 'block', marginTop: '4px' }}>
                  {clientWarnings.start_date}
                </span>
              )}
            </div>

            <div style={{ gridColumn: 'span 12', marginTop: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={enableCustomPrices}
                  onChange={(e) => setEnableCustomPrices(e.target.checked)}
                />
                <span>Tự ước tính đơn giá phòng &amp; tiền ăn (Giả định người dùng)</span>
              </label>
            </div>

            {enableCustomPrices && (
              <div style={{ gridColumn: 'span 12', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ padding: '14px', borderRadius: 'var(--r-xs)', background: 'var(--surface)', border: '1px solid var(--line)' }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '8px' }}>Tiền ăn mỗi người/bữa (VND)</div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      type="number"
                      placeholder="Từ (VND)"
                      className="form-input"
                      value={foodLower}
                      onChange={(e) => setFoodLower(parseInt(e.target.value, 10) || 0)}
                    />
                    <span>&rarr;</span>
                    <input
                      type="number"
                      placeholder="Đến (VND)"
                      className="form-input"
                      value={foodUpper}
                      onChange={(e) => setFoodUpper(parseInt(e.target.value, 10) || 0)}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Ghi chú giả định (ví dụ: Suất ăn đặc sản)"
                    className="form-input"
                    style={{ marginTop: '8px' }}
                    value={foodNote}
                    onChange={(e) => setFoodNote(e.target.value)}
                  />
                  {mergedErrors.price_food && <span className="form-error-msg">{mergedErrors.price_food}</span>}
                </div>

                <div style={{ padding: '14px', borderRadius: 'var(--r-xs)', background: 'var(--surface)', border: '1px solid var(--line)' }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '8px' }}>Tiền phòng mỗi đêm (VND)</div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      type="number"
                      placeholder="Từ (VND)"
                      className="form-input"
                      value={stayLower}
                      onChange={(e) => setStayLower(parseInt(e.target.value, 10) || 0)}
                    />
                    <span>&rarr;</span>
                    <input
                      type="number"
                      placeholder="Đến (VND)"
                      className="form-input"
                      value={stayUpper}
                      onChange={(e) => setStayUpper(parseInt(e.target.value, 10) || 0)}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Ghi chú giả định (ví dụ: Khách sạn trung tâm)"
                    className="form-input"
                    style={{ marginTop: '8px' }}
                    value={stayNote}
                    onChange={(e) => setStayNote(e.target.value)}
                  />
                  {mergedErrors.price_stay && <span className="form-error-msg">{mergedErrors.price_stay}</span>}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Submit Action */}
      <div style={{ marginTop: '28px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px' }}>
        {variant === 'drawer' && onCancel && (
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={isLoading}>
            Hủy bỏ
          </button>
        )}

        <button type="submit" className="btn-emerald" disabled={isLoading}>
          <span>{isLoading ? 'Đang điều phối...' : variant === 'drawer' ? 'Tính toán lại' : 'Lập Kế Hoạch Chuyến Đi'}</span>
          <ArrowRightIcon size={16} />
        </button>
      </div>
    </form>
  );

  if (variant === 'drawer') {
    return (
      <div>
        {serverBannerError && (
          <div
            style={{
              backgroundColor: 'var(--danger-bg)',
              border: '1px solid var(--danger-line)',
              borderRadius: 'var(--r-xs)',
              padding: '12px 14px',
              marginBottom: '16px',
              color: 'var(--danger-ink)',
              fontSize: '13.5px',
            }}
          >
            <strong>Lỗi gửi yêu cầu:</strong> {serverBannerError}
          </div>
        )}
        {formBody}
      </div>
    );
  }

  return (
    <div>
      <header className="planner-header">
        {onBackToLanding && (
          <button type="button" className="btn-ghost" onClick={onBackToLanding} style={{ paddingLeft: 0, marginBottom: '8px' }}>
            <ArrowLeftIcon size={15} />
            <span>Quay lại trang chủ</span>
          </button>
        )}
        <div>
          <span className="vr-tag">Thiết lập chuyến đi</span>
          <h1 className="form-title">Thiết Lập Điều Kiện Chuyến Đi</h1>
          <p className="form-subtitle">
            Nhập điểm xuất phát, điểm đến, thời gian và ngân sách toàn nhóm để hệ thống tổng hợp lịch trình được kiểm định.
          </p>
        </div>
      </header>

      {serverBannerError && (
        <div
          style={{
            backgroundColor: 'var(--danger-bg)',
            border: '1px solid var(--danger-line)',
            borderRadius: 'var(--r-xs)',
            padding: '14px 18px',
            marginBottom: '20px',
            color: 'var(--danger-ink)',
            fontSize: '14px',
            lineHeight: 1.55,
          }}
        >
          <strong>Lỗi gửi yêu cầu:</strong> {serverBannerError}
        </div>
      )}

      <div className="form-presets-bar">
        <span className="form-presets-label">Gợi ý nhanh:</span>
        <button type="button" className="form-preset-btn" onClick={() => handleApplyPreset('round_trip')}>
          Hà Nội &rarr; Ninh Bình (2N1Đ · 4 người)
        </button>
        <button type="button" className="form-preset-btn" onClick={() => handleApplyPreset('one_way')}>
          Đà Nẵng &rarr; Hội An (1N · 2 người)
        </button>
        <button type="button" className="form-preset-btn" onClick={() => handleApplyPreset('one_way_custom')}>
          TP.HCM &rarr; Cần Thơ (5N · Tự đặt giá)
        </button>
      </div>

      <div className="planner-split">
        <div className="vr-card planner-form-card">{formBody}</div>

        <aside className="planner-brief-sticky">
          <div className="vr-card dot-grid-bg" style={{ padding: '24px' }}>
            <span className="vr-tag">Tóm tắt hồ sơ</span>
            <h2 style={{ fontSize: '22px', fontWeight: 600, marginTop: '14px' }}>
              {origin.trim() || 'Điểm đi'} &rarr; {destination.trim() || 'Điểm đến'}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '4px' }}>
              {tripType === 'round_trip' ? 'Hành trình khứ hồi' : 'Hành trình một chiều'} &middot; Khung {dayStart}–{dayEnd}
            </p>

            <div style={{ marginTop: '18px', padding: '16px', background: '#FFFFFF', border: '1px solid var(--line)', borderRadius: 'var(--r-xs)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--ink-muted)' }}>
                  <CalendarIcon size={15} /> Thời lượng
                </span>
                <strong className="num">{days} ngày</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--ink-muted)' }}>
                  <UsersIcon size={15} /> Quy mô đoàn
                </span>
                <strong className="num">{travelers} người</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--ink-muted)' }}>
                  <WalletIcon size={15} /> Ngân sách nhóm
                </span>
                <strong className="money">{formattedBudget} đ</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: 'var(--ink-muted)' }}>
                <span>Bình quân mỗi khách</span>
                <span className="money">{new Intl.NumberFormat('vi-VN').format(perPersonBudget)} đ</span>
              </div>
            </div>

            <div style={{ marginTop: '14px', padding: '14px', background: '#FFFFFF', border: '1px solid var(--line)', borderRadius: 'var(--r-xs)', fontSize: '13px', color: 'var(--ink-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, color: 'var(--ink)' }}>
                <MapPinIcon size={14} style={{ color: 'var(--primary)' }} /> Phương tiện dự kiến
              </div>
              <div style={{ marginTop: '6px' }}>
                Liên tỉnh: <strong>{INTERCITY_LABELS[intercityMode]}</strong>
              </div>
              <div>
                Nội vùng: <strong>{LOCAL_LABELS[localMode]}</strong>
              </div>
            </div>

            <div style={{ marginTop: '14px', display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              <ShieldCheckIcon size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
              <span>
                Khoản mục chưa có báo giá sẽ hiển thị &ldquo;Chưa có dữ liệu&rdquo;, không tự mặc định bằng 0đ.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
