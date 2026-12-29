import { Menu as MenuIcon, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCart } from '../lib/cart';

const links = [
  ['/', 'الرئيسية'],
  ['/menu', 'المنيو'],
  ['/reserve', 'احجز طاولة'],
  ['/about', 'مين إحنا'],
  ['/contact', 'تواصل معنا'],
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const { profile } = useAuth();
  const isStaff = profile && profile.role !== 'client';
  const close = () => setOpen(false);
  return (
    <header className="site-header">
      <nav className="nav container" aria-label="التنقل الرئيسي">
        <Link to="/" className="brand" onClick={close} aria-label="روما، الصفحة الرئيسية">
          <img src="/images/branding/roma-icon.png" alt="" width="58" height="58" />
          <span>ROMA<small>RESTAURANT</small></span>
        </Link>
        <div id="site-links" className={`nav-links${open ? ' open' : ''}`}>
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={close}>{label}</NavLink>)}
          {isStaff && <NavLink to="/admin" onClick={close}>لوحة الإدارة</NavLink>}
        </div>
        <div className="nav-actions">
          <Link to="/cart" className="icon-btn cart-link" onClick={close} aria-label={`السلة، عدد القطع: ${count}`}>
            <ShoppingBag size={24} />{count > 0 && <span className="cart-count">{count}</span>}
          </Link>
          <button type="button" className="icon-btn nav-toggle" aria-controls="site-links" aria-expanded={open}
            aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'} onClick={() => setOpen(!open)}>
            {open ? <X /> : <MenuIcon />}
          </button>
        </div>
      </nav>
    </header>
  );
}
