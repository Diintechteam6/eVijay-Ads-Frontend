import { useCallback, useEffect, useState } from 'react';
import { apiRequest, clearStoredSession, compressImageToDataUrl, formatCurrency, formatDateTime, getStoredSession } from '../lib/api';
import { createPortalSocket } from '../lib/socket';
import PasswordInput from '../components/PasswordInput';
import { E_RICKSHAW_PARTS_CATALOG, PARTS_CATEGORIES } from '../lib/partsCatalog';
import { INDIA_STATES, getCitiesForState, getStateForCity } from '../lib/indiaLocations';

const PARTS_USER_KEY = 'evijay_parts_user';
const PART_CATEGORIES = PARTS_CATEGORIES;

const CATEGORY_IMAGE_MAP = {
  'Body & Exterior Parts': '/images/parts/body-canopy.jpg',
  'Motor & Drivetrain Parts': '/images/parts/motor-controller.jpg',
  'Battery & Electrical Parts': '/images/parts/battery.jpg',
  'Steering & Front Suspension': '/images/parts/brake-suspension.jpg',
  'Tyres & Wheels': '/images/parts/tyre-tube.jpg',
  'Braking System': '/images/parts/brake-suspension.jpg',
  'Rear Suspension': '/images/parts/brake-suspension.jpg',
  'Driver Control Parts': '/images/parts/lights-wiring.jpg',
  'Nuts, Bolts & Fittings': '/images/parts/other-parts.jpg',
  'Passenger Accessories': '/images/parts/body-canopy.jpg',
  'Other Accessories': '/images/parts/other-parts.jpg',
  Battery: '/images/parts/battery.jpg',
  'Motor & Controller': '/images/parts/motor-controller.jpg',
  'Tyre & Tube': '/images/parts/tyre-tube.jpg',
  Charger: '/images/parts/charger.jpg',
  'Body & Canopy': '/images/parts/body-canopy.jpg',
  'Lights & Wiring': '/images/parts/lights-wiring.jpg',
  'Brake & Suspension': '/images/parts/brake-suspension.jpg',
  Other: '/images/parts/other-parts.jpg'
};

