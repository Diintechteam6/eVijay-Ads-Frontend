import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  clearStoredSession,
  fileToDataUrl,
  formatCurrency,
  formatDate,
  formatDateTime,
  getStoredSession,
  saveStoredSession
} from '../../lib/api';

const CITY_DISPLAY_MAP = {
  Lucknow: 'लखनऊ',
  Kanpur: 'कानपुर',
  Delhi: 'दिल्ली',
  Gurugram: 'गुरुग्राम',
  मुज़फ़्फ़रपुर: 'मुज़फ़्फ़रपुर',
  समस्तीपुर: 'समस्तीपुर'
};

function hindiCity(city) {
  return CITY_DISPLAY_MAP[city] || city || 'लखनऊ';
}

function hindiCoverStatus(status) {
  const map = {
    INSTALLED: 'लगा हुआ',
    ACTIVE: 'सक्रिय',
    DAMAGED: 'क्षतिग्रस्त',
    REMOVED: 'हटाया गया',
    PENDING: 'लंबित',
    NONE: 'कोई नहीं'
  };
  return map[status] || status || 'कोई नहीं';
}

function hindiAdSpace(space) {
  const map = {
    'Back Side': 'पीछे (Back Side)',
    'Left Side': 'बायाँ (Left Side)',
    'Right Side': 'दायाँ (Right Side)',
    'Middle Space': 'बीच (Middle Space)',
    'Roof / Luggage Carrier': 'छत / कैरियर',
    'Rear View Mirror': 'रियर व्यू मिरर'
  };
  return map[space] || space;
}

function hindiTicketCategory(cat) {
  const map = {
    DAMAGED_COVER: 'विज्ञापन कवर क्षतिग्रस्त',
    REMOVED_COVER: 'कवर हट गया / खो गया',
    GPS_ISSUE: 'GPS / बैटरी समस्या',
    VEHICLE_MAINTENANCE: 'गाड़ी मरम्मत / सर्विस',
    PAYMENT_QUERY: 'पेमेंट जानकारी',
    AD_REQUEST: 'नया Ad आवेदन',
    OTHER: 'अन्य'
  };
  return map[cat] || cat;
}

function HindiApprovalBadge({ status }) {
  const labels = {
    APPROVED: 'स्वीकृत',
    ACTIVE: 'सक्रिय',
    PAID: 'भुगतान पूर्ण',
    RUNNING: 'चल रहा है',
    RESOLVED: 'सुलझाया गया',
    VERIFIED: 'सत्यापित',
    PENDING: 'लंबित',
    OPEN: 'खुला',
    IN_PROGRESS: 'प्रगति पर',
    PAUSED: 'रोका गया',
    REJECTED: 'अस्वीकृत',
    SUSPENDED: 'निलंबित',
    STOPPED: 'बंद',
    CLOSED: 'बंद',
    NONE: 'कोई नहीं'
  };
  const s = String(status || 'NONE');
  let cls = 'badge-slate';
  if (['APPROVED', 'ACTIVE', 'PAID', 'RUNNING', 'RESOLVED', 'VERIFIED'].includes(s)) cls = 'badge-green';
  else if (['PENDING', 'OPEN', 'IN_PROGRESS', 'PAUSED'].includes(s)) cls = 'badge-amber';
  else if (['REJECTED', 'SUSPENDED', 'STOPPED', 'CLOSED'].includes(s)) cls = 'badge-red';
  return <span className={`badge ${cls}`}>{labels[s] || s}</span>;
}

function HindiAssignmentStatusBadge({ status }) {
  const labels = {
    RUNNING: 'चल रहा है',
    ACTIVE: 'सक्रिय',
    PAUSED: 'रोका गया',
    COMPLETED: 'पूर्ण',
    STOPPED: 'बंद',
    EXPIRED: 'समाप्त'
  };
  const s = String(status || 'STOPPED');
  let cls = 'badge-red';
  if (s === 'RUNNING' || s === 'ACTIVE') cls = 'badge-green';
  else if (s === 'PAUSED') cls = 'badge-amber';
  else if (s === 'COMPLETED') cls = 'badge-blue';
  return <span className={`badge ${cls}`}>{labels[s] || s}</span>;
}

function HindiGpsFreshnessBadge({ freshness, showTime = true }) {
  const state = freshness?.state || 'UNAVAILABLE';
  let cls = 'badge-red';
  let dot = '#dc2626';
  let label = 'GPS उपलब्ध नहीं';
  if (state === 'ONLINE') {
    cls = 'badge-green';
    dot = '#16a34a';
    label = 'GPS ऑनलाइन';
  } else if (state === 'STALE') {
    cls = 'badge-amber';
    dot = '#d97706';
    label = 'GPS धीमा';
  }
  return (
    <span className={`badge ${cls}`}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: dot }} />
      {label}
      {showTime && freshness?.last_active_text && state !== 'UNAVAILABLE' ? ` (${freshness.last_active_text})` : ''}
    </span>
  );
}

const INITIAL_MARKETPLACE = [
  {
    id: 'MKT-1',
    title: 'e-Rickshaw (नया)',
    condition: 'नई',
    price: 165000,
    city: 'मुज़फ़्फ़रपुर',
    meta: '2026 · जीरो किमी · लिथियम बैटरी',
    color: '#1d4ed8',
    photo: ''
  },
  {
    id: 'MKT-2',
    title: 'e-Rickshaw (पुरानी)',
    condition: 'पुरानी',
    price: 85000,
    city: 'मुज़फ़्फ़रपुर',
    meta: '2022 · 28,000 किमी',
    color: '#dc2626',
    photo: ''
  },
  {
    id: 'MKT-3',
    title: 'e-Rickshaw (नया)',
    condition: 'नई',
    price: 175000,
    city: 'समस्तीपुर',
    meta: '2026 · हाई रेंज 120 किमी',
    color: '#15803d',
    photo: ''
  }
];

const SERVICE_OPTIONS = [
  { id: 'general', title: 'गाड़ी सर्विस', sub: '(जनरल / फुल)', bg: '#e8f5ec', accent: '#0f766e', icon: 'wrench' },
  { id: 'battery', title: 'बैटरी', sub: 'रिपेयर / बदलें', bg: '#e6f7ea', accent: '#15803d', icon: 'battery' },
  { id: 'tyre', title: 'टायर', sub: '(पंचर / नया)', bg: '#f1f5f9', accent: '#334155', icon: 'wheel' },
  { id: 'brake', title: 'ब्रेक &', sub: 'सस्पेंशन', bg: '#fef2f2', accent: '#dc2626', icon: 'brake' },
  { id: 'charging', title: 'चार्जिंग', sub: '(स्टेशन / घर पर)', bg: '#ecfdf5', accent: '#059669', icon: 'charge' },
  { id: 'insurance', title: 'इंश्योरेंस', sub: '(बीमा)', bg: '#eff6ff', accent: '#16a34a', icon: 'shield' }
];

const HELP_OPTIONS = [
  { id: 'breakdown', label: 'गाड़ी बंद हो गई', category: 'VEHICLE_MAINTENANCE', bg: '#fee2e2', iconColor: '#1d4ed8' },
  { id: 'puncture', label: 'टायर पंचर', category: 'VEHICLE_MAINTENANCE', bg: '#f1f5f9', iconColor: '#0f172a' },
  { id: 'battery', label: 'बैटरी काम नहीं कर रही', category: 'GPS_ISSUE', bg: '#fef3c7', iconColor: '#d97706' },
  { id: 'other', label: 'अन्य समस्या', category: 'OTHER', bg: '#e0f2fe', iconColor: '#0369a1' }
];

const CITIES = ['Lucknow', 'Kanpur', 'Delhi', 'Gurugram', 'मुज़फ़्फ़रपुर', 'समस्तीपुर'];

function VehicleMiniSvg({ color = '#16a34a', size = 64 }) {
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 110 80" fill="none">
      <rect x="14" y="20" width="70" height="38" rx="8" fill={color} />
      <rect x="24" y="8" width="52" height="14" rx="4" fill="#14532d" />
      <rect x="24" y="25" width="22" height="16" rx="3" fill="#e0f2fe" />
      <rect x="52" y="25" width="24" height="16" rx="3" fill="#dcfce7" />
      <circle cx="30" cy="62" r="10" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
      <circle cx="72" cy="62" r="10" fill="#1e293b" stroke="#cbd5e1" strokeWidth="3" />
      <rect x="82" y="34" width="14" height="22" rx="4" fill="#0f172a" />
      <circle cx="90" cy="42" r="4" fill="#facc15" />
    </svg>
  );
}

function ServiceIconSvg({ type, color }) {
  if (type === 'battery') {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="18" height="12" rx="2" />
        <line x1="22" y1="11" x2="22" y2="15" />
        <polyline points="11 10 9 13 13 13 11 16" />
      </svg>
    );
  }
  if (type === 'wheel') {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="3" />
        <line x1="12" y1="3" x2="12" y2="9" />
        <line x1="12" y1="15" x2="12" y2="21" />
        <line x1="3" y1="12" x2="9" y2="12" />
        <line x1="15" y1="12" x2="21" y2="12" />
      </svg>
    );
  }
  if (type === 'brake') {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
        <path d="M19 5a10 10 0 0 1 0 14" />
      </svg>
    );
  }
  if (type === 'charge') {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="3" width="10" height="18" rx="2" />
        <path d="M15 7h2a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <polyline points="10 8 8 12 12 12 10 16" />
      </svg>
    );
  }
  if (type === 'shield') {
    return (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    );
  }
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

