import { CircleCheck, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Stepper from '../components/Stepper';
import { EmptyState, Field, LoadState } from '../components/ui';
import { errorMessage, placeOrder } from '../lib/api';
import { useCart } from '../lib/cart';
import { formatPrice } from '../lib/format';
import { getMenu } from '../lib/menu';
import type { OrderType } from '../lib/types';
import { useAsync } from '../lib/useAsync';

export default function Cart() {
  const { quantities, setQuantity, clear } = useCart();
  const { data, loading, error, reload } = useAsync(getMenu);
  const [type, setType] = useState<OrderType>('pickup');
  const [form, setForm] = useState({ name: '', phone: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [reference, setReference] = useState('');

  if (reference) return (
    <main className="container page">
      <div className="card success-card" role="status">
        <CircleCheck size={54} />
        <h1>وصلنا طلبك!</h1>
        <p>رقم الطلب:</p>
        <span className="reference">{reference}</span>
        <p className="muted">احتفظ بالرقم واعرضه عند الاستلام. الدفع بالمطعم.</p>
        <Link className="btn btn-primary" to="/menu">رجوع للمنيو</Link>
      </div>
    </main>
  );
  if (Object.keys(quantities).length === 0) return (
    <main className="container page">
      <EmptyState emoji="🛍️" title="سلتك فاضية">
        <p>اختار وجبتك من المنيو وبتلاقيها هون.</p>
        <Link className="btn btn-primary" to="/menu">شوف المنيو</Link>
      </EmptyState>
    </main>
  );
  if (!data) return <main className="container page"><LoadState loading={loading} error={error} onRetry={reload} /></main>;

  const lines = data.products.filter((product) => quantities[product.id]).map((product) => ({ product, quantity: quantities[product.id] }));
  const missing = Object.keys(quantities).filter((id) => !lines.some((line) => line.product.id === id));
  const total = lines.reduce((sum, { product, quantity }) => sum + (product.price ?? 0) * quantity, 0);
  const hasUnpriced = lines.some(({ product }) => product.price === null);
  const hasPriced = lines.some(({ product }) => product.price !== null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure('');
    try {
      const code = await placeOrder({ ...form, type, items: lines.map(({ product, quantity }) => ({ product_id: product.id, quantity })) });
      setReference(code);
      clear();
      window.scrollTo(0, 0);
    } catch (cause) {
      setFailure(errorMessage(cause));
      void reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container page">
      <div className="page-head"><h1>سلة الطلب</h1></div>
      <div className="cart-layout">
        <section className="card stack" aria-label="الأصناف">
          {missing.length > 0 && (
            <div className="notice notice-error" role="alert">
              <span>في أصناف بسلتك ما عادت متوفرة.</span>
              <button type="button" className="btn btn-ghost" onClick={() => missing.forEach((id) => setQuantity(id, 0))}>إزالتها</button>
            </div>
          )}
          <ul className="cart-lines">
            {lines.map(({ product, quantity }) => (
              <li key={product.id}>
                {product.images[0] ? <img src={product.images[0]} alt="" /> : <span className="cart-thumb" aria-hidden="true">🍽️</span>}
                <div className="cart-name"><Link to={`/menu/${product.id}`}><b>{product.name_ar}</b></Link><span className="price">{formatPrice(product.price)}</span></div>
                <Stepper value={quantity} min={1} label={`كمية ${product.name_ar}`} onChange={(value) => setQuantity(product.id, value)} />
                <button type="button" className="icon-btn" aria-label={`حذف ${product.name_ar}`} onClick={() => setQuantity(product.id, 0)}><Trash2 size={19} /></button>
              </li>
            ))}
          </ul>
        </section>
        <form className="card stack" onSubmit={submit}>
          <h2>بيانات الطلب</h2>
          <div className="tabs" role="group" aria-label="طريقة الاستلام">
            <button type="button" className="tab" aria-pressed={type === 'pickup'} onClick={() => setType('pickup')}>استلام من المطعم</button>
            <button type="button" className="tab" aria-pressed={type === 'dine_in'} onClick={() => setType('dine_in')}>داخل المطعم</button>
          </div>
          <Field label="الاسم"><input required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="رقم الجوال"><input required type="tel" dir="ltr" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="ملاحظات (اختياري)"><textarea maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div>
            <div className="total-row"><span>المجموع</span><span>{hasPriced ? formatPrice(total) : 'يُحدد عند التأكيد'}</span></div>
            {hasUnpriced && hasPriced && <small className="muted">المجموع لا يشمل الأصناف التي لم يُعلن سعرها بعد.</small>}
          </div>
          {failure && <p className="notice notice-error" role="alert">{failure}</p>}
          <button className="btn btn-accent btn-block" disabled={busy || missing.length > 0}>{busy ? 'جاري الإرسال...' : 'أرسل الطلب'}</button>
        </form>
      </div>
    </main>
  );
}
