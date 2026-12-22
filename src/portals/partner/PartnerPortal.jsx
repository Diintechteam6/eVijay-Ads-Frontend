import { useCallback, useEffect, useRef, useState } from 'react';
import PartnerInstallPopup from '../../components/PartnerInstallPopup';
import RouteMap from '../../components/RouteMap';
import {
  apiRequest,
  apiUrl,
  clearStoredSession,
  compressImageToDataUrl,
  formatCurrency,
  formatDateTime,
  getStoredSession,
  saveStoredSession
} from '../../lib/api';
import { APP_ENV } from '../../lib/env';
import { createPortalSocket } from '../../lib/socket';
import { INDIA_STATES_AND_CITIES, getAreasForCity } from '../../lib/indiaLocations';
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

const PARTNER_TYPE_LABELS = {
  DRIVER_RIDER_USER: { en: 'Driver / Rider / User', hi: 'ड्राइवर / राइडर / यूज़र' },
  TECHNICIAN: { en: 'Technician', hi: 'टेक्नीशियन' },
  SERVICE_STATION: { en: 'Service Station', hi: 'सर्विस स्टेशन' },
  FINANCER: { en: 'Financer', hi: 'फाइनेंसर' },
  INSURANCE: { en: 'Insurance', hi: 'इंश्योरेंस' },
  AGENCY: { en: 'Agency', hi: 'एजेंसी' },
  MANUFACTURER: { en: 'Manufacturer', hi: 'मैन्युफैक्चरर' },
  CHARGING_STATIONS: { en: 'Charging Stations', hi: 'चार्जिंग स्टेशन' },
  SELLER: { en: 'Seller', hi: 'सेलर' },
  OTHERS: { en: 'Others', hi: 'अन्य' }
};

function PartnerApprovalBadge({ status, lang }) {
  const { cls, label } = getApprovalBadgeMeta(status, lang);
  return <span className={`badge ${cls}`}>{label}</span>;
}

function PartnerAssignmentStatusBadge({ status, lang }) {
  const { cls, label } = getAssignmentBadgeMeta(status, lang);
  return <span className={`badge ${cls}`}>{label}</span>;
}

