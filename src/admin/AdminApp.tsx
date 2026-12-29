import type { ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Armchair, CalendarDays, LayoutDashboard, Mail, Settings, ShoppingBag, Tags, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { useAuth } from '../lib/auth';
import type { Role } from '../lib/types';
import AdminLayout from './AdminLayout';
import CategoriesPage from './CategoriesPage';
import MessagesPage from './MessagesPage';
import OrdersPage from './OrdersPage';
import OverviewPage from './OverviewPage';
import ProductsPage from './ProductsPage';
import ReservationsPage from './ReservationsPage';
import SettingsPage from './SettingsPage';
import TablesPage from './TablesPage';
import TeamPage from './TeamPage';
import './admin.css';

export interface Screen { path: string; label: string; icon: LucideIcon; roles: Role[]; Page: ComponentType }

const STAFF: Role[] = ['owner', 'admin', 'server'];
const EDITORS: Role[] = ['owner', 'admin'];

const SCREENS: Screen[] = [
  { path: '', label: 'نظرة عامة', icon: LayoutDashboard, roles: STAFF, Page: OverviewPage },
  { path: 'orders', label: 'الطلبات', icon: ShoppingBag, roles: STAFF, Page: OrdersPage },
  { path: 'reservations', label: 'الحجوزات', icon: CalendarDays, roles: STAFF, Page: ReservationsPage },
  { path: 'messages', label: 'الرسائل', icon: Mail, roles: STAFF, Page: MessagesPage },
  { path: 'products', label: 'المنتجات', icon: UtensilsCrossed, roles: STAFF, Page: ProductsPage },
  { path: 'categories', label: 'الأقسام', icon: Tags, roles: EDITORS, Page: CategoriesPage },
  { path: 'tables', label: 'الطاولات', icon: Armchair, roles: EDITORS, Page: TablesPage },
  { path: 'settings', label: 'إعدادات الموقع', icon: Settings, roles: EDITORS, Page: SettingsPage },
  { path: 'team', label: 'الفريق', icon: Users, roles: ['owner'], Page: TeamPage },
];

export default function AdminApp() {
  const { profile, loading, signOut } = useAuth();
  if (loading) return <p className="loading" role="status">جاري التحميل...</p>;
  if (!profile) return <Navigate to="/login" replace />;
  if (profile.role === 'client') {
    return (
      <main className="empty-state">
        <span aria-hidden="true">🔒</span>
        <h1>حسابك ليس له صلاحية دخول لوحة التحكم</h1>
        <p>اطلب من مالك المطعم يعطيك دور موظف، ثم سجّل الدخول من جديد.</p>
        <button type="button" className="btn btn-primary" onClick={() => void signOut()}>تسجيل الخروج</button>
      </main>
    );
  }
  const screens = SCREENS.filter((screen) => screen.roles.includes(profile.role));
  return (
    <Routes>
      <Route element={<AdminLayout profile={profile} screens={screens} onSignOut={() => void signOut()} />}>
        {screens.map(({ path, Page }) => <Route key={path} path={path} element={<Page />} />)}
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
