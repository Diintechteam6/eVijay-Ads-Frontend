import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  apiUrl,
  clearStoredSession,
  fileToDataUrl,
  formatCurrency,
  formatDate,
  formatDateTime,
  getStoredSession,
  saveStoredSession
} from '../../lib/api';
import {
  INITIAL_MARKETPLACE,
  getAdSpaceLabel,
  getApprovalBadgeMeta,
  getAssignmentBadgeMeta,
  getCityLabel,
  getConditionLabel,
  getCoverStatusLabel,
  getGpsBadgeMeta,
  getHelpOptions,
  getPartnerStrings,
  getSavedPartnerLang,
  getServiceOptions,
  getTicketCategoryLabel,
  normalizeCondition,
  savePartnerLang
} from './partnerI18n';

function PartnerApprovalBadge({ status, lang }) {
  const { cls, label } = getApprovalBadgeMeta(status, lang);
  return <span className={`badge ${cls}`}>{label}</span>;
}

function PartnerAssignmentStatusBadge({ status, lang }) {
  const { cls, label } = getAssignmentBadgeMeta(status, lang);
  return <span className={`badge ${cls}`}>{label}</span>;
}

function PartnerGpsFreshnessBadge({ freshness, showTime = true, lang }) {
  const { cls, dot, text } = getGpsBadgeMeta(freshness, showTime, lang);
  return (
    <span className={`badge ${cls}`}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: dot }} />
      {text}
    </span>
  );
}

