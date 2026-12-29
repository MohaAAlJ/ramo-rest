import { useState, type SyntheticEvent } from 'react';
import { Field, LoadState } from '../components/ui';
import { getOpeningHours, getSettings, saveOpeningHours, saveSettings } from '../lib/api';
import { WEEKDAYS } from '../lib/format';
import type { OpeningHours, SiteSettings } from '../lib/types';
import { useAsync } from '../lib/useAsync';
import { PageHead, Switch } from './parts';
import { useAction } from './useAction';

const load = async () => {
  const [settings, hours] = await Promise.all([getSettings(), getOpeningHours()]);
  return { settings, hours };
};
const HTTPS = { type: 'url', dir: 'ltr', pattern: 'https://.+', title: 'الرابط لازم يبدأ بـ \u2066https://\u2069', placeholder: 'https://' } as const;

export default function SettingsPage() {
  const { data, error, loading, reload } = useAsync(load);
  return (
    <>
      <PageHead title="إعدادات الموقع" description="المعلومات التي يراها الزباين في صفحات الموقع." />
      <LoadState loading={loading && !data} error={error} onRetry={reload} />
      {data && <><InfoForm initial={data.settings} /><HoursForm initial={data.hours} onSaved={reload} /></>}
    </>
  );
}

function InfoForm({ initial }: { initial: SiteSettings }) {
  const [form, setForm] = useState(initial);
  const { busy, run } = useAction();
  const bind = (key: keyof SiteSettings) => ({
    value: form[key],
    onChange: (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value })),
  });
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    void run(() => saveSettings(form), 'انحفظت معلومات المطعم.');
  };
  return (
    <form className="panel settings-form" onSubmit={submit}>
      <fieldset className="fieldset">
        <legend>عن المطعم</legend>
        <div className="form">
          <Field label="من نحن" wide><textarea {...bind('about_ar')} /></Field>
          <Field label="الرؤية"><textarea {...bind('vision_ar')} /></Field>
          <Field label="الرسالة"><textarea {...bind('mission_ar')} /></Field>
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>التواصل والموقع</legend>
        <div className="form">
          <Field label="العنوان"><input {...bind('address_ar')} /></Field>
          <Field label="رابط خرائط جوجل"><input {...HTTPS} {...bind('maps_url')} /></Field>
          <Field label="الهاتف"><input type="tel" dir="ltr" {...bind('phone')} /></Field>
          <Field label="البريد الإلكتروني"><input type="email" dir="ltr" {...bind('email')} /></Field>
          <Field label="إنستغرام"><input {...HTTPS} {...bind('instagram_url')} /></Field>
          <Field label="فيسبوك"><input {...HTTPS} {...bind('facebook_url')} /></Field>
        </div>
      </fieldset>
      <button type="submit" className="btn btn-accent" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ المعلومات'}</button>
    </form>
  );
}

function HoursForm({ initial, onSaved }: { initial: OpeningHours[]; onSaved: () => Promise<void> }) {
  const [rows, setRows] = useState(initial);
  const { busy, run } = useAction();
  const change = (weekday: number, changes: Partial<OpeningHours>) =>
    setRows((current) => current.map((row) => (row.weekday === weekday ? { ...row, ...changes } : row)));
  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (await run(() => Promise.all(rows.map(saveOpeningHours)), 'انحفظت مواعيد العمل.')) await onSaved();
  };
  return (
    <form className="panel settings-form" onSubmit={(event) => void submit(event)}>
      <fieldset className="fieldset">
        <legend>مواعيد العمل</legend>
        <p className="muted">إذا الإغلاق بعد منتصف الليل، اكتب الوقت كما هو (مثلًا 01:00). مواعيد الحجز تُحسب من هنا.</p>
        <ul className="hours-list">
          {rows.map((row) => {
            const day = WEEKDAYS[row.weekday];
            return (
              <li key={row.weekday}>
                <b>{day}</b>
                <Switch label={`دوام يوم ${day}`} checked={!row.is_closed} onChange={(open) => change(row.weekday, { is_closed: !open })} />
                {row.is_closed ? <span className="muted">مغلق</span> : (
                  <div>
                    <Field label="من"><input type="time" required aria-label={`${day}: وقت الفتح`} value={row.opens_at.slice(0, 5)} onChange={(event) => change(row.weekday, { opens_at: event.target.value })} /></Field>
                    <Field label="إلى"><input type="time" required aria-label={`${day}: وقت الإغلاق`} value={row.closes_at.slice(0, 5)} onChange={(event) => change(row.weekday, { closes_at: event.target.value })} /></Field>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>
      <button type="submit" className="btn btn-accent" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ المواعيد'}</button>
    </form>
  );
}
