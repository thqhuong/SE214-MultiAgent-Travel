import React, { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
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

interface TripInputFormProps {
  initialValues?: Partial<PlanRequest>;
  onSubmit: (request: PlanRequest) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  variant?: 'page' | 'drawer';
  serverBannerError?: string | null;
  retryAfterSeconds?: number;
  serverFieldErrors?: Record<string, string>;
}

export const TripInputForm: React.FC<TripInputFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  isLoading = false,
  variant = 'page',
  serverBannerError,
  retryAfterSeconds = 0,
  serverFieldErrors,
}) => {
  const defaults = mockFixtures.requests.roundTrip;
  const formId = useId();
  const optionsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).some((key) => !['origin', 'destination', 'days', 'travelers', 'budget_vnd'].includes(key))) {
      if (optionsRef.current) optionsRef.current.open = true;
      setShowAdvanced(true);
    }
  }, [serverFieldErrors]);

  // Basic Form States
  const [origin, setOrigin] = useState(initialValues?.origin?.query || defaults.origin.query);
  const [originProvince, setOriginProvince] = useState((initialValues ?? defaults).origin?.province ?? '');
  const [destination, setDestination] = useState(initialValues?.destination?.query || defaults.destination.query);
  const [destProvince, setDestProvince] = useState((initialValues ?? defaults).destination?.province ?? '');
  const [tripType, setTripType] = useState<TripType>(initialValues?.trip_type || defaults.trip_type);
  const [days, setDays] = useState<number>(initialValues?.days || defaults.days);
  const [travelers, setTravelers] = useState<number>(initialValues?.travelers || defaults.travelers);
  const [budgetVnd, setBudgetVnd] = useState<number>(initialValues?.budget_vnd ?? defaults.budget_vnd);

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

  // Interests
  const [selectedInterests, setSelectedInterests] = useState<InterestTag[]>(
    initialValues?.interests || defaults.interests
  );

  // Advanced Options Accordion State
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);
  const [dayStart, setDayStart] = useState<string>(initialValues?.constraints?.day_start || defaults.constraints.day_start);
  const [dayEnd, setDayEnd] = useState<string>(initialValues?.constraints?.day_end || defaults.constraints.day_end);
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
      const first = Object.keys(result.errors)[0];
      if (first && !['origin', 'destination', 'days', 'travelers', 'budget_vnd'].includes(first)) {
        if (optionsRef.current) optionsRef.current.open = true;
        setShowAdvanced(true);
      }
      window.requestAnimationFrame(() => {
        const field = document.getElementById(formId + '-' + first);
        (field ?? optionsRef.current?.querySelector('summary'))?.focus();
      });
      return;
    }

    onSubmit(fullRequest);
  };

  const handleApplyPreset = (preset: 'round_trip' | 'one_way' | 'one_way_custom') => {
    if (preset === 'round_trip') {
      const p = mockFixtures.requests.roundTrip;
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
      setEnableCustomPrices(false);
      setStartDate('');
    } else if (preset === 'one_way') {
      const p = mockFixtures.requests.oneWay;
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
      setEnableCustomPrices(false);
      setStartDate('');
    } else {
      const p = mockFixtures.requests.oneWayCustomPrices;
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
      setEnableCustomPrices(true);
      if (p.price_assumptions?.food_per_person_meal_vnd) {
        setFoodLower(p.price_assumptions.food_per_person_meal_vnd.range_vnd.lower);
        setFoodUpper(p.price_assumptions.food_per_person_meal_vnd.range_vnd.upper);
        setFoodNote(p.price_assumptions.food_per_person_meal_vnd.assumption);
      }
      if (p.price_assumptions?.stay_per_room_night_vnd) {
        setStayLower(p.price_assumptions.stay_per_room_night_vnd.range_vnd.lower);
        setStayUpper(p.price_assumptions.stay_per_room_night_vnd.range_vnd.upper);
        setStayNote(p.price_assumptions.stay_per_room_night_vnd.assumption);
      }
      setStartDate(p.start_date || '');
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

  const mergedErrors = { ...clientErrors, ...serverFieldErrors };

  return (
    <div className={variant === 'drawer' ? undefined : 'form-wrapper'}>
      {variant === 'page' && (
        <header className="form-hero-header">
          <h1 className="form-title">Lập chuyến đi</h1>
          <p className="form-subtitle">
            Nhập điểm đến, thời gian và ngân sách của nhóm để nhận lịch trình và dự toán.
          </p>
        </header>
      )}

      {/* Server Error Banner if any */}
      {serverBannerError && (
        <div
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
        <div className="form-presets-bar">
          <span className="form-presets-label">Gợi ý lộ trình:</span>
          <button
            type="button"
            className="form-preset-btn"
            onClick={() => handleApplyPreset('round_trip')}
          >
            Hà Nội &rarr; Ninh Bình (2N1Đ, 4 người)
          </button>
          <button
            type="button"
            className="form-preset-btn"
            onClick={() => handleApplyPreset('one_way')}
          >
            Đà Nẵng &rarr; Hội An (1N, 2 người)
          </button>
          <button
            type="button"
            className="form-preset-btn"
            onClick={() => handleApplyPreset('one_way_custom')}
          >
            TP.HCM &rarr; Cần Thơ (5N, Tự đặt giá)
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className={variant === 'drawer' ? 'planner-form planner-form-drawer' : 'card planner-form'} noValidate>
        <div className="form-grid">
          {/* Origin */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={formId + '-origin'} className="form-label">Điểm xuất phát *</label>
            <input
              id={formId + '-origin'}
              aria-invalid={!!mergedErrors.origin}
              aria-describedby={mergedErrors.origin ? formId + '-origin-error' : undefined}
              type="text"
              className={`form-input ${mergedErrors.origin ? 'has-error' : ''}`}
              placeholder="Ví dụ: Hà Nội, TP. Hồ Chí Minh..."
              value={origin}
              onChange={(e) => {
                const value = e.target.value;
                if (value.trim() !== origin.trim()) setOriginProvince('');
                setOrigin(value);
              }}
            />
            {mergedErrors.origin && <span id={formId + '-origin-error'} className="form-error-msg">{mergedErrors.origin}</span>}
          </div>

          {/* Destination */}
          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={formId + '-destination'} className="form-label">Điểm đến du lịch *</label>
            <input
              id={formId + '-destination'}
              aria-invalid={!!mergedErrors.destination}
              aria-describedby={mergedErrors.destination ? formId + '-destination-error' : undefined}
              type="text"
              className={`form-input ${mergedErrors.destination ? 'has-error' : ''}`}
              placeholder="Ví dụ: Ninh Bình, Cần Thơ, Sa Pa..."
              value={destination}
              onChange={(e) => {
                const value = e.target.value;
                if (value.trim() !== destination.trim()) setDestProvince('');
                setDestination(value);
              }}
            />
            {mergedErrors.destination && <span id={formId + '-destination-error'} className="form-error-msg">{mergedErrors.destination}</span>}
          </div>

          {/* Row 2: Days & Travelers — Rộng rãi, thoáng đãng, không bị chật chội */}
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

          <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
            <label htmlFor={formId + '-budget_vnd'} className="form-label">Tổng ngân sách toàn nhóm (VND) *</label>
            <input
              id={formId + '-budget_vnd'}
              aria-invalid={!!mergedErrors.budget_vnd}
              aria-describedby={mergedErrors.budget_vnd ? formId + '-budget_vnd-error' : undefined}
              type="number"
              step={1}
              min={1}
              className={`form-input ${mergedErrors.budget_vnd ? 'has-error' : ''}`}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(Number(e.target.value))}
            />
            <div style={{ marginTop: '6px' }}>
              <div style={{ fontSize: '13px', color: 'var(--primary-ink)', fontWeight: 500 }}>
                Tương đương: <strong>{new Intl.NumberFormat('vi-VN').format(budgetVnd)} đ</strong>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                Không có giá? Hệ thống sẽ ghi &ldquo;Chưa có dữ liệu&rdquo;, không mặc định bằng 0.
              </div>
            </div>
            {mergedErrors.budget_vnd && <span id={formId + '-budget_vnd-error'} className="form-error-msg">{mergedErrors.budget_vnd}</span>}
          </div>

        </div>

        <details className="planner-options" ref={optionsRef}>
          <summary>Tùy chỉnh chuyến đi <ChevronDown size={18} aria-hidden="true" /></summary>
          <div className="form-grid planner-options-grid">
            {/* Trip type */}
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
                Số ngày đã bao gồm thời gian di chuyển đi và về.
              </span>
            </div>

            {/* Intercity Transport */}
            <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
              <label htmlFor={formId + '-intercity_label'} className="form-label">Phương tiện liên tỉnh</label>
              <select
                id={formId + '-intercity_label'}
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
                    value={intercityLabel}
                    onChange={(e) => setIntercityLabel(e.target.value)}
                  />
                  {mergedErrors.intercity_label && <span className="form-error-msg">{mergedErrors.intercity_label}</span>}
                </div>
              )}
            </div>

            {/* Local Transport */}
            <div className="form-field" style={{ gridColumn: variant === 'drawer' ? 'span 12' : 'span 6' }}>
              <label htmlFor={formId + '-local_label'} className="form-label">Phương tiện tại điểm đến</label>
              <select
                id={formId + '-local_label'}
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
                {availableInterests.map((item) => (
                  <button
                    type="button"
                    aria-pressed={selectedInterests.includes(item.tag)}
                    key={item.tag}
                    className={`tag-chip ${selectedInterests.includes(item.tag) ? 'active' : ''}`}
                    onClick={() => toggleInterest(item.tag)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {mergedErrors.interests && <span className="form-error-msg">{mergedErrors.interests}</span>}
            </div>

            {/* Advanced Accordion Toggle */}
            <div className="form-field" style={{ gridColumn: 'span 12', marginTop: '12px' }}>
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
                <span>Tùy chọn nâng cao</span>
              </button>
            </div>

            {/* Advanced Section Body */}
            {showAdvanced && (
              <div
                className="planner-advanced-grid"
                style={{
                  gridColumn: 'span 12',
                  backgroundColor: 'var(--color-paper-warm)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '20px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                  gap: '16px',
                }}
              >
                {/* Day Window */}
                <div style={{ gridColumn: 'span 6' }}>
                  <label htmlFor={formId + '-day_window'} className="form-label" style={{ fontSize: '0.8125rem' }}>Giờ bắt đầu ngày (HH:mm)</label>
                  <input
                id={formId + '-day_window'}
                    type="time"
                    className="form-input"
                    value={dayStart}
                    onChange={(e) => setDayStart(e.target.value)}
                  />
                </div>
                <div style={{ gridColumn: 'span 6' }}>
                  <label htmlFor={formId + '-day_end'} className="form-label" style={{ fontSize: '0.8125rem' }}>Giờ kết thúc ngày (HH:mm)</label>
                  <input
                id={formId + '-day_end'}
                    type="time"
                    className="form-input"
                    value={dayEnd}
                    onChange={(e) => setDayEnd(e.target.value)}
                  />
                </div>
                {mergedErrors.day_window && (
                  <div style={{ gridColumn: 'span 12' }}>
                    <span className="form-error-msg">{mergedErrors.day_window}</span>
                  </div>
                )}

                {/* Travel Limits */}
                <div style={{ gridColumn: 'span 4' }}>
                  <label htmlFor={formId + '-max_daily_travel_minutes'} className="form-label" style={{ fontSize: '0.8125rem' }}>Di chuyển tối đa/ngày (phút)</label>
                  <input
                id={formId + '-max_daily_travel_minutes'}
                    type="number"
                    min={30}
                    max={720}
                    className="form-input"
                    value={maxDailyTravel}
                    onChange={(e) => setMaxDailyTravel(parseInt(e.target.value) || 240)}
                  />
                  {mergedErrors.max_daily_travel_minutes && <span className="form-error-msg">{mergedErrors.max_daily_travel_minutes}</span>}
                </div>

                <div style={{ gridColumn: 'span 4' }}>
                  <label htmlFor={formId + '-transfer_buffer_minutes'} className="form-label" style={{ fontSize: '0.8125rem' }}>Đệm chuyển chặng (phút)</label>
                  <input
                id={formId + '-transfer_buffer_minutes'}
                    type="number"
                    min={0}
                    max={60}
                    className="form-input"
                    value={transferBuffer}
                    onChange={(e) => setTransferBuffer(e.target.value === '' ? 15 : e.target.valueAsNumber)}
                  />
                  {mergedErrors.transfer_buffer_minutes && <span className="form-error-msg">{mergedErrors.transfer_buffer_minutes}</span>}
                </div>

                <div style={{ gridColumn: 'span 4' }}>
                  <label htmlFor={formId + '-min_break_minutes_per_day'} className="form-label" style={{ fontSize: '0.8125rem' }}>Nghỉ ngơi tối thiểu/ngày (phút)</label>
                  <input
                id={formId + '-min_break_minutes_per_day'}
                    type="number"
                    min={0}
                    max={180}
                    className="form-input"
                    value={minBreak}
                    onChange={(e) => setMinBreak(e.target.value === '' ? 60 : e.target.valueAsNumber)}
                  />
                  {mergedErrors.min_break_minutes_per_day && <span className="form-error-msg">{mergedErrors.min_break_minutes_per_day}</span>}
                </div>

                {/* Cost Preferences */}
                <div style={{ gridColumn: 'span 6' }}>
                  <label htmlFor={formId + '-room_people'} className="form-label" style={{ fontSize: '0.8125rem' }}>Quy ước số người mỗi phòng (1–4)</label>
                  <input
                id={formId + '-room_people'}
                    type="number"
                    min={1}
                    max={4}
                    className="form-input"
                    value={roomPeople}
                    onChange={(e) => setRoomPeople(parseInt(e.target.value) || 2)}
                  />
                  {mergedErrors.room_people && <span className="form-error-msg">{mergedErrors.room_people}</span>}
                </div>

                <div style={{ gridColumn: 'span 6' }}>
                  <label htmlFor={formId + '-meals_per_person_per_day'} className="form-label" style={{ fontSize: '0.8125rem' }}>Số bữa ăn nhóm/ngày (1–3)</label>
                  <input
                id={formId + '-meals_per_person_per_day'}
                    type="number"
                    min={1}
                    max={3}
                    className="form-input"
                    value={mealsPerDay}
                    onChange={(e) => setMealsPerDay(parseInt(e.target.value) || 3)}
                  />
                  {mergedErrors.meals_per_person_per_day && <span className="form-error-msg">{mergedErrors.meals_per_person_per_day}</span>}
                </div>

                {/* Start Date */}
                <div style={{ gridColumn: 'span 12' }}>
                  <label htmlFor={formId + '-start_date'} className="form-label" style={{ fontSize: '0.8125rem' }}>Ngày khởi hành (tùy chọn)</label>
                  <input
                id={formId + '-start_date'}
                    type="date"
                    className="form-input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)', marginTop: '2px', display: 'block' }}>
                    Để trống để lập lịch tương đối theo Ngày 1, Ngày 2...
                  </span>
                  {mergedErrors.start_date && <span className="form-error-msg">{mergedErrors.start_date}</span>}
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
                      checked={enableCustomPrices}
                      onChange={(e) => setEnableCustomPrices(e.target.checked)}
                    />
                    <span>Tự ước tính đơn giá phòng &amp; tiền ăn (User Price Assumptions)</span>
                  </label>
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
                          value={foodLower}
                          onChange={(e) => setFoodLower(parseInt(e.target.value) || 0)}
                        />
                        <span>&rarr;</span>
                        <input
                          type="number"
                          placeholder="Đến (VND)"
                          className="form-input"
                          value={foodUpper}
                          onChange={(e) => setFoodUpper(parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Ghi chú giả định (ví dụ: Suất ăn cơm niêu đặc sản)"
                        className="form-input"
                        style={{ marginTop: '6px' }}
                        value={foodNote}
                        onChange={(e) => setFoodNote(e.target.value)}
                      />
                      {mergedErrors.price_food && <span className="form-error-msg">{mergedErrors.price_food}</span>}
                    </div>

                    {/* Stay */}
                    <div style={{ padding: '12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-surface)' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: '8px' }}>Tiền phòng mỗi đêm (VND)</div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input
                          type="number"
                          placeholder="Từ (VND)"
                          className="form-input"
                          value={stayLower}
                          onChange={(e) => setStayLower(parseInt(e.target.value) || 0)}
                        />
                        <span>&rarr;</span>
                        <input
                          type="number"
                          placeholder="Đến (VND)"
                          className="form-input"
                          value={stayUpper}
                          onChange={(e) => setStayUpper(parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Ghi chú giả định (ví dụ: Khách sạn 3 sao gần trung tâm)"
                        className="form-input"
                        style={{ marginTop: '6px' }}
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
        </details>

        {/* Submit Action */}
        <div className="planner-submit">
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
            {isLoading ? 'Đang điều phối Agents...' : variant === 'drawer' ? 'Tính toán lại' : 'Lập Kế Hoạch Chuyến Đi'}
          </button>
          {retryAfterSeconds > 0 && <span role="status">Thời gian chờ thử lại: {retryAfterSeconds} giây</span>}
        </div>
      </form>
    </div>
  );
};
