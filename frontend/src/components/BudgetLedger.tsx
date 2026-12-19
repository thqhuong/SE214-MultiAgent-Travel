import { useId, useState } from 'react';
import { ChevronRight, Download, TriangleAlert, Wallet } from 'lucide-react';
import type { CostItem, PlanRequest, PlanResponse } from '../types/plan';
import { paceOptions } from '../utils/activities';
import { budgetOverview, costLabel, formatRange, formatVnd, groupAmount } from '../utils/tripBudget';
import { ResultDetails } from './ResultDetails';

const COST_UNITS: Record<string, { quantity: string; price: string }> = {
  group_leg: { quantity: 'chặng', price: 'chặng (cả nhóm)' },
  person_leg: { quantity: 'chặng tính theo người', price: 'người mỗi chặng' },
  group_trip: { quantity: 'chuyến', price: 'chuyến (cả nhóm)' },
  room_night: { quantity: 'đêm phòng', price: 'đêm phòng' },
  person_meal: { quantity: 'bữa ăn', price: 'bữa mỗi người' },
  person_visit: { quantity: 'lượt tham quan', price: 'lượt mỗi người' },
};

const budgetGroups = [
  ['Lưu trú', 'stay'],
  ['Ăn uống', 'food'],
  ['Di chuyển', 'transport'],
  ['Vé tham quan', 'activity'],
  ['Chi phí khác', 'other'],
] as const;

const findingGuidance: Record<string, string | undefined> = {
  BUDGET_EXCEEDED: 'Hãy tăng ngân sách nhóm hoặc rút ngắn chuyến đi.',
  MAX_DAILY_TRAVEL_EXCEEDED: 'Chọn điểm đến gần hơn hoặc tăng giới hạn di chuyển mỗi ngày.',
  DAY_WINDOW_EXCEEDED: 'Điều chỉnh giờ bắt đầu hoặc kết thúc ngày rồi tính lại.',
  NO_POI_EVIDENCE: 'Thử một địa danh lân cận để tìm điểm tham quan có nguồn.',
  MISSING_MANDATORY_COST: 'Xác nhận giá của khoản còn thiếu trước khi chốt ngân sách.',
  COST_QUOTES_MISSING: 'Xác nhận giá của khoản còn thiếu trước khi chốt ngân sách.',
};

function CostBasis({ item, plan, unavailable }: {
  item: CostItem;
  plan: PlanResponse;
  unavailable: boolean;
}) {
  const sources = plan.sources?.filter(source => item.source_ids.includes(source.id)) ?? [];
  const assumptions = plan.assumptions?.filter(note => item.assumption_ids.includes(note.assumption_id)) ?? [];
  if (!sources.length && !assumptions.length && !unavailable) return null;
  return (
    <div className="cost-basis">
      {sources.map(source => (
        <p key={source.id}>Nguồn {source.url && /^https?:\/\//i.test(source.url)
          ? <a href={source.url} target="_blank" rel="noreferrer">{source.provider}</a>
          : source.provider} · {source.attribution}</p>
      ))}
      {assumptions.map(note => <p key={note.assumption_id}>{note.text}</p>)}
      {!sources.length && unavailable && <p>Chưa có nguồn xác nhận giá.</p>}
    </div>
  );
}

