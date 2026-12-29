import { useId, useState, type SyntheticEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { EmptyState, Field, LoadState, Modal } from '../components/ui';
import { deleteCategory, getCategories, getProducts, saveCategory } from '../lib/api';
import type { Category } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { Badge, ConfirmModal, FormError, PageHead, SwitchRow } from './parts';
import { useAction } from './useAction';

const load = async () => {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  return categories.map((category) => ({ category, productCount: products.filter((p) => p.category_id === category.id).length }));
};
type Row = Awaited<ReturnType<typeof load>>[number];

export default function CategoriesPage() {
  const { data: rows, error, loading, reload } = useAsync(load);
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);

  const remove = async ({ category }: Row) => {
    if (!await run(() => deleteCategory(category.id), `انحذف قسم ${category.name_ar}.`)) return;
    setDeleting(null);
    await reload();
  };

  return (
    <>
      <PageHead title="الأقسام" description="أقسام المنيو وترتيبها في الموقع.">
        <button type="button" className="btn btn-accent" disabled={!rows} onClick={() => setEditing('new')}><Plus size={20} />إضافة قسم</button>
      </PageHead>
      <LoadState loading={loading && !rows} error={error} onRetry={reload} />
      {rows && !rows.length && <EmptyState emoji="🗂️" title="لا توجد أقسام بعد" />}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>القسم</th><th>المعرّف</th><th>المنتجات</th><th>الترتيب</th><th>الحالة</th><th><span className="sr-only">إجراءات</span></th></tr></thead>
            <tbody>
              {rows.map((row) => {
                const { category, productCount } = row;
                return (
                  <tr key={category.id}>
                    <td className="cell-main"><b>{category.emoji} {category.name_ar}</b></td>
                    <td data-label="المعرّف"><span className="ltr">{category.id}</span></td>
                    <td data-label="المنتجات">{productCount}</td>
                    <td data-label="الترتيب">{category.sort_order}</td>
                    <td data-label="الحالة"><Badge label={category.is_active ? 'ظاهر' : 'مخفي'} tone={category.is_active ? 'good' : 'done'} /></td>
                    <td className="cell-actions">
                      <button type="button" className="icon-btn" onClick={() => setEditing(category)} aria-label={`تعديل ${category.name_ar}`}><Pencil size={19} /></button>
                      <button type="button" className="icon-btn icon-danger" onClick={() => setDeleting(row)} aria-label={`حذف ${category.name_ar}`}><Trash2 size={19} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing && rows && (
        <CategoryModal category={editing === 'new' ? null : editing} existing={rows.map((row) => row.category)} onClose={() => setEditing(null)} onSaved={reload} />
      )}
      {deleting && deleting.productCount > 0 && (
        <Modal title="لا يمكن حذف القسم الآن" size="sm" onClose={() => setDeleting(null)}
          footer={<button type="button" className="btn btn-primary" onClick={() => setDeleting(null)}>حسنًا</button>}>
          <p>قسم {deleting.category.name_ar} فيه منتجات ({deleting.productCount}). انقلها لقسم آخر أو احذفها أولًا. وإذا بدك تخفيه فقط، عدّل القسم وأوقف ظهوره.</p>
        </Modal>
      )}
      {deleting && deleting.productCount === 0 && (
        <ConfirmModal title="حذف القسم" message={`متأكد من حذف قسم ${deleting.category.name_ar}؟ لا يمكن استرجاعه.`} confirmLabel="حذف القسم"
          busy={busy} onConfirm={() => void remove(deleting)} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}

function CategoryModal({ category, existing, onClose, onSaved }: {
  category: Category | null; existing: Category[]; onClose: () => void; onSaved: () => Promise<void>;
}) {
  const formId = useId();
  const { busy, error, setError, run } = useAction({ inlineErrors: true });
  const [form, setForm] = useState<Category>(category ?? {
    id: '', name_ar: '', emoji: '🍽️', is_active: true, sort_order: Math.max(0, ...existing.map((c) => c.sort_order)) + 1,
  });
  const set = (changes: Partial<Category>) => setForm((current) => ({ ...current, ...changes }));

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const name_ar = form.name_ar.trim();
    if (!name_ar) { setError('اكتب اسم القسم.'); return; }
    // Saving is an upsert, so a reused id would silently overwrite the other category.
    if (!category && existing.some((other) => other.id === form.id)) { setError('هذا المعرّف مستخدم لقسم آخر.'); return; }
    if (!await run(() => saveCategory({ ...form, name_ar, emoji: form.emoji.trim() }), 'انحفظ القسم.')) return;
    onClose();
    await onSaved();
  };

  return (
    <Modal title={category ? `تعديل ${category.name_ar}` : 'إضافة قسم'} onClose={onClose} footer={<>
      <FormError message={error} />
      <button type="submit" form={formId} className="btn btn-accent" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ القسم'}</button>
      <button type="button" className="btn btn-ghost" onClick={onClose}>إلغاء</button>
    </>}>
      <form id={formId} className="form" onSubmit={(event) => void submit(event)}>
        <Field label="اسم القسم"><input required maxLength={60} value={form.name_ar} onChange={(event) => set({ name_ar: event.target.value })} /></Field>
        <Field label="المعرّف" hint={category ? 'لا يتغير بعد الإنشاء.' : 'حروف إنجليزية صغيرة وأرقام وشرطة، مثل: hot-drinks'}>
          <input dir="ltr" required disabled={Boolean(category)} pattern="[a-z0-9\-]{2,40}" title="من 2 إلى 40: حروف إنجليزية صغيرة أو أرقام أو شرطة"
            value={form.id} onChange={(event) => set({ id: event.target.value.toLowerCase().replaceAll(' ', '-') })} />
        </Field>
        <Field label="الرمز (إيموجي)"><input required maxLength={16} value={form.emoji} onChange={(event) => set({ emoji: event.target.value })} /></Field>
        <Field label="الترتيب" hint="الرقم الأصغر يظهر أولًا.">
          <input type="number" required min="-9999" max="9999" step="1" value={form.sort_order} onFocus={(event) => event.target.select()} onChange={(event) => set({ sort_order: event.target.valueAsNumber || 0 })} />
        </Field>
        <SwitchRow label="ظاهر في الموقع" hint="القسم المخفي لا يظهر للزباين ولا يُطلب منه." checked={form.is_active} onChange={(is_active) => set({ is_active })} />
      </form>
    </Modal>
  );
}
