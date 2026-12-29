import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import Stepper from '../components/Stepper';
import { EmptyState, LoadState, useToast } from '../components/ui';
import { useCart } from '../lib/cart';
import { formatPrice } from '../lib/format';
import { getMenu } from '../lib/menu';
import type { Category, Product } from '../lib/types';
import { useAsync } from '../lib/useAsync';

export default function ProductPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(getMenu);
  if (!data) return <main className="container page"><LoadState loading={loading} error={error} onRetry={reload} /></main>;

  const product = data.products.find((item) => item.id === id);
  if (!product) return (
    <main className="container page">
      <EmptyState emoji="🍽️" title="هذا الصنف غير متوفر حاليًا"><Link className="btn btn-primary" to="/menu">رجوع للمنيو</Link></EmptyState>
    </main>
  );
  const category = data.categories.find((item) => item.id === product.category_id);
  const related = data.products.filter((item) => item.category_id === product.category_id && item.id !== product.id).slice(0, 3);
  // The key resets quantity and photo when moving to a related dish.
  return <Details key={product.id} product={product} category={category} related={related} />;
}

function Details({ product, category, related }: { product: Product; category?: Category; related: Product[] }) {
  const [photo, setPhoto] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { add } = useCart();
  const notify = useToast();
  return (
    <main className="container page">
      <Link className="back-link" to={`/menu?category=${product.category_id}`}><ArrowRight size={18} />رجوع إلى {category?.name_ar ?? 'المنيو'}</Link>
      <div className="product-layout">
        <div>
          <div className="product-photo">
            {product.images[photo] ? <img src={product.images[photo]} alt={product.name_ar} /> : <span aria-hidden="true">🍽️</span>}
          </div>
          {product.images.length > 1 && (
            <div className="thumbs">
              {product.images.map((url, index) => (
                <button type="button" key={url} aria-pressed={index === photo} aria-label={`صورة ${index + 1}`} onClick={() => setPhoto(index)}><img src={url} alt="" /></button>
              ))}
            </div>
          )}
        </div>
        <div className="product-copy">
          <h1>{product.name_ar}</h1>
          <span className="price">{formatPrice(product.price)}</span>
          {product.description_ar && <p>{product.description_ar}</p>}
          {product.tags.length > 0 && <div className="chips">{product.tags.map((tag) => <span className="chip" key={tag}>{tag}</span>)}</div>}
          <dl className="facts">
            <div><dt>القسم</dt><dd>{category?.name_ar}</dd></div>
            <div><dt>طريقة الطلب</dt><dd>استلام أو داخل المطعم</dd></div>
          </dl>
          <div className="buy-row">
            <Stepper value={quantity} min={1} label="الكمية" onChange={setQuantity} />
            <button type="button" className="btn btn-accent" onClick={() => { add(product.id, quantity); notify(`أضفنا ${product.name_ar} إلى السلة`); }}><ShoppingBag size={19} />أضف إلى السلة</button>
            <Link className="btn btn-ghost" to="/reserve">احجز طاولة</Link>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>ممكن يعجبك كمان</h2></div>
          <div className="food-grid">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div>
        </section>
      )}
    </main>
  );
}
