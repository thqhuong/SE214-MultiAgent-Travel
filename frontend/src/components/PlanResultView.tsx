import React, { useState, useEffect } from 'react';
import { PlanResponse, PlanRequest, Stop } from '../types/plan';
import {
  AlertCircleIcon,
  BookOpenIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  DownloadIcon,
  FlightIcon,
  MotorbikeIcon,
  TrainIcon,
  TriangleAlertIcon,
  WalkIcon,
} from './Icons';

const findingGuidance: Record<string, string | undefined> = {
  BUDGET_EXCEEDED: 'Hãy tăng ngân sách nhóm hoặc rút ngắn chuyến đi.',
  MAX_DAILY_TRAVEL_EXCEEDED: 'Chọn điểm đến gần hơn hoặc tăng giới hạn di chuyển mỗi ngày.',
  DAY_WINDOW_EXCEEDED: 'Điều chỉnh giờ bắt đầu hoặc kết thúc ngày rồi tính lại.',
  NO_POI_EVIDENCE: 'Thử một địa danh lân cận để tìm điểm tham quan có nguồn.',
  MISSING_MANDATORY_COST: 'Xác nhận giá của khoản còn thiếu trước khi chốt ngân sách.',
  COST_QUOTES_MISSING: 'Xác nhận giá của khoản còn thiếu trước khi chốt ngân sách.',
};

interface PlanResultViewProps {
  plan: PlanResponse;
  request: PlanRequest;
  onEditCriteria: () => void;
  onExport: () => void;
  isRecalculating?: boolean;
  isRetainedPreviousPlan?: boolean;
}

const getHeroPalette = (destinationName: string): string => {
  const key = destinationName.toLowerCase();
  if (key.includes('đà nẵng') || key.includes('sơn trà') || key.includes('hải châu')) {
    return 'linear-gradient(135deg, #0B1713 0%, #0D333A 55%, #007A62 100%)';
  }
  if (key.includes('hội an') || key.includes('huế')) {
    return 'linear-gradient(135deg, #0B1713 0%, #242E27 55%, #006B55 100%)';
  }
  if (key.includes('cần thơ') || key.includes('hồ chí minh') || key.includes('bạc liêu')) {
    return 'linear-gradient(135deg, #0B1713 0%, #103A2D 55%, #007F65 100%)';
  }
  return 'linear-gradient(135deg, #0B1713 0%, #103227 55%, #006B55 100%)';
};

const renderLegIcon = (mode?: string) => {
  switch (mode) {
    case 'motorbike':
      return <MotorbikeIcon size={16} />;
    case 'train':
      return <TrainIcon size={16} />;
    case 'flight':
      return <FlightIcon size={16} />;
    case 'walk':
      return <WalkIcon size={16} />;
    default:
      return <CarIcon size={16} />;
  }
};

