import { useEffect, useState } from 'react';
import { apiRequest, compressImageToDataUrl, formatCurrency } from '../lib/api';
import { E_RICKSHAW_PARTS_CATALOG } from '../lib/partsCatalog';
import { INDIA_STATES, getCitiesForState, getStateForCity } from '../lib/indiaLocations';

const PARTS_USER_KEY = 'evijay_parts_user';
const PART_CATEGORIES = [
  'Battery',
  'Motor & Controller',
  'Tyre & Tube',
  'Charger',
  'Body & Canopy',
  'Lights & Wiring',
  'Brake & Suspension',
  'Other'
];

const CATEGORY_IMAGE_MAP = {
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
  const [user, setUser] = useState(() => getSavedPartsUser());
  const [authRole, setAuthRole] = useState('DRIVER'); // DRIVER | SELLER
  const [authMode, setAuthMode] = useState('login'); // login | register
  const [authForm, setAuthForm] = useState({ name: '', mobile: '', password: '', shop_name: '', city: 'Muzaffarpur' });
  const [authErr, setAuthErr] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [sellerTab, setSellerTab] = useState('my'); // my | post | market
  const [postForm, setPostForm] = useState({
    title: '',
    category: 'Battery',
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

  async function loadListings() {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (userRole === 'SELLER') qs.set('include_sold', '1');
      const res = await apiRequest(null, `/api/parts/listings?${qs.toString()}`, { skipAuth: true });
      setListings(res.listings || []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (userRole === 'SELLER') qs.set('include_sold', '1');
    apiRequest(null, `/api/parts/listings?${qs.toString()}`, { skipAuth: true })
      .then((res) => {
        if (active) setListings(res.listings || []);
      })
      .catch((e) => {
        if (active) setErr(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [userRole]);

  function saveUser(u) {
    setUser(u);
    try {
      if (u) localStorage.setItem(PARTS_USER_KEY, JSON.stringify(u));
      else localStorage.removeItem(PARTS_USER_KEY);
    } catch {
      // ignore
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
        body: { ...authForm, role: authRole }
      });
      saveUser(res.user);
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
        skipAuth: true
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

  return (
    <div style={{ height: '100dvh', overflow: 'hidden', background: '#F1F5F9', color: '#0F172A', display: 'flex', flexDirection: 'column' }}>
      {/* Distinct Navy + Amber Gold Header */}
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

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {user && (
              <button
                type="button"
                onClick={() => saveUser(null)}
                style={{ border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.12)', color: '#FFFFFF', borderRadius: 7, padding: '5px 8px', fontSize: 11, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
              >
                Logout
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/partner')}
              style={{ border: 'none', background: '#F59E0B', color: '#0F172A', borderRadius: 7, padding: '5px 9px', fontSize: 11, fontWeight: 800, cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              ← Partner App
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', width: '100%' }}>
        <div style={{ maxWidth: 960, width: '100%', margin: '0 auto', padding: '12px 10px 28px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {err && <div className="alert-banner alert-error">{err}</div>}
        {msg && <div className="alert-banner alert-success">{msg}</div>}

        {!user ? (
          <>
            {/* Welcome & 2 Login Buttons in Center */}
            <div style={{ background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', color: '#FFFFFF', borderRadius: 18, padding: '18px 16px', boxShadow: '0 10px 26px rgba(15, 23, 42, 0.16)' }}>
              <div style={{ fontSize: 18, fontWeight: 900 }}>E-Rickshaw Spare Parts Hub</div>
              <div style={{ fontSize: 12.5, color: '#CBD5E1', marginTop: 4 }}>
                Drivers can buy genuine parts directly from verified parts sellers across your city.
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  onClick={() => { setAuthRole('DRIVER'); setAuthErr(''); }}
                  style={{
                    padding: '14px 10px',
                    borderRadius: 14,
                    border: authRole === 'DRIVER' ? '2px solid #F59E0B' : '1px solid rgba(255,255,255,0.2)',
                    background: authRole === 'DRIVER' ? '#FEF3C7' : 'rgba(255,255,255,0.08)',
                    color: authRole === 'DRIVER' ? '#0F172A' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span style={{ fontSize: 26 }}>🛺</span>
                  <strong style={{ fontSize: 13.5 }}>Driver Login</strong>
                  <span style={{ fontSize: 11, opacity: 0.85 }}>Buy E-Rickshaw Parts</span>
                </button>

                <button
                  type="button"
                  onClick={() => { setAuthRole('SELLER'); setAuthErr(''); }}
                  style={{
                    padding: '14px 10px',
                    borderRadius: 14,
                    border: authRole === 'SELLER' ? '2px solid #F59E0B' : '1px solid rgba(255,255,255,0.2)',
                    background: authRole === 'SELLER' ? '#FEF3C7' : 'rgba(255,255,255,0.08)',
                    color: authRole === 'SELLER' ? '#0F172A' : '#FFFFFF',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <span style={{ fontSize: 26 }}>🏪</span>
                  <strong style={{ fontSize: 13.5 }}>Seller Login</strong>
                  <span style={{ fontSize: 11, opacity: 0.85 }}>Sell Spare Parts</span>
                </button>
              </div>
            </div>

            {/* Login / Register Card for Selected Role */}
            <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 16, boxShadow: '0 6px 20px rgba(15,23,42,0.06)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                <strong style={{ fontSize: 15.5, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {authRole === 'DRIVER' ? '🛺 Driver Login (Buy Parts)' : '🏪 Parts Seller Login (Sell Parts)'}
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
                    {authRole === 'SELLER' && (
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>Shop / Store Name *</label>
                        <input className="input" required value={authForm.shop_name} onChange={(e) => setAuthForm({ ...authForm, shop_name: e.target.value })} placeholder="e.g. Tiwari E-Rickshaw Parts" />
                      </div>
                    )}
                  </>
                )}
                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Mobile Number *</label>
                    <input className="input" type="tel" name="parts_mobile" autoComplete="tel" required value={authForm.mobile} onChange={(e) => setAuthForm({ ...authForm, mobile: e.target.value })} placeholder="98XXXXXXXX" />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Password *</label>
                    <input className="input" type="password" name="parts_password" autoComplete={authMode === 'register' ? 'new-password' : 'current-password'} required minLength={4} value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} placeholder="Min 4 chars" />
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
                      ? `Register as ${authRole === 'DRIVER' ? 'Driver' : 'Parts Seller'} →`
                      : `Login as ${authRole === 'DRIVER' ? 'Driver' : 'Parts Seller'} →`}
                </button>
                {authRole === 'SELLER' && authMode === 'login' && (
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
          </>
        ) : (
          <>
            {/* Logged-in User Strip */}
            <div style={{ background: '#FFFFFF', borderRadius: 14, border: '1px solid #E2E8F0', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 14, color: '#0F172A' }}>{user.role === 'SELLER' ? `🏪 ${user.shop_name || user.name}` : `🛺 ${user.name}`}</strong>
                <span className={`badge ${user.role === 'SELLER' ? 'badge-amber' : 'badge-blue'}`} style={{ fontSize: 10, padding: '2px 7px' }}>
                  {user.role === 'SELLER' ? 'Parts Seller' : 'Driver'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 11.5, color: '#475569', fontWeight: 600 }}>
                <span style={{ whiteSpace: 'nowrap' }}>📍 {user.city}</span>
                <span style={{ whiteSpace: 'nowrap' }}>📞 {user.mobile}</span>
              </div>
              {user.role === 'SELLER' && (
                <div style={{ display: 'flex', gap: 6, width: '100%', flexWrap: 'wrap', paddingTop: 4, borderTop: '1px solid #F1F5F9' }}>
                  <button type="button" onClick={() => setSellerTab('my')} style={{ border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer', background: sellerTab === 'my' ? '#0F172A' : '#E2E8F0', color: sellerTab === 'my' ? '#FFFFFF' : '#334155' }}>
                    My Parts ({myListings.length})
                  </button>
                  <button type="button" onClick={() => setSellerTab('post')} style={{ border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 800, cursor: 'pointer', background: sellerTab === 'post' ? '#F59E0B' : '#FEF3C7', color: '#0F172A' }}>
                    + Sell New Part
                  </button>
                  <button type="button" onClick={() => setSellerTab('market')} style={{ border: 'none', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer', background: sellerTab === 'market' ? '#0F172A' : '#E2E8F0', color: sellerTab === 'market' ? '#FFFFFF' : '#334155' }}>
                    All Parts
                  </button>
                </div>
              )}
            </div>

            {/* Seller Post New Part Form */}
            {user.role === 'SELLER' && sellerTab === 'post' && (
              <div style={{ background: '#FFFFFF', borderRadius: 16, border: '1px solid #E2E8F0', padding: 16 }}>
                <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Post E-Rickshaw Spare Part for Sale</h3>
                <form onSubmit={handlePostPart} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Quick Select E-Rickshaw Part (Auto-fills Price)</label>
                    <select
                      className="select"
                      value=""
                      onChange={(e) => {
                        const preset = E_RICKSHAW_PARTS_CATALOG.find((p) => p.title === e.target.value);
                        if (!preset) return;
                        setPostForm((prev) => ({
                          ...prev,
                          title: preset.title,
                          category: preset.category,
                          price: String(preset.avg_price),
                          description: `Price ${preset.range}`
                        }));
                      }}
                    >
                      <option value="">Choose from {E_RICKSHAW_PARTS_CATALOG.length} E-Rickshaw parts...</option>
                      {E_RICKSHAW_PARTS_CATALOG.map((p) => (
                        <option key={p.title} value={p.title}>
                          {p.title} ({p.category}) — ₹{p.avg_price.toLocaleString('en-IN')}
                        </option>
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
  );
}