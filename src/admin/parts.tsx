import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { Modal } from '../components/ui';
import type { Tone } from './labels';

export function PageHead({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="admin-head">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children && <div className="admin-head-actions">{children}</div>}
    </header>
  );
}

export function Badge({ label, tone }: { label: string; tone: Tone }) {
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

export interface TabItem<T extends string> { id: T; label: string; count?: number }

/** Tab list plus its panel. Arrow keys follow the RTL order: left is the next tab. */
export function Tabs<T extends string>({ label, items, value, onChange, children }: {
  label: string; items: TabItem<T>[]; value: T; onChange: (id: T) => void; children: ReactNode;
}) {
  const baseId = useId();
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = items.findIndex((item) => item.id === value);
    const next = (index + step + items.length) % items.length;
    onChange(items[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=tab]')[next].focus();
  };
  return (
    <>
      <div className="tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {items.map((item) => (
          <button key={item.id} type="button" role="tab" id={`${baseId}-${item.id}`} className="tab" aria-selected={item.id === value}
            aria-controls={`${baseId}-panel`} tabIndex={item.id === value ? 0 : -1} onClick={() => onChange(item.id)}>
            {item.label}{item.count !== undefined && <span className="tab-count">{item.count}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-${value}`} className="tab-panel">{children}</div>
    </>
  );
}

export function Switch({ label, checked, onChange, disabled }: {
  label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean;
}) {
  return (
    <button type="button" role="switch" className="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}>
      <span aria-hidden="true" />
    </button>
  );
}

export function SwitchRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="switch-row field-wide">
      <div><b>{label}</b><small>{hint}</small></div>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

/** Stays visible at the top of a modal footer, next to the button that failed. */
export function FormError({ message }: { message: string }) {
  return message ? <p className="form-error" role="alert">{message}</p> : null;
}

export function ConfirmModal({ title, message, confirmLabel, busy, onConfirm, onClose }: {
  title: string; message: string; confirmLabel: string; busy: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal title={title} size="sm" onClose={onClose} footer={<>
      <button type="button" className="btn btn-danger" disabled={busy} onClick={onConfirm}>{busy ? 'لحظة...' : confirmLabel}</button>
      <button type="button" className="btn btn-ghost" onClick={onClose}>رجوع</button>
    </>}>
      <p>{message}</p>
    </Modal>
  );
}
