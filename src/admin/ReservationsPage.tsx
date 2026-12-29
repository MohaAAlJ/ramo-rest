import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Phone, RefreshCw } from 'lucide-react';
import { EmptyState, LoadState } from '../components/ui';
import { getReservations, setReservationStatus } from '../lib/api';
import { dayKey, formatDate, formatTime } from '../lib/format';
import type { ReservationStatus, StaffReservation } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { RESERVATION_STATUS } from './labels';
import { Badge, ConfirmModal, PageHead, Tabs, type TabItem } from './parts';
import { isUpcoming } from './reservations';
import { useAction } from './useAction';

const TAB_LABELS = { upcoming: 'القادمة', today: 'اليوم', past: 'السابقة', all: 'الكل' };
type TabId = keyof typeof TAB_LABELS;
const TAB_IDS = Object.keys(TAB_LABELS) as TabId[];

type Action = { status: ReservationStatus; label: string; confirm?: string };
const NO_SHOW: Action = { status: 'no_show', label: 'لم يحضر', confirm: 'تسجيل أن الزبون لم يحضر؟ ستصبح الطاولة متاحة لغيره.' };
const CANCEL: Action = { status: 'cancelled', label: 'إلغاء الحجز', confirm: 'متأكد من إلغاء الحجز؟ ستصبح الطاولة متاحة لغيره.' };
const ACTIONS: Partial<Record<ReservationStatus, Action[]>> = {
  pending: [{ status: 'confirmed', label: 'تأكيد الحجز' }, CANCEL],
  confirmed: [{ status: 'seated', label: 'وصل وجلس' }, NO_SHOW, CANCEL],
  seated: [{ status: 'completed', label: 'انتهت الزيارة' }],
};

/** The API returns newest first; screens about the future read better soonest first. */
function selectTab(all: StaffReservation[], tab: TabId) {
  if (tab === 'upcoming') return all.filter(isUpcoming).reverse();
  if (tab === 'today') return all.filter((r) => dayKey(r.starts_at) === dayKey()).reverse();
  return tab === 'past' ? all.filter((r) => !isUpcoming(r)) : all;
}

export default function ReservationsPage() {
  const { data, error, loading, reload } = useAsync(getReservations);
  const { busy, run } = useAction();
  const [params, setParams] = useSearchParams();
  const [asking, setAsking] = useState<{ reservation: StaffReservation; action: Action } | null>(null);
  const tab = TAB_IDS.find((id) => id === params.get('tab')) ?? 'upcoming';

  const apply = async (reservation: StaffReservation, action: Action) => {
    const done = await run(() => setReservationStatus(reservation.id, action.status), `حجز ${reservation.customer_name}: ${RESERVATION_STATUS[action.status].label}`);
    if (done) setAsking(null);
    await reload();
  };

  const all = data ?? [];
  const items: TabItem<TabId>[] = TAB_IDS.map((id) => ({ id, label: TAB_LABELS[id], count: selectTab(all, id).length }));
  const visible = selectTab(all, tab);

  return (
    <>
      <PageHead title="الحجوزات" description="أكّد الحجوزات الجديدة وتابع وصول الزباين.">
        <button type="button" className="btn btn-ghost" onClick={() => void reload()}><RefreshCw size={18} />تحديث</button>
      </PageHead>
      <LoadState loading={loading && !data} error={error} onRetry={reload} />
      {data && (
        <Tabs label="فترة الحجز" items={items} value={tab} onChange={(id) => setParams({ tab: id }, { replace: true })}>
          {!visible.length && <EmptyState emoji="📅" title="لا توجد حجوزات هنا" />}
          <ul className="ticket-list">
            {visible.map((reservation) => (
              <ReservationTicket key={reservation.id} reservation={reservation} busy={busy}
                onAction={(action) => (action.confirm ? setAsking({ reservation, action }) : void apply(reservation, action))} />
            ))}
          </ul>
        </Tabs>
      )}
      {asking && (
        <ConfirmModal title={`حجز ${asking.reservation.customer_name}`} message={asking.action.confirm ?? ''} confirmLabel={asking.action.label}
          busy={busy} onConfirm={() => void apply(asking.reservation, asking.action)} onClose={() => setAsking(null)} />
      )}
    </>
  );
}

function ReservationTicket({ reservation, busy, onAction }: { reservation: StaffReservation; busy: boolean; onAction: (action: Action) => void }) {
  const actions = ACTIONS[reservation.status];
  return (
    <li className="ticket">
      <div className="ticket-head">
        <div><h2>{reservation.customer_name}</h2><small className="ltr">#{reservation.reference}</small></div>
        <Badge {...RESERVATION_STATUS[reservation.status]} />
      </div>
      <dl className="ticket-facts">
        <div><dt>اليوم</dt><dd>{formatDate(reservation.starts_at)}</dd></div>
        <div><dt>الوقت</dt><dd>{formatTime(reservation.starts_at)} - {formatTime(reservation.ends_at)}</dd></div>
        <div><dt>عدد الأشخاص</dt><dd>{reservation.party_size}</dd></div>
        <div><dt>الطاولة</dt><dd>{reservation.table_label}</dd></div>
      </dl>
      <a href={`tel:${reservation.customer_phone}`} className="phone-link"><Phone size={16} /><span className="ltr">{reservation.customer_phone}</span></a>
      {reservation.notes && <p className="ticket-notes"><b>ملاحظات:</b> {reservation.notes}</p>}
      {actions && (
        <div className="ticket-actions">
          {actions.map((action, index) => (
            <button key={action.status} type="button" className={`btn ${index ? 'btn-ghost' : 'btn-accent'}`} disabled={busy} onClick={() => onAction(action)}>{action.label}</button>
          ))}
        </div>
      )}
    </li>
  );
}
