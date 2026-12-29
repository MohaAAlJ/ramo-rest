import { useId, useState, type SyntheticEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { EmptyState, Field, LoadState, Modal } from '../components/ui';
import { addTable, getTables, updateTable } from '../lib/api';
import type { RestaurantTable } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { Badge, FormError, PageHead, SwitchRow } from './parts';
import { useAction } from './useAction';

export default function TablesPage() {
  const { data: tables, error, loading, reload } = useAsync(getTables);
  const [editing, setEditing] = useState<RestaurantTable | 'new' | null>(null);
  return (
    <>
      <PageHead title="الطاولات" description="الحجز في الموقع يعتمد على الطاولات المفعّلة وعدد كراسيها.">
        <button type="button" className="btn btn-accent" onClick={() => setEditing('new')}><Plus size={20} />إضافة طاولة</button>
      </PageHead>
      <LoadState loading={loading && !tables} error={error} onRetry={reload} />
      {tables && !tables.length && <EmptyState emoji="🪑" title="لا توجد طاولات بعد"><p>بدون طاولات لا يقدر الزباين يحجزوا.</p></EmptyState>}
      {tables && tables.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>الطاولة</th><th>عدد الكراسي</th><th>الحالة</th><th><span className="sr-only">إجراءات</span></th></tr></thead>
            <tbody>
              {tables.map((table) => (
                <tr key={table.id}>
                  <td className="cell-main"><b>{table.label}</b></td>
                  <td data-label="عدد الكراسي">{table.seats}</td>
                  <td data-label="الحالة"><Badge label={table.is_active ? 'مفعّلة' : 'موقوفة'} tone={table.is_active ? 'good' : 'done'} /></td>
                  <td className="cell-actions"><button type="button" className="icon-btn" onClick={() => setEditing(table)} aria-label={`تعديل ${table.label}`}><Pencil size={19} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <TableModal table={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </>
  );
}

function TableModal({ table, onClose, onSaved }: { table: RestaurantTable | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const formId = useId();
  const { busy, error, setError, run } = useAction({ inlineErrors: true });
  const [label, setLabel] = useState(table?.label ?? '');
  const [seats, setSeats] = useState(String(table?.seats ?? 4));
  const [isActive, setIsActive] = useState(table?.is_active ?? true);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const name = label.trim();
    if (!name) { setError('اكتب اسم الطاولة.'); return; }
    const save = () => (table ? updateTable({ id: table.id, label: name, seats: Number(seats), is_active: isActive }) : addTable(name, Number(seats)));
    if (!await run(save, 'انحفظت الطاولة.')) return;
    onClose();
    await onSaved();
  };

  return (
    <Modal title={table ? `تعديل ${table.label}` : 'إضافة طاولة'} onClose={onClose} footer={<>
      <FormError message={error} />
      <button type="submit" form={formId} className="btn btn-accent" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ الطاولة'}</button>
      <button type="button" className="btn btn-ghost" onClick={onClose}>إلغاء</button>
    </>}>
      <form id={formId} className="form" onSubmit={(event) => void submit(event)}>
        <Field label="اسم الطاولة"><input required maxLength={60} placeholder="طاولة 7" value={label} onChange={(event) => setLabel(event.target.value)} /></Field>
        <Field label="عدد الكراسي" hint="من 1 إلى 30."><input type="number" inputMode="numeric" required min="1" max="30" step="1" value={seats} onChange={(event) => setSeats(event.target.value)} /></Field>
        {table && <SwitchRow label="مفعّلة" hint="الطاولة الموقوفة لا تستقبل حجوزات جديدة. الحجوزات الموجودة تبقى كما هي." checked={isActive} onChange={setIsActive} />}
      </form>
    </Modal>
  );
}
