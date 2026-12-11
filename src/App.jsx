import { useEffect, useState } from 'react';
import AdminPortal from './portals/admin/AdminPortal';
import ClientPortal from './portals/client/ClientPortal';
import PartnerPortal from './portals/partner/PartnerPortal';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';

function normalizePath(pathname) {
  const raw = String(pathname || '/');
  const lower = raw.toLowerCase();
  if (lower.startsWith('/superadmin/login')) return '/superAdmin/login';
  if (lower.startsWith('/admin/login')) return '/admin/login';
  if (lower.startsWith('/client/login')) return '/client/login';
  if (lower.startsWith('/partner/login')) return '/partner/login';
  if (lower.startsWith('/login')) return '/login';
  const superPartnerMatch = raw.match(/^\/superadmin\/partners\/([^/?#]+)/i);
  if (superPartnerMatch) return `/superAdmin/partners/${superPartnerMatch[1]}`;
  const adminPartnerMatch = raw.match(/^\/admin\/partners\/([^/?#]+)/i);
  if (adminPartnerMatch) return `/admin/partners/${adminPartnerMatch[1]}`;
  if (lower.startsWith('/superadmin')) return '/superAdmin';
  if (lower.startsWith('/admin')) return '/admin';
  if (lower.startsWith('/client')) return '/client';
  if (lower.startsWith('/partner')) return '/partner';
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

  if (route === '/superAdmin/login') return <LoginPage onNavigate={navigate} fixedRole="superadmin" />;
  if (route === '/admin/login') return <LoginPage onNavigate={navigate} fixedRole="admin" />;
  if (route === '/client/login') return <LoginPage onNavigate={navigate} fixedRole="client" />;
  if (route === '/partner/login') return <LoginPage onNavigate={navigate} fixedRole="partner" />;
  if (route === '/login') return <LoginPage onNavigate={navigate} />;
  if (route.startsWith('/superAdmin/partners/')) {
    const partnerId = route.slice('/superAdmin/partners/'.length);
    return <AdminPortal key="superadmin" onSwitchPortal={navigate} portalMode="superadmin" partnerDetailId={partnerId} />;
  }
  if (route.startsWith('/admin/partners/')) {
    const partnerId = route.slice('/admin/partners/'.length);
    return <AdminPortal key="admin" onSwitchPortal={navigate} portalMode="admin" partnerDetailId={partnerId} />;
  }
  if (route === '/superAdmin') return <AdminPortal key="superadmin" onSwitchPortal={navigate} portalMode="superadmin" />;
  if (route === '/admin') return <AdminPortal key="admin" onSwitchPortal={navigate} portalMode="admin" />;
  if (route === '/client') return <ClientPortal onSwitchPortal={navigate} />;
  if (route === '/partner') return <PartnerPortal onSwitchPortal={navigate} />;

  return <LandingPage />;
}
