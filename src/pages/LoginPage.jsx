import { useEffect, useState } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { apiRequest, fileToDataUrl, getStoredSession, saveStoredSession } from '../lib/api';

const ROLE_META = {
  admin: {
    key: 'ADMIN',
    label: 'Admin',
    title: 'Admin Operations Portal',
    subtitle: 'Super Admin, Operations, Finance & Support Staff control center.',
    image: '/images/hero-transit-ads.jpg',
    imageAlt: 'eVijay Ads fleet operations command',
    badge: 'Operations & Control',
    bullets: [
      'City-wise E-Rickshaw & Taxi/Cab ad space pricing',
      'Real-time Google Maps GPS fleet tracking & Socket.IO sync',
      'Withdrawal approvals, client billing & full audit trail'
    ],
    route: '/admin'
  },
  client: {
    key: 'CLIENT',
    label: 'Client',
    title: 'Advertiser / Client Portal',
    subtitle: 'Multi-tenant isolated campaign monitoring, GPS routes & GST billing.',
    image: '/images/cab-fleet-branding.jpg',
    imageAlt: 'Branded taxi cab fleet for advertisers',
    badge: 'Multi-Tenant Isolated',
    bullets: [
      'Live Google Map filtered by city, zone & active campaign',
      'Photo-verified Stepney Cover installation evidence',
      'Downloadable CSV telemetry reports & GST invoices'
    ],
    route: '/client'
  },
  partner: {
    key: 'PARTNER',
    label: 'Partner',
    title: 'Driver & Fleet Partner App',
    subtitle: 'Manage active vehicle ads, daily earnings wallet & UPI payouts.',
    image: '/images/partner-driver-happy.jpg',
    imageAlt: 'Happy eVijay Ads driver partner holding earnings app',
    badge: 'Driver & Owner App',
    bullets: [
      'Active campaign spotlight & 1-tap "I WANT AN AD" button',
      'Available Balance vs Future Earnings transparent wallet',
      'Instant Bank / UPI withdrawal requests & live GPS sync'
    ],
    route: '/partner'
  }
};

function readInitialRole() {
  if (typeof window === 'undefined') return 'client';
  const params = new URLSearchParams(window.location.search);
  const r = String(params.get('role') || '').toLowerCase();
  if (r === 'admin' || r === 'client' || r === 'partner') return r;
  return 'client';
}

