import { useEffect, useState } from 'react';
import AdminPortal from './portals/admin/AdminPortal';
import ClientPortal from './portals/client/ClientPortal';
import PartnerPortal from './portals/partner/PartnerPortal';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import PartsApp from './pages/PartsApp';
import { getStoredSession, saveStoredSession } from './lib/api';
import { startSweetAlertBannerBridge } from './lib/swal';

function consumeClientHandoffIfPresent() {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const handoffId = params.get('handoff');
  if (!handoffId) return;
  const handoffTargets = [
    { portal: 'CLIENT', key: `evijay_client_handoff_${handoffId}` },
    { portal: 'PARTNER', key: `evijay_partner_handoff_${handoffId}` },
    { portal: 'STATE_ADMIN', key: `evijay_state_admin_handoff_${handoffId}` },
    { portal: 'ADMIN', key: `evijay_city_admin_handoff_${handoffId}` },
    { portal: 'AREA_MANAGER', key: `evijay_area_manager_handoff_${handoffId}` }
  ];
  for (const target of handoffTargets) {
    try {
      const raw = localStorage.getItem(target.key);
      localStorage.removeItem(target.key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.access_token && parsed?.user) {
          saveStoredSession(target.portal, parsed);
        }
      }
    } catch {
      // ignore invalid handoff
    }
  }
  const cleanPath = normalizePath(window.location.pathname);
  window.history.replaceState({}, '', cleanPath);
}

