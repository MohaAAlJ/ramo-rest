import { Link } from 'react-router-dom';
import { CalendarDays, Mail, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { LoadState } from '../components/ui';
import { getMessages, getOrders, getProducts, getReservations } from '../lib/api';
import { dayKey, formatDateTime } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { ORDER_STATUS, RESERVATION_STATUS } from './labels';
import { Badge, PageHead } from './parts';
import { isUpcoming } from './reservations';

const load = async () => {
  const [orders, reservations, messages, products] = await Promise.all([getOrders(), getReservations(), getMessages(), getProducts()]);
  return { orders, reservations, messages, products };
};

export default function OverviewPage() {
  const { data, error, loading, reload } = useAsync(load);
  return (
    <>
      <PageHead title="نظرة عامة" description="أهم ما يحتاج متابعة اليوم." />
      <LoadState loading={loading && !data} error={error} onRetry={reload} />
      {data && <Overview {...data} />}
    </>
  );
}

function Overview({ orders, reservations, messages, products }: Awaited<ReturnType<typeof load>>) {
  const today = dayKey();
  const upcoming = reservations.filter(isUpcoming).reverse().slice(0, 5);
  const todayCount = reservations.filter((r) => dayKey(r.starts_at) === today && r.status !== 'cancelled' && r.status !== 'no_show').length;
  const tiles = [
    { to: '/admin/orders', icon: ShoppingBag, label: 'طلبات جديدة', value: orders.filter((order) => order.status === 'new').length },
    { to: '/admin/reservations?tab=today', icon: CalendarDays, label: 'حجوزات اليوم', value: todayCount },
    { to: '/admin/messages', icon: Mail, label: 'رسائل غير مقروءة', value: messages.filter((message) => !message.is_read).length },
    { to: '/admin/products', icon: UtensilsCrossed, label: 'منتجات متوفرة', value: `${products.filter((p) => p.available).length} من ${products.length}` },
  ];
  return (
    <>
      <div className="stat-grid">
        {tiles.map(({ to, icon: Icon, label, value }) => (
          <Link key={to} to={to} className="stat"><Icon size={22} /><span>{label}</span><b>{value}</b></Link>
        ))}
      </div>
      <div className="overview-lists">
        <section className="panel">
          <div className="panel-head"><h2>آخر الطلبات</h2><Link to="/admin/orders" className="text-link">كل الطلبات</Link></div>
          {!orders.length && <p className="muted">لا توجد طلبات بعد.</p>}
          <ul className="row-list">
            {orders.slice(0, 5).map((order) => (
              <li key={order.id}>
                <div><b>{order.customer_name}</b><small>{formatDateTime(order.created_at)}</small></div>
                <Badge {...ORDER_STATUS[order.status]} />
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>الحجوزات القادمة</h2><Link to="/admin/reservations" className="text-link">كل الحجوزات</Link></div>
          {!upcoming.length && <p className="muted">لا توجد حجوزات قادمة.</p>}
          <ul className="row-list">
            {upcoming.map((reservation) => (
              <li key={reservation.id}>
                <div>
                  <b>{reservation.customer_name}</b>
                  <small>{formatDateTime(reservation.starts_at)} · عدد الأشخاص: {reservation.party_size} · {reservation.table_label}</small>
                </div>
                <Badge {...RESERVATION_STATUS[reservation.status]} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