function getSavedPartsUser() {
  try {
    const raw = localStorage.getItem(PARTS_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function PartsApp({ onNavigate }) {
  const partnerSessionUser = getStoredSession('PARTNER')?.user || null;
  const [rawPartsUser, setRawPartsUser] = useState(() => getSavedPartsUser());
  const partnerStoreUser = (partnerSessionUser && ['MANUFACTURER', 'SELLER'].includes(partnerSessionUser.partner_type))
    ? {
        id: partnerSessionUser.id,
        name: partnerSessionUser.name || 'Manufacturer',
        shop_name: partnerSessionUser.name || 'Manufacturer',
        mobile: partnerSessionUser.mobile || partnerSessionUser.email || '9800000000',
        city: partnerSessionUser.city || 'Lucknow',
        area: partnerSessionUser.operating_zone || '',
        role: 'SELLER',
        partner_type: partnerSessionUser.partner_type,
        from_partner_session: true
      }
    : null;
  const user = rawPartsUser || partnerStoreUser;
  const [showSellerAuth, setShowSellerAuth] = useState(() => (
    typeof window !== 'undefined' && (window.location.pathname.includes('/store/seller') || window.location.pathname.includes('/parts/seller'))
  ));
  const [authMode, setAuthMode] = useState('login'); // login | register
  const [authForm, setAuthForm] = useState({ name: '', mobile: '', password: '', shop_name: '', city: 'Muzaffarpur', area: '' });
  const [authErr, setAuthErr] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(
    getSavedPartsUser()?.access_token
    || getStoredSession('PARTNER')?.access_token
    || getStoredSession('ADMIN')?.access_token
    || getStoredSession('CLIENT')?.access_token
  ));
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [sellerTab, setSellerTab] = useState(() => {
    if (typeof window === 'undefined') return 'dashboard';
    const p = window.location.pathname.toLowerCase();
    if (p.includes('/store/sell') || p.includes('/parts/sell')) return 'post';
    if (p.includes('/store/market') || p.includes('/parts/market')) return 'market';
    if (p.includes('/store/services') || p.includes('/parts/services')) return 'services';
    if (p.includes('/store/my') || p.includes('/parts/my')) return 'my';
    if (p.includes('/store/profile')) return 'profile';
    return 'dashboard';
  }); // dashboard | my | post | market | services | profile
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [serviceRequests, setServiceRequests] = useState([]);
  const [postForm, setPostForm] = useState({
    title: '',
    category: PART_CATEGORIES[0],
    condition: 'NEW',
    price: '',
    city: 'Muzaffarpur',
    area: '',
    description: '',
    photo_url: ''
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const userRole = user?.role;
  const userCity = user?.city || '';
  const userArea = user?.area || '';
  const partsAccessToken =
    user?.access_token
    || getStoredSession('PARTNER')?.access_token
    || getStoredSession('ADMIN')?.access_token
    || getStoredSession('CLIENT')?.access_token
    || '';

  const getPartsAuthHeaders = useCallback(
    () => (partsAccessToken ? { Authorization: `Bearer ${partsAccessToken}` } : {}),
    [partsAccessToken]
  );

  useEffect(() => {
    if (!partsAccessToken && !showSellerAuth) {
      if (onNavigate) onNavigate('/partner/login');
      else if (typeof window !== 'undefined') window.location.replace('/partner/login');
    }
  }, [partsAccessToken, showSellerAuth, onNavigate]);

  async function loadListings() {
    if (!partsAccessToken) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (userRole === 'SELLER') qs.set('include_sold', '1');
      const res = await apiRequest(null, `/api/parts/listings?${qs.toString()}`, {
        skipAuth: true,
        headers: getPartsAuthHeaders()
      });
      setListings(res.listings || []);
    } catch (e) {
      if (e?.status === 401 && !showSellerAuth) {
        if (onNavigate) onNavigate('/partner/login');
        else if (typeof window !== 'undefined') window.location.replace('/partner/login');
        return;
      }
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!partsAccessToken) return;
    let active = true;
    const qs = new URLSearchParams();
    if (userRole === 'SELLER') qs.set('include_sold', '1');
    apiRequest(null, `/api/parts/listings?${qs.toString()}`, {
      skipAuth: true,
      headers: getPartsAuthHeaders()
    })
      .then((res) => {
        if (active) setListings(res.listings || []);
      })
      .catch((e) => {
        if (!active) return;
        if (e?.status === 401 && !showSellerAuth) {
          if (onNavigate) onNavigate('/partner/login');
          else if (typeof window !== 'undefined') window.location.replace('/partner/login');
          return;
        }
        setErr(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [userRole, partsAccessToken, getPartsAuthHeaders]);

  const loadServiceRequests = useCallback(async () => {
    if (userRole !== 'SELLER' || !userCity || !partsAccessToken) return;
    try {
      const qs = new URLSearchParams({ city: userCity });
      if (userArea) qs.set('area', userArea);
      const res = await apiRequest(null, `/api/parts/service-requests?${qs.toString()}`, {
        skipAuth: true,
        headers: getPartsAuthHeaders()
      });
      setServiceRequests(res.service_requests || []);
    } catch {
      // ignore background fetch error
    }
  }, [userRole, userCity, userArea, partsAccessToken, getPartsAuthHeaders]);

  useEffect(() => {
    if (userRole !== 'SELLER' || !userCity || !partsAccessToken) return;
    let active = true;
    const fetchReqs = () => {
      const qs = new URLSearchParams({ city: userCity });
      if (userArea) qs.set('area', userArea);
      apiRequest(null, `/api/parts/service-requests?${qs.toString()}`, {
        skipAuth: true,
        headers: getPartsAuthHeaders()
      })
        .then((res) => {
          if (active) setServiceRequests(res.service_requests || []);
        })
        .catch(() => {});
    };
    fetchReqs();
    const socket = createPortalSocket('PARTS');
    if (!socket) return () => { active = false; };
    socket.on('parts:service_request', fetchReqs);
    return () => {
      active = false;
      socket.off('parts:service_request', fetchReqs);
      socket.disconnect();
    };
  }, [userRole, userCity, userArea, partsAccessToken, getPartsAuthHeaders]);

  async function handleUpdateServiceRequest(reqItem, nextStatus) {
    setErr('');
    setMsg('');
    try {
      await apiRequest(null, `/api/parts/service-requests/${reqItem.id}`, {
        method: 'PATCH',
        skipAuth: true,
        headers: getPartsAuthHeaders(),
        body: {
          status: nextStatus,
          provider_name: user?.name || '',
          provider_shop: user?.shop_name || '',
          provider_mobile: user?.mobile || ''
        }
      });
      setMsg(nextStatus === 'IN_PROGRESS' ? `Accepted ${reqItem.ticket_code}. Partner notified!` : `Marked ${reqItem.ticket_code} as completed.`);
      loadServiceRequests();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  function switchSellerTab(nextTab) {
    setSellerTab(nextTab);
    const slug = nextTab === 'post' ? 'sell' : nextTab;
    const nextPath = slug === 'dashboard' ? '/store' : `/store/${slug}`;
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }

  function saveUser(u) {
    setRawPartsUser(u);
    try {
      if (u) localStorage.setItem(PARTS_USER_KEY, JSON.stringify(u));
      else localStorage.removeItem(PARTS_USER_KEY);
    } catch {
      // ignore
    }
  }

  async function handleStoreLogout() {
    const hadPartnerSession = Boolean(user?.from_partner_session || getStoredSession('PARTNER'));
    if (hadPartnerSession) {
      try { await apiRequest('PARTNER', '/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
      clearStoredSession('PARTNER');
    }
    saveUser(null);
    if (hadPartnerSession) {
      if (onNavigate) onNavigate('/partner/login');
      else if (typeof window !== 'undefined') window.location.replace('/partner/login');
    } else {
      setShowSellerAuth(true);
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthErr('');
    setAuthBusy(true);
    try {
      const endpoint = authMode === 'register' ? '/api/parts/auth/register' : '/api/parts/auth/login';
      const res = await apiRequest(null, endpoint, {
        method: 'POST',
        skipAuth: true,
        body: { ...authForm, role: 'SELLER' }
      });
      saveUser(res.user ? { ...res.user, access_token: res.access_token || '' } : null);
      setPostForm((p) => ({ ...p, city: res.user?.city || 'Muzaffarpur' }));
      setAuthForm({ name: '', mobile: '', password: '', shop_name: '', city: 'Muzaffarpur' });
    } catch (e2) {
      if (e2?.status === 409 || String(e2?.message || '').toLowerCase().includes('already exists')) {
        setAuthMode('login');
      }
      setAuthErr(e2.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handlePostPart(e) {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      await apiRequest(null, '/api/parts/listings', {
        method: 'POST',
        skipAuth: true,
        headers: getPartsAuthHeaders(),
        body: {
          ...postForm,
          price: Number(postForm.price),
          seller_name: user.name,
          seller_shop: user.shop_name || user.name,
          seller_mobile: user.mobile
        }
      });
      setMsg('E-Rickshaw part listed successfully!');
      setPostForm({
        title: '',
        category: 'Battery',
        condition: 'NEW',
        price: '',
        city: user.city || 'Muzaffarpur',
        area: '',
        description: '',
        photo_url: ''
      });
      setSellerTab('my');
      loadListings();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStatus(item) {
    const nextStatus = item.status === 'ACTIVE' ? 'SOLD' : 'ACTIVE';
    try {
      await apiRequest(null, `/api/parts/listings/${item.id}/status`, {
        method: 'PATCH',
        skipAuth: true,
        headers: getPartsAuthHeaders(),
        body: { status: nextStatus }
      });
      loadListings();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleDelete(item) {
    try {
      await apiRequest(null, `/api/parts/listings/${item.id}`, {
        method: 'DELETE',
        skipAuth: true,
        headers: getPartsAuthHeaders()
      });
      setMsg(`Removed ${item.title}.`);
      loadListings();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  const filtered = listings.filter((item) => {
    if (catFilter && item.category !== catFilter) return false;
    if (stateFilter && getStateForCity(item.city).toLowerCase() !== stateFilter.toLowerCase()) return false;
    if (cityFilter && String(item.city || '').toLowerCase() !== cityFilter.toLowerCase()) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${item.title} ${item.category} ${item.city} ${item.seller_shop || ''} ${item.seller_name}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const myListings = user ? listings.filter((l) => l.seller_mobile === user.mobile) : [];
  const activeMarketplace = filtered.filter((l) => l.status === 'ACTIVE');
  const listingCities = Array.from(new Set(listings.map((l) => l.city).filter(Boolean)));
  const cities = stateFilter
    ? Array.from(new Set([
        ...getCitiesForState(stateFilter),
        ...listingCities.filter((c) => getStateForCity(c).toLowerCase() === stateFilter.toLowerCase())
      ])).sort()
    : [];

  const sellerInitials = user
    ? String(user.shop_name || user.name || 'S')
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'SP';
  const openServiceCount = serviceRequests.filter((r) => r.status === 'OPEN').length;
  const sellerTabTitles = {
    dashboard: 'Dashboard',
    my: 'My Parts',
    post: 'Sell New Part',
    market: 'All Parts Marketplace',
    services: 'Service Needs',
    profile: 'Seller Profile'
  };

  function renderSellerSidebarContent(isMobileDrawer = false) {
    if (!user || user.role !== 'SELLER') return null;
    const go = (tabKey) => {
      if (tabKey === 'services') loadServiceRequests();
      switchSellerTab(tabKey);
      if (isMobileDrawer) setHeaderMenuOpen(false);
    };
    return (
      <>
        <div className="parts-sidebar-brand">
          <div style={{ width: 34, height: 34, flexShrink: 0, borderRadius: 10, background: '#F59E0B', color: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 900 }}>
            🔧
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: 15, letterSpacing: '-0.02em', color: '#FFFFFF' }}>
              eVijay <span style={{ color: '#F59E0B' }}>Parts</span>
            </div>
            <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Seller · {user.city}
            </div>
          </div>
        </div>

        <nav className="parts-sidebar-nav" aria-label="Seller Sidebar Menu">
          <div className="parts-sidebar-section">Seller Operations</div>
          <button type="button" className={`parts-nav-btn ${sellerTab === 'dashboard' ? 'active' : ''}`} onClick={() => go('dashboard')}>
            <span>📊 Dashboard</span>
          </button>
          <button type="button" className={`parts-nav-btn ${sellerTab === 'my' ? 'active' : ''}`} onClick={() => go('my')}>
            <span>📦 My Parts</span>
            <span style={{ fontSize: 11, opacity: 0.85 }}>{myListings.length}</span>
          </button>
          <button type="button" className={`parts-nav-btn ${sellerTab === 'post' ? 'active' : ''}`} onClick={() => go('post')}>
            <span>➕ Sell New Part</span>
          </button>
          <button type="button" className={`parts-nav-btn ${sellerTab === 'market' ? 'active' : ''}`} onClick={() => go('market')}>
            <span>🛒 All Parts</span>
          </button>
          <button type="button" className={`parts-nav-btn ${sellerTab === 'services' ? 'active' : ''}`} onClick={() => go('services')}>
            <span>🔔 Service Needs</span>
            {openServiceCount > 0 && (
              <span style={{ background: '#DC2626', color: '#FFFFFF', borderRadius: 999, fontSize: 10, fontWeight: 800, padding: '1px 6px' }}>
                {openServiceCount}
              </span>
            )}
          </button>
        </nav>

        <div className="parts-sidebar-footer">
          <button
            type="button"
            className={`parts-profile-card ${sellerTab === 'profile' ? 'active' : ''}`}
            onClick={() => go('profile')}
            title="View Seller Profile"
          >
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#F59E0B', color: '#0F172A', fontWeight: 900, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {sellerInitials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.shop_name || user.name}
              </div>
            </div>
            <span style={{ color: '#F59E0B', fontSize: 16, fontWeight: 800 }}>›</span>
          </button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              onClick={() => { if (isMobileDrawer) setHeaderMenuOpen(false); onNavigate('/partner'); }}
              style={{ border: '1px solid rgba(255,255,255,0.16)', background: 'rgba(255,255,255,0.06)', color: '#F8FAFC', borderRadius: 8, padding: '7px 8px', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => { if (isMobileDrawer) setHeaderMenuOpen(false); handleStoreLogout(); }}
              style={{ border: '1px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.15)', color: '#FCA5A5', borderRadius: 8, padding: '7px 8px', fontSize: 11.5, fontWeight: 800, cursor: 'pointer' }}
            >
              Logout
            </button>
          </div>
        </div>
      </>
    );
  }

  if (!partsAccessToken && !showSellerAuth) {
    return null;
  }

  return (
    <div className={user?.role === 'SELLER' ? 'parts-shell' : ''} style={user?.role === 'SELLER' ? {} : { height: '100dvh', overflow: 'hidden', background: '#F1F5F9', color: '#0F172A', display: 'flex', flexDirection: 'column' }}>
      {user?.role === 'SELLER' && (
        <aside className="parts-sidebar">
          {renderSellerSidebarContent(false)}
        </aside>
      )}

      {user?.role === 'SELLER' && headerMenuOpen && (
        <div className="parts-drawer-backdrop" onClick={() => setHeaderMenuOpen(false)}>
          <aside className="parts-sidebar" style={{ display: 'flex', width: 260, maxWidth: '82vw', height: '100%' }} onClick={(e) => e.stopPropagation()}>
            {renderSellerSidebarContent(true)}
          </aside>
        </div>
      )}

      <div className={user?.role === 'SELLER' ? 'parts-content-col' : ''} style={user?.role === 'SELLER' ? {} : { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {user?.role === 'SELLER' ? (
          <header className="parts-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <button
                type="button"
                className="parts-mobile-menu-btn"
                aria-label="Open Seller Menu"
                onClick={() => setHeaderMenuOpen(true)}
                style={{ border: 'none', background: '#F59E0B', color: '#0F172A', borderRadius: 8, width: 32, height: 32, fontSize: 15, fontWeight: 900, cursor: 'pointer', flexShrink: 0 }}
              >
                ☰
              </button>
              <strong style={{ fontSize: 15, fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {sellerTabTitles[sellerTab] || 'Dashboard'}
              </strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => switchSellerTab('profile')}
                aria-label="Seller Profile"
                style={{ border: '1.5px solid #F59E0B', background: '#0F172A', color: '#F59E0B', borderRadius: '50%', width: 32, height: 32, fontSize: 11, fontWeight: 900, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
              >
                {sellerInitials}
              </button>
            </div>
          </header>
        ) : (
          <header style={{ flexShrink: 0, background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', color: '#FFFFFF', padding: '10px 12px', borderBottom: '3px solid #F59E0B', zIndex: 40 }}>
            <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                <div style={{ width: 28, height: 28, flexShrink: 0, borderRadius: 8, background: '#F59E0B', color: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 900 }}>
                  🔧
                </div>
                <div style={{ fontWeight: 900, fontSize: 13.5, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
                  eVijay <span style={{ color: '#F59E0B' }}>Parts</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/partner')}
                style={{ border: 'none', background: '#F59E0B', color: '#0F172A', borderRadius: 7, padding: '5px 10px', fontSize: 11, fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                ← Back
              </button>
            </div>
          </header>
        )}

      <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', WebkitOverflowScrolling: 'touch', width: '100%' }}>
        <div className={user?.role === 'SELLER' ? 'parts-seller-main-pad' : ''} style={{ maxWidth: 1080, width: '100%', margin: '0 auto', ...(user?.role === 'SELLER' ? {} : { padding: '12px 10px 28px' }), display: 'flex', flexDirection: 'column', gap: 12 }}>
        {err && <div className="alert-banner alert-error">{err}</div>}
        {msg && <div className="alert-banner alert-success">{msg}</div>}

        {!user ? (
          <>
            {/* Partner / Buyer Hub Strip + Seller Login Toggle (No Driver Login needed) */}
            <div style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', color: '#FFFFFF', borderRadius: 16, padding: '14px 16px', boxShadow: '0 8px 22px rgba(15, 23, 42, 0.14)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ fontSize: 16.5, fontWeight: 900 }}>E-Rickshaw Spare Parts Hub</div>
                <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                  {partnerSessionUser
                    ? `🛺 Partner: ${partnerSessionUser.name}`
                    : 'Buy genuine E-Rickshaw parts directly from verified city sellers.'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowSellerAuth((v) => !v); setAuthErr(''); }}
                style={{ border: '1px solid #F59E0B', background: showSellerAuth ? '#F59E0B' : 'rgba(245, 158, 11, 0.16)', color: showSellerAuth ? '#0F172A' : '#F59E0B', borderRadius: 10, padding: '8px 12px', fontSize: 12, fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                {showSellerAuth ? '✕ Close Seller Login' : '🏪 Seller Login'}
              </button>
            </div>

            {showSellerAuth && (
            <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 16, boxShadow: '0 6px 20px rgba(15,23,42,0.06)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <strong style={{ fontSize: 15.5, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                  🏪 Parts Seller Login (Sell Parts & Service)
                </strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, background: '#F1F5F9', padding: 4, borderRadius: 10 }}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthErr(''); }}
                    style={{ border: 'none', borderRadius: 8, padding: '8px 10px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', background: authMode === 'login' ? '#0F172A' : 'transparent', color: authMode === 'login' ? '#FFFFFF' : '#475569', transition: 'all 0.15s ease' }}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('register'); setAuthErr(''); }}
                    style={{ border: 'none', borderRadius: 8, padding: '8px 10px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', background: authMode === 'register' ? '#0F172A' : 'transparent', color: authMode === 'register' ? '#FFFFFF' : '#475569', transition: 'all 0.15s ease' }}
                  >
                    New Register
                  </button>
                </div>
              </div>

              {authErr && <div className="alert-banner alert-error" style={{ marginBottom: 10 }}>{authErr}</div>}

              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {authMode === 'register' && (
                  <>
                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>Full Name *</label>
                        <input className="input" required value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} placeholder="Your Name" />
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>City *</label>
                        <input className="input" required value={authForm.city} onChange={(e) => setAuthForm({ ...authForm, city: e.target.value })} placeholder="e.g. Muzaffarpur" />
                      </div>
                    </div>
                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>Shop / Store Name *</label>
                        <input className="input" required value={authForm.shop_name} onChange={(e) => setAuthForm({ ...authForm, shop_name: e.target.value })} placeholder="e.g. Tiwari E-Rickshaw Parts" />
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>Area / Zone *</label>
                        <input className="input" required value={authForm.area} onChange={(e) => setAuthForm({ ...authForm, area: e.target.value })} placeholder="e.g. Charbagh, Motijheel" />
                      </div>
                    </div>
                  </>
                )}
                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Mobile Number *</label>
                    <input className="input" type="tel" name="parts_mobile" autoComplete="tel" required value={authForm.mobile} onChange={(e) => setAuthForm({ ...authForm, mobile: e.target.value })} placeholder="98XXXXXXXX" />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Password *</label>
                    <PasswordInput name="parts_password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} required minLength={4} value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} placeholder="Min 4 chars" />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authBusy}
                  style={{ border: 'none', borderRadius: 11, padding: '12px 16px', background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', color: '#0F172A', fontWeight: 800, fontSize: 14, cursor: 'pointer', marginTop: 2, boxShadow: '0 4px 12px rgba(245, 158, 11, 0.28)' }}
                >
                  {authBusy
                    ? 'Please wait...'
                    : authMode === 'register'
                      ? 'Register as Parts Seller →'
                      : 'Login as Parts Seller →'}
                </button>
                {authMode === 'login' && (
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '8px 10px', fontSize: 11.5, color: '#334155', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <strong>Demo Verified Seller Logins (Password: seller123):</strong>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {[
                        { label: 'Verma EV (Lucknow)', mobile: '9876500001' },
                        { label: 'Sahni Parts (Muzaffarpur)', mobile: '9876500002' },
                        { label: 'Mishra Auto (Kanpur)', mobile: '9876500003' }
                      ].map((demo) => (
                        <button
                          key={demo.mobile}
                          type="button"
                          onClick={() => setAuthForm((p) => ({ ...p, mobile: demo.mobile, password: 'seller123' }))}
                          style={{ border: '1px solid #CBD5E1', background: '#FFFFFF', borderRadius: 7, padding: '4px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer', color: '#0F172A' }}
                        >
                          {demo.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            </div>
            )}
          </>
        ) : (
          <>
            {/* Seller Dashboard Overview (No inline profile card — clean Command Center like Admin Dashboard, Navy + Amber theme) */}
            {user.role === 'SELLER' && sellerTab === 'dashboard' && (() => {
              const activeCount = myListings.filter((i) => i.status === 'ACTIVE').length;
              const soldCount = myListings.filter((i) => i.status === 'SOLD').length;
              const openServices = serviceRequests.filter((r) => r.status === 'OPEN').length;
              const recentParts = myListings.slice(0, 3);
              const recentServices = serviceRequests.slice(0, 2);

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="parts-hero-banner">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.02em' }}>
                        Seller Dashboard · {user.city}
                      </div>
                      <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 3 }}>
                      </div>
                    </div>
                  </div>

                  {/* 4 KPI Cards */}
                  <div className="parts-seller-kpi-grid">
                    <div onClick={() => switchSellerTab('my')} style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', borderLeft: '4px solid #0F172A', padding: '12px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Parts</div>
                      <div style={{ fontSize: 22, fontWeight: 900, color: '#0F172A', marginTop: 2 }}>{myListings.length}</div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>Listed in shop</div>
                    </div>
                    <div onClick={() => switchSellerTab('my')} style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', borderLeft: '4px solid #16A34A', padding: '12px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Active Parts</div>
                      <div style={{ fontSize: 22, fontWeight: 900, color: '#15803D', marginTop: 2 }}>{activeCount}</div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>Live for buyers</div>
                    </div>
                    <div onClick={() => switchSellerTab('my')} style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', borderLeft: '4px solid #F59E0B', padding: '12px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Sold Parts</div>
                      <div style={{ fontSize: 22, fontWeight: 900, color: '#B45309', marginTop: 2 }}>{soldCount}</div>
                      <div style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>Completed sales</div>
                    </div>
                    <div onClick={() => { switchSellerTab('services'); loadServiceRequests(); }} style={{ background: openServices > 0 ? '#FEF2F2' : '#FFFFFF', borderRadius: 14, border: openServices > 0 ? '1px solid #FECACA' : '1px solid #E2E8F0', borderLeft: '4px solid #DC2626', padding: '12px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#991B1B', textTransform: 'uppercase' }}>Service Needs</div>
                      <div style={{ fontSize: 22, fontWeight: 900, color: '#DC2626', marginTop: 2 }}>{openServices}</div>
                      <div style={{ fontSize: 11, color: '#7F1D1D', marginTop: 2 }}>Open in {user.city}</div>
                    </div>
                  </div>

                  {/* Two Column Activity Preview */}
                  <div className="parts-seller-two-col">
                    <div style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 13.5, color: '#0F172A' }}>My Recent Parts</strong>
                        <button type="button" className="btn btn-sm" onClick={() => switchSellerTab('my')}>View All →</button>
                      </div>
                      {recentParts.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#64748B', padding: '12px 0', textAlign: 'center' }}>
                          No parts added yet. Tap <strong>Sell New Part</strong> to list your first part.
                        </div>
                      ) : (
                        recentParts.map((item) => (
                          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: 12.5, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                              <div style={{ fontSize: 11, color: '#64748B' }}>{item.category} · {formatCurrency(item.price)}</div>
                            </div>
                            <span className={`badge ${item.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`} style={{ flexShrink: 0 }}>{item.status}</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 13.5, color: '#0F172A' }}>Nearby Service Requests</strong>
                        <button type="button" className="btn btn-sm" onClick={() => { switchSellerTab('services'); loadServiceRequests(); }}>View All →</button>
                      </div>
                      {recentServices.length === 0 ? (
                        <div style={{ fontSize: 12, color: '#64748B', padding: '12px 0', textAlign: 'center' }}>
                          No pending service requests in {user.city}.
                        </div>
                      ) : (
                        recentServices.map((reqItem) => (
                          <div key={reqItem.id} style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: 12.5, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{reqItem.subject}</div>
                              <div style={{ fontSize: 11, color: '#64748B' }}>{reqItem.partner_name} · 📍 {reqItem.area || reqItem.city}</div>
                            </div>
                            <span className={`badge ${reqItem.status === 'RESOLVED' ? 'badge-green' : reqItem.status === 'IN_PROGRESS' ? 'badge-blue' : 'badge-amber'}`} style={{ flexShrink: 0 }}>
                              {reqItem.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Seller Profile Page (Opened by clicking Profile Card in Sidebar / Drawer / Topbar) */}
            {user.role === 'SELLER' && sellerTab === 'profile' && (
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 16, display: 'flex', flexDirection: 'column', gap: 14, boxShadow: '0 4px 14px rgba(15,23,42,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingBottom: 12, borderBottom: '1px solid #F1F5F9' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#0F172A', color: '#F59E0B', border: '2px solid #F59E0B', fontWeight: 900, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {sellerInitials}
                    </div>
                    <div>
                      <div style={{ fontSize: 17, fontWeight: 900, color: '#0F172A' }}>{user.shop_name || user.name}</div>
                      <span className="badge badge-amber" style={{ fontSize: 10.5, marginTop: 2 }}>Parts Seller · {user.city}</span>
                    </div>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={() => switchSellerTab('dashboard')}>← Back</button>
                </div>

                <div className="parts-seller-two-col">
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Shop / Business Name</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 3 }}>{user.shop_name || '—'}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Owner Name</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 3 }}>{user.name || '—'}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Mobile / Login ID</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 3 }}>{user.mobile || '—'}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 12 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>City & Area</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A', marginTop: 3 }}>{user.area ? `${user.area}, ` : ''}{user.city || '—'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
                  <button type="button" className="btn btn-sm" onClick={() => onNavigate('/partner')}>← Partner App</button>
                  <button type="button" className="btn btn-sm btn-danger" onClick={handleStoreLogout}>Logout</button>
                </div>
              </div>
            )}

            {/* Seller Area Partner Service Requests */}
            {user.role === 'SELLER' && sellerTab === 'services' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-sm" onClick={loadServiceRequests}>↻ Refresh</button>
                </div>
                {serviceRequests.length === 0 ? (
                  <div style={{ background: '#FFFFFF', borderRadius: 14, padding: 24, textAlign: 'center', color: '#64748B' }}>
                    No partner service requests in your area right now.
                  </div>
                ) : (
                  serviceRequests.map((reqItem) => (
                    <div key={reqItem.id} style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 13.5, color: '#0F172A' }}>
                            {reqItem.partner_name} {reqItem.vehicle_number ? `· ${reqItem.vehicle_number}` : ''}
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748B' }}>
                            {reqItem.ticket_code} · 📍 {reqItem.area ? `${reqItem.area}, ` : ''}{reqItem.city} · {formatDateTime(reqItem.created_at)}
                          </div>
                        </div>
                        <span className={`badge ${reqItem.status === 'RESOLVED' ? 'badge-green' : reqItem.status === 'IN_PROGRESS' ? 'badge-blue' : 'badge-amber'}`}>
                          {reqItem.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#1E293B', background: '#F8FAFC', padding: '8px 10px', borderRadius: 9, border: '1px solid #E2E8F0' }}>
                        {reqItem.subject}
                        {reqItem.description && (
                          <div style={{ fontWeight: 500, fontSize: 11.5, color: '#475569', marginTop: 3 }}>Note: {reqItem.description}</div>
                        )}
                      </div>
                      {(reqItem.call_notes || reqItem.resolution_notes) && (
                        <div style={{ fontSize: 11.5, color: '#0F766E', fontWeight: 600 }}>
                          {reqItem.resolution_notes || reqItem.call_notes}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {reqItem.partner_mobile && (
                          <a
                            href={`tel:${String(reqItem.partner_mobile).replace(/[^+\d]/g, '')}`}
                            className="btn btn-sm"
                            style={{ background: '#0F172A', color: '#F59E0B', textDecoration: 'none' }}
                          >
                            📞 Call Partner ({reqItem.partner_mobile})
                          </a>
                        )}
                        {reqItem.status === 'OPEN' && (
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleUpdateServiceRequest(reqItem, 'IN_PROGRESS')}>
                            Accept Request
                          </button>
                        )}
                        {reqItem.status !== 'RESOLVED' && (
                          <button type="button" className="btn btn-sm btn-success" onClick={() => handleUpdateServiceRequest(reqItem, 'RESOLVED')}>
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Seller Post New Part Form */}
            {user.role === 'SELLER' && sellerTab === 'post' && (
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 16 }}>
                <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Post E-Rickshaw Spare Part for Sale</h3>
                <form onSubmit={handlePostPart} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Select E-Rickshaw Part (Price aap khud set karein)</label>
                    <select
                      className="select"
                      value=""
                      onChange={(e) => {
                        const [cat, ...rest] = String(e.target.value || '').split('::');
                        const title = rest.join('::');
                        if (!title) return;
                        setPostForm((prev) => ({
                          ...prev,
                          title,
                          category: cat || prev.category
                        }));
                      }}
                    >
                      <option value="">Choose from {E_RICKSHAW_PARTS_CATALOG.length} E-Rickshaw parts...</option>
                      {PART_CATEGORIES.map((cat) => (
                        <optgroup key={cat} label={cat}>
                          {E_RICKSHAW_PARTS_CATALOG.filter((p) => p.category === cat).map((p) => (
                            <option key={`${p.category}::${p.title}`} value={`${p.category}::${p.title}`}>
                              {p.title}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Part Name *</label>
                      <input className="input" required value={postForm.title} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} placeholder="e.g. 48V 100Ah Lithium Battery" />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Category *</label>
                      <select className="select" value={postForm.category} onChange={(e) => setPostForm({ ...postForm, category: e.target.value })}>
                        {PART_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Condition *</label>
                      <select className="select" value={postForm.condition} onChange={(e) => setPostForm({ ...postForm, condition: e.target.value })}>
                        <option value="NEW">Brand New</option>
                        <option value="USED">Used / Second Hand</option>
                      </select>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Price (₹) *</label>
                      <input className="input" type="number" min="1" required value={postForm.price} onChange={(e) => setPostForm({ ...postForm, price: e.target.value })} placeholder="e.g. 18500" />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>City *</label>
                      <input className="input" required value={postForm.city} onChange={(e) => setPostForm({ ...postForm, city: e.target.value })} />
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label>Area / Market</label>
                      <input className="input" value={postForm.area} onChange={(e) => setPostForm({ ...postForm, area: e.target.value })} placeholder="e.g. Station Road" />
                    </div>
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Part Photo (Optional)</label>
                    <input
                      className="input"
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const dataUrl = await compressImageToDataUrl(f, 800, 0.8);
                        setPostForm((p) => ({ ...p, photo_url: dataUrl }));
                      }}
                    />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Description</label>
                    <textarea className="textarea" rows={2} value={postForm.description} onChange={(e) => setPostForm({ ...postForm, description: e.target.value })} placeholder="Warranty, compatibility, brand details..." />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    style={{ border: 'none', borderRadius: 10, padding: '11px 16px', background: '#F59E0B', color: '#0F172A', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}
                  >
                    {busy ? 'Publishing...' : 'Publish Part Listing →'}
                  </button>
                </form>
              </div>
            )}

            {/* Seller My Parts List */}
            {user.role === 'SELLER' && sellerTab === 'my' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myListings.length === 0 ? (
                  <div style={{ background: '#FFFFFF', borderRadius: 14, padding: 24, textAlign: 'center', color: '#64748B' }}>
                    No parts listed yet. Click <strong>+ Sell New Part</strong> to add your first E-Rickshaw part.
                  </div>
                ) : (
                  myListings.map((item) => (
                    <div key={item.id} style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        {item.photo_url ? (
                          <img src={item.photo_url} alt={item.title} style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover', border: '1px solid #E2E8F0' }} />
                        ) : (
                          <div style={{ width: 56, height: 56, borderRadius: 10, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🔧</div>
                        )}
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 14 }}>{item.title}</div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>{item.part_code} · {item.category} · {item.condition} · 📍 {item.city}</div>
                          <div style={{ fontWeight: 800, color: '#0F172A', marginTop: 2 }}>{formatCurrency(item.price)}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className={`badge ${item.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'}`}>{item.status}</span>
                        <button type="button" className="btn btn-sm" onClick={() => handleToggleStatus(item)}>
                          {item.status === 'ACTIVE' ? 'Mark Sold' : 'Relist'}
                        </button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(item)}>Delete</button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}

        {/* Driver / Public Parts Marketplace */}
        {(!user || user.role === 'DRIVER' || sellerTab === 'market') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 12, display: 'flex', flexDirection: 'column', gap: 8, boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
              <input
                className="input"
                style={{ width: '100%' }}
                placeholder="🔍 Search battery, tyre, motor, controller..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                <select
                  className="select"
                  style={{ width: '100%' }}
                  value={stateFilter}
                  onChange={(e) => {
                    setStateFilter(e.target.value);
                    setCityFilter('');
                  }}
                >
                  <option value="">All States</option>
                  {INDIA_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
                <select className="select" style={{ width: '100%' }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
                  <option value="">All Cities</option>
                  {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <select className="select" style={{ width: '100%' }} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                <option value="">All Categories</option>
                {PART_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {loading ? (
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 28, textAlign: 'center', color: '#64748B' }}>
                Loading E-Rickshaw parts...
              </div>
            ) : activeMarketplace.length === 0 ? (
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: '28px 18px', textAlign: 'center', boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
                <div style={{ width: 48, height: 48, margin: '0 auto 10px', borderRadius: 14, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🔧</div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A' }}>No E-Rickshaw spare parts available</div>
                <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 4 }}>Verified sellers&apos; listed spare parts will appear here.</div>
              </div>
            ) : (
              <div className="parts-product-grid">
                {activeMarketplace.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      background: '#FFFFFF',
                      borderRadius: 12,
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      minWidth: 0
                    }}
                  >
                    <div style={{ position: 'relative', background: '#F8FAFC', borderBottom: '1px solid #F1F5F9' }}>
                      <img
                        src={item.photo_url || CATEGORY_IMAGE_MAP[item.category] || '/images/parts/other-parts.jpg'}
                        alt={item.title}
                        style={{ width: '100%', height: 92, objectFit: 'cover', display: 'block' }}
                      />
                      <span
                        className="badge badge-blue"
                        style={{ position: 'absolute', top: 5, left: 5, fontSize: 8.5, padding: '1px 5px', maxWidth: '62%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(15,23,42,0.12)' }}
                      >
                        {item.category}
                      </span>
                      <span
                        className={`badge ${item.condition === 'NEW' ? 'badge-green' : 'badge-amber'}`}
                        style={{ position: 'absolute', top: 5, right: 5, fontSize: 8.5, padding: '1px 5px', boxShadow: '0 2px 6px rgba(15,23,42,0.12)' }}
                      >
                        {item.condition}
                      </span>
                    </div>

                    <div style={{ padding: 7, display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#0F172A', lineHeight: 1.25, textTransform: 'capitalize', wordBreak: 'break-word' }}>
                        {item.title}
                      </div>

                      <div style={{ alignSelf: 'flex-start', fontSize: 12, fontWeight: 900, color: '#B45309', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 6, padding: '1px 6px' }}>
                        {formatCurrency(item.price)}
                      </div>

                      {item.description && (
                        <div style={{ fontSize: 10, color: '#475569', lineHeight: 1.3, wordBreak: 'break-word' }}>
                          {String(item.description).replace(/^Avg market price\s*/i, 'Price ')}
                        </div>
                      )}

                      <div style={{ marginTop: 'auto', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 7, padding: '4px 6px', display: 'flex', flexDirection: 'column', gap: 1, fontSize: 10, color: '#475569', fontWeight: 600, minWidth: 0 }}>
                        <span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🏪 {item.seller_shop || item.seller_name}</span>
                        <span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>📍 {item.area ? `${item.area}, ` : ''}{item.city}</span>
                      </div>

                      <a
                        href={`tel:${String(item.seller_mobile || '').replace(/[^+\d]/g, '')}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 4,
                          padding: '6px 6px',
                          borderRadius: 8,
                          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                          color: '#F59E0B',
                          fontWeight: 800,
                          fontSize: 11,
                          textDecoration: 'none',
                          boxShadow: '0 3px 8px rgba(15, 23, 42, 0.14)'
                        }}
                      >
                        📞 Call Seller
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </main>
      </div>

      {user?.role === 'SELLER' && sellerTab !== 'post' && (
        <button
          type="button"
          className="parts-fab-sell"
          onClick={() => switchSellerTab('post')}
        >
          + Sell New Part
        </button>
      )}

      {user?.role === 'SELLER' && (
        <nav className="parts-seller-bottom-nav" aria-label="Seller Navigation">
          <button type="button" className={`parts-seller-bottom-btn ${sellerTab === 'dashboard' ? 'active' : ''}`} onClick={() => switchSellerTab('dashboard')}>
            <span style={{ fontSize: 16 }}>📊</span>
            <span>Dashboard</span>
          </button>
          <button type="button" className={`parts-seller-bottom-btn ${sellerTab === 'my' ? 'active' : ''}`} onClick={() => switchSellerTab('my')}>
            <span style={{ fontSize: 16 }}>📦</span>
            <span>My Parts</span>
          </button>
          <button type="button" className={`parts-seller-bottom-btn ${sellerTab === 'post' ? 'active' : ''}`} onClick={() => switchSellerTab('post')}>
            <span style={{ fontSize: 16 }}>➕</span>
            <span>Sell</span>
          </button>
          <button type="button" className={`parts-seller-bottom-btn ${sellerTab === 'market' ? 'active' : ''}`} onClick={() => switchSellerTab('market')}>
            <span style={{ fontSize: 16 }}>🛒</span>
            <span>All Parts</span>
          </button>
          <button type="button" className={`parts-seller-bottom-btn ${sellerTab === 'services' ? 'active' : ''}`} onClick={() => { switchSellerTab('services'); loadServiceRequests(); }}>
            <span style={{ fontSize: 16 }}>🔔</span>
            <span>Services</span>
            {serviceRequests.filter((r) => r.status === 'OPEN').length > 0 && (
              <span style={{ position: 'absolute', top: 3, right: 8, background: '#DC2626', color: '#FFFFFF', borderRadius: 999, fontSize: 9, fontWeight: 900, padding: '0 4px', lineHeight: '14px' }}>
                {serviceRequests.filter((r) => r.status === 'OPEN').length}
              </span>
            )}
          </button>
        </nav>
      )}
    </div>
  );
}