import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { ToastProvider } from './components/ui';
import { AuthProvider } from './lib/auth';
import { CartProvider } from './lib/cart';
import { isConfigured } from './lib/supabase';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isConfigured ? (
      <BrowserRouter><AuthProvider><CartProvider><ToastProvider><App /></ToastProvider></CartProvider></AuthProvider></BrowserRouter>
    ) : (
      <main className="container page"><h1>قاعدة البيانات غير مربوطة</h1><p>شغّل <code>npm run dev:local</code> لقاعدة بيانات محلية، أو أنشئ ملف <code>.env.local</code> من <code>.env.example</code>.</p></main>
    )}
  </StrictMode>,
);