function normalizePath(pathname) {
  const raw = String(pathname || '/');
  const lower = raw.toLowerCase();
  if (lower.startsWith('/superadmin/login')) return '/superAdmin/login';
  if (lower.startsWith('/stateadmin/login')) return '/stateAdmin/login';
  if (lower.startsWith('/areamanager/login')) return '/areaManager/login';
  if (lower.startsWith('/admin/login')) return '/admin/login';
  if (lower.startsWith('/client/login')) return '/client/login';
  if (lower.startsWith('/partner/login')) return '/partner/login';
  if (lower.startsWith('/login')) return '/login';
  const superPartnerMatch = raw.match(/^\/superadmin\/partners\/([^/?#]+)/i);
  if (superPartnerMatch) return `/superAdmin/partners/${superPartnerMatch[1]}`;
  const statePartnerMatch = raw.match(/^\/stateadmin\/partners\/([^/?#]+)/i);
  if (statePartnerMatch) return `/stateAdmin/partners/${statePartnerMatch[1]}`;
  const areaPartnerMatch = raw.match(/^\/areamanager\/partners\/([^/?#]+)/i);
  if (areaPartnerMatch) return `/areaManager/partners/${areaPartnerMatch[1]}`;
  const adminPartnerMatch = raw.match(/^\/admin\/partners\/([^/?#]+)/i);
  if (adminPartnerMatch) return `/admin/partners/${adminPartnerMatch[1]}`;
  if (lower.startsWith('/superadmin')) return '/superAdmin';
  if (lower.startsWith('/stateadmin')) return '/stateAdmin';
  if (lower.startsWith('/areamanager')) return '/areaManager';
  if (lower.startsWith('/admin')) return '/admin';
  if (lower.startsWith('/store') || lower.startsWith('/parts')) return '/store';
  if (lower.startsWith('/client/profile')) return '/client/profile';
  if (lower.startsWith('/client')) return '/client';
  if (lower.startsWith('/partner')) return '/partner';
  return '/';
}

function getRequiredLoginRedirect(targetRoute) {
  if (targetRoute === '/superAdmin' || targetRoute.startsWith('/superAdmin/partners/')) {
    const s = getStoredSession('SUPER_ADMIN');
    if (!s?.access_token || s?.user?.role_code !== 'SUPER_ADMIN') {
      return '/superAdmin/login';
    }
  } else if (targetRoute === '/stateAdmin' || targetRoute.startsWith('/stateAdmin/partners/')) {
    const s = getStoredSession('STATE_ADMIN');
    if (!s?.access_token || s?.user?.role_code !== 'STATE_ADMIN') {
      return '/stateAdmin/login';
    }
  } else if (targetRoute === '/areaManager' || targetRoute.startsWith('/areaManager/partners/')) {
    const s = getStoredSession('AREA_MANAGER');
    if (!s?.access_token || s?.user?.role_code !== 'AREA_MANAGER') {
      return '/areaManager/login';
    }
  } else if (targetRoute === '/admin' || targetRoute.startsWith('/admin/partners/')) {
    const s = getStoredSession('ADMIN');
    if (!s?.access_token || !s?.user || ['SUPER_ADMIN', 'STATE_ADMIN', 'AREA_MANAGER'].includes(s.user.role_code)) {
      return '/admin/login';
    }
  } else if (targetRoute === '/client' || targetRoute === '/client/profile') {
    const s = getStoredSession('CLIENT');
    if (!s?.access_token || !s?.user) {
      return '/client/login';
    }
  } else if (targetRoute === '/partner') {
    const s = getStoredSession('PARTNER');
    if (!s?.access_token || !s?.user) {
      return '/partner/login';
    }
  } else if (targetRoute === '/superAdmin/login') {
    const s = getStoredSession('SUPER_ADMIN');
    if (s?.access_token && s?.user?.role_code === 'SUPER_ADMIN') {
      return '/superAdmin';
    }
  } else if (targetRoute === '/stateAdmin/login') {
    const s = getStoredSession('STATE_ADMIN');
    if (s?.access_token && s?.user?.role_code === 'STATE_ADMIN') {
      return '/stateAdmin';
    }
  } else if (targetRoute === '/areaManager/login') {
    const s = getStoredSession('AREA_MANAGER');
    if (s?.access_token && s?.user?.role_code === 'AREA_MANAGER') {
      return '/areaManager';
    }
  } else if (targetRoute === '/admin/login') {
    const s = getStoredSession('ADMIN');
    if (s?.access_token && s?.user && !['SUPER_ADMIN', 'STATE_ADMIN', 'AREA_MANAGER'].includes(s.user.role_code)) {
      return '/admin';
    }
  } else if (targetRoute === '/client/login') {
    const s = getStoredSession('CLIENT');
    if (s?.access_token && s?.user) {
      return '/client';
    }
  } else if (targetRoute === '/partner/login') {
    const s = getStoredSession('PARTNER');
    if (s?.access_token && s?.user) {
      return '/partner';
    }
  } else if (targetRoute === '/login') {
    const superAdmin = getStoredSession('SUPER_ADMIN');
    if (superAdmin?.access_token && superAdmin?.user?.role_code === 'SUPER_ADMIN') return '/superAdmin';
    const stateAdmin = getStoredSession('STATE_ADMIN');
    if (stateAdmin?.access_token && stateAdmin?.user?.role_code === 'STATE_ADMIN') return '/stateAdmin';
    const areaManager = getStoredSession('AREA_MANAGER');
    if (areaManager?.access_token && areaManager?.user?.role_code === 'AREA_MANAGER') return '/areaManager';
    const cityAdmin = getStoredSession('ADMIN');
    if (cityAdmin?.access_token && cityAdmin?.user && !['SUPER_ADMIN', 'STATE_ADMIN', 'AREA_MANAGER'].includes(cityAdmin.user.role_code)) return '/admin';
    const client = getStoredSession('CLIENT');
    if (client?.access_token && client?.user) return '/client';
    const partner = getStoredSession('PARTNER');
    if (partner?.access_token && partner?.user) return '/partner';
  }
  return null;
}

export default function App() {
  const [route, setRoute] = useState(() => {
    consumeClientHandoffIfPresent();
    const initial = normalizePath(window.location.pathname);
    return getRequiredLoginRedirect(initial) || initial;
  });

  useEffect(() => {
    const initial = normalizePath(window.location.pathname);
    const redirect = getRequiredLoginRedirect(initial);
    if (redirect && window.location.pathname !== redirect) {
      window.history.replaceState({}, '', redirect);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const next = normalizePath(window.location.pathname);
      const redirect = getRequiredLoginRedirect(next);
      if (redirect) {
        window.history.replaceState({}, '', redirect);
        setRoute(redirect);
        return;
      }
      setRoute(next);
    };
    const onAuthExpired = (e) => {
      const current = normalizePath(window.location.pathname);
      const portal = e?.detail?.portal;
      let loginPath = '/admin/login';
      if (current.startsWith('/superAdmin') || portal === 'SUPER_ADMIN') {
        loginPath = '/superAdmin/login';
      } else if (current.startsWith('/stateAdmin') || portal === 'STATE_ADMIN') {
        loginPath = '/stateAdmin/login';
      } else if (current.startsWith('/areaManager') || portal === 'AREA_MANAGER') {
        loginPath = '/areaManager/login';
      } else if (current.startsWith('/client') || portal === 'CLIENT') {
        loginPath = '/client/login';
      } else if (current.startsWith('/partner') || portal === 'PARTNER') {
        loginPath = '/partner/login';
      } else if (current.startsWith('/admin') || portal === 'ADMIN') {
        loginPath = '/admin/login';
      }
      if (window.location.pathname !== loginPath) {
        window.history.replaceState({}, '', loginPath);
      }
      setRoute(loginPath);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('evijay-auth-expired', onAuthExpired);
    const stopSwalBridge = startSweetAlertBannerBridge();
    return () => {
      stopSwalBridge();
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('evijay-auth-expired', onAuthExpired);
    };
  }, []);

  function navigate(path) {
    const [rawPath, rawQuery] = String(path || '/').split('?');
    const normalized = normalizePath(rawPath);
    const redirect = getRequiredLoginRedirect(normalized);
    const targetPath = redirect || normalized;
    const fullUrl = !redirect && rawQuery ? `${targetPath}?${rawQuery}` : targetPath;
    if (window.location.pathname + window.location.search !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setRoute(targetPath);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  const guardedRedirect = getRequiredLoginRedirect(route);
  const activeRoute = guardedRedirect || route;

  if (activeRoute === '/superAdmin/login') return <LoginPage onNavigate={navigate} fixedRole="superadmin" />;
  if (activeRoute === '/stateAdmin/login') return <LoginPage onNavigate={navigate} fixedRole="stateadmin" />;
  if (activeRoute === '/areaManager/login') return <LoginPage onNavigate={navigate} fixedRole="areamanager" />;
  if (activeRoute === '/admin/login') return <LoginPage onNavigate={navigate} fixedRole="admin" />;
  if (activeRoute === '/client/login') return <LoginPage onNavigate={navigate} fixedRole="client" />;
  if (activeRoute === '/partner/login') return <LoginPage onNavigate={navigate} fixedRole="partner" />;
  if (activeRoute === '/login') return <LoginPage onNavigate={navigate} />;
  if (activeRoute.startsWith('/superAdmin/partners/')) {
    const partnerId = activeRoute.slice('/superAdmin/partners/'.length);
    return <AdminPortal key="superadmin" onSwitchPortal={navigate} portalMode="superadmin" partnerDetailId={partnerId} />;
  }
  if (activeRoute.startsWith('/stateAdmin/partners/')) {
    const partnerId = activeRoute.slice('/stateAdmin/partners/'.length);
    return <AdminPortal key="stateadmin" onSwitchPortal={navigate} portalMode="stateadmin" partnerDetailId={partnerId} />;
  }
  if (activeRoute.startsWith('/areaManager/partners/')) {
    const partnerId = activeRoute.slice('/areaManager/partners/'.length);
    return <AdminPortal key="areamanager" onSwitchPortal={navigate} portalMode="areamanager" partnerDetailId={partnerId} />;
  }
  if (activeRoute.startsWith('/admin/partners/')) {
    const partnerId = activeRoute.slice('/admin/partners/'.length);
    return <AdminPortal key="admin" onSwitchPortal={navigate} portalMode="admin" partnerDetailId={partnerId} />;
  }
  if (activeRoute === '/superAdmin') return <AdminPortal key="superadmin" onSwitchPortal={navigate} portalMode="superadmin" />;
  if (activeRoute === '/stateAdmin') return <AdminPortal key="stateadmin" onSwitchPortal={navigate} portalMode="stateadmin" />;
  if (activeRoute === '/areaManager') return <AdminPortal key="areamanager" onSwitchPortal={navigate} portalMode="areamanager" />;
  if (activeRoute === '/admin') return <AdminPortal key="admin" onSwitchPortal={navigate} portalMode="admin" />;
  if (activeRoute === '/store') return <PartsApp onNavigate={navigate} />;
  if (activeRoute === '/client' || activeRoute === '/client/profile') {
    return <ClientPortal onSwitchPortal={navigate} initialTab={activeRoute === '/client/profile' ? 'profile' : undefined} />;
  }
  if (activeRoute === '/partner') return <PartnerPortal onSwitchPortal={navigate} />;

  return <LandingPage />;
}
