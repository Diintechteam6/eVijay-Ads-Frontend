import { useEffect, useState } from 'react';
import AdminPortal from './portals/admin/AdminPortal';
import ClientPortal from './portals/client/ClientPortal';
import PartnerPortal from './portals/partner/PartnerPortal';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';

function normalizePath(pathname) {
  if (pathname.startsWith('/superadmin/login')) return '/superadmin/login';
  if (pathname.startsWith('/admin/login')) return '/admin/login';
  if (pathname.startsWith('/client/login')) return '/client/login';
  if (pathname.startsWith('/partner/login')) return '/partner/login';
  if (pathname.startsWith('/login')) return '/login';
  if (pathname.startsWith('/admin')) return '/admin';
  if (pathname.startsWith('/client')) return '/client';
  if (pathname.startsWith('/partner')) return '/partner';
  return '/';
}

export default function App() {
  const [route, setRoute] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPop = () => setRoute(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function navigate(path) {
    const [rawPath, rawQuery] = String(path || '/').split('?');
    const targetPath = normalizePath(rawPath);
    const fullUrl = rawQuery ? `${targetPath}?${rawQuery}` : targetPath;
    if (window.location.pathname + window.location.search !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setRoute(targetPath);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  if (route === '/superadmin/login') return <LoginPage onNavigate={navigate} fixedRole="superadmin" />;
  if (route === '/admin/login') return <LoginPage onNavigate={navigate} fixedRole="admin" />;
  if (route === '/client/login') return <LoginPage onNavigate={navigate} fixedRole="client" />;
  if (route === '/partner/login') return <PartnerPortal onSwitchPortal={navigate} />;
  if (route === '/login') return <LoginPage onNavigate={navigate} />;
  if (route === '/admin') return <AdminPortal onSwitchPortal={navigate} />;
  if (route === '/client') return <ClientPortal onSwitchPortal={navigate} />;
  if (route === '/partner') return <PartnerPortal onSwitchPortal={navigate} />;

  return <LandingPage />;
}
