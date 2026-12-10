import { useState } from 'react';
import { apiRequest, clearStoredSession, getStoredSession, saveStoredSession } from '../../lib/api';
import AdminOverview from './AdminOverview';
import AdminClients from './AdminClients';
import AdminCampaigns from './AdminCampaigns';
import AdminPartnersVehicles from './AdminPartnersVehicles';
import AdminAssignments from './AdminAssignments';
import AdminPricing from './AdminPricing';
import { AdminFinance, AdminSettingsAudit, AdminSupport } from './AdminFinanceSupport';
import ThemeToggle from '../../components/ThemeToggle';

export default function AdminPortal({ onSwitchPortal }) {
  const [session, setSession] = useState(() => getStoredSession('ADMIN'));
  const [activeTab, setActiveTab] = useState('overview');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [twoFaChallenge, setTwoFaChallenge] = useState(null);
  const [twoFaOtp, setTwoFaOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/admin/login', {
        method: 'POST',
        body: { identifier, password },
        skipAuth: true
      });
      if (res.requires_2fa) {
        setTwoFaChallenge(res);
        setTwoFaOtp(res.demo_otp || '');
      } else {
        saveStoredSession('ADMIN', res);
        setSession(res);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify2FA(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest(null, '/api/auth/admin/verify-2fa', {
        method: 'POST',
        body: { challenge_token: twoFaChallenge.challenge_token, otp_code: twoFaOtp },
        skipAuth: true
      });
      saveStoredSession('ADMIN', res);
      setSession(res);
      setTwoFaChallenge(null);
    } catch (err) {
      setError(err.message);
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
  }

  if (!session) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: 'var(--hub-bg)' }}>
        <div className="card" style={{ maxWidth: 440, width: '100%', padding: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
            <span className="badge badge-blue">Admin Web Dashboard</span>
            <button type="button" className="btn btn-sm" onClick={() => onSwitchPortal('/')}>Home</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 4px' }}>
            <img src="/images/evijay-logo.jpg" alt="eVijay Ads" className="brand-logo-img" style={{ width: 38, height: 38 }} />
            <h2 style={{ margin: 0, color: 'var(--text-strong)' }}>eVijay Ads Admin Login</h2>
          </div>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--text-muted)' }}>Super Admin, Operations, Finance & Support Staff access</p>

          {error && <div className="alert-banner alert-error">{error}</div>}

          {!twoFaChallenge ? (
            <form autoComplete="off" onSubmit={handleLogin}>
              <div className="field">
                <label>Email or Mobile</label>
                <input
                  className="input"
                  name="admin-portal-id"
                  autoComplete="off"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                  required
                  placeholder="Enter admin email or mobile"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Password</label>
                <input
                  className="input"
                  name="admin-portal-pw"
                  type="password"
                  autoComplete="new-password"
                  readOnly
                  onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
                  required
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In to Admin Portal'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerify2FA}>
              <div className="alert-banner alert-info">
                2FA OTP required. {twoFaChallenge.demo_otp ? `Demo OTP: ${twoFaChallenge.demo_otp}` : ''}
              </div>
              <div className="field">
                <label>6-Digit Verification Code</label>
                <input className="input" required value={twoFaOtp} onChange={(e) => setTwoFaOtp(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Verify 2FA & Enter</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const user = session.user;
  const perms = new Set(user?.permissions || []);
  const isSuper = user?.role_code === 'SUPER_ADMIN';
  const can = (p) => isSuper || perms.has(p);

  const navItems = [
    { id: 'overview', section: 'Core Operations', label: 'Overview & Alerts', show: can('admin:overview') },
    { id: 'clients', section: 'Core Operations', label: 'Clients & Users', show: can('clients:read') },
    { id: 'campaigns', section: 'Core Operations', label: 'Campaigns & Creatives', show: can('campaigns:read') },
    { id: 'partners', section: 'Fleet, Pricing & Ads', label: 'Partners & Onboarding', show: can('partners:read') },
    { id: 'vehicles', section: 'Fleet, Pricing & Ads', label: 'Fleet & GPS Map', show: can('vehicles:read') },
    { id: 'pricing', section: 'Fleet, Pricing & Ads', label: 'City Pricing & Spaces', show: can('campaigns:read') },
    { id: 'assignments', section: 'Fleet, Pricing & Ads', label: 'Ad Assignments', show: can('assignments:read') },
    { id: 'support', section: 'Finance & Admin', label: 'Support & Ad Requests', show: can('support:read') },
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
              <div className="sidebar-brand-sub">Admin Operations</div>
            </div>
          </div>
        <div className="sidebar-nav">
          {navItems.map((item, idx) => {
            const showHeader = idx === 0 || navItems[idx - 1].section !== item.section;
            return (
              <div key={item.id}>
                {showHeader && <div className="sidebar-section-label">{item.section}</div>}
                <button
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(item.id)}
                >
                  <span style={{ display: 'inline-flex', opacity: activeTab === item.id ? 1 : 0.78 }}>{navIcons[item.id]}</span>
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
            <strong style={{ fontSize: 16, color: 'var(--text)' }}>{navItems.find((i) => i.id === activeTab)?.label || 'Admin Dashboard'}</strong>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Every Ride, A Moving Advertisement.</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <ThemeToggle />
            <span className="badge badge-blue">{user?.role_code}</span>
          </div>
        </header>
        <div className="content-pad">
          {activeTab === 'overview' && <AdminOverview onNavigate={setActiveTab} />}
          {activeTab === 'clients' && <AdminClients />}
          {activeTab === 'campaigns' && <AdminCampaigns />}
          {activeTab === 'partners' && <AdminPartnersVehicles mode="partners" />}
          {activeTab === 'vehicles' && <AdminPartnersVehicles mode="vehicles" />}
          {activeTab === 'pricing' && <AdminPricing />}
          {activeTab === 'assignments' && <AdminAssignments />}
          {activeTab === 'support' && <AdminSupport />}
          {activeTab === 'finance' && <AdminFinance />}
          {activeTab === 'settings' && <AdminSettingsAudit />}
        </div>
      </main>
    </div>
  );
}
