import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function ResultDetails({ label, heading, summary, children, open, onToggle }: {
  label: string;
  open?: boolean;
  onToggle?: () => void;
  heading: React.ReactNode;
  summary?: React.ReactNode;
  children: React.ReactNode;
}) {
  const panelId = useId();
  const [localOpen, setLocalOpen] = useState(false);
  const expanded = open ?? localOpen;
  const action = expanded ? 'Thu gọn' : 'Mở rộng';

  return (
    <>
      <div className="result-details__head">
        {heading}
        {children && (
          <button
            type="button"
            className="result-details__toggle"
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={`${action} ${label}`}
            title={`${action} ${label}`}
            onClick={onToggle ?? (() => setLocalOpen(value => !value))}
          >
            <ChevronDown size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {summary}
      {children && <div id={panelId} hidden={!expanded} className="result-details__body">{children}</div>}
    </>
  );
}
