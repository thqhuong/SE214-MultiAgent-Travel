import React, { useState } from 'react';
import { PlanRequest, TripType, IntercityTransportMode, LocalTransportMode, InterestTag } from '../types/plan';
import { mockFixtures } from '../fixtures';

interface TripInputFormProps {
  initialValues?: Partial<PlanRequest>;
  onSubmit: (request: PlanRequest) => void;
  isLoading?: boolean;
}

export const TripInputForm: React.FC<TripInputFormProps> = ({
  initialValues,
  onSubmit,
  isLoading = false,
}) => {
  const defaults = mockFixtures.requests.roundTrip;

  const [origin, setOrigin] = useState(initialValues?.origin?.query || defaults.origin.query);
  const [destination, setDestination] = useState(initialValues?.destination?.query || defaults.destination.query);
  const [tripType, setTripType] = useState<TripType>(initialValues?.trip_type || defaults.trip_type);
  const [days, setDays] = useState<number>(initialValues?.days || defaults.days);
  const [travelers, setTravelers] = useState<number>(initialValues?.travelers || defaults.travelers);
  const [budgetVnd, setBudgetVnd] = useState<number>(initialValues?.budget_vnd || defaults.budget_vnd);
  const [intercityMode, setIntercityMode] = useState<IntercityTransportMode>(
    initialValues?.transport?.intercity?.preference || defaults.transport.intercity.preference
  );
  const [localMode, setLocalMode] = useState<LocalTransportMode>(
    initialValues?.transport?.local?.preference || defaults.transport.local.preference
  );
  const [selectedInterests, setSelectedInterests] = useState<InterestTag[]>(
    initialValues?.interests || defaults.interests
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!origin.trim() || origin.trim().length < 2) {
      newErrors.origin = 'Vui lòng nhập điểm xuất phát (tối thiểu 2 ký tự)';
    }

    if (!destination.trim() || destination.trim().length < 2) {
      newErrors.destination = 'Vui lòng nhập điểm đến du lịch (tối thiểu 2 ký tự)';
    }

    if (days < 1 || days > 5) {
      newErrors.days = 'Số ngày phải từ 1 đến 5 theo phạm vi MVP v1';
    }

    if (travelers < 1 || travelers > 10) {
      newErrors.travelers = 'Số người tham gia phải từ 1 đến 10';
    }

    if (!budgetVnd || budgetVnd <= 0) {
      newErrors.budgetVnd = 'Tổng ngân sách nhóm phải lớn hơn 0 VND';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const fullRequest: PlanRequest = {
      origin: { query: origin.trim(), province: null },
      destination: { query: destination.trim(), province: null },
      trip_type: tripType,
      days,
      travelers,
      budget_vnd: budgetVnd,
      interests: selectedInterests,
      transport: {
        intercity: { preference: intercityMode, label: null },
        local: { preference: localMode, label: null },
      },
      constraints: {
        day_start: '08:00',
        day_end: '18:00',
        max_daily_travel_minutes: 240,
        transfer_buffer_minutes: 15,
        min_break_minutes_per_day: 60,
      },
      cost_preferences: {
        room_people: 2,
        meals_per_person_per_day: 3,
      },
    };

    onSubmit(fullRequest);
  };

  const handleApplyPreset = (preset: 'round_trip' | 'one_way') => {
    if (preset === 'round_trip') {
      const p = mockFixtures.requests.roundTrip;
      setOrigin(p.origin.query);
      setDestination(p.destination.query);
      setTripType(p.trip_type);
      setDays(p.days);
      setTravelers(p.travelers);
      setBudgetVnd(p.budget_vnd);
      setIntercityMode(p.transport.intercity.preference);
      setLocalMode(p.transport.local.preference);
      setSelectedInterests(p.interests);
    } else {
      const p = mockFixtures.requests.oneWay;
      setOrigin(p.origin.query);
      setDestination(p.destination.query);
      setTripType(p.trip_type);
      setDays(p.days);
      setTravelers(p.travelers);
      setBudgetVnd(p.budget_vnd);
      setIntercityMode(p.transport.intercity.preference);
      setLocalMode(p.transport.local.preference);
      setSelectedInterests(p.interests);
    }
    setErrors({});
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
    { tag: 'nature', label: 'Thiên nhiên & Danh thắng' },
    { tag: 'culture', label: 'Di sản & Lịch sử' },
    { tag: 'food', label: 'Ẩm thực địa phương' },
    { tag: 'relaxation', label: 'Nghỉ dưỡng & Thư giãn' },
    { tag: 'family', label: 'Gia đình & Trẻ nhỏ' },
    { tag: 'adventure', label: 'Khám phá & Trải nghiệm' },
  ];

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto' }}>
      <header className="form-hero-header">
        <h1 className="form-title">Thiết Lập Chuyến Đi</h1>
        <p className="form-subtitle">
          Hệ thống Multi-Agent điều phối các công cụ địa lý OpenStreetMap, tính tuyến OpenRouteService và xây dựng dự toán ngân sách minh bạch.
        </p>
      </header>

      {/* Preset Itinerary Shortcuts */}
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
      </div>

      <form onSubmit={handleSubmit} className="card" style={{ padding: '36px' }}>
        <div className="form-grid">
          {/* Origin */}
          <div className="form-field" style={{ gridColumn: 'span 6' }}>
            <label className="form-label">Điểm xuất phát *</label>
            <input
              type="text"
              className={`form-input ${errors.origin ? 'has-error' : ''}`}
              placeholder="Ví dụ: Hà Nội, Hoàn Kiếm..."
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
            />
            {errors.origin && <span className="form-error-msg">{errors.origin}</span>}
          </div>

          {/* Destination */}
          <div className="form-field" style={{ gridColumn: 'span 6' }}>
            <label className="form-label">Điểm đến du lịch *</label>
            <input
              type="text"
              className={`form-input ${errors.destination ? 'has-error' : ''}`}
              placeholder="Ví dụ: Ninh Bình, Tam Cốc..."
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
            {errors.destination && <span className="form-error-msg">{errors.destination}</span>}
          </div>

          {/* Trip Type */}
          <div className="form-field" style={{ gridColumn: 'span 4' }}>
            <label className="form-label">Loại chuyến đi</label>
            <div className="segmented-control">
              <div
                className={`segmented-option ${tripType === 'round_trip' ? 'active' : ''}`}
                onClick={() => setTripType('round_trip')}
              >
                Khứ hồi
              </div>
              <div
                className={`segmented-option ${tripType === 'one_way' ? 'active' : ''}`}
                onClick={() => setTripType('one_way')}
              >
                Một chiều
              </div>
            </div>
          </div>

          {/* Days */}
          <div className="form-field" style={{ gridColumn: 'span 4' }}>
            <label className="form-label">Số ngày (1 – 5 ngày)</label>
            <input
              type="number"
              min={1}
              max={5}
              className={`form-input ${errors.days ? 'has-error' : ''}`}
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value) || 1)}
            />
            {errors.days && <span className="form-error-msg">{errors.days}</span>}
          </div>

          {/* Travelers */}
          <div className="form-field" style={{ gridColumn: 'span 4' }}>
            <label className="form-label">Số người tham gia (1 – 10)</label>
            <input
              type="number"
              min={1}
              max={10}
              className={`form-input ${errors.travelers ? 'has-error' : ''}`}
              value={travelers}
              onChange={(e) => setTravelers(parseInt(e.target.value) || 1)}
            />
            {errors.travelers && <span className="form-error-msg">{errors.travelers}</span>}
          </div>

          {/* Total Budget */}
          <div className="form-field" style={{ gridColumn: 'span 6' }}>
            <label className="form-label">Tổng ngân sách toàn nhóm (VND) *</label>
            <input
              type="number"
              step={100000}
              className={`form-input ${errors.budgetVnd ? 'has-error' : ''}`}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(parseInt(e.target.value) || 0)}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-ink-muted)' }}>
              Tương đương: {new Intl.NumberFormat('vi-VN').format(budgetVnd)} đ
            </span>
            {errors.budgetVnd && <span className="form-error-msg">{errors.budgetVnd}</span>}
          </div>

          {/* Intercity Transport */}
          <div className="form-field" style={{ gridColumn: 'span 3' }}>
            <label className="form-label">Phương tiện liên tỉnh</label>
            <select
              className="form-select"
              value={intercityMode}
              onChange={(e) => setIntercityMode(e.target.value as IntercityTransportMode)}
            >
              <option value="car">Ô tô du lịch</option>
              <option value="coach">Xe khách / Limousine</option>
              <option value="train">Tàu hỏa</option>
              <option value="motorbike">Xe máy</option>
              <option value="flight">Máy bay</option>
            </select>
          </div>

          {/* Local Transport */}
          <div className="form-field" style={{ gridColumn: 'span 3' }}>
            <label className="form-label">Phương tiện nội vùng</label>
            <select
              className="form-select"
              value={localMode}
              onChange={(e) => setLocalMode(e.target.value as LocalTransportMode)}
            >
              <option value="car">Xe ô tô / Taxi</option>
              <option value="motorbike">Xe máy thuê</option>
              <option value="walk">Đi bộ / Xe đạp</option>
            </select>
          </div>

          {/* Interests */}
          <div className="form-field" style={{ gridColumn: 'span 12' }}>
            <label className="form-label">Sở thích & Ưu tiên trải nghiệm (tối đa 5 mục)</label>
            <div className="tag-chips-wrap">
              {availableInterests.map((item) => (
                <div
                  key={item.tag}
                  className={`tag-chip ${selectedInterests.includes(item.tag) ? 'active' : ''}`}
                  onClick={() => toggleInterest(item.tag)}
                >
                  {item.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Submit Action */}
        <div style={{ marginTop: '36px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '14px' }}>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: '12px 28px', fontSize: '0.9375rem' }}
            disabled={isLoading}
          >
            {isLoading ? 'Đang điều phối Agents...' : 'Lập Kế Hoạch Chuyến Đi'}
          </button>
        </div>
      </form>
    </div>
  );
};
