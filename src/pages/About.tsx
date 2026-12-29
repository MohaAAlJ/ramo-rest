import { ArrowLeft, Clock, Eye, HeartHandshake, MapPin, Target, UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LoadState } from '../components/ui';
import { getOpeningHours, getSettings } from '../lib/api';
import { dayKey, formatClock } from '../lib/format';
import { getMenu } from '../lib/menu';
import { useAsync } from '../lib/useAsync';

const load = async () => {
  const [settings, hours, menu] = await Promise.all([getSettings(), getOpeningHours(), getMenu()]);
  return { settings, hours, dishes: menu.products.filter((product) => product.images.length > 0).slice(0, 4) };
};

export default function About() {
  const { data, loading, error, reload } = useAsync(load);
  const weekday = new Date(`${dayKey()}T12:00:00Z`).getUTCDay();
  const today = data?.hours.find((day) => day.weekday === weekday);
  return (
    <main className="container page">
      <div className="page-head"><h1>مين إحنا؟</h1><p>تعرّف على روما: قصتنا، وشو بيهمنا، ووين تلاقينا.</p></div>
      {!data ? <LoadState loading={loading} error={error} onRetry={reload} /> : (
        <>
          <div className="split">
            <img src="/images/branding/packaging.webp" alt="تغليف وهوية مطعم روما" />
            <div>
              <h2>قصة روما</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{data.settings.about_ar}</p>
              <Link className="btn btn-primary" to="/menu">شوف المنيو <ArrowLeft size={19} /></Link>
            </div>
          </div>

          <section className="section values" aria-label="رؤيتنا وقيمنا">
            {data.settings.vision_ar && <div className="card"><Eye size={28} /><h2>رؤيتنا</h2><p>{data.settings.vision_ar}</p></div>}
            {data.settings.mission_ar && <div className="card"><UtensilsCrossed size={28} /><h2>رسالتنا</h2><p>{data.settings.mission_ar}</p></div>}
            <div className="card"><Target size={28} /><h2>أهدافنا</h2><ul><li>منيو واضح وسهل التصفح من الجوال.</li><li>طلب وحجز بدون انتظار على التلفون.</li><li>تشكيلة ترضي كل الأذواق على نفس الطاولة.</li></ul></div>
            <div className="card"><HeartHandshake size={28} /><h2>قيمنا</h2><ul><li>الجودة قبل السرعة.</li><li>الوضوح مع الزبون.</li><li>جو مرح يشبه شخصية شعارنا.</li></ul></div>
          </section>

          {data.dishes.length > 0 && (
            <section className="section">
              <div className="section-head"><h2>من مطبخنا</h2><Link className="text-link" to="/menu">كل المنيو <ArrowLeft size={17} /></Link></div>
              <div className="dish-strip">
                {data.dishes.map((dish) => (
                  <Link key={dish.id} to={`/menu/${dish.id}`}><img src={dish.images[0]} alt="" loading="lazy" /><b>{dish.name_ar}</b></Link>
                ))}
              </div>
            </section>
          )}

          <section className="section">
            <div className="booking-band">
              <div>
                <h2>زورونا بروما</h2>
                <ul className="visit-facts">
                  <li><MapPin size={20} />{data.settings.address_ar || 'العنوان سيُعلن قريبًا.'}</li>
                  {today && <li><Clock size={20} />اليوم: {today.is_closed ? 'مغلق' : `${formatClock(today.opens_at)} إلى ${formatClock(today.closes_at)}`}</li>}
                </ul>
              </div>
              <div className="hero-actions">
                <Link className="btn btn-light" to="/reserve">احجز طاولة</Link>
                <Link className="btn btn-primary" to="/contact">تواصل معنا</Link>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