export default function PartnerPortal({ onSwitchPortal }) {
  const [session, setSession] = useState(() => getStoredSession('PARTNER'));
  const [authView, setAuthView] = useState('login'); // login | register
  const [loginMode, setLoginMode] = useState('password'); // password | otp
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMsg, setAuthMsg] = useState('');

  const [regForm, setRegForm] = useState({
    full_name: '',
    mobile: '',
    city: 'Lucknow',
    operating_zone: '',
    vehicle_category: 'E_RICKSHAW',
    registration_number: '',
    payout_method: 'UPI',
    upi_id: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: '',
    driver_photo: '',
    vehicle_photo: '',
    identity_doc_photo: '',
    gps_consent_given: true,
    password: ''
  });

  // 8+ Screens & Drawer State matching uploaded Partner Mobile App UI
  const [activePage, setActivePage] = useState('home'); // home | ads | help | services | buysell | buy | sell | vehicle | bookings | favorites | settings
  const [adSubTab, setAdSubTab] = useState('campaigns'); // earnings | campaigns | requests
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');

  const [adsData, setAdsData] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [ticketsData, setTicketsData] = useState({ tickets: [], ad_requests: [], support_tickets: [] });

  // Help / Services / Wallet / Marketplace state
  const [ticketForm, setTicketForm] = useState({ category: 'DAMAGED_COVER', subject: '', description: '' });
  const [selectedServiceIds, setSelectedServiceIds] = useState(['general']);
  const [serviceNote, setServiceNote] = useState('');
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', payout_method: 'UPI', notes: '' });
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const [marketFilter, setMarketFilter] = useState('सभी'); // सभी | नई | पुरानी
  const [marketSearchOpen, setMarketSearchOpen] = useState(false);
  const [marketSearch, setMarketSearch] = useState('');
  const [listings, setListings] = useState(() => {
    try {
      const saved = localStorage.getItem('evijay_partner_listings');
      return saved ? JSON.parse(saved) : INITIAL_MARKETPLACE;
    } catch {
      return INITIAL_MARKETPLACE;
    }
  });
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      const saved = localStorage.getItem('evijay_partner_favs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [sellForm, setSellForm] = useState({
    year: '2024',
    km: '',
    price: '',
    details: '',
    condition: 'पुरानी',
    photo: ''
  });

  // GPS tracking state
  const [gpsQueue, setGpsQueue] = useState([]);
  const [offlineSim, setOfflineSim] = useState(false);
  const [liveMode, setLiveMode] = useState('off'); // off | real | sim
  const [liveTelemetry, setLiveTelemetry] = useState(null);
  const [pointsSavedCount, setPointsSavedCount] = useState(0);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const gpsQueueRef = useRef([]);
  const offlineSimRef = useRef(false);
  const lastSentAtRef = useRef(0);
  const simCursorRef = useRef(null);

  useEffect(() => { gpsQueueRef.current = gpsQueue; }, [gpsQueue]);
  useEffect(() => { offlineSimRef.current = offlineSim; }, [offlineSim]);

  const loadPartnerData = useCallback(async () => {
    if (!session) return;
    try {
      setError('');
      const [a, e, p, t] = await Promise.all([
        apiRequest('PARTNER', '/api/partner/ads'),
        apiRequest('PARTNER', '/api/partner/earnings'),
        apiRequest('PARTNER', '/api/partner/profile'),
        apiRequest('PARTNER', '/api/partner/tickets')
      ]);
      setAdsData(a);
      setEarningsData(e);
      setProfileData(p);
      setTicketsData(t);
    } catch (err) {
      setError(err.message);
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    Promise.all([
      apiRequest('PARTNER', '/api/partner/ads'),
      apiRequest('PARTNER', '/api/partner/earnings'),
      apiRequest('PARTNER', '/api/partner/profile'),
      apiRequest('PARTNER', '/api/partner/tickets')
    ]).then(([a, e, p, t]) => {
      if (!active) return;
      setAdsData(a);
      setEarningsData(e);
      setProfileData(p);
      setTicketsData(t);
      setError('');
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [session]);

  async function handleRequestOtp() {
    setAuthError('');
    setAuthMsg('');
    try {
      const res = await apiRequest(null, '/api/auth/otp/request', {
        method: 'POST',
        body: { portal: 'PARTNER', mobile },
        skipAuth: true
      });
      setDemoOtp(res.demo_otp || '');
      if (res.demo_otp) setOtpCode(res.demo_otp);
      setAuthMsg(`${mobile} पर OTP भेजा गया है`);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function handlePartnerLogin(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = loginMode === 'password'
        ? await apiRequest(null, '/api/auth/partner/login', {
            method: 'POST',
            body: { mobile, password },
            skipAuth: true
          })
        : await apiRequest(null, '/api/auth/otp/verify', {
            method: 'POST',
            body: { portal: 'PARTNER', mobile, otp_code: otpCode },
            skipAuth: true
          });
      saveStoredSession('PARTNER', res);
      setSession(res);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await apiRequest(null, '/api/auth/partner/register', {
        method: 'POST',
        body: regForm,
        skipAuth: true
      });
      setAuthMsg(`पंजीकरण सफल (${res.partner_code} · ${res.vehicle_code})! खाता एडमिन स्वीकृति के लिए लंबित है।`);
      setMobile(regForm.mobile);
      setAuthView('login');
    } catch (err) {
      setAuthError(err.message);
    }
  }

  const intervalSeconds = Math.max(1, Number(profileData?.gps_config?.interval_seconds || 30));
  const activeCity = selectedCity || profileData?.partner?.city || 'Lucknow';
  const areaLabel = profileData?.vehicle?.operating_zone || activeCity;

  const uploadSingleOrQueuedPoint = useCallback(async (point) => {
    setLiveTelemetry({
      lat: point.latitude,
      lng: point.longitude,
      speed: point.speed,
      accuracy: point.accuracy,
      recorded_at: point.recorded_at
    });

    if (offlineSimRef.current || !navigator.onLine) {
      setGpsQueue((q) => [...q, point]);
      return;
    }

    try {
      const allPoints = [...gpsQueueRef.current, point];
      const res = await apiRequest('PARTNER', '/api/partner/gps', {
        method: 'POST',
        body: { points: allPoints }
      });
      setGpsQueue([]);
      setPointsSavedCount((c) => c + (res.uploaded_count || 1));
    } catch (err) {
      setGpsQueue((q) => [...q, point]);
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (!session || liveMode === 'off') return;
    if (!profileData?.partner?.gps_consent_given) return;

    const minMs = intervalSeconds * 1000;

    if (liveMode === 'real') {
      if (!navigator.geolocation) return;
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const now = Date.now();
          if (now - lastSentAtRef.current < minMs - 150) return;
          lastSentAtRef.current = now;
          const speedKmh = pos.coords.speed !== null && pos.coords.speed !== undefined
            ? Number((pos.coords.speed * 3.6).toFixed(1))
            : 0;
          uploadSingleOrQueuedPoint({
            latitude: Number(pos.coords.latitude.toFixed(6)),
            longitude: Number(pos.coords.longitude.toFixed(6)),
            accuracy: Math.round(pos.coords.accuracy || 10),
            speed: speedKmh,
            heading: pos.coords.heading ?? null,
            area_label: areaLabel,
            recorded_at: new Date().toISOString()
          });
        },
        (geoErr) => {
          setError(`मोबाइल GPS त्रुटि: ${geoErr.message}`);
          setLiveMode('off');
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }

    if (liveMode === 'sim') {
      if (!simCursorRef.current) {
        simCursorRef.current = {
          lat: profileData?.vehicle?.last_gps_lat || 26.8467,
          lng: profileData?.vehicle?.last_gps_lng || 80.9462,
          angle: 0
        };
      }
      const timer = setInterval(() => {
        const cur = simCursorRef.current;
        cur.angle += 0.35;
        const stepDeg = 0.00018;
        cur.lat = Number((cur.lat + Math.cos(cur.angle) * stepDeg).toFixed(6));
        cur.lng = Number((cur.lng + Math.sin(cur.angle) * stepDeg).toFixed(6));
        uploadSingleOrQueuedPoint({
          latitude: cur.lat,
          longitude: cur.lng,
          accuracy: 6,
          speed: Math.round(14 + Math.random() * 8),
          area_label: areaLabel,
          recorded_at: new Date().toISOString()
        });
      }, minMs);
      return () => clearInterval(timer);
    }
  }, [session, liveMode, intervalSeconds, areaLabel, profileData?.partner?.gps_consent_given, profileData?.vehicle?.last_gps_lat, profileData?.vehicle?.last_gps_lng, uploadSingleOrQueuedPoint]);

  async function handleLogout() {
    setLiveMode('off');
    setDrawerOpen(false);
    try { await apiRequest('PARTNER', '/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    clearStoredSession('PARTNER');
    setSession(null);
  }

  async function handleRedButtonTap() {
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('PARTNER', '/api/partner/ad-request', {
        method: 'POST',
        body: { notes: 'Partner requested new ad via Partner Mobile App.' }
      });
      setMsg(res.message && /[\u0900-\u097F]/.test(res.message) ? res.message : 'नया विज्ञापन आवेदन सफलतापूर्वक सबमिट हो गया!');
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSendGpsPing(useBrowserGeo = false) {
    setError('');
    setMsg('');
    const buildPoint = (lat, lng, speed) => ({
      latitude: Number(lat.toFixed(5)),
      longitude: Number(lng.toFixed(5)),
      accuracy: 9,
      speed,
      area_label: areaLabel,
      recorded_at: new Date().toISOString()
    });

    let point;
    if (useBrowserGeo && navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 6000 })
        );
        point = buildPoint(pos.coords.latitude, pos.coords.longitude, pos.coords.speed || 12);
      } catch {
        setError('ब्राउज़र लोकेशन उपलब्ध नहीं है; कृपया सिमुलेटेड GPS टेस्ट का उपयोग करें।');
        return;
      }
    } else {
      const baseLat = profileData?.vehicle?.last_gps_lat || 26.8467;
      const baseLng = profileData?.vehicle?.last_gps_lng || 80.9462;
      point = buildPoint(
        baseLat + (Math.random() - 0.5) * 0.004,
        baseLng + (Math.random() - 0.5) * 0.004,
        Math.round(12 + Math.random() * 12)
      );
    }

    if (offlineSim) {
      setGpsQueue((q) => [...q, point]);
      setMsg('ऑफलाइन मोड: GPS लोकेशन लोकल कतार में सेव की गई।');
      return;
    }

    try {
      const allPoints = [...gpsQueue, point];
      const res = await apiRequest('PARTNER', '/api/partner/gps', {
        method: 'POST',
        body: { points: allPoints }
      });
      setGpsQueue([]);
      setMsg(`${res.uploaded_count} GPS लोकेशन अपडेट हो गई!`);
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleFlushQueue() {
    if (gpsQueue.length === 0) return;
    try {
      const res = await apiRequest('PARTNER', '/api/partner/gps', {
        method: 'POST',
        body: { points: gpsQueue }
      });
      setGpsQueue([]);
      setOfflineSim(false);
      setMsg(`कतार में सेव ${res.uploaded_count} GPS पॉइंट सफलतापूर्वक अपलोड हो गए!`);
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleConsentToggle(consent) {
    try {
      await apiRequest('PARTNER', '/api/partner/gps-consent', {
        method: 'POST',
        body: { consent_given: consent }
      });
      setMsg(consent ? 'GPS लोकेशन शेयरिंग चालू कर दी गई है' : 'GPS लोकेशन शेयरिंग रोक दी गई है');
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleIntervalChange(sec) {
    try {
      await apiRequest('PARTNER', '/api/partner/gps-consent', {
        method: 'POST',
        body: { consent_given: profileData?.partner?.gps_consent_given, gps_interval_seconds: Number(sec) }
      });
      setMsg(`GPS अपडेट समय अंतराल ${sec} सेकंड सेट किया गया`);
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function submitTicketDirect({ category = 'OTHER', subject, description = '', priority = 'MEDIUM' }) {
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('PARTNER', '/api/partner/tickets', {
        method: 'POST',
        body: { category, subject, description, priority }
      });
      setMsg(`अनुरोध दर्ज हो गया (${res.ticket.ticket_code})`);
      loadPartnerData();
      return res.ticket;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }

  async function handleCreateTicket(e) {
    e.preventDefault();
    const ok = await submitTicketDirect(ticketForm);
    if (ok) {
      setTicketForm({ category: 'DAMAGED_COVER', subject: '', description: '' });
    }
  }

  async function handleBookService() {
    const names = SERVICE_OPTIONS.filter((s) => selectedServiceIds.includes(s.id)).map((s) => `${s.title} ${s.sub}`);
    if (names.length === 0) {
      setError('कृपया कम से कम एक सर्विस चुनें।');
      return;
    }
    const ok = await submitTicketDirect({
      category: 'VEHICLE_MAINTENANCE',
      subject: `सर्विस बुकिंग (${hindiCity(activeCity)}): ${names.join(', ')}`,
      description: serviceNote || `पार्टनर ऐप से सर्विस बुकिंग (${hindiCity(activeCity)})`,
      priority: 'HIGH'
    });
    if (ok) {
      setServiceNote('');
      setActivePage('bookings');
    }
  }

  async function handleRequestWithdrawal(e) {
    e.preventDefault();
    if (submittingWithdraw) return;
    setError('');
    setMsg('');
    const amt = Number(withdrawForm.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('कृपया ₹0 से अधिक की सही निकासी राशि दर्ज करें।');
      return;
    }
    setSubmittingWithdraw(true);
    try {
      const key = `WDR-${Date.now()}-${amt}`;
      const res = await apiRequest('PARTNER', '/api/partner/withdrawals', {
        method: 'POST',
        body: {
          amount: amt,
          payout_method: withdrawForm.payout_method,
          notes: withdrawForm.notes,
          idempotency_key: key
        }
      });
      setMsg(`निकासी अनुरोध (${res.withdrawal.withdrawal_code}) ${formatCurrency(res.withdrawal.amount)} के लिए सबमिट हो गया।`);
      setWithdrawForm({ amount: '', payout_method: profileData?.partner?.payout_method || 'UPI', notes: '' });
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingWithdraw(false);
    }
  }

  function toggleFavorite(id) {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem('evijay_partner_favs', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }

  function handlePublishSell(e) {
    e.preventDefault();
    setError('');
    const priceNum = Number(sellForm.price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('कृपया सही कीमत दर्ज करें।');
      return;
    }
    const newItem = {
      id: `MKT-${Date.now()}`,
      title: `e-Rickshaw (${sellForm.condition})`,
      condition: sellForm.condition,
      price: priceNum,
      city: activeCity,
      meta: `${sellForm.year} · ${sellForm.km ? `${sellForm.km} किमी` : 'Verified'} ${sellForm.details ? `· ${sellForm.details}` : ''}`,
      color: '#15803d',
      photo: sellForm.photo
    };
    const nextListings = [newItem, ...listings];
    setListings(nextListings);
    try { localStorage.setItem('evijay_partner_listings', JSON.stringify(nextListings)); } catch { /* ignore */ }
    setSellForm({ year: '2024', km: '', price: '', details: '', condition: 'पुरानी', photo: '' });
    setMsg('आपकी गाड़ी की लिस्टिंग प्रकाशित हो गई!');
    setActivePage('buy');
  }

  function goTo(page, subTab = null) {
    setDrawerOpen(false);
    setError('');
    setMsg('');
    setActivePage(page);
    if (subTab) setAdSubTab(subTab);
  }

  // LOGIN / REGISTER SCREEN
  if (!session) {
    return (
      <div className="partner-app-shell">
        <div className="partner-app-top-green">
          <div className="partner-app-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>eVijay पार्टनर ऐप</div>
              <div style={{ fontSize: 11.5, opacity: 0.9 }}>हर e-Rickshaw के साथ • ड्राइवर और मालिक ऐप</div>
            </div>
            <button type="button" className="btn btn-sm" style={{ background: '#ffffff', color: '#0b5d27', borderColor: '#ffffff' }} onClick={() => onSwitchPortal('/')}>
              सभी पोर्टल
            </button>
          </div>
        </div>

        <div className="partner-app-body">
          <div className="partner-auth-inner">
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, background: authView === 'login' ? '#147a35' : '#fff', color: authView === 'login' ? '#fff' : '#111827', borderColor: '#147a35' }}
                onClick={() => setAuthView('login')}
              >
                पार्टनर लॉगिन
              </button>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, background: authView === 'register' ? '#147a35' : '#fff', color: authView === 'register' ? '#fff' : '#111827', borderColor: '#147a35' }}
                onClick={() => setAuthView('register')}
              >
                नया रजिस्ट्रेशन
              </button>
            </div>

            {authError && <div className="alert-banner alert-error">{authError}</div>}
            {authMsg && <div className="alert-banner alert-success">{authMsg}</div>}

            {authView === 'login' ? (
              <div className="card">
                <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                  <button type="button" className={`btn btn-sm ${loginMode === 'password' ? 'btn-success' : ''}`} onClick={() => setLoginMode('password')}>मोबाइल + पासवर्ड</button>
                  <button type="button" className={`btn btn-sm ${loginMode === 'otp' ? 'btn-success' : ''}`} onClick={() => setLoginMode('otp')}>मोबाइल + OTP</button>
                </div>
                <form onSubmit={handlePartnerLogin}>
                  <div className="field"><label>पंजीकृत मोबाइल नंबर</label><input className="input" required placeholder="पंजीकृत मोबाइल नंबर दर्ज करें" value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
                  {loginMode === 'password' ? (
                    <div className="field"><label>पासवर्ड</label><input className="input" type="password" required placeholder="पासवर्ड दर्ज करें" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                  ) : (
                    <>
                      <button type="button" className="btn btn-sm" style={{ marginBottom: 10, width: '100%' }} onClick={handleRequestOtp}>OTP भेजें</button>
                      {demoOtp && <div className="alert-banner alert-info">डेमो OTP: <strong>{demoOtp}</strong></div>}
                      <div className="field"><label>6 अंकों का OTP</label><input className="input" required placeholder="6 अंकों का OTP दर्ज करें" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} /></div>
                    </>
                  )}
                  <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 11, background: '#147a35', borderColor: '#147a35' }}>
                    eVijay पार्टनर में लॉगिन करें
                  </button>
                </form>
              </div>
            ) : (
              <div className="card">
                <form onSubmit={handleRegister}>
                  <div className="field"><label>ड्राइवर / गाड़ी मालिक का पूरा नाम *</label><input className="input" required placeholder="पूरा नाम लिखें" value={regForm.full_name} onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })} /></div>
                  <div className="field"><label>मोबाइल नंबर *</label><input className="input" required placeholder="10 अंकों का मोबाइल नंबर" value={regForm.mobile} onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })} /></div>
                  <div className="field">
                    <label>गाड़ी की श्रेणी *</label>
                    <select className="select" value={regForm.vehicle_category} onChange={(e) => setRegForm({ ...regForm, vehicle_category: e.target.value })}>
                      <option value="E_RICKSHAW">E-Rickshaw (ई-रिक्शा)</option>
                      <option value="TAXI_CAB">Taxi / Cab (टैक्सी / कैब)</option>
                    </select>
                  </div>
                  <div className="field"><label>गाड़ी रजिस्ट्रेशन नंबर *</label><input className="input" required value={regForm.registration_number} onChange={(e) => setRegForm({ ...regForm, registration_number: e.target.value })} placeholder="उदा. UP32ER7788" /></div>
                  <div className="grid-2">
                    <div className="field"><label>शहर *</label><input className="input" required placeholder="शहर का नाम" value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} /></div>
                    <div className="field"><label>चलने का क्षेत्र (रूट)</label><input className="input" placeholder="उदा. चारबाग / हज़रतगंज" value={regForm.operating_zone} onChange={(e) => setRegForm({ ...regForm, operating_zone: e.target.value })} /></div>
                  </div>
                  <div className="field"><label>UPI आईडी (सुरक्षित)</label><input className="input" value={regForm.upi_id} onChange={(e) => setRegForm({ ...regForm, upi_id: e.target.value })} placeholder="उदा. driver@upi" /></div>
                  <div className="field"><label>गाड़ी की फोटो</label><input className="input" type="file" accept="image/*" onChange={async (e) => {
                    if (e.target.files?.[0]) setRegForm({ ...regForm, vehicle_photo: await fileToDataUrl(e.target.files[0]) });
                  }} /></div>
                  <div className="field"><label>पासवर्ड बनाएं *</label><input className="input" type="password" required value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} placeholder="लॉगिन पासवर्ड दर्ज करें" /></div>
                  <div style={{ background: '#e6f4ea', padding: 10, borderRadius: 8, fontSize: 11, marginBottom: 12 }}>
                    <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <input type="checkbox" checked={regForm.gps_consent_given} onChange={(e) => setRegForm({ ...regForm, gps_consent_given: e.target.checked })} />
                      <span>मैं सक्रिय विज्ञापन अभियान के दौरान eVijay Ads द्वारा गाड़ी की लाइव GPS लोकेशन साझा करने की सहमति देता हूँ।</span>
                    </label>
                  </div>
                  <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 11, background: '#147a35', borderColor: '#147a35' }}>एडमिन स्वीकृति के लिए सबमिट करें</button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currentAd = adsData?.current_ad;
  const uiState = adsData?.ui_state;
  const summary = earningsData?.summary;
  const curEarning = earningsData?.current_ad_earning;
  const totalDays = curEarning?.total_valid_days || currentAd?.total_valid_days || 0;
  const doneDays = curEarning?.completed_days ?? currentAd?.active_days ?? 0;
  const leftDays = curEarning?.remaining_days ?? Math.max(0, totalDays - doneDays);
  const progressPct = totalDays > 0 ? Math.min(100, Math.round((doneDays / totalDays) * 100)) : 0;

  const pageTitles = {
    ads: 'विज्ञापन (Ad)',
    help: 'तुरंत मदद',
    services: 'सर्विसेज',
    buysell: 'खरीदें / बेचें',
    buy: 'गाड़ी खरीदें',
    sell: 'गाड़ी बेचें',
    vehicle: 'मेरी गाड़ी व लाइव GPS',
    bookings: 'मेरी बुकिंग (सर्विस)',
    favorites: 'मेरी पसंद',
    settings: 'सेटिंग'
  };

  const filteredListings = listings.filter((item) => {
    if (marketFilter !== 'सभी' && item.condition !== marketFilter) return false;
    if (marketSearch.trim()) {
      const q = marketSearch.toLowerCase();
      return item.title.toLowerCase().includes(q) || item.city.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q);
    }
    return true;
  });

  const favListings = listings.filter((l) => favoriteIds.includes(l.id));

  return (
    <div className="partner-app-shell">
      {/* Screen 1 Header (White Brand + City Pill) vs Inner Green Back Headers */}
      {activePage === 'home' ? (
        <header className="partner-app-top-white">
          <div className="partner-app-inner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                aria-label="Menu"
                onClick={() => setDrawerOpen(true)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 6, color: '#111827', display: 'flex', alignItems: 'center' }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>

              <div style={{ textAlign: 'center' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 900, fontSize: 19, color: '#0f172a', letterSpacing: '-0.02em' }}>
                  <span style={{ color: '#147a35', fontWeight: 900 }}>e</span>Vijay
                </div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: '#374151', marginTop: -2 }}>हर e-Rickshaw के साथ</div>
              </div>

              <button
                type="button"
                aria-label="Notifications"
                onClick={() => goTo('bookings')}
                style={{ position: 'relative', border: 'none', background: 'transparent', cursor: 'pointer', padding: 6, color: '#111827' }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {ticketsData.tickets.length > 0 && (
                  <span style={{ position: 'absolute', top: 3, right: 3, width: 9, height: 9, borderRadius: '50%', background: '#dc2626', border: '1.5px solid #fff' }} />
                )}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#f3f7f4', border: '1px solid #cbd5e1', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, color: '#111827' }}>
                <span style={{ color: '#147a35' }}>📍</span>
                <select
                  value={activeCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  style={{ border: 'none', background: 'transparent', fontWeight: 700, fontSize: 12, color: '#111827', outline: 'none' }}
                >
                  {Array.from(new Set([activeCity, ...CITIES])).map((c) => (
                    <option key={c} value={c}>{hindiCity(c)}</option>
                  ))}
                </select>
              </div>
              {adsData?.vehicle?.gps_freshness && (
                <HindiGpsFreshnessBadge freshness={adsData.vehicle.gps_freshness} showTime={false} />
              )}
            </div>
          </div>
        </header>
      ) : (
        <header className="partner-app-top-green">
          <div className="partner-app-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                type="button"
                aria-label="Back"
                onClick={() => goTo(activePage === 'buy' || activePage === 'sell' ? 'buysell' : 'home')}
                style={{ border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
              </button>
              <strong style={{ fontSize: 17, color: '#ffffff' }}>{pageTitles[activePage] || 'eVijay'}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {activePage === 'buy' && (
                <button
                  type="button"
                  onClick={() => setMarketSearchOpen((s) => !s)}
                  style={{ border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                </button>
              )}
              {activePage === 'services' && (
                <span style={{ background: '#ffffff', color: '#111827', borderRadius: 999, padding: '3px 10px', fontSize: 11.5, fontWeight: 700 }}>
                  📍 {hindiCity(activeCity)}
                </span>
              )}
              <button
                type="button"
                aria-label="Open Menu"
                onClick={() => setDrawerOpen(true)}
                style={{ border: 'none', background: 'rgba(255,255,255,0.16)', color: '#fff', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Container */}
      <main className="partner-app-body">
        <div className="partner-app-inner">
          {error && <div className="alert-banner alert-error">{error}</div>}
          {msg && <div className="alert-banner alert-success">{msg}</div>}

          {adsData?.partner_approval_status === 'PENDING' && (
            <div className="alert-banner alert-info">
              <strong>खाता एडमिन स्वीकृति के लिए लंबित है:</strong> एडमिन द्वारा स्वीकृति मिलने के बाद आपका विज्ञापन शुरू हो जाएगा।
            </div>
          )}

          {/* PAGE 1: HOME */}
          {activePage === 'home' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Promo Ad Hero Card */}
              <div className="partner-hero-ad">
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.25 }}>
                    विज्ञापन लगाएँ और अतिरिक्त कमाई करें
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.88, marginTop: 4 }}>
                    {currentAd ? `चल रहा अभियान: ${currentAd.brand_name || currentAd.campaign_name}` : 'हर दिन फिक्स्ड कमाई सीधे आपके बैंक/UPI में'}
                  </div>
                  <button
                    type="button"
                    onClick={() => goTo('ads', 'campaigns')}
                    style={{
                      marginTop: 12,
                      background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
                      color: '#064e24',
                      border: 'none',
                      borderRadius: 999,
                      padding: '8px 16px',
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: 'pointer'
                    }}
                  >
                    {currentAd ? 'मेरा Ad देखें >' : 'अभी आवेदन करें >'}
                  </button>
                </div>
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  {currentAd?.artwork_url ? (
                    <img src={currentAd.artwork_url} alt="" style={{ width: 84, height: 84, borderRadius: '50%', border: '3px solid #facc15', objectFit: 'cover' }} />
                  ) : (
                    <VehicleMiniSvg color="#1e40af" size={96} />
                  )}
                </div>
              </div>

              {/* 2x2 Quick Action Tiles (4 columns on tablet) */}
              <div className="partner-action-grid">
                <button type="button" className="partner-action-tile" style={{ background: '#fee2e2' }} onClick={() => goTo('help')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  </div>
                  <span>तुरंत मदद<br /><span style={{ fontSize: 12, color: '#dc2626' }}>(SOS)</span></span>
                </button>

                <button type="button" className="partner-action-tile" style={{ background: '#dcfce7' }} onClick={() => goTo('services')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#147a35', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <ServiceIconSvg type="wrench" color="#147a35" />
                  </div>
                  <span>गाड़ी सर्विस</span>
                </button>

                <button type="button" className="partner-action-tile" style={{ background: '#fef3c7' }} onClick={() => goTo('ads', 'earnings')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
                  </div>
                  <span>Ad से कमाई</span>
                </button>

                <button type="button" className="partner-action-tile" style={{ background: '#dbeafe' }} onClick={() => goTo('buysell')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0369a1', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                  </div>
                  <span>खरीदें / बेचें</span>
                </button>
              </div>

              {/* Monthly Earnings Green Bar */}
              <button
                type="button"
                onClick={() => goTo('ads', 'earnings')}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #0b5d27 0%, #16803c 100%)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 14,
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  boxShadow: '0 6px 16px rgba(20, 122, 53, 0.22)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: 12, opacity: 0.9, fontWeight: 600 }}>इस महीने की कमाई · उपलब्ध शेष: {formatCurrency(summary?.available_balance ?? 0)}</div>
                    <div style={{ fontSize: 22, fontWeight: 900 }}>{formatCurrency(summary?.monthly_earned ?? summary?.total_earnings ?? 0)}</div>
                  </div>
                </div>
                <span style={{ fontSize: 20, fontWeight: 800 }}>›</span>
              </button>

              {/* Quick Live GPS & Active Ad Status Strip */}
              <div className="partner-two-col">
                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>मेरी गाड़ी ({adsData?.vehicle?.vehicle_code || '—'})</strong>
                    <button type="button" className="btn btn-sm" onClick={() => goTo('vehicle')}>GPS कंट्रोल →</button>
                  </div>
                  <div style={{ fontSize: 12, color: '#4b5563' }}>
                    {adsData?.vehicle?.registration_number || 'लंबित'} · विज्ञापन कवर: <strong>{hindiCoverStatus(adsData?.vehicle?.physical_cover_status)}</strong>
                  </div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>वर्तमान विज्ञापन स्थिति</strong>
                    <span className={`badge ${uiState?.color === 'GREEN' ? 'badge-green' : 'badge-red'}`}>
                      {uiState?.color === 'GREEN' ? 'चल रहा है' : 'कोई सक्रिय Ad नहीं'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#4b5563' }}>
                    {currentAd
                      ? `${currentAd.brand_name || currentAd.client_name} · ₹${currentAd.partner_daily_rate}/दिन (${leftDays} दिन बाकी)`
                      : 'अभी गाड़ी पर कोई सक्रिय विज्ञापन नहीं है।'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAGE 2: AD (विज्ञापन) -> मेरी कमाई | अभियान | आवेदन */}
          {activePage === 'ads' && adsData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="partner-subtabs">
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'earnings' ? 'active' : ''}`} onClick={() => setAdSubTab('earnings')}>मेरी कमाई</button>
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'campaigns' ? 'active' : ''}`} onClick={() => setAdSubTab('campaigns')}>अभियान</button>
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'requests' ? 'active' : ''}`} onClick={() => setAdSubTab('requests')}>आवेदन</button>
              </div>

              {/* Monthly Earnings Card */}
              <div className="card" style={{ padding: 14, background: '#dcfce7', borderColor: '#bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: '#147a35', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#166534' }}>इस महीने की कमाई</div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#064e24' }}>{formatCurrency(summary?.monthly_earned ?? summary?.total_earnings ?? 0)}</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 12 }}>
                  <div style={{ color: '#166534', fontWeight: 700 }}>उपलब्ध वॉलेट</div>
                  <strong style={{ fontSize: 16, color: '#064e24' }}>{formatCurrency(summary?.available_balance ?? 0)}</strong>
                </div>
              </div>

              {adSubTab === 'campaigns' && (
                <>
                  <div style={{ fontWeight: 800, fontSize: 14, color: '#111827' }}>मेरी गाड़ी पर वर्तमान Ad</div>
                  {uiState?.color === 'GREEN' && currentAd ? (
                    <div className="card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                        {currentAd.artwork_url ? (
                          <img src={currentAd.artwork_url} alt={currentAd.creative_title} style={{ width: 92, height: 92, borderRadius: 12, objectFit: 'cover', border: '2px solid #147a35' }} />
                        ) : (
                          <VehicleMiniSvg color="#147a35" size={92} />
                        )}
                        <div style={{ flex: 1, minWidth: 180 }}>
                          <div style={{ fontWeight: 800, fontSize: 16 }}>{currentAd.brand_name || currentAd.client_name}</div>
                          <div style={{ fontSize: 13, color: '#374151', fontWeight: 600 }}>{currentAd.campaign_name}</div>
                          {Array.isArray(currentAd.ad_spaces) && currentAd.ad_spaces.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                              {currentAd.ad_spaces.map((sp) => (
                                <span key={sp} className="badge badge-blue" style={{ fontSize: 10 }}>{hindiAdSpace(sp)}</span>
                              ))}
                            </div>
                          )}
                          <div style={{ display: 'inline-block', marginTop: 8, padding: '4px 12px', borderRadius: 999, background: '#147a35', color: '#fff', fontSize: 12, fontWeight: 800 }}>
                            {leftDays} दिन बाकी ({formatCurrency(currentAd.partner_daily_rate)}/दिन)
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #e5ede7' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                          <span>पूर्ण दिन: <strong>{doneDays}</strong> / {totalDays || doneDays} दिन</span>
                          <span>कुल कमाई: <strong style={{ color: '#147a35' }}>{formatCurrency(currentAd.earned_amount)}</strong></span>
                        </div>
                        <div className="partner-progress-track">
                          <div className="partner-progress-fill" style={{ width: `${progressPct}%` }} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="card" style={{ padding: 14, borderColor: '#fecaca', background: '#fef2f2' }}>
                      <div style={{ fontWeight: 800, color: '#991b1b', marginBottom: 4 }}>कोई विज्ञापन सक्रिय नहीं है</div>
                      <div style={{ fontSize: 12.5, color: '#7f1d1d' }}>
                        {uiState?.open_request
                          ? 'आपका नया Ad आवेदन प्राप्त हो गया है। एडमिन जल्द विज्ञापन असाइन करेंगे।'
                          : 'आपकी गाड़ी पर अभी कोई विज्ञापन नहीं चल रहा है। नीचे दिए बटन से आवेदन करें।'}
                      </div>
                    </div>
                  )}

                  <div style={{ fontWeight: 800, fontSize: 14, color: '#111827', marginTop: 4 }}>पिछले / उपलब्ध विज्ञापन अभियान</div>
                  <div className="partner-two-col">
                    <div style={{ background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)', color: '#fff', borderRadius: 14, padding: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.9 }}>ई-रिक्शा फुल रैप</div>
                      <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>लोकल ब्रांड अभियान</div>
                      <div style={{ marginTop: 8, display: 'inline-block', background: '#fff', color: '#b91c1c', padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800 }}>
                        ₹ 4,000 / माह तक
                      </div>
                    </div>
                    <div style={{ background: 'linear-gradient(135deg, #7e22ce 0%, #581c87 100%)', color: '#fff', borderRadius: 14, padding: 14 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.9 }}>टैक्सी / कैब व साइड पैनल</div>
                      <div style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>मेट्रो सिटी अभियान</div>
                      <div style={{ marginTop: 8, display: 'inline-block', background: '#fff', color: '#6b21a8', padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 800 }}>
                        ₹ 2,500+ / माह
                      </div>
                    </div>
                  </div>

                  {adsData.previous_ads.length > 0 && (
                    <div className="card" style={{ padding: 12 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>पिछले विज्ञापन ({adsData.previous_ads.length})</h4>
                      {adsData.previous_ads.map((pa) => (
                        <div key={pa.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{pa.brand_name || pa.campaign_name}</strong>
                            <HindiAssignmentStatusBadge status={pa.status} />
                          </div>
                          <div style={{ color: '#4b5563' }}>{formatDate(pa.start_at)} → {formatDate(pa.actual_end_at)} · {pa.active_days} दिन · {formatCurrency(pa.earned_amount)}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-success"
                    style={{ width: '100%', padding: 13, fontSize: 15, fontWeight: 800, borderRadius: 12, background: '#147a35', borderColor: '#147a35' }}
                    disabled={!uiState?.request_button_enabled}
                    onClick={handleRedButtonTap}
                  >
                    {uiState?.color === 'GREEN'
                      ? 'Ad अभी चल रहा है'
                      : uiState?.open_request
                        ? `आवेदन प्राप्त हुआ (${uiState.open_request.ticket_code})`
                        : '+ Ad के लिए आवेदन करें'}
                  </button>
                </>
              )}

              {adSubTab === 'earnings' && earningsData && summary && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="partner-kpi-grid">
                    <div className="stat-card" style={{ padding: 12, borderLeft: '4px solid #147a35' }}>
                      <div className="stat-label">कुल कमाई</div>
                      <div className="stat-value" style={{ fontSize: 19 }}>{formatCurrency(summary.total_earnings ?? summary.gross_earned)}</div>
                      <div className="stat-sub">पूर्ण दिनों की कमाई</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12, borderLeft: '4px solid #16a34a' }}>
                      <div className="stat-label">उपलब्ध बैलेंस</div>
                      <div className="stat-value" style={{ fontSize: 19, color: '#147a35' }}>{formatCurrency(summary.available_balance)}</div>
                      <div className="stat-sub">निकासी के लिए तैयार</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">निकाली गई राशि</div>
                      <div className="stat-value" style={{ fontSize: 18 }}>{formatCurrency(summary.withdrawn_amount ?? summary.paid_amount)}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">लंबित निकासी</div>
                      <div className="stat-value" style={{ fontSize: 18, color: '#b45309' }}>{formatCurrency(summary.pending_withdrawal)}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">आगामी कमाई</div>
                      <div className="stat-value" style={{ fontSize: 18, color: '#4b5563' }}>{formatCurrency(summary.future_earning)}</div>
                      <div className="stat-sub">अभी निकासी योग्य नहीं</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">सक्रिय विज्ञापन व दिन</div>
                      <div className="stat-value" style={{ fontSize: 18 }}>{summary.active_advertisements ?? 0} सक्रिय</div>
                      <div className="stat-sub">{summary.completed_days ?? 0} दिन पूर्ण · {summary.remaining_days ?? 0} दिन बाकी</div>
                    </div>
                  </div>

                  {/* Withdraw Request Form */}
                  <div className="card" style={{ padding: 14 }}>
                    <h4 className="card-title" style={{ marginBottom: 6 }}>बैंक / UPI में पैसे निकालें</h4>
                    <div style={{ fontSize: 12, color: '#4b5563', marginBottom: 10 }}>
                      खाता: <strong>{profileData?.partner?.payout_masked || 'रजिस्टर्ड खाता'}</strong> · अधिकतम: <strong style={{ color: '#147a35' }}>{formatCurrency(summary.available_balance)}</strong>
                    </div>
                    <form onSubmit={handleRequestWithdrawal}>
                      <div className="grid-2" style={{ gap: 8 }}>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>राशि (₹)</label>
                          <input
                            className="input"
                            type="number"
                            min="1"
                            max={Math.max(0, Number(summary.available_balance || 0))}
                            required
                            placeholder="राशि दर्ज करें"
                            value={withdrawForm.amount}
                            onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                          />
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>भुगतान माध्यम</label>
                          <select className="select" value={withdrawForm.payout_method} onChange={(e) => setWithdrawForm({ ...withdrawForm, payout_method: e.target.value })}>
                            <option value="UPI">UPI</option>
                            <option value="BANK">बैंक खाता</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="btn btn-success"
                        style={{ width: '100%', background: '#147a35', borderColor: '#147a35' }}
                        disabled={submittingWithdraw || Number(summary.available_balance || 0) <= 0}
                      >
                        {submittingWithdraw ? 'सबमिट हो रहा है...' : 'निकासी का अनुरोध भेजें'}
                      </button>
                    </form>
                  </div>

                  {/* Ad-Wise Earnings + Withdrawal History */}
                  <div className="partner-two-col">
                    <div className="card" style={{ padding: 14 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>विज्ञापन-वार कमाई ({(summary.ad_wise_earnings || []).length})</h4>
                      {(summary.ad_wise_earnings || []).map((ad) => (
                        <div key={ad.assignment_id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{ad.shop_name || ad.campaign_name}</strong>
                            <HindiAssignmentStatusBadge status={ad.status} />
                          </div>
                          <div style={{ color: '#4b5563' }}>{ad.campaign_name} · ₹{ad.driver_payment_per_day}/दिन</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                            <span>पूर्ण: <strong>{ad.completed_days} दिन</strong> / {ad.total_valid_days} दिन</span>
                            <span>कमाई: <strong style={{ color: '#147a35' }}>{formatCurrency(ad.earned_to_date)}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="card" style={{ padding: 14 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>निकासी इतिहास ({(earningsData.withdrawals || []).length})</h4>
                      {(earningsData.withdrawals || []).length === 0 ? (
                        <div style={{ fontSize: 12, color: '#64748b' }}>अभी तक कोई निकासी अनुरोध नहीं किया गया है।</div>
                      ) : (
                        (earningsData.withdrawals || []).map((w) => (
                          <div key={w.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <strong>{formatCurrency(w.amount)} ({(w.payment_method || w.payout_method) === 'BANK' ? 'बैंक खाता' : 'UPI'})</strong>
                              <HindiApprovalBadge status={w.status} />
                            </div>
                            <div style={{ color: '#64748b', fontSize: 11 }}>{w.withdrawal_code} · {formatDateTime(w.requested_at)}</div>
                            {w.transaction_id && <div style={{ color: '#147a35', fontSize: 11 }}>लेन-देन आईडी: {w.transaction_id}</div>}
                            {w.status === 'REJECTED' && w.rejection_reason && <div style={{ color: '#b91c1c', fontSize: 11 }}>अस्वीकृत कारण: {w.rejection_reason}</div>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {adSubTab === 'requests' && (
                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <h4 className="card-title" style={{ margin: 0 }}>Ad आवेदन</h4>
                    <button
                      type="button"
                      className="btn btn-sm btn-success"
                      style={{ background: '#147a35', borderColor: '#147a35' }}
                      disabled={!uiState?.request_button_enabled}
                      onClick={handleRedButtonTap}
                    >
                      + नया आवेदन भेजें
                    </button>
                  </div>
                  {ticketsData.ad_requests.length === 0 ? (
                    <div className="empty-state">अभी कोई Ad आवेदन नहीं है। ऊपर बटन दबाकर आवेदन करें।</div>
                  ) : (
                    ticketsData.ad_requests.map((r) => (
                      <div key={r.id} style={{ padding: '9px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12.5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{r.ticket_code}</strong>
                          <HindiApprovalBadge status={r.status} />
                        </div>
                        <div style={{ color: '#374151', marginTop: 2 }}>{r.subject}</div>
                        <div style={{ color: '#64748b', fontSize: 11 }}>{formatDateTime(r.created_at)}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* PAGE 3: HELP / SOS (तुरंत मदद) */}
          {activePage === 'help' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <a
                href={`tel:${profileData?.support_phone || '+91-9876543210'}`}
                style={{
                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                  color: '#ffffff',
                  borderRadius: 16,
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textDecoration: 'none',
                  boxShadow: '0 8px 20px rgba(220, 38, 38, 0.28)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.1 }}>SOS</div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>अभी कॉल करें ({profileData?.support_phone || '+91-9876543210'})</div>
                  </div>
                </div>
                <span style={{ fontSize: 26 }}>🚨</span>
              </a>

              <div style={{ fontWeight: 800, fontSize: 15, textAlign: 'center', color: '#111827' }}>
                आपको किस तरह की मदद चाहिए?
              </div>

              <div className="partner-action-grid">
                {HELP_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="partner-action-tile"
                    style={{ background: opt.bg }}
                    onClick={() => setTicketForm({ category: opt.category, subject: opt.label, description: `Reported from SOS Help screen (${activeCity})` })}
                  >
                    <ServiceIconSvg type={opt.id === 'puncture' ? 'wheel' : opt.id === 'battery' ? 'battery' : 'wrench'} color={opt.iconColor} />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>

              <div className="card" style={{ padding: 14 }}>
                <h4 className="card-title" style={{ marginBottom: 8 }}>सपोर्ट टिकट भेजें</h4>
                <form onSubmit={handleCreateTicket}>
                  <div className="grid-2" style={{ gap: 8 }}>
                    <div className="field">
                      <label>समस्या का प्रकार</label>
                      <select className="select" value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}>
                        <option value="DAMAGED_COVER">विज्ञापन कवर क्षतिग्रस्त है</option>
                        <option value="REMOVED_COVER">कवर हट गया / खो गया</option>
                        <option value="GPS_ISSUE">GPS / बैटरी समस्या</option>
                        <option value="VEHICLE_MAINTENANCE">गाड़ी बंद / सर्विस</option>
                        <option value="PAYMENT_QUERY">पेमेंट की जानकारी</option>
                        <option value="OTHER">अन्य समस्या</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>समस्या का संक्षिप्त विवरण *</label>
                      <input className="input" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="समस्या लिखें..." />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-success" style={{ width: '100%', background: '#147a35', borderColor: '#147a35' }}>
                    मदद अनुरोध भेजें
                  </button>
                </form>
              </div>

              <button
                type="button"
                className="btn"
                style={{ width: '100%', padding: 12, borderRadius: 999, borderColor: '#147a35', color: '#147a35', fontWeight: 800, background: '#ffffff' }}
                onClick={() => goTo('services')}
              >
                📍 नज़दीकी सर्विस पार्टनर देखें ›
              </button>
            </div>
          )}

          {/* PAGE 4: SERVICES (सर्विसेज) */}
          {activePage === 'services' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="partner-services-grid">
                {SERVICE_OPTIONS.map((srv) => {
                  const selected = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      className="partner-action-tile"
                      style={{
                        background: srv.bg,
                        border: selected ? '2.5px solid #147a35' : '1px solid rgba(15,23,42,0.08)'
                      }}
                      onClick={() =>
                        setSelectedServiceIds((prev) =>
                          prev.includes(srv.id) ? prev.filter((x) => x !== srv.id) : [...prev, srv.id]
                        )
                      }
                    >
                      <ServiceIconSvg type={srv.icon} color={srv.accent} />
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 800 }}>{srv.title}</div>
                        <div style={{ fontSize: 11.5, color: '#374151', fontWeight: 600 }}>{srv.sub}</div>
                      </div>
                      {selected && <span className="badge badge-green" style={{ fontSize: 10 }}>चुना गया</span>}
                    </button>
                  );
                })}
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div className="field" style={{ marginBottom: 10 }}>
                  <label>अतिरिक्त जानकारी / समय (वैकल्पिक)</label>
                  <input className="input" placeholder="जैसे: कल सुबह 10 बजे सर्विस चाहिए" value={serviceNote} onChange={(e) => setServiceNote(e.target.value)} />
                </div>
                <button
                  type="button"
                  className="btn btn-success"
                  style={{ width: '100%', padding: 13, fontSize: 15, fontWeight: 800, borderRadius: 12, background: '#147a35', borderColor: '#147a35' }}
                  onClick={handleBookService}
                >
                  📅 सर्विस बुक करें ({selectedServiceIds.length})
                </button>
              </div>
            </div>
          )}

          {/* PAGE 5: BUY / SELL HUB (खरीदें / बेचें) */}
          {activePage === 'buysell' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: 'linear-gradient(135deg, #dcfce7 0%, #f0fdf4 100%)', borderRadius: 16, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #bbf7d0' }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 18, color: '#064e24' }}>e-Rickshaw & Cab बाज़ार</div>
                  <div style={{ fontSize: 12.5, color: '#166534' }}>नई और पुरानी गाड़ियों की सीधी खरीद-बिक्री</div>
                </div>
                <VehicleMiniSvg color="#147a35" size={96} />
              </div>

              <div className="partner-two-col">
                <button
                  type="button"
                  onClick={() => goTo('buy')}
                  style={{
                    background: '#e6f4ea',
                    border: '1px solid #bbf7d0',
                    borderRadius: 16,
                    padding: 18,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <VehicleMiniSvg color="#1d4ed8" size={76} />
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: '#064e24' }}>गाड़ी खरीदें</div>
                      <div style={{ fontSize: 12.5, color: '#374151' }}>नई / पुरानी e-Rickshaw देखें</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 22, color: '#147a35', fontWeight: 800 }}>›</span>
                </button>

                <button
                  type="button"
                  onClick={() => goTo('sell')}
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: 16,
                    padding: 18,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <VehicleMiniSvg color="#15803d" size={76} />
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 900, color: '#991b1b' }}>गाड़ी बेचें</div>
                      <div style={{ fontSize: 12.5, color: '#374151' }}>अपनी गाड़ी यहाँ बेचें</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 22, color: '#dc2626', fontWeight: 800 }}>›</span>
                </button>
              </div>

              <div className="card" style={{ padding: 14, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center', fontSize: 12, fontWeight: 700, color: '#374151' }}>
                <div>🛡️<div style={{ marginTop: 4 }}>सुरक्षित लेन-देन</div></div>
                <div>🤝<div style={{ marginTop: 4 }}>ज़्यादा खरीदार</div></div>
                <div>✅<div style={{ marginTop: 4 }}>आसान प्रक्रिया</div></div>
              </div>
            </div>
          )}

          {/* PAGE 6: BUY LISTINGS (खरीदें) */}
          {activePage === 'buy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {marketSearchOpen && (
                <input
                  className="input"
                  placeholder="शहर या मॉडल खोजें..."
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                />
              )}

              <div className="partner-subtabs">
                {['सभी', 'नई', 'पुरानी'].map((flt) => (
                  <button
                    key={flt}
                    type="button"
                    className={`partner-subtab-pill ${marketFilter === flt ? 'active' : ''}`}
                    onClick={() => setMarketFilter(flt)}
                  >
                    {flt}
                  </button>
                ))}
              </div>

              <div className="partner-two-col">
                {filteredListings.map((item) => {
                  const isFav = favoriteIds.includes(item.id);
                  return (
                    <div key={item.id} className="card" style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                      {item.photo ? (
                        <img src={item.photo} alt={item.title} style={{ width: 88, height: 70, borderRadius: 10, objectFit: 'cover' }} />
                      ) : (
                        <VehicleMiniSvg color={item.color} size={86} />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 14 }}>{item.title}</strong>
                          <button
                            type="button"
                            onClick={() => toggleFavorite(item.id)}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 18, color: isFav ? '#dc2626' : '#94a3b8' }}
                          >
                            {isFav ? '♥' : '♡'}
                          </button>
                        </div>
                        <div style={{ fontWeight: 900, fontSize: 17, color: '#0f172a' }}>{formatCurrency(item.price)}</div>
                        <div style={{ fontSize: 11.5, color: '#4b5563' }}>{item.meta}</div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                          <span className="badge badge-green" style={{ fontSize: 10 }}>{item.condition}</span>
                          <span style={{ fontSize: 11, color: '#64748b' }}>📍 {item.city}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn btn-success"
                style={{ width: '100%', padding: 13, fontSize: 15, fontWeight: 800, borderRadius: 12, background: '#147a35', borderColor: '#147a35' }}
                onClick={() => submitTicketDirect({ category: 'OTHER', subject: `गाड़ी खरीदने का अनुरोध (${hindiCity(activeCity)})`, description: `पार्टनर ऐप से गाड़ी खरीद पूछताछ (${marketFilter})` })}
              >
                खरीदने का अनुरोध भेजें
              </button>
            </div>
          )}

          {/* PAGE 7: SELL LISTING FORM (बेचें) */}
          {activePage === 'sell' && (
            <div className="card" style={{ padding: 16 }}>
              <form onSubmit={handlePublishSell}>
                <label style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px dashed #cbd5e1',
                  borderRadius: 14,
                  padding: 18,
                  marginBottom: 14,
                  background: '#f8fafc',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}>
                  {sellForm.photo ? (
                    <img src={sellForm.photo} alt="Preview" style={{ width: 120, height: 84, borderRadius: 10, objectFit: 'cover', marginBottom: 8 }} />
                  ) : (
                    <div style={{ fontSize: 28, marginBottom: 4 }}>📷</div>
                  )}
                  <strong style={{ fontSize: 13 }}>अपनी गाड़ी की फोटो जोड़ें</strong>
                  <span style={{ fontSize: 11, color: '#64748b' }}>(अधिकतम 5 फोटो · अपलोड करने के लिए दबाएं)</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      if (e.target.files?.[0]) setSellForm({ ...sellForm, photo: await fileToDataUrl(e.target.files[0]) });
                    }}
                  />
                </label>

                <div className="grid-2">
                  <div className="field">
                    <label>गाड़ी की स्थिति</label>
                    <select className="select" value={sellForm.condition} onChange={(e) => setSellForm({ ...sellForm, condition: e.target.value })}>
                      <option value="पुरानी">पुरानी</option>
                      <option value="नई">नई</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>खरीद वर्ष *</label>
                    <select className="select" value={sellForm.year} onChange={(e) => setSellForm({ ...sellForm, year: e.target.value })}>
                      {['2026', '2025', '2024', '2023', '2022', '2021', '2020'].map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>कितने किलोमीटर चली? (किमी)</label>
                    <input className="input" type="number" placeholder="उदा. 18000" value={sellForm.km} onChange={(e) => setSellForm({ ...sellForm, km: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>आपकी कीमत (₹) *</label>
                    <input className="input" type="number" required placeholder="उदा. 95000" value={sellForm.price} onChange={(e) => setSellForm({ ...sellForm, price: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>गाड़ी की जानकारी (मॉडल, बैटरी, कंडीशन आदि)</label>
                  <textarea className="textarea" rows={2} placeholder="विवरण लिखें..." value={sellForm.details} onChange={(e) => setSellForm({ ...sellForm, details: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 13, fontSize: 15, fontWeight: 800, borderRadius: 12, background: '#147a35', borderColor: '#147a35' }}>
                  ↑ लिस्टिंग प्रकाशित करें
                </button>
              </form>
            </div>
          )}

          {/* DRAWER SUB-PAGE: MY VEHICLE & LIVE GPS */}
          {activePage === 'vehicle' && profileData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="card" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>{profileData.vehicle?.vehicle_code} · {profileData.vehicle?.registration_number}</div>
                    <div style={{ fontSize: 12, color: '#4b5563' }}>{profileData.vehicle?.vehicle_model} · {hindiCity(activeCity)}</div>
                  </div>
                  <HindiGpsFreshnessBadge freshness={profileData.vehicle?.gps_freshness} />
                </div>
                <div style={{ fontSize: 11.5, color: '#475569', background: '#f4f7f5', padding: 8, borderRadius: 8, marginBottom: 10 }}>
                  लगातार लाइव ट्रैकिंग के लिए फोन की लोकेशन (GPS) ऑन रखें और ऐप के लिए बैटरी सेवर बंद रखें।
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, fontSize: 12 }}>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" checked={Boolean(profileData.partner.gps_consent_given)} onChange={(e) => handleConsentToggle(e.target.checked)} />
                    लोकेशन सहमति सक्रिय है
                  </label>
                  <select className="select" style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }} value={profileData.gps_config.interval_seconds} onChange={(e) => handleIntervalChange(e.target.value)}>
                    <option value="1">हर 1 सेकंड (लाइव)</option>
                    <option value="2">हर 2 सेकंड</option>
                    <option value="5">हर 5 सेकंड</option>
                    <option value="10">हर 10 सेकंड</option>
                    <option value="30">हर 30 सेकंड</option>
                    <option value="60">हर 60 सेकंड</option>
                  </select>
                </div>

                {liveMode !== 'off' && (
                  <div className="alert-banner alert-success" style={{ fontSize: 11, marginBottom: 10 }}>
                    <strong>{liveMode === 'real' ? 'लाइव मोबाइल GPS चालू है' : 'लाइव रूट टेस्टिंग चालू है'}</strong> (हर {intervalSeconds} सेकंड)
                    {liveTelemetry && (
                      <div style={{ marginTop: 3 }}>
                        लोकेशन: {liveTelemetry.lat}, {liveTelemetry.lng} · गति: {liveTelemetry.speed} किमी/घंटा · सेव पॉइंट: {pointsSavedCount}
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${liveMode === 'real' ? 'btn-danger' : 'btn-success'}`}
                    disabled={!profileData.partner.gps_consent_given}
                    onClick={() => {
                      if (liveMode === 'real') setLiveMode('off');
                      else if (!navigator.geolocation) setError('इस डिवाइस या ब्राउज़र में GPS लोकेशन उपलब्ध नहीं है।');
                      else { setError(''); setLiveMode('real'); }
                    }}
                  >
                    {liveMode === 'real' ? 'लाइव मोबाइल GPS बंद करें' : 'लाइव मोबाइल GPS चालू करें'}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${liveMode === 'sim' ? 'btn-danger' : 'btn-primary'}`}
                    disabled={!profileData.partner.gps_consent_given}
                    onClick={() => setLiveMode((m) => (m === 'sim' ? 'off' : 'sim'))}
                  >
                    {liveMode === 'sim' ? 'ऑटो-टेस्ट बंद करें' : 'रूट टेस्ट चलाएं'}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => handleSendGpsPing(false)}>टेस्ट पिंग भेजें</button>
                  <button type="button" className="btn btn-sm" onClick={() => handleSendGpsPing(true)}>डिवाइस लोकेशन भेजें</button>
                  <button type="button" className="btn btn-sm" onClick={() => setOfflineSim((o) => !o)}>{offlineSim ? 'ऑफलाइन मोड: चालू' : 'ऑफलाइन जांचें'}</button>
                  {gpsQueue.length > 0 && <button type="button" className="btn btn-sm btn-success" onClick={handleFlushQueue}>{gpsQueue.length} सेव पॉइंट अपलोड करें</button>}
                </div>
              </div>
            </div>
          )}

          {/* DRAWER SUB-PAGE: BOOKINGS */}
          {activePage === 'bookings' && (
            <div className="card" style={{ padding: 14 }}>
              <h4 className="card-title" style={{ marginBottom: 10 }}>मेरी बुकिंग और टिकट ({ticketsData.tickets.length})</h4>
              {ticketsData.tickets.length === 0 ? (
                <div className="empty-state">कोई बुकिंग या टिकट नहीं है।</div>
              ) : (
                ticketsData.tickets.map((t) => (
                  <div key={t.id} style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: 12.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{t.ticket_code} · {hindiTicketCategory(t.category)}</strong>
                      <HindiApprovalBadge status={t.status} />
                    </div>
                    <div style={{ marginTop: 2 }}>{t.subject}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>{formatDateTime(t.created_at)}</div>
                    {t.resolution_notes && <div style={{ color: '#147a35', fontSize: 11.5, marginTop: 2 }}>अपडेट: {t.resolution_notes}</div>}
                  </div>
                ))
              )}
            </div>
          )}

          {/* DRAWER SUB-PAGE: FAVORITES */}
          {activePage === 'favorites' && (
            <div className="card" style={{ padding: 14 }}>
              <h4 className="card-title" style={{ marginBottom: 10 }}>मेरी पसंद ({favListings.length})</h4>
              {favListings.length === 0 ? (
                <div className="empty-state">आपने अभी कोई गाड़ी पसंद नहीं की है। खरीदें पेज पर ♥ दबाकर सेव करें।</div>
              ) : (
                favListings.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                    <div>
                      <strong>{item.title}</strong> — {formatCurrency(item.price)}
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{item.city} · {item.meta}</div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => toggleFavorite(item.id)}>हटाएं</button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* DRAWER SUB-PAGE: SETTINGS */}
          {activePage === 'settings' && profileData && (
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h4 className="card-title" style={{ margin: 0 }}>सेटिंग व प्रोफ़ाइल</h4>
              <div style={{ fontSize: 13 }}><strong>ड्राइवर नाम:</strong> {profileData.partner.full_name} ({profileData.partner.partner_code})</div>
              <div style={{ fontSize: 13 }}><strong>मोबाइल नंबर:</strong> {profileData.partner.mobile}</div>
              <div style={{ fontSize: 13 }}><strong>भुगतान खाता:</strong> {profileData.partner.payout_masked}</div>
              <div style={{ fontSize: 13 }}><strong>शहर:</strong> {hindiCity(activeCity)}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => onSwitchPortal('/')}>अन्य पोर्टल खोलें</button>
                <button type="button" className="btn btn-sm btn-danger" onClick={handleLogout}>लॉगआउट</button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 5-Tab Bottom Navigation Bar matching Mockup */}
      <nav className="partner-bottom-5">
        <div className="partner-bottom-5-inner">
          <button type="button" className={`partner-5tab-btn ${activePage === 'home' ? 'active' : ''}`} onClick={() => goTo('home')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            <span>होम</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${activePage === 'ads' ? 'active' : ''}`} onClick={() => goTo('ads')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
            <span>Ad</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${activePage === 'help' ? 'active-danger' : ''}`} onClick={() => goTo('help')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
            <span>मदद</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${activePage === 'services' ? 'active' : ''}`} onClick={() => goTo('services')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
            <span>सर्विसेज</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${['buysell', 'buy', 'sell'].includes(activePage) ? 'active' : ''}`} onClick={() => goTo('buysell')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
            <span>खरीदें/बेचें</span>
          </button>
        </div>
      </nav>

      {/* Slide-Over Profile Drawer (Screen #8 matching Mockup) */}
      {drawerOpen && (
        <div className="partner-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="partner-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ background: 'linear-gradient(135deg, #0b5d27 0%, #147a35 100%)', color: '#ffffff', padding: '18px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  style={{ border: 'none', background: 'transparent', color: '#fff', fontSize: 18, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                <div style={{
                  width: 50,
                  height: 50,
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#0b5d27',
                  fontWeight: 900,
                  fontSize: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  border: '2px solid #fff'
                }}>
                  {String(profileData?.partner?.full_name || session.user?.name || 'DR')
                    .split(' ')
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{profileData?.partner?.full_name || session.user?.name}</div>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>+91 {profileData?.partner?.mobile || ''}</div>
                </div>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('vehicle')}>
                <span>🛺</span><span>मेरी गाड़ी</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('ads', 'earnings')}>
                <span>💼</span><span>मेरी कमाई (Ad)</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('bookings')}>
                <span>📅</span><span>मेरी बुकिंग (सर्विस)</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('favorites')}>
                <span>♡</span><span>मेरी पसंद</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('settings')}>
                <span>⚙️</span><span>सेटिंग</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('help')}>
                <span>❓</span><span>मदद / समर्थन</span>
              </button>
              <button type="button" className="partner-drawer-item" style={{ color: '#dc2626' }} onClick={handleLogout}>
                <span>↪</span><span>लॉगआउट</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
