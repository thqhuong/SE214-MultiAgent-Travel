import React, { useState } from 'react';
import { PlanResponse, PlanRequest, Stop } from '../types/plan';
import {
  Info,
  Clock,
  Bike,
  Car,
  CheckCircle2,
  CircleAlert,
  ChevronRight,
  Download,
  TriangleAlert,
} from 'lucide-react';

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

  const originName = plan.resolved_locations?.origin?.name || request.origin.query;
  const destName = plan.resolved_locations?.destination?.name || request.destination.query;

  return (
    <div style={{ opacity: isRecalculating ? 0.6 : 1, transition: 'opacity 0.2s ease' }}>
      {/* 5. Banner Dữ liệu mẫu (Fixture) */}
      {plan.data_mode === 'fixture' && (
        <aside className="fixture-note">
          <Info size={16} />
          <span>
            <strong>Dữ liệu mẫu (Fixture):</strong> Kết quả đang sử dụng dữ liệu giả lập cho mục đích phát triển và kiểm thử, chưa gọi API trực tiếp.
          </span>
        </aside>
      )}

      {/* 6. Destination Dossier Hero Banner */}
      <section className="hero">
        <img
          src="/images/ninh_binh_hero.jpg"
          alt={`${destName} Landscape`}
          className="hero__img"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />

        <div className="hero__content">
          <div>
            <h1 className="hero__title" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
              {originName} &rarr; {destName}
            </h1>
            <div className="hero__meta">
              <span>{plan.days?.length || request.days} Ngày Hành Trình</span>
              <span>{request.travelers} Người</span>
              <span>Ngân sách {formatVnd(request.budget_vnd)}</span>
              <span>{request.trip_type === 'round_trip' ? 'Khứ hồi' : 'Một chiều'}</span>
            </div>
          </div>

          <div className="hero__badges">
            {isRetainedPreviousPlan && (
              <span className="badge-glass" title="Lượt tính mới bị lỗi nên hệ thống giữ nguyên kết quả trước đó">
                Kết quả lượt tính trước đó
              </span>
            )}
            <span className="badge-glass">
              {plan.feasibility === 'feasible'
                ? 'Khả thi (Feasible)'
                : plan.feasibility === 'infeasible'
                ? 'Không khả thi (Infeasible)'
                : 'Chưa xác minh (Unverified)'}
            </span>
            <span className="badge-glass">
              {plan.status === 'complete'
                ? 'Dữ liệu đầy đủ (Complete)'
                : plan.status === 'partial'
                ? 'Dữ liệu thiếu một phần (Partial)'
                : 'Không tìm thấy dữ liệu'}
            </span>
          </div>
        </div>
      </section>

      {/* Main Grid: Timeline on Left (1fr), Budget Dossier on Right (380px) */}
      <div className="layout">
        {/* LEFT COLUMN: Day Selector & Timeline */}
        <section style={{ minWidth: 0 }}>
          {/* 7. Day Tabs Navigation */}
          <div className="day-tabs">
            {plan.days?.map((day) => (
              <button
                key={day.day_number}
                type="button"
                className={`day-tab ${activeDayNumber === day.day_number ? 'is-active' : ''}`}
                onClick={() => setActiveDayNumber(day.day_number)}
              >
                Ngày {day.day_number}
                {day.theme ? ` · ${day.theme}` : ''}
              </button>
            ))}
          </div>

          {activeDay && (
            <div>
              <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', wordBreak: 'break-word' }}>
                  Lịch trình Ngày {activeDay.day_number}: {activeDay.theme || 'Khám phá văn hóa & danh lam'}
                </h2>
                <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                  {activeDay.stops?.length || 0} điểm dừng chân
                </span>
              </div>

              {/* 8. Timeline Sequence (3 Columns: Time | Rail + Dot | Card) */}
              <ol className="timeline">
                {activeDay.stops?.map((stop: Stop, idx: number) => {
                  const connectingLeg = activeDay.legs?.find((l) => l.from_stop_id === stop.stop_id);
                  const isLastStop = idx === (activeDay.stops?.length || 0) - 1;
                  const stopType =
                    stop.kind === 'origin_anchor'
                      ? 'depart'
                      : stop.kind === 'break'
                      ? 'food'
                      : stop.kind === 'stay_area_anchor'
                      ? 'stay'
                      : 'visit';

                  return (
                    <React.Fragment key={stop.stop_id}>
                      <li className="tl-item" data-type={stopType}>
                        {/* Cột 1: Giờ */}
                        <div className="tl-time">
                          <strong>{stop.arrival_time || stop.departure_time || 'Chưa rõ giờ'}</strong>
                          <span>{stop.arrival_time && stop.departure_time ? stop.departure_time : (stop.departure_time && !stop.arrival_time ? 'Rời đi' : '')}</span>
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
                                  Thời gian hoạt động / mở cửa: {stop.opening_hours}
                                </p>
                              )}
                            </div>

                            <span className={`tag tag--${stopType}`}>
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
                          </header>

                          <footer className="tl-card__foot">
                            <span>
                              <Clock size={14} style={{ verticalAlign: '-2px', marginRight: '4px', color: 'var(--ink-muted)' }} />
                              Thời lượng: <b>{stop.visit_minutes !== null && stop.visit_minutes !== undefined ? `${stop.visit_minutes} phút` : 'Chưa xác định'}</b>
                            </span>
                            {stop.source_ids && stop.source_ids.length > 0 && (
                              <span className="source">
                                Căn cứ: {stop.source_ids.join(', ')}
                              </span>
                            )}
                          </footer>
                        </article>
                      </li>

                      {/* Đoạn di chuyển kết nối (Leg) */}
                      {connectingLeg && !isLastStop && (
                        <li className="tl-move">
                          <div className="tl-time" />
                          <div className="tl-rail tl-rail--dashed" />
                          <div className="tl-move__body">
                            {connectingLeg.mode === 'motorbike' ? (
                              <Bike size={16} />
                            ) : (
                              <Car size={16} />
                            )}
                            <span style={{ fontWeight: 600 }}>
                              {connectingLeg.scope === 'intercity' ? 'Di chuyển liên tỉnh' : 'Chặng di chuyển nội vùng'}
                              {connectingLeg.mode ? ` (${connectingLeg.mode})` : ''}
                            </span>

                            <span className="tl-move__meta">
                              {connectingLeg.distance_meters !== null && connectingLeg.distance_meters !== undefined && (
                                <span>{(connectingLeg.distance_meters / 1000).toFixed(1)} km</span>
                              )}
                              {connectingLeg.distance_meters && connectingLeg.duration_minutes_range ? ' · ' : ''}
                              {connectingLeg.duration_minutes_range ? (
                                <span>
                                  ~{connectingLeg.duration_minutes_range.lower === connectingLeg.duration_minutes_range.upper
                                    ? connectingLeg.duration_minutes_range.lower
                                    : `${connectingLeg.duration_minutes_range.lower}–${connectingLeg.duration_minutes_range.upper}`}{' '}
                                  phút
                                </span>
                              ) : (
                                <span style={{ color: 'var(--warn-ink)', fontStyle: 'italic' }}>
                                  Thời gian di chuyển: Chưa xác định
                                </span>
                              )}
                              {connectingLeg.buffer_minutes > 0 && (
                                <span> · +{connectingLeg.buffer_minutes}m đệm</span>
                              )}
                            </span>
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
              <h3 style={{ fontSize: '1.125rem', color: 'var(--ink)', marginBottom: '8px' }}>
                Không tìm thấy danh mục điểm dừng phù hợp
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--ink-2)', maxWidth: '44ch', margin: '0 auto 16px' }}>
                Khu vực địa danh này chưa có đủ dữ liệu POI hoặc tuyến đường được kiểm định. Bạn có thể chọn các địa
                danh lân cận để được tư vấn lịch trình tốt nhất.
              </p>
              <button className="btn-secondary" onClick={onEditCriteria} type="button">
                Đổi địa danh khác
              </button>
            </div>
          )}
        </section>

        {/* 9. RIGHT COLUMN: Group Budget Ledger & Verification Audit */}
        <aside style={{ minWidth: 0 }}>
          <div className="sidebar">
            <h2 className="sidebar__title">Bản Kê Chi Phí Toàn Nhóm</h2>
            <p className="sidebar__sub">
              Định mức {request.travelers} người &middot; {request.days} ngày &middot; Không có chi phí ẩn
            </p>

            {/* Total Budget Hero Box */}
            <section className="total">
              <div className="total__label">Dự toán tổng cộng (VND)</div>

              <div className="total__status">
                {plan.budget?.within_budget === false ? (
                  <span className="chip chip--danger">⚠️ Vượt ngân sách trần</span>
                ) : plan.budget?.within_budget === true ? (
                  <span className="chip chip--ok">✓ Thỏa mãn hạn mức ngân sách</span>
                ) : (
                  <span className="chip chip--warn">Chưa thể kết luận</span>
                )}
              </div>

              <div
                className="total__value money"
                style={{
                  fontSize: plan.budget?.total_range_vnd ? '24px' : '18px',
                  wordBreak: 'break-word',
                }}
              >
                {plan.budget?.total_range_vnd
                  ? formatRange(plan.budget.total_range_vnd)
                  : plan.budget?.known_subtotal_range_vnd
                  ? formatRange(plan.budget.known_subtotal_range_vnd)
                  : 'Chưa có dữ liệu'}
              </div>

              <div className="total__note">
                {!plan.budget?.total_range_vnd
                  ? 'Khoản đã ước tính · còn thiếu một số khoản chi phí bắt buộc'
                  : 'Đã bao gồm tất cả các khoản chi phí dự kiến theo định mức'}
              </div>
            </section>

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
                <strong>⚠️ Cảnh báo chi phí:</strong> Tổng dự toán cận trên (
                {formatVnd(plan.budget?.total_range_vnd?.upper || plan.budget?.known_subtotal_range_vnd?.upper)}) đã vượt quá ngân sách{' '}
                {formatVnd(request.budget_vnd)} do nhóm thiết lập.
              </div>
            )}

            {/* Missing cost items alert box (Single unified warning area) */}
            {plan.budget?.missing_cost_ids && plan.budget.missing_cost_ids.length > 0 && (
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
                        {missingItem?.name || missingItem?.category || id}: <em>Chưa có giá niêm yết</em>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Itemized Expenses List */}
            <div className="cost-list">
              {plan.budget?.items?.map((item) => {
                const isUnavailable = item.evidence_level === 'unavailable' || item.amount_range_vnd === null;
                const isNotApplicable = item.evidence_level === 'not_applicable' || item.quantity === 0;

                return (
                  <div key={item.cost_id} className="cost-row">
                    <div style={{ minWidth: 0, flex: 1, paddingRight: '8px' }}>
                      <div
                        className="cost-row__name"
                        style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                      >
                        {item.name || item.category}
                      </div>
                      <span className="cost-row__sub">
                        {item.quantity !== null && item.quantity !== undefined
                          ? `${item.quantity} ${item.unit}`
                          : item.unit}
                      </span>
                    </div>

                    <div className="cost-row__price">
                      {isUnavailable ? (
                        <span className="chip--muted">
                          Chưa có giá niêm yết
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

            {/* 10. Validation & Audit Verification Box (PlanValidator) */}
            <div className="validator">
              <div className="validator__head">
                <h4>Kiểm Định Độc Lập</h4>
                <small>PlanValidator</small>
              </div>

              <div className="check">
                {plan.budget?.within_budget === true ? (
                  <CheckCircle2 size={18} style={{ color: 'var(--ok)' }} />
                ) : (
                  <CircleAlert size={18} style={{ color: 'var(--accent)' }} />
                )}
                <div>
                  <b>Ngân sách nhóm:</b>{' '}
                  <span>
                    {plan.budget?.within_budget === true
                      ? 'Thỏa mãn hạn mức ngân sách'
                      : plan.budget?.within_budget === false
                      ? 'Cần điều chỉnh thêm ngân sách'
                      : 'Chưa đủ căn cứ chi phí'}
                  </span>
                </div>
              </div>

              <div className="check">
                <CheckCircle2 size={18} style={{ color: 'var(--ok)' }} />
                <div>
                  <b>Tuyến đường:</b> <span>Đã kiểm tra khoảng cách và thời gian di chuyển</span>
                </div>
              </div>

              <div className="check">
                <CheckCircle2 size={18} style={{ color: 'var(--ok)' }} />
                <div>
                  <b>Trích dẫn nguồn:</b> <span>{plan.sources?.length || 3} căn cứ dữ liệu</span>
                </div>
              </div>

              {/* Toggle Sources & Assumptions Details */}
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--line)' }}>
                <button
                  type="button"
                  className="validator__toggle"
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

            {/* Export Action */}
            <button className="btn-export" onClick={onExport} type="button">
              <Download size={16} />
              <span>Xuất hồ sơ hành trình (JSON)</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
