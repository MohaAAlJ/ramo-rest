import { Minus, Plus } from 'lucide-react';

export default function Stepper({ value, min, max = 50, label, onChange }: {
  value: number; min: number; max?: number; label: string; onChange: (value: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="icon-btn" aria-label="زيادة" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={18} /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" className="icon-btn" aria-label="تقليل" disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={18} /></button>
    </div>
  );
}
