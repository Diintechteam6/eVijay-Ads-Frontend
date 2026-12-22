import { useCallback, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  apiUrl,
  clearStoredSession,
  formatCurrency,
  formatDate,
  formatDateTime,
  getStoredSession,
  saveStoredSession,
  uploadImageFile
} from '../../lib/api';
import { APP_ENV } from '../../lib/env';
import { createPortalSocket } from '../../lib/socket';
import { ApprovalBadge, AssignmentStatusBadge, GpsFreshnessBadge } from '../../components/Badges';
import { ClientHomeSkeleton } from '../../components/AdminUi';
import RouteMap from '../../components/RouteMap';
import ClientBookCampaign from './ClientBookCampaign';
import { CLIENT_I18N } from './clientI18n';
import { startClientCashfreePayment } from '../../utils/cashfree';

export default function ClientPortal({ onSwitchPortal, initialTab }) {
  const [session, setSession] = useState(() => getStoredSession('CLIENT'));

  const [tabState, setTab] = useState(() => {
    if (initialTab === 'profile') return 'profile';
    if (typeof window === 'undefined') return 'home';
    if (window.location.pathname.toLowerCase().startsWith('/client/profile')) return 'profile';
    const qTab = new URLSearchParams(window.location.search).get('tab');
    const allowed = ['home', 'book', 'credit', 'reports', 'campaigns', 'map', 'billing', 'requests', 'profile'];
    return allowed.includes(qTab) ? qTab : 'home';
  }); // home | map | campaigns | billing | requests | profile | campaign-detail | activity-detail | activity-list | map-vehicles
  const tab = initialTab === 'profile'
    ? 'profile'
    : (tabState === 'profile' && !initialTab ? 'home' : tabState);
  const [selectedOverviewCampaign, setSelectedOverviewCampaign] = useState(null);
  const [selectedOverviewActivity, setSelectedOverviewActivity] = useState(null);
  const [detailBackTab, setDetailBackTab] = useState('home');
  const [lang, setLang] = useState('en'); // en | hi
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState('');
  const [profileForm, setProfileForm] = useState({ name: '', mobile: '', brand_name: '', contact_person: '' });
  const avatarInputRef = useRef(null);
  const addMoneyInputRef = useRef(null);
  const [homeData, setHomeData] = useState(null);
  const [campaignsData, setCampaignsData] = useState([]);
  const [broadcastsData, setBroadcastsData] = useState([]);
  const [billingData, setBillingData] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [creditData, setCreditData] = useState({ wallet_amount: 0, credit_balance: 0, credit_per_day_rate: 100, conversion_rate: 1, transactions: [] });
  const [addAmt, setAddAmt] = useState('5000');
  const [addPayMethod, setAddPayMethod] = useState('UPI');
  const [convertAmt, setConvertAmt] = useState('');
  const [creditBusy, setCreditBusy] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [mapCampaignFilter, setMapCampaignFilter] = useState('');
  const [mapCityFilter, setMapCityFilter] = useState('');
  const [mapStatusFilter, setMapStatusFilter] = useState('ALL');
  const [selectedMapVehicle, setSelectedMapVehicle] = useState(null);
  const [selectedMapRoute, setSelectedMapRoute] = useState(null);
  const [showMapRoute, setShowMapRoute] = useState(true);
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(0);
  const [dateFilter, setDateFilter] = useState({ start_date: '', end_date: '' });
  const [searchFilter, setSearchFilter] = useState({ campaign_id: '', city: '', area: '', status: '', search: '' });
  const [reqForm, setReqForm] = useState({ category: 'ASSIGNMENT_REQUEST', subject: '', description: '' });
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadClientWorkspace = useCallback(async () => {
    if (!session) return;
    try {
      setError('');
      const [h, c, b, r, cr, br] = await Promise.all([
        apiRequest('CLIENT', '/api/client/home'),
        apiRequest('CLIENT', `/api/client/campaigns?campaign_id=${encodeURIComponent(searchFilter.campaign_id)}&city=${encodeURIComponent(searchFilter.city)}&area=${encodeURIComponent(searchFilter.area)}&status=${encodeURIComponent(searchFilter.status)}&search=${encodeURIComponent(searchFilter.search)}`),
        apiRequest('CLIENT', '/api/client/billing'),
        apiRequest('CLIENT', '/api/client/requests'),
        apiRequest('CLIENT', '/api/client/credits'),
        apiRequest('CLIENT', '/api/client/broadcasts').catch(() => ({ broadcasts: [] }))
      ]);
      setHomeData(h);
      setCampaignsData(c.campaigns || []);
      setBillingData(b);
      setTickets(r.tickets || []);
      setCreditData(cr);
      setBroadcastsData(br?.broadcasts || []);
      if (Number(cr?.wallet_amount || 0) <= 0) setConvertAmt('');
    } catch (err) {
      setError(err.message);
    }
  }, [session, searchFilter]);

  useEffect(() => {
    if (!session || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const cfOrderId = params.get('cf_order_id');
    if (!cfOrderId) return;
    let active = true;
    params.delete('cf_order_id');
    const nextSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);

    apiRequest('CLIENT', '/api/client/cashfree/verify', {
      method: 'POST',
      body: { order_id: cfOrderId }
    })
      .then((res) => {
        if (!active) return;
        if (Number(res?.wallet_amount || 0) > 0) {
          setConvertAmt(String(res.wallet_amount));
        }
        setMsg(lang === 'hi' ? 'भुगतान सफलतापूर्वक पूरा हुआ!' : 'Payment verified successfully!');
        loadClientWorkspace();
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => { active = false; };
  }, [session, lang, loadClientWorkspace]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    Promise.all([
      apiRequest('CLIENT', '/api/client/home'),
      apiRequest('CLIENT', `/api/client/campaigns?campaign_id=${encodeURIComponent(searchFilter.campaign_id)}&city=${encodeURIComponent(searchFilter.city)}&area=${encodeURIComponent(searchFilter.area)}&status=${encodeURIComponent(searchFilter.status)}&search=${encodeURIComponent(searchFilter.search)}`),
      apiRequest('CLIENT', '/api/client/billing'),
      apiRequest('CLIENT', '/api/client/requests'),
      apiRequest('CLIENT', '/api/client/credits'),
      apiRequest('CLIENT', '/api/client/broadcasts').catch(() => ({ broadcasts: [] }))
    ]).then(([h, c, b, r, cr, br]) => {
      if (!active) return;
      setHomeData(h);
      setCampaignsData(c.campaigns || []);
      setBillingData(b);
      setTickets(r.tickets || []);
      setCreditData(cr);
      setBroadcastsData(br?.broadcasts || []);
      if (Number(cr?.wallet_amount || 0) <= 0) setConvertAmt('');
      setError('');
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [session, searchFilter]);

  useEffect(() => {
    if (!session || tab !== 'map' || !selectedMapVehicle || !showMapRoute) {
      return;
    }
    let active = true;
    apiRequest('CLIENT', `/api/client/vehicles/${selectedMapVehicle.assignment_id}`)
      .then((res) => { if (active) setSelectedMapRoute(res); })
      .catch(() => { /* ignore */ });
    return () => { active = false; };
  }, [session, tab, selectedMapVehicle, showMapRoute]);

  useEffect(() => {
    if (!session || tab !== 'map' || !autoRefreshSeconds) return;
    const timer = setInterval(() => {
      loadClientWorkspace();
      if (selectedMapVehicle && showMapRoute) {
        apiRequest('CLIENT', `/api/client/vehicles/${selectedMapVehicle.assignment_id}`)
          .then((res) => setSelectedMapRoute(res))
          .catch(() => { /* ignore */ });
      }
    }, autoRefreshSeconds * 1000);
    return () => clearInterval(timer);
  }, [session, tab, autoRefreshSeconds, loadClientWorkspace, selectedMapVehicle, showMapRoute]);

  useEffect(() => {
    if (!session) return undefined;
    const socket = createPortalSocket('CLIENT');
    if (!socket) return undefined;

    const onLoc = (payload) => {
      if (!payload?.vehicle_id) return;
      setCampaignsData((prev) =>
        prev.map((c) => ({
          ...c,
          vehicles: (c.vehicles || []).map((v) =>
            String(v.vehicle_id) === String(payload.vehicle_id)
              ? {
                  ...v,
                  last_gps_at: payload.last_gps_at,
                  gps_freshness: payload.gps_freshness,
                  latest_location:
                    payload.last_gps_lat !== null && payload.last_gps_lng !== null
                      ? {
                          ...(v.latest_location || {}),
                          latitude: payload.last_gps_lat,
                          longitude: payload.last_gps_lng
                        }
                      : v.latest_location
                }
              : v
          )
        }))
      );
    };
    const onBroadcastUpdate = () => {
      loadClientWorkspace();
    };
    socket.on('vehicle:location', onLoc);
    socket.on('client:broadcast_update', onBroadcastUpdate);
    return () => {
      socket.off('vehicle:location', onLoc);
      socket.off('client:broadcast_update', onBroadcastUpdate);
      socket.disconnect();
    };
  }, [session, loadClientWorkspace]);

  useEffect(() => {
    if (!session || !['home', 'campaigns', 'book'].includes(tab)) return undefined;
    const liveTimer = setInterval(() => {
      loadClientWorkspace();
    }, 15000);
    return () => clearInterval(liveTimer);
  }, [session, tab, loadClientWorkspace]);

  async function openVehicleDetail(assignmentId, customDates = dateFilter) {
    try {
      setError('');
      const qs = new URLSearchParams();
      if (customDates.start_date) qs.set('start_date', customDates.start_date);
      if (customDates.end_date) qs.set('end_date', customDates.end_date);
      const res = await apiRequest('CLIENT', `/api/client/vehicles/${assignmentId}?${qs.toString()}`);
      setSelectedVehicle(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLogout() {
    try { await apiRequest('CLIENT', '/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    clearStoredSession('CLIENT');
    setSession(null);
    setSelectedVehicle(null);
    onSwitchPortal('/client/login');
  }

  useEffect(() => {
    if (!session?.access_token || !session?.user) onSwitchPortal('/client/login');
  }, [session, onSwitchPortal]);

  function triggerDownload(urlPath) {
    const token = getStoredSession('CLIENT')?.access_token;
    window.open(`${apiUrl(urlPath)}?token=${encodeURIComponent(token)}`, '_blank');
  }

  async function submitClientRequest(e) {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('CLIENT', '/api/client/requests', { method: 'POST', body: reqForm });
      setMsg('Request submitted to eVijay team.');
      setReqForm({ category: 'ASSIGNMENT_REQUEST', subject: '', description: '' });
      loadClientWorkspace();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddWalletAmount(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setCreditBusy(true);
    try {
      const res = await startClientCashfreePayment({
        purpose: 'WALLET_ADD',
        amount: Number(addAmt),
        title: lang === 'hi' ? 'वॉलेट में पैसे जोड़ें' : 'Add Money to Wallet',
        returnTab: 'credit'
      });
      setConvertAmt(String(res.wallet_amount));
      setMsg(
        lang === 'hi'
          ? `${formatCurrency(addAmt)} वॉलेट में सफलतापूर्वक जुड़ गए! अब इन्हें Ad Credits में बदलें।`
          : `Paid ${formatCurrency(addAmt)} successfully! Added to wallet — now convert into Ad Credits.`
      );
      loadClientWorkspace();
    } catch (err) {
      if (err.message !== 'Cashfree payment cancelled') setError(err.message);
    } finally {
      setCreditBusy(false);
    }
  }

  async function handlePayInvoiceCashfree(inv) {
    setError('');
    setMsg('');
    setCreditBusy(true);
    try {
      await startClientCashfreePayment({
        purpose: 'INVOICE_PAY',
        amount: Number(inv.outstanding_balance || inv.total_amount),
        invoice_id: inv.id,
        title: `Pay Invoice ${inv.invoice_number}`,
        returnTab: 'billing'
      });
      setMsg(`Invoice ${inv.invoice_number} paid successfully!`);
      loadClientWorkspace();
    } catch (err) {
      if (err.message !== 'Cashfree payment cancelled') setError(err.message);
    } finally {
      setCreditBusy(false);
    }
  }

  async function handleConvertAmountToCredits(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    const walletBal = Number(creditData.wallet_amount || 0);
    const amtToConvert = Number(convertAmt || 0);
    if (walletBal <= 0) {
      setError(lang === 'hi' ? 'आपके वॉलेट में बैलेंस नहीं है। कृपया पहले पैसे जोड़ें।' : 'Your wallet balance is ₹0. Please add money first.');
      addMoneyInputRef.current?.focus();
      return;
    }
    if (!Number.isFinite(amtToConvert) || amtToConvert <= 0 || amtToConvert > walletBal) {
      setError(
        lang === 'hi'
          ? `कन्वर्ट करने की राशि उपलब्ध वॉलेट बैलेंस (${formatCurrency(walletBal)}) से अधिक नहीं हो सकती।`
          : `Amount cannot exceed your available wallet balance (${formatCurrency(walletBal)}).`
      );
      return;
    }
    setCreditBusy(true);
    try {
      const res = await apiRequest('CLIENT', '/api/client/credits/convert', {
        method: 'POST',
        body: { amount: amtToConvert }
      });
      setMsg(`Converted ${formatCurrency(amtToConvert)} into ${res.credits_added} Ad Credits!`);
      setConvertAmt(Number(res.wallet_amount || 0) > 0 ? String(res.wallet_amount) : '');
      loadClientWorkspace();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreditBusy(false);
    }
  }

  if (!session?.access_token || !session?.user) {
    return null;
  }

  const user = session.user;
  const client = homeData?.client;
  const summary = homeData?.summary;

  const cityPreset = ['Muzaffarpur', 'Lucknow', 'Gurugram', 'Delhi', 'Noida', 'Kanpur', 'Jaipur', 'Varanasi', 'Muzaffarnagar', 'Agra', 'Ghaziabad', 'Prayagraj'];

  const campaignScopedVehicles = campaignsData
    .filter((c) => !mapCampaignFilter || String(c.id) === String(mapCampaignFilter))
    .flatMap((c) => (c.vehicles || []).map((v) => ({
      id: v.assignment_id,
      assignment_id: v.assignment_id,
      vehicle_id: v.vehicle_id,
      vehicle_code: v.vehicle_code,
      vehicle_category: v.vehicle_category || 'E_RICKSHAW',
      ad_spaces: v.ad_spaces || [],
      masked_identifier: v.masked_identifier,
      city: v.city || c.city,
      operating_zone: v.operating_zone,
      active_campaign_name: c.name,
      campaign_code: c.campaign_code,
      ad_status: v.status,
      active_days: v.active_days,
      physical_verified: v.physical_verified,
      last_gps_lat: v.latest_location?.latitude ?? null,
      last_gps_lng: v.latest_location?.longitude ?? null,
      last_gps_at: v.last_gps_at,
      gps_freshness: v.gps_freshness,
      today_distance_km: v.today_distance_km ?? 0
    })));

  const mapCityMap = new Map();
  for (const name of cityPreset) {
    mapCityMap.set(name.toLowerCase(), { label: name, count: 0 });
  }
  for (const v of campaignScopedVehicles) {
    const rawCity = String(v.city || '').trim();
    if (!rawCity) continue;
    const key = rawCity.toLowerCase();
    const existing = mapCityMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      mapCityMap.set(key, { label: rawCity, count: 1 });
    }
  }
  const mapCityOptions = Array.from(mapCityMap.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const allAssignedMapVehicles = campaignScopedVehicles.filter((v) =>
    !mapCityFilter || String(v.city || '').trim().toLowerCase() === mapCityFilter.toLowerCase()
  );

  const filteredMapVehicles = allAssignedMapVehicles.filter((v) => {
    if (mapStatusFilter === 'ACTIVE') return v.ad_status === 'ACTIVE';
    if (mapStatusFilter === 'LIVE_GPS') return v.gps_freshness?.status === 'ONLINE';
    return true;
  });

  const clientNavIcons = {
    home: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>,
    book: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><path d="M12 14v4" /><path d="M10 16h4" /></svg>,
    credit: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" /><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" /></svg>,
    reports: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>,
    map: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>,
    campaigns: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l18-5v12L3 14v-3z" /></svg>,
    billing: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>,
    requests: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
    profile: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
  };

  const ct = CLIENT_I18N[lang];
  const allowSupport = Boolean(user?.client_settings?.allow_support_requests);
  const mobileNavTabs = [
    { id: 'home', label: ct.tabs.home, icon: clientNavIcons.home },
    { id: 'book', label: ct.tabs.book, icon: clientNavIcons.book },
    { id: 'credit', label: ct.tabs.credit, icon: clientNavIcons.credit },
    { id: 'map', label: ct.tabs.map, icon: clientNavIcons.map },
    { id: 'campaigns', label: ct.tabs.campaigns, icon: clientNavIcons.campaigns }
  ];

  const avatarRaw = user?.avatar_url || client?.logo_url || '';
  const avatarSrc = avatarRaw ? apiUrl(avatarRaw) : '';
  const userInitials = String(user?.name || client?.brand_name || 'CL').trim().slice(0, 2).toUpperCase();

  function openProfilePage(startEditing = false) {
    setProfileForm({
      name: user?.name || '',
      mobile: user?.mobile || client?.mobile || '',
      brand_name: client?.brand_name || user?.brand_name || '',
      contact_person: client?.contact_person || user?.name || ''
    });
    setProfileFeedback('');
    setEditingProfile(startEditing);
    setSelectedVehicle(null);
    setSelectedOverviewCampaign(null);
    setSelectedOverviewActivity(null);
    setTab('profile');
    if (typeof window !== 'undefined' && !window.location.pathname.toLowerCase().startsWith('/client/profile')) {
      onSwitchPortal?.('/client/profile');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoUploading(true);
    setProfileFeedback('');
    setError('');
    try {
      const uploadedUrl = await uploadImageFile('CLIENT', file, {
        category: 'clients',
        prefix: user?.client_code || 'client-avatar',
        maxSize: 480
      });
      const res = await apiRequest('CLIENT', '/api/client/profile', {
        method: 'PATCH',
        body: { avatar_photo: uploadedUrl }
      });
      if (res?.user) {
        const nextSession = { ...session, user: res.user };
        saveStoredSession('CLIENT', nextSession);
        setSession(nextSession);
      }
      if (res?.client) {
        setHomeData((prev) => (prev ? { ...prev, client: res.client } : prev));
      }
      setProfileFeedback(ct.profile.photoSuccess);
    } catch (err) {
      setError(err.message);
    } finally {
      setPhotoUploading(false);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileFeedback('');
    setError('');
    try {
      const res = await apiRequest('CLIENT', '/api/client/profile', {
        method: 'PATCH',
        body: profileForm
      });
      if (res?.user) {
        const nextSession = { ...session, user: res.user };
        saveStoredSession('CLIENT', nextSession);
        setSession(nextSession);
      }
      if (res?.client) {
        setHomeData((prev) => (prev ? { ...prev, client: res.client } : prev));
      }
      setEditingProfile(false);
      setProfileFeedback(ct.profile.saveSuccess);
    } catch (err) {
      setError(err.message);
    } finally {
      setProfileSaving(false);
    }
  }

  function toggleLang() {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
  }

  function selectClientTab(nextTab) {
    if (nextTab === 'profile') {
      openProfilePage(false);
      return;
    }
    setTab(nextTab);
    setSelectedVehicle(null);
    setSelectedOverviewCampaign(null);
    setSelectedOverviewActivity(null);
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase().startsWith('/client/profile')) {
      onSwitchPortal?.('/client');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openCampaignDetailPage(camp, fromTab = 'home') {
    setDetailBackTab(fromTab);
    setSelectedOverviewCampaign(camp);
    setSelectedVehicle(null);
    setTab('campaign-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openActivityDetailPage(act) {
    setDetailBackTab('home');
    setSelectedOverviewActivity(act);
    setSelectedVehicle(null);
    setTab('activity-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openVehicleDetailPage(assignmentId, fromTab = tab) {
    setDetailBackTab(fromTab);
    setTab('campaigns');
    openVehicleDetail(assignmentId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="portal-shell client-portal-shell">
      <aside className="sidebar client-desktop-sidebar">
        <div className="sidebar-brand">
          {client?.logo_url ? (
            <img src={apiUrl(client.logo_url)} alt="" style={{ width: 38, height: 38, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} />
          ) : (
            <div className="sidebar-logo-mark">{String(client?.brand_name || user?.client_name || 'CL').slice(0, 2).toUpperCase()}</div>
          )}
          <div style={{ minWidth: 0 }}>
            <div className="sidebar-brand-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {client?.brand_name || user?.client_name}
            </div>
            <div className="sidebar-brand-sub">{ct.portalTag}</div>
          </div>
        </div>
        <div className="sidebar-nav">
          <div className="sidebar-section-label">{ct.sections.workspace}</div>
          <button type="button" className={`nav-item ${['home', 'campaign-detail', 'activity-detail', 'activity-list'].includes(tab) ? 'active' : ''}`} onClick={() => selectClientTab('home')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.home}</span><span>{ct.tabs.homeFull}</span>
          </button>
          <button type="button" className={`nav-item ${tab === 'book' ? 'active' : ''}`} onClick={() => selectClientTab('book')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.book}</span><span>{ct.tabs.bookFull}</span>
          </button>
          <button type="button" className={`nav-item ${tab === 'credit' ? 'active' : ''}`} onClick={() => selectClientTab('credit')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.credit}</span><span>{ct.tabs.creditFull}</span>
          </button>
          <button type="button" className={`nav-item ${tab === 'reports' ? 'active' : ''}`} onClick={() => selectClientTab('reports')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.reports}</span><span>{ct.tabs.reportsFull}</span>
          </button>
          <button type="button" className={`nav-item ${tab === 'campaigns' ? 'active' : ''}`} onClick={() => selectClientTab('campaigns')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.campaigns}</span><span>{ct.tabs.campaignsFull}</span>
          </button>
          <button type="button" className={`nav-item ${['map', 'map-vehicles'].includes(tab) ? 'active' : ''}`} onClick={() => selectClientTab('map')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.map}</span><span>{ct.tabs.map}</span>
          </button>
          <div className="sidebar-section-label">{ct.sections.accountBilling}</div>
          <button type="button" className={`nav-item ${tab === 'billing' ? 'active' : ''}`} onClick={() => selectClientTab('billing')}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.billing}</span><span>{ct.tabs.billingFull}</span>
          </button>
          {allowSupport && (
            <button type="button" className={`nav-item ${tab === 'requests' ? 'active' : ''}`} onClick={() => selectClientTab('requests')}>
              <span style={{ display: 'inline-flex' }}>{clientNavIcons.requests}</span><span>{ct.tabs.requestsFull}</span>
            </button>
          )}
          <button type="button" className={`nav-item ${tab === 'profile' ? 'active' : ''}`} onClick={() => openProfilePage(false)}>
            <span style={{ display: 'inline-flex' }}>{clientNavIcons.profile}</span><span>{ct.tabs.profileFull}</span>
          </button>
        </div>
        <div className="sidebar-footer">
          <div
            role="button"
            tabIndex={0}
            onClick={() => openProfilePage(false)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openProfilePage(false); }}
            style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, cursor: 'pointer', padding: '6px 8px', borderRadius: 10, background: 'rgba(255,255,255,0.08)' }}
          >
            {avatarSrc ? (
              <img src={avatarSrc} alt={user?.name || 'Profile'} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--secondary-peach)', flexShrink: 0 }} />
            ) : (
              <div className="sidebar-logo-mark" style={{ width: 34, height: 34, borderRadius: '50%', fontSize: 12 }}>{userInitials}</div>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{String(user?.name || '').replace(/\s*\(owner\)\s*$/i, '').trim()}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-sm btn-danger" style={{ flex: 1 }} onClick={handleLogout}>{ct.logout}</button>
          </div>
        </div>
      </aside>

      {/* Fixed Compact Phone Header (Profile Avatar at top-right where menu button sits) */}
      <header className="client-mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
          {client?.logo_url ? (
            <img src={apiUrl(client.logo_url)} alt="" className="client-mobile-avatar" />
          ) : (
            <img src="/images/evijay-logo.jpg" alt={APP_ENV.appName} className="brand-logo-img" style={{ width: 34, height: 34 }} />
          )}
          <div style={{ minWidth: 0 }}>
            <div className="client-mobile-brand">{client?.brand_name || client?.company_name || APP_ENV.appName}</div>
            <div className="client-mobile-sub">
              <span>
                {tab === 'campaign-detail'
                  ? ct.overview.campaignDetailTitle
                  : tab === 'activity-detail'
                    ? ct.overview.activityDetailTitle
                    : tab === 'activity-list'
                      ? ct.overview.allActivityTitle
                      : tab === 'map-vehicles'
                        ? ct.overview.allMapVehiclesTitle
                        : tab === 'profile'
                          ? ct.profile.title
                          : mobileNavTabs.find((m) => m.id === tab)?.label || ct.tabs.home}
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {tab !== 'map' && (
            <button type="button" className="client-mobile-quick-btn" onClick={() => selectClientTab('map')} aria-label={ct.tabs.map} title={ct.tabs.map}>
              {clientNavIcons.map}
            </button>
          )}
          <button
            type="button"
            className="client-profile-trigger"
            onClick={() => openProfilePage(false)}
            aria-label={ct.profile.title}
            title={ct.profile.title}
          >
            {avatarSrc ? (
              <img src={avatarSrc} alt={user?.name || 'Profile'} className="client-profile-trigger-img" />
            ) : (
              <span className="client-profile-trigger-initials">{userInitials}</span>
            )}
            <span className="client-profile-trigger-dot" />
          </button>
        </div>
      </header>

      <main className="main-area">
        <header className="topbar client-desktop-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 16, color: 'var(--text)' }}>{client?.company_name || ct.workspaceTitle}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button type="button" className="btn btn-sm lp-lang-btn" onClick={toggleLang}>
              {ct.langToggleBtn}
            </button>
            <button
              type="button"
              className="client-profile-trigger client-desktop-profile-btn"
              onClick={() => openProfilePage(false)}
              aria-label={ct.profile.title}
              title={ct.profile.title}
            >
              {avatarSrc ? (
                <img src={avatarSrc} alt={user?.name || 'Profile'} className="client-profile-trigger-img" />
              ) : (
                <span className="client-profile-trigger-initials">{userInitials}</span>
              )}
              <span className="client-profile-trigger-dot" />
            </button>
          </div>
        </header>

        <div className="content-pad client-content-pad">
          {error && <div className="alert-banner alert-error">{error}</div>}
          {msg && <div className="alert-banner alert-success">{msg}</div>}

          {tab === 'book' && (
            <div key="client-book" className="client-tab-pane">
              <ClientBookCampaign
                lang={lang}
                defaultCity={client?.billing_address || client?.city || homeData?.campaigns?.[0]?.city || ''}
                onBooked={loadClientWorkspace}
                creditBalance={Number(creditData.credit_balance || 0)}
                onGoToAddMoney={() => {
                  setTab('credit');
                  setTimeout(() => addMoneyInputRef.current?.focus(), 60);
                }}
              />
            </div>
          )}

          {tab === 'credit' && (
            <div key="client-credit" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="grid-2">
                <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div className="stat-label">{lang === 'hi' ? 'वॉलेट बैलेंस (₹)' : 'Wallet Balance (₹)'}</div>
                    <div className="stat-value" style={{ color: 'var(--primary-mauve)', marginTop: 4 }}>{formatCurrency(creditData.wallet_amount)}</div>
                    <div className="stat-sub">{lang === 'hi' ? 'क्रेडिट में बदलने के लिए उपलब्ध' : 'Ready to convert into Ad Credits'}</div>
                  </div>
                  <div className="stat-icon" style={{ background: 'var(--light-mauve)', color: 'var(--primary-mauve)', width: 42, height: 42, fontSize: 18 }}>₹</div>
                </div>
                <div className="stat-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div className="stat-label">{lang === 'hi' ? 'उपलब्ध एड क्रेडिट्स' : 'Available Ad Credits'}</div>
                    <div className="stat-value" style={{ color: 'var(--accent-coral)', marginTop: 4 }}>{Number(creditData.credit_balance || 0).toLocaleString('en-IN')} Credits</div>
                    <div className="stat-sub">₹1 = 1 Credit</div>
                  </div>
                  <div className="stat-icon" style={{ background: 'var(--light-pink)', color: 'var(--accent-coral)', width: 42, height: 42, fontSize: 18 }}>★</div>
                </div>
              </div>

              <div className="grid-2">
                <div className="card">
                  <h3 className="card-title" style={{ marginBottom: 10 }}>{lang === 'hi' ? '1. वॉलेट में पैसे जोड़ें (₹)' : '1. Add Money to Wallet (₹)'}</h3>
                  <form onSubmit={handleAddWalletAmount}>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                      {[1000, 5000, 10000, 25000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className={`btn btn-sm ${Number(addAmt) === preset ? 'btn-primary' : ''}`}
                          onClick={() => setAddAmt(String(preset))}
                        >
                          + {formatCurrency(preset)}
                        </button>
                      ))}
                    </div>
                    <div className="grid-2">
                      <div className="field">
                        <label>{lang === 'hi' ? 'राशि (₹) *' : 'Amount (₹) *'}</label>
                        <input ref={addMoneyInputRef} className="input" type="number" min="1" step="1" required value={addAmt} onChange={(e) => setAddAmt(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>{lang === 'hi' ? 'भुगतान माध्यम' : 'Payment Method'}</label>
                        <select className="select" value={addPayMethod} onChange={(e) => setAddPayMethod(e.target.value)}>
                          <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                          <option value="CARD">Debit / Credit Card</option>
                          <option value="NETBANKING">Net Banking</option>
                          <option value="WALLET">Online Wallet</option>
                        </select>
                      </div>
                    </div>
                    <button type="submit" className="btn btn-mauve" style={{ width: '100%' }} disabled={creditBusy}>
                      {creditBusy ? (lang === 'hi' ? 'प्रोसेस हो रहा है...' : 'Processing...') : (lang === 'hi' ? 'पैसे जोड़ें (Pay Now) →' : 'Pay Now →')}
                    </button>
                  </form>
                </div>

                {(() => {
                  const walletBal = Number(creditData.wallet_amount || 0);
                  const convertNumeric = Math.max(0, Number(convertAmt || 0));
                  const hasWalletBalance = walletBal > 0;
                  const isExceedingWallet = convertNumeric > walletBal;
                  const canConvert = hasWalletBalance && convertNumeric > 0 && !isExceedingWallet;
                  const previewCredits = canConvert ? Math.round(convertNumeric) : 0;

                  return (
                    <div className="card">
                      <h3 className="card-title" style={{ marginBottom: 10 }}>{lang === 'hi' ? '2. राशि को क्रेडिट्स में बदलें' : '2. Convert Amount to Credits'}</h3>
                      <form onSubmit={handleConvertAmountToCredits}>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                          {lang === 'hi'
                            ? 'अपनी वॉलेट राशि को तुरंत Ad Credits में बदलें (₹1 = 1 Credit)।'
                            : 'Convert your wallet balance instantly into Ad Credits (₹1 = 1 Credit).'}
                        </div>
                        <div className="field">
                          <label>{lang === 'hi' ? 'कन्वर्ट करने की राशि (₹) *' : 'Amount to Convert (₹) *'}</label>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input
                              className="input"
                              type="number"
                              min="1"
                              max={hasWalletBalance ? walletBal : undefined}
                              step="1"
                              disabled={!hasWalletBalance}
                              placeholder={hasWalletBalance ? (lang === 'hi' ? 'राशि दर्ज करें' : 'Enter amount') : (lang === 'hi' ? '₹0 (पहले पैसे जोड़ें)' : '₹0 (Add money first)')}
                              value={hasWalletBalance ? convertAmt : ''}
                              onChange={(e) => setConvertAmt(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ whiteSpace: 'nowrap' }}
                              disabled={!hasWalletBalance}
                              onClick={() => setConvertAmt(String(walletBal))}
                            >
                              {lang === 'hi' ? 'पूरी राशि' : 'Full Balance'}
                            </button>
                          </div>
                        </div>
                        <div style={{ padding: '9px 12px', borderRadius: 10, background: 'var(--light-pink)', border: '1px solid var(--secondary-peach)', fontSize: 12.5, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{lang === 'hi' ? 'प्राप्त क्रेडिट्स:' : 'You will receive:'}</span>
                          <strong style={{ color: 'var(--primary-mauve)', fontSize: 14 }}>{previewCredits.toLocaleString('en-IN')} Credits</strong>
                        </div>
                        {(!hasWalletBalance || isExceedingWallet) ? (
                          <>
                            <div style={{ fontSize: 12, color: '#B42318', background: '#FEF3F2', border: '1px solid #FECDCA', borderRadius: 8, padding: '8px 10px', marginBottom: 10 }}>
                              {!hasWalletBalance
                                ? (lang === 'hi' ? 'आपके वॉलेट में बैलेंस नहीं है। क्रेडिट्स पाने के लिए पहले पैसे जोड़ें।' : 'No wallet balance available. Please add money first to get Ad Credits.')
                                : (lang === 'hi' ? `दर्ज राशि वॉलेट बैलेंस (${formatCurrency(walletBal)}) से अधिक है।` : `Entered amount exceeds wallet balance (${formatCurrency(walletBal)}).`)}
                            </div>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ width: '100%' }}
                              onClick={() => {
                                addMoneyInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                addMoneyInputRef.current?.focus();
                              }}
                            >
                              {lang === 'hi' ? '+ पैसे जोड़ें (Add Money) →' : '+ Add Money →'}
                            </button>
                          </>
                        ) : (
                          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={creditBusy || !canConvert}>
                            {creditBusy ? (lang === 'hi' ? 'कन्वर्ट हो रहा है...' : 'Converting...') : (lang === 'hi' ? 'क्रेडिट्स में बदलें →' : 'Convert to Credits →')}
                          </button>
                        )}
                      </form>
                    </div>
                  );
                })()}
              </div>

              <div className="card">
                <h3 className="card-title">{lang === 'hi' ? 'क्रेडिट और वॉलेट इतिहास' : 'Credit & Wallet History'}</h3>
                {(!creditData.transactions || creditData.transactions.length === 0) ? (
                  <div className="empty-state">{lang === 'hi' ? 'अभी तक कोई लेनदेन नहीं हुआ है।' : 'No wallet or credit transactions yet.'}</div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>Code</th><th>Type</th><th>Amount (₹)</th><th>Credits</th><th>Method</th><th>Details</th><th>Date</th></tr>
                      </thead>
                      <tbody>
                        {creditData.transactions.map((tx) => (
                          <tr key={tx.id}>
                            <td><strong>{tx.tx_code}</strong></td>
                            <td>
                              <span className={`badge ${tx.tx_type === 'CONVERT_TO_CREDIT' || tx.tx_type === 'ADMIN_CREDIT' ? 'badge-green' : 'badge-blue'}`}>
                                {tx.tx_type}
                              </span>
                            </td>
                            <td>{formatCurrency(tx.amount_inr)}</td>
                            <td><strong>{tx.credits > 0 ? `+${tx.credits}` : '—'}</strong></td>
                            <td>{tx.payment_method}</td>
                            <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{tx.note}</td>
                            <td style={{ fontSize: 12 }}>{formatDateTime(tx.created_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'reports' && (() => {
            const allVehicles = campaignsData.flatMap((c) => c.vehicles || []);
            const totalTodayKm = allVehicles.reduce((s, v) => s + Number(v.today_distance_km || 0), 0);
            const totalActiveDays = allVehicles.reduce((s, v) => s + Number(v.active_days || 0), 0);
            const zoneMap = new Map();
            for (const v of allVehicles) {
              const label = v.operating_zone ? `${v.city || ''} · ${v.operating_zone}` : (v.city || 'Unassigned');
              const cur = zoneMap.get(label) || { label, total: 0, running: 0 };
              cur.total += 1;
              if (v.status === 'ACTIVE') cur.running += 1;
              zoneMap.set(label, cur);
            }
            const zoneRows = Array.from(zoneMap.values()).sort((a, b) => b.total - a.total);
            const invoiceList = billingData?.invoices || [];

            return (
              <div key="client-reports" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* KPI Summary Row */}
                <div className="grid-4 client-kpi-grid">
                  <div className="stat-card">
                    <div className="stat-label">{lang === 'hi' ? 'सक्रिय वाहन' : 'Active Fleet'}</div>
                    <div className="stat-value" style={{ color: 'var(--primary-mauve)' }}>{summary?.running_ads ?? 0} / {summary?.assigned_vehicles ?? allVehicles.length}</div>
                    <div className="stat-sub">{lang === 'hi' ? 'कैंपेन पर चल रहे वाहन' : 'Vehicles running ads'}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">{lang === 'hi' ? 'आज की कुल दूरी' : "Today's Distance"}</div>
                    <div className="stat-value" style={{ color: 'var(--accent-coral)' }}>{totalTodayKm.toFixed(1)} km</div>
                    <div className="stat-sub">{lang === 'hi' ? 'GPS द्वारा ट्रैक की गई' : 'GPS tracked across fleet'}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">{lang === 'hi' ? 'कुल सक्रिय वाहन-दिन' : 'Total Vehicle-Days'}</div>
                    <div className="stat-value" style={{ color: 'var(--success)' }}>{totalActiveDays.toFixed(0)}</div>
                    <div className="stat-sub">{lang === 'hi' ? 'सत्यापित विज्ञापन दिवस' : 'Cumulative campaign days'}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">{lang === 'hi' ? 'कुल बिलिंग' : 'Total Invoiced'}</div>
                    <div className="stat-value">{formatCurrency(summary?.total_invoiced ?? 0)}</div>
                    <div className="stat-sub">{lang === 'hi' ? 'भुगतान:' : 'Paid:'} {formatCurrency(summary?.total_paid ?? 0)}</div>
                  </div>
                </div>

                {/* Campaign Performance & CSV Export */}
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>{lang === 'hi' ? 'कैंपेन रिपोर्ट्स' : 'Campaign Performance Reports'}</h3>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {lang === 'hi' ? 'हर कैंपेन की वाहन, दूरी और GPS रूट रिपोर्ट डाउनलोड करें।' : 'Export vehicle deployment, active days, and GPS summary reports.'}
                      </div>
                    </div>
                  </div>
                  {campaignsData.length === 0 ? (
                    <div className="empty-state">No campaigns available to export yet.</div>
                  ) : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Campaign</th>
                            <th>City & Duration</th>
                            <th>Vehicles</th>
                            <th>Active Days</th>
                            <th>Today Distance</th>
                            <th>Status</th>
                            <th>Download</th>
                          </tr>
                        </thead>
                        <tbody>
                          {campaignsData.map((camp) => {
                            const cVehicles = camp.vehicles || [];
                            const cRunning = cVehicles.filter((v) => v.status === 'ACTIVE').length;
                            const cDays = cVehicles.reduce((s, v) => s + Number(v.active_days || 0), 0);
                            const cKm = cVehicles.reduce((s, v) => s + Number(v.today_distance_km || 0), 0);
                            return (
                              <tr key={camp.id}>
                                <td><strong>{camp.name}</strong><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{camp.campaign_code}</div></td>
                                <td>
                                  <div>{camp.city}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatDate(camp.start_date)} → {formatDate(camp.end_date)}</div>
                                </td>
                                <td><strong>{cRunning}</strong> / {cVehicles.length}</td>
                                <td>{cDays.toFixed(0)} days</td>
                                <td>{cKm.toFixed(1)} km</td>
                                <td><ApprovalBadge status={camp.status} /></td>
                                <td>
                                  <button type="button" className="btn btn-sm btn-primary" onClick={() => triggerDownload(`/api/client/campaigns/${camp.id}/report`)}>
                                    Export CSV
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Zone Coverage + Billing Exports */}
                <div className="grid-2">
                  <div className="card">
                    <h3 className="card-title">{lang === 'hi' ? 'शहर और ज़ोन कवरेज' : 'City & Zone Coverage'}</h3>
                    {zoneRows.length === 0 ? (
                      <div className="empty-state">{lang === 'hi' ? 'अभी कोई ज़ोन डेटा उपलब्ध नहीं है।' : 'No active zone deployment data yet.'}</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {zoneRows.map((z) => {
                          const pct = allVehicles.length > 0 ? Math.round((z.total / allVehicles.length) * 100) : 0;
                          return (
                            <div key={z.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                                <strong>{z.label}</strong>
                                <span style={{ color: 'var(--text-muted)' }}>{z.running} running / {z.total} total ({pct}%)</span>
                              </div>
                              <div style={{ height: 7, borderRadius: 999, background: 'var(--light-mauve)', overflow: 'hidden' }}>
                                <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: 'linear-gradient(90deg, var(--primary-mauve), var(--accent-coral))' }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <h3 className="card-title" style={{ margin: 0 }}>{lang === 'hi' ? 'बिलिंग और क्रेडिट सारांश' : 'Billing & Invoice Reports'}</h3>
                      <span className="badge badge-purple">{Number(creditData.credit_balance || 0).toLocaleString('en-IN')} Credits</span>
                    </div>
                    {invoiceList.length === 0 ? (
                      <div className="empty-state">{lang === 'hi' ? 'अभी कोई इनवॉइस नहीं बना है।' : 'No invoices generated yet.'}</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {invoiceList.slice(0, 4).map((inv) => (
                          <div key={inv.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-muted)' }}>
                            <div style={{ fontSize: 12 }}>
                              <strong>{inv.invoice_number}</strong> · {formatCurrency(inv.total_amount)}
                              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                Paid: {formatCurrency(inv.paid_amount)} · Due: {formatDate(inv.due_date)}
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <ApprovalBadge status={inv.status} />
                              <button type="button" className="btn btn-sm" onClick={() => triggerDownload(`/api/client/invoices/${inv.id}/download`)}>
                                Download
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 'home' && !summary && !error && <ClientHomeSkeleton />}

          {tab === 'home' && summary && (
            <div key="client-home" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="dash-welcome-bar">
                <div>
                  <div style={{ fontSize: 'clamp(16px, 4vw, 19px)', fontWeight: 800, color: '#ffffff' }}>
                    {ct.welcomePrefix} {client?.brand_name || client?.company_name || 'Advertiser'}
                  </div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.84)', marginTop: 3 }}>
                    {[
                      client?.company_name,
                      client?.client_code,
                      client?.business_category,
                      client?.mobile || client?.email
                    ].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <div className="client-welcome-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-sm" style={{ background: '#ffffff', color: '#542B4B', borderColor: '#ffffff' }} onClick={() => selectClientTab('book')}>+ {ct.tabs.bookFull}</button>
                  <button type="button" className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.16)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.32)' }} onClick={() => selectClientTab('map')}>{ct.btnLiveMap}</button>
                </div>
              </div>

              <div className="grid-4 client-kpi-grid">
                <div className="stat-card">
                  <div className="stat-card-head">
                    <div className="stat-label">{ct.kpis.activeCampaigns}</div>
                    <span className="stat-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11l18-5v12L3 14v-3z" /></svg>
                    </span>
                  </div>
                  <div className="stat-value">{summary.active_campaigns}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-head">
                    <div className="stat-label">{ct.kpis.assignedVehicles}</div>
                    <span className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info-text)' }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13" rx="2" /><path d="M16 8h4l3 3v5h-7V8z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></svg>
                    </span>
                  </div>
                  <div className="stat-value">{summary.assigned_vehicles}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-head">
                    <div className="stat-label">{ct.kpis.runningVsStopped}</div>
                    <span className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
                    </span>
                  </div>
                  <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.running_ads}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-head">
                    <div className="stat-label">{ct.kpis.billingBalance}</div>
                    <span className="stat-icon" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></svg>
                    </span>
                  </div>
                  <div className="stat-value">{formatCurrency(summary.outstanding_balance)}</div>
                </div>
              </div>

              <div className="dash-asymmetric-grid">
                <div className="card client-overview-card">
                  <div className="client-overview-head">
                    <h3 className="card-title" style={{ margin: 0 }}>{ct.overview.campaignsTitle}</h3>
                    {homeData.campaigns.length > 4 && (
                      <button type="button" className="client-viewall-btn" onClick={() => selectClientTab('campaigns')}>
                        {ct.overview.viewAll}
                      </button>
                    )}
                  </div>
                  {homeData.campaigns.length === 0 ? (
                    <div className="empty-state">{ct.overview.noCampaigns}</div>
                  ) : (
                    <div className="client-overview-list">
                      {homeData.campaigns.slice(0, 4).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="client-overview-list-item"
                          onClick={() => openCampaignDetailPage(c, 'home')}
                        >
                          <div style={{ minWidth: 0, textAlign: 'left' }}>
                            <div className="client-ov-item-title">{c.name}</div>
                            <div className="client-ov-item-sub">{c.city} · {c.running_ads}/{c.assigned_vehicles} {ct.overview.colVehicles}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <ApprovalBadge status={c.status} />
                            <span className="client-ov-chevron">›</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card client-overview-card">
                  <div className="client-overview-head">
                    <h3 className="card-title" style={{ margin: 0 }}>{ct.overview.recentTitle}</h3>
                    {homeData.recent_activity.length > 4 && (
                      <button type="button" className="client-viewall-btn" onClick={() => selectClientTab('activity-list')}>
                        {ct.overview.viewAll}
                      </button>
                    )}
                  </div>
                  {homeData.recent_activity.length === 0 ? (
                    <div className="empty-state">{ct.overview.noActivity}</div>
                  ) : (
                    <div className="client-overview-list">
                      {homeData.recent_activity.slice(0, 4).map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          className="client-overview-list-item"
                          onClick={() => openActivityDetailPage(act)}
                        >
                          <div style={{ minWidth: 0, textAlign: 'left' }}>
                            <div className="client-ov-item-title">{act.masked_identifier}</div>
                            <div className="client-ov-item-sub">
                              {act.old_status || 'NEW'} → <strong style={{ color: 'var(--accent-coral)' }}>{act.new_status}</strong>
                            </div>
                          </div>
                          <span className="client-ov-chevron">›</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {broadcastsData.length > 0 && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>Booked Campaigns & Live Fleet Status ({broadcastsData.length})</h3>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Live updates from Super Admin booking to E-Rickshaw installation & running ads</div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={loadClientWorkspace}>🔄 Refresh</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {broadcastsData.slice(0, 5).map((b) => {
                      const sent = ['BROADCASTED', 'FILLED', 'SCHEDULED'].includes(b.status);
                      const bookedVehicles = b.accepted_count > 0;
                      const scheduled = b.status === 'SCHEDULED';
                      const runningCount = Number(summary?.running_ads || 0);
                      return (
                        <div key={b.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12, background: '#FFFDFC' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <div>
                              <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{b.campaign_title}</strong>
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                                {b.broadcast_code} · 📍 {b.city} · 🛺 {b.vehicles_needed} E-Rickshaws × {b.duration_days} Days · <strong>{b.total_paid_credits} Credits</strong>
                              </div>
                            </div>
                            <span className={`badge ${scheduled ? 'badge-green' : (b.accepted_count >= b.vehicles_needed ? 'badge-purple' : (sent ? 'badge-blue' : 'badge-amber'))}`}>
                              {b.status === 'PENDING_BROADCAST'
                                ? 'Booked (Sent to Super Admin)'
                                : b.accepted_count >= b.vehicles_needed
                                  ? `🎉 All ${b.vehicles_needed} E-Rickshaws Booked · Ad Starting Soon!`
                                  : b.status === 'BROADCASTED'
                                    ? `Partners Notified (${b.accepted_count}/${b.vehicles_needed})`
                                    : 'Installation Scheduled'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, fontSize: 11 }}>
                            <span className="badge badge-green">1. Booked & Paid</span>
                            <span className={`badge ${sent ? 'badge-green' : 'badge-gray'}`}>2. Sent to Partners</span>
                            <span className={`badge ${bookedVehicles ? 'badge-green' : 'badge-gray'}`}>
                              3. E-Rickshaws Booked ({b.accepted_count}/{b.vehicles_needed})
                            </span>
                            <span className={`badge ${runningCount > 0 ? 'badge-green' : (scheduled ? 'badge-blue' : 'badge-gray')}`}>
                              4. {runningCount > 0 ? `Ad Running Live (${runningCount})` : (scheduled ? 'Install Scheduled' : 'Awaiting Ad Start')}
                            </span>
                          </div>
                          {b.accepted_vehicles?.length > 0 && (
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
                              <strong>Booked Vehicles:</strong>{' '}
                              {b.accepted_vehicles.map((v) => v.registration_number || v.vehicle_code || v.partner_name).join(', ')}
                            </div>
                          )}
                          {b.install_date_time && (
                            <div style={{ fontSize: 11.5, color: 'var(--primary-mauve)', marginTop: 4, fontWeight: 600 }}>
                              📅 Banner Install: {b.install_date_time} · 📍 {b.install_location}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'campaign-detail' && selectedOverviewCampaign && (() => {
            const fullCamp = campaignsData.find((c) => String(c.id) === String(selectedOverviewCampaign.id));
            const campVehicles = fullCamp?.vehicles || selectedOverviewCampaign.vehicles || [];
            const runningCount = selectedOverviewCampaign.running_ads ?? campVehicles.filter((v) => v.status === 'ACTIVE').length;
            const totalCount = selectedOverviewCampaign.assigned_vehicles ?? campVehicles.length;
            return (
              <div key="client-campaign-detail" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                    <button type="button" className="btn btn-sm" onClick={() => selectClientTab(detailBackTab === 'campaigns' ? 'campaigns' : 'home')}>
                      {detailBackTab === 'campaigns' ? ct.overview.backBtn : ct.overview.backToOverview}
                    </button>
                    <button type="button" className="btn btn-sm btn-mauve" onClick={() => triggerDownload(`/api/client/campaigns/${selectedOverviewCampaign.id}/report`)}>
                      {ct.overview.downloadCsv}
                    </button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-coral)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {ct.overview.campaignDetailTitle}
                      </div>
                      <h2 style={{ margin: '2px 0 4px', fontSize: 20, color: 'var(--text-strong)' }}>{selectedOverviewCampaign.name}</h2>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {selectedOverviewCampaign.campaign_code} · {selectedOverviewCampaign.city}
                      </div>
                    </div>
                    <ApprovalBadge status={selectedOverviewCampaign.status} />
                  </div>

                  <div className="mini-stat-grid" style={{ marginTop: 14 }}>
                    <div className="mini-stat-tile">
                      <div className="stat-label">{ct.overview.durationLabel}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
                        {formatDate(selectedOverviewCampaign.start_date)} → {formatDate(selectedOverviewCampaign.end_date)}
                      </div>
                    </div>
                    <div className="mini-stat-tile">
                      <div className="stat-label">{ct.overview.colVehicles}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
                        {runningCount} / {totalCount}
                      </div>
                    </div>
                    <div className="mini-stat-tile">
                      <div className="stat-label">{ct.overview.targetAreasLabel}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
                        {selectedOverviewCampaign.target_areas || selectedOverviewCampaign.city}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title">{ct.tabs.campaignsFull} ({campVehicles.length})</h3>
                  {campVehicles.length === 0 ? (
                    <div className="empty-state">{ct.overview.noCampaigns}</div>
                  ) : (
                    <div className="client-overview-list">
                      {campVehicles.map((v) => (
                        <div key={v.assignment_id} className="client-mobile-camp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--text-strong)' }}>{v.masked_identifier}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                              {v.operating_zone || v.city} · {v.active_days} days · {v.physical_verified ? 'Verified' : 'Pending'}
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <AssignmentStatusBadge status={v.status} />
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              onClick={() => openVehicleDetailPage(v.assignment_id, 'campaigns')}
                            >
                              {ct.overview.inspectVehicleBtn}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {tab === 'activity-detail' && selectedOverviewActivity && (() => {
            const matchedVehicle = selectedOverviewActivity.assignment_id
              ? { assignment_id: selectedOverviewActivity.assignment_id }
              : campaignScopedVehicles.find((v) => v.masked_identifier === selectedOverviewActivity.masked_identifier);
            return (
              <div key="client-activity-detail" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="card">
                  <div style={{ marginBottom: 12 }}>
                    <button type="button" className="btn btn-sm" onClick={() => selectClientTab('home')}>
                      {ct.overview.backToOverview}
                    </button>
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent-coral)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {ct.overview.activityDetailTitle}
                  </div>
                  <h2 style={{ margin: '4px 0 6px', fontSize: 20, color: 'var(--text-strong)' }}>
                    {selectedOverviewActivity.masked_identifier}
                  </h2>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                    {selectedOverviewActivity.campaign_name || ct.tabs.campaignsFull}
                  </div>

                  <div className="mini-stat-grid">
                    <div className="mini-stat-tile">
                      <div className="stat-label">{ct.overview.colStatus}</div>
                      <div style={{ fontSize: 13.5, fontWeight: 800, marginTop: 4 }}>
                        {selectedOverviewActivity.old_status || 'NEW'} → <span style={{ color: 'var(--accent-coral)' }}>{selectedOverviewActivity.new_status}</span>
                      </div>
                    </div>
                    <div className="mini-stat-tile">
                      <div className="stat-label">{ct.overview.timeLabel}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>
                        {formatDateTime(selectedOverviewActivity.changed_at)}
                      </div>
                    </div>
                    <div className="mini-stat-tile">
                      <div className="stat-label">{ct.overview.reasonLabel}</div>
                      <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
                        {selectedOverviewActivity.reason || 'Status updated'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                    {matchedVehicle?.assignment_id && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          setTab('campaigns');
                          openVehicleDetail(matchedVehicle.assignment_id);
                        }}
                      >
                        {ct.overview.inspectVehicleBtn}
                      </button>
                    )}
                    <button type="button" className="btn btn-sm btn-mauve" onClick={() => selectClientTab('map')}>
                      {ct.btnLiveMap}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 'activity-list' && homeData && (
            <div key="client-activity-list" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>{ct.overview.allActivityTitle} ({homeData.recent_activity.length})</h3>
                  <button type="button" className="btn btn-sm" onClick={() => selectClientTab('home')}>
                    {ct.overview.backToOverview}
                  </button>
                </div>
                {homeData.recent_activity.length === 0 ? (
                  <div className="empty-state">{ct.overview.noActivity}</div>
                ) : (
                  <div className="client-overview-list">
                    {homeData.recent_activity.map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        className="client-overview-list-item"
                        onClick={() => openActivityDetailPage(act)}
                      >
                        <div style={{ minWidth: 0, textAlign: 'left' }}>
                          <div className="client-ov-item-title">{act.masked_identifier} · {act.campaign_name}</div>
                          <div className="client-ov-item-sub">
                            {act.old_status || 'NEW'} → <strong style={{ color: 'var(--accent-coral)' }}>{act.new_status}</strong> · {formatDateTime(act.changed_at)}
                          </div>
                        </div>
                        <span className="client-ov-chevron">›</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'map' && (
            <div key="client-map" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="grid-4 client-kpi-grid">
                <div className="stat-card">
                  <div className="stat-label">{ct.map.vehiclesOnAds}</div>
                  <div className="stat-value">{allAssignedMapVehicles.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{ct.map.liveGpsCity}</div>
                  <div className="stat-value" style={{ color: 'var(--success)' }}>
                    {allAssignedMapVehicles.filter((v) => v.gps_freshness?.status === 'ONLINE').length} {ct.map.liveSuffix}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{ct.map.staleGps}</div>
                  <div className="stat-value" style={{ color: 'var(--warning-text)' }}>
                    {allAssignedMapVehicles.filter((v) => v.gps_freshness?.status === 'STALE').length} {ct.map.staleSuffix}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{ct.map.gpsOff}</div>
                  <div className="stat-value" style={{ color: 'var(--text-muted)' }}>
                    {allAssignedMapVehicles.filter((v) => !v.gps_freshness || v.gps_freshness.status === 'UNAVAILABLE').length} {ct.map.offSuffix}
                  </div>
                </div>
              </div>

              <div className="card client-filter-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <select className="select" style={{ width: 'auto' }} value={mapCityFilter} onChange={(e) => { setMapCityFilter(e.target.value); setSelectedMapVehicle(null); }}>
                    <option value="">All Cities ({campaignScopedVehicles.length})</option>
                    {mapCityOptions.map((cOpt) => (
                      <option key={cOpt.label} value={cOpt.label}>{cOpt.label} ({cOpt.count})</option>
                    ))}
                  </select>
                  <select className="select" style={{ width: 'auto' }} value={mapCampaignFilter} onChange={(e) => { setMapCampaignFilter(e.target.value); setSelectedMapVehicle(null); }}>
                    <option value="">All Campaigns ({campaignsData.length})</option>
                    {campaignsData.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.vehicles?.length || 0} vehicles)</option>
                    ))}
                  </select>
                  <select className="select" style={{ width: 'auto' }} value={mapStatusFilter} onChange={(e) => setMapStatusFilter(e.target.value)}>
                    <option value="ALL">All Vehicles ({allAssignedMapVehicles.length})</option>
                    <option value="ACTIVE">Running Ads Only</option>
                    <option value="LIVE_GPS">Live GPS Only</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={showMapRoute} onChange={(e) => { setShowMapRoute(e.target.checked); if (!e.target.checked) setSelectedMapRoute(null); }} />
                    {ct.map.showSavedPath}
                  </label>
                  <select className="select" style={{ width: 'auto' }} value={autoRefreshSeconds} onChange={(e) => setAutoRefreshSeconds(Number(e.target.value))}>
                    <option value="0">Auto-refresh: Off</option>
                    <option value="2">Live: Every 2s</option>
                    <option value="5">Live: Every 5s</option>
                    <option value="15">Every 15s</option>
                  </select>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => {
                    loadClientWorkspace();
                    if (selectedMapVehicle && showMapRoute) {
                      apiRequest('CLIENT', `/api/client/vehicles/${selectedMapVehicle.assignment_id}`)
                        .then((res) => setSelectedMapRoute(res))
                        .catch(() => { /* ignore */ });
                    }
                  }}>{ct.map.refreshMap}</button>
                </div>
              </div>

              <div className="client-map-split">
                <div className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                    <h3 className="card-title" style={{ margin: 0 }}>{ct.map.cityMapHeading} ({filteredMapVehicles.length})</h3>
                    <span className="client-mobile-hide" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ct.map.pinHint}</span>
                  </div>
                  <RouteMap
                    vehicles={filteredMapVehicles}
                    routePoints={showMapRoute && selectedMapRoute ? selectedMapRoute.route_points : []}
                    gaps={showMapRoute && selectedMapRoute ? selectedMapRoute.tracking_gaps : []}
                    gpsDetailLevel={client?.gps_detail_level || 'PRECISE'}
                    cityHint={mapCityFilter}
                    height={390}
                    selectedVehicleId={selectedMapVehicle?.id}
                    onSelectVehicle={(v) => { setSelectedMapRoute(null); setSelectedMapVehicle(v); }}
                  />
                  {selectedMapVehicle && (
                    <div style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 10,
                      background: 'var(--surface-muted)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10
                    }}>
                      <div style={{ fontSize: 12 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedMapVehicle.masked_identifier}</div>
                        <div style={{ color: 'var(--text-muted)' }}>
                          {selectedMapVehicle.operating_zone || selectedMapVehicle.city} · {selectedMapVehicle.active_campaign_name} ·{' '}
                          <strong style={{ color: 'var(--primary-mauve)' }}>{Number(selectedMapVehicle.today_distance_km || 0).toFixed(2)} km today</strong>
                        </div>
                      </div>
                      <div className="client-date-bar" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <AssignmentStatusBadge status={selectedMapVehicle.ad_status} />
                        <GpsFreshnessBadge freshness={selectedMapVehicle.gps_freshness} />
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => openVehicleDetailPage(selectedMapVehicle.assignment_id, 'map')}
                        >
                          {ct.overview.inspectVehicleBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="card client-overview-card">
                  <div className="client-overview-head">
                    <h4 className="card-title" style={{ margin: 0 }}>{ct.map.assignedVehicles} ({filteredMapVehicles.length})</h4>
                    {filteredMapVehicles.length > 4 && (
                      <button type="button" className="client-viewall-btn" onClick={() => setTab('map-vehicles')}>
                        {ct.overview.viewAll}
                      </button>
                    )}
                  </div>
                  {filteredMapVehicles.length === 0 ? (
                    <div className="empty-state">No vehicles match the selected filter.</div>
                  ) : (
                    <div className="client-overview-list">
                      {filteredMapVehicles.slice(0, 4).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          className="client-overview-list-item"
                          onClick={() => openVehicleDetailPage(v.assignment_id, 'map')}
                        >
                          <div style={{ minWidth: 0, textAlign: 'left' }}>
                            <div className="client-ov-item-title">{v.masked_identifier}</div>
                            <div className="client-ov-item-sub">{v.operating_zone || v.city}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <GpsFreshnessBadge freshness={v.gps_freshness} />
                            <span className="client-ov-chevron">›</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {broadcastsData.length > 0 && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>Booked Campaigns & Live Fleet Status ({broadcastsData.length})</h3>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Live updates from Super Admin booking to E-Rickshaw installation & running ads</div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={loadClientWorkspace}>🔄 Refresh</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {broadcastsData.slice(0, 5).map((b) => {
                      const sent = ['BROADCASTED', 'FILLED', 'SCHEDULED'].includes(b.status);
                      const bookedVehicles = b.accepted_count > 0;
                      const scheduled = b.status === 'SCHEDULED';
                      const runningCount = Number(summary?.running_ads || 0);
                      return (
                        <div key={b.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12, background: '#FFFDFC' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <div>
                              <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{b.campaign_title}</strong>
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                                {b.broadcast_code} · 📍 {b.city} · 🛺 {b.vehicles_needed} E-Rickshaws × {b.duration_days} Days · <strong>{b.total_paid_credits} Credits</strong>
                              </div>
                            </div>
                            <span className={`badge ${scheduled ? 'badge-green' : (b.accepted_count >= b.vehicles_needed ? 'badge-purple' : (sent ? 'badge-blue' : 'badge-amber'))}`}>
                              {b.status === 'PENDING_BROADCAST'
                                ? 'Booked (Sent to Super Admin)'
                                : b.accepted_count >= b.vehicles_needed
                                  ? `🎉 All ${b.vehicles_needed} E-Rickshaws Booked · Ad Starting Soon!`
                                  : b.status === 'BROADCASTED'
                                    ? `Partners Notified (${b.accepted_count}/${b.vehicles_needed})`
                                    : 'Installation Scheduled'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, fontSize: 11 }}>
                            <span className="badge badge-green">1. Booked & Paid</span>
                            <span className={`badge ${sent ? 'badge-green' : 'badge-gray'}`}>2. Sent to Partners</span>
                            <span className={`badge ${bookedVehicles ? 'badge-green' : 'badge-gray'}`}>
                              3. E-Rickshaws Booked ({b.accepted_count}/{b.vehicles_needed})
                            </span>
                            <span className={`badge ${runningCount > 0 ? 'badge-green' : (scheduled ? 'badge-blue' : 'badge-gray')}`}>
                              4. {runningCount > 0 ? `Ad Running Live (${runningCount})` : (scheduled ? 'Install Scheduled' : 'Awaiting Ad Start')}
                            </span>
                          </div>
                          {b.accepted_vehicles?.length > 0 && (
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
                              <strong>Booked Vehicles:</strong>{' '}
                              {b.accepted_vehicles.map((v) => v.registration_number || v.vehicle_code || v.partner_name).join(', ')}
                            </div>
                          )}
                          {b.install_date_time && (
                            <div style={{ fontSize: 11.5, color: 'var(--primary-mauve)', marginTop: 4, fontWeight: 600 }}>
                              📅 Banner Install: {b.install_date_time} · 📍 {b.install_location}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'map-vehicles' && (
            <div key="client-map-vehicles" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                  <h3 className="card-title" style={{ margin: 0 }}>{ct.overview.allMapVehiclesTitle} ({filteredMapVehicles.length})</h3>
                  <button type="button" className="btn btn-sm" onClick={() => selectClientTab('map')}>
                    {ct.overview.backBtn}
                  </button>
                </div>
                <div className="client-overview-list">
                  {filteredMapVehicles.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className="client-overview-list-item"
                      onClick={() => openVehicleDetailPage(v.assignment_id, 'map')}
                    >
                      <div style={{ minWidth: 0, textAlign: 'left' }}>
                        <div className="client-ov-item-title">{v.registration_number || v.masked_identifier} · {v.active_campaign_name}</div>
                        <div className="client-ov-item-sub">{v.operating_zone || v.city} · {formatDateTime(v.last_gps_at)}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <GpsFreshnessBadge freshness={v.gps_freshness} />
                        <span className="client-ov-chevron">›</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'campaigns' && !selectedVehicle && (
            <div key="client-campaigns" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card client-filter-card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  className="input"
                  style={{ maxWidth: 260 }}
                  placeholder="Search vehicle ID, zone..."
                  value={searchFilter.search}
                  onChange={(e) => setSearchFilter({ ...searchFilter, search: e.target.value })}
                />
                <input
                  className="input"
                  style={{ maxWidth: 160 }}
                  placeholder="Filter area..."
                  value={searchFilter.area}
                  onChange={(e) => setSearchFilter({ ...searchFilter, area: e.target.value })}
                />
                <select className="select" style={{ width: 'auto' }} value={searchFilter.status} onChange={(e) => setSearchFilter({ ...searchFilter, status: e.target.value })}>
                  <option value="">All Campaign Status</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>

              {broadcastsData.length > 0 && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <h3 className="card-title" style={{ margin: 0 }}>Booked Campaign Requests ({broadcastsData.length})</h3>
                    <button type="button" className="btn btn-sm" onClick={loadClientWorkspace}>🔄 Refresh</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {broadcastsData.map((b) => (
                      <div key={b.id} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <div>
                          <strong style={{ fontSize: 13 }}>{b.campaign_title}</strong>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {b.broadcast_code} · {b.city} · {b.accepted_count}/{b.vehicles_needed} E-Rickshaws Booked · {b.duration_days} Days · {b.total_paid_credits} Credits
                          </div>
                          {b.install_date_time && (
                            <div style={{ fontSize: 11.5, color: 'var(--primary-mauve)', marginTop: 2 }}>
                              📅 Install: {b.install_date_time} @ {b.install_location}
                            </div>
                          )}
                        </div>
                        <span className={`badge ${b.status === 'SCHEDULED' ? 'badge-green' : (b.status === 'PENDING_BROADCAST' ? 'badge-amber' : 'badge-blue')}`}>
                          {b.status === 'PENDING_BROADCAST'
                            ? 'Booked · Pending Super Admin'
                            : b.status === 'BROADCASTED'
                              ? `Booking Open (${b.accepted_count}/${b.vehicles_needed})`
                              : b.status === 'FILLED'
                                ? 'Vehicles Booked'
                                : 'Install Scheduled'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {campaignsData.map((camp) => (
                <div key={camp.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>{camp.name} ({camp.campaign_code})</h3>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {camp.city} · {camp.target_areas} · {formatDate(camp.start_date)} to {formatDate(camp.end_date)} ·{' '}
                        <strong>Showing all {camp.vehicles.length} assigned vehicles</strong>
                      </div>
                    </div>
                    <div className="client-date-bar" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <ApprovalBadge status={camp.status} />
                      <button type="button" className="btn btn-sm" onClick={() => triggerDownload(`/api/client/campaigns/${camp.id}/report`)}>Export CSV</button>
                    </div>
                  </div>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Vehicle Identifier</th>
                          <th>Zone</th>
                          <th>Ad Status</th>
                          <th>Ad Dates</th>
                          <th>Active Days</th>
                          <th>GPS Freshness & Last Update</th>
                          <th>Inspect</th>
                        </tr>
                      </thead>
                      <tbody>
                        {camp.vehicles.map((v, idx) => (
                          <tr key={v.assignment_id}>
                            <td>{idx + 1}</td>
                            <td>
                              <strong>{v.registration_number || v.vehicle_code || v.masked_identifier}</strong>
                              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{v.creative_title}</div>
                            </td>
                            <td>{v.operating_zone || v.city}</td>
                            <td><AssignmentStatusBadge status={v.status} /></td>
                            <td style={{ fontSize: 12 }}>{formatDate(v.start_at)} → {formatDate(v.actual_end_at || v.planned_end_at)}</td>
                            <td><strong>{v.active_days}</strong> days</td>
                            <td>
                              <GpsFreshnessBadge freshness={v.gps_freshness} />
                              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{formatDateTime(v.last_gps_at)}</div>
                            </td>
                            <td>
                              <button type="button" className="btn btn-sm btn-primary" onClick={() => openVehicleDetailPage(v.assignment_id, 'campaigns')}>
                                Route & Timeline
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'campaigns' && selectedVehicle && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card client-filter-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ marginBottom: 6 }}
                    onClick={() => {
                      setSelectedVehicle(null);
                      if (detailBackTab === 'map') setTab('map');
                    }}
                  >
                    {ct.overview.backBtn}
                  </button>
                  <h3 className="card-title" style={{ margin: 0 }}>
                    {selectedVehicle.vehicle_assignment.masked_identifier} · {selectedVehicle.vehicle_assignment.campaign_name}
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Active Days: <strong>{selectedVehicle.vehicle_assignment.active_days}</strong> ·{' '}
                    Permitted Route Window: {formatDate(selectedVehicle.gps_policy.permitted_from)} → {formatDate(selectedVehicle.gps_policy.permitted_to)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <AssignmentStatusBadge status={selectedVehicle.vehicle_assignment.status} />
                  <GpsFreshnessBadge freshness={selectedVehicle.vehicle_assignment.gps_freshness} />
                </div>
              </div>

              <div className="alert-banner alert-info" style={{ margin: 0 }}>
                <strong>Privacy & Verification Notice:</strong> {selectedVehicle.gps_policy.privacy_notice} (GPS Detail Level: <strong>{selectedVehicle.gps_policy.detail_level}</strong>)
              </div>

              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <h4 className="card-title" style={{ margin: 0 }}>Permitted Route History ({selectedVehicle.route_points.length} points)</h4>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      Today Travelled: <strong style={{ color: 'var(--primary-mauve)' }}>{Number(selectedVehicle.vehicle_assignment.today_distance_km || 0).toFixed(2)} km</strong>
                      {' · '}Selected Route Distance: <strong style={{ color: 'var(--accent-coral)' }}>{Number(selectedVehicle.vehicle_assignment.route_distance_km || 0).toFixed(2)} km</strong>
                    </div>
                  </div>
                  <div className="client-date-bar" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input type="date" className="input" style={{ width: 'auto' }} value={dateFilter.start_date} onChange={(e) => setDateFilter({ ...dateFilter, start_date: e.target.value })} />
                    <input type="date" className="input" style={{ width: 'auto' }} value={dateFilter.end_date} onChange={(e) => setDateFilter({ ...dateFilter, end_date: e.target.value })} />
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => openVehicleDetail(selectedVehicle.vehicle_assignment.assignment_id, dateFilter)}>Filter Dates</button>
                  </div>
                </div>
                <RouteMap
                  vehicles={selectedVehicle.vehicle_assignment.latest_location ? [{
                    id: selectedVehicle.vehicle_assignment.vehicle_id,
                    vehicle_code: selectedVehicle.vehicle_assignment.vehicle_code,
                    operating_zone: selectedVehicle.vehicle_assignment.operating_zone,
                    last_gps_lat: selectedVehicle.vehicle_assignment.latest_location.latitude,
                    last_gps_lng: selectedVehicle.vehicle_assignment.latest_location.longitude,
                    last_gps_at: selectedVehicle.vehicle_assignment.gps_freshness?.last_gps_at,
                    gps_freshness: selectedVehicle.vehicle_assignment.gps_freshness
                  }] : []}
                  routePoints={selectedVehicle.route_points}
                  gaps={selectedVehicle.tracking_gaps}
                  routeDistanceKm={selectedVehicle.vehicle_assignment.route_distance_km}
                  gpsDetailLevel={selectedVehicle.gps_policy.detail_level}
                  height={360}
                />
              </div>

              <div className="dash-asymmetric-grid">
                <div className="card">
                  <h4 className="card-title">Assignment Status Timeline</h4>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>Status Change</th><th>Reason</th><th>Timestamp</th></tr></thead>
                      <tbody>
                        {selectedVehicle.timeline.map((t) => (
                          <tr key={t.id}>
                            <td>{t.old_status || 'NEW'} → <strong>{t.new_status}</strong></td>
                            <td>{t.reason}</td>
                            <td style={{ fontSize: 12 }}>{formatDateTime(t.changed_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="card">
                  <h4 className="card-title">Stepney Cover Installation Evidence</h4>
                  {selectedVehicle.verifications.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Installation photo evidence pending.</div>
                  ) : (
                    selectedVehicle.verifications.map((ver) => (
                      <div key={ver.id} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                        {ver.photo_url && <img src={apiUrl(ver.photo_url)} alt="" style={{ width: 72, height: 72, borderRadius: 10, objectFit: 'cover' }} />}
                        <div style={{ fontSize: 12 }}>
                          <strong>{ver.verification_type}</strong> · {formatDateTime(ver.verified_at)}
                          <div>{ver.notes}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {broadcastsData.length > 0 && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <div>
                      <h3 className="card-title" style={{ margin: 0 }}>Booked Campaigns & Live Fleet Status ({broadcastsData.length})</h3>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Live updates from Super Admin booking to E-Rickshaw installation & running ads</div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={loadClientWorkspace}>🔄 Refresh</button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {broadcastsData.slice(0, 5).map((b) => {
                      const sent = ['BROADCASTED', 'FILLED', 'SCHEDULED'].includes(b.status);
                      const bookedVehicles = b.accepted_count > 0;
                      const scheduled = b.status === 'SCHEDULED';
                      const runningCount = Number(summary?.running_ads || 0);
                      return (
                        <div key={b.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12, background: '#FFFDFC' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <div>
                              <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{b.campaign_title}</strong>
                              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                                {b.broadcast_code} · 📍 {b.city} · 🛺 {b.vehicles_needed} E-Rickshaws × {b.duration_days} Days · <strong>{b.total_paid_credits} Credits</strong>
                              </div>
                            </div>
                            <span className={`badge ${scheduled ? 'badge-green' : (b.accepted_count >= b.vehicles_needed ? 'badge-purple' : (sent ? 'badge-blue' : 'badge-amber'))}`}>
                              {b.status === 'PENDING_BROADCAST'
                                ? 'Booked (Sent to Super Admin)'
                                : b.accepted_count >= b.vehicles_needed
                                  ? `🎉 All ${b.vehicles_needed} E-Rickshaws Booked · Ad Starting Soon!`
                                  : b.status === 'BROADCASTED'
                                    ? `Partners Notified (${b.accepted_count}/${b.vehicles_needed})`
                                    : 'Installation Scheduled'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, fontSize: 11 }}>
                            <span className="badge badge-green">1. Booked & Paid</span>
                            <span className={`badge ${sent ? 'badge-green' : 'badge-gray'}`}>2. Sent to Partners</span>
                            <span className={`badge ${bookedVehicles ? 'badge-green' : 'badge-gray'}`}>
                              3. E-Rickshaws Booked ({b.accepted_count}/{b.vehicles_needed})
                            </span>
                            <span className={`badge ${runningCount > 0 ? 'badge-green' : (scheduled ? 'badge-blue' : 'badge-gray')}`}>
                              4. {runningCount > 0 ? `Ad Running Live (${runningCount})` : (scheduled ? 'Install Scheduled' : 'Awaiting Ad Start')}
                            </span>
                          </div>
                          {b.accepted_vehicles?.length > 0 && (
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 8 }}>
                              <strong>Booked Vehicles:</strong>{' '}
                              {b.accepted_vehicles.map((v) => v.registration_number || v.vehicle_code || v.partner_name).join(', ')}
                            </div>
                          )}
                          {b.install_date_time && (
                            <div style={{ fontSize: 11.5, color: 'var(--primary-mauve)', marginTop: 4, fontWeight: 600 }}>
                              📅 Banner Install: {b.install_date_time} · 📍 {b.install_location}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'billing' && billingData && (
            <div key="client-billing" className="client-tab-pane" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="alert-banner alert-info client-mobile-hide" style={{ margin: 0 }}>
                {ct.billing.readOnlyNotice}
              </div>
              <div className="card">
                <h3 className="card-title">{ct.billing.invoicesTitle}</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Invoice #</th><th>Campaign</th><th>Subtotal</th><th>GST</th><th>Total</th><th>Paid</th><th>Outstanding</th><th>Status</th><th>Download</th></tr></thead>
                    <tbody>
                      {billingData.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td><strong>{inv.invoice_number}</strong></td>
                          <td>{inv.campaign_name}</td>
                          <td>{formatCurrency(inv.subtotal_amount)}</td>
                          <td>{formatCurrency(inv.tax_amount)} ({inv.tax_percent}%)</td>
                          <td><strong>{formatCurrency(inv.total_amount)}</strong></td>
                          <td>{formatCurrency(inv.paid_amount)}</td>
                          <td><strong>{formatCurrency(inv.outstanding_balance)}</strong></td>
                          <td><ApprovalBadge status={inv.status} /></td>
                          <td>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {inv.status !== 'PAID' && inv.status !== 'VOID' && Number(inv.outstanding_balance || 0) > 0 && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-primary"
                                  disabled={creditBusy}
                                  onClick={() => handlePayInvoiceCashfree(inv)}
                                >
                                  💳 Pay Now
                                </button>
                              )}
                              <button type="button" className="btn btn-sm" onClick={() => triggerDownload(`/api/client/invoices/${inv.id}/download`)}>Download Invoice</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <h3 className="card-title">{ct.billing.receiptsTitle}</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Receipt #</th><th>Invoice #</th><th>Amount</th><th>Method</th><th>Transaction Ref</th><th>Received At</th></tr></thead>
                    <tbody>
                      {billingData.receipts.map((r) => (
                        <tr key={r.id}>
                          <td><strong>{r.receipt_number}</strong></td><td>{r.invoice_number}</td><td>{formatCurrency(r.amount)}</td>
                          <td>{r.payment_method}</td><td>{r.transaction_reference}</td><td>{formatDateTime(r.received_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'requests' && (
            <div key="client-requests" className="grid-2 client-tab-pane">
              <div className="card">
                <h3 className="card-title">{ct.requests.submitTitle}</h3>
                <form onSubmit={submitClientRequest}>
                  <div className="field">
                    <label>{ct.requests.typeLabel}</label>
                    <select className="select" value={reqForm.category} onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })}>
                      <option value="ASSIGNMENT_REQUEST">Request More Vehicles / Assignment</option>
                      <option value="DAMAGED_COVER">Report Cover Issue</option>
                      <option value="PAYMENT_QUERY">Billing / Invoice Query</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="field"><label>{ct.requests.subjectLabel}</label><input className="input" required value={reqForm.subject} onChange={(e) => setReqForm({ ...reqForm, subject: e.target.value })} /></div>
                  <div className="field"><label>{ct.requests.detailsLabel}</label><textarea className="textarea" rows={3} value={reqForm.description} onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })} /></div>
                  <button type="submit" className="btn btn-primary">{ct.requests.sendBtn}</button>
                </form>
              </div>
              <div className="card">
                <h3 className="card-title">{ct.requests.historyTitle}</h3>
                {tickets.map((t) => (
                  <div key={t.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <strong>{t.ticket_code} · {t.subject}</strong>
                      <ApprovalBadge status={t.status} />
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{t.resolution_notes || t.description}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {tab === 'profile' && (
            <div key="client-profile" className="client-profile-page client-tab-pane">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => selectClientTab('home')}
                  >
                    ← {ct.tabs.home}
                  </button>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-strong)' }}>{ct.profile.title}</h2>
                </div>
              </div>

              <div className="client-profile-page-hero">
                <div className="client-drawer-avatar-wrap" style={{ marginTop: 0, flex: '1 1 280px' }}>
                  <div className="client-drawer-avatar-box" onClick={() => avatarInputRef.current?.click()} title={ct.profile.uploadPicBtn}>
                    {avatarSrc ? (
                      <img src={avatarSrc} alt={user?.name || 'Profile'} className="client-drawer-avatar-img" />
                    ) : (
                      <div className="client-drawer-avatar-fallback">{userInitials}</div>
                    )}
                    <button
                      type="button"
                      className="client-avatar-cam-btn"
                      onClick={(e) => { e.stopPropagation(); avatarInputRef.current?.click(); }}
                      aria-label={ct.profile.uploadPicBtn}
                      disabled={photoUploading}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <circle cx="12" cy="13" r="4" />
                      </svg>
                    </button>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 19, color: '#FFFFFF', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user?.name || client?.brand_name}
                    </div>
                    <div style={{ fontSize: 13, color: '#FCE8E2', marginTop: 3 }}>
                      {client?.brand_name || client?.company_name}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      <span className="client-drawer-role-pill">{user?.client_role || 'OWNER'}</span>
                      <span className="client-drawer-role-pill">{user?.client_code}</span>
                    </div>
                  </div>
                </div>

                <div className="client-drawer-photo-actions" style={{ marginTop: 0, flex: '0 1 320px', minWidth: 240 }}>
                  <button
                    type="button"
                    className="btn btn-sm client-drawer-ghost-btn"
                    disabled={photoUploading}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    📷 {photoUploading ? ct.profile.uploadingPic : ct.profile.uploadPicBtn}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm client-drawer-coral-btn"
                    onClick={() => {
                      if (!editingProfile) {
                        setProfileForm({
                          name: user?.name || '',
                          mobile: user?.mobile || client?.mobile || '',
                          brand_name: client?.brand_name || user?.brand_name || '',
                          contact_person: client?.contact_person || user?.name || ''
                        });
                      }
                      setEditingProfile((prev) => !prev);
                      setProfileFeedback('');
                    }}
                  >
                    ✏️ {editingProfile ? ct.profile.cancelBtn : ct.profile.editBtn}
                  </button>
                </div>
              </div>

              <div className="grid-4 client-kpi-grid">
                <div className="stat-card">
                  <div className="stat-label">{lang === 'hi' ? 'वॉलेट बैलेंस' : 'Wallet Balance'}</div>
                  <div className="stat-value" style={{ color: 'var(--primary-mauve)', marginTop: 4 }}>{formatCurrency(creditData.wallet_amount)}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{lang === 'hi' ? 'एड क्रेडिट्स' : 'Ad Credits'}</div>
                  <div className="stat-value" style={{ color: 'var(--accent-coral)', marginTop: 4 }}>{Number(creditData.credit_balance || 0).toLocaleString('en-IN')}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{ct.tabs.campaigns}</div>
                  <div className="stat-value" style={{ color: 'var(--text-strong)', marginTop: 4 }}>{campaignsData.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">{ct.gpsPolicy}</div>
                  <div className="stat-value" style={{ fontSize: 18, color: 'var(--info-purple)', marginTop: 6 }}>{client?.gps_detail_level || 'PRECISE'}</div>
                </div>
              </div>

              {profileFeedback && (
                <div className="alert-banner alert-success" style={{ margin: 0 }}>
                  {profileFeedback}
                </div>
              )}

              <div className="grid-2 client-profile-page-grid">
                {editingProfile ? (
                  <form className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }} onSubmit={handleSaveProfile}>
                    <div>
                      <h3 className="card-title">{ct.profile.editBtn}</h3>
                      <div className="field">
                        <label>{ct.profile.nameLabel}</label>
                        <input
                          className="input"
                          required
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>{ct.profile.mobileLabel}</label>
                        <input
                          className="input"
                          value={profileForm.mobile}
                          onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>{ct.profile.brandLabel}</label>
                        <input
                          className="input"
                          value={profileForm.brand_name}
                          onChange={(e) => setProfileForm({ ...profileForm, brand_name: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label>{ct.profile.contactLabel}</label>
                        <input
                          className="input"
                          value={profileForm.contact_person}
                          onChange={(e) => setProfileForm({ ...profileForm, contact_person: e.target.value })}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                      <button type="submit" className="btn btn-primary" disabled={profileSaving}>
                        {profileSaving ? ct.profile.savingBtn : ct.profile.saveBtn}
                      </button>
                      <button type="button" className="btn" onClick={() => setEditingProfile(false)}>
                        {ct.profile.cancelBtn}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h3 className="card-title">{ct.profile.title}</h3>
                      <div className="client-profile-info-card" style={{ border: 'none', padding: 0, boxShadow: 'none' }}>
                        <div className="client-profile-info-row">
                          <span>{ct.profile.nameLabel}</span>
                          <strong>{user?.name || '—'}</strong>
                        </div>
                        <div className="client-profile-info-row">
                          <span>{ct.profile.emailLabel}</span>
                          <strong>{user?.email || client?.email || '—'}</strong>
                        </div>
                        <div className="client-profile-info-row">
                          <span>{ct.profile.mobileLabel}</span>
                          <strong>{user?.mobile || client?.mobile || '—'}</strong>
                        </div>
                        <div className="client-profile-info-row">
                          <span>{ct.profile.brandLabel}</span>
                          <strong>{client?.brand_name || '—'}</strong>
                        </div>
                        <div className="client-profile-info-row">
                          <span>{ct.profile.contactLabel}</span>
                          <strong>{client?.contact_person || user?.name || '—'}</strong>
                        </div>
                        <div className="client-profile-info-row">
                          <span>{ct.gpsPolicy}</span>
                          <span className="badge badge-blue">{client?.gps_detail_level || 'PRECISE'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <h3 className="card-title" style={{ marginBottom: 4 }}>{ct.workspaceTitle}</h3>
                    <div className="client-profile-info-row">
                      <span>{ct.languageLabel}</span>
                      <button type="button" className="btn btn-sm lp-lang-btn" onClick={toggleLang}>
                        {ct.langToggleBtn}
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 4 }}>
                      <button type="button" className="btn btn-sm" onClick={() => selectClientTab('book')}>
                        {ct.tabs.bookFull}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => selectClientTab('campaigns')}>
                        {ct.tabs.campaigns}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => selectClientTab('credit')}>
                        {ct.tabs.credit}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => selectClientTab('billing')}>
                        {ct.tabs.billing}
                      </button>
                    </div>
                  </div>
                  <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                    <button type="button" className="btn btn-danger" style={{ width: '100%' }} onClick={handleLogout}>
                      {ct.logout}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Fixed Phone Bottom Navigation Bar */}
      <nav className="client-mobile-bottom-nav" aria-label="Client Mobile Navigation">
        <div
          className="client-mobile-bottom-inner"
          style={{ gridTemplateColumns: `repeat(${mobileNavTabs.length}, minmax(0, 1fr))` }}
        >
          {mobileNavTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`lp-bottom-item ${tab === item.id || (item.id === 'home' && ['campaign-detail', 'activity-detail', 'activity-list'].includes(tab)) || (item.id === 'map' && tab === 'map-vehicles') ? 'active' : ''}`}
              onClick={() => selectClientTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleAvatarChange}
      />
    </div>
  );
}
