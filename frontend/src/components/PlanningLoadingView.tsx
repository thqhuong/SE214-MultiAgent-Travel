import { ArrowRight, Check, CircleAlert, LoaderCircle, MapPin, RotateCcw, Sparkles, X } from 'lucide-react';
import type { AgentProgressEvent } from '../services/planService';

interface PlanningLoadingViewProps {
  origin: string;
  destination: string;
  days: number;
  dataSourceMode: 'backend' | 'mock';
  analyzingPreferences?: boolean;
  agentEvents: AgentProgressEvent[];
  onCancel: () => void;
}

const eventStatus = {
  running: { label: 'Đang xử lý', Icon: LoaderCircle },
  done: { label: 'Hoàn tất', Icon: Check },
  retry: { label: 'Đang thử lại', Icon: RotateCcw },
  fallback: { label: 'Dùng phương án dự phòng', Icon: CircleAlert },
};

function RouteIllustration() {
  return (
    <div className="waiting__landscape" aria-hidden="true">
      <svg viewBox="0 0 320 108" fill="none">
        <path d="M40 82A200 200 0 0 1 280 82" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeDasharray="3 6" opacity=".65" />
        <circle cx="40" cy="82" r="13" fill="currentColor" opacity=".14" />
        <circle cx="40" cy="82" r="6" fill="white" stroke="currentColor" strokeWidth="3" />
        <ellipse cx="280" cy="83" rx="12" ry="4" fill="currentColor" opacity=".18" />
        <MapPin x="264" y="52" size={32} fill="currentColor" stroke="white" strokeWidth={1.5} />
        <g className="waiting__plane">
          <path d="M-17-14 21 0-17 14-10 0Z" fill="currentColor" stroke="white" strokeWidth="3"
            strokeLinejoin="round" paintOrder="stroke" />
          <path d="M-10 0 14 0-13 6Z" fill="var(--primary-soft)" />
        </g>
      </svg>
    </div>
  );
}

function AgentProgress({ event }: { event: AgentProgressEvent }) {
  const { label, Icon } = eventStatus[event.status];
  return (
    <li className="waiting__step" data-status={event.status}>
      <span className="waiting__icon" aria-hidden="true">
        <Icon size={19} className={event.status === 'running' ? 'animate-spin' : undefined} />
      </span>
      <div>
        <div className="waiting__status">
          <strong>{label}</strong>
          {typeof event.elapsed_ms === 'number' && (
            <span className="num" title="Thời điểm ghi nhận kể từ lúc bắt đầu">+{event.elapsed_ms} ms</span>
          )}
        </div>
        <p>{event.message}</p>
        <div className="waiting__agents">
          <span>{event.from_agent}</span>
          <ArrowRight size={14} aria-label="chuyển đến" />
          <span>{event.to_agent}</span>
        </div>
      </div>
    </li>
  );
}

export function PlanningLoadingView({
  origin,
  destination,
  days,
  dataSourceMode,
  analyzingPreferences = false,
  agentEvents,
  onCancel,
}: PlanningLoadingViewProps) {
  return (
    <section className="waiting">
      <RouteIllustration />
      <h1><span>{origin}</span> <span>→ <em>{destination}</em></span></h1>
      <p className="waiting__summary" role="status">Đang lập lịch trình {days} ngày</p>
      {agentEvents.length === 0 ? (
        <div className="waiting__progress waiting__step" role="status">
          <span className="waiting__icon" aria-hidden="true">
            <LoaderCircle className="animate-spin" size={19} />
          </span>
          <div>
            {dataSourceMode === 'backend' ? (
              <>
                <strong>Đang chờ phản hồi từ API</strong>
                <p>Sau một thời gian không hoạt động, backend có thể cần thêm thời gian để khởi động.</p>
              </>
            ) : <strong>Đang tải kịch bản mẫu trên máy này.</strong>}
            {analyzingPreferences && (
              <p className="waiting__gemini">
                <Sparkles size={15} aria-hidden="true" />
                <span>Đang phân tích mong muốn của bạn…</span>
              </p>
            )}
          </div>
        </div>
      ) : (
        <section className="waiting__progress" aria-label="Dòng chảy phối hợp Multi-Agent">
          <ol tabIndex={0} aria-label="Các bước xử lý, mới nhất trước" aria-live="polite">
            {agentEvents.slice().reverse().map(event => (
              <AgentProgress key={JSON.stringify([event.stage, event.step_id])} event={event} />
            ))}
          </ol>
        </section>
      )}
      <button type="button" className="btn btn-secondary" onClick={onCancel}>
        <X size={16} aria-hidden="true" /> Hủy yêu cầu
      </button>
    </section>
  );
}
