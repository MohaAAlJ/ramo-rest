import { useEffect, useState } from 'react';
import { Phone, RefreshCw } from 'lucide-react';
import { EmptyState, LoadState } from '../components/ui';
import { getOrders, setOrderStatus } from '../lib/api';
import { formatDateTime, formatPrice } from '../lib/format';
import type { OrderStatus, StaffOrder } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { ORDER_STATUS, ORDER_TYPES } from './labels';
import { Badge, ConfirmModal, PageHead, Tabs, type TabItem } from './parts';
import { useAction } from './useAction';

type TabId = OrderStatus | 'all';
const POLL_MS = 30_000;
const TAB_LABELS: [TabId, string][] = [
  ['new', 'جديدة'], ['preparing', 'قيد التحضير'], ['ready', 'جاهزة'], ['completed', 'مكتملة'], ['cancelled', 'ملغية'], ['all', 'الكل'],
];
const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  new: { status: 'preparing', label: 'بدء التحضير' },
  preparing: { status: 'ready', label: 'الطلب جاهز' },
  ready: { status: 'completed', label: 'تم التسليم' },
};

export default function OrdersPage() {
  const { data: orders, error, loading, reload } = useAsync(getOrders);
  const { busy, run } = useAction();
  const [tab, setTab] = useState<TabId>('new');
  const [cancelling, setCancelling] = useState<StaffOrder | null>(null);

  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') void reload(); };
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [reload]);

  const changeStatus = async (order: StaffOrder, status: OrderStatus) => {
    const done = await run(() => setOrderStatus(order.id, status), `الطلب ${order.reference}: ${ORDER_STATUS[status].label}`);
    if (done) setCancelling(null);
    await reload();
  };

  const inTab = (id: TabId) => (orders ?? []).filter((order) => id === 'all' || order.status === id);
  const items: TabItem<TabId>[] = TAB_LABELS.map(([id, label]) => ({ id, label, count: inTab(id).length }));
  const visible = inTab(tab);

  return (
    <>
      <PageHead title="الطلبات" description="تتحدث القائمة تلقائيًا كل نصف دقيقة.">
        <button type="button" className="btn btn-ghost" onClick={() => void reload()}><RefreshCw size={18} />تحديث</button>
      </PageHead>
      <LoadState loading={loading && !orders} error={error} onRetry={reload} />
      {orders && (
        <Tabs label="حالة الطلب" items={items} value={tab} onChange={setTab}>
          {!visible.length && <EmptyState emoji="🧾" title="لا توجد طلبات هنا" />}
          <ul className="ticket-list">
            {visible.map((order) => (
              <OrderTicket key={order.id} order={order} busy={busy} onAdvance={(status) => void changeStatus(order, status)} onCancel={() => setCancelling(order)} />
            ))}
          </ul>
        </Tabs>
      )}
      {cancelling && (
        <ConfirmModal title="إلغاء الطلب" message={`متأكد من إلغاء طلب ${cancelling.customer_name} رقم ${cancelling.reference}؟ لا يمكن التراجع من لوحة التحكم.`}
          confirmLabel="إلغاء الطلب" busy={busy} onConfirm={() => void changeStatus(cancelling, 'cancelled')} onClose={() => setCancelling(null)} />
      )}
    </>
  );
}

function OrderTicket({ order, busy, onAdvance, onCancel }: {
  order: StaffOrder; busy: boolean; onAdvance: (status: OrderStatus) => void; onCancel: () => void;
}) {
  const next = NEXT_STEP[order.status];
  return (
    <li className="ticket">
      <div className="ticket-head">
        <div><h2>{order.customer_name}</h2><small><span className="ltr">#{order.reference}</span> · {ORDER_TYPES[order.type]}</small></div>
        <Badge {...ORDER_STATUS[order.status]} />
      </div>
      <p className="ticket-meta">
        <time dateTime={order.created_at}>{formatDateTime(order.created_at)}</time>
        <a href={`tel:${order.customer_phone}`} className="phone-link"><Phone size={16} /><span className="ltr">{order.customer_phone}</span></a>
      </p>
      <ul className="ticket-items">
        {order.items.map((item, index) => (
          <li key={index}>
            <span><b>{item.quantity}×</b> {item.product_name}</span>
            <span className="muted">{item.unit_price === null ? 'بدون سعر' : formatPrice(item.unit_price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="ticket-notes"><b>ملاحظات:</b> {order.notes}</p>}
      <div className="ticket-total">
        <span>المجموع</span><b>{order.total === null ? 'غير محدد' : formatPrice(order.total)}</b>
        {order.has_unpriced_items && <small>بعض الأصناف بدون سعر، فالمجموع غير نهائي.</small>}
      </div>
      {next && (
        <div className="ticket-actions">
          <button type="button" className="btn btn-accent" disabled={busy} onClick={() => onAdvance(next.status)}>{next.label}</button>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={onCancel}>إلغاء الطلب</button>
        </div>
      )}
    </li>
  );
}
