import { Mail, MapPin, Phone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState, type FormEvent } from 'react';
import { Field, LoadState } from '../components/ui';
import { errorMessage, getOpeningHours, getSettings, submitMessage } from '../lib/api';
import { dayKey, formatClock, WEEKDAYS } from '../lib/format';
import { useAsync } from '../lib/useAsync';

const load = async () => {
  const [settings, hours] = await Promise.all([getSettings(), getOpeningHours()]);
  return { settings, hours };
};
const EMPTY = { name: '', email: '', message: '' };

export default function Contact() {
  const { data, loading, error, reload } = useAsync(load);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState('');
  const today = new Date(`${dayKey()}T12:00:00Z`).getUTCDay();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailure('');
    setSent(false);
    try {
      await submitMessage(form);
      setSent(true);
      setForm(EMPTY);
    } catch (cause) {
      setFailure(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const settings = data?.settings;
  return (
    <main className="container page">
      <div className="page-head"><h1>تواصل معنا</h1><p>سؤال، اقتراح، أو طلبية كبيرة؟ ابعث لنا.</p></div>
      <div className="contact-layout">
        <div className="stack">
          <section className="card stack">
            <h2>وين تلاقونا</h2>
            {!settings ? <LoadState loading={loading} error={error} onRetry={reload} /> : (
              <ul className="contact-list">
                <li>
                  <MapPin size={21} />
                  <div>
                    <p>{settings.address_ar || 'العنوان سيُعلن قريبًا.'}</p>
                    {settings.maps_url.startsWith('https://') && <a className="text-link" href={settings.maps_url} target="_blank" rel="noreferrer">افتح الخريطة</a>}
                  </div>
                </li>
                {settings.phone && <li><Phone size={21} /><a className="ltr" href={`tel:${settings.phone}`}>{settings.phone}</a></li>}
                {settings.email && <li><Mail size={21} /><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}
              </ul>
            )}
          </section>
          {data && (
            <section className="card">
              <h2>ساعات العمل</h2>
              <table className="hours"><tbody>
                {data.hours.map((day) => (
                  <tr key={day.weekday} className={day.weekday === today ? 'today' : ''}>
                    <th scope="row">{WEEKDAYS[day.weekday]}</th>
                    <td>{day.is_closed ? 'مغلق' : `${formatClock(day.opens_at)} إلى ${formatClock(day.closes_at)}`}</td>
                  </tr>
                ))}
              </tbody></table>
            </section>
          )}
        </div>
        <div className="stack">
          <form className="card form" onSubmit={submit}>
            <h2 className="field-wide">ابعث رسالة</h2>
            <Field label="الاسم"><input required minLength={2} maxLength={80} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="البريد الإلكتروني"><input required type="email" dir="ltr" maxLength={160} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="الرسالة" wide><textarea required minLength={5} maxLength={2000} rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
            {sent && <p className="notice field-wide" role="status">وصلتنا رسالتك، شكرًا إلك!</p>}
            {failure && <p className="notice notice-error field-wide" role="alert">{failure}</p>}
            <button className="btn btn-accent field-wide" disabled={busy}>{busy ? 'جاري الإرسال...' : 'أرسل الرسالة'}</button>
          </form>
          <section className="card qr-card">
            <QRCodeSVG value={`${window.location.origin}/menu`} size={132} fgColor="#302315" title="رمز المنيو" />
            <div><h2>المنيو على جوالك</h2><p className="muted">امسح الرمز وافتح المنيو مباشرة.</p></div>
          </section>
        </div>
      </div>
    </main>
  );
}
