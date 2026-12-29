import { useRef } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ExternalLink, LogOut, Menu, X } from 'lucide-react';
import type { Profile } from '../lib/types';
import type { Screen } from './AdminApp';
import { ROLES } from './labels';

const Brand = () => <><img src="/images/branding/roma-icon.png" alt="" width="48" height="48" /><b>لوحة تحكم روما</b></>;

/** The sidebar is a native popover: a plain column on desktop, a drawer with Escape and outside-click on phones. */
export default function AdminLayout({ profile, screens, onSignOut }: { profile: Profile; screens: Screen[]; onSignOut: () => void }) {
  const sidebar = useRef<HTMLElement>(null);
  const closeDrawer = () => {
    if (sidebar.current?.matches(':popover-open')) sidebar.current.hidePopover();
  };
  return (
    <div className="admin">
      <div className="admin-topbar">
        <button type="button" className="icon-btn" popoverTarget="admin-sidebar" aria-label="القائمة"><Menu size={24} /></button>
        <Brand />
      </div>
      <aside ref={sidebar} id="admin-sidebar" popover="auto" className="admin-sidebar">
        <div className="admin-brand">
          <Brand />
          <button type="button" className="icon-btn admin-drawer-close" onClick={closeDrawer} aria-label="إغلاق القائمة"><X size={20} /></button>
        </div>
        <nav aria-label="لوحة التحكم">
          {screens.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path ? `/admin/${path}` : '/admin'} end={path === ''} onClick={closeDrawer}><Icon size={20} />{label}</NavLink>
          ))}
        </nav>
        <div className="admin-account">
          <Link to="/"><ExternalLink size={20} />عرض الموقع</Link>
          <p><b>{profile.display_name || profile.username}</b><small>{ROLES[profile.role]}</small></p>
          <button type="button" onClick={onSignOut}><LogOut size={20} />تسجيل الخروج</button>
        </div>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  );
}