export default function LoginPage({ onNavigate }) {
  const [role, setRole] = useState(readInitialRole);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Admin & Client shared credentials state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [twoFaChallenge, setTwoFaChallenge] = useState(null);
  const [twoFaOtp, setTwoFaOtp] = useState('');

  // Partner state
  const [partnerView, setPartnerView] = useState('login'); // login | register
  const [partnerLoginMode, setPartnerLoginMode] = useState('password'); // password | otp
  const [mobile, setMobile] = useState('');
  const [partnerPassword, setPartnerPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp, setDemoOtp] = useState('');

  const [regForm, setRegForm] = useState({
    full_name: '',
    mobile: '',
    city: 'Lucknow',
    operating_zone: '',
    vehicle_category: 'E_RICKSHAW',
    registration_number: '',
    payout_method: 'UPI',
    upi_id: '',
    vehicle_photo: '',
    gps_consent_given: true,
    password: ''
  });

  useEffect(() => {
    const onPop = () => setRole(readInitialRole());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function switchRole(nextRole) {
    setRole(nextRole);
    setError('');
    setMsg('');
    setTwoFaChallenge(null);
    const nextUrl = `/login?role=${nextRole}`;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  }

  const meta = ROLE_META[role];
  const existingSession = getStoredSession(meta.key);

  async function handleAdminLogin(e) {
    e.preventDefault();
    setError('');
    setMsg('');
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
        onNavigate('/admin');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAdminVerify2FA(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/admin/verify-2fa', {
        method: 'POST',
        body: { challenge_token: twoFaChallenge.challenge_token, otp_code: twoFaOtp },
        skipAuth: true
      });
      saveStoredSession('ADMIN', res);
      onNavigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleClientLogin(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/client/login', {
        method: 'POST',
        body: { identifier, password },
        skipAuth: true
      });
      saveStoredSession('CLIENT', res);
      onNavigate('/client');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp() {
    setError('');
    setMsg('');
    try {
      const res = await apiRequest(null, '/api/auth/otp/request', {
        method: 'POST',
        body: { portal: 'PARTNER', mobile },
        skipAuth: true
      });
      setDemoOtp(res.demo_otp || '');
      if (res.demo_otp) setOtpCode(res.demo_otp);
      setMsg(`OTP sent to ${mobile}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePartnerLogin(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = partnerLoginMode === 'password'
        ? await apiRequest(null, '/api/auth/partner/login', {
            method: 'POST',
            body: { mobile, password: partnerPassword },
            skipAuth: true
          })
        : await apiRequest(null, '/api/auth/otp/verify', {
            method: 'POST',
            body: { portal: 'PARTNER', mobile, otp_code: otpCode },
            skipAuth: true
          });
      saveStoredSession('PARTNER', res);
      onNavigate('/partner');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePartnerRegister(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = await apiRequest(null, '/api/auth/partner/register', {
        method: 'POST',
        body: regForm,
        skipAuth: true
      });
      setMsg(`Registered ${res.partner_code} (${res.vehicle_code})! Account is PENDING admin approval.`);
      setMobile(regForm.mobile);
      setPartnerView('login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page-shell">
      {/* Compact Top Bar */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }} onClick={() => onNavigate('/')}>
            <img src="/evijay-logo.png" alt="eVijay Logo" style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #22c55e' }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--text-strong)', lineHeight: 1.1 }}>eVijay Ads</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Unified Portal Sign-In</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle compact />
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('/')}>
              ← Back to Landing Page
            </button>
          </div>
        </div>
      </header>

      <div className="login-split-wrap">
        {/* Left Role Showcase Panel */}
        <div className="login-showcase-panel">
          <div>
            <span className="badge" style={{ background: 'rgba(245, 162, 143, 0.2)', color: '#F5A28F', border: '1px solid rgba(245, 162, 143, 0.45)', marginBottom: 14 }}>
              {meta.badge}
            </span>
            <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(24px, 3vw, 32px)', fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
              {meta.title}
            </h1>
            <p style={{ margin: '0 0 18px', fontSize: 14, color: '#E0D3DD', lineHeight: 1.6 }}>
              {meta.subtitle}
            </p>

            <img
              src={meta.image}
              alt={meta.imageAlt}
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                objectFit: 'cover',
                borderRadius: 16,
                border: '1px solid rgba(245, 162, 143, 0.35)',
                marginBottom: 18,
                display: 'block'
              }}
            />

            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: '#FCE8E2', lineHeight: 1.85 }}>
              {meta.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          <div style={{ paddingTop: 14, borderTop: '1px solid rgba(224, 211, 221, 0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 12, color: '#E0D3DD' }}>
            <span>Every Ride, A Moving Advertisement.</span>
            <span style={{ color: '#F5A28F', fontWeight: 700 }}>Encrypted JWT & AES-256</span>
          </div>
        </div>

        {/* Right Interactive Auth Panel */}
        <div className="login-form-panel">
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent-coral)', marginBottom: 8 }}>
              Choose Your Account Role
            </div>
            <div className="role-selector-grid">
              {[
                { id: 'admin', title: 'Admin', desc: 'Operations & Ops' },
                { id: 'client', title: 'Client', desc: 'Brand Advertiser' },
                { id: 'partner', title: 'Partner', desc: 'Driver / Owner' }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`role-tab-card ${role === item.id ? 'active' : ''}`}
                  onClick={() => switchRole(item.id)}
                >
                  <div style={{ fontSize: 14, fontWeight: 800 }}>{item.title}</div>
                  <div style={{ fontSize: 11, opacity: 0.85, marginTop: 2 }}>{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {existingSession && (
            <div className="alert-banner alert-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span>
                Active <strong>{meta.label}</strong> session detected ({existingSession.user?.name || 'Signed In'}).
              </span>
              <button type="button" className="btn btn-sm btn-success" onClick={() => onNavigate(meta.route)}>
                Open {meta.label} Workspace →
              </button>
            </div>
          )}

          {error && <div className="alert-banner alert-error">{error}</div>}
          {msg && <div className="alert-banner alert-success">{msg}</div>}

          {/* ADMIN LOGIN */}
          {role === 'admin' && (
            !twoFaChallenge ? (
              <form onSubmit={handleAdminLogin}>
                <h2 style={{ margin: '0 0 4px', fontSize: 20, color: 'var(--text-strong)' }}>Sign In as Admin</h2>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)' }}>
                  Enter your Admin email or mobile number and password.
                </p>
                <div className="field">
                  <label>Admin Email or Mobile</label>
                  <input
                    className="input"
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
                    type="password"
                    required
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-mauve" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In to Admin Dashboard →'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminVerify2FA}>
                <div className="alert-banner alert-info">
                  2FA Verification required. {twoFaChallenge.demo_otp ? `Demo OTP: ${twoFaChallenge.demo_otp}` : ''}
                </div>
                <div className="field">
                  <label>6-Digit Verification Code</label>
                  <input className="input" required value={twoFaOtp} onChange={(e) => setTwoFaOtp(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12 }} disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify 2FA & Enter Admin Portal →'}
                </button>
              </form>
            )
          )}

          {/* CLIENT LOGIN */}
          {role === 'client' && (
            <>
              <form onSubmit={handleClientLogin}>
                <h2 style={{ margin: '0 0 4px', fontSize: 20, color: 'var(--text-strong)' }}>Sign In as Client / Advertiser</h2>
                <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-muted)' }}>
                  Monitor your assigned vehicles, live Google Maps routes, and GST invoices.
                </p>
                <div className="field">
                  <label>Client Email or Mobile</label>
                  <input
                    className="input"
                    required
                    placeholder="Enter client email or mobile"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input
                    className="input"
                    type="password"
                    required
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In to Client Portal →'}
                </button>
              </form>
              <GoogleSignInButton
                portal="CLIENT"
                onSuccess={(res) => {
                  setError('');
                  saveStoredSession('CLIENT', res);
                  onNavigate('/client');
                }}
                onError={(errMsg) => setError(errMsg)}
              />
            </>
          )}

          {/* PARTNER LOGIN & REGISTER */}
          {role === 'partner' && (
            <div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${partnerView === 'login' ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => { setPartnerView('login'); setError(''); }}
                >
                  Partner Login
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${partnerView === 'register' ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => { setPartnerView('register'); setError(''); }}
                >
                  New Vehicle Registration
                </button>
              </div>

              {partnerView === 'login' ? (
                <>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${partnerLoginMode === 'password' ? 'btn-mauve' : ''}`}
                      onClick={() => setPartnerLoginMode('password')}
                    >
                      Mobile + Password
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${partnerLoginMode === 'otp' ? 'btn-mauve' : ''}`}
                      onClick={() => setPartnerLoginMode('otp')}
                    >
                      Mobile + OTP
                    </button>
                  </div>

                  <form onSubmit={handlePartnerLogin}>
                    <div className="field">
                      <label>Registered Mobile Number</label>
                      <input
                        className="input"
                        required
                        placeholder="Enter registered mobile number"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                      />
                    </div>

                    {partnerLoginMode === 'password' ? (
                      <div className="field">
                        <label>Password / PIN</label>
                        <input
                          className="input"
                          type="password"
                          required
                          placeholder="Enter password or PIN"
                          value={partnerPassword}
                          onChange={(e) => setPartnerPassword(e.target.value)}
                        />
                      </div>
                    ) : (
                      <>
                        <button type="button" className="btn btn-sm" style={{ marginBottom: 10, width: '100%' }} onClick={handleRequestOtp}>
                          Send 6-Digit OTP
                        </button>
                        {demoOtp && <div className="alert-banner alert-info">Demo OTP: <strong>{demoOtp}</strong></div>}
                        <div className="field">
                          <label>6-Digit OTP</label>
                          <input className="input" required placeholder="Enter 6-digit OTP" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} />
                        </div>
                      </>
                    )}

                    <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 12, fontSize: 14 }} disabled={loading}>
                      {loading ? 'Signing in...' : 'Open Partner App →'}
                    </button>
                  </form>
                  <GoogleSignInButton
                    portal="PARTNER"
                    onSuccess={(res) => {
                      setError('');
                      saveStoredSession('PARTNER', res);
                      onNavigate('/partner');
                    }}
                    onError={(errMsg) => setError(errMsg)}
                  />
                </>
              ) : (
                <form onSubmit={handlePartnerRegister}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label>Driver / Owner Name *</label>
                      <input className="input" required value={regForm.full_name} onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Mobile Number *</label>
                      <input className="input" required value={regForm.mobile} onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label>Vehicle Category *</label>
                      <select className="select" value={regForm.vehicle_category} onChange={(e) => setRegForm({ ...regForm, vehicle_category: e.target.value })}>
                        <option value="E_RICKSHAW">E-Rickshaw</option>
                        <option value="TAXI_CAB">Taxi / Cab</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Registration No *</label>
                      <input className="input" required placeholder="UP32ER7788" value={regForm.registration_number} onChange={(e) => setRegForm({ ...regForm, registration_number: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label>City *</label>
                      <input className="input" required value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Operating Zone</label>
                      <input className="input" value={regForm.operating_zone} onChange={(e) => setRegForm({ ...regForm, operating_zone: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="field">
                      <label>UPI ID (Encrypted)</label>
                      <input className="input" placeholder="driver@upi" value={regForm.upi_id} onChange={(e) => setRegForm({ ...regForm, upi_id: e.target.value })} />
                    </div>
                    <div className="field">
                      <label>Create Password *</label>
                      <input className="input" type="password" required placeholder="Min 4 chars" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} />
                    </div>
                  </div>
                  <div className="field">
                    <label>Vehicle Photo</label>
                    <input
                      className="input"
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        if (e.target.files?.[0]) {
                          setRegForm({ ...regForm, vehicle_photo: await fileToDataUrl(e.target.files[0]) });
                        }
                      }}
                    />
                  </div>
                  <div style={{ background: 'var(--light-pink)', border: '1px solid var(--secondary-peach)', padding: 10, borderRadius: 9, fontSize: 11.5, marginBottom: 12 }}>
                    <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={regForm.gps_consent_given}
                        onChange={(e) => setRegForm({ ...regForm, gps_consent_given: e.target.checked })}
                      />
                      <span>I consent to eVijay Ads GPS route verification during active campaigns to validate daily earnings.</span>
                    </label>
                  </div>
                  <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12 }} disabled={loading}>
                    {loading ? 'Submitting...' : 'Submit Partner Registration →'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
