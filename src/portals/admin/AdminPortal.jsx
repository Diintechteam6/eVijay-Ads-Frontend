import { useEffect, useState } from 'react';
import { apiRequest, clearStoredSession, getStoredSession } from '../../lib/api';
import AdminOverview from './AdminOverview';
import AdminClients from './AdminClients';
import AdminCampaigns from './AdminCampaigns';
import AdminPartnersVehicles from './AdminPartnersVehicles';
import AdminPartnerDetail from './AdminPartnerDetail';
import AdminAssignments from './AdminAssignments';
import AdminPricing from './AdminPricing';
import { AdminFinance, AdminSettingsAudit, AdminSupport } from './AdminFinanceSupport';

export default function AdminPortal({ onSwitchPortal, portalMode = 'admin', partnerDetailId = null }) {
  const [session, setSession] = useState(() => getStoredSession('ADMIN'));
  const [activeTab, setActiveTab] = useState('overview');

  const isSuperAdminPortal = portalMode === 'superadmin';
  const isAreaManagerPortal = portalMode === 'areamanager';
  const basePortalPath = isSuperAdminPortal ? '/superAdmin' : (isAreaManagerPortal ? '/areaManager' : '/admin');
  const loginPortalPath = isSuperAdminPortal ? '/superAdmin/login' : (isAreaManagerPortal ? '/areaManager/login' : '/admin/login');
  const sessionMatchesPortal = Boolean(
    session?.access_token &&
    session?.user && (
      isSuperAdminPortal
        ? session.user.role_code === 'SUPER_ADMIN'
        : isAreaManagerPortal
          ? session.user.role_code === 'AREA_MANAGER'
          : (session.user.role_code !== 'SUPER_ADMIN' && session.user.role_code !== 'AREA_MANAGER')
    )
  );

  useEffect(() => {
    if (!sessionMatchesPortal) {
      onSwitchPortal(loginPortalPath);
    }
  }, [sessionMatchesPortal, loginPortalPath, onSwitchPortal]);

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

  const navItems = [
    { id: 'overview', section: 'Core Operations', label: 'Overview', show: can('admin:overview') },
    { id: 'clients', section: 'Core Operations', label: 'Clients', show: can('clients:read') },
    { id: 'campaigns', section: 'Core Operations', label: 'Campaigns', show: can('campaigns:read') },
    { id: 'partners', section: '', label: 'Partner', show: can('partners:read') },
    { id: 'vehicles', section: '', label: 'GPS Map', show: can('vehicles:read') },
    { id: 'pricing', section: '', label: 'City Pricing', show: can('campaigns:read') },
    { id: 'assignments', section: '', label: 'Ad Assignments', show: can('assignments:read') },
    { id: 'support', section: 'Finance & Admin', label: 'Support', show: can('support:read') },
    { id: 'finance', section: 'Finance & Admin', label: 'Earnings & Billing', show: can('finance:read') },
    { id: 'settings', section: 'Finance & Admin', label: 'Staff, Settings & Audit', show: isSuper }
  ].filter((n) => n.show);

  const navIcons = {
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
      <aside className="sidebar">
          <div className="sidebar-brand">
            <img src="/images/evijay-logo.jpg" alt="eVijay Ads" className="brand-logo-img" />
            <div>
              <div className="sidebar-brand-title">eVijay Ads</div>
              <div className="sidebar-brand-sub">
                {isSuperAdminPortal
                  ? 'Super Admin Control'
                  : isAreaManagerPortal
                    ? `Area Manager${user?.assigned_city ? ` · ${user.assigned_city}` : ''}`
                    : user?.assigned_city
                      ? `City Admin · ${user.assigned_city}`
                      : 'City & Ops Admin'}
              </div>
            </div>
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
                    if (partnerDetailId) {
                      onSwitchPortal(basePortalPath);
                    }
                  }}
                >
                  <span style={{ display: 'inline-flex', opacity: currentTab === item.id ? 1 : 0.78 }}>{navIcons[item.id]}</span>
                  <span>{item.label}</span>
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
            <strong style={{ fontSize: 16, color: 'var(--text)' }}>
              {partnerDetailId
                ? 'Partner Profile & Support Requests'
                : navItems.find((i) => i.id === activeTab)?.label || 'Admin Dashboard'}
            </strong>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Every Ride, A Moving Advertisement.</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {user?.assigned_city && (
              <span className="badge badge-purple">📍 City: {user.assigned_city}{user?.assigned_zone ? ` (${user.assigned_zone})` : ''}</span>
            )}
            <span className="badge badge-blue">{user?.role_code}</span>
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
              {activeTab === 'overview' && <AdminOverview onNavigate={setActiveTab} />}
              {activeTab === 'clients' && <AdminClients />}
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
