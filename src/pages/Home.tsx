import { ArrowLeft, CalendarCheck, ChefHat, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { LoadState } from '../components/ui';
import { getMenu } from '../lib/menu';
import { useAsync } from '../lib/useAsync';

export default function Home() {
  const { data, loading, error, reload } = useAsync(getMenu);
  const featured = data?.products.filter((product) => product.featured).slice(0, 4) ?? [];
  const countIn = (id: string) => data?.products.filter((product) => product.category_id === id).length ?? 0;
  return (
    <main>
      <section className="hero">
        <div className="container hero-layout">
          <div className="hero-copy">
            <h1>طعم <em>غير</em><br />عن الكل!</h1>
            <p>بيتزا وأطباق غربية بطابع روما الخاص. اختار وجبتك أو احجز طاولتك بدقيقة.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" to="/menu">اكتشف المنيو <ArrowLeft size={19} /></Link>
              <Link className="btn btn-light" to="/reserve">احجز طاولة</Link>
            </div>
          </div>
          <div className="hero-photo">
            <img src="/images/branding/roma-logo.png" alt="شعار مطعم روما: قوس روما وشريحة بيتزا" width="440" height="440" fetchPriority="high" />
          </div>
        </div>
        <div className="checkers" aria-hidden="true" />
      </section>

      <section className="section container">
        <div className="section-head"><h2>شو عبالك اليوم؟</h2></div>
        {!data && <LoadState loading={loading} error={error} onRetry={reload} />}
        <div className="category-tiles">
          {data?.categories.map((category) => (
            <Link className="category-tile" to={`/menu?category=${category.id}`} key={category.id}>
              <span aria-hidden="true">{category.emoji}</span>
              <b>{category.name_ar}</b>
              <small>{countIn(category.id) ? `عدد الأصناف: ${countIn(category.id)}` : 'قريبًا'}</small>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section container">
          <div className="section-head">
            <h2>مختارات من مطبخنا</h2>
            <Link className="text-link" to="/menu">كل المنيو <ArrowLeft size={17} /></Link>
          </div>
          <div className="food-grid featured">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </section>
      )}

      <section className="section container split">
        <img src="/images/branding/packaging.webp" alt="تغليف وجبات مطعم روما" loading="lazy" />
        <div>
          <h2>أهلًا فيكم بروما!</h2>
          <p>روما بيجمع البيتزا والأكلات الغربية بمكان واحد، بهوية مستوحاة من أقواس روما القديمة وبروح خفيفة ومرحة.</p>
          <Link className="text-link" to="/about">تعرّف علينا <ArrowLeft size={17} /></Link>
        </div>
      </section>

      <section className="section container" aria-label="ليش روما">
        <div className="features">
          <div className="feature"><ChefHat size={30} /><h3>تشكيلة بمكان واحد</h3><p>بيتزا، برجر، دجاج وباستا. كل واحد عالطاولة بلاقي طلبه.</p></div>
          <div className="feature"><ShoppingBag size={30} /><h3>طلب سهل</h3><p>اختار من المنيو، ابعث طلبك، واستلمه من المطعم.</p></div>
          <div className="feature"><CalendarCheck size={30} /><h3>مواعيد حقيقية</h3><p>بتشوف المواعيد الفاضية فعلًا، وطاولتك بتنحجز فورًا.</p></div>
        </div>
      </section>

      <section className="section container">
        <div className="booking-band">
          <div><h2>جمعة حلوة؟ الطاولة علينا.</h2><p>اختار اليوم وعدد الأشخاص، والباقي علينا.</p></div>
          <Link className="btn btn-light" to="/reserve">احجز طاولة</Link>
        </div>
      </section>
    </main>
  );
}
