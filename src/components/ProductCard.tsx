import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../lib/cart';
import { formatPrice } from '../lib/format';
import type { Product } from '../lib/types';
import { useToast } from './ui';

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const notify = useToast();
  return (
    <article className="food-card">
      <div className="food-image">
        {product.images[0] ? <img src={product.images[0]} alt="" loading="lazy" /> : <span aria-hidden="true">🍽️</span>}
      </div>
      <div className="food-info">
        <h3><Link to={`/menu/${product.id}`}>{product.name_ar}</Link></h3>
        {product.description_ar && <p>{product.description_ar}</p>}
        <div className="food-bottom">
          <span className="price">{formatPrice(product.price)}</span>
          <button type="button" className="add-btn" aria-label={`أضف ${product.name_ar} إلى السلة`}
            onClick={() => { add(product.id); notify(`أضفنا ${product.name_ar} إلى السلة`); }}><Plus size={22} /></button>
        </div>
      </div>
    </article>
  );
}
