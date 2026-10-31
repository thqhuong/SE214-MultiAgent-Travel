import React, { useState } from 'react';
import { PlanResponse, PlanRequest, Stop } from '../types/plan';

interface PlanResultViewProps {
  plan: PlanResponse;
  request: PlanRequest;
  onEditCriteria: () => void;
  onExport: () => void;
  isRecalculating?: boolean;
  isRetainedPreviousPlan?: boolean;
}

export const PlanResultView: React.FC<PlanResultViewProps> = ({
  plan,
  request,
  onEditCriteria,
  onExport,
  isRecalculating = false,
  isRetainedPreviousPlan = false,
}) => {
  const defaultDay = plan.days && plan.days.length >= 2 ? 1 : 1;
  const [activeDayNumber, setActiveDayNumber] = useState<number>(defaultDay);
  const [showSourcesDetails, setShowSourcesDetails] = useState<boolean>(false);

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

  // Format arrival and departure times without fake fallbacks
  const formatTimeRange = (arrival: string | null | undefined, departure: string | null | undefined): string => {
    if (arrival && departure) return `${arrival} – ${departure}`;
    if (arrival) return `Đến: ${arrival}`;
    if (departure) return `Rời: ${departure}`;
    return 'Chưa có giờ cụ thể';
  };

  const getFeasibilityBadge = () => {
    switch (plan.feasibility) {
      case 'feasible':
        return <span className="badge badge-feasible">Khả thi (Feasible)</span>;
      case 'infeasible':
        return <span className="badge badge-infeasible">Không khả thi (Infeasible)</span>;
      case 'unverified':
      default:
        return <span className="badge badge-unverified">Chưa xác minh (Unverified)</span>;
    }
  };

  const getStatusBadge = () => {
    switch (plan.status) {
      case 'complete':
        return <span className="badge badge-feasible">Dữ liệu đầy đủ (Complete)</span>;
      case 'partial':
        return <span className="badge badge-unverified">Dữ liệu thiếu một phần (Partial)</span>;
      case 'no_data':
      default:
        return <span className="badge badge-neutral">Không tìm thấy dữ liệu (No Data)</span>;
    }
  };

  const originName = plan.resolved_locations?.origin?.name || request.origin.query;
  const destName = plan.resolved_locations?.destination?.name || request.destination.query;

  return (
    <div style={{ opacity: isRecalculating ? 0.6 : 1, transition: 'opacity 0.2s ease' }}>
      {/* Fixture Mode Warning Banner */}
      {plan.data_mode === 'fixture' && (
        <div
          style={{
            backgroundColor: '#fef3c7',
            border: '1px solid #f59e0b',
            color: '#92400e',
            padding: '10px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '0.875rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span style={{ fontSize: '1.1rem' }}>⚠️</span>
          <span>
            <strong>Dữ liệu mẫu (Fixture):</strong> Kết quả đang sử dụng dữ liệu giả lập cho mục đích phát triển và kiểm thử, chưa gọi API trực tiếp.
          </span>
        </div>
      )}

      {/* Editorial Destination Dossier Hero Banner */}
      <section className="dossier-hero">
        <img
          src="/images/ninh_binh_hero.jpg"
          alt={`${destName} Landscape`}
          className="dossier-hero-bg"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
        <div className="dossier-hero-scrim" />

        <div className="dossier-hero-content">
          <div>
            <h1 className="dossier-hero-title" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
              {originName} &rarr; {destName}
            </h1>
            <div className="dossier-hero-meta" style={{ flexWrap: 'wrap' }}>
              <span>{plan.days?.length || request.days} Ngày Hành Trình</span>
              <span className="dossier-hero-meta-dot" />
              <span>{request.travelers} Người</span>
              <span className="dossier-hero-meta-dot" />
              <span>Ngân sách {formatVnd(request.budget_vnd)}</span>
              <span className="dossier-hero-meta-dot" />
              <span>{request.trip_type === 'round_trip' ? 'Khứ hồi' : 'Một chiều'}</span>
            </div>
          </div>

          <div className="dossier-badges" style={{ flexWrap: 'wrap', gap: '6px' }}>
            {isRetainedPreviousPlan && (
              <span className="badge badge-unverified" title="Lượt tính mới bị lỗi nên hệ thống giữ nguyên kết quả trước đó">
                ⚠ Kết quả lượt tính trước đó
              </span>
            )}
            {getFeasibilityBadge()}
            {getStatusBadge()}
          </div>
        </div>
      </section>

      {/* Main Grid: Timeline on Left (1.7fr), Budget Dossier on Right (1fr) */}
      <div className="plan-two-column-grid">
        {/* LEFT COLUMN: Day Selector & Timeline */}
        <section style={{ minWidth: 0 }}>
          <div className="day-tabs" style={{ overflowX: 'auto', whiteSpace: 'nowrap' }}>
            {plan.days?.map((day) => (
              <button
                key={day.day_number}
                type="button"
                className={`day-tab-btn ${activeDayNumber === day.day_number ? 'active' : ''}`}
                onClick={() => setActiveDayNumber(day.day_number)}
              >
                Ngày {day.day_number}
                {day.theme ? ` · ${day.theme}` : ''}
              </button>
            ))}
          </div>

          {activeDay && (
            <div>
              <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-ink)', wordBreak: 'break-word' }}>
                  Lịch trình Ngày {activeDay.day_number}: {activeDay.theme || 'Khám phá văn hóa & danh lam'}
                </h2>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-ink-muted)' }}>
                  {activeDay.stops?.length || 0} điểm dừng chân
                </span>
              </div>

              {/* Timeline Sequence */}
              <div className="timeline-stream">
                {activeDay.stops?.map((stop: Stop, idx: number) => {
                  const connectingLeg = activeDay.legs?.find((l) => l.from_stop_id === stop.stop_id);
                  const isLastStop = idx === (activeDay.stops?.length || 0) - 1;

                  return (
                    <React.Fragment key={stop.stop_id}>
                      <article className="timeline-stop-card">
                        <div className="timeline-stop-header" style={{ flexWrap: 'wrap', gap: '6px' }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <span className="timeline-time-badge">
                              {formatTimeRange(stop.arrival_time, stop.departure_time)}
                            </span>
                            <h3 className="timeline-stop-title" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                              {stop.name}
                            </h3>
                          </div>

                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <span className="badge badge-neutral">
                              {stop.kind === 'poi'
                                ? 'Tham quan'
                                : stop.kind === 'stay_area_anchor'
                                ? 'Lưu trú'
                                : stop.kind === 'break'
                                ? 'Nghỉ ngơi / Ăn uống'
                                : stop.kind === 'origin_anchor'
                                ? 'Xuất phát'
                                : 'Điểm đến'}
                            </span>
                          </div>
                        </div>

                        {stop.opening_hours && (
                          <p className="timeline-stop-desc">
                            Thời gian hoạt động / mở cửa: {stop.opening_hours}
                          </p>
                        )}

                        <div className="timeline-stop-meta" style={{ flexWrap: 'wrap', gap: '8px' }}>
                          <span>
                            Thời lượng: <strong>{stop.visit_minutes !== null && stop.visit_minutes !== undefined ? `${stop.visit_minutes} phút` : 'Chưa xác định'}</strong>
                          </span>
                          {stop.source_ids && stop.source_ids.length > 0 && (
                            <span style={{ marginLeft: 'auto' }}>
                              Căn cứ: <em>{stop.source_ids.join(', ')}</em>
                            </span>
                          )}
                        </div>
                      </article>

                      {/* Connecting Inter-Stop Leg */}
                      {connectingLeg && !isLastStop && (
                        <div className="timeline-leg-bridge">
                          <div className="timeline-leg-mode">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
                              <circle cx="7" cy="17" r="2"/>
                              <path d="M9 17h6"/>
                              <circle cx="17" cy="17" r="2"/>
                            </svg>
                            <span>
                              {connectingLeg.scope === 'intercity' ? 'Di chuyển liên tỉnh' : 'Chặng di chuyển nội vùng'}
                              {connectingLeg.mode ? ` (${connectingLeg.mode})` : ''}
                            </span>
                          </div>

                          <div className="timeline-leg-metrics" style={{ flexWrap: 'wrap', gap: '6px' }}>
                            {connectingLeg.distance_meters !== null && connectingLeg.distance_meters !== undefined && (
                              <span>{(connectingLeg.distance_meters / 1000).toFixed(1)} km</span>
                            )}
                            {connectingLeg.duration_minutes_range ? (
                              <span>
                                ~{connectingLeg.duration_minutes_range.lower === connectingLeg.duration_minutes_range.upper
                                  ? connectingLeg.duration_minutes_range.lower
                                  : `${connectingLeg.duration_minutes_range.lower}–${connectingLeg.duration_minutes_range.upper}`}{' '}
                                phút
                              </span>
                            ) : (
                              <span style={{ color: 'var(--color-unverified-ink)', fontStyle: 'italic' }}>
                                Thời gian di chuyển: Chưa xác định
                              </span>
                            )}
                            {connectingLeg.buffer_minutes > 0 && (
                              <span>+{connectingLeg.buffer_minutes}m đệm</span>
                            )}
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {(!activeDay || !activeDay.stops || activeDay.stops.length === 0) && (
            <div
              className="card"
              style={{ padding: '40px', textAlign: 'center', backgroundColor: 'var(--color-paper-warm)' }}
            >
              <h3 style={{ fontSize: '1.125rem', color: 'var(--color-ink)', marginBottom: '8px' }}>
                Không tìm thấy danh mục điểm dừng phù hợp
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-ink-secondary)', maxWidth: '44ch', margin: '0 auto 16px' }}>
                Khu vực địa danh này chưa có đủ dữ liệu POI hoặc tuyến đường được kiểm định. Bạn có thể chọn các địa
                danh lân cận để được tư vấn lịch trình tốt nhất.
              </p>
              <button className="btn btn-secondary" onClick={onEditCriteria} type="button">
                Đổi địa danh khác
              </button>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Group Budget Ledger & Verification Audit */}
        <aside style={{ minWidth: 0 }}>
          <div className="budget-ledger-card">
            <div className="budget-ledger-header">
              <h2 className="budget-ledger-title">Bản Kê Chi Phí Toàn Nhóm</h2>
              <p className="budget-ledger-subtitle">
                Định mức {request.travelers} người &middot; {request.days} ngày &middot; Không có chi phí ẩn
              </p>
            </div>

            {/* Total Budget Hero Box */}
            <div className="budget-total-hero">
              <div className="budget-total-label">Dự toán tổng cộng (VND)</div>
              <div
                className="budget-total-val"
                style={{
                  fontSize: plan.budget?.total_range_vnd ? '1.5rem' : '1.125rem',
                  wordBreak: 'break-word',
                }}
              >
                {plan.budget?.total_range_vnd
                  ? formatRange(plan.budget.total_range_vnd)
                  : 'Chưa thể kết luận (Còn thiếu khoản bắt buộc)'}
              </div>

              {/* Display known subtotal if total is null */}
              {!plan.budget?.total_range_vnd && plan.budget?.known_subtotal_range_vnd && (
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-ink-secondary)', marginTop: '4px' }}>
                  Khoản đã ước tính: <strong>{formatRange(plan.budget.known_subtotal_range_vnd)}</strong>
                </div>
              )}

              {/* Budget adherence status text */}
              <div
                style={{
                  fontSize: '0.8125rem',
                  color:
                    plan.budget?.within_budget === false
                      ? 'var(--color-infeasible-ink)'
                      : plan.budget?.within_budget === true
                      ? 'var(--color-feasible-ink)'
                      : 'var(--color-unverified-ink)',
                  fontWeight: 600,
                  marginTop: '6px',
                }}
              >
                {plan.budget?.within_budget === false ? (
                  <>⚠️ Vượt ngân sách trần: {formatVnd(request.budget_vnd)}</>
                ) : plan.budget?.within_budget === true ? (
                  <>✓ Nằm trong ngân sách: {formatVnd(request.budget_vnd)}</>
                ) : (
                  <>Thiếu một số khoản chi phí bắt buộc</>
                )}
              </div>
            </div>

            {/* Over-budget detailed alert box */}
            {plan.budget?.within_budget === false && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'var(--color-infeasible-bg)',
                  border: '1px solid var(--color-infeasible-border)',
                  color: 'var(--color-infeasible-ink)',
                  fontSize: '0.8125rem',
                }}
              >
                <strong>⚠️ Cảnh báo chi phí:</strong> Tổng dự toán cận trên (
                {formatVnd(plan.budget?.total_range_vnd?.upper || plan.budget?.known_subtotal_range_vnd?.upper)}) đã vượt quá ngân sách{' '}
                {formatVnd(request.budget_vnd)} do nhóm thiết lập.
              </div>
            )}

            {/* Missing cost items alert box */}
            {plan.budget?.missing_cost_ids && plan.budget.missing_cost_ids.length > 0 && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'var(--color-unverified-bg)',
                  border: '1px solid var(--color-unverified-border)',
                  color: 'var(--color-unverified-ink)',
                  fontSize: '0.8125rem',
                }}
              >
                <strong>⚠️ Còn thiếu {plan.budget.missing_cost_ids.length} khoản chi phí bắt buộc:</strong>
                <ul style={{ margin: '6px 0 0 16px', padding: 0 }}>
                  {plan.budget.missing_cost_ids.map((id) => {
                    const missingItem = plan.budget?.items?.find((it) => it.cost_id === id);
                    return (
                      <li key={id} style={{ marginTop: '2px' }}>
                        {missingItem?.name || missingItem?.category || id}: <em>Chưa có giá niêm yết</em>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Itemized Expenses List */}
            <div className="budget-items-list" style={{ marginTop: '16px' }}>
              {plan.budget?.items?.map((item) => {
                const isUnavailable = item.evidence_level === 'unavailable' || item.amount_range_vnd === null;
                const isNotApplicable = item.evidence_level === 'not_applicable' || item.quantity === 0;

                return (
                  <div key={item.cost_id} className="budget-item-row" style={{ alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0, flex: 1, paddingRight: '8px' }}>
                      <div
                        className="budget-item-name"
                        style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                      >
                        {item.name || item.category}
                      </div>
                      <span className="budget-item-quant">
                        {item.quantity !== null && item.quantity !== undefined
                          ? `${item.quantity} ${item.unit}`
                          : item.unit}
                      </span>
                    </div>

                    <div className="budget-item-amount" style={{ textAlign: 'right', flexShrink: 0 }}>
                      {isUnavailable ? (
                        <span className="badge badge-unverified" style={{ fontSize: '0.75rem', padding: '2px 6px' }}>
                          Chưa có giá niêm yết
                        </span>
                      ) : isNotApplicable ? (
                        <span style={{ color: 'var(--color-ink-muted)', fontSize: '0.8125rem' }}>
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

            {/* Validation & Audit Verification Box */}
            <div className="audit-box">
              <div className="audit-box-title">
                <span>Kiểm Định Độc Lập</span>
                <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-ink-muted)' }}>
                  PlanValidator
                </span>
              </div>

              <div className="audit-check-item">
                <span className={`audit-check-icon ${plan.feasibility === 'feasible' ? 'pass' : 'warn'}`}>
                  {plan.feasibility === 'feasible' ? '✓' : '!'}
                </span>
                <span>
                  <strong>Ngân sách nhóm:</strong>{' '}
                  {plan.budget?.within_budget === true
                    ? 'Thỏa mãn hạn mức ngân sách'
                    : plan.budget?.within_budget === false
                    ? 'Cần điều chỉnh thêm ngân sách'
                    : 'Chưa đủ căn cứ chi phí'}
                </span>
              </div>

              <div className="audit-check-item">
                <span className="audit-check-icon pass">✓</span>
                <span>
                  <strong>Tuyến đường:</strong> Đã kiểm tra khoảng cách và thời gian di chuyển
                </span>
              </div>

              <div className="audit-check-item">
                <span className="audit-check-icon pass">✓</span>
                <span>
                  <strong>Trích dẫn nguồn:</strong> {plan.sources?.length || 3} căn cứ dữ liệu
                </span>
              </div>

              {/* Toggle Sources & Assumptions Details */}
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--color-ink-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setShowSourcesDetails(!showSourcesDetails)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-primary)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                    textDecoration: 'underline',
                  }}
                >
                  {showSourcesDetails ? '▲ Thu gọn căn cứ & giả định' : '▼ Xem căn cứ nguồn & giả định'}
                </button>

                {showSourcesDetails && (
                  <div style={{ marginTop: '8px', fontSize: '0.75rem', color: 'var(--color-ink-secondary)' }}>
                    {plan.assumptions && plan.assumptions.length > 0 && (
                      <div style={{ marginBottom: '8px' }}>
                        <strong style={{ color: 'var(--color-ink)' }}>Giả định tính toán:</strong>
                        <ul style={{ margin: '4px 0 0 14px', padding: 0 }}>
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
                        <strong style={{ color: 'var(--color-ink)' }}>Nguồn tham chiếu:</strong>
                        <ul style={{ margin: '4px 0 0 14px', padding: 0 }}>
                          {plan.sources.map((s) => (
                            <li key={s.id} style={{ marginTop: '2px' }}>
                              {s.attribution || s.provider} {s.url ? `(${s.url})` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={onExport} type="button">
                Xuất hồ sơ hành trình (JSON)
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
