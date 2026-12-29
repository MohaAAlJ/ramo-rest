import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { Field, Modal } from '../components/ui';
import { saveProduct } from '../lib/api';
import type { Category, Product } from '../lib/types';
import { FormError, SwitchRow } from './parts';
import PhotoPicker from './PhotoPicker';
import TagInput from './TagInput';
import { useAction } from './useAction';

/** Number inputs keep their raw text while typing; they are converted on save. */
type ProductForm = Omit<Product, 'price' | 'sort_order'> & { price: string; sort_order: string };

const toForm = (product: Product): ProductForm => ({ ...product, price: product.price === null ? '' : String(product.price), sort_order: String(product.sort_order) });
const emptyForm = (category_id: string, sortOrder: number): ProductForm => ({
  id: '', category_id, name_ar: '', description_ar: '', price: '', available: true, featured: false, sort_order: String(sortOrder), images: [], tags: [],
});

export default function ProductModal({ product, categories, products, defaultCategory, onClose, onSaved }: {
  product: Product | null; categories: Category[]; products: Product[]; defaultCategory: string; onClose: () => void; onSaved: () => Promise<void>;
}) {
  const formId = useId();
  const [initial, setInitial] = useState<ProductForm>(() => {
    if (product) return toForm(product);
    const orders = products.filter((p) => p.category_id === defaultCategory).map((p) => p.sort_order);
    return emptyForm(defaultCategory, Math.max(0, ...orders) + 1);
  });
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const { busy, error, setError, run } = useAction({ inlineErrors: true });
  const nameInput = useRef<HTMLInputElement>(null);
  const addAnother = useRef(false);

  const set = (changes: Partial<ProductForm>) => setForm((current) => ({ ...current, ...changes }));
  const close = () => {
    if (busy) return;
    if (JSON.stringify(form) === JSON.stringify(initial)) onClose();
    else setConfirmingClose(true);
  };

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const name_ar = form.name_ar.trim();
    if (!name_ar) { setError('اكتب اسم المنتج.'); nameInput.current?.focus(); return; }
    const draft: Product = {
      ...form, name_ar, description_ar: form.description_ar.trim(),
      price: form.price === '' ? null : Number(form.price), sort_order: Number(form.sort_order),
    };
    if (!await run(() => saveProduct(draft), product ? 'انحفظت التعديلات.' : `انضاف ${name_ar} للمنيو.`)) return;
    void onSaved();
    if (!addAnother.current) { onClose(); return; }
    const next = emptyForm(form.category_id, draft.sort_order + 1);
    setInitial(next);
    setForm(next);
    nameInput.current?.focus();
  };

  const footer = confirmingClose ? (
    <>
      <p className="form-error" role="alert">عندك تعديلات غير محفوظة. تغلق بدون حفظ؟</p>
      <button type="button" className="btn btn-danger" onClick={onClose}>إغلاق بدون حفظ</button>
      <button type="button" className="btn btn-ghost" onClick={() => setConfirmingClose(false)}>متابعة التعديل</button>
    </>
  ) : (
    <>
      <FormError message={error} />
      <button type="submit" form={formId} className="btn btn-accent" disabled={busy || uploading} onClick={() => { addAnother.current = false; }}>
        {busy ? 'جاري الحفظ...' : product ? 'حفظ التعديلات' : 'حفظ المنتج'}
      </button>
      {!product && <button type="submit" form={formId} className="btn btn-ghost" disabled={busy || uploading} onClick={() => { addAnother.current = true; }}>حفظ وإضافة آخر</button>}
      <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>إلغاء</button>
    </>
  );

  return (
    <Modal size="lg" title={product ? `تعديل ${product.name_ar}` : 'إضافة منتج'} description={product ? undefined : 'يظهر في المنيو مباشرة بعد الحفظ إذا كان متوفرًا.'} onClose={close} footer={footer}>
      <form id={formId} className="form-sections" onSubmit={(event) => void submit(event)}>
        <fieldset className="fieldset">
          <legend>المعلومات الأساسية</legend>
          <div className="form">
            <Field label="اسم المنتج"><input ref={nameInput} required maxLength={120} value={form.name_ar} onChange={(event) => set({ name_ar: event.target.value })} /></Field>
            <Field label="القسم">
              <select value={form.category_id} onChange={(event) => set({ category_id: event.target.value })}>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.emoji} {category.name_ar}</option>)}
              </select>
            </Field>
            <Field label="السعر (₪)" hint="اتركه فاضي إذا السعر لم يُحدد بعد.">
              <input type="number" inputMode="decimal" min="0" max="99999999" step="0.01" value={form.price} onChange={(event) => set({ price: event.target.value })} />
            </Field>
            <Field label="الترتيب داخل القسم" hint="الرقم الأصغر يظهر أولًا.">
              <input type="number" inputMode="numeric" required step="1" min="-9999" max="9999" value={form.sort_order} onChange={(event) => set({ sort_order: event.target.value })} />
            </Field>
            <Field label="الوصف" wide><textarea maxLength={1000} value={form.description_ar} onChange={(event) => set({ description_ar: event.target.value })} /></Field>
            <TagInput tags={form.tags} onChange={(tags) => set({ tags })} />
          </div>
        </fieldset>
        <fieldset className="fieldset">
          <legend>الصور</legend>
          <PhotoPicker images={form.images} onUploading={setUploading}
            onChange={(update) => setForm((current) => ({ ...current, images: update(current.images) }))} />
        </fieldset>
        <fieldset className="fieldset">
          <legend>الظهور</legend>
          <SwitchRow label="متوفر" hint="المنتج غير المتوفر يختفي من المنيو." checked={form.available} onChange={(available) => set({ available })} />
          <SwitchRow label="مميز" hint="يظهر ضمن الأصناف المميزة في الموقع." checked={form.featured} onChange={(featured) => set({ featured })} />
        </fieldset>
      </form>
    </Modal>
  );
}
