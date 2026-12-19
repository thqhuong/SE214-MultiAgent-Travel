import { ArrowRight, Check, CircleAlert, LoaderCircle, RotateCcw, Sparkles } from 'lucide-react';
import type { AgentProgressEvent } from '../services/planService';
import { VietRouteMark } from './Icons';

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
      <VietRouteMark size={40}/>
      <h1>{origin} → {destination}</h1>
      <div role="status">
        <p>Đang lập lịch trình {days} ngày</p>
        {analyzingPreferences && (
          <p className="waiting__gemini">
            <Sparkles size={15} aria-hidden="true" />
            <span>Đang phân tích mong muốn của bạn…</span>
          </p>
        )}
        {agentEvents.length === 0 && (dataSourceMode === 'backend'
          ? <p>Đang chờ phản hồi từ API. Sau một thời gian không hoạt động, backend có thể cần thêm thời gian để khởi động.</p>
          : <p>Đang tải kịch bản mẫu trên máy này.</p>)}
      </div>
      <button type="button" className="btn btn-secondary" onClick={onCancel}>Hủy yêu cầu</button>
      {agentEvents.length === 0 ? (
        <div className="skeleton" aria-hidden="true"><span/><span/><span/></div>
      ) : (
        <section className="waiting__events" aria-label="Dòng chảy phối hợp Multi-Agent">
          <h2>Dòng chảy phối hợp Multi-Agent</h2>
          <ol aria-live="polite">
            {agentEvents.map(event => {
              const { label, Icon } = eventStatus[event.status];
              return (
                <li key={JSON.stringify([event.stage, event.step_id])}>
                  <div className="waiting__agents">
                    <strong>{event.from_agent}</strong><ArrowRight size={16} aria-hidden="true" />
                    <strong>{event.to_agent}</strong>
                  </div>
                  <p>{event.message}</p>
                  <div className="waiting__event-status" data-status={event.status}>
                    <Icon size={16} aria-hidden="true" /> {label}
                    {typeof event.elapsed_ms === 'number' && <span>· {event.elapsed_ms} ms</span>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </section>
  );
}
