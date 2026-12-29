export const TIMEZONE = 'Asia/Hebron';
const LOCALE = 'ar-u-nu-latn-ca-gregory';
export const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const formatPrice = (price: number | null) => (price === null ? 'السعر قريبًا' : `${Number(price).toLocaleString('en', { maximumFractionDigits: 2 })} ₪`);
export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit', timeZone: TIMEZONE });
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', timeZone: TIMEZONE });
export const formatDateTime = (iso: string) => `${formatDate(iso)}، ${formatTime(iso)}`;
/** YYYY-MM-DD of a moment, in the restaurant's timezone. */
export const dayKey = (date: Date | string = new Date()) => new Date(date).toLocaleDateString('en-CA', { timeZone: TIMEZONE });
/** "13:00:00" -> "1:00 م" */
export const formatClock = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(2026, 0, 1, hour, minute)).toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
};
