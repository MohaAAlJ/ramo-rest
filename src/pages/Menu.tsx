import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { EmptyState, LoadState } from '../components/ui';
import { getMenu } from '../lib/menu';
import { useAsync } from '../lib/useAsync';

/** Folds spellings people mix up when typing Arabic, so "بيتزه" finds "بيتزا" and "اكل" finds "أكل". */
const fold = (text: string) => text.toLowerCase()
  .replace(/[أإآ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/[ةا](?=\s|$)/g, 'ه')
  .trim();

export default function MenuPage() {
  const { data, loading, error, reload } = useAsync(getMenu);
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const requested = params.get('category');
  const selected = data?.categories.some((category) => category.id === requested) ? requested : null;

  const groups = useMemo(() => {
    if (!data) return [];
    const query = fold(search);
    return data.categories
      .filter((category) => !selected || category.id === selected)
      .map((category) => ({
        category,
        products: data.products.filter((product) => product.category_id === category.id
          && fold([product.name_ar, product.description_ar, ...product.tags].join(' ')).includes(query)),
      }))
      .filter((group) => group.products.length > 0);
  }, [data, search, selected]);

  const select = (id: string | null) => setParams(id ? { category: id } : {}, { replace: true });

  return (
    <main className="container page menu-page">
      <div className="page-head">
        <h1>المنيو <span className="orange">اللي بتحبه</span></h1>
        <p>اختار قسمك، أو دوّر على وجبتك المفضلة.</p>
      </div>
      <div className="menu-bar">
        <div className="search-box">
          <Search size={20} aria-hidden="true" />
          <input type="search" aria-label="بحث في المنيو" placeholder="شو نفسك تاكل؟" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="tabs" role="group" aria-label="أقسام المنيو">
          <button type="button" className="tab" aria-pressed={!selected} onClick={() => select(null)}>الكل</button>
          {data?.categories.map((category) => (
            <button type="button" className="tab" key={category.id} aria-pressed={selected === category.id} onClick={() => select(category.id)}>
              <span aria-hidden="true">{category.emoji}</span>{category.name_ar}
            </button>
          ))}
        </div>
      </div>
      {!data && <LoadState loading={loading} error={error} onRetry={reload} />}
      {groups.map(({ category, products }) => (
        <section className="menu-group" key={category.id}>
          <h2>{category.name_ar}</h2>
          <div className="food-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </section>
      ))}
      {data && groups.length === 0 && (search ? (
        <EmptyState emoji="🔎" title="ما لقينا إشي بهذا الاسم">
          <p>جرّب كلمة ثانية أو شوف كل المنيو.</p>
          <button type="button" className="btn btn-ghost" onClick={() => { setSearch(''); select(null); }}>عرض الكل</button>
        </EmptyState>
      ) : (
        <EmptyState emoji="🍽️" title="ما في أصناف هون لسه"><p>قريبًا بنضيف وجبات جديدة على هذا القسم.</p></EmptyState>
      ))}
    </main>
  );
}
