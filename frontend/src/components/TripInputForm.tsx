import { ArrowDown, Check, Sparkles } from 'lucide-react';
import { showcases } from '../fixtures/showcases';
import { paceOptions } from '../utils/activities';
import { planService } from '../services/planService';
import { PlaceInput } from './PlaceInput';
import React, { useState } from 'react';
import {
  PlanRequest,
  PREFERENCE_NOTE_LIMIT,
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

interface TripInputFormProps {
  initialValues?: Partial<PlanRequest>;
  onSubmit: (request: PlanRequest) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  variant?: 'page' | 'drawer';
  serverBannerError?: string | null;
  retryAfterSeconds?: number;
  serverFieldErrors?: Record<string, string>;
  showLivePriceHint?: boolean;
}

const DEFAULT_INTERCITY_DEPARTURE = '06:00';

export const TripInputForm: React.FC<TripInputFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  isLoading = false,
  variant = 'page',
  serverBannerError,
  retryAfterSeconds = 0,
  serverFieldErrors,
  showLivePriceHint = false,
}) => {
  const priceHintId = React.useId();
  const prefix = React.useId();
  const form = React.useRef<HTMLFormElement>(null);
  const [edited, setEdited] = useState(false);
  const defaults = mockFixtures.requests.roundTrip;

  // Basic Form States
  const [origin, setOrigin] = useState(initialValues?.origin?.query || defaults.origin.query);
  const [originProvince, setOriginProvince] = useState((initialValues ?? defaults).origin?.province ?? '');
  const [destination, setDestination] = useState(initialValues?.destination?.query || defaults.destination.query);
  const [destProvince, setDestProvince] = useState((initialValues ?? defaults).destination?.province ?? '');
  // A typed place is valid even before the user picks an autocomplete option.
  const normalizePlace = (value: string) => value.trim().normalize('NFC').toLocaleLowerCase('vi');
  const isCrossProvince = Boolean(origin.trim() && destination.trim()) && (
    originProvince.trim() && destProvince.trim()
      ? normalizePlace(originProvince) !== normalizePlace(destProvince)
      : normalizePlace(origin) !== normalizePlace(destination)
  );
  const [pace, setPace] = useState(initialValues?.pace ?? 'balanced');
  const [tripType, setTripType] = useState<TripType>(initialValues?.trip_type || defaults.trip_type);
  const [days, setDays] = useState<number>(initialValues?.days || defaults.days);
  const [travelers, setTravelers] = useState<number>(initialValues?.travelers || defaults.travelers);
  const [budgetVnd, setBudgetVnd] = useState<number>(initialValues?.budget_vnd || defaults.budget_vnd);

  // Transport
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

  const canUseGemini = planService.supportsGeminiPreferences && !planService.isUsingMock();
  const [localOnly, setLocalOnly] = useState<boolean>(
    () => Boolean(initialValues?.preference_note?.trim()) && initialValues?.interpret_with_gemini !== true
  );
  const [preferenceNote, setPreferenceNote] = useState(initialValues?.preference_note ?? '');

  // Interests
  const [selectedInterests, setSelectedInterests] = useState<InterestTag[]>(
    initialValues?.interests || defaults.interests
  );

  // Advanced Options Accordion State
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [dayStart, setDayStart] = useState<string>(initialValues?.constraints?.day_start || defaults.constraints.day_start);
  const [dayEnd, setDayEnd] = useState<string>(initialValues?.constraints?.day_end || defaults.constraints.day_end);
  const [intercityDeparture, setIntercityDeparture] = useState(() => {
    const saved = initialValues?.constraints?.intercity_departure_time;
    return saved === undefined && variant === 'page' ? DEFAULT_INTERCITY_DEPARTURE : saved ?? '';
  });
  const [maxDailyTravel, setMaxDailyTravel] = useState<number>(
    initialValues?.constraints?.max_daily_travel_minutes || defaults.constraints.max_daily_travel_minutes
  );
  const [transferBuffer, setTransferBuffer] = useState<number>(
    initialValues?.constraints?.transfer_buffer_minutes ?? defaults.constraints.transfer_buffer_minutes
  );
  const [minBreak, setMinBreak] = useState<number>(
    initialValues?.constraints?.min_break_minutes_per_day ?? defaults.constraints.min_break_minutes_per_day
  );
  const [roomPeople, setRoomPeople] = useState<number>(
    initialValues?.cost_preferences?.room_people || defaults.cost_preferences.room_people
  );
  const [mealsPerDay, setMealsPerDay] = useState<number>(
    initialValues?.cost_preferences?.meals_per_person_per_day || defaults.cost_preferences.meals_per_person_per_day
  );
  const [startDate, setStartDate] = useState<string>(initialValues?.start_date || '');

  // Custom Price Assumptions
  const [enableCustomPrices, setEnableCustomPrices] = useState<boolean>(!!initialValues?.price_assumptions);
  const [foodLower, setFoodLower] = useState<number>(
    initialValues?.price_assumptions?.food_per_person_meal_vnd?.range_vnd?.lower ?? 80000
  );
  const [foodUpper, setFoodUpper] = useState<number>(
    initialValues?.price_assumptions?.food_per_person_meal_vnd?.range_vnd?.upper ?? 100000
  );
  const [foodNote, setFoodNote] = useState<string>(
    initialValues?.price_assumptions?.food_per_person_meal_vnd?.assumption || 'Ước tính suất ăn trung bình'
  );

  const [stayLower, setStayLower] = useState<number>(
    initialValues?.price_assumptions?.stay_per_room_night_vnd?.range_vnd?.lower ?? 600000
  );
  const [stayUpper, setStayUpper] = useState<number>(
    initialValues?.price_assumptions?.stay_per_room_night_vnd?.range_vnd?.upper ?? 800000
  );
  const [stayNote, setStayNote] = useState<string>(
    initialValues?.price_assumptions?.stay_per_room_night_vnd?.assumption || 'Khách sạn trung tâm tiêu chuẩn'
  );

  // Validation errors & warnings
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientWarnings, setClientWarnings] = useState<FieldErrors>({});

  const buildFullRequest = (): PlanRequest => {
    const constraints: TripConstraints = {
      day_start: dayStart,
      day_end: dayEnd,
      intercity_departure_time: isCrossProvince ? intercityDeparture.trim() || null : null,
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

    const trimmedNote = preferenceNote.trim();

    return {
      origin: { query: origin.trim(), province: originProvince.trim() || null },
      destination: { query: destination.trim(), province: destProvince.trim() || null },
      trip_type: tripType,
      pace,
      days,
      travelers,
      budget_vnd: budgetVnd,
      interests: selectedInterests,
      ...(trimmedNote
        ? {
            preference_note: trimmedNote,
            interpret_with_gemini: canUseGemini && !localOnly,
          }
        : {}),
      transport: {
        intercity: { preference: intercityMode, label: intercityMode === 'other' ? intercityLabel.trim() || null : null },
        local: { preference: localMode, label: localMode === 'other' ? localLabel.trim() || null : null },
      },
      constraints,
      cost_preferences,
      price_assumptions,
      start_date: startDate ? startDate : null,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || retryAfterSeconds > 0) return;
    const fullRequest = buildFullRequest();
    const result = validatePlanRequest(fullRequest);

    setClientErrors(result.errors);
    setClientWarnings(result.warnings);

    if (!result.isValid) {
      setShowAdvanced(true);
      requestAnimationFrame(() => {
        const field = form.current?.querySelector<HTMLElement>('[aria-invalid=true], .form-error-msg');
        field?.scrollIntoView({ block: 'center' });
        field?.focus({ preventScroll: true });
      });
      return;
    }

    onSubmit(fullRequest);
  };

  const isApplied = (p: PlanRequest) =>
    origin === p.origin.query && destination === p.destination.query && days === p.days &&
    travelers === p.travelers && budgetVnd === p.budget_vnd && tripType === p.trip_type;

  const handleApplyPreset = (p: PlanRequest) => {
    setEdited(true);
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
    setDayStart(p.constraints.day_start);
    setDayEnd(p.constraints.day_end);
    setIntercityDeparture(p.constraints.intercity_departure_time === undefined
      ? DEFAULT_INTERCITY_DEPARTURE
      : p.constraints.intercity_departure_time ?? '');
    setMaxDailyTravel(p.constraints.max_daily_travel_minutes);
    setTransferBuffer(p.constraints.transfer_buffer_minutes);
    setMinBreak(p.constraints.min_break_minutes_per_day);
    setRoomPeople(p.cost_preferences.room_people);
    setMealsPerDay(p.cost_preferences.meals_per_person_per_day);
    setEnableCustomPrices(!!p.price_assumptions);
    setShowAdvanced(!!p.price_assumptions);
    const food = p.price_assumptions?.food_per_person_meal_vnd;
    const stay = p.price_assumptions?.stay_per_room_night_vnd;
    if (food) {
      setFoodLower(food.range_vnd.lower);
      setFoodUpper(food.range_vnd.upper);
      setFoodNote(food.assumption);
    }
    if (stay) {
      setStayLower(stay.range_vnd.lower);
      setStayUpper(stay.range_vnd.upper);
      setStayNote(stay.assumption);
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

  const availableInterests: Array<{ tag: InterestTag; label: string }> = [
    { tag: 'culture', label: 'Văn hóa & Lịch sử' },
    { tag: 'food', label: 'Ẩm thực địa phương' },
    { tag: 'nature', label: 'Thiên nhiên & Danh thắng' },
    { tag: 'relaxation', label: 'Nghỉ dưỡng & Thư giãn' },
    { tag: 'family', label: 'Gia đình & Trẻ nhỏ' },
    { tag: 'adventure', label: 'Khám phá & Trải nghiệm' },
  ];

  const mergedErrors = { ...clientErrors, ...(edited ? {} : serverFieldErrors) };

  return (
    <div className={'trip-form trip-form--' + variant}>
      {variant === 'page' && (
        <header className="form-hero-header">
          <h1 className="form-title">Thiết lập điều kiện chuyến đi</h1>
          <p className="form-subtitle">
            Thử một chuyến đi dài ngày hoặc tự chọn điểm đến ở Việt Nam.
          </p>
        </header>
      )}

      {/* Server Error Banner if any */}
      {serverBannerError && !edited && (
        <div role="alert"
          style={{
            backgroundColor: 'var(--color-infeasible-bg)',
            border: '1px solid var(--color-infeasible-border)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 18px',
            marginBottom: '20px',
            color: 'var(--color-infeasible-ink)',
            fontSize: '0.875rem',
            lineHeight: 1.5,
          }}
        >
          <strong>Lỗi gửi yêu cầu:</strong> {serverBannerError}
        </div>
      )}

      {/* Preset Itinerary Shortcuts */}
      {variant === 'page' && (
        <div className="form-presets-bar" role="group" aria-label="Gợi ý chuyến đi dài ngày">
          {showcases.map(({ id, presetRequest: trip, tabLabel, theme }) => (
            <button type="button" className="form-preset-btn" key={id}
              aria-current={isApplied(trip) ? 'true' : undefined}
              onClick={() => handleApplyPreset(trip)}>
              <span className="preset-duration">{trip.days} ngày</span>
              <strong>{tabLabel}</strong>
              <span className="preset-theme">{theme} · {trip.travelers} người</span>
              {isApplied(trip) ? <Check size={18} aria-hidden="true" /> : <ArrowDown size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}

      <div className="trip-layout">
      <form ref={form} noValidate onChange={() => setEdited(true)} onSubmit={handleSubmit} className="trip-fields">
        <div className="form-grid">
          {/* Origin */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={prefix + '-origin'} className="form-label">Điểm xuất phát *</label>
            <PlaceInput id={prefix + '-origin'} invalid={!!mergedErrors.origin}
              value={origin} placeholder="Ví dụ Hà Nội, Đà Nẵng"
              onChange={(name, province) => {
                if (province || name.trim() !== origin.trim()) setOriginProvince(province ?? '');
                setOrigin(name);
              }}
            />
            {mergedErrors.origin && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.origin}</span>}
          </div>

          {/* Destination */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={prefix + '-destination'} className="form-label">Điểm đến du lịch *</label>
            <PlaceInput id={prefix + '-destination'} invalid={!!mergedErrors.destination}
              value={destination} placeholder="Ví dụ Ninh Bình, Cần Thơ"
              onChange={(name, province) => {
                if (province || name.trim() !== destination.trim()) setDestProvince(province ?? '');
                setDestination(name);
              }}
            />
            {mergedErrors.destination && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.destination}</span>}
          </div>

          {/* Row 2: Days & Travelers — Rộng rãi, thoáng đãng, không bị chật chội */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label className="form-label">Số ngày (1 – 5 ngày) *</label>
            <div className="chip-group">
              {[1, 2, 3, 4, 5].map((d) => (
                <button
                  aria-label={d + " ngày"}
                  key={d}
                  type="button"
                  className={`chip-option ${days === d ? 'is-active' : ''}`}
                  aria-pressed={days === d}
                  onClick={() => setDays(d)}
                >
                  {d}
                </button>
              ))}
            </div>
            {mergedErrors.days && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.days}</span>}
          </div>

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
            {mergedErrors.travelers && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.travelers}</span>}
          </div>

          {/* Row 3: Trip Type & Budget */}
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
            <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginTop: '4px', display: 'block' }}>
              {tripType === 'round_trip' ? 'Số ngày đã gồm chặng đi và về.' : 'Số ngày đã gồm chặng đi, không có chặng về.'}
            </span>
          </div>

          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={prefix + '-budgetVnd'} className="form-label">Tổng ngân sách toàn nhóm (VND) *</label>
            <input id={prefix + '-budgetVnd'} aria-invalid={!!mergedErrors.budget_vnd}
              type="number"
              step={100000}
              className={`form-input ${mergedErrors.budget_vnd ? 'has-error' : ''}`}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(parseInt(e.target.value) || 0)}
            />
            <div style={{ marginTop: '6px' }}>
              <div style={{ fontSize: '13px', color: 'var(--primary-ink)', fontWeight: 500 }}>
                Tương đương: <strong>{new Intl.NumberFormat('vi-VN').format(budgetVnd)} đ</strong>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                Không có giá? Hệ thống sẽ ghi &ldquo;Chưa có dữ liệu&rdquo;, không mặc định bằng 0.
              </div>
            </div>
            {mergedErrors.budget_vnd && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.budget_vnd}</span>}
          </div>

          {/* Intercity Transport */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={prefix + '-intercityMode'} className="form-label">Phương tiện liên tỉnh</label>
            <select id={prefix + '-intercityMode'}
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
              <div style={{ marginTop: '8px' }}>
                <input
                  type="text"
                  className={`form-input ${mergedErrors.intercity_label ? 'has-error' : ''}`}
                  placeholder="Nhập tên phương tiện liên tỉnh..."
                  aria-label="Phương tiện liên tỉnh khác" value={intercityLabel}
                  onChange={(e) => setIntercityLabel(e.target.value)}
                />
                {mergedErrors.intercity_label && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.intercity_label}</span>}
              </div>
            )}
          </div>

          {/* Local Transport */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={prefix + '-localMode'} className="form-label">Phương tiện tại điểm đến</label>
            <select id={prefix + '-localMode'}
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
              <div style={{ marginTop: '8px' }}>
                <input
                  type="text"
                  className={`form-input ${mergedErrors.local_label ? 'has-error' : ''}`}
                  placeholder="Nhập tên phương tiện tại chỗ..."
                  aria-label="Phương tiện nội vùng khác" value={localLabel}
                  onChange={(e) => setLocalLabel(e.target.value)}
                />
                {mergedErrors.local_label && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.local_label}</span>}
              </div>
            )}
          </div>

          {isCrossProvince && (
            <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
              <label htmlFor={prefix + '-intercityDeparture'} className="form-label">
                Giờ xuất phát liên tỉnh (Ngày 1)
              </label>
              <input id={prefix + '-intercityDeparture'} type="text" placeholder="HH:mm"
                className={`form-input ${mergedErrors.intercity_departure_time ? 'has-error' : ''}`}
                aria-invalid={!!mergedErrors.intercity_departure_time}
                aria-describedby={prefix + '-departureHint' + (mergedErrors.intercity_departure_time ? ' ' + prefix + '-departureError' : '')}
                value={intercityDeparture} onChange={(e) => setIntercityDeparture(e.target.value)}
              />
              <small id={prefix + '-departureHint'}>Thường sớm hơn các ngày tham quan</small>
              {mergedErrors.intercity_departure_time && (
                <span id={prefix + '-departureError'} role="alert" className="form-error-msg">
                  {mergedErrors.intercity_departure_time}
                </span>
              )}
            </div>
          )}

          {planService.supportsPace && showLivePriceHint && (
            <fieldset className="pace-field">
              <legend className="form-label">Nhịp độ chuyến đi</legend>
              <div className="pace-options">
                {paceOptions.map(option => (
                  <label key={option.value}>
                    <input type="radio" name={prefix + '-pace'} value={option.value}
                      checked={pace === option.value} onChange={() => setPace(option.value)} />
                    <span>{option.label}<small>{option.range} điểm/ngày</small></span>
                  </label>
                ))}
              </div>
              <p>Số điểm dự kiến, chưa tính bữa ăn. Ngày đi và về có thể ít điểm hơn.</p>
            </fieldset>
          )}

          {/* Interests */}
          <div className="form-field" style={{ gridColumn: 'span 12' }}>
            <label className="form-label">Sở thích (chọn tối đa 5)</label>
            <div className="tag-chips-wrap">
              {availableInterests.map((item) => (
                <button type="button"
                  aria-pressed={selectedInterests.includes(item.tag)}
                  disabled={!selectedInterests.includes(item.tag) && selectedInterests.length >= 5}
                  key={item.tag}
                  className={`tag-chip ${selectedInterests.includes(item.tag) ? 'active' : ''}`}
                  onClick={() => toggleInterest(item.tag)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            {mergedErrors.interests && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.interests}</span>}
          </div>

          {planService.supportsPreferenceNote && (
            <div className="form-field trip-note">
              <label className="form-label" htmlFor={prefix + '-note'}>
                Bạn muốn bổ sung thông tin gì? <span>Không bắt buộc</span>
              </label>
              <textarea
                id={prefix + '-note'}
                value={preferenceNote}
                onChange={e => {
                  setPreferenceNote(e.currentTarget.value);
                  if (clientErrors.preference_note) setClientErrors({ ...clientErrors, preference_note: undefined });
                }}
                rows={3}
                className="form-input"
                maxLength={PREFERENCE_NOTE_LIMIT}
                aria-invalid={!!mergedErrors.preference_note}
                aria-describedby={prefix + '-note-hint' + (mergedErrors.preference_note ? ' ' + prefix + '-note-error' : '')}
                placeholder="Ví dụ: Nhóm mình thích đi thuyền, muốn ghé Tràng An và hạn chế leo núi."
              />
              <div className="trip-note__hint">
                {canUseGemini && !localOnly ? (
                  <span className="trip-note__hint-body trip-note__hint-body--gemini">
                    <Sparkles size={14} className="trip-note__sparkle" aria-hidden="true" />
                    <span>
                      <span id={prefix + '-note-hint'}>
                        Gemini (Google) sẽ phân tích ghi chú khi bạn lập kế hoạch. Tránh nhập thông tin cá nhân.
                      </span>{' '}
                      <button
                        type="button"
                        className="trip-note__mode-toggle"
                        onClick={() => setLocalOnly(true)}
                      >
                        Chỉ xử lý trong VietRoute
                      </button>
                    </span>
                  </span>
                ) : canUseGemini && localOnly ? (
                  <span className="trip-note__hint-body">
                    <span>
                      <span id={prefix + '-note-hint'}>
                        Chỉ xử lý ghi chú trong VietRoute (không gửi tới Gemini). Tránh nhập thông tin cá nhân.
                      </span>{' '}
                      <button
                        type="button"
                        className="trip-note__mode-toggle"
                        onClick={() => setLocalOnly(false)}
                      >
                        Dùng Gemini phân tích
                      </button>
                    </span>
                  </span>
                ) : (
                  <span className="trip-note__hint-body">
                    <span id={prefix + '-note-hint'}>
                      Nêu điểm muốn ghé hoặc hoạt động muốn hạn chế. Tránh nhập thông tin cá nhân.
                    </span>
                  </span>
                )}
                <span className="trip-note__counter">{preferenceNote.length}/{PREFERENCE_NOTE_LIMIT}</span>
              </div>
              {mergedErrors.preference_note && (
                <span id={prefix + '-note-error'} role="alert" className="form-error-msg">
                  {mergedErrors.preference_note}
                </span>
              )}
            </div>
          )}

          {/* Advanced Accordion Toggle */}
          <div className="form-field advanced-toggle" style={{ gridColumn: 'span 12' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--color-ink)',
                fontWeight: 600,
                padding: '6px 0',
              }}
            >
              <span>{showAdvanced ? '▾ Thu gọn tùy chọn nâng cao' : '▸ Tùy chọn nâng cao'}</span>
            </button>
          </div>

          {/* Advanced Section Body */}
          {showAdvanced && (
            <div className="extra"
              style={{
                gridColumn: 'span 12',
                backgroundColor: 'var(--color-paper-warm)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                display: 'grid',
                gridTemplateColumns: 'repeat(12, 1fr)',
                gap: '16px',
              }}
            >
              {/* Day Window */}
              <div style={{ gridColumn: 'span 6' }}>
                <label htmlFor={prefix + '-dayStart'} className="form-label" style={{ fontSize: '0.8125rem' }}>
                  {isCrossProvince ? 'Giờ bắt đầu tham quan (Ngày 2+)' : 'Giờ bắt đầu mỗi ngày'}
                </label>
                <input id={prefix + '-dayStart'} aria-invalid={!!mergedErrors.day_window}
                  type="time"
                  className="form-input"
                  value={dayStart}
                  onChange={(e) => setDayStart(e.target.value)}
                />
              </div>
              <div style={{ gridColumn: 'span 6' }}>
                <label htmlFor={prefix + '-dayEnd'} className="form-label" style={{ fontSize: '0.8125rem' }}>Giờ kết thúc ngày (HH:mm)</label>
                <input id={prefix + '-dayEnd'} aria-invalid={!!mergedErrors.day_window}
                  type="time"
                  className="form-input"
                  value={dayEnd}
                  onChange={(e) => setDayEnd(e.target.value)}
                />
              </div>
              {mergedErrors.day_window && (
                <div style={{ gridColumn: 'span 12' }}>
                  <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.day_window}</span>
                </div>
              )}

              {/* Travel Limits */}
              <div style={{ gridColumn: 'span 4' }}>
                <label htmlFor={prefix + '-maxDailyTravel'} className="form-label" style={{ fontSize: '0.8125rem' }}>Di chuyển tối đa/ngày (phút)</label>
                <input id={prefix + '-maxDailyTravel'} aria-invalid={!!mergedErrors.max_daily_travel_minutes}
                  type="number"
                  min={30}
                  max={720}
                  className="form-input"
                  value={maxDailyTravel}
                  onChange={(e) => setMaxDailyTravel(parseInt(e.target.value) || 240)}
                />
                {mergedErrors.max_daily_travel_minutes && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.max_daily_travel_minutes}</span>}
              </div>

              <div style={{ gridColumn: 'span 4' }}>
                <label htmlFor={prefix + '-transferBuffer'} className="form-label" style={{ fontSize: '0.8125rem' }}>Đệm chuyển chặng (phút)</label>
                <input id={prefix + '-transferBuffer'} aria-invalid={!!mergedErrors.transfer_buffer_minutes}
                  type="number"
                  min={0}
                  max={60}
                  className="form-input"
                  value={transferBuffer}
                  onChange={(e) => setTransferBuffer(e.target.value === '' ? 15 : e.target.valueAsNumber)}
                />
                {mergedErrors.transfer_buffer_minutes && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.transfer_buffer_minutes}</span>}
              </div>

              <div style={{ gridColumn: 'span 4' }}>
                <label htmlFor={prefix + '-minBreak'} className="form-label" style={{ fontSize: '0.8125rem' }}>Nghỉ ngơi tối thiểu/ngày (phút)</label>
                <input id={prefix + '-minBreak'} aria-invalid={!!mergedErrors.min_break_minutes_per_day}
                  type="number"
                  min={0}
                  max={180}
                  className="form-input"
                  value={minBreak}
                  onChange={(e) => setMinBreak(e.target.value === '' ? 60 : e.target.valueAsNumber)}
                />
                {mergedErrors.min_break_minutes_per_day && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.min_break_minutes_per_day}</span>}
              </div>

              {/* Cost Preferences */}
              <div style={{ gridColumn: 'span 6' }}>
                <label htmlFor={prefix + '-roomPeople'} className="form-label" style={{ fontSize: '0.8125rem' }}>Quy ước số người mỗi phòng (1–4)</label>
                <input id={prefix + '-roomPeople'} aria-invalid={!!mergedErrors.room_people}
                  type="number"
                  min={1}
                  max={4}
                  className="form-input"
                  value={roomPeople}
                  onChange={(e) => setRoomPeople(parseInt(e.target.value) || 2)}
                />
                {mergedErrors.room_people && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.room_people}</span>}
              </div>

              <div style={{ gridColumn: 'span 6' }}>
                <label htmlFor={prefix + '-mealsPerDay'} className="form-label" style={{ fontSize: '0.8125rem' }}>Số bữa ăn nhóm/ngày (1–3)</label>
                <input id={prefix + '-mealsPerDay'} aria-invalid={!!mergedErrors.meals_per_person_per_day}
                  type="number"
                  min={1}
                  max={3}
                  className="form-input"
                  value={mealsPerDay}
                  onChange={(e) => setMealsPerDay(parseInt(e.target.value) || 3)}
                />
                {mergedErrors.meals_per_person_per_day && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.meals_per_person_per_day}</span>}
              </div>

              {/* Start Date */}
              <div style={{ gridColumn: 'span 12' }}>
                <label htmlFor={prefix + '-startDate'} className="form-label" style={{ fontSize: '0.8125rem' }}>Ngày khởi hành (tùy chọn)</label>
                <input id={prefix + '-startDate'} aria-invalid={!!mergedErrors.start_date}
                  type="date"
                  className="form-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginTop: '2px', display: 'block' }}>
                  Để trống để lập lịch tương đối theo Ngày 1, Ngày 2...
                </span>
                {mergedErrors.start_date && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.start_date}</span>}
                {clientWarnings.start_date && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-unverified-ink)', display: 'block', marginTop: '2px' }}>
                    {clientWarnings.start_date}
                  </span>
                )}
              </div>

              {/* Custom Prices Toggle */}
              <div style={{ gridColumn: 'span 12', marginTop: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    aria-describedby={showLivePriceHint ? priceHintId : undefined}
                    checked={enableCustomPrices}
                    onChange={(e) => setEnableCustomPrices(e.target.checked)}
                  />
                  <span>Tự ước tính đơn giá phòng &amp; tiền ăn (User Price Assumptions)</span>
                </label>
                {showLivePriceHint && (
                  <p id={priceHintId} style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', margin: '4px 0 0' }}>
                    Hệ thống có đơn giá tham khảo. Bật tùy chọn này để nhập khoảng giá phòng và tiền ăn của nhóm.
                  </p>
                )}
              </div>

              {enableCustomPrices && (
                <div style={{ gridColumn: 'span 12', display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '8px' }}>
                  {/* Food */}
                  <div style={{ padding: '12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-surface)' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: '8px' }}>Tiền ăn mỗi người/bữa (VND)</div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="number"
                        placeholder="Từ (VND)"
                        className="form-input"
                        aria-label="Giá bữa ăn thấp nhất" value={foodLower}
                        onChange={(e) => setFoodLower(parseInt(e.target.value) || 0)}
                      />
                      <span>&rarr;</span>
                      <input
                        type="number"
                        placeholder="Đến (VND)"
                        className="form-input"
                        aria-label="Giá bữa ăn cao nhất" value={foodUpper}
                        onChange={(e) => setFoodUpper(parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Ghi chú giả định (ví dụ: Suất ăn cơm niêu đặc sản)"
                      className="form-input"
                      style={{ marginTop: '6px' }}
                      aria-label="Căn cứ giá ăn uống" value={foodNote}
                      onChange={(e) => setFoodNote(e.target.value)}
                    />
                    {mergedErrors.price_food && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.price_food}</span>}
                  </div>

                  {/* Stay */}
                  <div style={{ padding: '12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-surface)' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: '8px' }}>Tiền phòng mỗi đêm (VND)</div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="number"
                        placeholder="Từ (VND)"
                        className="form-input"
                        aria-label="Giá phòng thấp nhất" value={stayLower}
                        onChange={(e) => setStayLower(parseInt(e.target.value) || 0)}
                      />
                      <span>&rarr;</span>
                      <input
                        type="number"
                        placeholder="Đến (VND)"
                        className="form-input"
                        aria-label="Giá phòng cao nhất" value={stayUpper}
                        onChange={(e) => setStayUpper(parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Ghi chú giả định (ví dụ: Khách sạn 3 sao gần trung tâm)"
                      className="form-input"
                      style={{ marginTop: '6px' }}
                      aria-label="Căn cứ giá phòng" value={stayNote}
                      onChange={(e) => setStayNote(e.target.value)}
                    />
                    {mergedErrors.price_stay && <span role="alert" tabIndex={-1} className="form-error-msg">{mergedErrors.price_stay}</span>}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Submit Action */}
        <div className="form-submit">
          {variant === 'drawer' && onCancel && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={isLoading}
            >
              Hủy bỏ
            </button>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: '12px 28px', fontSize: '0.9375rem' }}
            disabled={isLoading || retryAfterSeconds > 0}
          >
            {isLoading ? 'Đang lập lịch…' : variant === 'drawer' ? 'Tính toán lại' : 'Lập kế hoạch chuyến đi'}
          </button>
          {retryAfterSeconds > 0 && <span role="status">Thời gian chờ thử lại: {retryAfterSeconds} giây</span>}
        </div>
      </form>
      {variant === 'page' && (
        <aside className="trip-summary" aria-label="Tóm tắt chuyến đi">
          <h2>{origin.trim() || 'Điểm đi'} → {destination.trim() || 'Điểm đến'}</h2>
          <p>{tripType === 'round_trip' ? 'Khứ hồi' : 'Một chiều'} · {days} ngày · {travelers} người</p>
          <dl>
            {planService.supportsPace && showLivePriceHint && <div><dt>Nhịp độ</dt><dd>{paceOptions.find(p => p.value === pace)?.label}</dd></div>}
            <div><dt>Khung giờ</dt><dd>{dayStart} – {dayEnd}</dd></div>
            <div><dt>Ngân sách nhóm</dt><dd>{budgetVnd > 0 ? budgetVnd.toLocaleString('vi-VN') + ' ₫' : 'Chưa nhập'}</dd></div>
            <div><dt>Bình quân mỗi người</dt><dd>{budgetVnd > 0 ? Math.floor(budgetVnd / travelers).toLocaleString('vi-VN') + ' ₫' : '—'}</dd></div>
          </dl>
          <p>Chi phí còn thiếu sẽ được ghi riêng. Bạn có thể thêm giá ăn uống và lưu trú trong phần tùy chọn nâng cao.</p>
        </aside>
      )}
      </div>
    </div>
  );
};
