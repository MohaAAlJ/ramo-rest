import { CircleCheck } from 'lucide-react';
import { useCallback, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Stepper from '../components/Stepper';
import { Field, LoadState } from '../components/ui';
import { createReservation, errorMessage, getSlots } from '../lib/api';
import { dayKey, formatDate, formatDateTime, formatTime } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const DAYS = Array.from({ length: 14 }, (_, offset) => dayKey(new Date(Date.now() + offset * 86_400_000)));
const dayLabel = (day: string, index: number) => (index === 0 ? 'اليوم' : index === 1 ? 'بكرا' : formatDate(`${day}T12:00:00Z`));

export default function Reserve() {
  const [date, setDate] = useState(DAYS[0]);
  const [party, setParty] = useState(2);
  const [startsAt, setStartsAt] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', notes: '' });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [reference, setReference] = useState('');
  const load = useCallback(() => getSlots(date, party), [date, party]);
  const { data: slots, loading, error, reload } = useAsync(load);
  const chosen = slots?.some(({ slot }) => slot === startsAt) ? startsAt : '';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!chosen || loading) { setFailure('اختار موعدًا من المواعيد المتاحة.'); return; }
    setBusy(true);
    setFailure('');
    try {
      setReference(await createReservation({ ...form, party, startsAt: chosen }));
      window.scrollTo(0, 0);
    } catch (cause) {
      setFailure(errorMessage(cause));
      void reload();
    } finally {
      setBusy(false);
    }
  };

  if (reference) return (
    <main className="container page">
      <div className="card success-card" role="status">
        <CircleCheck size={54} />
        <h1>وصلنا حجزك!</h1>
        <p>{formatDateTime(startsAt)}، عدد الأشخاص: {party}</p>
        <span className="reference">{reference}</span>
        <p className="muted">الطاولة محفوظة باسمك لمدة ساعة ونصف. احتفظ برقم الحجز.</p>
        <Link className="btn btn-primary" to="/menu">شوف المنيو</Link>
      </div>
    </main>
  );
  return (
    <main className="container page">
      <div className="page-head"><h1>احجز طاولتك</h1><p>المواعيد الظاهرة فاضية فعلًا، ومدة الحجز ساعة ونصف.</p></div>
      <form className="cart-layout" onSubmit={submit}>
        <div className="card stack">
          <fieldset className="fieldset"><legend>كم شخص؟</legend><div><Stepper value={party} min={1} max={30} label="عدد الأشخاص" onChange={setParty} /></div></fieldset>
          <fieldset className="fieldset">
            <legend>أي يوم؟</legend>
            <div className="tabs">
              {DAYS.map((day, index) => <button type="button" className="tab" key={day} aria-pressed={day === date} onClick={() => setDate(day)}>{dayLabel(day, index)}</button>)}
            </div>
          </fieldset>
          <fieldset className="fieldset">
            <legend>أي ساعة؟</legend>
            {error || !slots ? <LoadState loading={loading} error={error} onRetry={reload} /> : slots.length === 0 ? (
              <p className="muted">ما في طاولات متاحة لهذا العدد في هذا اليوم. جرّب يوم ثاني.</p>
            ) : (
              <div className="slot-grid" aria-busy={loading}>
                {slots.map(({ slot }) => <button type="button" className="tab" key={slot} disabled={loading} aria-pressed={slot === startsAt} onClick={() => setStartsAt(slot)}>{formatTime(slot)}</button>)}
              </div>
            )}
          </fieldset>
        </div>
        <div className="card stack">
          <h2>بيانات الحجز</h2>
          <p className="muted">{chosen ? `${formatDateTime(chosen)}، عدد الأشخاص: ${party}` : 'اختار الموعد أولًا.'}</p>
          <Field label="الاسم"><input required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="رقم الجوال"><input required type="tel" dir="ltr" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="ملاحظات (اختياري)"><textarea maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          {failure && <p className="notice notice-error" role="alert">{failure}</p>}
          <button className="btn btn-accent btn-block" disabled={busy}>{busy ? 'جاري الحجز...' : 'أكّد الحجز'}</button>
        </div>
      </form>
    </main>
  );
}
