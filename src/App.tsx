import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import About from './pages/About';
import Cart from './pages/Cart';
import Contact from './pages/Contact';
import Home from './pages/Home';
import Login from './pages/Login';
import MenuPage from './pages/Menu';
import ProductPage from './pages/ProductPage';
import Reserve from './pages/Reserve';

// Visitors never download the dashboard.
const AdminApp = lazy(() => import('./admin/AdminApp'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}
const SiteLayout = () => <><Navbar /><Outlet /><Footer /></>;

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<Home />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="menu/:id" element={<ProductPage />} />
          <Route path="cart" element={<Cart />} />
          <Route path="reserve" element={<Reserve />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="location" element={<Navigate to="/contact" replace />} />
          <Route path="login" element={<Login />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        <Route path="admin/*" element={<Suspense fallback={<p className="loading">جاري التحميل...</p>}><AdminApp /></Suspense>} />
      </Routes>
    </>
  );
}
