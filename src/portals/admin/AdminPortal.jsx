import { useCallback, useEffect, useState } from 'react';
import { apiRequest, clearStoredSession, formatDateTime, getStoredSession } from '../../lib/api';
import AdminOverview from './AdminOverview';
import AdminClients from './AdminClients';
import AdminCampaigns from './AdminCampaigns';
import AdminPartnersVehicles from './AdminPartnersVehicles';
import AdminPartnerDetail from './AdminPartnerDetail';
import AdminAssignments from './AdminAssignments';
import AdminPricing from './AdminPricing';
import AdminStaffDirectory from './AdminStaffDirectory';
import { CityAreasView, CityReportsView, CityServiceView, CitySettingsView } from './AdminCityWorkspace';
import { AdminFinance, AdminSettingsAudit, AdminSupport } from './AdminFinanceSupport';

export default function AdminPortal({ onSwitchPortal, portalMode = 'admin', partnerDetailId = null }) {
  const [session, setSession] = useState(() => getStoredSession('ADMIN'));
  const isSuperAdminPortal = portalMode === 'superadmin';
  const isStateAdminPortal = portalMode === 'stateadmin';
  const isAreaManagerPortal = portalMode === 'areamanager';
  const isCityAdminPortal = !isSuperAdminPortal && !isStateAdminPortal && !isAreaManagerPortal;
  const [activeTab, setActiveTab] = useState(() => (isCityAdminPortal ? 'city-dashboard' : 'overview'));
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingPartnerCount, setPendingPartnerCount] = useState(0);
  const [pendingBroadcastCount, setPendingBroadcastCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const basePortalPath = isSuperAdminPortal
    ? '/superAdmin'
    : (isStateAdminPortal ? '/stateAdmin' : (isAreaManagerPortal ? '/areaManager' : '/cityAdmin'));
  const loginPortalPath = isSuperAdminPortal
    ? '/superAdmin/login'
    : (isStateAdminPortal ? '/stateAdmin/login' : (isAreaManagerPortal ? '/areaManager/login' : '/cityAdmin/login'));
  const sessionMatchesPortal = Boolean(
    session?.access_token &&
    session?.user && (
      isSuperAdminPortal
        ? session.user.role_code === 'SUPER_ADMIN'
        : isStateAdminPortal
          ? session.user.role_code === 'STATE_ADMIN'
          : isAreaManagerPortal
            ? session.user.role_code === 'AREA_MANAGER'
            : !['SUPER_ADMIN', 'STATE_ADMIN', 'AREA_MANAGER'].includes(session.user.role_code)
    )
  );

  useEffect(() => {
    if (!sessionMatchesPortal) {
      onSwitchPortal(loginPortalPath);
    }
  }, [sessionMatchesPortal, loginPortalPath, onSwitchPortal]);

  const loadNotifications = useCallback(async () => {
    if (!sessionMatchesPortal) return;
    try {
      const [notifRes, ovRes, brRes] = await Promise.all([
        apiRequest('ADMIN', '/api/notifications'),
        apiRequest('ADMIN', '/api/admin/overview').catch(() => null),
        apiRequest('ADMIN', '/api/admin/broadcasts').catch(() => null)
      ]);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(Number(notifRes.unread_count || 0));
      if (ovRes?.partners) {
        setPendingPartnerCount(Number(ovRes.partners.pending_approvals || 0));
      }
      if (brRes?.broadcasts) {
        setPendingBroadcastCount(brRes.broadcasts.filter((b) => b.status === 'PENDING_BROADCAST').length);
      }
    } catch {
      // ignore transient poll errors
    }
  }, [sessionMatchesPortal]);

  useEffect(() => {
    if (!sessionMatchesPortal) return undefined;
    const initTimer = setTimeout(loadNotifications, 0);
    const timer = setInterval(loadNotifications, 15000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [sessionMatchesPortal, loadNotifications]);

  async function handleNotificationClick(n) {
    if (!n.is_read) {
      apiRequest('ADMIN', `/api/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {});
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setNotifOpen(false);
    if (n.entity_type === 'partners') {
      if (isCityAdminPortal) {
        setActiveTab('rides');
      } else {
        setActiveTab('partners');
      }
      if (partnerDetailId) {
        onSwitchPortal(basePortalPath);
      }
    } else if (n.entity_type === 'campaign_broadcasts') {
      setActiveTab('campaigns');
    } else if (n.entity_type === 'support_tickets') {
      setActiveTab(isCityAdminPortal ? 'service' : 'support');
    }
  }

  async function handleMarkAllRead() {
    try {
      await apiRequest('ADMIN', '/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('ADMIN', '/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearStoredSession('ADMIN');
    setSession(null);
    onSwitchPortal(loginPortalPath);
  }

  if (!sessionMatchesPortal) {
    return null;
  }

  const user = session.user;
  const perms = new Set(user?.permissions || []);
  const isSuper = user?.role_code === 'SUPER_ADMIN';
  const can = (p) => isSuper || perms.has(p);

  const navItems = isCityAdminPortal
    ? [
        { id: 'city-dashboard', section: 'City Operations', label: 'City Dashboard', show: true },
        { id: 'area-manager', section: 'City Operations', label: 'Area Manager', show: true },
        { id: 'areas', section: 'City Operations', label: 'Areas', show: true },
        { id: 'campaigns', section: 'City Operations', label: 'Campaigns', show: true },
        { id: 'rides', section: 'City Operations', label: 'Rides', show: true },
        { id: 'service', section: 'Management', label: 'Service', show: true },
        { id: 'payment', section: 'Management', label: 'Payment', show: true },
        { id: 'reports', section: 'Management', label: 'Reports', show: true },
        { id: 'city-setting', section: 'Management', label: 'City Setting', show: true }
      ]
    : isStateAdminPortal
      ? [
          { id: 'overview', section: 'State Operations', label: 'State Dashboard', show: true },
          { id: 'city-admins', section: 'State Operations', label: 'City Admins', show: true },
          { id: 'area-admins', section: 'State Operations', label: 'Area Managers', show: true },
          { id: 'clients', section: 'State Operations', label: 'Clients', show: true },
          { id: 'partners', section: 'State Operations', label: 'Partners', show: true },
          { id: 'campaigns', section: 'State Operations', label: 'Campaigns', show: true },
          { id: 'vehicles', section: '', label: 'GPS Map', show: true },
          { id: 'pricing', section: '', label: 'City Pricing', show: true },
          { id: 'assignments', section: '', label: 'Ad Assignments', show: true },
          { id: 'support', section: 'Finance & Support', label: 'Support', show: true },
          { id: 'finance', section: 'Finance & Support', label: 'Earnings & Billing', show: true }
        ]
      : [
          { id: 'overview', section: 'Core Operations', label: 'Overview', show: can('admin:overview') },
          { id: 'state-admins', section: 'Core Operations', label: 'State Admins', show: isSuper },
          { id: 'city-admins', section: 'Core Operations', label: 'City Admins', show: isSuper },
          { id: 'area-admins', section: 'Core Operations', label: 'Area Admins', show: isSuper },
          { id: 'clients', section: 'Core Operations', label: 'Clients', show: can('clients:read') },
          { id: 'partners', section: 'Core Operations', label: 'Partner', show: can('partners:read') },
          { id: 'campaigns', section: 'Core Operations', label: 'Campaigns', show: can('campaigns:read') },
          { id: 'vehicles', section: '', label: 'GPS Map', show: can('vehicles:read') },
          { id: 'pricing', section: '', label: 'City Pricing', show: can('campaigns:read') },
          { id: 'assignments', section: '', label: 'Ad Assignments', show: can('assignments:read') },
          { id: 'support', section: 'Finance & Admin', label: 'Support', show: can('support:read') },
          { id: 'finance', section: 'Finance & Admin', label: 'Earnings & Billing', show: can('finance:read') },
          { id: 'settings', section: 'Finance & Admin', label: 'Staff, Settings & Audit', show: isSuper }
        ].filter((n) => n.show);

  const navIcons = {
    'city-dashboard': (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>
    ),
    'area-manager': (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
    ),
    areas: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" /><line x1="8" y1="2" x2="8" y2="18" /><line x1="16" y1="6" x2="16" y2="22" /></svg>
    ),
    rides: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
    ),
    service: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
    ),
    payment: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
    ),
    reports: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
    ),
    'city-setting': (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
    ),
    overview: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>
    ),
    clients: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
    ),
    campaigns: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
    ),
    partners: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><polyline points="16 11 18 13 22 9" /></svg>
    ),
    'state-admins': (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18" /><path d="M5 21V7l7-4 7 4v14" /><path d="M9 21v-4h6v4" /></svg>
    ),
    'city-admins': (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><circle cx="12" cy="10" r="2.5" /></svg>
    ),
    'area-admins': (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><path d="M9.5 10l1.7 1.7 3.3-3.4" /></svg>
    ),
    vehicles: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
    ),
    pricing: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg>
    ),
    assignments: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
    ),
    support: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
    ),
    finance: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
    ),
    settings: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
    )
  };

  return (
    <div className="portal-shell">
      {mobileNavOpen && (
        <div className="admin-mobile-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}
      <aside className={`sidebar${mobileNavOpen ? ' is-mobile-open' : ''}`}>
          <div className="sidebar-brand">
            <img src="/images/evijay-logo.jpg" alt="eVijay Ads" className="brand-logo-img" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="sidebar-brand-title">eVijay Ads</div>
              <div className="sidebar-brand-sub">
                {isSuperAdminPortal
                  ? 'Super Admin Control'
                  : isStateAdminPortal
                    ? `State Admin${user?.assigned_state ? ` · ${user.assigned_state}` : ''}`
                    : isAreaManagerPortal
                      ? `Area Manager${user?.assigned_zone ? ` · ${user.assigned_zone}` : (user?.assigned_city ? ` · ${user.assigned_city}` : '')}`
                      : user?.assigned_city
                        ? `City Admin · ${user.assigned_city}`
                        : 'City & Ops Admin'}
              </div>
            </div>
            <button
              type="button"
              className="admin-mobile-close-btn"
              aria-label="Close menu"
              onClick={() => setMobileNavOpen(false)}
            >
              ✕
            </button>
          </div>
        <div className="sidebar-nav">
          {navItems.map((item, idx) => {
            const showHeader = Boolean(item.section) && (idx === 0 || navItems[idx - 1].section !== item.section);
            const showDivider = !item.section && idx > 0 && Boolean(navItems[idx - 1].section);
            const currentTab = partnerDetailId ? 'partners' : activeTab;
            return (
              <div key={item.id}>
                {showHeader && <div className="sidebar-section-label">{item.section}</div>}
                {showDivider && <div style={{ height: 1, background: 'rgba(255,255,255,0.1)', margin: '8px 12px' }} />}
                <button
                  type="button"
                  className={`nav-item ${currentTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                    if (partnerDetailId) {
                      onSwitchPortal(basePortalPath);
                    }
                  }}
                >
                  <span style={{ display: 'inline-flex', opacity: currentTab === item.id ? 1 : 0.78 }}>{navIcons[item.id]}</span>
                  <span>{item.label}</span>
                  {((item.id === 'partners' || item.id === 'rides') && pendingPartnerCount > 0) && (
                    <span
                      style={{
                        marginLeft: 'auto',
                        background: '#EF4444',
                        color: '#FFFFFF',
                        borderRadius: 999,
                        padding: '1px 7px',
                        fontSize: 10.5,
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        lineHeight: 1.4
                      }}
                      title={`${pendingPartnerCount} pending approval(s)`}
                    >
                      🔔 {pendingPartnerCount}
                    </span>
                  )}
                  {(item.id === 'campaigns' && pendingBroadcastCount > 0) && (
                    <span
                      style={{
                        marginLeft: 'auto',
                        background: '#EF4444',
                        color: '#FFFFFF',
                        borderRadius: 999,
                        padding: '1px 7px',
                        fontSize: 10.5,
                        fontWeight: 800,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        lineHeight: 1.4
                      }}
                      title={`${pendingBroadcastCount} pending campaign request(s)`}
                    >
                      🔔 {pendingBroadcastCount}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent-coral)', border: '1px solid rgba(255,255,255,0.25)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 11, flexShrink: 0 }}>
              {String(user?.name || 'AD').split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name}</div>
              <div style={{ color: 'var(--secondary-peach)', fontSize: 11 }}>{user?.role_display_name}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-sm" style={{ flex: 1 }} onClick={() => onSwitchPortal('/')}>Home</button>
            <button type="button" className="btn btn-sm btn-danger" style={{ flex: 1 }} onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="admin-mobile-menu-btn"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
            >
              ☰
            </button>
            <strong style={{ fontSize: 16, color: 'var(--text)' }}>
              {partnerDetailId
                ? 'Partner Profile & Support Requests'
                : navItems.find((i) => i.id === activeTab)?.label || 'Admin Dashboard'}
            </strong>
            <span className="admin-topbar-tagline" style={{ fontSize: 12, color: 'var(--text-muted)' }}>Every Ride, A Moving Advertisement.</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', position: 'relative' }}>
            {user?.assigned_state && (
              <span className="badge badge-purple">🏛️ State: {user.assigned_state}</span>
            )}
            {user?.assigned_city && (
              <span className="badge badge-purple">📍 City: {user.assigned_city}</span>
            )}
            {user?.assigned_zone && (
              <span className="badge badge-green">📌 Area: {user.assigned_zone}</span>
            )}
            <span className="badge badge-blue">{user?.role_code}</span>
            <button
              type="button"
              className="btn btn-sm"
              aria-label="Notifications"
              onClick={() => {
                setNotifOpen((o) => !o);
                loadNotifications();
              }}
              style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px' }}
            >
              <span>🔔</span>
              {unreadCount > 0 && (
                <span
                  style={{
                    background: '#DC2626',
                    color: '#FFFFFF',
                    borderRadius: 999,
                    padding: '1px 6px',
                    fontSize: 10.5,
                    fontWeight: 800,
                    lineHeight: 1.3
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 8px)',
                  right: 0,
                  width: 340,
                  maxWidth: '92vw',
                  maxHeight: 420,
                  overflowY: 'auto',
                  background: '#FFFFFF',
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  boxShadow: '0 16px 38px rgba(34, 17, 30, 0.16)',
                  zIndex: 60,
                  padding: 12
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: 13 }}>Notifications ({unreadCount} unread)</strong>
                  {unreadCount > 0 && (
                    <button type="button" className="btn btn-sm" onClick={handleMarkAllRead} style={{ fontSize: 11, padding: '3px 8px' }}>
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '14px 4px', textAlign: 'center' }}>
                    No notifications yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        style={{
                          textAlign: 'left',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: 10,
                          border: `1px solid ${n.is_read ? 'var(--border)' : '#F59E0B'}`,
                          background: n.is_read ? '#FFFFFF' : '#FFFBEB',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <strong style={{ fontSize: 12, color: 'var(--text)', flex: 1 }}>{n.title}</strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                            {!n.is_read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#DC2626', flexShrink: 0 }} />}
                            <span
                              role="button"
                              tabIndex={0}
                              aria-label="Remove notification"
                              onClick={(e) => {
                                e.stopPropagation();
                                apiRequest('ADMIN', `/api/notifications/${n.id}`, { method: 'DELETE' }).catch(() => {});
                                setNotifications((prev) => prev.filter((x) => x.id !== n.id));
                                if (!n.is_read) setUnreadCount((c) => Math.max(0, c - 1));
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.stopPropagation();
                                  apiRequest('ADMIN', `/api/notifications/${n.id}`, { method: 'DELETE' }).catch(() => {});
                                  setNotifications((prev) => prev.filter((x) => x.id !== n.id));
                                  if (!n.is_read) setUnreadCount((c) => Math.max(0, c - 1));
                                }
                              }}
                              style={{
                                border: '1px solid var(--border)',
                                background: '#f8fafc',
                                color: '#64748b',
                                borderRadius: '50%',
                                width: 20,
                                height: 20,
                                fontSize: 10,
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                lineHeight: 1
                              }}
                            >
                              ✕
                            </span>
                          </div>
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.4 }}>{n.message}</div>
                        {n.created_at && (
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 4 }}>{formatDateTime(n.created_at)}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>
        <div className="content-pad">
          {partnerDetailId ? (
            <AdminPartnerDetail
              partnerId={partnerDetailId}
              onBack={() => {
                setActiveTab('partners');
                onSwitchPortal(basePortalPath);
              }}
            />
          ) : (
            <>
              {(activeTab === 'overview' || activeTab === 'city-dashboard') && <AdminOverview onNavigate={setActiveTab} />}
              {activeTab === 'area-manager' && <AdminStaffDirectory key="city-area-managers" roleFilter="AREA_MANAGER" scopedCity={user?.assigned_city || ''} />}
              {activeTab === 'areas' && <CityAreasView city={user?.assigned_city || ''} onNavigate={setActiveTab} />}
              {activeTab === 'rides' && (
                <AdminPartnersVehicles
                  mode="vehicles"
                  onOpenPartner={(id) => onSwitchPortal(`${basePortalPath}/partners/${id}`)}
                />
              )}
              {activeTab === 'service' && <CityServiceView />}
              {activeTab === 'payment' && <AdminFinance />}
              {activeTab === 'reports' && <CityReportsView city={user?.assigned_city || ''} />}
              {activeTab === 'city-setting' && <CitySettingsView user={user} />}
              {activeTab === 'clients' && <AdminClients />}
              {activeTab === 'state-admins' && isSuper && <AdminStaffDirectory key="state-admins" roleFilter="STATE_ADMIN" />}
              {activeTab === 'city-admins' && (isSuper || isStateAdminPortal) && (
                <AdminStaffDirectory key="city-admins" roleFilter="CITY_ADMIN" scopedState={isStateAdminPortal ? (user?.assigned_state || '') : ''} />
              )}
              {activeTab === 'area-admins' && (isSuper || isStateAdminPortal) && (
                <AdminStaffDirectory key="area-admins" roleFilter="AREA_MANAGER" scopedState={isStateAdminPortal ? (user?.assigned_state || '') : ''} />
              )}
              {activeTab === 'campaigns' && <AdminCampaigns />}
              {activeTab === 'partners' && (
                <AdminPartnersVehicles
                  mode="partners"
                  onOpenPartner={(id) => onSwitchPortal(`${basePortalPath}/partners/${id}`)}
                />
              )}
              {activeTab === 'vehicles' && (
                <AdminPartnersVehicles
                  mode="vehicles"
                  onOpenPartner={(id) => onSwitchPortal(`${basePortalPath}/partners/${id}`)}
                />
              )}
              {activeTab === 'pricing' && <AdminPricing />}
              {activeTab === 'assignments' && <AdminAssignments />}
              {activeTab === 'support' && <AdminSupport />}
              {activeTab === 'finance' && <AdminFinance />}
              {activeTab === 'settings' && <AdminSettingsAudit />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