function VehicleMiniSvg({ color = '#16a34a', size = 64 }) {
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 110 80" fill="none">
      <rect x="14" y="20" width="70" height="38" rx="8" fill={color} />
      <rect x="24" y="8" width="52" height="14" rx="4" fill="#14532d" />
      <rect x="24" y="25" width="22" height="16" rx="3" fill="#e0f2fe" />
      <rect x="52" y="25" width="24" height="16" rx="3" fill="#FCE8E2" />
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

function ProfileAvatar({ src, initials, name, size = 36, border = '2px solid #542B4B', fontSize = 'var(--fs-sm)' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = Boolean(src) && !imgFailed;
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#FCE8E2',
        color: '#3D1D35',
        fontWeight: 900,
        fontSize,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border,
        overflow: 'hidden',
        boxShadow: '0 1px 4px rgba(15, 23, 42, 0.14)'
      }}
    >
      {showImg ? (
        <img
          src={src}
          alt={name || 'Profile'}
          onError={() => setImgFailed(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        initials || (
          <svg width={Math.round(size * 0.56)} height={Math.round(size * 0.56)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )
      )}
    </span>
  );
}

export default function PartnerPortal({ onSwitchPortal }) {
  const [lang, setLang] = useState(() => getSavedPartnerLang());
  const t = getPartnerStrings(lang);
  const serviceOptions = getServiceOptions(lang);
  const helpOptions = getHelpOptions(lang);

  function toggleLanguage() {
    setLang((prev) => {
      const next = prev === 'hi' ? 'en' : 'hi';
      savePartnerLang(next);
      return next;
    });
  }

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
  const [detectedLocation, setDetectedLocation] = useState('');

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
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [marketFilter, setMarketFilter] = useState('ALL'); // ALL | NEW | USED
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
    condition: 'USED',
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
  const tRef = useRef(t);

  useEffect(() => { gpsQueueRef.current = gpsQueue; }, [gpsQueue]);
  useEffect(() => { offlineSimRef.current = offlineSim; }, [offlineSim]);
  useEffect(() => { tRef.current = t; }, [t]);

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

  useEffect(() => {
    if (!session || typeof navigator === 'undefined' || !navigator.geolocation) return;
    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (cancelled) return;
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=${lang}`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address || {};
            const place = addr.city || addr.town || addr.village || addr.state_district || addr.state;
            if (!cancelled && place) {
              setDetectedLocation(place);
              return;
            }
          }
        } catch {
          /* fall back to nearest city or profile city */
        }
        if (!cancelled) {
          const knownCities = [
            { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
            { name: 'Kanpur', lat: 26.4499, lng: 80.3319 },
            { name: 'Delhi', lat: 28.6139, lng: 77.209 },
            { name: 'Gurugram', lat: 28.4595, lng: 77.0266 },
            { name: 'Muzaffarpur', lat: 26.1197, lng: 85.391 },
            { name: 'Samastipur', lat: 25.8629, lng: 85.7811 }
          ];
          let nearest = null;
          let minDist = Infinity;
          for (const c of knownCities) {
            const d = Math.hypot(latitude - c.lat, longitude - c.lng);
            if (d < minDist) {
              minDist = d;
              nearest = c;
            }
          }
          if (nearest && minDist < 0.6) {
            setDetectedLocation(nearest.name);
          }
        }
      },
      () => { /* keep registered city fallback if permission denied */ },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
    );
    return () => { cancelled = true; };
  }, [session, lang]);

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
      setAuthMsg(t.otpSentMsg(mobile));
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
      setAuthMsg(t.registeredMsg(res.partner_code, res.vehicle_code));
      setMobile(regForm.mobile);
      setAuthView('login');
    } catch (err) {
      setAuthError(err.message);
    }
  }

  const intervalSeconds = Math.max(1, Number(profileData?.gps_config?.interval_seconds || 30));
  const activeCity = detectedLocation || profileData?.partner?.city || 'Lucknow';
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
          setError(tRef.current.mobileGpsErr(geoErr.message));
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
      setMsg(lang === 'hi' && res.message && /[\u0900-\u097F]/.test(res.message) ? res.message : t.adReqOk);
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
        setError(t.browserLocErr);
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
      setMsg(t.offlineQueuedMsg);
      return;
    }

    try {
      const allPoints = [...gpsQueue, point];
      const res = await apiRequest('PARTNER', '/api/partner/gps', {
        method: 'POST',
        body: { points: allPoints }
      });
      setGpsQueue([]);
      setMsg(t.gpsUploadedMsg(res.uploaded_count));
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
      setMsg(t.gpsSyncedMsg(res.uploaded_count));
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
      setMsg(consent ? t.consentOnMsg : t.consentOffMsg);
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
      setMsg(t.intervalSetMsg(sec));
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
      setMsg(t.ticketCreatedMsg(res.ticket.ticket_code));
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
    const names = serviceOptions.filter((s) => selectedServiceIds.includes(s.id)).map((s) => `${s.title} ${s.sub}`);
    if (names.length === 0) {
      setError(t.selectOneServiceErr);
      return;
    }
    const cityLabel = getCityLabel(activeCity, lang);
    const ok = await submitTicketDirect({
      category: 'VEHICLE_MAINTENANCE',
      subject: t.serviceSubject(cityLabel, names.join(', ')),
      description: serviceNote || t.serviceDesc(cityLabel),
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
      setError(t.invalidWithdrawErr);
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
      setMsg(t.withdrawSubmittedMsg(res.withdrawal.withdrawal_code, formatCurrency(res.withdrawal.amount)));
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
      setError(t.invalidPriceErr);
      return;
    }
    const newItem = {
      id: `MKT-${Date.now()}`,
      condition: normalizeCondition(sellForm.condition),
      price: priceNum,
      city: activeCity,
      metaHi: `${sellForm.year} · ${sellForm.km ? `${sellForm.km} किमी` : 'सत्यापित'} ${sellForm.details ? `· ${sellForm.details}` : ''}`,
      metaEn: `${sellForm.year} · ${sellForm.km ? `${sellForm.km} km` : 'Verified'} ${sellForm.details ? `· ${sellForm.details}` : ''}`,
      color: '#15803d',
      photo: sellForm.photo
    };
    const nextListings = [newItem, ...listings];
    setListings(nextListings);
    try { localStorage.setItem('evijay_partner_listings', JSON.stringify(nextListings)); } catch { /* ignore */ }
    setSellForm({ year: '2024', km: '', price: '', details: '', condition: 'USED', photo: '' });
    setMsg(t.listingPublishedMsg);
    setActivePage('buy');
  }

  async function handleProfilePhotoChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || uploadingPhoto) return;
    setError('');
    setMsg('');
    setUploadingPhoto(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const updated = await apiRequest('PARTNER', '/api/partner/profile', {
        method: 'PATCH',
        body: { driver_photo: dataUrl }
      });
      setProfileData(updated);
      if (session?.user && updated?.partner?.driver_photo_url) {
        saveStoredSession('PARTNER', {
          ...session,
          user: { ...session.user, driver_photo_url: updated.partner.driver_photo_url }
        });
      }
      setMsg(t.photoUpdatedMsg);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingPhoto(false);
    }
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
          <div className="partner-app-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 'var(--fs-xl)' }}>{t.appTitle}</div>
              <div style={{ fontSize: 'var(--fs-xs)', opacity: 0.9 }}>{t.appSub}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.18)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.4)' }}
                onClick={toggleLanguage}
              >
                🌐 {lang === 'hi' ? 'EN' : 'हिंदी'}
              </button>
              <button type="button" className="btn btn-sm" style={{ background: '#ffffff', color: '#3D1D35', borderColor: '#ffffff' }} onClick={() => onSwitchPortal('/')}>
                {t.allPortals}
              </button>
            </div>
          </div>
        </div>

        <div className="partner-app-body">
          <div className="partner-auth-inner">
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, background: authView === 'login' ? '#542B4B' : '#fff', color: authView === 'login' ? '#fff' : '#111827', borderColor: '#542B4B' }}
                onClick={() => setAuthView('login')}
              >
                {t.partnerLogin}
              </button>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, background: authView === 'register' ? '#542B4B' : '#fff', color: authView === 'register' ? '#fff' : '#111827', borderColor: '#542B4B' }}
                onClick={() => setAuthView('register')}
              >
                {t.newRegister}
              </button>
            </div>

            {authError && <div className="alert-banner alert-error">{authError}</div>}
            {authMsg && <div className="alert-banner alert-success">{authMsg}</div>}

            {authView === 'login' ? (
              <div className="card">
                <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                  <button type="button" className={`btn btn-sm ${loginMode === 'password' ? 'btn-success' : ''}`} onClick={() => setLoginMode('password')}>{t.mobilePassword}</button>
                  <button type="button" className={`btn btn-sm ${loginMode === 'otp' ? 'btn-success' : ''}`} onClick={() => setLoginMode('otp')}>{t.mobileOtp}</button>
                </div>
                <form onSubmit={handlePartnerLogin}>
                  <div className="field"><label>{t.registeredMobile}</label><input className="input" required placeholder={t.enterMobilePh} value={mobile} onChange={(e) => setMobile(e.target.value)} /></div>
                  {loginMode === 'password' ? (
                    <div className="field"><label>{t.passwordLbl}</label><input className="input" type="password" required placeholder={t.enterPasswordPh} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                  ) : (
                    <>
                      <button type="button" className="btn btn-sm" style={{ marginBottom: 10, width: '100%' }} onClick={handleRequestOtp}>{t.sendOtp}</button>
                      {demoOtp && <div className="alert-banner alert-info">{t.demoOtpLbl} <strong>{demoOtp}</strong></div>}
                      <div className="field"><label>{t.otpLbl}</label><input className="input" required placeholder={t.enterOtpPh} value={otpCode} onChange={(e) => setOtpCode(e.target.value)} /></div>
                    </>
                  )}
                  <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 11, background: '#542B4B', borderColor: '#542B4B' }}>
                    {t.loginBtn}
                  </button>
                </form>
              </div>
            ) : (
              <div className="card">
                <form onSubmit={handleRegister}>
                  <div className="field"><label>{t.regNameLbl}</label><input className="input" required placeholder={t.regNamePh} value={regForm.full_name} onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })} /></div>
                  <div className="field"><label>{t.regMobileLbl}</label><input className="input" required placeholder={t.regMobilePh} value={regForm.mobile} onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })} /></div>
                  <div className="field">
                    <label>{t.regCategoryLbl}</label>
                    <select className="select" value={regForm.vehicle_category} onChange={(e) => setRegForm({ ...regForm, vehicle_category: e.target.value })}>
                      <option value="E_RICKSHAW">{t.catRickshaw}</option>
                      <option value="TAXI_CAB">{t.catTaxi}</option>
                    </select>
                  </div>
                  <div className="field"><label>{t.regNumberLbl}</label><input className="input" required value={regForm.registration_number} onChange={(e) => setRegForm({ ...regForm, registration_number: e.target.value })} placeholder={t.regNumberPh} /></div>
                  <div className="grid-2">
                    <div className="field"><label>{t.regCityLbl}</label><input className="input" required placeholder={t.regCityPh} value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} /></div>
                    <div className="field"><label>{t.regZoneLbl}</label><input className="input" placeholder={t.regZonePh} value={regForm.operating_zone} onChange={(e) => setRegForm({ ...regForm, operating_zone: e.target.value })} /></div>
                  </div>
                  <div className="field"><label>{t.regUpiLbl}</label><input className="input" value={regForm.upi_id} onChange={(e) => setRegForm({ ...regForm, upi_id: e.target.value })} placeholder={t.regUpiPh} /></div>
                  <div className="grid-2">
                    <div className="field"><label>{t.regDriverPhotoLbl}</label><input className="input" type="file" accept="image/*" onChange={async (e) => {
                      if (e.target.files?.[0]) setRegForm({ ...regForm, driver_photo: await fileToDataUrl(e.target.files[0]) });
                    }} /></div>
                    <div className="field"><label>{t.regPhotoLbl}</label><input className="input" type="file" accept="image/*" onChange={async (e) => {
                      if (e.target.files?.[0]) setRegForm({ ...regForm, vehicle_photo: await fileToDataUrl(e.target.files[0]) });
                    }} /></div>
                  </div>
                  <div className="field"><label>{t.regPassCreateLbl}</label><input className="input" type="password" required value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} placeholder={t.regPassCreatePh} /></div>
                  <div style={{ background: '#FCE8E2', padding: 10, borderRadius: 8, fontSize: 'var(--fs-xs)', marginBottom: 12 }}>
                    <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <input type="checkbox" checked={regForm.gps_consent_given} onChange={(e) => setRegForm({ ...regForm, gps_consent_given: e.target.checked })} />
                      <span>{t.gpsConsentText}</span>
                    </label>
                  </div>
                  <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 11, background: '#542B4B', borderColor: '#542B4B' }}>{t.submitApprovalBtn}</button>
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

  const pageTitles = t.pageTitles;

  const localizedListings = listings.map((item) => {
    const cond = normalizeCondition(item.condition);
    const condLabel = getConditionLabel(cond, lang);
    const cityDisplay = getCityLabel(item.city, lang);
    const metaDisplay = lang === 'en'
      ? (item.metaEn || item.meta || item.metaHi || '')
      : (item.metaHi || item.meta || item.metaEn || '');
    return {
      ...item,
      normCond: cond,
      condLabel,
      cityDisplay,
      titleDisplay: `e-Rickshaw (${condLabel})`,
      metaDisplay
    };
  });

  const filteredListings = localizedListings.filter((item) => {
    if (marketFilter !== 'ALL' && item.normCond !== marketFilter) return false;
    if (marketSearch.trim()) {
      const q = marketSearch.toLowerCase();
      return (
        item.titleDisplay.toLowerCase().includes(q)
        || item.cityDisplay.toLowerCase().includes(q)
        || String(item.city || '').toLowerCase().includes(q)
        || item.metaDisplay.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const favListings = localizedListings.filter((l) => favoriteIds.includes(l.id));
  const partnerName = profileData?.partner?.full_name || session.user?.name || 'Partner';
  const rawPhoto = profileData?.partner?.driver_photo_url || session.user?.driver_photo_url || '';
  const profilePhotoSrc = rawPhoto ? apiUrl(rawPhoto) : '';
  const userInitials = String(partnerName)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="partner-app-shell">
      {/* Screen 1 Header (Left Brand + Right Notifications & Profile Avatar) vs Inner Green Back Headers */}
      {activePage === 'home' ? (
        <header className="partner-app-top-white">
          <div className="partner-app-inner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ textAlign: 'left' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 900, fontSize: 'var(--fs-xl)', color: '#0f172a', letterSpacing: '-0.02em' }}>
                  <span style={{ color: '#542B4B', fontWeight: 900 }}>e</span>Vijay
                </div>
                <div style={{ fontSize: 'var(--fs-2xs)', fontWeight: 700, color: '#374151', marginTop: -2 }}>{t.tagline}</div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => goTo('bookings')}
                  style={{ position: 'relative', border: 'none', background: '#f3f7f4', borderRadius: '50%', width: 28, height: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#111827' }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {ticketsData.tickets.length > 0 && (
                    <span style={{ position: 'absolute', top: 2, right: 3, width: 6, height: 6, borderRadius: '50%', background: '#dc2626', border: '1px solid #fff' }} />
                  )}
                </button>

                <button
                  type="button"
                  aria-label="Open Profile Menu"
                  onClick={() => setDrawerOpen(true)}
                  style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                >
                  <ProfileAvatar key={profilePhotoSrc || 'home-avatar'} src={profilePhotoSrc} initials={userInitials} name={partnerName} size={36} border="2px solid #542B4B" fontSize="var(--fs-sm)" />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#f3f7f4', border: '1px solid #cbd5e1', borderRadius: 999, padding: '2px 8px', fontSize: 'var(--fs-xs)', fontWeight: 700, color: '#111827', lineHeight: 1.3 }}>
                <span style={{ color: '#542B4B', fontSize: 'var(--fs-2xs)' }}>📍</span>
                <span>{getCityLabel(activeCity, lang)}</span>
              </div>
              {adsData?.vehicle?.gps_freshness && (
                <PartnerGpsFreshnessBadge freshness={adsData.vehicle.gps_freshness} showTime={false} lang={lang} />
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
              <strong style={{ fontSize: 'var(--fs-xl)', color: '#ffffff' }}>{pageTitles[activePage] || 'eVijay'}</strong>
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
                <span style={{ background: '#ffffff', color: '#111827', borderRadius: 999, padding: '3px 10px', fontSize: 'var(--fs-xs)', fontWeight: 700 }}>
                  📍 {getCityLabel(activeCity, lang)}
                </span>
              )}
              <button
                type="button"
                aria-label="Open Profile Menu"
                onClick={() => setDrawerOpen(true)}
                style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
              >
                <ProfileAvatar key={profilePhotoSrc || 'top-avatar'} src={profilePhotoSrc} initials={userInitials} name={partnerName} size={34} border="2px solid #ffffff" fontSize="var(--fs-xs)" />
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
            <div className="alert-banner alert-pending">
              <strong>⏳ {t.pendingTitle}</strong> {t.pendingDesc}
            </div>
          )}

          {/* PAGE 1: HOME */}
          {activePage === 'home' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Promo Ad Hero Card */}
              <div className="partner-hero-ad">
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, lineHeight: 1.25 }}>
                    {t.heroHeading}
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', opacity: 0.88, marginTop: 4 }}>
                    {currentAd ? t.heroRunning(currentAd.brand_name || currentAd.campaign_name) : t.heroSub}
                  </div>
                  <button
                    type="button"
                    onClick={() => goTo('ads', 'campaigns')}
                    style={{
                      marginTop: 12,
                      background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
                      color: '#3D1D35',
                      border: 'none',
                      borderRadius: 999,
                      padding: '8px 16px',
                      fontWeight: 800,
                      fontSize: 'var(--fs-md)',
                      cursor: 'pointer'
                    }}
                  >
                    {currentAd ? t.viewMyAd : t.applyNow}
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
                  <span>{t.tileHelpTop}<br /><span style={{ fontSize: 'var(--fs-sm)', color: '#dc2626' }}>{t.tileHelpSub}</span></span>
                </button>

                <button type="button" className="partner-action-tile" style={{ background: '#FCE8E2' }} onClick={() => goTo('services')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#542B4B', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <ServiceIconSvg type="wrench" color="#542B4B" />
                  </div>
                  <span>{t.tileServices}</span>
                </button>

                <button type="button" className="partner-action-tile" style={{ background: '#fef3c7' }} onClick={() => goTo('ads', 'earnings')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
                  </div>
                  <span>{t.tileAdEarnings}</span>
                </button>

                <button type="button" className="partner-action-tile" style={{ background: '#dbeafe' }} onClick={() => goTo('buysell')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0369a1', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                  </div>
                  <span>{t.tileBuySell}</span>
                </button>
              </div>

              {/* Monthly Earnings Green Bar */}
              <button
                type="button"
                onClick={() => goTo('ads', 'earnings')}
                style={{
                  width: '100%',
                  background: 'linear-gradient(135deg, #3D1D35 0%, #E87963 100%)',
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
                    <div style={{ fontSize: 'var(--fs-sm)', opacity: 0.9, fontWeight: 600 }}>{t.thisMonthEarning} · {t.availShort}: {formatCurrency(summary?.available_balance ?? 0)}</div>
                    <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 900 }}>{formatCurrency(summary?.monthly_earned ?? summary?.total_earnings ?? 0)}</div>
                  </div>
                </div>
                <span style={{ fontSize: 'var(--fs-2xl)', fontWeight: 800 }}>›</span>
              </button>

              {/* Quick Live GPS & Active Ad Status Strip */}
              <div className="partner-two-col">
                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 'var(--fs-md)' }}>{t.myVehicleTitle} ({adsData?.vehicle?.vehicle_code || '—'})</strong>
                    <button type="button" className="btn btn-sm" onClick={() => goTo('vehicle')}>{t.gpsControls}</button>
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563' }}>
                    {adsData?.vehicle?.registration_number || t.pendingText} · {t.adCoverLbl}: <strong>{getCoverStatusLabel(adsData?.vehicle?.physical_cover_status, lang)}</strong>
                  </div>
                </div>

                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ fontSize: 'var(--fs-md)' }}>{t.currentAdStatus}</strong>
                    <span className={`badge ${uiState?.color === 'GREEN' ? 'badge-green' : 'badge-red'}`}>
                      {uiState?.color === 'GREEN' ? t.statusRunning : t.statusNoAd}
                    </span>
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563' }}>
                    {currentAd
                      ? `${currentAd.brand_name || currentAd.client_name} · ₹${currentAd.partner_daily_rate}/${t.dayUnit} (${t.daysLeftShort(leftDays)})`
                      : t.noActiveAdHome}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PAGE 2: AD (विज्ञापन) -> मेरी कमाई | अभियान | आवेदन */}
          {activePage === 'ads' && adsData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="partner-subtabs">
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'earnings' ? 'active' : ''}`} onClick={() => setAdSubTab('earnings')}>{t.subTabEarnings}</button>
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'campaigns' ? 'active' : ''}`} onClick={() => setAdSubTab('campaigns')}>{t.subTabCampaigns}</button>
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'requests' ? 'active' : ''}`} onClick={() => setAdSubTab('requests')}>{t.subTabRequests}</button>
              </div>

              {/* Monthly Earnings Card */}
              <div className="card" style={{ padding: 14, background: '#FCE8E2', borderColor: '#F5A28F', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: '#542B4B', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#542B4B' }}>{t.thisMonthEarning}</div>
                    <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 900, color: '#3D1D35' }}>{formatCurrency(summary?.monthly_earned ?? summary?.total_earnings ?? 0)}</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 'var(--fs-sm)' }}>
                  <div style={{ color: '#542B4B', fontWeight: 700 }}>{t.availableWallet}</div>
                  <strong style={{ fontSize: 'var(--fs-lg)', color: '#3D1D35' }}>{formatCurrency(summary?.available_balance ?? 0)}</strong>
                </div>
              </div>

              {adSubTab === 'campaigns' && (
                <>
                  <div style={{ fontWeight: 800, fontSize: 'var(--fs-base)', color: '#111827' }}>{t.currentAdOnVehicle}</div>
                  {uiState?.color === 'GREEN' && currentAd ? (
                    <div className="card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                        {currentAd.artwork_url ? (
                          <img src={currentAd.artwork_url} alt={currentAd.creative_title} style={{ width: 92, height: 92, borderRadius: 12, objectFit: 'cover', border: '2px solid #542B4B' }} />
                        ) : (
                          <VehicleMiniSvg color="#542B4B" size={92} />
                        )}
                        <div style={{ flex: 1, minWidth: 180 }}>
                          <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)' }}>{currentAd.brand_name || currentAd.client_name}</div>
                          <div style={{ fontSize: 'var(--fs-md)', color: '#374151', fontWeight: 600 }}>{currentAd.campaign_name}</div>
                          {Array.isArray(currentAd.ad_spaces) && currentAd.ad_spaces.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                              {currentAd.ad_spaces.map((sp) => (
                                <span key={sp} className="badge badge-blue" style={{ fontSize: 'var(--fs-2xs)' }}>{getAdSpaceLabel(sp, lang)}</span>
                              ))}
                            </div>
                          )}
                          <div style={{ display: 'inline-block', marginTop: 8, padding: '4px 12px', borderRadius: 999, background: '#542B4B', color: '#fff', fontSize: 'var(--fs-sm)', fontWeight: 800 }}>
                            {t.daysRemainingRate(leftDays, formatCurrency(currentAd.partner_daily_rate))}
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #e5ede7' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', marginBottom: 5 }}>
                          <span>{t.completedDaysLbl} <strong>{doneDays}</strong> / {totalDays || doneDays} {t.daysWord}</span>
                          <span>{t.totalEarnedLbl} <strong style={{ color: '#542B4B' }}>{formatCurrency(currentAd.earned_amount)}</strong></span>
                        </div>
                        <div className="partner-progress-track">
                          <div className="partner-progress-fill" style={{ width: `${progressPct}%` }} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="card" style={{ padding: 14, borderColor: '#fecaca', background: '#fef2f2' }}>
                      <div style={{ fontWeight: 800, color: '#991b1b', marginBottom: 4 }}>{t.noActiveAdTitle}</div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: '#7f1d1d' }}>
                        {uiState?.open_request ? t.openReqDesc : t.noReqDesc}
                      </div>
                    </div>
                  )}

                  <div style={{ fontWeight: 800, fontSize: 'var(--fs-base)', color: '#111827', marginTop: 4 }}>{t.pastAvailableAds}</div>
                  <div className="partner-two-col">
                    <div style={{ background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)', color: '#fff', borderRadius: 14, padding: 14 }}>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, opacity: 0.9 }}>{t.banner1Sub}</div>
                      <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, marginTop: 2 }}>{t.banner1Title}</div>
                      <div style={{ marginTop: 8, display: 'inline-block', background: '#fff', color: '#b91c1c', padding: '3px 10px', borderRadius: 999, fontSize: 'var(--fs-sm)', fontWeight: 800 }}>
                        {t.banner1Badge}
                      </div>
                    </div>
                    <div style={{ background: 'linear-gradient(135deg, #7e22ce 0%, #581c87 100%)', color: '#fff', borderRadius: 14, padding: 14 }}>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, opacity: 0.9 }}>{t.banner2Sub}</div>
                      <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 800, marginTop: 2 }}>{t.banner2Title}</div>
                      <div style={{ marginTop: 8, display: 'inline-block', background: '#fff', color: '#6b21a8', padding: '3px 10px', borderRadius: 999, fontSize: 'var(--fs-sm)', fontWeight: 800 }}>
                        {t.banner2Badge}
                      </div>
                    </div>
                  </div>

                  {adsData.previous_ads.length > 0 && (
                    <div className="card" style={{ padding: 12 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>{t.previousAdsCount(adsData.previous_ads.length)}</h4>
                      {adsData.previous_ads.map((pa) => (
                        <div key={pa.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{pa.brand_name || pa.campaign_name}</strong>
                            <PartnerAssignmentStatusBadge status={pa.status} lang={lang} />
                          </div>
                          <div style={{ color: '#4b5563' }}>{formatDate(pa.start_at)} → {formatDate(pa.actual_end_at)} · {pa.active_days} {t.daysWord} · {formatCurrency(pa.earned_amount)}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-success"
                    style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12, background: '#542B4B', borderColor: '#542B4B' }}
                    disabled={!uiState?.request_button_enabled}
                    onClick={handleRedButtonTap}
                  >
                    {uiState?.color === 'GREEN'
                      ? t.adRunningBtn
                      : uiState?.open_request
                        ? t.reqReceivedBtn(uiState.open_request.ticket_code)
                        : t.applyAdBtn}
                  </button>
                </>
              )}

              {adSubTab === 'earnings' && earningsData && summary && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="partner-kpi-grid">
                    <div className="stat-card" style={{ padding: 12, borderLeft: '4px solid #542B4B' }}>
                      <div className="stat-label">{t.totalEarningsLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)' }}>{formatCurrency(summary.total_earnings ?? summary.gross_earned)}</div>
                      <div className="stat-sub">{t.completedDaysSub}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12, borderLeft: '4px solid #16a34a' }}>
                      <div className="stat-label">{t.availableBalanceLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)', color: '#542B4B' }}>{formatCurrency(summary.available_balance)}</div>
                      <div className="stat-sub">{t.readyWithdrawSub}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">{t.withdrawnAmountLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)' }}>{formatCurrency(summary.withdrawn_amount ?? summary.paid_amount)}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">{t.pendingWithdrawalLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)', color: '#b45309' }}>{formatCurrency(summary.pending_withdrawal)}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">{t.futureEarningLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)', color: '#4b5563' }}>{formatCurrency(summary.future_earning)}</div>
                      <div className="stat-sub">{t.notWithdrawableSub}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">{t.activeAdsDaysLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)' }}>{t.activeCountTxt(summary.active_advertisements ?? 0)}</div>
                      <div className="stat-sub">{t.daysProgressSub(summary.completed_days ?? 0, summary.remaining_days ?? 0)}</div>
                    </div>
                  </div>

                  {/* Withdraw Request Form */}
                  <div className="card" style={{ padding: 14 }}>
                    <h4 className="card-title" style={{ marginBottom: 6 }}>{t.withdrawTitle}</h4>
                    <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563', marginBottom: 10 }}>
                      {t.accountLbl} <strong>{profileData?.partner?.payout_masked || t.defaultAccount}</strong> · {t.maxLbl} <strong style={{ color: '#542B4B' }}>{formatCurrency(summary.available_balance)}</strong>
                    </div>
                    <form onSubmit={handleRequestWithdrawal}>
                      <div className="grid-2" style={{ gap: 8 }}>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>{t.amountLbl}</label>
                          <input
                            className="input"
                            type="number"
                            min="1"
                            max={Math.max(0, Number(summary.available_balance || 0))}
                            required
                            placeholder={t.enterAmountPh}
                            value={withdrawForm.amount}
                            onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                          />
                        </div>
                        <div className="field" style={{ marginBottom: 8 }}>
                          <label>{t.methodLbl}</label>
                          <select className="select" value={withdrawForm.payout_method} onChange={(e) => setWithdrawForm({ ...withdrawForm, payout_method: e.target.value })}>
                            <option value="UPI">UPI</option>
                            <option value="BANK">{t.bankAccountOpt}</option>
                          </select>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="btn btn-success"
                        style={{ width: '100%', background: '#542B4B', borderColor: '#542B4B' }}
                        disabled={submittingWithdraw || Number(summary.available_balance || 0) <= 0}
                      >
                        {submittingWithdraw ? t.submittingBtn : t.requestWithdrawBtn}
                      </button>
                    </form>
                  </div>

                  {/* Ad-Wise Earnings + Withdrawal History */}
                  <div className="partner-two-col">
                    <div className="card" style={{ padding: 14 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>{t.adWiseTitle((summary.ad_wise_earnings || []).length)}</h4>
                      {(summary.ad_wise_earnings || []).map((ad) => (
                        <div key={ad.assignment_id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <strong>{ad.shop_name || ad.campaign_name}</strong>
                            <PartnerAssignmentStatusBadge status={ad.status} lang={lang} />
                          </div>
                          <div style={{ color: '#4b5563' }}>{ad.campaign_name} · ₹{ad.driver_payment_per_day}/{t.dayUnit}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                            <span>{t.doneShort} <strong>{ad.completed_days} {t.daysWord}</strong> / {ad.total_valid_days} {t.daysWord}</span>
                            <span>{t.earnedShort} <strong style={{ color: '#542B4B' }}>{formatCurrency(ad.earned_to_date)}</strong></span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="card" style={{ padding: 14 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>{t.withdrawHistoryTitle((earningsData.withdrawals || []).length)}</h4>
                      {(earningsData.withdrawals || []).length === 0 ? (
                        <div style={{ fontSize: 'var(--fs-sm)', color: '#64748b' }}>{t.noWithdrawalsYet}</div>
                      ) : (
                        (earningsData.withdrawals || []).map((w) => (
                          <div key={w.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <strong>{formatCurrency(w.amount)} ({(w.payment_method || w.payout_method) === 'BANK' ? t.bankAccountOpt : 'UPI'})</strong>
                              <PartnerApprovalBadge status={w.status} lang={lang} />
                            </div>
                            <div style={{ color: '#64748b', fontSize: 'var(--fs-xs)' }}>{w.withdrawal_code} · {formatDateTime(w.requested_at)}</div>
                            {w.transaction_id && <div style={{ color: '#542B4B', fontSize: 'var(--fs-xs)' }}>{t.txnIdLbl} {w.transaction_id}</div>}
                            {w.status === 'REJECTED' && w.rejection_reason && <div style={{ color: '#b91c1c', fontSize: 'var(--fs-xs)' }}>{t.rejectedLbl} {w.rejection_reason}</div>}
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
                    <h4 className="card-title" style={{ margin: 0 }}>{t.adRequestsTitle}</h4>
                    <button
                      type="button"
                      className="btn btn-sm btn-success"
                      style={{ background: '#542B4B', borderColor: '#542B4B' }}
                      disabled={!uiState?.request_button_enabled}
                      onClick={handleRedButtonTap}
                    >
                      {t.newRequestBtn}
                    </button>
                  </div>
                  {ticketsData.ad_requests.length === 0 ? (
                    <div className="empty-state">{t.noAdRequestsYet}</div>
                  ) : (
                    ticketsData.ad_requests.map((r) => (
                      <div key={r.id} style={{ padding: '9px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{r.ticket_code}</strong>
                          <PartnerApprovalBadge status={r.status} lang={lang} />
                        </div>
                        <div style={{ color: '#374151', marginTop: 2 }}>{r.subject}</div>
                        <div style={{ color: '#64748b', fontSize: 'var(--fs-xs)' }}>{formatDateTime(r.created_at)}</div>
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
                    <div style={{ fontSize: 'var(--fs-2xl)', fontWeight: 900, lineHeight: 1.1 }}>SOS</div>
                    <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>{t.callNow} ({profileData?.support_phone || '+91-9876543210'})</div>
                  </div>
                </div>
                <span style={{ fontSize: 'var(--fs-3xl)' }}>🚨</span>
              </a>

              <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)', textAlign: 'center', color: '#111827' }}>
                {t.helpQuestion}
              </div>

              <div className="partner-action-grid">
                {helpOptions.map((opt) => (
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
                <h4 className="card-title" style={{ marginBottom: 8 }}>{t.supportTicketTitle}</h4>
                <form onSubmit={handleCreateTicket}>
                  <div className="grid-2" style={{ gap: 8 }}>
                    <div className="field">
                      <label>{t.issueReasonLbl}</label>
                      <select className="select" value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}>
                        <option value="DAMAGED_COVER">{t.optDamagedCover}</option>
                        <option value="REMOVED_COVER">{t.optRemovedCover}</option>
                        <option value="GPS_ISSUE">{t.optGpsIssue}</option>
                        <option value="VEHICLE_MAINTENANCE">{t.optMaintenance}</option>
                        <option value="PAYMENT_QUERY">{t.optPayment}</option>
                        <option value="OTHER">{t.optOther}</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>{t.issueSummaryLbl}</label>
                      <input className="input" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder={t.issueSummaryPh} />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-success" style={{ width: '100%', background: '#542B4B', borderColor: '#542B4B' }}>
                    {t.sendHelpBtn}
                  </button>
                </form>
              </div>

              <button
                type="button"
                className="btn"
                style={{ width: '100%', padding: 12, borderRadius: 999, borderColor: '#542B4B', color: '#542B4B', fontWeight: 800, background: '#ffffff' }}
                onClick={() => goTo('services')}
              >
                {t.nearbyServiceBtn}
              </button>
            </div>
          )}

          {/* PAGE 4: SERVICES (सर्विसेज) */}
          {activePage === 'services' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="partner-services-grid">
                {serviceOptions.map((srv) => {
                  const selected = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      className="partner-action-tile"
                      style={{
                        background: srv.bg,
                        border: selected ? '2.5px solid #542B4B' : '1px solid rgba(15,23,42,0.08)'
                      }}
                      onClick={() =>
                        setSelectedServiceIds((prev) =>
                          prev.includes(srv.id) ? prev.filter((x) => x !== srv.id) : [...prev, srv.id]
                        )
                      }
                    >
                      <ServiceIconSvg type={srv.icon} color={srv.accent} />
                      <div>
                        <div style={{ fontSize: 'var(--fs-md)', fontWeight: 800 }}>{srv.title}</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: '#374151', fontWeight: 600 }}>{srv.sub}</div>
                      </div>
                      {selected && <span className="badge badge-green" style={{ fontSize: 'var(--fs-2xs)' }}>{t.selectedBadge}</span>}
                    </button>
                  );
                })}
              </div>

              <div className="card" style={{ padding: 14 }}>
                <div className="field" style={{ marginBottom: 10 }}>
                  <label>{t.notesLbl}</label>
                  <input className="input" placeholder={t.notesPh} value={serviceNote} onChange={(e) => setServiceNote(e.target.value)} />
                </div>
                <button
                  type="button"
                  className="btn btn-success"
                  style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12, background: '#542B4B', borderColor: '#542B4B' }}
                  onClick={handleBookService}
                >
                  {t.bookServiceBtn(selectedServiceIds.length)}
                </button>
              </div>
            </div>
          )}

          {/* PAGE 5: BUY / SELL HUB (खरीदें / बेचें) */}
          {activePage === 'buysell' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: 'linear-gradient(135deg, #FCE8E2 0%, #f0fdf4 100%)', borderRadius: 16, padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #F5A28F' }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 'var(--fs-xl)', color: '#3D1D35' }}>{t.marketHubTitle}</div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: '#542B4B' }}>{t.marketHubSub}</div>
                </div>
                <VehicleMiniSvg color="#542B4B" size={96} />
              </div>

              <div className="partner-two-col">
                <button
                  type="button"
                  onClick={() => goTo('buy')}
                  style={{
                    background: '#FCE8E2',
                    border: '1px solid #F5A28F',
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
                      <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#3D1D35' }}>{t.buyCardTitle}</div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: '#374151' }}>{t.buyCardSub}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 'var(--fs-2xl)', color: '#542B4B', fontWeight: 800 }}>›</span>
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
                      <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#991b1b' }}>{t.sellCardTitle}</div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: '#374151' }}>{t.sellCardSub}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 'var(--fs-2xl)', color: '#dc2626', fontWeight: 800 }}>›</span>
                </button>
              </div>

              <div className="card" style={{ padding: 14, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center', fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#374151' }}>
                <div>🛡️<div style={{ marginTop: 4 }}>{t.trust1}</div></div>
                <div>🤝<div style={{ marginTop: 4 }}>{t.trust2}</div></div>
                <div>✅<div style={{ marginTop: 4 }}>{t.trust3}</div></div>
              </div>
            </div>
          )}

          {/* PAGE 6: BUY LISTINGS (खरीदें) */}
          {activePage === 'buy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {marketSearchOpen && (
                <input
                  className="input"
                  placeholder={t.searchMarketPh}
                  value={marketSearch}
                  onChange={(e) => setMarketSearch(e.target.value)}
                />
              )}

              <div className="partner-subtabs">
                {[
                  { id: 'ALL', label: t.filterAll },
                  { id: 'NEW', label: t.filterNew },
                  { id: 'USED', label: t.filterUsed }
                ].map((flt) => (
                  <button
                    key={flt.id}
                    type="button"
                    className={`partner-subtab-pill ${marketFilter === flt.id ? 'active' : ''}`}
                    onClick={() => setMarketFilter(flt.id)}
                  >
                    {flt.label}
                  </button>
                ))}
              </div>

              <div className="partner-two-col">
                {filteredListings.map((item) => {
                  const isFav = favoriteIds.includes(item.id);
                  return (
                    <div key={item.id} className="card" style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                      {item.photo ? (
                        <img src={item.photo} alt={item.titleDisplay} style={{ width: 88, height: 70, borderRadius: 10, objectFit: 'cover' }} />
                      ) : (
                        <VehicleMiniSvg color={item.color} size={86} />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ fontSize: 'var(--fs-base)' }}>{item.titleDisplay}</strong>
                          <button
                            type="button"
                            onClick={() => toggleFavorite(item.id)}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 'var(--fs-xl)', color: isFav ? '#dc2626' : '#94a3b8' }}
                          >
                            {isFav ? '♥' : '♡'}
                          </button>
                        </div>
                        <div style={{ fontWeight: 900, fontSize: 'var(--fs-xl)', color: '#0f172a' }}>{formatCurrency(item.price)}</div>
                        <div style={{ fontSize: 'var(--fs-xs)', color: '#4b5563' }}>{item.metaDisplay}</div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                          <span className="badge badge-green" style={{ fontSize: 'var(--fs-2xs)' }}>{item.condLabel}</span>
                          <span style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>📍 {item.cityDisplay}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn btn-success"
                style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12, background: '#542B4B', borderColor: '#542B4B' }}
                onClick={() => submitTicketDirect({ category: 'OTHER', subject: t.buyInquirySubject(getCityLabel(activeCity, lang)), description: t.buyInquiryDesc(marketFilter) })}
              >
                {t.sendBuyInquiryBtn}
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
                    <div style={{ fontSize: 'var(--fs-3xl)', marginBottom: 4 }}>📷</div>
                  )}
                  <strong style={{ fontSize: 'var(--fs-md)' }}>{t.addPhotoTitle}</strong>
                  <span style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>{t.addPhotoSub}</span>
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
                    <label>{t.conditionLbl}</label>
                    <select className="select" value={sellForm.condition} onChange={(e) => setSellForm({ ...sellForm, condition: e.target.value })}>
                      <option value="USED">{t.filterUsed}</option>
                      <option value="NEW">{t.filterNew}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>{t.yearLbl}</label>
                    <select className="select" value={sellForm.year} onChange={(e) => setSellForm({ ...sellForm, year: e.target.value })}>
                      {['2026', '2025', '2024', '2023', '2022', '2021', '2020'].map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>{t.kmLbl}</label>
                    <input className="input" type="number" placeholder={t.kmPh} value={sellForm.km} onChange={(e) => setSellForm({ ...sellForm, km: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>{t.priceLbl}</label>
                    <input className="input" type="number" required placeholder={t.pricePh} value={sellForm.price} onChange={(e) => setSellForm({ ...sellForm, price: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>{t.detailsLbl}</label>
                  <textarea className="textarea" rows={2} placeholder={t.detailsPh} value={sellForm.details} onChange={(e) => setSellForm({ ...sellForm, details: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-success" style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12, background: '#542B4B', borderColor: '#542B4B' }}>
                  {t.publishBtn}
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
                    <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)' }}>{profileData.vehicle?.vehicle_code} · {profileData.vehicle?.registration_number}</div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563' }}>{profileData.vehicle?.vehicle_model} · {getCityLabel(activeCity, lang)}</div>
                  </div>
                  <PartnerGpsFreshnessBadge freshness={profileData.vehicle?.gps_freshness} lang={lang} />
                </div>
                <div style={{ fontSize: 'var(--fs-xs)', color: '#475569', background: '#f4f7f5', padding: 8, borderRadius: 8, marginBottom: 10 }}>
                  {t.gpsBatteryNote}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, fontSize: 'var(--fs-sm)' }}>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input type="checkbox" checked={Boolean(profileData.partner.gps_consent_given)} onChange={(e) => handleConsentToggle(e.target.checked)} />
                    {t.locationConsentLbl}
                  </label>
                  <select className="select" style={{ width: 'auto', padding: '4px 8px', fontSize: 'var(--fs-sm)' }} value={profileData.gps_config.interval_seconds} onChange={(e) => handleIntervalChange(e.target.value)}>
                    <option value="1">{t.secLive}</option>
                    <option value="2">{t.secEvery(2)}</option>
                    <option value="5">{t.secEvery(5)}</option>
                    <option value="10">{t.secEvery(10)}</option>
                    <option value="30">{t.secEvery(30)}</option>
                    <option value="60">{t.secEvery(60)}</option>
                  </select>
                </div>

                {liveMode !== 'off' && (
                  <div className="alert-banner alert-success" style={{ fontSize: 'var(--fs-xs)', marginBottom: 10 }}>
                    <strong>{liveMode === 'real' ? t.gpsRealActive : t.gpsSimActive}</strong> ({t.secIntervalTxt(intervalSeconds)})
                    {liveTelemetry && (
                      <div style={{ marginTop: 3 }}>
                        {t.coordsLbl} {liveTelemetry.lat}, {liveTelemetry.lng} · {t.speedLbl} {liveTelemetry.speed} {t.kmhUnit} · {t.savedPtsLbl} {pointsSavedCount}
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
                      else if (!navigator.geolocation) setError(t.geoUnsupportedErr);
                      else { setError(''); setLiveMode('real'); }
                    }}
                  >
                    {liveMode === 'real' ? t.stopRealGps : t.startRealGps}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${liveMode === 'sim' ? 'btn-danger' : 'btn-primary'}`}
                    disabled={!profileData.partner.gps_consent_given}
                    onClick={() => setLiveMode((m) => (m === 'sim' ? 'off' : 'sim'))}
                  >
                    {liveMode === 'sim' ? t.stopAutoTest : t.startAutoTest}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => handleSendGpsPing(false)}>{t.pingSimBtn}</button>
                  <button type="button" className="btn btn-sm" onClick={() => handleSendGpsPing(true)}>{t.pingDevBtn}</button>
                  <button type="button" className="btn btn-sm" onClick={() => setOfflineSim((o) => !o)}>{offlineSim ? t.offlineOn : t.offlineOff}</button>
                  {gpsQueue.length > 0 && <button type="button" className="btn btn-sm btn-success" onClick={handleFlushQueue}>{t.syncQueuedBtn(gpsQueue.length)}</button>}
                </div>
              </div>
            </div>
          )}

          {/* DRAWER SUB-PAGE: BOOKINGS */}
          {activePage === 'bookings' && (
            <div className="card" style={{ padding: 14 }}>
              <h4 className="card-title" style={{ marginBottom: 10 }}>{t.myBookingsTitle(ticketsData.tickets.length)}</h4>
              {ticketsData.tickets.length === 0 ? (
                <div className="empty-state">{t.noBookingsMsg}</div>
              ) : (
                ticketsData.tickets.map((tItem) => (
                  <div key={tItem.id} style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{tItem.ticket_code} · {getTicketCategoryLabel(tItem.category, lang)}</strong>
                      <PartnerApprovalBadge status={tItem.status} lang={lang} />
                    </div>
                    <div style={{ marginTop: 2 }}>{tItem.subject}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>{formatDateTime(tItem.created_at)}</div>
                    {tItem.resolution_notes && <div style={{ color: '#542B4B', fontSize: 'var(--fs-xs)', marginTop: 2 }}>{t.updateLbl} {tItem.resolution_notes}</div>}
                  </div>
                ))
              )}
            </div>
          )}

          {/* DRAWER SUB-PAGE: FAVORITES */}
          {activePage === 'favorites' && (
            <div className="card" style={{ padding: 14 }}>
              <h4 className="card-title" style={{ marginBottom: 10 }}>{t.myFavTitle(favListings.length)}</h4>
              {favListings.length === 0 ? (
                <div className="empty-state">{t.noFavsMsg}</div>
              ) : (
                favListings.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-md)' }}>
                    <div>
                      <strong>{item.titleDisplay}</strong> — {formatCurrency(item.price)}
                      <div style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>{item.cityDisplay} · {item.metaDisplay}</div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => toggleFavorite(item.id)}>{t.removeBtn}</button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* DRAWER SUB-PAGE: SETTINGS */}
          {activePage === 'settings' && profileData && (
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h4 className="card-title" style={{ margin: 0 }}>{t.settingsTitle}</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
                <ProfileAvatar key={profilePhotoSrc || 'settings-avatar'} src={profilePhotoSrc} initials={userInitials} name={partnerName} size={68} border="2.5px solid #542B4B" fontSize="var(--fs-xl)" />
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)', color: '#0f172a' }}>{partnerName}</div>
                  <div style={{ fontSize: 'var(--fs-xs)', color: '#64748b', marginBottom: 6 }}>{profileData.partner.partner_code}</div>
                  <label
                    className="btn btn-sm btn-success"
                    style={{ background: '#542B4B', borderColor: '#542B4B', cursor: uploadingPhoto ? 'wait' : 'pointer', opacity: uploadingPhoto ? 0.7 : 1 }}
                  >
                    📷 {uploadingPhoto ? t.uploadingPhotoBtn : t.uploadPhotoBtn}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingPhoto}
                      style={{ display: 'none' }}
                      onChange={handleProfilePhotoChange}
                    />
                  </label>
                </div>
              </div>
              <div style={{ fontSize: 'var(--fs-md)' }}><strong>{t.driverNameLbl}</strong> {profileData.partner.full_name} ({profileData.partner.partner_code})</div>
              <div style={{ fontSize: 'var(--fs-md)' }}><strong>{t.mobileLbl}</strong> {profileData.partner.mobile}</div>
              <div style={{ fontSize: 'var(--fs-md)' }}><strong>{t.payoutAccLbl}</strong> {profileData.partner.payout_masked}</div>
              <div style={{ fontSize: 'var(--fs-md)' }}><strong>{t.cityLbl}</strong> {getCityLabel(activeCity, lang)}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={toggleLanguage}>🌐 {t.drawerLang} → {t.drawerLangSwitchBadge}</button>
                <button type="button" className="btn btn-sm" onClick={() => onSwitchPortal('/')}>{t.switchPortalBtn}</button>
                <button type="button" className="btn btn-sm btn-danger" onClick={handleLogout}>{t.logoutBtn}</button>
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
            <span>{t.navHome}</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${activePage === 'ads' ? 'active' : ''}`} onClick={() => goTo('ads')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
            <span>{t.navAd}</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${activePage === 'help' ? 'active-danger' : ''}`} onClick={() => goTo('help')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
            <span>{t.navHelp}</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${activePage === 'services' ? 'active' : ''}`} onClick={() => goTo('services')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
            <span>{t.navServices}</span>
          </button>
          <button type="button" className={`partner-5tab-btn ${['buysell', 'buy', 'sell'].includes(activePage) ? 'active' : ''}`} onClick={() => goTo('buysell')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
            <span>{t.navBuySell}</span>
          </button>
        </div>
      </nav>

      {/* Slide-Over Profile Drawer (Screen #8 matching Mockup) */}
      {drawerOpen && (
        <div className="partner-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="partner-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ background: 'linear-gradient(135deg, #3D1D35 0%, #542B4B 100%)', color: '#ffffff', padding: '18px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  style={{ border: 'none', background: 'transparent', color: '#fff', fontSize: 'var(--fs-xl)', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
                <ProfileAvatar key={profilePhotoSrc || 'drawer-avatar'} src={profilePhotoSrc} initials={userInitials} name={partnerName} size={50} border="2px solid #ffffff" fontSize="var(--fs-lg)" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)' }}>{partnerName}</div>
                  <div style={{ fontSize: 'var(--fs-sm)', opacity: 0.9 }}>+91 {profileData?.partner?.mobile || ''}</div>
                </div>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('vehicle')}>
                <span>🛺</span><span>{t.drawerVehicle}</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('ads', 'earnings')}>
                <span>💼</span><span>{t.drawerEarnings}</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('bookings')}>
                <span>📅</span><span>{t.drawerBookings}</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('favorites')}>
                <span>♡</span><span>{t.drawerFavs}</span>
              </button>
              <button
                type="button"
                className="partner-drawer-item"
                onClick={toggleLanguage}
                style={{ justifyContent: 'space-between' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span>🌐</span>
                  <span>{t.drawerLang}</span>
                </span>
                <span className="badge badge-green" style={{ fontSize: 'var(--fs-2xs)' }}>
                  {t.drawerLangSwitchBadge}
                </span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('settings')}>
                <span>⚙️</span><span>{t.drawerSettings}</span>
              </button>
              <button type="button" className="partner-drawer-item" onClick={() => goTo('help')}>
                <span>❓</span><span>{t.drawerHelp}</span>
              </button>
              <button type="button" className="partner-drawer-item" style={{ color: '#dc2626' }} onClick={handleLogout}>
                <span>↪</span><span>{t.drawerLogout}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
