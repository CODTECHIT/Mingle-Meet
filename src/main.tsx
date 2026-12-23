import {lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// The standalone admin console lives at /admin (loaded on demand).
const AdminApp = lazy(() => import('./admin/AdminApp.tsx'));
const isAdminRoute = /^\/admin(\/|$)/i.test(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  isAdminRoute ? (
    <Suspense fallback={null}>
      <AdminApp />
    </Suspense>
  ) : (
    <App />
  ),
);
