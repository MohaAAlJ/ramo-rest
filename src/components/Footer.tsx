import { Link } from 'react-router-dom';
import { getSettings } from '../lib/api';
import { useAsync } from '../lib/useAsync';

export default function Footer() {
  const { data: settings } = useAsync(getSettings);
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src="/images/branding/roma-logo.png" alt="شعار مطعم روما" width="88" height="88" loading="lazy" />
            <p>بيتزا ومشاوي غربية بطابع روما الخاص.</p>
          </div>
          <div>
            <h2>الصفحات</h2>
            <ul>
              <li><Link to="/menu">المنيو</Link></li>
              <li><Link to="/reserve">احجز طاولة</Link></li>
              <li><Link to="/about">مين إحنا</Link></li>
            </ul>
          </div>
          <div>
            <h2>تواصل معنا</h2>
            <ul>
              {settings?.phone && <li><a className="ltr" href={`tel:${settings.phone}`}>{settings.phone}</a></li>}
              {settings?.email && <li><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}
              {settings?.instagram_url && <li><a href={settings.instagram_url} target="_blank" rel="noreferrer">إنستغرام</a></li>}
              {settings?.facebook_url && <li><a href={settings.facebook_url} target="_blank" rel="noreferrer">فيسبوك</a></li>}
              <li><Link to="/contact">ابعث لنا رسالة</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-end"><span>روما 2026</span><Link to="/login">دخول الموظفين</Link></div>
      </div>
    </footer>
  );
}