export const PlanResultView: React.FC<PlanResultViewProps> = ({
  plan,
  request,
  onEditCriteria,
  onExport,
  isRecalculating = false,
  isRetainedPreviousPlan = false,
}) => {
  const findings: NonNullable<PlanResponse['validation_findings']> = plan.validation_findings ?? [
    ...(plan.validation?.violations ?? []),
    ...(plan.validation?.unknowns ?? []),
  ];
  const defaultDay = plan.days?.[0]?.day_number ?? 1;
  const [activeDayNumber, setActiveDayNumber] = useState<number>(defaultDay);
  const [showSourcesDetails, setShowSourcesDetails] = useState<boolean>(false);

  useEffect(() => {
    if (!plan.days?.some((d) => d.day_number === activeDayNumber)) {
      setActiveDayNumber(plan.days?.[0]?.day_number ?? 1);
    }
  }, [plan, activeDayNumber]);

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
  const showNinhBinhHero = /ninh\s*bình|tràng\s*an|hoa\s*lư/i.test(destName);

  return (
    <div className="plan-result" aria-busy={isRecalculating}>
      {/* Destination Hero Banner */}
      <section className="hero" style={{ background: getHeroPalette(destName) }}>
        {showNinhBinhHero ? (
          <img
            src="/images/ninh_binh_hero.jpg"
            alt={destName}
            className="hero__img"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 800 300"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0.14,
              pointerEvents: 'none',
            }}
          >
            <path d="M-20 220 Q 180 120 390 190 T 820 140" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
            <path d="M-20 250 Q 210 150 430 220 T 820 175" fill="none" stroke="#FFFFFF" strokeWidth="1" />
            <path d="M-20 185 Q 160 95 360 160 T 820 105" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
          </svg>
        )}

        <div className="hero__content">
          <div>
            <h1 className="hero__title" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
              {originName} &rarr; {destName}
            </h1>
            <div className="hero__meta">
              <span>{plan.days?.length || request.days} Ngày Hành Trình</span>
              <span>&middot;</span>
              <span>{request.travelers} Người</span>
              <span>&middot;</span>
              <span className="money">Ngân sách {formatVnd(request.budget_vnd)}</span>
              <span>&middot;</span>
              <span>{request.trip_type === 'round_trip' ? 'Khứ hồi' : 'Một chiều'}</span>
            </div>
          </div>

          <div className="hero__badges">
            {isRetainedPreviousPlan && (
              <span className="badge-glass badge-glass--warn" title="Lượt tính mới bị lỗi nên hệ thống giữ nguyên kết quả trước đó">
                <TriangleAlertIcon size={14} />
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

      {/* Main Grid: Timeline on Left, Budget Dossier on Right */}
      <div className="layout">
        <section style={{ minWidth: 0 }}>
          <div className="day-tabs" role="group" aria-label="Chọn ngày trong lịch trình">
            {plan.days?.map((day) => (
              <button
                key={day.day_number}
                type="button"
                aria-pressed={activeDay?.day_number === day.day_number}
                className={`day-tab ${activeDay?.day_number === day.day_number ? 'is-active' : ''}`}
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
                <h2 style={{ fontSize: '22px', fontWeight: 600, wordBreak: 'break-word' }}>
                  Lịch trình Ngày {activeDay.day_number}: {activeDay.theme || 'Khám phá văn hóa & danh lam'}
                </h2>
                <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                  {activeDay.stops?.length || 0} điểm dừng chân
                </span>
              </div>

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
                        <div className="tl-time">
                          <strong>{stop.arrival_time || stop.departure_time || 'Chưa rõ giờ'}</strong>
                          <span>
                            {stop.arrival_time && stop.departure_time
                              ? stop.departure_time
                              : stop.departure_time && !stop.arrival_time
                              ? 'Rời đi'
                              : ''}
                          </span>
                        </div>

                        <div className="tl-rail">
                          <span className="tl-dot" />
                        </div>

                        <article className="tl-card">
                          <header className="tl-card__head">
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <h3 style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>{stop.name}</h3>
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
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <ClockIcon size={14} style={{ color: 'var(--ink-muted)' }} />
                              Thời lượng:{' '}
                              <b>
                                {stop.visit_minutes !== null && stop.visit_minutes !== undefined
                                  ? `${stop.visit_minutes} phút`
                                  : 'Chưa xác định'}
                              </b>
                            </span>
                            {stop.source_ids && stop.source_ids.length > 0 && (
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                                Căn cứ: {stop.source_ids.join(', ')}
                              </span>
                            )}
                          </footer>
                        </article>
                      </li>

                      {connectingLeg && !isLastStop && (
                        <li className="tl-move">
                          <div className="tl-time" />
                          <div className="tl-rail tl-rail--dashed" />
                          <div className="tl-move__body">
                            {renderLegIcon(connectingLeg.mode)}
                            <span style={{ fontWeight: 600 }}>
                              {connectingLeg.scope === 'intercity' ? 'Di chuyển liên tỉnh' : 'Chặng di chuyển nội vùng'}
                              {connectingLeg.mode ? ` (${connectingLeg.mode})` : ''}
                            </span>

                            <span>
                              {connectingLeg.distance_meters !== null && connectingLeg.distance_meters !== undefined && (
                                <span className="num">{(connectingLeg.distance_meters / 1000).toFixed(1)} km</span>
                              )}
                              {connectingLeg.distance_meters != null && connectingLeg.duration_minutes_range ? ' · ' : ''}
                              {connectingLeg.duration_minutes_range ? (
                                <span className="num">
                                  ~
                                  {connectingLeg.duration_minutes_range.lower === connectingLeg.duration_minutes_range.upper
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
                                <span className="num"> · +{connectingLeg.buffer_minutes}m đệm</span>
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
            <div className="vr-card" style={{ padding: '40px', textAlign: 'center', marginTop: '12px' }}>
              <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>
                Không tìm thấy danh mục điểm dừng phù hợp
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--ink-muted)', maxWidth: '44ch', margin: '0 auto 18px' }}>
                Khu vực địa danh này chưa có đủ dữ liệu điểm tham quan hoặc tuyến đường được kiểm định. Bạn có thể chọn các địa danh lân cận để lập lịch trình.
              </p>
              <button className="btn-secondary" onClick={onEditCriteria} type="button">
                Đổi địa danh khác
              </button>
            </div>
          )}

          <section className="citations" aria-labelledby="citation-heading">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <BookOpenIcon size={18} style={{ color: 'var(--primary)' }} />
              <h2 id="citation-heading" style={{ marginBottom: 0 }}>
                Trích dẫn hướng dẫn du lịch
              </h2>
            </div>
            {plan.rag_citations?.length ? (
              <ul>
                {plan.rag_citations.map((citation) => (
                  <li key={citation.citation_id}>
                    <h3 style={{ fontSize: '15px', fontWeight: 600 }}>{citation.title}</h3>
                    <blockquote>{citation.excerpt}</blockquote>
                    <p>
                      Nguồn:{' '}
                      {citation.source_url && /^https?:\/\//i.test(citation.source_url) ? (
                        <a href={citation.source_url} aria-label={`Nguồn của ${citation.title}`}>
                          {citation.source_url}
                        </a>
                      ) : (
                        citation.document_id
                      )}
                    </p>
                    <p>Giấy phép: {citation.license}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: '14px', color: 'var(--ink-muted)' }}>Chưa có trích dẫn phù hợp cho hành trình này.</p>
            )}
          </section>
        </section>

        {/* Right Sticky Budget & Verification Dossier */}
        <aside style={{ minWidth: 0 }}>
          <div className="sidebar">
            <h2 className="sidebar__title">Bản Kê Chi Phí Toàn Nhóm</h2>
            <p className="sidebar__sub">
              Định mức {request.travelers} người &middot; {request.days} ngày
            </p>

            <section className="total">
              <div className="total__head">
                <span className="total__label">Dự toán chi phí</span>
                {plan.budget?.within_budget === false ? (
                  <span className="chip chip--danger">Vượt ngân sách</span>
                ) : plan.budget?.within_budget === true ? (
                  <span className="chip chip--ok">Trong ngân sách</span>
                ) : (
                  <span className="chip chip--warn">Chưa đủ dữ liệu</span>
                )}
              </div>

              <div className="total__value money">{formatRange(plan.budget?.total_range_vnd)}</div>

              <div className="total__note">
                <span>
                  Ngân sách nhóm: <strong className="money">{formatVnd(request.budget_vnd)}</strong>
                </span>
                {!plan.budget?.total_range_vnd &&
                  plan.budget?.items.some((item) => item.amount_range_vnd != null) && (
                    <span>Tạm tính các khoản đã biết: {formatRange(plan.budget.known_subtotal_range_vnd)}</span>
                  )}
              </div>
            </section>

            {plan.budget?.within_budget === false && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '12px 14px',
                  borderRadius: 'var(--r-xs)',
                  background: 'var(--danger-bg)',
                  border: '1px solid var(--danger-line)',
                  color: 'var(--danger-ink)',
                  fontSize: '13px',
                }}
              >
                <strong>Cảnh báo chi phí:</strong> Tổng dự toán cận trên (
                {formatVnd(plan.budget?.total_range_vnd?.upper ?? plan.budget?.known_subtotal_range_vnd?.upper)}) đã vượt
                quá ngân sách {formatVnd(request.budget_vnd)} do nhóm thiết lập.
              </div>
            )}

            {plan.budget?.items.length > 0 && plan.budget.missing_cost_ids.length > 0 && (
              <div className="alert-missing">
                <strong>
                  <TriangleAlertIcon size={15} />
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

            <div className="cost-list">
              {plan.budget?.items?.map((item) => {
                const isUnavailable = item.evidence_level === 'unavailable' || item.amount_range_vnd === null;
                const isNotApplicable = item.evidence_level === 'not_applicable' || item.quantity === 0;

                return (
                  <div key={item.cost_id} className="cost-row">
                    <div style={{ minWidth: 0, flex: 1, paddingRight: '8px' }}>
                      <div className="cost-row__name" style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                        {item.name || item.category}
                      </div>
                      <span className="cost-row__sub">
                        {item.quantity !== null && item.quantity !== undefined ? `${item.quantity} ${item.unit}` : item.unit}
                      </span>
                    </div>

                    <div className="cost-row__price">
                      {isUnavailable ? (
                        <span style={{ color: 'var(--ink-muted)', fontSize: '12.5px' }}>Chưa có dữ liệu</span>
                      ) : isNotApplicable ? (
                        <span style={{ color: 'var(--ink-muted)', fontSize: '12.5px' }}>Không áp dụng (0đ)</span>
                      ) : (
                        formatRange(item.amount_range_vnd)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="validator">
              <div className="validator__head">
                <h3>Kết quả kiểm định</h3>
                <small>PlanValidator</small>
              </div>

              <div className="check">
                {plan.budget?.within_budget === true ? (
                  <CheckCircleIcon size={18} style={{ color: 'var(--ok)', flexShrink: 0 }} />
                ) : (
                  <AlertCircleIcon size={18} style={{ color: 'var(--warn-ink)', flexShrink: 0 }} />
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

              {findings.length > 0 ? (
                <ul className="finding-list">
                  {findings.map((finding, index) => (
                    <li key={`${finding.code}-${index}`}>
                      <strong>{finding.message}</strong>
                      <p style={{ marginTop: '3px', color: 'var(--ink-2)' }}>
                        {findingGuidance[finding.code] ??
                          finding.requirement ??
                          'Rà soát điều kiện chuyến đi rồi tính lại lịch trình.'}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ marginTop: '8px', fontSize: '12.5px', color: 'var(--ink-muted)' }}>
                  Kết quả không ghi nhận vấn đề kiểm định cụ thể.
                </p>
              )}

              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed var(--line)' }}>
                <button
                  type="button"
                  className="validator__toggle"
                  aria-expanded={showSourcesDetails}
                  onClick={() => setShowSourcesDetails(!showSourcesDetails)}
                >
                  <ChevronRightIcon
                    size={15}
                    style={{
                      transform: showSourcesDetails ? 'rotate(90deg)' : 'none',
                      transition: 'transform 260ms var(--ease)',
                    }}
                  />
                  <span>{showSourcesDetails ? 'Thu gọn căn cứ & giả định' : 'Xem căn cứ nguồn & giả định'}</span>
                </button>

                {showSourcesDetails && (
                  <div style={{ marginTop: '10px', fontSize: '12.5px', color: 'var(--ink-2)' }}>
                    {plan.assumptions && plan.assumptions.length > 0 && (
                      <div style={{ marginBottom: '10px' }}>
                        <strong style={{ color: 'var(--ink)' }}>Giả định tính toán:</strong>
                        <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                          {plan.assumptions.map((a) => (
                            <li key={a.assumption_id} style={{ marginTop: '3px' }}>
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
                            <li key={s.id} style={{ marginTop: '3px' }}>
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

            <button className="btn-export" onClick={onExport} type="button">
              <DownloadIcon size={16} />
              <span>Xuất hồ sơ hành trình (JSON)</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
