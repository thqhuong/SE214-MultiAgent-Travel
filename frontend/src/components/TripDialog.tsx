import { useLayoutEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function TripDialog({ title, onCancel, children, drawer = false }: {
  title: string;
  onCancel: () => void;
  children: ReactNode;
  drawer?: boolean;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const previous = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return (
    <dialog className={drawer ? 'trip-dialog modal' : 'trip-dialog place-dialog'}
      ref={dialog} aria-labelledby={titleId} onCancel={onCancel}
      onClick={e => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onCancel();
      }}>
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" aria-label="Đóng" onClick={onCancel}><X size={20}/></button>
      </header>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