function PartnerGpsFreshnessBadge({ freshness, showTime = true, lang, compact = false }) {
  const { cls, dot, text } = getGpsBadgeMeta(freshness, showTime, lang);
  return (
    <span
      className={`badge ${cls}`}
      style={compact ? { fontSize: 10, padding: '5px 8px', minHeight: 28, whiteSpace: 'nowrap', lineHeight: 1.3, width: '100%', justifyContent: 'center', display: 'inline-flex', alignItems: 'center' } : undefined}
    >
      <span style={{ width: compact ? 5 : 6, height: compact ? 5 : 6, borderRadius: '50%', background: dot, flexShrink: 0 }} />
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
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!session) {
      if (onSwitchPortal) onSwitchPortal('/partner/login');
      else if (typeof window !== 'undefined') window.location.replace('/partner/login');
    }
  }, [session, onSwitchPortal]);

  // 8+ Screens & Drawer State matching uploaded Partner Mobile App UI
  const [activePage, setActivePage] = useState('home'); // home | ads | help | services | buysell | buy | sell | vehicle | bookings | favorites | settings
  const [adSubTab, setAdSubTab] = useState('campaigns'); // earnings | campaigns | requests
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState('');
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locationForm, setLocationForm] = useState({ city: '', operating_zone: '' });
  const [savingLocation, setSavingLocation] = useState(false);
  const [payoutKycOpen, setPayoutKycOpen] = useState(false);
  const [withdrawHistoryModalOpen, setWithdrawHistoryModalOpen] = useState(false);
  const [adRequestFormOpen, setAdRequestFormOpen] = useState(false);
  const [adRequestNote, setAdRequestNote] = useState('');
  const [nowTs] = useState(() => Date.now());
  const [payoutKycForm, setPayoutKycForm] = useState({
    upi_id: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: ''
  });
  const [savingPayoutKyc, setSavingPayoutKyc] = useState(false);
  const [payoutKycMode, setPayoutKycMode] = useState('UPI'); // 'UPI' | 'BANK' | 'BOTH'

  const [adsData, setAdsData] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [ticketsData, setTicketsData] = useState({ tickets: [], ad_requests: [], support_tickets: [] });
  const [broadcasts, setBroadcasts] = useState([]);

  // Help / Services / Wallet / Marketplace state
  const [ticketForm, setTicketForm] = useState({ category: 'VEHICLE_MAINTENANCE', subject: '', description: '' });
  const [otherHelpOpen, setOtherHelpOpen] = useState(false);
  const [selectedServiceIds, setSelectedServiceIds] = useState(['general']);
  const [serviceNote, setServiceNote] = useState('');
  const [withdrawForm, setWithdrawForm] = useState({ amount: '', payout_method: 'UPI', notes: '' });
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [localPhotoPreview, setLocalPhotoPreview] = useState('');
  const [photoFeedback, setPhotoFeedback] = useState({ type: '', text: '' });

  const [marketFilter, setMarketFilter] = useState('ALL'); // ALL | NEW | USED
  const [marketSearchOpen, setMarketSearchOpen] = useState(false);
  const [marketSearch, setMarketSearch] = useState('');
  const [backendListings, setBackendListings] = useState([]);
  const [selectedListing, setSelectedListing] = useState(null);
  const [detailPhotoIdx, setDetailPhotoIdx] = useState(0);
  const [publishingSell, setPublishingSell] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      const saved = localStorage.getItem('evijay_partner_favs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [sellForm, setSellForm] = useState({
    vehicle_category: 'E_RICKSHAW',
    brand_model: '',
    year: '2024',
    km: '',
    price: '',
    battery_info: '',
    range_km: '',
    ownership: '',
    operating_area: '',
    seller_mobile: '',
    details: '',
    condition: 'USED',
    photos: []
  });

  // GPS tracking state
  const [gpsQueue, setGpsQueue] = useState([]);
  const [offlineSim, setOfflineSim] = useState(false);
  const [liveMode, setLiveMode] = useState('off'); // off | real | sim
  const [liveTelemetry, setLiveTelemetry] = useState(null);
  const [pointsSavedCount, setPointsSavedCount] = useState(0);
  const [providerRequests, setProviderRequests] = useState([]);
  const [providerActionBusyId, setProviderActionBusyId] = useState('');
  const [servicePartnersList, setServicePartnersList] = useState([]);
  const [servicePartnersLoading, setServicePartnersLoading] = useState(false);
  const [selectedMapPartnerType, setSelectedMapPartnerType] = useState('ALL');
  const [selectedMapPartnerId, setSelectedMapPartnerId] = useState('');
  const [mapMenuOpen, setMapMenuOpen] = useState(false);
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
      const [a, e, p, t, m, br, nt, pr] = await Promise.all([
        apiRequest('PARTNER', '/api/partner/ads').catch(() => null),
        apiRequest('PARTNER', '/api/partner/earnings').catch(() => null),
        apiRequest('PARTNER', '/api/partner/profile').catch(() => null),
        apiRequest('PARTNER', '/api/partner/tickets').catch(() => null),
        apiRequest('PARTNER', '/api/partner/marketplace').catch(() => ({ listings: [] })),
        apiRequest('PARTNER', '/api/partner/broadcasts').catch(() => ({ broadcasts: [] })),
        apiRequest('PARTNER', '/api/notifications').catch(() => ({ notifications: [], unread_count: 0 })),
        isServiceProvider ? apiRequest('PARTNER', '/api/partner/provider-requests').catch(() => ({ service_requests: [] })) : Promise.resolve({ service_requests: [] })
      ]);
      setAdsData(a || { current_ad: null, previous_ads: [], ui_state: {} });
      if (e) setEarningsData(e);
      if (p) setProfileData(p);
      if (t) setTicketsData(t);
      setBackendListings(m?.listings || []);
      setBroadcasts(br?.broadcasts || []);
      setNotifications(nt?.notifications || []);
      setUnreadCount(Number(nt?.unread_count || 0));
      setProviderRequests(pr?.service_requests || []);
    } catch (err) {
      setError(err.message);
    }
  }, [session, setNotifications, setUnreadCount]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    Promise.all([
      apiRequest('PARTNER', '/api/partner/ads').catch(() => null),
      apiRequest('PARTNER', '/api/partner/earnings').catch(() => null),
      apiRequest('PARTNER', '/api/partner/profile').catch(() => null),
      apiRequest('PARTNER', '/api/partner/tickets').catch(() => null),
      apiRequest('PARTNER', '/api/partner/marketplace').catch(() => ({ listings: [] })),
      apiRequest('PARTNER', '/api/partner/broadcasts').catch(() => ({ broadcasts: [] })),
      apiRequest('PARTNER', '/api/notifications').catch(() => ({ notifications: [], unread_count: 0 })),
      isServiceProvider ? apiRequest('PARTNER', '/api/partner/provider-requests').catch(() => ({ service_requests: [] })) : Promise.resolve({ service_requests: [] })
    ]).then(([a, e, p, t, m, br, nt, pr]) => {
      if (!active) return;
      setAdsData(a || { current_ad: null, previous_ads: [], ui_state: {} });
      if (e) setEarningsData(e);
      if (p) setProfileData(p);
      if (t) setTicketsData(t);
      setBackendListings(m?.listings || []);
      setBroadcasts(br?.broadcasts || []);
      setNotifications(nt?.notifications || []);
      setUnreadCount(Number(nt?.unread_count || 0));
      setProviderRequests(pr?.service_requests || []);
      setError('');
    }).catch((err) => {
      if (active) setError(err.message);
    });
    let consecutiveMisses = 0;
    const notifTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (consecutiveMisses > 0) {
        consecutiveMisses -= 1;
        return;
      }
      Promise.all([
        apiRequest('PARTNER', '/api/notifications').catch(() => null),
        apiRequest('PARTNER', '/api/partner/broadcasts').catch(() => null)
      ]).then(([nt, br]) => {
        if (!active) return;
        if (!nt && !br) {
          consecutiveMisses = 4;
          return;
        }
        if (nt) {
          setNotifications(nt.notifications || []);
          setUnreadCount(Number(nt.unread_count || 0));
        }
        if (br) {
          setBroadcasts(br.broadcasts || []);
        }
      });
    }, 15000);
    return () => {
      active = false;
      clearInterval(notifTimer);
    };
  }, [session, setNotifications, setUnreadCount]);

  const resolveCoordsToPlace = useCallback(async (latitude, longitude) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=${lang}`
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        const areaPart = addr.suburb || addr.neighbourhood || addr.road || '';
        const cityPart = addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
        const place = areaPart && cityPart && areaPart.toLowerCase() !== cityPart.toLowerCase()
          ? `${areaPart}, ${cityPart}`
          : (cityPart || areaPart);
        if (place) return place;
      }
    } catch {
      /* fall back to nearest city or profile city */
    }
    const knownCities = [
      { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
      { name: 'Kanpur', lat: 26.4499, lng: 80.3319 },
      { name: 'Varanasi', lat: 25.3176, lng: 82.9739 },
      { name: 'Gorakhpur', lat: 26.7606, lng: 83.3732 },
      { name: 'Prayagraj', lat: 25.4358, lng: 81.8463 },
      { name: 'Agra', lat: 27.1767, lng: 78.0081 },
      { name: 'Meerut', lat: 28.9845, lng: 77.7064 },
      { name: 'Noida', lat: 28.5355, lng: 77.391 },
      { name: 'Delhi', lat: 28.6139, lng: 77.209 },
      { name: 'Gurugram', lat: 28.4595, lng: 77.0266 },
      { name: 'Muzaffarpur', lat: 26.1197, lng: 85.391 },
      { name: 'Patna', lat: 25.5941, lng: 85.1376 },
      { name: 'Samastipur', lat: 25.8629, lng: 85.7811 },
      { name: 'Darbhanga', lat: 26.1542, lng: 85.8918 }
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
    return nearest && minDist < 0.8 ? nearest.name : '';
  }, [lang]);

  function detectLiveLocation() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const place = await resolveCoordsToPlace(pos.coords.latitude, pos.coords.longitude);
        if (place) {
          setDetectedLocation(place);
          const parts = place.split(',').map((s) => s.trim()).filter(Boolean);
          const nextCity = parts.length > 1 ? parts[parts.length - 1] : parts[0] || '';
          const nextZone = parts.length > 1 ? parts.slice(0, -1).join(', ') : '';
          setLocationForm((prev) => ({
            city: nextCity || prev.city,
            operating_zone: nextZone || prev.operating_zone
          }));
        }
        setDetectingLocation(false);
      },
      () => {
        setDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  useEffect(() => {
    if (!session || typeof navigator === 'undefined' || !navigator.geolocation) return;
    let cancelled = false;
    const runGeo = () => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const place = await resolveCoordsToPlace(pos.coords.latitude, pos.coords.longitude);
          if (!cancelled && place) setDetectedLocation(place);
        },
        () => { /* keep registered city/zone fallback if permission denied */ },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    };
    if (navigator.permissions?.query) {
      navigator.permissions.query({ name: 'geolocation' })
        .then((perm) => {
          if (!cancelled && perm.state !== 'denied') runGeo();
        })
        .catch(() => { if (!cancelled) runGeo(); });
    } else {
      runGeo();
    }
    return () => { cancelled = true; };
  }, [session, resolveCoordsToPlace]);

  async function handleSavePartnerLocation(e) {
    e.preventDefault();
    const cleanCity = String(locationForm.city || '').trim();
    const cleanZone = String(locationForm.operating_zone || '').trim();
    if (!cleanCity) return;
    setSavingLocation(true);
    setError('');
    try {
      await apiRequest('PARTNER', '/api/partner/profile', {
        method: 'PATCH',
        body: { city: cleanCity, operating_zone: cleanZone }
      });
      setDetectedLocation(cleanZone ? `${cleanZone}, ${cleanCity}` : cleanCity);
      setLocationModalOpen(false);
      setMsg(lang === 'hi' ? `लोकेशन अपडेट हो गई: ${cleanZone ? `${cleanZone}, ` : ''}${cleanCity}` : `Location updated to ${cleanZone ? `${cleanZone}, ` : ''}${cleanCity}`);
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingLocation(false);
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

  useEffect(() => {
    if (!session?.accessToken) return;
    const socket = createPortalSocket('PARTNER');
    if (!socket) return;
    const onPartnerUpdate = (payload) => {
      loadPartnerData();
      if (payload?.message) setMsg(payload.message);
      else if (payload?.title) setMsg(payload.title);
    };
    socket.on('partner:ticket_update', onPartnerUpdate);
    socket.on('partner:service_request', onPartnerUpdate);
    socket.on('partner:notification', onPartnerUpdate);
    socket.on('broadcast:offer', onPartnerUpdate);
    return () => {
      socket.off('partner:ticket_update', onPartnerUpdate);
      socket.off('partner:service_request', onPartnerUpdate);
      socket.off('partner:notification', onPartnerUpdate);
      socket.off('broadcast:offer', onPartnerUpdate);
      socket.disconnect();
    };
  }, [session?.accessToken, loadPartnerData]);

  async function handleLogout() {
    setLiveMode('off');
    setDrawerOpen(false);
    setLocalPhotoPreview('');
    setPhotoFeedback({ type: '', text: '' });
    try { await apiRequest('PARTNER', '/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    clearStoredSession('PARTNER');
    setSession(null);
    if (onSwitchPortal) onSwitchPortal('/partner/login');
    else if (typeof window !== 'undefined') window.location.replace('/partner/login');
  }

  async function handleProviderServiceAction(reqItem, nextStatus) {
    setError('');
    setMsg('');
    setProviderActionBusyId(reqItem.id);
    try {
      await apiRequest('PARTNER', `/api/partner/provider-requests/${reqItem.id}`, {
        method: 'PATCH',
        body: { status: nextStatus }
      });
      setMsg(
        nextStatus === 'IN_PROGRESS'
          ? (lang === 'hi' ? `ई-रिक्शा सर्विस अनुरोध (${reqItem.ticket_code}) स्वीकार किया गया।` : `Accepted E-Rickshaw request (${reqItem.ticket_code}).`)
          : (lang === 'hi' ? `ई-रिक्शा सर्विस (${reqItem.ticket_code}) पूर्ण चिह्नित की गई।` : `Marked E-Rickshaw service (${reqItem.ticket_code}) completed.`)
      );
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    } finally {
      setProviderActionBusyId('');
    }
  }

  async function handleRedButtonTap(customNotes = '') {
    setError('');
    setMsg('');
    const noteText = typeof customNotes === 'string' && customNotes.trim()
      ? customNotes.trim()
      : 'Partner requested new ad via Partner Mobile App.';
    try {
      const res = await apiRequest('PARTNER', '/api/partner/ad-request', {
        method: 'POST',
        body: { notes: noteText }
      });
      setMsg(lang === 'hi' && res.message && /[\u0900-\u097F]/.test(res.message) ? res.message : t.adReqOk);
      setAdRequestNote('');
      setAdRequestFormOpen(false);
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

  async function submitTicketDirect({ category = 'OTHER', target_partner_type = null, subject, description = '', priority = 'MEDIUM' }) {
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('PARTNER', '/api/partner/tickets', {
        method: 'POST',
        body: { category, target_partner_type, subject, description, priority }
      });
      const notifiedText = res.providers_notified > 0
        ? (lang === 'hi' ? ` (${res.providers_notified} पार्टनर्स को सूचना भेजी गई)` : ` (${res.providers_notified} providers notified)`)
        : '';
      setMsg(`${t.ticketCreatedMsg(res.ticket.ticket_code)}${notifiedText}`);
      loadPartnerData();
      return res.ticket;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }

  async function handleCreateTicket(e) {
    e.preventDefault();
    const ok = await submitTicketDirect({
      ...ticketForm,
      priority: ticketForm.category === 'VEHICLE_MAINTENANCE' ? 'HIGH' : 'MEDIUM'
    });
    if (ok) {
      setTicketForm({ category: 'VEHICLE_MAINTENANCE', subject: '', description: '' });
      setOtherHelpOpen(false);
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

  async function handleSavePayoutKyc(e) {
    e.preventDefault();
    const cleanUpi = String(payoutKycForm.upi_id || '').trim();
    const cleanBankName = String(payoutKycForm.bank_account_name || '').trim();
    const cleanBankNum = String(payoutKycForm.bank_account_number || '').trim();
    const cleanIfsc = String(payoutKycForm.bank_ifsc || '').trim().toUpperCase();
    const needUpi = payoutKycMode === 'UPI' || payoutKycMode === 'BOTH';
    const needBank = payoutKycMode === 'BANK' || payoutKycMode === 'BOTH';
    if (needUpi && !cleanUpi) {
      setError(lang === 'hi' ? 'कृपया सही UPI ID दर्ज करें।' : 'Please enter a valid UPI ID.');
      return;
    }
    if (needBank && (!cleanBankName || !cleanBankNum || !cleanIfsc)) {
      setError(lang === 'hi' ? 'कृपया बैंक अकाउंट की सभी जानकारी भरें।' : 'Please enter Account Holder Name, Account Number, and IFSC Code.');
      return;
    }
    setSavingPayoutKyc(true);
    setError('');
    setMsg('');
    try {
      await apiRequest('PARTNER', '/api/partner/profile', {
        method: 'PATCH',
        body: {
          payout_method: payoutKycMode === 'BANK' ? 'BANK' : 'UPI',
          upi_id: needUpi ? cleanUpi : undefined,
          bank_account_name: needBank ? cleanBankName : undefined,
          bank_account_number: needBank ? cleanBankNum : undefined,
          bank_ifsc: needBank ? cleanIfsc : undefined
        }
      });
      setPayoutKycOpen(false);
      setWithdrawForm((prev) => ({ ...prev, payout_method: payoutKycMode === 'BANK' ? 'BANK' : 'UPI' }));
      setMsg(lang === 'hi' ? 'पेआउट KYC (बैंक / UPI) सफलतापूर्वक सेव हो गया।' : 'Payout KYC (Bank / UPI) saved successfully.');
      loadPartnerData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPayoutKyc(false);
    }
  }

  async function handleRequestWithdrawal(e) {
    e.preventDefault();
    if (submittingWithdraw) return;
    setError('');
    setMsg('');
    const availableMethods = profileData?.partner?.available_payout_methods || [];
    if (availableMethods.length === 0) {
      setPayoutKycOpen(true);
      setError(lang === 'hi' ? 'पैसे निकालने से पहले कृपया अपनी बैंक / UPI KYC पूरी करें।' : 'Please complete your Bank / UPI Payout KYC before withdrawing.');
      return;
    }
    const amt = Number(withdrawForm.amount);
    if (!Number.isFinite(amt) || amt < 1000) {
      setError(lang === 'hi' ? 'कम से कम ₹1,000 निकाल सकते हैं।' : 'Minimum withdrawal amount is ₹1,000.');
      return;
    }
    const chosenMethod = availableMethods.includes(withdrawForm.payout_method) ? withdrawForm.payout_method : availableMethods[0];
    setSubmittingWithdraw(true);
    try {
      const key = `WDR-${Date.now()}-${amt}`;
      const res = await apiRequest('PARTNER', '/api/partner/withdrawals', {
        method: 'POST',
        body: {
          amount: amt,
          payout_method: chosenMethod,
          notes: withdrawForm.notes,
          idempotency_key: key
        }
      });
      setMsg(t.withdrawSubmittedMsg(res.withdrawal.withdrawal_code, formatCurrency(res.withdrawal.amount)));
      setWithdrawForm({ amount: '', payout_method: chosenMethod, notes: '' });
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

  async function handlePublishSell(e) {
    e.preventDefault();
    if (publishingSell) return;
    setError('');
    const priceNum = Number(sellForm.price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError(t.invalidPriceErr);
      return;
    }
    setPublishingSell(true);
    try {
      const res = await apiRequest('PARTNER', '/api/partner/marketplace', {
        method: 'POST',
        body: {
          vehicle_category: sellForm.vehicle_category,
          brand_model: sellForm.brand_model || (sellForm.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : 'e-Rickshaw'),
          condition: normalizeCondition(sellForm.condition),
          year: sellForm.year,
          km_driven: Number(sellForm.km || 0),
          price: priceNum,
          battery_info: sellForm.battery_info,
          range_km: sellForm.range_km,
          ownership: sellForm.ownership,
          city: activeCity,
          operating_area: sellForm.operating_area || profileData?.vehicle?.operating_zone || '',
          seller_mobile: sellForm.seller_mobile || profileData?.partner?.mobile || '',
          description: sellForm.details,
          photos: sellForm.photos.length > 0
            ? sellForm.photos.slice(0, 5)
            : (profileData?.vehicle?.vehicle_photo_url ? [profileData.vehicle.vehicle_photo_url] : [])
        }
      });
      if (res?.listing) {
        setBackendListings((prev) => [res.listing, ...prev]);
      }
      setSellForm({
        vehicle_category: 'E_RICKSHAW',
        brand_model: '',
        year: '2024',
        km: '',
        price: '',
        battery_info: '',
        range_km: '',
        ownership: '',
        operating_area: '',
        seller_mobile: '',
        details: '',
        condition: 'USED',
        photos: []
      });
      setMsg(t.listingPublishedMsg);
      setActivePage('buysell');
    } catch (err) {
      setError(err.message);
    } finally {
      setPublishingSell(false);
    }
  }

  async function handleMarkListingSold(item) {
    if (!item?.id || !item?.is_mine) return;
    setError('');
    try {
      await apiRequest('PARTNER', `/api/partner/marketplace/${item.id}/status`, {
        method: 'PATCH',
        body: { status: 'SOLD' }
      });
      setBackendListings((prev) => prev.filter((x) => x.id !== item.id));
      setSelectedListing(null);
      setMsg(t.listingSoldMsg);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleProfilePhotoChange(e) {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file || uploadingPhoto) {
      inputEl.value = '';
      return;
    }
    setError('');
    setMsg('');
    setPhotoFeedback({ type: '', text: '' });
    setUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, { maxSize: 480, quality: 0.82 });
      setLocalPhotoPreview(dataUrl);
      const updated = await apiRequest('PARTNER', '/api/partner/profile', {
        method: 'PATCH',
        body: { driver_photo: dataUrl }
      });
      setProfileData(updated);
      const nextUrl = updated?.partner?.driver_photo_url || dataUrl;
      if (session?.user && nextUrl) {
        saveStoredSession('PARTNER', {
          ...session,
          user: {
            ...session.user,
            driver_photo_url: nextUrl,
            ...(session.user.partner ? { partner: { ...session.user.partner, driver_photo_url: nextUrl } } : {})
          }
        });
      }
      setLocalPhotoPreview('');
      setMsg(t.photoUpdatedMsg);
      setPhotoFeedback({ type: 'success', text: t.photoUpdatedMsg });
    } catch (err) {
      setLocalPhotoPreview('');
      setError(err.message);
      setPhotoFeedback({ type: 'error', text: err.message });
    } finally {
      inputEl.value = '';
      setUploadingPhoto(false);
    }
  }

  const partnerType = session?.user?.partner_type || profileData?.partner?.partner_type || 'DRIVER_RIDER_USER';
  const customPartnerRole = session?.user?.custom_partner_role || profileData?.partner?.custom_partner_role || '';
  const partnerTypeLabel = (partnerType === 'OTHERS' && customPartnerRole)
    ? customPartnerRole
    : (PARTNER_TYPE_LABELS[partnerType]?.[lang === 'hi' ? 'hi' : 'en'] || partnerType);
  const loadServicePartnersMap = useCallback(async () => {
    setServicePartnersLoading(true);
    try {
      const res = await apiRequest('PARTNER', '/api/partner/service-partners');
      setServicePartnersList(res?.service_partners || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setServicePartnersLoading(false);
    }
  }, []);

  function openServicePartnersMap() {
    goTo('service-partners-map');
    loadServicePartnersMap();
  }
  const customRoleGrantsService = partnerType === 'OTHERS' && /service|repair|mechanic|tech|garage|battery|charging/i.test(customPartnerRole);
  const allProviderTypes = ['TECHNICIAN', 'SERVICE_STATION', 'FINANCER', 'INSURANCE', 'AGENCY', 'MANUFACTURER', 'CHARGING_STATIONS', 'SELLER', 'OTHERS'];
  const isServiceProvider = allProviderTypes.includes(partnerType);
  const isFinancer = partnerType === 'FINANCER';
  const isInsurance = partnerType === 'INSURANCE';
  const isChargingStation = partnerType === 'CHARGING_STATIONS';
  const isAgencyOrMfg = ['AGENCY', 'MANUFACTURER'].includes(partnerType);
  const myVehicleCount = backendListings.filter((x) => x.is_mine).length;
  const canAccessAds = partnerType === 'DRIVER_RIDER_USER';
  const canAccessVehicle = partnerType === 'DRIVER_RIDER_USER';
  const canAccessServices = partnerType === 'DRIVER_RIDER_USER' || isServiceProvider || customRoleGrantsService;

  const partnerHelpCategories = [
    { targetType: 'TECHNICIAN', category: 'TECHNICIAN_REQUEST', icon: 'tech', accent: '#0284C7', bg: 'linear-gradient(145deg, #F0F9FF 0%, #E0F2FE 100%)', border: 'rgba(2, 132, 199, 0.22)', en: 'Technician', hi: 'टेक्नीशियन', subEn: 'On-spot Repair', subHi: 'तुरंत मरम्मत', subjectEn: 'Technician Help Needed', subjectHi: 'टेक्नीशियन सहायता अनुरोध' },
    { targetType: 'SERVICE_STATION', category: 'SERVICE_STATION_REQUEST', icon: 'station', accent: '#059669', bg: 'linear-gradient(145deg, #ECFDF5 0%, #D1FAE5 100%)', border: 'rgba(5, 150, 105, 0.22)', en: 'Service Station', hi: 'सर्विस स्टेशन', subEn: 'Full Checkup', subHi: 'फुल सर्विस', subjectEn: 'Service Station Help Needed', subjectHi: 'सर्विस स्टेशन सहायता अनुरोध' },
    { targetType: 'FINANCER', category: 'FINANCE_REQUEST', icon: 'finance', accent: '#D97706', bg: 'linear-gradient(145deg, #FFFBEB 0%, #FEF3C7 100%)', border: 'rgba(217, 119, 6, 0.24)', en: 'Financer', hi: 'फाइनेंसर', subEn: 'Loan & EMI', subHi: 'लोन व ईएमआई', subjectEn: 'E-Rickshaw Finance / Loan Help', subjectHi: 'ई-रिक्शा फाइनेंस / लोन सहायता' },
    { targetType: 'INSURANCE', category: 'INSURANCE_REQUEST', icon: 'insurance', accent: '#2563EB', bg: 'linear-gradient(145deg, #EFF6FF 0%, #DBEAFE 100%)', border: 'rgba(37, 99, 235, 0.22)', en: 'Insurance', hi: 'इंश्योरेंस', subEn: 'Policy & Claim', subHi: 'पॉलिसी व क्लेम', subjectEn: 'E-Rickshaw Insurance Help', subjectHi: 'ई-रिक्शा इंश्योरेंस सहायता' },
    { targetType: 'AGENCY', category: 'AGENCY_REQUEST', icon: 'agency', accent: '#7C3AED', bg: 'linear-gradient(145deg, #F5F3FF 0%, #EDE9FE 100%)', border: 'rgba(124, 58, 237, 0.22)', en: 'Agency', hi: 'एजेंसी', subEn: 'Fleet & Ads', subHi: 'फ्लीट व विज्ञापन', subjectEn: 'Agency Support Needed', subjectHi: 'एजेंसी सहायता अनुरोध' },
    { targetType: 'MANUFACTURER', category: 'MANUFACTURER_REQUEST', icon: 'mfg', accent: '#DB2777', bg: 'linear-gradient(145deg, #FDF2F8 0%, #FCE7F3 100%)', border: 'rgba(219, 39, 119, 0.22)', en: 'Manufacturer', hi: 'मैन्युफैक्चरर', subEn: 'OEM Support', subHi: 'OEM सहायता', subjectEn: 'Manufacturer Support Needed', subjectHi: 'मैन्युफैक्चरर सहायता अनुरोध' },
    { targetType: 'CHARGING_STATIONS', category: 'CHARGING_REQUEST', icon: 'charging', accent: '#16A34A', bg: 'linear-gradient(145deg, #F0FDF4 0%, #DCFCE7 100%)', border: 'rgba(22, 163, 74, 0.22)', en: 'Charging Stations', hi: 'चार्जिंग स्टेशन', subEn: 'Fast Charge', subHi: 'फास्ट चार्जिंग', subjectEn: 'EV Charging Station Request', subjectHi: 'EV चार्जिंग स्टेशन अनुरोध' },
    { targetType: 'SELLER', category: 'SELLER_REQUEST', icon: 'seller', accent: '#EA580C', bg: 'linear-gradient(145deg, #FFF7ED 0%, #FFEDD5 100%)', border: 'rgba(234, 88, 12, 0.22)', en: 'Seller', hi: 'सेलर', subEn: 'Parts & Deals', subHi: 'पार्ट्स व डील', subjectEn: 'Parts / Seller Help Needed', subjectHi: 'पार्ट्स / सेलर सहायता अनुरोध' },
    { targetType: 'OTHERS', category: 'OTHERS_REQUEST', icon: 'others', accent: '#542B4B', bg: 'linear-gradient(145deg, #F8F3F7 0%, #EFE5ED 100%)', border: 'rgba(84, 43, 75, 0.22)', en: 'Others', hi: 'अन्य (Others)', subEn: 'General Help & Support', subHi: 'सामान्य सहायता व सपोर्ट', subjectEn: 'General Partner Help Needed', subjectHi: 'अन्य सहायता अनुरोध' }
  ];

  function renderHelpCategoryIcon(type, color) {
    if (type === 'tech') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>;
    }
    if (type === 'station') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18" /><path d="M5 21V7l7-4 7 4v14" /><path d="M9 21v-6h6v6" /></svg>;
    }
    if (type === 'finance') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></svg>;
    }
    if (type === 'insurance') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>;
    }
    if (type === 'agency') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4" /><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01" /></svg>;
    }
    if (type === 'mfg') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /></svg>;
    }
    if (type === 'charging') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;
    }
    if (type === 'seller') {
      return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>;
    }
    return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
  }

  function goTo(page, subTab = null) {
    setDrawerOpen(false);
    setError('');
    setMsg('');
    if ((page === 'ads' && !canAccessAds) || (page === 'vehicle' && !canAccessVehicle) || (page === 'services' && !canAccessServices)) {
      setActivePage('home');
      return;
    }
    if (page === 'sell' && isAgencyOrMfg) {
      setSellForm((prev) => ({ ...prev, condition: 'NEW' }));
    }
    setActivePage(page);
    if (subTab) setAdSubTab(subTab);
  }

  if (!session) return null;

  const currentAd = adsData?.current_ad;
  const uiState = adsData?.ui_state;
  const summary = earningsData?.summary;
  const curEarning = earningsData?.current_ad_earning;
  const totalDays = curEarning?.total_valid_days || currentAd?.total_valid_days || 0;
  const doneDays = curEarning?.completed_days ?? currentAd?.active_days ?? 0;
  const leftDays = curEarning?.remaining_days ?? Math.max(0, totalDays - doneDays);
  const progressPct = totalDays > 0 ? Math.min(100, Math.round((doneDays / totalDays) * 100)) : 0;

  const scheduledStartDate = (currentAd?.start_at && new Date(currentAd.start_at).getTime() > nowTs)
    ? currentAd.start_at
    : (uiState?.open_request?.status === 'SCHEDULED'
      ? (uiState.open_request.visit_scheduled_at || uiState.open_request.created_at)
      : null);
  const isScheduledAd = Boolean(scheduledStartDate);
  const isRunningAd = Boolean(uiState?.color === 'GREEN' && currentAd && !isScheduledAd);
  const completedAds = (adsData?.previous_ads || []).filter((pa) => pa.status === 'COMPLETED');
  const isCompletedState = !isRunningAd && !isScheduledAd && completedAds.length > 0;
  const latestCompletedAd = completedAds[0] || null;

  const pageTitles = t.pageTitles;

  const allMarketplaceRaw = [...backendListings, ...INITIAL_MARKETPLACE];

  const localizedListings = allMarketplaceRaw.map((item) => {
    const cond = normalizeCondition(item.condition);
    const condLabel = getConditionLabel(cond, lang);
    const cityDisplay = getCityLabel(item.city, lang);
    const kmVal = Number(item.km_driven || 0);
    const kmTxt = kmVal > 0
      ? (lang === 'en' ? `${kmVal.toLocaleString('en-IN')} km` : `${kmVal.toLocaleString('en-IN')} किमी`)
      : (lang === 'en' ? '0 km' : 'जीरो किमी');
    const rawPhotos = Array.isArray(item.photos) && item.photos.length > 0
      ? item.photos
      : item.photo ? [item.photo] : [];
    const fallbackPhoto = cond === 'NEW' ? '/vehicles/erickshaw-blue-new.jpg' : '/vehicles/erickshaw-red-used.jpg';
    const resolvedPhotos = (rawPhotos.length > 0 ? rawPhotos : [fallbackPhoto]).map((p) => (
      p && String(p).startsWith('/api/') ? apiUrl(p) : p
    ));
    const titleDisplay = item.brand_model || `e-Rickshaw (${condLabel})`;
    const metaDisplay = item.metaEn || item.metaHi
      ? (lang === 'en' ? (item.metaEn || item.metaHi) : (item.metaHi || item.metaEn))
      : `${item.year || '2024'} · ${kmTxt}${item.battery_info ? ` · ${item.battery_info}` : ''}`;

    return {
      ...item,
      normCond: cond,
      condLabel,
      cityDisplay,
      titleDisplay,
      kmTxt,
      resolvedPhotos,
      fallbackPhoto,
      coverPhoto: resolvedPhotos[0] || fallbackPhoto,
      metaDisplay,
      color: item.color || (cond === 'NEW' ? '#542B4B' : '#E87963')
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
        || String(item.battery_info || '').toLowerCase().includes(q)
        || String(item.operating_area || '').toLowerCase().includes(q)
        || item.metaDisplay.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const favListings = localizedListings.filter((l) => favoriteIds.includes(l.id));
  const partnerName = profileData?.partner?.full_name || session.user?.name || 'Partner';
  const rawPhoto = localPhotoPreview
    || profileData?.partner?.driver_photo_url
    || session.user?.driver_photo_url
    || session.user?.partner?.driver_photo_url
    || '';
  const profilePhotoSrc = rawPhoto && String(rawPhoto).startsWith('/api/') ? apiUrl(rawPhoto) : rawPhoto;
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
                <img
                  src="/images/evijay-logo.jpg"
                  alt="eVijay Logo"
                  style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1.5px solid #542B4B' }}
                />
                <div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 0, fontWeight: 900, fontSize: 'var(--fs-xl)', color: '#0f172a', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                    <span style={{ color: '#542B4B', fontWeight: 900 }}>e</span>Vijay
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => {
                    goTo('notifications');
                    loadPartnerData();
                  }}
                  style={{ position: 'relative', border: 'none', background: '#f3f7f4', borderRadius: '50%', width: 32, height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#111827' }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && (
                    <span style={{ position: 'absolute', top: -3, right: -4, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 999, background: '#dc2626', color: '#fff', fontSize: 10, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1.5px solid #fff' }}>
                      {unreadCount}
                    </span>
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignItems: 'center', gap: 8, marginTop: 8, width: '100%' }}>
              <button
                type="button"
                className="partner-header-pill"
                onClick={() => {
                  setLocationForm({
                    city: profileData?.partner?.city || activeCity || '',
                    operating_zone: profileData?.vehicle?.operating_zone || profileData?.partner?.operating_zone || ''
                  });
                  setLocationModalOpen(true);
                }}
                title={lang === 'hi' ? 'लोकेशन बदलें या GPS से डिटेक्ट करें' : 'Change or detect location'}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, background: '#f3f7f4', border: '1px solid #cbd5e1', borderRadius: 999, fontWeight: 700, color: '#111827', lineHeight: 1.3, whiteSpace: 'nowrap', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', cursor: 'pointer' }}
              >
                <span style={{ color: '#542B4B', fontSize: 11, flexShrink: 0 }}>📍</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {detectingLocation
                    ? (lang === 'hi' ? 'लोकेशन...' : 'Locating...')
                    : (detectedLocation || (profileData?.vehicle?.operating_zone ? `${profileData.vehicle.operating_zone}, ${getCityLabel(activeCity, lang)}` : getCityLabel(activeCity, lang)))}
                </span>
              </button>
              <button
                type="button"
                className="partner-header-pill"
                onClick={() => onSwitchPortal('/store')}
                style={{ width: '100%', border: '1px solid #F59E0B', background: '#0F172A', color: '#F59E0B', borderRadius: 999, fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, whiteSpace: 'nowrap', lineHeight: 1.3 }}
              >
                🛒 eVijay Store
              </button>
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
              <strong style={{ fontSize: 'var(--fs-xl)', color: '#ffffff' }}>
                {activePage === 'notifications'
                  ? (lang === 'hi' ? 'सूचनाएं (Notifications)' : 'Notifications')
                  : (pageTitles[activePage] || 'eVijay')}
              </strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {(activePage === 'buy' || activePage === 'buysell') && (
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
          {msg && <div className="alert-banner alert-theme">{msg}</div>}

          {adsData?.partner_approval_status === 'PENDING' && (
            <div className="alert-banner alert-pending">
              <strong>⏳ {t.pendingTitle}</strong> {t.pendingDesc}
            </div>
          )}

          {/* PAGE 1: HOME */}
          {activePage === 'home' && (() => {
            const homeTileCount = 2 + (canAccessServices ? 1 : 0) + (canAccessAds ? 1 : 0);
            const isManufacturer = partnerType === 'MANUFACTURER';
            const nonDriverCta = partnerType === 'SELLER'
              ? { label: lang === 'hi' ? 'स्टोर खोलें →' : 'Open Store →', onClick: () => onSwitchPortal('/store') }
              : isManufacturer
                ? { label: lang === 'hi' ? '+ प्रोडक्ट / पार्ट जोड़ें →' : '+ Add Product / Part →', onClick: () => onSwitchPortal('/store/sell') }
                : isAgencyOrMfg
                  ? { label: lang === 'hi' ? '+ ई-रिक्शा बेचें →' : '+ Sell E-Rickshaw →', onClick: () => goTo('sell') }
                  : isFinancer
                  ? { label: lang === 'hi' ? 'फाइनेंस रिक्वेस्ट →' : 'Finance Requests →', onClick: () => goTo('services') }
                  : isInsurance
                    ? { label: lang === 'hi' ? 'इंश्योरेंस रिक्वेस्ट →' : 'Insurance Requests →', onClick: () => goTo('services') }
                    : isChargingStation
                      ? { label: lang === 'hi' ? 'चार्जिंग रिक्वेस्ट →' : 'Charging Requests →', onClick: () => goTo('services') }
                      : canAccessServices
                      ? { label: lang === 'hi' ? 'सर्विस देखें →' : 'View Services →', onClick: () => goTo('services') }
                      : { label: lang === 'hi' ? 'स्टोर खोलें →' : 'Open Store →', onClick: () => goTo('buysell') };
            return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Role-Matched Hero Card */}
              <div className="partner-hero-ad">
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, lineHeight: 1.25 }}>
                    {canAccessAds ? t.heroHeading : partnerTypeLabel}
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', opacity: 0.88, marginTop: 4 }}>
                    {canAccessAds
                      ? (currentAd ? t.heroRunning(currentAd.brand_name || currentAd.campaign_name) : t.heroSub)
                      : `${partnerName} · ${activeCity}`}
                  </div>
                  <button
                    type="button"
                    onClick={canAccessAds ? () => goTo('ads', 'campaigns') : nonDriverCta.onClick}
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
                    {canAccessAds ? (currentAd ? t.viewMyAd : t.applyNow) : nonDriverCta.label}
                  </button>
                </div>
                <div style={{ textAlign: 'center', flexShrink: 0 }}>
                  {canAccessAds ? (
                    currentAd?.artwork_url ? (
                      <img src={currentAd.artwork_url} alt="" style={{ width: 84, height: 84, borderRadius: '50%', border: '3px solid #facc15', objectFit: 'cover' }} />
                    ) : (
                      <VehicleMiniSvg color="#1e40af" size={96} />
                    )
                  ) : (
                    <ProfileAvatar key={profilePhotoSrc || 'hero-avatar'} src={profilePhotoSrc} initials={userInitials} name={partnerName} size={74} border="3px solid #facc15" fontSize="var(--fs-xl)" />
                  )}
                </div>
              </div>

              {/* Dynamic Quick Action Tiles (no blank columns) */}
              <div className={`partner-action-grid cols-${homeTileCount}`}>
                <button type="button" className="partner-action-tile" style={{ background: '#fee2e2' }} onClick={() => goTo('help')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                  </div>
                  <span>{t.tileHelpTop}<br /><span style={{ fontSize: 'var(--fs-sm)', color: '#dc2626' }}>{t.tileHelpSub}</span></span>
                </button>

                {canAccessServices && (
                  <button type="button" className="partner-action-tile" style={{ background: '#FCE8E2' }} onClick={() => goTo('services')}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#542B4B', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                      <ServiceIconSvg type="wrench" color="#542B4B" />
                    </div>
                    <span>
                      {isFinancer
                        ? (lang === 'hi' ? 'फाइनेंस' : 'Finance')
                        : isInsurance
                          ? (lang === 'hi' ? 'इंश्योरेंस' : 'Insurance')
                          : isChargingStation
                            ? (lang === 'hi' ? 'चार्जिंग' : 'Charging')
                            : t.tileServices}
                    </span>
                  </button>
                )}

                {canAccessAds && (
                  <button type="button" className="partner-action-tile" style={{ background: '#fef3c7' }} onClick={() => goTo('ads', 'earnings')}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
                    </div>
                    <span>{t.tileAdEarnings}</span>
                  </button>
                )}

                <button type="button" className="partner-action-tile" style={{ background: '#dbeafe' }} onClick={() => goTo('buysell')}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0369a1', boxShadow: '0 2px 6px rgba(0,0,0,0.08)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                  </div>
                  <span>{t.tileBuySell}</span>
                </button>
              </div>

              {!canAccessAds && (
                <div className="partner-two-col">
                  <div className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: '#64748b' }}>
                        {lang === 'hi' ? 'पार्टनर अकाउंट' : 'Partner Account'}
                      </div>
                      <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800, color: '#3D1D35', marginTop: 2 }}>{partnerTypeLabel}</div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => goTo('settings')}>
                      {lang === 'hi' ? 'प्रोफ़ाइल →' : 'Profile →'}
                    </button>
                  </div>

                  <div className="card" style={{ padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: '#64748b' }}>
                        {partnerType === 'SELLER'
                          ? 'eVijay Store'
                          : partnerType === 'MANUFACTURER'
                            ? (lang === 'hi' ? 'प्रोडक्ट / पार्ट्स जोड़ें' : 'Manufactured Parts & Products')
                            : isAgencyOrMfg
                              ? (lang === 'hi' ? 'मेरे ई-रिक्शा' : 'My E-Rickshaw Listings')
                              : isFinancer
                                ? (lang === 'hi' ? 'आने वाली फाइनेंस रिक्वेस्ट' : 'Incoming Finance Requests')
                                : isInsurance
                                  ? (lang === 'hi' ? 'आने वाली इंश्योरेंस रिक्वेस्ट' : 'Incoming Insurance Requests')
                                  : isChargingStation
                                    ? (lang === 'hi' ? 'आने वाली चार्जिंग रिक्वेस्ट' : 'Incoming Charging Requests')
                                    : isServiceProvider
                                      ? (lang === 'hi' ? 'आने वाली ई-रिक्शा सर्विस' : 'Incoming E-Rickshaw Services')
                                    : (lang === 'hi' ? 'सपोर्ट / बुकिंग' : 'Support & Requests')}
                      </div>
                      <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 800, color: '#0F172A', marginTop: 2 }}>
                        {partnerType === 'SELLER' || partnerType === 'MANUFACTURER'
                          ? (lang === 'hi' ? 'पार्ट्स और प्रोडक्ट्स' : 'Parts & Products')
                          : isAgencyOrMfg
                            ? `${myVehicleCount} ${lang === 'hi' ? 'लिस्टेड' : 'Listed'}`
                            : isServiceProvider
                              ? `${providerRequests.filter((r) => r.status === 'OPEN').length} ${lang === 'hi' ? 'ओपन ई-रिक्शा' : 'Open Requests'}`
                              : `${ticketsData?.support_tickets?.length || 0} ${lang === 'hi' ? 'रिक्वेस्ट' : 'Requests'}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-mauve"
                      onClick={() => (partnerType === 'SELLER' ? onSwitchPortal('/store') : partnerType === 'MANUFACTURER' ? onSwitchPortal('/store/sell') : isAgencyOrMfg ? goTo('buysell') : isServiceProvider ? goTo('services') : goTo('bookings'))}
                    >
                      {partnerType === 'SELLER' ? (lang === 'hi' ? 'खोलें →' : 'Open →') : partnerType === 'MANUFACTURER' ? (lang === 'hi' ? '+ जोड़ें →' : '+ Add →') : isAgencyOrMfg ? (lang === 'hi' ? 'प्रबंधित करें →' : 'Manage →') : (lang === 'hi' ? 'देखें →' : 'View →')}
                    </button>
                  </div>
                </div>
              )}

              {/* Monthly Earnings Green Bar */}
              {canAccessAds && (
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
              )}

              {/* Quick Live GPS & Active Ad Status Strip */}
              {canAccessVehicle && (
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
                    <span className={`badge ${isRunningAd ? 'badge-green' : isScheduledAd ? 'badge-amber' : isCompletedState ? 'badge-blue' : 'badge-red'}`}>
                      {isRunningAd
                        ? t.statusRunning
                        : isScheduledAd
                          ? (lang === 'hi' ? 'शेड्यूल्ड' : 'Scheduled')
                          : isCompletedState
                            ? (lang === 'hi' ? 'पूर्ण (Completed)' : 'Completed')
                            : t.statusNoAd}
                    </span>
                  </div>
                  <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563' }}>
                    {isScheduledAd
                      ? `${lang === 'hi' ? 'शुरू होने की तारीख:' : 'Starts on:'} ${formatDateTime(scheduledStartDate)}`
                      : isRunningAd && currentAd
                        ? `${currentAd.brand_name || currentAd.client_name} · ₹${currentAd.partner_daily_rate}/${t.dayUnit} (${t.daysLeftShort(leftDays)})`
                        : isCompletedState && latestCompletedAd
                          ? `${latestCompletedAd.brand_name || latestCompletedAd.campaign_name} · ${formatCurrency(latestCompletedAd.earned_amount)} (${lang === 'hi' ? 'पूर्ण' : 'Completed'})`
                          : t.noActiveAdHome}
                  </div>
                </div>
              </div>
              )}
            </div>
            );
          })()}

          {/* PAGE 2: AD (विज्ञापन) -> मेरी कमाई | अभियान | आवेदन */}
          {activePage === 'ads' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="partner-subtabs">
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'earnings' ? 'active' : ''}`} onClick={() => setAdSubTab('earnings')}>{t.subTabEarnings}</button>
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'campaigns' ? 'active' : ''}`} onClick={() => setAdSubTab('campaigns')}>{t.subTabCampaigns}</button>
                <button type="button" className={`partner-subtab-pill ${adSubTab === 'requests' ? 'active' : ''}`} onClick={() => setAdSubTab('requests')}>{t.subTabRequests}</button>
              </div>

              {/* Monthly Earnings Card */}
              <div className="card" style={{ padding: '12px 14px', background: '#FCE8E2', borderColor: '#F5A28F', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                  <div style={{ width: 38, height: 38, flexShrink: 0, borderRadius: 10, background: '#542B4B', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#542B4B', lineHeight: 1.25 }}>{t.thisMonthEarning}</div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: '#3D1D35', lineHeight: 1.2, marginTop: 2 }}>{formatCurrency(summary?.monthly_earned ?? summary?.total_earnings ?? 0)}</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, borderLeft: '1px solid rgba(84, 43, 75, 0.2)', paddingLeft: 12 }}>
                  <div style={{ fontSize: 11.5, color: '#542B4B', fontWeight: 700, lineHeight: 1.25 }}>{t.availableWallet}</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: '#3D1D35', lineHeight: 1.2, marginTop: 2 }}>{formatCurrency(summary?.available_balance ?? 0)}</div>
                </div>
              </div>

              {adSubTab === 'campaigns' && (
                <>
                  {/* 3-State Ad Lifecycle Bar: Running | Scheduled | Completed */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                    <div style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      border: isRunningAd ? '2px solid #16a34a' : '1px solid #e2e8f0',
                      background: isRunningAd ? '#f0fdf4' : '#ffffff',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: isRunningAd ? '#15803d' : '#64748b' }}>
                        {isRunningAd ? '● ' : ''}{lang === 'hi' ? 'चल रहा है (Running)' : 'Running'}
                      </div>
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                        {isRunningAd ? t.daysLeftShort(leftDays) : '—'}
                      </div>
                    </div>

                    <div style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      border: isScheduledAd ? '2px solid #d97706' : '1px solid #e2e8f0',
                      background: isScheduledAd ? '#fffbeb' : '#ffffff',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: isScheduledAd ? '#b45309' : '#64748b' }}>
                        {isScheduledAd ? '● ' : ''}{lang === 'hi' ? 'शेड्यूल्ड (Scheduled)' : 'Scheduled'}
                      </div>
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {isScheduledAd ? formatDateTime(scheduledStartDate) : '—'}
                      </div>
                    </div>

                    <div style={{
                      padding: '8px 10px',
                      borderRadius: 12,
                      border: isCompletedState ? '2px solid #2563eb' : '1px solid #e2e8f0',
                      background: isCompletedState ? '#eff6ff' : '#ffffff',
                      textAlign: 'center'
                    }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: isCompletedState ? '#1d4ed8' : '#64748b' }}>
                        {isCompletedState ? '● ' : ''}{lang === 'hi' ? 'पूर्ण (Completed)' : 'Completed'}
                      </div>
                      <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                        {completedAds.length > 0 ? `${completedAds.length} ${lang === 'hi' ? 'अभियान' : 'Done'}` : '0'}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontWeight: 800, fontSize: 'var(--fs-base)', color: '#111827' }}>{t.currentAdOnVehicle}</div>
                  {isScheduledAd ? (
                    <div className="card" style={{ padding: 14, borderColor: '#fcd34d', background: '#fffbeb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <strong style={{ fontSize: 'var(--fs-lg)', color: '#92400e' }}>
                          {currentAd?.brand_name || currentAd?.campaign_name || (lang === 'hi' ? 'विज्ञापन शेड्यूल किया गया' : 'Ad Campaign Scheduled')}
                        </strong>
                        <PartnerAssignmentStatusBadge status="SCHEDULED" lang={lang} />
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: '#78350f', fontWeight: 700 }}>
                        {lang === 'hi' ? 'कब से शुरू होगा:' : 'Scheduled Start:'} {formatDateTime(scheduledStartDate)}
                      </div>
                      {uiState?.open_request?.ticket_code && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: '#92400e', marginTop: 4 }}>
                          {t.reqReceivedBtn(uiState.open_request.ticket_code)}
                        </div>
                      )}
                    </div>
                  ) : isRunningAd && currentAd ? (
                    <div className="card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        {currentAd.artwork_url ? (
                          <img
                            src={currentAd.artwork_url}
                            alt={currentAd.creative_title}
                            style={{ width: 'clamp(58px, 16vw, 72px)', height: 'clamp(58px, 16vw, 72px)', borderRadius: 12, objectFit: 'cover', border: '2px solid #542B4B', flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ flexShrink: 0 }}>
                            <VehicleMiniSvg color="#542B4B" size={64} />
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                            <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)', lineHeight: 1.2 }}>{currentAd.brand_name || currentAd.client_name}</div>
                            <PartnerAssignmentStatusBadge status="RUNNING" lang={lang} />
                          </div>
                          <div style={{ fontSize: 'var(--fs-md)', color: '#374151', fontWeight: 600, marginTop: 2, lineHeight: 1.3 }}>{currentAd.campaign_name}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 10 }}>
                        {Array.isArray(currentAd.ad_spaces) && currentAd.ad_spaces.map((sp) => (
                          <span key={sp} className="badge badge-blue" style={{ fontSize: 'var(--fs-2xs)' }}>{getAdSpaceLabel(sp, lang)}</span>
                        ))}
                        <span style={{ display: 'inline-block', padding: '4px 11px', borderRadius: 999, background: '#542B4B', color: '#fff', fontSize: 'var(--fs-xs)', fontWeight: 800 }}>
                          {t.daysRemainingRate(leftDays, formatCurrency(currentAd.partner_daily_rate))}
                        </span>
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
                    <div className="card" style={{ padding: 14, borderColor: isCompletedState ? '#bfdbfe' : '#fecaca', background: isCompletedState ? '#eff6ff' : '#fef2f2' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <div style={{ fontWeight: 800, color: isCompletedState ? '#1e40af' : '#991b1b' }}>
                          {isCompletedState ? (lang === 'hi' ? 'अभियान पूर्ण हो चुका है' : 'Campaign Completed') : t.noActiveAdTitle}
                        </div>
                        {isCompletedState && <PartnerAssignmentStatusBadge status="COMPLETED" lang={lang} />}
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', color: isCompletedState ? '#1e3a8a' : '#7f1d1d' }}>
                        {isCompletedState && latestCompletedAd
                          ? `${latestCompletedAd.brand_name || latestCompletedAd.campaign_name} · ${latestCompletedAd.active_days} ${t.daysWord} · ${formatCurrency(latestCompletedAd.earned_amount)}`
                          : (uiState?.open_request ? t.openReqDesc : t.noReqDesc)}
                      </div>
                    </div>
                  )}

                  {completedAds.length > 0 && (
                    <div className="card" style={{ padding: 12 }}>
                      <h4 className="card-title" style={{ marginBottom: 8 }}>
                        {lang === 'hi' ? `पूर्ण अभियान (${completedAds.length})` : `Completed Campaigns (${completedAds.length})`}
                      </h4>
                      {completedAds.map((pa) => (
                        <div key={pa.id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{pa.brand_name || pa.campaign_name}</strong>
                            <PartnerAssignmentStatusBadge status="COMPLETED" lang={lang} />
                          </div>
                          <div style={{ color: '#4b5563', fontSize: 'var(--fs-xs)', marginTop: 2 }}>
                            {formatDateTime(pa.start_at)} → {formatDateTime(pa.actual_end_at)} · {pa.active_days} {t.daysWord} · {formatCurrency(pa.earned_amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-mauve"
                    style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12 }}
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

              {adSubTab === 'earnings' && (!earningsData || !summary) && (
                <div className="card" style={{ padding: 16, textAlign: 'center', color: '#64748b' }}>
                  <div style={{ fontSize: 'var(--fs-sm)', marginBottom: 8 }}>
                    {lang === 'hi' ? 'कमाई का डेटा लोड हो रहा है...' : 'Loading earnings data...'}
                  </div>
                  <button type="button" className="btn btn-sm" onClick={loadPartnerData}>
                    {lang === 'hi' ? '↻ रीफ्रेश करें' : '↻ Refresh'}
                  </button>
                </div>
              )}

              {adSubTab === 'earnings' && earningsData && summary && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="partner-kpi-grid">
                    <div className="stat-card" style={{ padding: 12, borderLeft: '4px solid #542B4B' }}>
                      <div className="stat-label">{t.totalEarningsLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)' }}>{formatCurrency(summary.total_earnings ?? summary.gross_earned)}</div>
                      <div className="stat-sub">{t.completedDaysSub}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12, borderLeft: '4px solid #E87963' }}>
                      <div className="stat-label">{t.availableBalanceLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)', color: '#542B4B' }}>{formatCurrency(summary.available_balance)}</div>
                      <div className="stat-sub">{t.readyWithdrawSub}</div>
                    </div>
                    <div className="stat-card" style={{ padding: 12 }}>
                      <div className="stat-label">{t.withdrawnAmountLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)' }}>{formatCurrency(summary.withdrawn_amount ?? summary.paid_amount)}</div>
                    </div>
                    <button
                      type="button"
                      className="stat-card"
                      onClick={() => setWithdrawHistoryModalOpen(true)}
                      style={{ padding: 12, textAlign: 'left', cursor: 'pointer', width: '100%' }}
                    >
                      <div className="stat-label">{t.pendingWithdrawalLbl}</div>
                      <div className="stat-value" style={{ fontSize: 'var(--fs-xl)', color: '#b45309' }}>{formatCurrency(summary.pending_withdrawal)}</div>
                      <div className="stat-sub" style={{ color: '#542B4B', fontWeight: 700 }}>{lang === 'hi' ? 'विथड्रॉल हिस्ट्री देखें →' : 'View History →'}</div>
                    </button>
                    <div className="stat-card" style={{ padding: 12, gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div>
                        <div className="stat-label">{t.activeAdsDaysLbl}</div>
                        <div className="stat-value" style={{ fontSize: 'var(--fs-xl)' }}>{t.activeCountTxt(summary.active_advertisements ?? 0)}</div>
                      </div>
                      <div className="stat-sub" style={{ textAlign: 'right', fontWeight: 700, color: '#542B4B' }}>
                        {t.daysProgressSub(summary.completed_days ?? 0, summary.remaining_days ?? 0)}
                      </div>
                    </div>
                  </div>

                  {/* Withdraw Request Form & Payout KYC */}
                  {(() => {
                    const configuredMethods = profileData?.partner?.available_payout_methods || [];
                    const hasAnyPayoutMethod = configuredMethods.length > 0;
                    const activeMethod = configuredMethods.includes(withdrawForm.payout_method)
                      ? withdrawForm.payout_method
                      : (configuredMethods[0] || 'UPI');
                    const showKycForm = !hasAnyPayoutMethod || payoutKycOpen;
                    return (
                      <div className="card" style={{ padding: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                          <h4 className="card-title" style={{ margin: 0 }}>{t.withdrawTitle}</h4>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              if (!payoutKycOpen) {
                                if (configuredMethods.includes('UPI') && !configuredMethods.includes('BANK')) setPayoutKycMode('BANK');
                                else if (configuredMethods.includes('BANK') && !configuredMethods.includes('UPI')) setPayoutKycMode('UPI');
                              }
                              setPayoutKycOpen((v) => !v);
                            }}
                            style={{ fontSize: 11 }}
                          >
                            {showKycForm
                              ? (hasAnyPayoutMethod ? (lang === 'hi' ? 'KYC बंद करें' : 'Close KYC') : (lang === 'hi' ? 'KYC ज़रूरी है' : 'KYC Required'))
                              : (configuredMethods.includes('UPI') && !configuredMethods.includes('BANK')
                                  ? '+ Add Bank Account'
                                  : (configuredMethods.includes('BANK') && !configuredMethods.includes('UPI')
                                      ? '+ Add UPI ID'
                                      : (lang === 'hi' ? 'Bank / UPI बदलें' : 'Edit Bank / UPI')))}
                          </button>
                        </div>
                        <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563', marginBottom: 10 }}>
                          {t.accountLbl} <strong>{profileData?.partner?.payout_masked || t.defaultAccount}</strong> · {t.maxLbl} <strong style={{ color: '#542B4B' }}>{formatCurrency(summary.available_balance)}</strong> · <strong>{lang === 'hi' ? 'न्यूनतम ₹1,000' : 'Min ₹1,000'}</strong>
                        </div>

                        {showKycForm && (
                          <form onSubmit={handleSavePayoutKyc} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 12, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 9 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
                              {lang === 'hi' ? 'पेआउट KYC (UPI / बैंक चुनें)' : 'Payout KYC (Select UPI / Bank / Both)'}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                              {[
                                { id: 'UPI', label: 'UPI ID' },
                                { id: 'BANK', label: 'Bank Account' },
                                { id: 'BOTH', label: 'UPI & Bank' }
                              ].map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setPayoutKycMode(opt.id)}
                                  style={{
                                    padding: '7px 6px',
                                    borderRadius: 8,
                                    border: payoutKycMode === opt.id ? '1.5px solid #542B4B' : '1px solid #CBD5E1',
                                    background: payoutKycMode === opt.id ? '#542B4B' : '#FFFFFF',
                                    color: payoutKycMode === opt.id ? '#FFFFFF' : '#334155',
                                    fontSize: 11.5,
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            {(payoutKycMode === 'UPI' || payoutKycMode === 'BOTH') && (
                              <div className="field" style={{ marginBottom: 0 }}>
                                <label>UPI ID *</label>
                                <input
                                  className="input"
                                  required
                                  value={payoutKycForm.upi_id}
                                  onChange={(e) => setPayoutKycForm((p) => ({ ...p, upi_id: e.target.value }))}
                                  placeholder="e.g. name@okicici"
                                />
                              </div>
                            )}
                            {(payoutKycMode === 'BANK' || payoutKycMode === 'BOTH') && (
                              <>
                                <div className="field" style={{ marginBottom: 0 }}>
                                  <label>Account Holder Name *</label>
                                  <input
                                    className="input"
                                    required
                                    value={payoutKycForm.bank_account_name}
                                    onChange={(e) => setPayoutKycForm((p) => ({ ...p, bank_account_name: e.target.value }))}
                                    placeholder="Full Name"
                                  />
                                </div>
                                <div className="grid-2" style={{ gap: 8 }}>
                                  <div className="field" style={{ marginBottom: 0 }}>
                                    <label>Bank Account Number *</label>
                                    <input
                                      className="input"
                                      required
                                      value={payoutKycForm.bank_account_number}
                                      onChange={(e) => setPayoutKycForm((p) => ({ ...p, bank_account_number: e.target.value }))}
                                      placeholder="Account Number"
                                    />
                                  </div>
                                  <div className="field" style={{ marginBottom: 0 }}>
                                    <label>IFSC Code *</label>
                                    <input
                                      className="input"
                                      required
                                      value={payoutKycForm.bank_ifsc}
                                      onChange={(e) => setPayoutKycForm((p) => ({ ...p, bank_ifsc: e.target.value.toUpperCase() }))}
                                      placeholder="e.g. SBIN0001234"
                                    />
                                  </div>
                                </div>
                              </>
                            )}
                            <button type="submit" className="btn btn-sm btn-mauve" disabled={savingPayoutKyc} style={{ alignSelf: 'flex-end' }}>
                              {savingPayoutKyc ? '...' : (lang === 'hi' ? 'KYC सेव करें' : 'Save Payout KYC')}
                            </button>
                          </form>
                        )}

                        {hasAnyPayoutMethod && (
                          <form onSubmit={handleRequestWithdrawal}>
                            <div className="grid-2" style={{ gap: 8 }}>
                              <div className="field" style={{ marginBottom: 8 }}>
                                <label>{t.amountLbl} (Min ₹1,000)</label>
                                <input
                                  className="input"
                                  type="number"
                                  min="1000"
                                  max={Math.max(1000, Number(summary.available_balance || 0))}
                                  required
                                  placeholder="Min ₹1,000"
                                  value={withdrawForm.amount}
                                  onChange={(e) => setWithdrawForm({ ...withdrawForm, amount: e.target.value })}
                                />
                              </div>
                              <div className="field" style={{ marginBottom: 8 }}>
                                <label>{t.methodLbl}</label>
                                <select
                                  className="select"
                                  value={activeMethod}
                                  onChange={(e) => setWithdrawForm({ ...withdrawForm, payout_method: e.target.value })}
                                >
                                  {configuredMethods.includes('UPI') && <option value="UPI">UPI</option>}
                                  {configuredMethods.includes('BANK') && <option value="BANK">{t.bankAccountOpt}</option>}
                                </select>
                              </div>
                            </div>
                            <button
                              type="submit"
                              className="btn btn-mauve"
                              style={{ width: '100%' }}
                              disabled={submittingWithdraw || Number(summary.available_balance || 0) < 1000}
                            >
                              {submittingWithdraw
                                ? t.submittingBtn
                                : Number(summary.available_balance || 0) < 1000
                                  ? (lang === 'hi' ? 'न्यूनतम बैलेंस ₹1,000 ज़रूरी है' : 'Minimum ₹1,000 balance required')
                                  : t.requestWithdrawBtn}
                            </button>
                          </form>
                        )}
                      </div>
                    );
                  })()}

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

                  {withdrawHistoryModalOpen && (
                    <div
                      role="dialog"
                      aria-modal="true"
                      onClick={() => setWithdrawHistoryModalOpen(false)}
                      style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.55)',
                        zIndex: 80,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 14
                      }}
                    >
                      <div
                        className="card"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          width: '100%',
                          maxWidth: 480,
                          maxHeight: '80vh',
                          overflowY: 'auto',
                          padding: 16,
                          borderRadius: 16,
                          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.25)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                          <h4 className="card-title" style={{ margin: 0 }}>{t.withdrawHistoryTitle((earningsData.withdrawals || []).length)}</h4>
                          <button type="button" className="btn btn-sm" onClick={() => setWithdrawHistoryModalOpen(false)}>✕</button>
                        </div>
                        {(earningsData.withdrawals || []).length === 0 ? (
                          <div style={{ fontSize: 'var(--fs-sm)', color: '#64748b', padding: '12px 0' }}>{t.noWithdrawalsYet}</div>
                        ) : (
                          (earningsData.withdrawals || []).map((w) => (
                            <div key={w.id} style={{ padding: '9px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <strong>{formatCurrency(w.amount)} ({(w.payment_method || w.payout_method) === 'BANK' ? t.bankAccountOpt : 'UPI'})</strong>
                                <PartnerApprovalBadge status={w.status} lang={lang} />
                              </div>
                              <div style={{ color: '#64748b', fontSize: 'var(--fs-xs)', marginTop: 2 }}>{w.withdrawal_code} · {formatDateTime(w.requested_at)}</div>
                              {w.transaction_id && <div style={{ color: '#542B4B', fontSize: 'var(--fs-xs)', marginTop: 2 }}>{t.txnIdLbl} {w.transaction_id}</div>}
                              {w.status === 'REJECTED' && w.rejection_reason && <div style={{ color: '#b91c1c', fontSize: 'var(--fs-xs)', marginTop: 2 }}>{t.rejectedLbl} {w.rejection_reason}</div>}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {adSubTab === 'requests' && (
                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                    <h4 className="card-title" style={{ margin: 0 }}>{t.adRequestsTitle}</h4>
                    <button
                      type="button"
                      className="btn btn-sm btn-mauve"
                      disabled={!uiState?.request_button_enabled}
                      onClick={() => setAdRequestFormOpen((v) => !v)}
                    >
                      {adRequestFormOpen ? (lang === 'hi' ? 'बंद करें' : 'Close') : t.newRequestBtn}
                    </button>
                  </div>

                  {adRequestFormOpen && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!adRequestNote.trim()) return;
                        handleRedButtonTap(adRequestNote);
                      }}
                      style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: 12, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 8 }}
                    >
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>{lang === 'hi' ? 'नए विज्ञापन (Ad) के लिए एडमिन को संदेश लिखें' : 'Write message to Admin for new Ad request'}</label>
                        <textarea
                          className="textarea"
                          rows={3}
                          required
                          value={adRequestNote}
                          onChange={(e) => setAdRequestNote(e.target.value)}
                          placeholder={lang === 'hi' ? 'जैसे: मुझे अपनी गाड़ी के लिए नया विज्ञापन चाहिए, कृपया कॉल करें...' : 'e.g. I need a new ad campaign for my E-Rickshaw in my area...'}
                        />
                      </div>
                      <button type="submit" className="btn btn-mauve" style={{ width: '100%' }}>
                        {lang === 'hi' ? 'एडमिन को अनुरोध भेजें' : 'Send Ad Request to Admin'}
                      </button>
                    </form>
                  )}

                  {(ticketsData?.ad_requests || []).length === 0 ? (
                    <div className="empty-state">{t.noAdRequestsYet}</div>
                  ) : (
                    (ticketsData?.ad_requests || []).map((r) => (
                      <div key={r.id} style={{ padding: '9px 0', borderBottom: '1px solid #f1f5f9', fontSize: 'var(--fs-sm)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{r.ticket_code}</strong>
                          <PartnerApprovalBadge status={r.status} lang={lang} />
                        </div>
                        <div style={{ color: '#64748b', fontSize: 'var(--fs-xs)', marginTop: 2 }}>{formatDateTime(r.created_at)}</div>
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
                href={`tel:${profileData?.support_phone || APP_ENV.supportPhone}`}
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
                    <div style={{ fontSize: 'var(--fs-lg)', fontWeight: 700 }}>{t.callNow} ({profileData?.support_phone || APP_ENV.supportPhone})</div>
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
                    onClick={() => {
                      if (opt.id === 'other') {
                        setOtherHelpOpen(true);
                        setTicketForm({ category: opt.category, subject: opt.label, description: '' });
                      } else {
                        setOtherHelpOpen(false);
                        setTicketForm({ category: opt.category, subject: opt.label, description: `Reported from SOS Help screen (${activeCity})` });
                      }
                    }}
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
                      <select
                        className="select"
                        value={ticketForm.category}
                        onChange={(e) => {
                          const nextCat = e.target.value;
                          setTicketForm({ ...ticketForm, category: nextCat });
                          setOtherHelpOpen(nextCat === 'OTHER');
                        }}
                      >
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
                  {(ticketForm.category === 'OTHER' || otherHelpOpen) && (
                    <div className="field" style={{ marginTop: 8, marginBottom: 10 }}>
                      <label>{lang === 'hi' ? 'अन्य समस्या का विवरण' : 'Describe Other Issue'}</label>
                      <textarea
                        className="textarea"
                        rows={3}
                        required
                        value={ticketForm.description}
                        onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                        placeholder={lang === 'hi' ? 'यहाँ अपनी समस्या विस्तार से लिखें...' : 'Write details of your issue here...'}
                      />
                    </div>
                  )}
                  <button type="submit" className="btn btn-mauve" style={{ width: '100%' }}>
                    {t.sendHelpBtn}
                  </button>
                </form>
              </div>

              <button
                type="button"
                className="btn"
                style={{ width: '100%', padding: 12, borderRadius: 999, borderColor: '#542B4B', color: '#542B4B', fontWeight: 800, background: '#ffffff' }}
                onClick={openServicePartnersMap}
              >
                {t.nearbyServiceBtn}
              </button>
            </div>
          )}

          {/* PAGE: SERVICE PARTNERS MAP */}
          {activePage === 'service-partners-map' && (() => {
            const cityBaseCoords = {
              muzaffarpur: { lat: 26.1209, lng: 85.3647 },
              lucknow: { lat: 26.8467, lng: 80.9462 },
              gurugram: { lat: 28.4595, lng: 77.0266 },
              delhi: { lat: 28.6139, lng: 77.2090 },
              noida: { lat: 28.5355, lng: 77.3910 },
              kanpur: { lat: 26.4499, lng: 80.3319 },
              jaipur: { lat: 26.9124, lng: 75.7873 },
              varanasi: { lat: 25.3176, lng: 82.9739 },
              muzaffarnagar: { lat: 29.4727, lng: 77.7085 },
              agra: { lat: 27.1767, lng: 78.0081 },
              ghaziabad: { lat: 28.6692, lng: 77.4538 },
              prayagraj: { lat: 25.4358, lng: 81.8463 },
              patna: { lat: 25.5941, lng: 85.1376 }
            };
            const filteredPartners = selectedMapPartnerType === 'ALL'
              ? servicePartnersList
              : servicePartnersList.filter((sp) => sp.partner_type === selectedMapPartnerType);
            const mapVehicles = filteredPartners.map((sp, idx) => {
              const cityKey = String(sp.city || activeCity || '').trim().toLowerCase();
              const base = cityBaseCoords[cityKey] || cityBaseCoords.muzaffarpur;
              const angle = (idx * 137.5) * (Math.PI / 180);
              const radius = 0.008 + ((idx % 5) * 0.004);
              const lat = Number.isFinite(Number(sp.lat)) && Number(sp.lat) !== 0 ? Number(sp.lat) : base.lat + Math.sin(angle) * radius;
              const lng = Number.isFinite(Number(sp.lng)) && Number(sp.lng) !== 0 ? Number(sp.lng) : base.lng + Math.cos(angle) * radius;
              const typeLabel = PARTNER_TYPE_LABELS[sp.partner_type]?.[lang === 'hi' ? 'hi' : 'en'] || sp.partner_type;
              return {
                id: sp.id,
                vehicle_code: sp.partner_code,
                registration_number: `${sp.full_name} (${typeLabel})`,
                partner_name: sp.full_name,
                partner_mobile: sp.mobile,
                city: sp.city,
                operating_zone: sp.operating_zone,
                last_gps_lat: lat,
                last_gps_lng: lng,
                gps_freshness: { status: 'ONLINE', label: typeLabel }
              };
            });

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button type="button" className="btn btn-sm" onClick={() => goTo('help')}>
                      ← {lang === 'hi' ? 'वापस' : 'Back'}
                    </button>
                    <strong style={{ fontSize: 'var(--fs-md)', color: '#0F172A' }}>
                      {lang === 'hi' ? `सर्विस पार्टनर्स मैप (${filteredPartners.length})` : `Service Partners Map (${filteredPartners.length})`}
                    </strong>
                  </div>
                  <button type="button" className="btn btn-sm" onClick={loadServicePartnersMap} disabled={servicePartnersLoading}>
                    {servicePartnersLoading ? '...' : '↻'}
                  </button>
                </div>

                {(() => {
                  const selectedCatObj = partnerHelpCategories.find((c) => c.targetType === selectedMapPartnerType);
                  const activeMenuLabel = selectedMapPartnerType === 'ALL'
                    ? (lang === 'hi' ? `सभी सर्विस पार्टनर्स (${servicePartnersList.length})` : `All Service Partners (${servicePartnersList.length})`)
                    : `${lang === 'hi' ? selectedCatObj?.hi : selectedCatObj?.en} (${filteredPartners.length})`;

                  return (
                    <div
                      className={`partner-map-menu ${mapMenuOpen ? 'is-open' : ''}`}
                      onMouseEnter={() => setMapMenuOpen(true)}
                      onMouseLeave={() => setMapMenuOpen(false)}
                    >
                      <div
                        className="partner-map-menu-trigger"
                        role="button"
                        tabIndex={0}
                        aria-expanded={mapMenuOpen}
                        onClick={() => setMapMenuOpen((prev) => !prev)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setMapMenuOpen((prev) => !prev); }}
                      >
                        <span>{activeMenuLabel}</span>
                        <span className="partner-map-menu-chevron" aria-hidden="true">▾</span>
                      </div>

                      <div className="partner-map-menu-collapse">
                        <div className="partner-map-menu-collapse-inner">
                          <div className="partner-map-menu-list">
                            <button
                              type="button"
                              className={`partner-map-menu-item ${selectedMapPartnerType === 'ALL' ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedMapPartnerType('ALL');
                                setSelectedMapPartnerId('');
                                setMapMenuOpen(false);
                              }}
                            >
                              <span>{lang === 'hi' ? 'सभी सर्विस पार्टनर्स' : 'All Service Partners'}</span>
                              <span className="partner-map-menu-count">{servicePartnersList.length}</span>
                            </button>
                            {partnerHelpCategories.map((cat) => {
                              const catCount = servicePartnersList.filter((sp) => sp.partner_type === cat.targetType).length;
                              return (
                                <button
                                  key={cat.targetType}
                                  type="button"
                                  className={`partner-map-menu-item ${selectedMapPartnerType === cat.targetType ? 'active' : ''}`}
                                  onClick={() => {
                                    setSelectedMapPartnerType(cat.targetType);
                                    setSelectedMapPartnerId('');
                                    setMapMenuOpen(false);
                                  }}
                                >
                                  <span>{lang === 'hi' ? cat.hi : cat.en}</span>
                                  <span className="partner-map-menu-count">{catCount}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <RouteMap
                  vehicles={mapVehicles}
                  selectedVehicleId={selectedMapPartnerId}
                  onSelectVehicle={(v) => setSelectedMapPartnerId(v.id)}
                  gpsDetailLevel="PRECISE"
                  cityHint={activeCity}
                  height={280}
                />

                {servicePartnersLoading && servicePartnersList.length === 0 ? (
                  <div className="card" style={{ padding: 18, textAlign: 'center', color: '#64748B' }}>
                    {lang === 'hi' ? 'मैप लोड हो रहा है...' : 'Loading service partners...'}
                  </div>
                ) : filteredPartners.length === 0 ? (
                  <div className="card" style={{ padding: 18, textAlign: 'center', color: '#64748B' }}>
                    {lang === 'hi' ? 'इस श्रेणी में अभी कोई सर्विस पार्टनर नहीं मिला।' : 'No service partners found in this category.'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {filteredPartners.map((sp) => {
                      const typeLabel = sp.partner_type === 'OTHERS' && sp.custom_partner_role
                        ? sp.custom_partner_role
                        : (PARTNER_TYPE_LABELS[sp.partner_type]?.[lang === 'hi' ? 'hi' : 'en'] || sp.partner_type);
                      const isSelected = selectedMapPartnerId === sp.id;
                      return (
                        <div
                          key={sp.id}
                          className="card"
                          onClick={() => setSelectedMapPartnerId(sp.id)}
                          style={{
                            padding: 12,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            cursor: 'pointer',
                            borderColor: isSelected ? 'var(--accent-coral)' : undefined,
                            background: isSelected ? '#FFF8F5' : undefined
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: 'var(--fs-sm)', color: '#0F172A' }}>{sp.full_name}</strong>
                              <span className="badge badge-purple" style={{ fontSize: '10px' }}>{typeLabel}</span>
                            </div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: '#64748B', marginTop: 3 }}>
                              📍 {sp.operating_zone ? `${sp.operating_zone}, ` : ''}{sp.city} · {sp.partner_code}
                            </div>
                          </div>
                          {sp.mobile && (
                            <a
                              href={`tel:${sp.mobile}`}
                              className="btn btn-sm btn-mauve"
                              style={{ textDecoration: 'none', flexShrink: 0 }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              📞 {lang === 'hi' ? 'कॉल' : 'Call'}
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* PAGE 4: SERVICES (सर्विसेज) */}
          {activePage === 'services' && isServiceProvider && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 'var(--fs-md)', color: '#0F172A' }}>
                  {lang === 'hi'
                    ? `${partnerTypeLabel} अनुरोध (${providerRequests.length})`
                    : `${partnerTypeLabel} Requests (${providerRequests.length})`}
                </strong>
                <button type="button" className="btn btn-sm" onClick={loadPartnerData}>
                  {lang === 'hi' ? '↻ रीफ्रेश' : '↻ Refresh'}
                </button>
              </div>

              {providerRequests.length === 0 ? (
                <div className="card" style={{ padding: 20, textAlign: 'center', color: '#64748B' }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>🛺</div>
                  <div style={{ fontWeight: 700, color: '#0F172A' }}>
                    {lang === 'hi'
                      ? `अभी कोई ${partnerTypeLabel} अनुरोध नहीं है`
                      : `No ${partnerTypeLabel} requests yet`}
                  </div>
                </div>
              ) : (
                providerRequests.map((reqItem) => {
                  const isBusy = providerActionBusyId === reqItem.id;
                  return (
                    <div key={reqItem.id} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 'var(--fs-md)', color: '#3D1D35' }}>
                          {reqItem.ticket_code} · {reqItem.partner_name}
                        </strong>
                        <span className={`badge ${reqItem.status === 'RESOLVED' ? 'badge-green' : reqItem.status === 'IN_PROGRESS' ? 'badge-blue' : 'badge-amber'}`}>
                          {reqItem.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: '#0F172A' }}>{reqItem.subject}</div>
                      {reqItem.description && (
                        <div style={{ fontSize: 'var(--fs-xs)', color: '#475569' }}>{reqItem.description}</div>
                      )}
                      <div style={{ fontSize: 'var(--fs-xs)', color: '#64748B' }}>
                        {reqItem.vehicle_number ? `🛺 ${reqItem.vehicle_number} · ` : ''}
                        📍 {reqItem.area ? `${reqItem.area}, ` : ''}{reqItem.city}
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                        {reqItem.partner_mobile && (
                          <a href={`tel:${reqItem.partner_mobile}`} className="btn btn-sm" style={{ textDecoration: 'none' }}>
                            📞 {reqItem.partner_mobile}
                          </a>
                        )}
                        {reqItem.status === 'OPEN' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-mauve"
                            disabled={isBusy}
                            onClick={() => handleProviderServiceAction(reqItem, 'IN_PROGRESS')}
                          >
                            {lang === 'hi' ? '✓ स्वीकार करें' : '✓ Accept'}
                          </button>
                        )}
                        {reqItem.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: '#16a34a', color: '#fff', borderColor: '#16a34a' }}
                            disabled={isBusy}
                            onClick={() => handleProviderServiceAction(reqItem, 'RESOLVED')}
                          >
                            {lang === 'hi' ? '✓ पूर्ण करें' : '✓ Complete'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activePage === 'services' && !isServiceProvider && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <button
                type="button"
                className="btn"
                style={{ width: '100%', padding: '11px 14px', borderRadius: 12, background: '#ECFDF5', border: '1px solid #6EE7B7', color: '#065F46', fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                onClick={() => submitTicketDirect({
                  category: 'CHARGING_REQUEST',
                  target_partner_type: 'CHARGING_STATIONS',
                  subject: lang === 'hi' ? 'EV चार्जिंग स्टेशन अनुरोध' : 'EV Charging Station Request',
                  description: `EV Charging needed near ${areaLabel} (${activeCity})`,
                  priority: 'HIGH'
                })}
              >
                <span>⚡ {lang === 'hi' ? 'नज़दीकी EV चार्जिंग स्टेशन पर चार्जिंग अनुरोध भेजें' : 'Request EV Charging at Nearby Station'}</span>
                <span>→</span>
              </button>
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
                      {selected && <span className="badge badge-blue" style={{ fontSize: 'var(--fs-2xs)' }}>{t.selectedBadge}</span>}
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
                  className="btn btn-mauve"
                  style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12 }}
                  onClick={handleBookService}
                >
                  {t.bookServiceBtn(selectedServiceIds.length)}
                </button>
              </div>
            </div>
          )}

          {activePage === 'services' && (
            <div className="partner-services-grid" style={{ marginTop: 14 }}>
              {partnerHelpCategories.map((item) => {
                const isLastOthers = item.targetType === 'OTHERS';
                return (
                  <button
                    key={item.targetType}
                    type="button"
                    className={`partner-action-tile${isLastOthers ? ' partner-help-span-full' : ''}`}
                    style={{
                      background: item.bg,
                      border: `1.5px solid ${item.border}`,
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.05)'
                    }}
                    onClick={() => submitTicketDirect({
                      category: item.category,
                      target_partner_type: item.targetType,
                      subject: lang === 'hi' ? item.subjectHi : item.subjectEn,
                      description: `Help requested by ${partnerName} (${areaLabel}, ${activeCity})`,
                      priority: 'HIGH'
                    })}
                  >
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        background: 'rgba(255, 255, 255, 0.9)',
                        border: `1px solid ${item.border}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
                        flexShrink: 0
                      }}
                    >
                      {renderHelpCategoryIcon(item.icon, item.accent)}
                    </span>
                    <div>
                      <div style={{ fontSize: 'var(--fs-md)', fontWeight: 800, color: '#0F172A' }}>{lang === 'hi' ? item.hi : item.en}</div>
                      <div style={{ fontSize: 'var(--fs-xs)', color: '#475569', fontWeight: 600, marginTop: 1 }}>{lang === 'hi' ? item.subHi : item.subEn}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* PAGE 5 & 6: Store HUB + LIVE VEHICLES FOR SALE */}
          {(activePage === 'buysell' || activePage === 'buy') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Top Sell Action Banner directly below top navbar */}
              <div style={{
                background: 'linear-gradient(135deg, #3D1D35 0%, #542B4B 100%)',
                color: '#ffffff',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                boxShadow: '0 4px 14px rgba(84, 43, 75, 0.22)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <VehicleMiniSvg color="#F5A28F" size={56} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 900, fontSize: 'var(--fs-lg)', lineHeight: 1.2 }}>{t.sellCardTitle}</div>
                    <div style={{ fontSize: 'var(--fs-xs)', opacity: 0.9 }}>{t.sellCardSub}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => goTo('sell')}
                  style={{
                    background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)',
                    color: '#3D1D35',
                    border: 'none',
                    borderRadius: 999,
                    padding: '8px 14px',
                    fontWeight: 800,
                    fontSize: 'var(--fs-sm)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}
                >
                  {t.sellTopBtn}
                </button>
              </div>

              {!isFinancer && !isInsurance && (
                <div className="grid-2" style={{ gap: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 12, background: '#FFFBEB', border: '1px solid #FCD34D', color: '#92400E', fontWeight: 800, fontSize: 'var(--fs-xs)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    onClick={() => submitTicketDirect({
                      category: 'FINANCE_REQUEST',
                      subject: lang === 'hi' ? 'ई-रिक्शा फाइनेंस / लोन अनुरोध' : 'E-Rickshaw Finance / Loan Request',
                      description: `Requested from eVijay Store (${activeCity})`,
                      priority: 'HIGH'
                    })}
                  >
                    <span>💰 {lang === 'hi' ? 'फाइनेंस / लोन' : 'Apply Finance'}</span>
                    <span>→</span>
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ width: '100%', padding: '9px 10px', borderRadius: 12, background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1E40AF', fontWeight: 800, fontSize: 'var(--fs-xs)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    onClick={() => submitTicketDirect({
                      category: 'INSURANCE_REQUEST',
                      subject: lang === 'hi' ? 'ई-रिक्शा इंश्योरेंस अनुरोध' : 'E-Rickshaw Insurance Request',
                      description: `Requested from eVijay Store (${activeCity})`,
                      priority: 'HIGH'
                    })}
                  >
                    <span>🛡️ {lang === 'hi' ? 'इंश्योरेंस' : 'Apply Insurance'}</span>
                    <span>→</span>
                  </button>
                </div>
              )}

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

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 'var(--fs-base)', color: '#111827' }}>{t.vehiclesForSaleHeading(filteredListings.length)}</strong>
              </div>

              {filteredListings.length === 0 ? (
                <div className="card empty-state">{t.noListingsMatch}</div>
              ) : (
                <div className="partner-two-col">
                  {filteredListings.map((item) => {
                    const isFav = favoriteIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="card"
                        style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, cursor: 'pointer' }}
                        onClick={() => { setSelectedListing(item); setDetailPhotoIdx(0); }}
                      >
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          <img
                            src={item.coverPhoto}
                            alt={item.titleDisplay}
                            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = item.fallbackPhoto; }}
                            style={{ width: 96, height: 78, borderRadius: 10, objectFit: 'cover', flexShrink: 0, border: '1px solid #e2e8f0' }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                              <strong style={{ fontSize: 'var(--fs-base)', color: '#0f172a', lineHeight: 1.25 }}>{item.titleDisplay}</strong>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); toggleFavorite(item.id); }}
                                style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 'var(--fs-xl)', color: isFav ? '#dc2626' : '#94a3b8', lineHeight: 1 }}
                              >
                                {isFav ? '♥' : '♡'}
                              </button>
                            </div>
                            <div style={{ fontWeight: 900, fontSize: 'var(--fs-xl)', color: '#542B4B', marginTop: 2 }}>{formatCurrency(item.price)}</div>
                            <div style={{ fontSize: 'var(--fs-xs)', color: '#4b5563', marginTop: 2 }}>{item.metaDisplay}</div>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 5, flexWrap: 'wrap' }}>
                              <span className="badge badge-blue" style={{ fontSize: 'var(--fs-2xs)' }}>{item.condLabel}</span>
                              <span style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>📍 {item.cityDisplay}{item.operating_area ? ` (${item.operating_area})` : ''}</span>
                              {item.resolvedPhotos.length > 1 && (
                                <span style={{ fontSize: 'var(--fs-2xs)', color: '#542B4B', fontWeight: 700 }}>📷 {item.resolvedPhotos.length}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px solid #f1f5f9', fontSize: 'var(--fs-xs)', color: '#475569' }}>
                          <span>{item.seller_name ? `👤 ${item.seller_name}` : item.listing_code || 'eVijay'}</span>
                          <span style={{ fontWeight: 800, color: '#542B4B' }}>{t.viewFullDetailsBtn}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="card" style={{ padding: 12, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center', fontSize: 'var(--fs-xs)', fontWeight: 700, color: '#374151' }}>
                <div>🛡️<div style={{ marginTop: 3 }}>{t.trust1}</div></div>
                <div>🤝<div style={{ marginTop: 3 }}>{t.trust2}</div></div>
                <div>✅<div style={{ marginTop: 3 }}>{t.trust3}</div></div>
              </div>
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
                  padding: 16,
                  marginBottom: 14,
                  background: '#f8fafc',
                  cursor: 'pointer',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: 'var(--fs-3xl)', marginBottom: 4 }}>📷</div>
                  <strong style={{ fontSize: 'var(--fs-md)' }}>{t.addPhotoTitle}</strong>
                  <span style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>{t.addPhotoSub}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length === 0) return;
                      const encoded = await Promise.all(
                        files.slice(0, 5 - sellForm.photos.length).map((f) => compressImageToDataUrl(f, { maxSize: 960, quality: 0.82 }))
                      );
                      setSellForm((prev) => ({ ...prev, photos: [...prev.photos, ...encoded].slice(0, 5) }));
                      e.target.value = '';
                    }}
                  />
                </label>

                {sellForm.photos.length > 0 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    {sellForm.photos.map((ph, idx) => (
                      <div key={idx} style={{ position: 'relative' }}>
                        <img src={ph} alt={`Upload ${idx + 1}`} style={{ width: 68, height: 54, borderRadius: 8, objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                        <button
                          type="button"
                          onClick={() => setSellForm((prev) => ({ ...prev, photos: prev.photos.filter((_, i) => i !== idx) }))}
                          style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%', border: 'none', background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid-2">
                  <div className="field">
                    <label>{t.regCategoryLbl}</label>
                    <select className="select" value={sellForm.vehicle_category} onChange={(e) => setSellForm({ ...sellForm, vehicle_category: e.target.value })}>
                      <option value="E_RICKSHAW">{t.catRickshaw}</option>
                      <option value="TAXI_CAB">{t.catTaxi}</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>{t.brandModelLbl}</label>
                    <input className="input" required placeholder={t.brandModelPh} value={sellForm.brand_model} onChange={(e) => setSellForm({ ...sellForm, brand_model: e.target.value })} />
                  </div>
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
                  <div className="field">
                    <label>{t.batteryInfoLbl}</label>
                    <input className="input" placeholder={t.batteryInfoPh} value={sellForm.battery_info} onChange={(e) => setSellForm({ ...sellForm, battery_info: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>{t.rangeKmLbl}</label>
                    <input className="input" placeholder={t.rangeKmPh} value={sellForm.range_km} onChange={(e) => setSellForm({ ...sellForm, range_km: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>{t.ownershipLbl}</label>
                    <input className="input" placeholder={t.ownershipPh} value={sellForm.ownership} onChange={(e) => setSellForm({ ...sellForm, ownership: e.target.value })} />
                  </div>
                  <div className="field">
                    <label>{t.operatingAreaLbl}</label>
                    <input className="input" placeholder={t.operatingAreaPh} value={sellForm.operating_area} onChange={(e) => setSellForm({ ...sellForm, operating_area: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>{t.sellerMobileLbl}</label>
                  <input className="input" placeholder={profileData?.partner?.mobile || t.regMobilePh} value={sellForm.seller_mobile} onChange={(e) => setSellForm({ ...sellForm, seller_mobile: e.target.value })} />
                </div>
                <div className="field">
                  <label>{t.detailsLbl}</label>
                  <textarea className="textarea" rows={2} placeholder={t.detailsPh} value={sellForm.details} onChange={(e) => setSellForm({ ...sellForm, details: e.target.value })} />
                </div>
                <button type="submit" disabled={publishingSell} className="btn btn-mauve" style={{ width: '100%', padding: 13, fontSize: 'var(--fs-lg)', fontWeight: 800, borderRadius: 12 }}>
                  {publishingSell ? t.publishingBtn : t.publishBtn}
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
                    <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)' }}>
                      {profileData.vehicle ? `${profileData.vehicle.vehicle_code} · ${profileData.vehicle.registration_number}` : t.noVehicleLbl}
                    </div>
                    <div style={{ fontSize: 'var(--fs-sm)', color: '#4b5563' }}>
                      {profileData.vehicle ? `${profileData.vehicle.vehicle_model} · ` : ''}{getCityLabel(activeCity, lang)}
                    </div>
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
                  <div className="alert-banner alert-theme" style={{ fontSize: 'var(--fs-xs)', marginBottom: 10 }}>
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
                    className={`btn btn-sm ${liveMode === 'real' ? 'btn-danger' : 'btn-mauve'}`}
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
                  {gpsQueue.length > 0 && <button type="button" className="btn btn-sm btn-mauve" onClick={handleFlushQueue}>{t.syncQueuedBtn(gpsQueue.length)}</button>}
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
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h4 className="card-title" style={{ margin: 0 }}>{t.settingsTitle}</h4>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: 12,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #FBF4F6 0%, #F4E4E8 100%)',
                  border: '1px solid rgba(84, 43, 75, 0.14)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                  <ProfileAvatar key={profilePhotoSrc || 'settings-avatar'} src={profilePhotoSrc} initials={userInitials} name={partnerName} size={64} border="2.5px solid #542B4B" fontSize="var(--fs-xl)" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 'var(--fs-lg)', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{partnerName}</div>
                    <span className="badge badge-purple" style={{ marginTop: 4, fontSize: 10.5 }}>{profileData.partner.partner_code}</span>
                  </div>
                </div>
                <label
                  className="btn btn-sm btn-mauve"
                  style={{ cursor: uploadingPhoto ? 'wait' : 'pointer', opacity: uploadingPhoto ? 0.7 : 1, display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0, borderRadius: 10, padding: '7px 12px' }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                  <span>{uploadingPhoto ? '...' : (lang === 'hi' ? 'एडिट' : 'Edit')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    style={{ display: 'none' }}
                    onChange={handleProfilePhotoChange}
                  />
                </label>
              </div>

              {photoFeedback.text && (
                <div style={{ fontSize: 'var(--fs-xs)', fontWeight: 700, color: photoFeedback.type === 'error' ? '#b91c1c' : '#542B4B' }}>
                  {photoFeedback.text}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {[
                  { label: t.driverNameLbl.replace(/:\s*$/, ''), value: profileData.partner.full_name },
                  { label: t.mobileLbl.replace(/:\s*$/, ''), value: profileData.partner.mobile || session.user?.email || '—' },
                  { label: t.payoutAccLbl.replace(/:\s*$/, ''), value: profileData.partner.payout_masked },
                  {
                    label: lang === 'hi' ? 'शहर व एरिया' : 'City & Area',
                    value: (() => {
                      const savedCity = profileData.partner?.city || activeCity;
                      const savedArea = profileData.vehicle?.operating_zone || profileData.partner?.operating_zone;
                      const cityText = getCityLabel(savedCity, lang);
                      if (savedArea) {
                        return cityText.toLowerCase().includes(savedArea.toLowerCase())
                          ? cityText
                          : `${cityText} (${savedArea})`;
                      }
                      return (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <span>{cityText}</span>
                          <span className="badge badge-amber" style={{ fontSize: 9.5, padding: '1px 6px' }}>
                            {lang === 'hi' ? 'एरिया पेंडिंग' : 'Area Pending'}
                          </span>
                        </span>
                      );
                    })(),
                    onClick: () => {
                      setLocationForm({
                        city: profileData?.partner?.city || activeCity || '',
                        operating_zone: profileData?.vehicle?.operating_zone || profileData?.partner?.operating_zone || ''
                      });
                      setLocationModalOpen(true);
                    }
                  }
                ].map((info) => (
                  <div
                    key={info.label}
                    onClick={info.onClick}
                    style={{
                      padding: '9px 10px',
                      borderRadius: 11,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      minWidth: 0,
                      cursor: info.onClick ? 'pointer' : 'default'
                    }}
                  >
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B', marginBottom: 2 }}>{info.label}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A', wordBreak: 'break-word' }}>{info.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                <button type="button" className="btn btn-sm" style={{ width: '100%', justifyContent: 'center', padding: '9px 12px', borderRadius: 10 }} onClick={toggleLanguage}>
                  🌐 {t.drawerLang} → {t.drawerLangSwitchBadge}
                </button>
                <button type="button" className="btn btn-sm btn-danger" style={{ width: '100%', justifyContent: 'center', padding: '9px 10px', borderRadius: 10 }} onClick={handleLogout}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  <span>{t.logoutBtn}</span>
                </button>
              </div>
            </div>
          )}

          {/* SUB-PAGE: NOTIFICATIONS */}
          {activePage === 'notifications' && (
            <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottom: '1px solid var(--border-subtle)' }}>
                <strong style={{ fontSize: 'var(--fs-md)', color: '#0f172a' }}>
                  {lang === 'hi' ? `सूचनाएं (${unreadCount} नई)` : `All Notifications (${unreadCount} unread)`}
                </strong>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      apiRequest('PARTNER', '/api/notifications/read-all', { method: 'POST' }).catch(() => {});
                      setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })));
                      setUnreadCount(0);
                    }}
                  >
                    {lang === 'hi' ? 'सभी पढ़ा हुआ मार्क करें' : 'Mark all read'}
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 8px', color: '#64748b', fontSize: 'var(--fs-sm)' }}>
                  {lang === 'hi' ? 'अभी कोई सूचना नहीं है।' : 'No notifications yet.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {notifications.map((n) => {
                    const matchedBroadcast = n.entity_type === 'campaign_broadcasts' && n.entity_id
                      ? broadcasts.find((b) => String(b.id) === String(n.entity_id))
                      : null;
                    return (
                      <div
                        key={n.id}
                        onClick={() => {
                          if (!n.is_read) {
                            apiRequest('PARTNER', `/api/notifications/${n.id}/read`, { method: 'POST' }).catch(() => {});
                            setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
                            setUnreadCount((c) => Math.max(0, c - 1));
                          }
                        }}
                        style={{
                          textAlign: 'left',
                          width: '100%',
                          padding: '12px',
                          borderRadius: 12,
                          border: `1px solid ${n.is_read ? '#e2e8f0' : '#f59e0b'}`,
                          background: n.is_read ? '#ffffff' : '#fffbeb',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 'var(--fs-sm)', color: '#0f172a', flex: 1 }}>
                            {matchedBroadcast
                              ? (lang === 'hi' ? '📢 नया ई-रिक्शा विज्ञापन ऑफर' : '📢 New E-Rickshaw Ad Offer')
                              : n.title}
                          </strong>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {!n.is_read && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#dc2626', flexShrink: 0 }} />}
                            <button
                              type="button"
                              aria-label="Remove notification"
                              title={lang === 'hi' ? 'हटाएं' : 'Remove'}
                              onClick={(e) => {
                                e.stopPropagation();
                                apiRequest('PARTNER', `/api/notifications/${n.id}`, { method: 'DELETE' }).catch(() => {});
                                setNotifications((prev) => prev.filter((x) => x.id !== n.id));
                                if (!n.is_read) setUnreadCount((c) => Math.max(0, c - 1));
                              }}
                              style={{
                                border: '1px solid #e2e8f0',
                                background: '#f8fafc',
                                color: '#64748b',
                                borderRadius: '50%',
                                width: 22,
                                height: 22,
                                fontSize: 11,
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                lineHeight: 1
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                        {!matchedBroadcast && (
                          <div style={{ fontSize: 'var(--fs-xs)', color: '#475569', marginTop: 4, lineHeight: 1.45 }}>
                            {n.message}
                          </div>
                        )}
                        {matchedBroadcast && (
                          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ fontSize: 12, color: '#1e293b', background: '#f8fafc', padding: '7px 10px', borderRadius: 8, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <div><strong>🏪 {lang === 'hi' ? 'दुकान / कंपनी:' : 'Shop / Brand:'}</strong> {matchedBroadcast.client_name}</div>
                              <div><strong>🗺️ {lang === 'hi' ? 'एरिया / शहर:' : 'Ad Area:'}</strong> {matchedBroadcast.city}</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, padding: '6px 10px', borderRadius: 8, background: '#fdf2f8', border: '1px solid #fbcfe8' }}>
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#542B4B' }}>
                                🗓️ {matchedBroadcast.duration_days} {lang === 'hi' ? 'दिन' : 'Days'}
                              </span>
                              <span style={{ fontSize: 13, fontWeight: 800, color: '#542B4B' }}>
                                ₹{matchedBroadcast.partner_daily_rate}/{lang === 'hi' ? 'दिन' : 'day'}
                              </span>
                            </div>
                            {(() => {
                              const callPhone = profileData?.support_phone || APP_ENV.supportPhone;
                              const telHref = `tel:${String(callPhone).replace(/[^+\d]/g, '')}`;
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '8px 10px', borderRadius: 8, background: '#FFF5F2', border: '1px solid #F5A28F' }}>
                                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#542B4B' }}>
                                    {lang === 'hi'
                                      ? 'पोस्टर लगवाने के लिए इस नंबर पर कॉल करें:'
                                      : 'Want to install this poster? Call on this number:'}
                                  </div>
                                  <a
                                    href={telHref}
                                    onClick={(e) => e.stopPropagation()}
                                    className="btn btn-sm btn-primary"
                                    style={{ width: '100%', textDecoration: 'none', justifyContent: 'center' }}
                                  >
                                    📞 Call {callPhone}
                                  </a>
                                </div>
                              );
                            })()}
                          </div>
                        )}
                        {n.created_at && (
                          <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 6 }}>{formatDateTime(n.created_at)}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* PWA Install Popup floating right above the Bottom Navbar */}
      <PartnerInstallPopup lang={lang} strings={t} onInstalled={(m) => setMsg(m)} />

      {/* 5-Tab Bottom Navigation Bar matching Mockup */}
      <nav className="partner-bottom-5">
        <div className="partner-bottom-5-inner">
          <button type="button" className={`partner-5tab-btn ${activePage === 'home' ? 'active' : ''}`} onClick={() => goTo('home')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            <span>{t.navHome}</span>
          </button>
          {canAccessAds && (
            <button type="button" className={`partner-5tab-btn ${activePage === 'ads' ? 'active' : ''}`} onClick={() => goTo('ads')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M3 11l18-5v12L3 14v-3z" /><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>
              <span>{t.navAd}</span>
            </button>
          )}
          <button type="button" className={`partner-5tab-btn ${activePage === 'help' ? 'active-danger' : ''}`} onClick={() => goTo('help')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
            <span>{t.navHelp}</span>
          </button>
          {canAccessServices && (
            <button type="button" className={`partner-5tab-btn ${activePage === 'services' ? 'active' : ''}`} onClick={() => goTo('services')}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>
              <span>
                {isFinancer
                  ? (lang === 'hi' ? 'फाइनेंस' : 'Finance')
                  : isInsurance
                    ? (lang === 'hi' ? 'इंश्योरेंस' : 'Insurance')
                    : isChargingStation
                      ? (lang === 'hi' ? 'चार्जिंग' : 'Charging')
                      : t.navServices}
              </span>
            </button>
          )}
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
                  <div style={{ fontSize: 'var(--fs-sm)', opacity: 0.9 }}>
                    {profileData?.partner?.mobile ? `+91 ${profileData.partner.mobile}` : (session.user?.email || '')}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              {canAccessVehicle && (
                <button type="button" className="partner-drawer-item" onClick={() => goTo('vehicle')}>
                  <span>🛺</span><span>{t.drawerVehicle}</span>
                </button>
              )}
              {canAccessAds && (
                <button type="button" className="partner-drawer-item" onClick={() => goTo('ads', 'earnings')}>
                  <span>💼</span><span>{t.drawerEarnings}</span>
                </button>
              )}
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
                <span className="badge badge-blue" style={{ fontSize: 'var(--fs-2xs)' }}>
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
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>{t.drawerLogout}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Full Vehicle Information Modal */}
      {selectedListing && (
        <div className="modal-backdrop" onClick={() => setSelectedListing(null)}>
          <div className="modal-box" style={{ maxWidth: 560, padding: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 'var(--fs-xl)', color: '#0f172a' }}>{selectedListing.titleDisplay}</div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">{selectedListing.condLabel}</span>
                  {selectedListing.listing_code && <span className="badge badge-slate">{selectedListing.listing_code}</span>}
                  <span style={{ fontSize: 'var(--fs-xs)', color: '#64748b' }}>📍 {selectedListing.cityDisplay}{selectedListing.operating_area ? ` · ${selectedListing.operating_area}` : ''}</span>
                </div>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setSelectedListing(null)}>✕ {t.closeBtn}</button>
            </div>

            {/* Photo Gallery */}
            <div style={{ background: '#f8fafc', borderRadius: 12, padding: 10, border: '1px solid #e2e8f0', marginBottom: 12, textAlign: 'center' }}>
              <img
                src={selectedListing.resolvedPhotos[detailPhotoIdx] || selectedListing.coverPhoto}
                alt={selectedListing.titleDisplay}
                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = selectedListing.fallbackPhoto; }}
                style={{ width: '100%', maxHeight: 230, objectFit: 'cover', borderRadius: 10 }}
              />
              {selectedListing.resolvedPhotos.length > 1 && (
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                  {selectedListing.resolvedPhotos.map((ph, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDetailPhotoIdx(idx)}
                      style={{
                        padding: 0,
                        border: detailPhotoIdx === idx ? '2.5px solid #542B4B' : '1px solid #cbd5e1',
                        borderRadius: 8,
                        overflow: 'hidden',
                        background: 'transparent',
                        cursor: 'pointer'
                      }}
                    >
                      <img
                        src={ph}
                        alt={`Thumb ${idx + 1}`}
                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = selectedListing.fallbackPhoto; }}
                        style={{ width: 52, height: 40, objectFit: 'cover', display: 'block' }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ fontWeight: 900, fontSize: 'var(--fs-2xl)', color: '#542B4B', marginBottom: 10 }}>
              {formatCurrency(selectedListing.price)}
            </div>

            {/* Full Specifications Grid */}
            <div className="mini-stat-grid" style={{ marginBottom: 12 }}>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specBrandModel}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.titleDisplay}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specCategory}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.vehicle_category === 'TAXI_CAB' ? t.catTaxi : t.catRickshaw}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specYear}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.year || '—'}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specKmDriven}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.kmTxt}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specBattery}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.battery_info || '—'}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specRange}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.range_km || '—'}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specOwnership}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.ownership || '—'}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specLocation}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.cityDisplay}{selectedListing.operating_area ? `, ${selectedListing.operating_area}` : ''}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specSeller}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.seller_name || 'eVijay Partner'}</strong>
              </div>
              <div className="mini-stat-tile">
                <div style={{ fontSize: 'var(--fs-2xs)', color: '#64748b' }}>{t.specMobile}</div>
                <strong style={{ fontSize: 'var(--fs-sm)' }}>{selectedListing.seller_mobile || profileData?.support_phone || '—'}</strong>
              </div>
            </div>

            {selectedListing.created_at && (
              <div style={{ fontSize: 'var(--fs-xs)', color: '#64748b', marginBottom: 8 }}>
                <strong>{t.specPostedOn}:</strong> {formatDateTime(selectedListing.created_at)}
              </div>
            )}

            {selectedListing.description && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 10, fontSize: 'var(--fs-sm)', color: '#1e293b', marginBottom: 12 }}>
                <div style={{ fontWeight: 700, fontSize: 'var(--fs-xs)', color: '#475569', marginBottom: 3 }}>{t.specDescription}</div>
                {selectedListing.description}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(selectedListing.seller_mobile || profileData?.support_phone) && (
                <a
                  href={`tel:${selectedListing.seller_mobile || profileData?.support_phone}`}
                  className="btn btn-mauve"
                  style={{ flex: 1, textAlign: 'center' }}
                >
                  {t.callSellerBtn}
                </a>
              )}
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  const target = selectedListing;
                  setSelectedListing(null);
                  submitTicketDirect({
                    category: 'OTHER',
                    subject: t.buyInquirySubject(target.cityDisplay, `${target.titleDisplay} (${formatCurrency(target.price)})`),
                    description: `${target.listing_code || target.id} · ${target.metaDisplay} · ${target.seller_mobile || ''}`
                  });
                }}
              >
                {t.sendBuyInquiryBtn}
              </button>
              {selectedListing.is_mine && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleMarkListingSold(selectedListing)}
                >
                  {t.markSoldBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {locationModalOpen && (
        <div className="modal-backdrop" onClick={() => setLocationModalOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 420, padding: 16 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>{lang === 'hi' ? 'लोकेशन सेट करें' : 'Set Your Location'}</h3>
              <button type="button" className="btn btn-sm" onClick={() => setLocationModalOpen(false)}>✕</button>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%', justifyContent: 'center', marginBottom: 12, background: '#EEF2FF', borderColor: '#C7D2FE', color: '#3730A3', fontWeight: 700 }}
              onClick={detectLiveLocation}
              disabled={detectingLocation}
            >
              {detectingLocation
                ? (lang === 'hi' ? '📍 GPS लोकेशन खोज रहे हैं...' : '📍 Detecting live GPS location...')
                : (lang === 'hi' ? '📍 लाइव GPS लोकेशन इस्तेमाल करें' : '📍 Use Live GPS Location')}
            </button>
            <form onSubmit={handleSavePartnerLocation} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>{lang === 'hi' ? 'शहर (City) *' : 'City *'}</label>
                <input
                  className="input"
                  list="partner-location-cities"
                  required
                  value={locationForm.city}
                  onChange={(e) => setLocationForm((p) => ({ ...p, city: e.target.value, operating_zone: '' }))}
                  placeholder="e.g. Muzaffarpur, Lucknow, Kanpur"
                />
                <datalist id="partner-location-cities">
                  {Array.from(new Set(Object.values(INDIA_STATES_AND_CITIES).flat())).sort().map((ct) => (
                    <option key={ct} value={ct} />
                  ))}
                </datalist>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>{lang === 'hi' ? 'एरिया / जोन (Area) *' : 'Area / Zone *'}</label>
                <select
                  className="select"
                  required
                  value={getAreasForCity(locationForm.city).includes(locationForm.operating_zone) ? locationForm.operating_zone : (locationForm.operating_zone ? '__OTHER__' : '')}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__OTHER__') {
                      setLocationForm((p) => ({ ...p, operating_zone: 'Other' }));
                    } else {
                      setLocationForm((p) => ({ ...p, operating_zone: val }));
                    }
                  }}
                >
                  <option value="">{lang === 'hi' ? 'एरिया चुनें' : 'Select Area / Zone'}</option>
                  {getAreasForCity(locationForm.city).map((ar) => (
                    <option key={ar} value={ar}>{ar}</option>
                  ))}
                  <option value="__OTHER__">{lang === 'hi' ? 'अन्य (खुद लिखें)' : 'Other (Type custom area)'}</option>
                </select>
                {locationForm.operating_zone && !getAreasForCity(locationForm.city).includes(locationForm.operating_zone) && (
                  <input
                    className="input"
                    style={{ marginTop: 6 }}
                    required
                    value={locationForm.operating_zone === 'Other' ? '' : locationForm.operating_zone}
                    onChange={(e) => setLocationForm((p) => ({ ...p, operating_zone: e.target.value }))}
                    placeholder="Enter your area / zone"
                  />
                )}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button type="button" className="btn btn-sm" onClick={() => setLocationModalOpen(false)}>{t.closeBtn}</button>
                <button type="submit" className="btn btn-sm btn-mauve" disabled={savingLocation}>
                  {savingLocation ? '...' : (lang === 'hi' ? 'सेव करें' : 'Save Location')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
