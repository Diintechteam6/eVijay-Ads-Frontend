import { useEffect, useState } from 'react';
import AdminPortal from './portals/admin/AdminPortal';
import ClientPortal from './portals/client/ClientPortal';
import PartnerPortal from './portals/partner/PartnerPortal';
import ThemeToggle from './components/ThemeToggle';

function normalizePath(pathname) {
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
    const target = normalizePath(path);
    if (window.location.pathname !== target) {
      window.history.pushState({}, '', target);
    }
    setRoute(target);
  }

  if (route === '/admin') return <AdminPortal onSwitchPortal={navigate} />;
  if (route === '/client') return <ClientPortal onSwitchPortal={navigate} />;
  if (route === '/partner') return <PartnerPortal onSwitchPortal={navigate} />;

  return (
    <div className="portal-hub-wrap">
      <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <ThemeToggle />
        </div>
        <div style={{ textAlign: 'center', marginBottom: 34 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <div className="sidebar-logo-mark" style={{ width: 42, height: 42, fontSize: 'var(--fs-lg)' }}>eV</div>
            <span className="badge badge-blue" style={{ fontSize: 'var(--fs-sm)', padding: '6px 14px' }}>
              Vehicle Advertising • Driver Wallet • Google Maps Live Tracking
            </span>
          </div>
          <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(28px, 4.5vw, 46px)', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text)' }}>
            eVijay Ads Platform
          </h1>
          <p style={{ margin: 0, fontSize: 'var(--fs-lg)', color: 'var(--text-muted)' }}>
            Every Ride, A Moving Advertisement. Choose your workspace below.
          </p>
        </div>

        <div className="grid-3" style={{ gap: 20 }}>
          <div className="portal-hub-card" style={{ borderTop: '4px solid var(--primary)' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className="badge badge-blue">Operations & Control</span>
                <span className="stat-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></svg>
                </span>
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 'var(--fs-2xl)', color: 'var(--text)' }}>Admin Web Dashboard</h2>
              <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Manage E-Rickshaw & Taxi/Cab spaces, city-wise pricing, one-shop-per-vehicle bookings, Google Maps live tracking, driver withdrawals & billing.
              </p>
              <ul style={{ margin: '0 0 18px', paddingLeft: 18, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', lineHeight: 1.8 }}>
                <li>City-wise E-Rickshaw & Cab ad space pricing</li>
                <li>Google Maps live fleet tracking & Socket.IO sync</li>
                <li>Withdrawal approvals, invoices & audit trail</li>
              </ul>
            </div>
            <button type="button" className="btn btn-primary" style={{ width: '100%', padding: 11 }} onClick={() => navigate('/admin')}>
              Open Admin Dashboard →
            </button>
          </div>

          <div className="portal-hub-card" style={{ borderTop: '4px solid #10b981' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className="badge badge-green">Multi-Tenant Isolated</span>
                <span className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                </span>
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 'var(--fs-2xl)', color: 'var(--text)' }}>Client / Advertiser Portal</h2>
              <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Isolated advertiser workspace to monitor active campaigns, filter vehicles on Google Maps by city, track route history & download invoices.
              </p>
              <ul style={{ margin: '0 0 18px', paddingLeft: 18, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', lineHeight: 1.8 }}>
                <li>Real-time Google Map filtered by city & campaign</li>
                <li>Multi-space campaign breakdown & vehicle logs</li>
                <li>CSV exports, GST invoices & receipts</li>
              </ul>
            </div>
            <button type="button" className="btn btn-success" style={{ width: '100%', padding: 11 }} onClick={() => navigate('/client')}>
              Open Client Portal →
            </button>
          </div>

          <div className="portal-hub-card" style={{ borderTop: '4px solid #ef4444' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className="badge badge-red">Driver & Owner App</span>
                <span className="stat-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                </span>
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 'var(--fs-2xl)', color: 'var(--text)' }}>Partner Mobile App</h2>
              <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text-muted)', margin: '0 0 14px' }}>
                Responsive mobile & tablet driver app with active campaign spotlight, ad-wise earnings wallet, bank/UPI withdrawals & live GPS upload.
              </p>
              <ul style={{ margin: '0 0 18px', paddingLeft: 18, fontSize: 'var(--fs-sm)', color: 'var(--text-muted)', lineHeight: 1.8 }}>
                <li>Available vs future earnings wallet breakdown</li>
                <li>Instant bank/UPI withdrawal request & tracking</li>
                <li>Consent-gated live mobile GPS tracking</li>
              </ul>
            </div>
            <button type="button" className="btn btn-danger" style={{ width: '100%', padding: 11 }} onClick={() => navigate('/partner')}>
              Open Partner App →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