export function BudgetLedger({ plan, request, overview, onExport }: {
  plan: PlanResponse;
  request: PlanRequest;
  overview: ReturnType<typeof budgetOverview>;
  onExport: () => void;
}) {
  const findings: NonNullable<PlanResponse['validation_findings']> = plan.validation_findings ?? [
    ...(plan.validation?.violations ?? []),
    ...(plan.validation?.unknowns ?? []),
  ];
  const { total, known, missing, within } = overview;
  const [showSourcesDetails, setShowSourcesDetails] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const prefix = useId();
  const absent = missing.filter(id => !plan.budget.items.some(item => item.cost_id === id));
  const mealCount = plan.days.flatMap(d => d.stops).filter(s => s.purpose === 'meal').length;

  function openCost(id: string) {
    setExpanded(true);
    requestAnimationFrame(() => {
      const row = document.getElementById(prefix + id);
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'center' });
    });
  }

  const budgetSummary = (
    <>
      <p className="sidebar__sub">
        Định mức {request.travelers} người &middot; {request.days} ngày
        {plan.pace && <> · {paceOptions.find(p => p.value === plan.pace)?.label}</>}
      </p>

      <section className="total">
        <div className="total__head">
          <span className="total__label">{total ? 'Dự toán chi phí' : known ? 'Tạm tính các khoản đã biết' : 'Dự toán chi phí'}</span>
          {within === false ? (
            <span className="chip chip--danger">Vượt ngân sách</span>
          ) : within === true ? (
            <span className="chip chip--ok">Trong ngân sách</span>
          ) : (
            <span className="chip chip--warn">Chưa đủ dữ liệu</span>
          )}
        </div>

        <div className="total__value money">
          {formatRange(total ?? known)}
        </div>

        <div className="total__note">
          <span>Ngân sách nhóm: <strong>{formatVnd(request.budget_vnd)}</strong></span>
          {!total && known && <span>Chưa đủ giá để tính tổng chi phí.</span>}
        </div>
      </section>

      <dl className="budget-groups">
        {budgetGroups.map(([label, category]) => {
          if (category === 'other' && !plan.budget.items.some(item => item.category === 'other')) return null;
          const amount = groupAmount(plan.budget.items, category, missing);
          return (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{amount ? formatRange(amount) : 'Chưa đủ dữ liệu'}</dd>
            </div>
          );
        })}
      </dl>

      {/* Over-budget detailed alert box */}
      {within === false && (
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
          {total
            ? 'Mức dự toán cao nhất là ' + formatVnd(total.upper)
            : 'Riêng những khoản đã biết có giá từ ' + formatVnd(plan.budget.known_subtotal_range_vnd?.lower)}
          , vượt ngân sách {formatVnd(request.budget_vnd)}. Hãy xem lại số ngày hoặc các khoản dự tính.
        </div>
      )}

      {missing.length > 0 && (
        <div className="alert-missing">
          <strong><TriangleAlert size={15} />Cần xác nhận giá của {missing.length} khoản</strong>
          <ul>
            {missing.map(id => (
              <li key={id}>
                <button type="button" onClick={() => openCost(id)}>
                  {costLabel(id, plan.budget.items.find(item => item.cost_id === id))}<ChevronRight size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );

  return (
    <div className="sidebar" id="ledger" tabIndex={-1}>
      <ResultDetails
        label="chi tiết chi phí" open={expanded} onToggle={() => setExpanded(!expanded)}
        heading={<h2 className="sidebar__title"><Wallet size={19} aria-hidden="true" />Bản kê chi phí toàn nhóm</h2>}
        summary={budgetSummary}
      >
        {(mealCount > 0 || plan.budget.items.length > 0 || missing.length > 0) && <>
          {mealCount > 0 && <p className="meal-ledger">
            Đã chọn quán cho {mealCount} bữa. Dự toán gồm {plan.budget.quantity_basis.person_meals} suất ăn cho cả nhóm.
            {plan.days.some(d => d.stops.some(s => s.purpose === 'cafe')) && ' Cà phê được tính riêng ở chi phí khác.'}
          </p>}
          <div className="cost-list">
            {plan.budget?.items?.map((item) => {
              const isUnavailable = missing.includes(item.cost_id) || item.evidence_level === 'unavailable' || item.amount_range_vnd === null;
              const isNotApplicable = item.evidence_level === 'not_applicable';
              const unit = COST_UNITS[item.unit];
              const unitLabel = unit?.quantity ?? item.unit;
              const quantityLabel = item.quantity != null && (unit || !/^\d/.test(unitLabel))
                ? `${item.quantity.toLocaleString('vi-VN')} ${unitLabel}`
                : unitLabel;

              return (
                <div key={item.cost_id} id={prefix + item.cost_id} tabIndex={-1} className="cost-row">
                  <div style={{ minWidth: 0, flex: 1, paddingRight: '8px' }}>
                    <div
                      className="cost-row__name"
                      style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}
                    >
                      {costLabel(item.cost_id, item)}
                    </div>
                    <span className="cost-row__sub">
                      {quantityLabel}
                      {unit && item.unit_price_range_vnd && !isUnavailable && !isNotApplicable && (
                        <> · {formatRange(item.unit_price_range_vnd)}/{unit.price}</>
                      )}
                    </span>
                    <CostBasis item={item} plan={plan} unavailable={isUnavailable} />
                  </div>

                  <div className="cost-row__price">
                    {isUnavailable ? (
                      <span className="chip--muted">
                        Chưa có dữ liệu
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
            {absent.map(id => (
              <div key={id} id={prefix + id} tabIndex={-1} className="cost-row">
                <strong>{costLabel(id)}</strong>Chưa có dữ liệu giá hoặc nguồn tham khảo.
              </div>
            ))}
          </div>
        </>}
      </ResultDetails>

      {(!!plan.warnings?.length || findings.length > 0) && (
        <div className="validator">
          <h3>Lưu ý cho chuyến đi</h3>
          {plan.warnings?.length > 0 && <ul className="finding-list">
            {plan.warnings.map((item, i) => <li key={i}>{item.message}</li>)}
          </ul>}
          {findings.length > 0 && (
            <ul className="finding-list">
              {findings.map((finding, index) => (
                <li key={`${finding.code}-${index}`}>
                  <strong>{finding.message}</strong>
                  <p>{findingGuidance[finding.code] ?? finding.requirement ?? 'Rà soát điều kiện chuyến đi rồi tính lại lịch trình.'}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {/* Toggle Sources & Assumptions Details */}
      <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--line)' }}>
        <button
          type="button"
          className="validator__toggle"
          aria-expanded={showSourcesDetails}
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
                      {s.url && /^https?:\/\//i.test(s.url)
                        ? <a href={s.url}>{s.attribution || s.provider}</a>
                        : s.attribution || s.provider}
                      {s.source_updated_at && ' · Cập nhật ' + new Date(s.source_updated_at).toLocaleDateString('vi-VN')}
                      {s.retrieved_at && ' · Truy vấn ' + new Date(s.retrieved_at).toLocaleDateString('vi-VN')}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Export Action */}
      <button className="btn-export" onClick={onExport} type="button">
        <Download size={16} />
        <span>Xuất hồ sơ hành trình (JSON)</span>
      </button>
    </div>
  );

}
