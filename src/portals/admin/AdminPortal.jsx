import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, clearStoredSession, compressImageToDataUrl, formatDateTime, getStoredSession, saveStoredSession } from '../../lib/api';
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
  const [profileEditing, setProfileEditing] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', email: '', mobile: '', password: '', avatar_url: '' });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileErr, setProfileErr] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const basePortalPath = isSuperAdminPortal
    ? '/superAdmin'
    : (isStateAdminPortal ? '/stateAdmin' : (isAreaManagerPortal ? '/areaManager' : '/admin'));
  const loginPortalPath = isSuperAdminPortal
    ? '/superAdmin/login'
    : (isStateAdminPortal ? '/stateAdmin/login' : (isAreaManagerPortal ? '/areaManager/login' : '/admin/login'));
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

  function startProfileEdit() {
    const cleanName = String(user?.name || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    setProfileForm({
      name: cleanName,
      email: user?.email || '',
      mobile: user?.mobile || '',
      password: '',
      avatar_url: user?.avatar_url || ''
    });
    setProfileErr('');
    setProfileMsg('');
    setProfileEditing(true);
  }

  async function handleSaveOwnProfile(e) {
    e.preventDefault();
    setProfileBusy(true);
    setProfileErr('');
    setProfileMsg('');
    try {
      const payload = {
        name: profileForm.name,
        email: profileForm.email,
        mobile: profileForm.mobile,
        avatar_url: profileForm.avatar_url || null
      };
      if (profileForm.password.trim()) {
        payload.password = profileForm.password.trim();
      }
      const res = await apiRequest('ADMIN', '/api/admin/profile', {
        method: 'PATCH',
        body: payload
      });
      const updatedSession = { ...(session || {}), user: res.user };
      saveStoredSession('ADMIN', updatedSession);
      setSession(updatedSession);
      setProfileEditing(false);
      setProfileMsg('Profile updated successfully!');
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setProfileBusy(false);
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
        { id: 'city-dashboard', section: 'City Operations', label: 'Dashboard', show: true },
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
          { id: 'overview', section: 'State Operations', label: 'Dashboard', show: true },
          { id: 'city-admins', section: 'State Operations', label: 'City Admins', show: true },
          { id: 'area-admins', section: 'State Operations', label: 'Area Managers', show: true },
          { id: 'clients', section: 'State Operations', label: 'Clients', show: true },
          { id: 'partners', section: 'State Operations', label: 'Partners', show: true },
          { id: 'campaigns', section: 'State Operations', label: 'Campaigns', show: true },
          { id: 'vehicles', section: '', label: 'GPS Map', show: true },
          { id: 'pricing', section: '', label: 'City Pricing', show: true },
          { id: 'assignments', section: '', label: 'Ad Assignments', show: true },
          { id: 'support', section: 'Finance & Support', label: 'Support', show: true },
          { id: 'finance', section: 'Finance & Support', label: 'Billing', show: true }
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
          { id: 'finance', section: 'Finance & Admin', label: 'Billing', show: can('finance:read') },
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
          {(() => {
            const cleanUserName = String(user?.name || 'Admin').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
            const userInitials = cleanUserName.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'AD';
            return (
              <div
                role="button"
                tabIndex={0}
                onClick={() => { setActiveTab('my-profile'); setMobileNavOpen(false); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { setActiveTab('my-profile'); setMobileNavOpen(false); } }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 10,
                  cursor: 'pointer',
                  padding: '9px 10px',
                  borderRadius: 12,
                  border: activeTab === 'my-profile' ? '1px solid rgba(245, 162, 143, 0.55)' : '1px solid rgba(255,255,255,0.12)',
                  background: activeTab === 'my-profile' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)',
                  transition: 'background 0.15s ease, border-color 0.15s ease'
                }}
                title="View Profile"
              >
                <div style={{ width: 34, height: 34, borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(135deg, #E66E51 0%, #D95338 100%)', border: '1.5px solid rgba(255,255,255,0.35)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, flexShrink: 0, boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                  {user?.avatar_url ? (
                    <img src={apiUrl(user.avatar_url)} alt={cleanUserName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : userInitials}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.2 }}>{cleanUserName}</div>
                  <div style={{ color: 'var(--secondary-peach)', fontSize: 11, marginTop: 2 }}>{user?.role_display_name}</div>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16, fontWeight: 700, lineHeight: 1, flexShrink: 0 }}>›</span>
              </div>
            );
          })()}
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '8px 12px',
              borderRadius: 10,
              border: '1px solid rgba(248, 113, 113, 0.4)',
              background: 'rgba(239, 68, 68, 0.18)',
              color: '#FEE2E2',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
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
                : activeTab === 'my-profile'
                  ? 'My Profile'
                  : navItems.find((i) => i.id === activeTab)?.label || 'Admin Dashboard'}
            </strong>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', position: 'relative' }}>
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
              {activeTab === 'my-profile' && (() => {
                const cleanUserName = String(user?.name || 'Admin').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
                const userInitials = cleanUserName.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'AD';
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%' }}>
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #3D1D35 0%, #542B4B 60%, #6E3963 100%)',
                        borderRadius: 18,
                        padding: '22px 24px',
                        color: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 14,
                        boxShadow: '0 10px 26px rgba(61, 29, 53, 0.16)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div
                          style={{
                            width: 60,
                            height: 60,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: 'linear-gradient(135deg, #E66E51 0%, #D95338 100%)',
                            border: '2.5px solid rgba(255,255,255,0.45)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: 20,
                            flexShrink: 0,
                            boxShadow: '0 4px 14px rgba(0,0,0,0.22)'
                          }}
                        >
                          {(profileEditing ? profileForm.avatar_url : user?.avatar_url) ? (
                            <img
                              src={apiUrl(profileEditing ? profileForm.avatar_url : user.avatar_url)}
                              alt={cleanUserName}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : userInitials}
                        </div>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#FFFFFF' }}>{cleanUserName}</h2>
                            <span style={{ background: 'rgba(245, 162, 143, 0.22)', border: '1px solid rgba(245, 162, 143, 0.45)', color: '#F5A28F', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 700 }}>
                              {user?.role_display_name || user?.role_code}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, color: '#E0D3DD', marginTop: 4 }}>
                            {user?.email || '—'} · {user?.mobile || '—'}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {!profileEditing ? (
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: '#E66E51', borderColor: '#E66E51', color: '#FFFFFF', fontWeight: 700 }}
                            onClick={startProfileEdit}
                          >
                            ✏️ Edit Profile
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.3)', color: '#FFFFFF' }}
                            onClick={() => { setProfileEditing(false); setProfileErr(''); }}
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ background: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.28)', color: '#FFFFFF', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                          onClick={() => setActiveTab(isCityAdminPortal ? 'city-dashboard' : 'overview')}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <line x1="19" y1="12" x2="5" y2="12" />
                            <polyline points="12 19 5 12 12 5" />
                          </svg>
                          <span>Back</span>
                        </button>
                      </div>
                    </div>

                    {profileErr && <div className="alert-banner alert-error">{profileErr}</div>}
                    {profileMsg && <div className="alert-banner alert-success">{profileMsg}</div>}

                    <div className="grid-2" style={{ gap: 16, alignItems: 'start' }}>
                      <div className="card" style={{ marginBottom: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                          <div>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--text-strong)' }}>Personal Details</h3>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Update your name, contact info, or password</div>
                          </div>
                          {!profileEditing && (
                            <button type="button" className="btn btn-sm" onClick={startProfileEdit}>✏️ Edit</button>
                          )}
                        </div>

                        {profileEditing ? (
                          <form onSubmit={handleSaveOwnProfile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div className="field" style={{ marginBottom: 0 }}>
                              <label>Profile Photo</label>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                                <div style={{ width: 48, height: 48, borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(135deg, #E66E51 0%, #D95338 100%)', border: '2px solid var(--border)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, flexShrink: 0 }}>
                                  {profileForm.avatar_url ? (
                                    <img src={apiUrl(profileForm.avatar_url)} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  ) : userInitials}
                                </div>
                                <input
                                  className="input"
                                  style={{ flex: 1, minWidth: 180 }}
                                  type="file"
                                  accept="image/*"
                                  onChange={async (e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    try {
                                      const dataUrl = await compressImageToDataUrl(file, 400, 0.85);
                                      setProfileForm((prev) => ({ ...prev, avatar_url: dataUrl }));
                                    } catch {
                                      setProfileErr('Failed to read selected photo');
                                    }
                                  }}
                                />
                                {profileForm.avatar_url && (
                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    onClick={() => setProfileForm((prev) => ({ ...prev, avatar_url: '' }))}
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="field" style={{ marginBottom: 0 }}>
                              <label>Full Name *</label>
                              <input
                                className="input"
                                required
                                value={profileForm.name}
                                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                                placeholder="Enter full name"
                              />
                            </div>
                            <div className="field" style={{ marginBottom: 0 }}>
                              <label>Email Address</label>
                              <input
                                className="input"
                                type="email"
                                value={profileForm.email}
                                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                                placeholder="admin@evijayads.in"
                              />
                            </div>
                            <div className="field" style={{ marginBottom: 0 }}>
                              <label>Mobile Number</label>
                              <input
                                className="input"
                                type="tel"
                                value={profileForm.mobile}
                                onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                                placeholder="98XXXXXXXX"
                              />
                            </div>
                            <div className="field" style={{ marginBottom: 0 }}>
                              <label>New Password (Optional)</label>
                              <input
                                className="input"
                                type="password"
                                minLength={6}
                                value={profileForm.password}
                                onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                                placeholder="Leave blank to keep current password"
                              />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                              <button type="button" className="btn" onClick={() => { setProfileEditing(false); setProfileErr(''); }}>Cancel</button>
                              <button type="submit" className="btn btn-primary" disabled={profileBusy}>
                                {profileBusy ? 'Saving...' : 'Save Changes'}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Full Name</div>
                              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-strong)', marginTop: 3 }}>{cleanUserName}</div>
                            </div>
                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Email Address</div>
                              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 3 }}>{user?.email || '—'}</div>
                            </div>
                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mobile Number</div>
                              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 3 }}>{user?.mobile || '—'}</div>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="card" style={{ marginBottom: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 8, flexWrap: 'wrap' }}>
                          <div>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--text-strong)' }}>Role & Assigned Jurisdiction</h3>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Managed by Super Admin (read-only)</div>
                          </div>
                          <span className="badge badge-gray">🔒 Locked</span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Role</div>
                              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-strong)', marginTop: 3 }}>{user?.role_display_name || user?.role_code}</div>
                            </div>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>🔒</span>
                          </div>
                          {user?.assigned_state && (
                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned State</div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 3 }}>{user.assigned_state}</div>
                              </div>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>🔒</span>
                            </div>
                          )}
                          {user?.assigned_city && (
                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned City</div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 3 }}>{user.assigned_city}</div>
                              </div>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>🔒</span>
                            </div>
                          )}
                          {user?.assigned_zone && (
                            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned Area</div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 3 }}>{user.assigned_zone}</div>
                              </div>
                              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>🔒</span>
                            </div>
                          )}
                          <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Account Status</div>
                              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--success)', marginTop: 3 }}>{user?.status || 'ACTIVE'}</div>
                            </div>
                            <span className="badge badge-green">Verified</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
