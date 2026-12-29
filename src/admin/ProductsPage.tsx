import { useState } from 'react';
import { Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { EmptyState, LoadState } from '../components/ui';
import { deleteProduct, getCategories, getProducts, setProductAvailable } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatPrice } from '../lib/format';
import type { Category, Product } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { Badge, ConfirmModal, PageHead, Switch, Tabs } from './parts';
import ProductModal from './ProductModal';
import { useAction } from './useAction';

const ALL = 'all-categories';
const load = async () => {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  return { categories, products };
};
const matches = (product: Product, query: string) =>
  [product.name_ar, product.description_ar, ...product.tags].some((text) => text.toLowerCase().includes(query));

export default function ProductsPage() {
  const { profile } = useAuth();
  const canEdit = profile?.role !== 'server';
  const { data, error, loading, reload } = useAsync(load);
  const { busy, run } = useAction();
  const [tab, setTab] = useState(ALL);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const categories = data?.categories ?? [];
  const products = data?.products ?? [];
  const query = search.trim().toLowerCase();
  const visible = products.filter((product) => (tab === ALL || product.category_id === tab) && matches(product, query));
  const tabs = [
    { id: ALL, label: 'الكل', count: products.length },
    ...categories.map((c) => ({ id: c.id, label: `${c.emoji} ${c.name_ar}`, count: products.filter((p) => p.category_id === c.id).length })),
  ];

  const toggle = async (product: Product, available: boolean) => {
    if (await run(() => setProductAvailable(product.id, available), `${product.name_ar}: ${available ? 'متوفر الآن' : 'غير متوفر'}`)) await reload();
  };
  const remove = async (product: Product) => {
    if (!await run(() => deleteProduct(product.id), `انحذف ${product.name_ar}.`)) return;
    setDeleting(null);
    await reload();
  };

  return (
    <>
      <PageHead title="المنتجات" description={canEdit ? 'أصناف المنيو وأسعارها وتوفرها.' : 'عرض فقط. التعديل متاح للمدير والمالك.'}>
        {canEdit && categories.length > 0 && <button type="button" className="btn btn-accent" onClick={() => setEditing('new')}><Plus size={20} />إضافة منتج</button>}
      </PageHead>
      <LoadState loading={loading && !data} error={error} onRetry={reload} />
      {data && !categories.length && <EmptyState emoji="🗂️" title="لا توجد أقسام بعد"><p>أضف قسمًا أولًا، وبعدها أضف المنتجات.</p></EmptyState>}
      {categories.length > 0 && (
        <>
          <label className="search-box admin-search">
            <Search size={20} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الوصف أو الوسم" aria-label="بحث في المنتجات" />
          </label>
          <Tabs label="أقسام المنيو" items={tabs} value={tab} onChange={setTab}>
            {visible.length > 0
              ? <ProductTable products={visible} categories={categories} canEdit={canEdit} busy={busy} onToggle={toggle} onEdit={setEditing} onDelete={setDeleting} />
              : <EmptyState emoji="🍽️" title={query ? 'لا توجد نتائج لهذا البحث' : 'لا توجد منتجات في هذا القسم'} />}
          </Tabs>
        </>
      )}
      {editing && (
        <ProductModal product={editing === 'new' ? null : editing} categories={categories} products={products}
          defaultCategory={tab === ALL ? categories[0].id : tab} onClose={() => setEditing(null)} onSaved={reload} />
      )}
      {deleting && (
        <ConfirmModal title="حذف المنتج" message={`متأكد من حذف ${deleting.name_ar}؟ لا يمكن استرجاعه. إذا كان غير متوفر مؤقتًا، يكفي إيقاف توفره.`}
          confirmLabel="حذف المنتج" busy={busy} onConfirm={() => void remove(deleting)} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}

function ProductTable({ products, categories, canEdit, busy, onToggle, onEdit, onDelete }: {
  products: Product[]; categories: Category[]; canEdit: boolean; busy: boolean;
  onToggle: (product: Product, available: boolean) => void; onEdit: (product: Product) => void; onDelete: (product: Product) => void;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th>المنتج</th><th>القسم</th><th>السعر</th><th>التوفر</th>{canEdit && <th><span className="sr-only">إجراءات</span></th>}</tr></thead>
        <tbody>
          {products.map((product) => {
            const category = categories.find((c) => c.id === product.category_id);
            return (
              <tr key={product.id}>
                <td className="cell-main">
                  <div className="product-cell">
                    {product.images[0] ? <img src={product.images[0]} alt="" loading="lazy" /> : <span className="product-emoji" aria-hidden="true">{category?.emoji ?? '🍽️'}</span>}
                    <div>
                      <b>{product.name_ar}</b>
                      {product.featured && <small className="featured"><Star size={14} fill="currentColor" aria-hidden="true" />مميز</small>}
                    </div>
                  </div>
                </td>
                <td data-label="القسم">{category?.name_ar ?? product.category_id}</td>
                <td data-label="السعر">{formatPrice(product.price)}</td>
                <td data-label="التوفر">
                  {canEdit
                    ? <Switch label={`توفر ${product.name_ar}`} checked={product.available} disabled={busy} onChange={(available) => onToggle(product, available)} />
                    : <Badge label={product.available ? 'متوفر' : 'غير متوفر'} tone={product.available ? 'good' : 'bad'} />}
                </td>
                {canEdit && (
                  <td className="cell-actions">
                    <button type="button" className="icon-btn" onClick={() => onEdit(product)} aria-label={`تعديل ${product.name_ar}`}><Pencil size={19} /></button>
                    <button type="button" className="icon-btn icon-danger" onClick={() => onDelete(product)} aria-label={`حذف ${product.name_ar}`}><Trash2 size={19} /></button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
