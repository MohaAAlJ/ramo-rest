import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';

/** Native <dialog>: the browser handles focus trapping, Escape and the inert background. */
export function Modal({ title, description, onClose, children, footer, size = 'md' }: {
  title: string; description?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.body.classList.add('no-scroll');
    return () => { document.body.classList.remove('no-scroll'); dialog?.close(); };
  }, []);
  return (
    <dialog ref={ref} className={`modal modal-${size}`} aria-labelledby={titleId}
      onCancel={(event) => {
        // Dismissing a file picker inside the modal also fires "cancel"; that must not close the form.
        if (event.target !== ref.current) return;
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => { if (event.target === ref.current) onClose(); }}>
      <div className="modal-panel">
        <header className="modal-header">
          <div><h2 id={titleId}>{title}</h2>{description && <p>{description}</p>}</div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق"><X size={20} /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </dialog>
  );
}

/** Label + control + hint. The control must be the only form element inside. */
export function Field({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <label className={`field${wide ? ' field-wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function LoadState({ loading, error, onRetry }: { loading: boolean; error: string; onRetry: () => void }) {
  if (error) return <div className="notice notice-error" role="alert"><CircleAlert size={20} /><span>{error}</span><button type="button" className="btn btn-ghost" onClick={onRetry}>إعادة المحاولة</button></div>;
  return loading ? <p className="loading" role="status">جاري التحميل...</p> : null;
}

export function EmptyState({ emoji, title, children }: { emoji: string; title: string; children?: ReactNode }) {
  return <div className="empty-state"><span aria-hidden="true">{emoji}</span><h2>{title}</h2>{children}</div>;
}

type Toast = { id: number; text: string; kind: 'success' | 'error' };
const ToastContext = createContext<(text: string, kind?: Toast['kind']) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const region = useRef<HTMLDivElement>(null);
  const notify = useCallback((text: string, kind: Toast['kind'] = 'success') => {
    const id = nextId.current++;
    setToasts((all) => [...all, { id, text, kind }]);
    setTimeout(() => setToasts((all) => all.filter((toast) => toast.id !== id)), 4500);
  }, []);
  // A popover sits in the top layer, so messages stay visible above an open modal.
  useEffect(() => {
    const element = region.current;
    if (!element?.showPopover) return;
    if (element.matches(':popover-open')) element.hidePopover();
    if (toasts.length) element.showPopover();
  }, [toasts]);
  return (
    <ToastContext value={notify}>
      {children}
      <div ref={region} popover="manual" className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.kind}`}>
            {toast.kind === 'success' ? <CircleCheck size={20} /> : <CircleAlert size={20} />}{toast.text}
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
