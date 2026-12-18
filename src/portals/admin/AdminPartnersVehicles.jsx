import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, formatDateTime, formatRelativeTime, getStoredSession, uploadImageFile } from '../../lib/api';
import { createPortalSocket } from '../../lib/socket';
import { ApprovalBadge, AssignmentStatusBadge, GpsFreshnessBadge } from '../../components/Badges';
import { ActionMenu, AdminConfirmPage, AdminLatestFooter, AdminLoader, AdminSubPageHeader } from '../../components/AdminUi';
import { getVisibleLatest } from '../../lib/adminHelpers';
import { getAreasForCity, getCitiesForState, getStateForCity, INDIA_STATES } from '../../lib/indiaLocations';
import RouteMap from '../../components/RouteMap';

function createHandoffId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return String(Date.now());
}

export default function AdminPartnersVehicles({ mode = 'partners', onOpenPartner }) {
  const adminUser = getStoredSession('ADMIN')?.user;
  const assignedState = adminUser?.assigned_state || '';
  const assignedCity = adminUser?.assigned_city || '';
  const assignedZone = adminUser?.assigned_zone || '';
  const [partners, setPartners] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAllPartners, setShowAllPartners] = useState(false);
  const [showAllVehicles, setShowAllVehicles] = useState(false);
  const [actionPage, setActionPage] = useState(null);
  const [gpsDateFilter, setGpsDateFilter] = useState('');
  const [selectedMapVehicle, setSelectedMapVehicle] = useState(null);
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notifyForm, setNotifyForm] = useState({
    title: '',
    message: '',
    target_city: assignedCity || '',
    target_area: assignedZone || ''
  });
  const [notifySending, setNotifySending] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const defaultPartnerCity = assignedCity || 'Lucknow';
  const defaultPartnerState = getStateForCity(defaultPartnerCity);

  const [newPartner, setNewPartner] = useState({
    full_name: '',
    mobile: '',
    state: defaultPartnerState,
    city: defaultPartnerCity,
    operating_zone: getAreasForCity(defaultPartnerCity)[0] || 'Gomti Nagar',
    custom_zone: '',
    vehicle_category: 'E_RICKSHAW',
    registration_number: '',
    driver_photo: '',
    vehicle_photo: '',
    vehicle_photo_2: '',
    auto_approve: true
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const [pRes, vRes] = await Promise.all([
        apiRequest('ADMIN', `/api/admin/partners?approval_status=${encodeURIComponent(filterStatus)}&search=${encodeURIComponent(search)}`),
        apiRequest('ADMIN', `/api/admin/vehicles?search=${encodeURIComponent(search)}`)
      ]);
      setPartners(pRes.partners || []);
      setVehicles(vRes.vehicles || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return Promise.all([
          apiRequest('ADMIN', `/api/admin/partners?approval_status=${encodeURIComponent(filterStatus)}&search=${encodeURIComponent(search)}`),
          apiRequest('ADMIN', `/api/admin/vehicles?search=${encodeURIComponent(search)}`)
        ]);
      })
      .then(([pRes, vRes]) => {
        if (!active) return;
        setPartners(pRes.partners || []);
        setVehicles(vRes.vehicles || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [filterStatus, search]);

  useEffect(() => {
    const socket = createPortalSocket('ADMIN');
    if (!socket) return undefined;
    const onLoc = (payload) => {
      if (!payload?.vehicle_id) return;
      setVehicles((prev) =>
        prev.map((v) =>
          String(v.id) === String(payload.vehicle_id)
            ? {
                ...v,
                last_gps_lat: payload.last_gps_lat,
                last_gps_lng: payload.last_gps_lng,
                last_gps_speed: payload.last_gps_speed,
                last_gps_accuracy: payload.last_gps_accuracy,
                last_gps_at: payload.last_gps_at,
                gps_freshness: payload.gps_freshness
              }
            : v
        )
      );
    };
    socket.on('vehicle:location', onLoc);
    return () => {
      socket.off('vehicle:location', onLoc);
      socket.disconnect();
    };
  }, []);

  async function handleSendPartnerNotification(e) {
    e.preventDefault();
    setNotifySending(true);
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('ADMIN', '/api/admin/partners/notify', {
        method: 'POST',
        body: JSON.stringify(notifyForm)
      });
      setShowNotifyModal(false);
      setNotifyForm({
        title: '',
        message: '',
        target_city: assignedCity || '',
        target_area: assignedZone || ''
      });
      setMsg(`Notification sent to ${res.sent_count || 0} partner(s) in your assigned range.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setNotifySending(false);
    }
  }

  function closeActionPage() {
    setActionPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function confirmPartnerApproval(partner, nextStatus, reason = '') {
    try {
      await apiRequest('ADMIN', `/api/admin/partners/${partner.id}/approval`, {
        method: 'PATCH',
        body: { approval_status: nextStatus, reason }
      });
      setMsg(`Partner ${partner.partner_code} marked ${nextStatus}`);
      closeActionPage();
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmVehicleApproval(v, nextStatus, reason = '') {
    try {
      await apiRequest('ADMIN', `/api/admin/vehicles/${v.id}/approval`, {
        method: 'PATCH',
        body: { approval_status: nextStatus, status_reason: reason }
      });
      setMsg(`Vehicle ${v.vehicle_code} updated to ${nextStatus}`);
      closeActionPage();
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function openPartnerPage(partner) {
    if (onOpenPartner) {
      onOpenPartner(partner.id);
      return;
    }
    setError('');
    setActionPage({ type: 'partner-detail', partner, data: null, detailLoading: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await apiRequest('ADMIN', `/api/admin/partners/${partner.id}`);
      setActionPage({ type: 'partner-detail', partner: res.partner, data: res, detailLoading: false });
    } catch (err) {
      setError(err.message);
      setActionPage(null);
    }
  }

  async function openVehicleGpsPage(vehicle, dateStr = '') {
    setError('');
    setGpsDateFilter(dateStr);
    setActionPage({ type: 'vehicle-gps', vehicle, data: null, detailLoading: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const qs = dateStr ? `?date=${encodeURIComponent(dateStr)}` : '';
      const res = await apiRequest('ADMIN', `/api/admin/vehicles/${vehicle.id}/gps${qs}`);
      setActionPage({ type: 'vehicle-gps', vehicle: res.vehicle, data: res, detailLoading: false });
    } catch (err) {
      setError(err.message);
      setActionPage(null);
    }
  }

  async function confirmDeletePartner(partner) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/partners/${partner.id}`, { method: 'DELETE' });
      setMsg(`Deleted partner ${partner.full_name} (${partner.partner_code})`);
      closeActionPage();
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeleteVehicle(vehicle) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/vehicles/${vehicle.id}`, { method: 'DELETE' });
      setMsg(`Deleted vehicle ${vehicle.vehicle_code} (${vehicle.registration_number})`);
      if (selectedMapVehicle?.id === vehicle.id) setSelectedMapVehicle(null);
      closeActionPage();
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleVehiclePhotoSelect(field, file) {
    if (!file) return;
    setNewPartner((prev) => ({ ...prev, [field]: file }));
  }

  async function handleCreatePartner(e) {
    e.preventDefault();
    setError('');
    if (!newPartner.vehicle_photo || !newPartner.vehicle_photo_2) {
      setError('Please upload both Vehicle Photo 1 (Front) and Vehicle Photo 2 (Back).');
      return;
    }
    if (!String(newPartner.registration_number || '').trim()) {
      setError('Vehicle Registration No is required.');
      return;
    }
    try {
      const [driverPhotoUrl, vehiclePhotoUrl, vehiclePhoto2Url] = await Promise.all([
        newPartner.driver_photo
          ? uploadImageFile('ADMIN', newPartner.driver_photo, { category: 'partners', prefix: newPartner.mobile || 'driver', maxSize: 720 })
          : Promise.resolve(''),
        uploadImageFile('ADMIN', newPartner.vehicle_photo, { category: 'vehicles', prefix: newPartner.registration_number || 'vehicle-1', maxSize: 1080 }),
        uploadImageFile('ADMIN', newPartner.vehicle_photo_2, { category: 'vehicles', prefix: `${newPartner.registration_number || 'vehicle'}-2`, maxSize: 1080 })
      ]);
      const res = await apiRequest('ADMIN', '/api/admin/partners', {
        method: 'POST',
        body: {
          ...newPartner,
          operating_zone: newPartner.operating_zone === '__OTHER__' ? newPartner.custom_zone : newPartner.operating_zone,
          driver_photo: driverPhotoUrl || undefined,
          vehicle_photo: vehiclePhotoUrl || undefined,
          vehicle_photo_2: vehiclePhoto2Url || undefined,
          vehicle_photos: [vehiclePhotoUrl, vehiclePhoto2Url].filter(Boolean)
        }
      });
      setMsg(`Onboarded ${res.partner.partner_code} & vehicle ${res.vehicle.vehicle_code}`);
      setShowAddPartner(false);
      setNewPartner({
        full_name: '', mobile: '', city: assignedCity || 'Lucknow', operating_zone: 'Gomti Nagar',
        vehicle_category: 'E_RICKSHAW', registration_number: '', driver_photo: '', vehicle_photo: '', vehicle_photo_2: '', auto_approve: true
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLoginAsPartner(partner) {
    setError('');
    setMsg('');
    const popup = window.open('about:blank', '_blank');
    try {
      const res = await apiRequest('ADMIN', `/api/admin/partners/${partner.id}/impersonate`, {
        method: 'POST',
        body: {}
      });
      const handoffId = createHandoffId();
      localStorage.setItem(`evijay_partner_handoff_${handoffId}`, JSON.stringify(res));
      const targetUrl = `/partner?handoff=${encodeURIComponent(handoffId)}`;
      if (popup) {
        popup.location.replace(targetUrl);
      } else {
        window.open(targetUrl, '_blank');
      }
    } catch (err) {
      if (popup) popup.close();
      setError(err.message);
    }
  }

  const cityOptions = Array.from(new Set(vehicles.map((v) => v.city).filter(Boolean))).sort();
  const driverOptions = Array.from(
    new Map(
      vehicles
        .filter((v) => v.partner_id && v.partner_name)
        .map((v) => [v.partner_id, { id: v.partner_id, name: `${v.partner_name} (${v.partner_code || ''})` }])
    ).values()
  ).sort((a, b) => a.name.localeCompare(b.name));

  const filteredVehicles = vehicles.filter((v) => {
    if (cityFilter && String(v.city || '').toLowerCase() !== cityFilter.toLowerCase()) return false;
    if (driverFilter && String(v.partner_id) !== String(driverFilter)) return false;
    if (categoryFilter && (v.vehicle_category || 'E_RICKSHAW') !== categoryFilter) return false;
    return true;
  });

  if (actionPage?.type === 'partner-approval') {
    const { partner, nextStatus } = actionPage;
    const needsReason = nextStatus === 'REJECTED' || nextStatus === 'SUSPENDED';
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Partner Approval Page"
          title={`${nextStatus === 'APPROVED' ? 'Approve / Reactivate' : nextStatus === 'REJECTED' ? 'Reject' : 'Suspend'} ${partner.full_name}`}
          subtitle={`Partner Code: ${partner.partner_code} · Vehicle: ${partner.primary_vehicle_code || '—'} (${partner.primary_registration || '—'})`}
          backLabel="← Back to Partners"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={partner.approval_status} />}
          noticeTone={needsReason ? 'warn' : 'success'}
          notice={`Partner status will change from ${partner.approval_status} to ${nextStatus}.`}
          details={[
            { label: 'Mobile', value: partner.mobile },
            { label: 'City & Zone', value: `${partner.city} · ${partner.operating_zone || '—'}` },
            { label: 'Payout Profile', value: partner.payout_masked },
            { label: 'GPS Consent', value: partner.gps_consent_given ? 'Consented' : 'No Consent' }
          ]}
          reasonLabel={needsReason ? 'Reason for status change' : 'Approval Note'}
          reasonRequired={needsReason}
          reasonPlaceholder={`Enter reason for ${nextStatus.toLowerCase()}...`}
          confirmLabel={`Confirm ${nextStatus}`}
          confirmTone={needsReason ? 'danger' : 'success'}
          onConfirm={(reason) => confirmPartnerApproval(partner, nextStatus, reason)}
        />
      </>
    );
  }

  if (actionPage?.type === 'partner-delete') {
    const p = actionPage.partner;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Partner Record"
          title={`Delete ${p.full_name}?`}
          subtitle={`Partner Code: ${p.partner_code} · Vehicle: ${p.primary_vehicle_code || '—'}`}
          backLabel="← Back to Partners"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={p.approval_status} />}
          noticeTone="danger"
          notice="This permanently deletes this partner and their unengaged vehicle records."
          details={[
            { label: 'Partner Code', value: p.partner_code },
            { label: 'Mobile', value: p.mobile },
            { label: 'City & Zone', value: `${p.city} · ${p.operating_zone || '—'}` },
            { label: 'Primary Vehicle', value: `${p.primary_vehicle_code || '—'} (${p.primary_registration || '—'})` }
          ]}
          confirmLabel="Permanently Delete Partner"
          confirmTone="danger"
          onConfirm={() => confirmDeletePartner(p)}
        />
      </>
    );
  }

  if (actionPage?.type === 'partner-detail') {
    const selectedPartner = actionPage.data;
    const p = selectedPartner?.partner || actionPage.partner;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Partner Detail Page"
          title={`${p.full_name} (${p.partner_code})`}
          subtitle={`Mobile: ${p.mobile} · ${p.city} (${p.operating_zone || '—'})`}
          backLabel="← Back to Partners"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={p.approval_status} />}
        />
        {actionPage.detailLoading || !selectedPartner ? (
          <AdminLoader variant="detail" label={`Loading ${p.full_name} profile & payouts...`} />
        ) : (
          <div className="card">
            <div className="grid-2" style={{ marginBottom: 14, fontSize: 13 }}>
              <div className="card" style={{ padding: 12 }}>
                <strong>Identity & Location</strong>
                <div>Mobile: {selectedPartner.partner.mobile}</div>
                <div>City / Zone: {selectedPartner.partner.city} · {selectedPartner.partner.operating_zone}</div>
                <div>Status: <ApprovalBadge status={selectedPartner.partner.approval_status} /></div>
                {selectedPartner.partner.approval_reason && <div>Reason: {selectedPartner.partner.approval_reason}</div>}
              </div>
              <div className="card" style={{ padding: 12 }}>
                <strong>Payout Details</strong>
                <div>Masked: {selectedPartner.partner.payout_masked}</div>
                {selectedPartner.partner.payout_details ? (
                  <div style={{ marginTop: 4, color: 'var(--info-purple)', fontSize: 12 }}>
                    Authorized View: {selectedPartner.partner.payout_details.upi_id || `${selectedPartner.partner.payout_details.bank_account_number} (${selectedPartner.partner.payout_details.bank_ifsc})`}
                  </div>
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Full bank/UPI restricted to Finance/Super Admin</div>
                )}
              </div>
            </div>
            <h4 style={{ margin: '0 0 6px', fontSize: 13 }}>Assignments History ({selectedPartner.assignments.length})</h4>
            <div className="table-wrap" style={{ marginBottom: 12 }}>
              <table className="data-table">
                <thead><tr><th>Code</th><th>Campaign</th><th>Client</th><th>Rate</th><th>Status</th></tr></thead>
                <tbody>
                  {selectedPartner.assignments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.assignment_code}</td><td>{a.campaign_name}</td><td>{a.client_name}</td><td>₹{a.partner_daily_rate}/d</td><td><AssignmentStatusBadge status={a.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h4 style={{ margin: '0 0 6px', fontSize: 13 }}>Payout History ({selectedPartner.payouts.length})</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Payout Code</th><th>Amount</th><th>Method</th><th>Reference</th><th>Date</th></tr></thead>
                <tbody>
                  {selectedPartner.payouts.map((py) => (
                    <tr key={py.id}><td>{py.payout_code}</td><td>₹{py.amount}</td><td>{py.payment_method}</td><td>{py.transaction_reference}</td><td>{formatDateTime(py.paid_at)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (actionPage?.type === 'vehicle-approval') {
    const { vehicle: v, nextStatus } = actionPage;
    const isSuspend = nextStatus === 'SUSPENDED';
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Vehicle Status Page"
          title={`${isSuspend ? 'Suspend' : 'Approve'} ${v.vehicle_code}`}
          subtitle={`${v.registration_number} · Partner: ${v.partner_name} (${v.city})`}
          backLabel="← Back to Fleet & GPS"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={v.approval_status} />}
          noticeTone={isSuspend ? 'warn' : 'success'}
          notice={`Vehicle approval state will change from ${v.approval_status} to ${nextStatus}.`}
          details={[
            { label: 'Registration No', value: v.registration_number },
            { label: 'Driver / Partner', value: `${v.partner_name} (${v.partner_mobile})` },
            { label: 'City & Zone', value: `${v.city} · ${v.operating_zone || '—'}` },
            { label: 'Current Campaign', value: v.active_campaign_name || 'Free' }
          ]}
          reasonLabel={isSuspend ? 'Reason for suspension' : 'Approval Note'}
          reasonRequired={isSuspend}
          reasonPlaceholder={`Enter reason for ${nextStatus.toLowerCase()}...`}
          confirmLabel={`Confirm ${nextStatus}`}
          confirmTone={isSuspend ? 'danger' : 'success'}
          onConfirm={(reason) => confirmVehicleApproval(v, nextStatus, reason)}
        />
      </>
    );
  }

  if (actionPage?.type === 'vehicle-delete') {
    const v = actionPage.vehicle;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Vehicle Record"
          title={`Delete ${v.vehicle_code}?`}
          subtitle={`${v.registration_number} · Driver: ${v.partner_name}`}
          backLabel="← Back to Fleet & GPS"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={v.approval_status} />}
          noticeTone="danger"
          notice="This permanently deletes the vehicle record and its GPS route logs if no active ad assignment exists."
          details={[
            { label: 'Vehicle Code', value: v.vehicle_code },
            { label: 'Registration', value: v.registration_number },
            { label: 'Partner', value: `${v.partner_name} (${v.partner_code})` },
            { label: 'City & Zone', value: `${v.city} · ${v.operating_zone || '—'}` }
          ]}
          confirmLabel="Permanently Delete Vehicle"
          confirmTone="danger"
          onConfirm={() => confirmDeleteVehicle(v)}
        />
      </>
    );
  }

  if (actionPage?.type === 'vehicle-gps') {
    const selectedVehicleGps = actionPage.data;
    const v = selectedVehicleGps?.vehicle || actionPage.vehicle;
    const dailyRows = (selectedVehicleGps?.daily_breakdown || []).slice(0, 5);
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Vehicle GPS Route & Telemetry Page"
          title={`${v.vehicle_code} — ${v.registration_number}`}
          subtitle={`Partner: ${v.partner_name} · Last Update: ${formatDateTime(v.last_gps_at)}`}
          backLabel="← Back to GPS Map"
          onBack={closeActionPage}
          badge={selectedVehicleGps?.vehicle?.gps_freshness ? <GpsFreshnessBadge freshness={selectedVehicleGps.vehicle.gps_freshness} /> : null}
          actions={(
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="date"
                className="input"
                style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                value={gpsDateFilter}
                onChange={(e) => openVehicleGpsPage(v, e.target.value)}
              />
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => openVehicleGpsPage(v, selectedVehicleGps?.today_date || new Date().toISOString().slice(0, 10))}
              >
                Today Only
              </button>
              {gpsDateFilter && (
                <button type="button" className="btn btn-sm" onClick={() => openVehicleGpsPage(v, '')}>
                  All Saved
                </button>
              )}
            </div>
          )}
        />
        {actionPage.detailLoading || !selectedVehicleGps ? (
          <AdminLoader variant="map" label={`Loading GPS route history for ${v.vehicle_code}...`} />
        ) : (
          <>
            <div className="grid-3">
              <div className="stat-card">
                <div className="stat-label">Today Travelled (1 Day)</div>
                <div className="stat-value" style={{ color: 'var(--primary-mauve)' }}>
                  {Number(selectedVehicleGps.today_distance_km || 0).toFixed(2)} km
                </div>
                <div className="stat-sub">
                  {selectedVehicleGps.today_gps_points || 0} GPS updates on {selectedVehicleGps.today_date || 'today'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">{gpsDateFilter ? `Travelled on ${gpsDateFilter}` : 'Selected Route Distance'}</div>
                <div className="stat-value" style={{ color: 'var(--accent-coral)' }}>
                  {Number(selectedVehicleGps.route_distance_km || 0).toFixed(2)} km
                </div>
                <div className="stat-sub">{selectedVehicleGps.points.length} saved GPS points shown</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Tracking Gaps Detected</div>
                <div className="stat-value">{selectedVehicleGps.gaps.length}</div>
                <div className="stat-sub">Intervals exceeding GPS gap threshold</div>
              </div>
            </div>

            <div className="card">
              <RouteMap
                vehicles={[selectedVehicleGps.vehicle]}
                routePoints={selectedVehicleGps.points}
                gaps={selectedVehicleGps.gaps}
                routeDistanceKm={selectedVehicleGps.route_distance_km}
                height={420}
              />
            </div>

            {dailyRows.length > 0 && (
              <div className="card">
                <h4 className="card-title" style={{ marginBottom: 10 }}>Daily Travel Distance (1-Day Breakdown · Latest 5 Days)</h4>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Distance Travelled (km)</th>
                        <th>GPS Pings</th>
                        <th>View Day Route</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyRows.map((d) => (
                        <tr key={d.date}>
                          <td><strong>{d.date}</strong>{d.date === selectedVehicleGps.today_date ? ' (Today)' : ''}</td>
                          <td><strong style={{ color: 'var(--primary-mauve)' }}>{Number(d.distance_km || 0).toFixed(2)} km</strong></td>
                          <td>{d.points_count} pts</td>
                          <td>
                            <button type="button" className="btn btn-sm" onClick={() => openVehicleGpsPage(v, d.date)}>
                              Filter Day
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  const { visible: visiblePartners, total: totalPartners } = getVisibleLatest(partners, showAllPartners);
  const { visible: visibleVehicles, total: totalVehicles } = getVisibleLatest(filteredVehicles, showAllVehicles);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ width: 250 }}
            placeholder={mode === 'vehicles' ? 'Filter by vehicle number, code, zone...' : 'Search partner, vehicle ID, reg no...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {mode === 'partners' ? (
            <select className="select" style={{ width: 'auto' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">All Approval States</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
            </select>
          ) : (
            <>
              <select className="select" style={{ width: 'auto' }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
                <option value="">All Cities</option>
                {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select className="select" style={{ width: 'auto' }} value={driverFilter} onChange={(e) => setDriverFilter(e.target.value)}>
                <option value="">All Drivers</option>
                {driverOptions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select className="select" style={{ width: 'auto' }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories</option>
                <option value="E_RICKSHAW">E-Rickshaw</option>
                <option value="TAXI_CAB">Taxi / Cab</option>
                <option value="BIKE">Bike</option>
              </select>
            </>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {mode === 'partners' && (
            <button type="button" className="btn" onClick={() => setShowNotifyModal(true)}>
              Send Notification
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={() => setShowAddPartner(true)}>+ Onboard Partner & Vehicle</button>
        </div>
      </div>

      {mode === 'vehicles' && (
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>Live Vehicle GPS Tracking ({filteredVehicles.length} Vehicles)</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Click any marker to inspect Vehicle Number, Driver, Mobile, Location Details & Last Active Time. Updates automatically in real time.
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={loadData}>Refresh GPS</button>
          </div>
          <RouteMap
            vehicles={filteredVehicles}
            cityHint={cityFilter}
            height={360}
            selectedVehicleId={selectedMapVehicle?.id}
            onSelectVehicle={(v) => setSelectedMapVehicle(v)}
          />
          {selectedMapVehicle && (
            <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'var(--surface-muted)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
              <div>
                <strong>{selectedMapVehicle.registration_number}</strong> ({selectedMapVehicle.vehicle_code} · {selectedMapVehicle.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : (selectedMapVehicle.vehicle_category === 'BIKE' ? 'Bike' : 'E-Rickshaw')}) ·
                Driver: <strong>{selectedMapVehicle.partner_name}</strong> ({selectedMapVehicle.partner_mobile}) ·{' '}
                {selectedMapVehicle.operating_zone}, {selectedMapVehicle.city} ·{' '}
                Today: <strong style={{ color: 'var(--primary-mauve)' }}>{Number(selectedMapVehicle.today_distance_km || 0).toFixed(2)} km</strong> ·{' '}
                Last Active: <strong>{formatRelativeTime(selectedMapVehicle.last_gps_at)}</strong>
              </div>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => openVehicleGpsPage(selectedMapVehicle)}>Saved Route History →</button>
            </div>
          )}
        </div>
      )}

      {loading && (partners.length > 0 || vehicles.length > 0) && (
        <AdminLoader compact label={mode === 'vehicles' ? 'Refreshing fleet & GPS telemetry...' : 'Refreshing partners...'} />
      )}

      {loading && (mode === 'partners' ? partners.length === 0 : vehicles.length === 0) ? (
        <AdminLoader variant={mode === 'vehicles' ? 'map' : 'table'} label={mode === 'vehicles' ? 'Fetching live fleet & GPS records...' : 'Fetching partner onboarding records...'} />
      ) : mode === 'partners' ? (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Partner ID</th>
                  <th>Driver / Owner</th>
                  <th>City</th>
                  <th>Vehicle Number</th>
                  <th>Approval</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visiblePartners.map((p) => {
                  const initials = String(p.full_name || 'PT').split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
                  return (
                  <tr
                    key={p.id}
                    onClick={() => openPartnerPage(p)}
                    style={{ cursor: 'pointer' }}
                    title="Click to view full partner details"
                  >
                    <td><strong style={{ color: 'var(--primary-mauve)' }}>{p.partner_code}</strong></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {p.driver_photo_url ? (
                          <img
                            src={apiUrl(p.driver_photo_url)}
                            alt={p.full_name}
                            style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg, #542B4B 0%, #E86F52 100%)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 11.5, flexShrink: 0 }}>
                            {initials}
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700 }}>{p.full_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.mobile}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {p.city}
                      {p.operating_zone && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.operating_zone}</div>
                      )}
                    </td>
                    <td><strong>{p.primary_registration || '—'}</strong></td>
                    <td><ApprovalBadge status={p.approval_status} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <ActionMenu
                        items={[
                          { key: 'login-as', icon: '🔑', tone: 'coral', label: 'Login', onClick: () => handleLoginAsPartner(p) },
                          { key: 'view', icon: '👁️', tone: 'purple', label: 'View', onClick: () => openPartnerPage(p) },
                          p.approval_status === 'PENDING' && { key: 'approve', icon: '✅', tone: 'success', label: 'Approve', onClick: () => { setActionPage({ type: 'partner-approval', partner: p, nextStatus: 'APPROVED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          p.approval_status === 'PENDING' && { key: 'reject', icon: '✖️', tone: 'warning', label: 'Reject', onClick: () => { setActionPage({ type: 'partner-approval', partner: p, nextStatus: 'REJECTED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          p.approval_status === 'APPROVED' && { key: 'suspend', icon: '⏸️', tone: 'warning', label: 'Suspend', onClick: () => { setActionPage({ type: 'partner-approval', partner: p, nextStatus: 'SUSPENDED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          p.approval_status === 'SUSPENDED' && { key: 'reactivate', icon: '🔄', tone: 'success', label: 'Reactivate', onClick: () => { setActionPage({ type: 'partner-approval', partner: p, nextStatus: 'APPROVED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          { key: 'delete', icon: '🗑️', label: 'Delete', danger: true, onClick: () => { setActionPage({ type: 'partner-delete', partner: p }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                        ]}
                      />
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AdminLatestFooter total={totalPartners} showAll={showAllPartners} onToggle={() => setShowAllPartners((s) => !s)} noun="partners" />
        </>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vehicle ID & Reg</th>
                  <th>Partner</th>
                  <th>City / Zone</th>
                  <th>Approval</th>
                  <th>Ad Assignment (Fact 3)</th>
                  <th>Physical Cover (Fact 4)</th>
                  <th>GPS & Movement (Facts 1 & 2)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleVehicles.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.vehicle_code}</strong> ·{' '}
                      <span className={`badge ${v.vehicle_category === 'TAXI_CAB' ? 'badge-blue' : (v.vehicle_category === 'BIKE' ? 'badge-purple' : 'badge-green')}`}>
                        {v.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : (v.vehicle_category === 'BIKE' ? 'Bike' : 'E-Rickshaw')}
                      </span>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{v.registration_number}</div>
                    </td>
                    <td>{v.partner_name}<div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{v.partner_code} · {v.partner_mobile}</div></td>
                    <td>{v.city}<div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{v.operating_zone}</div></td>
                    <td><ApprovalBadge status={v.approval_status} /></td>
                    <td>
                      <AssignmentStatusBadge status={v.facts?.ad_assignment_status} />
                      {v.active_campaign_name && <div style={{ fontSize: 11, marginTop: 3 }}>{v.active_campaign_name}</div>}
                      {Array.isArray(v.active_ad_spaces) && v.active_ad_spaces.length > 0 && (
                        <div style={{ fontSize: 10, color: 'var(--info-purple)', marginTop: 2 }}>{v.active_ad_spaces.join(', ')}</div>
                      )}
                    </td>
                    <td><ApprovalBadge status={v.physical_cover_status} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <GpsFreshnessBadge freshness={v.gps_freshness} />
                        <span className="badge badge-purple">🛣️ {Number(v.today_distance_km || 0).toFixed(2)} km today</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                        Active: {formatRelativeTime(v.last_gps_at)} · {formatDateTime(v.last_gps_at)}
                      </div>
                    </td>
                    <td>
                      <ActionMenu
                        items={[
                          { key: 'map', icon: '🗺️', tone: 'purple', label: 'Route Map', onClick: () => openVehicleGpsPage(v) },
                          onOpenPartner && v.partner_id && { key: 'profile', icon: '👤', tone: 'purple', label: 'Partner Profile', onClick: () => onOpenPartner(v.partner_id) },
                          v.approval_status === 'APPROVED'
                            ? { key: 'suspend', icon: '⏸️', tone: 'warning', label: 'Suspend', onClick: () => { setActionPage({ type: 'vehicle-approval', vehicle: v, nextStatus: 'SUSPENDED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                            : { key: 'approve', icon: '✅', tone: 'success', label: 'Approve', onClick: () => { setActionPage({ type: 'vehicle-approval', vehicle: v, nextStatus: 'APPROVED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          { key: 'delete', icon: '🗑️', label: 'Delete Vehicle', danger: true, onClick: () => { setActionPage({ type: 'vehicle-delete', vehicle: v }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AdminLatestFooter total={totalVehicles} showAll={showAllVehicles} onToggle={() => setShowAllVehicles((s) => !s)} noun="vehicles" />
        </>
      )}

      {showAddPartner && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Admin-Assisted Partner & Vehicle Onboarding</h3>
              <button type="button" className="btn btn-sm" onClick={() => setShowAddPartner(false)}>Close</button>
            </div>
            <form onSubmit={handleCreatePartner}>
              <div className="grid-2">
                <div className="field"><label>Driver / Owner Name *</label><input className="input" required value={newPartner.full_name} onChange={(e) => setNewPartner({ ...newPartner, full_name: e.target.value })} /></div>
                <div className="field"><label>Mobile Number *</label><input className="input" required value={newPartner.mobile} onChange={(e) => setNewPartner({ ...newPartner, mobile: e.target.value })} /></div>
                <div className="field">
                  <label>Vehicle Category *</label>
                  <select className="select" value={newPartner.vehicle_category} onChange={(e) => setNewPartner({ ...newPartner, vehicle_category: e.target.value })}>
                    <option value="E_RICKSHAW">E-Rickshaw</option>
                    <option value="TAXI_CAB">Taxi / Cab</option>
                <option value="BIKE">Bike</option>
                  </select>
                </div>
                <div className="field">
                  <label>State *</label>
                  <select
                    className="select"
                    required
                    disabled={Boolean(assignedCity)}
                    value={newPartner.state}
                    onChange={(e) => {
                      const nextState = e.target.value;
                      const nextCities = getCitiesForState(nextState);
                      const nextCity = nextCities[0] || '';
                      const nextAreas = getAreasForCity(nextCity);
                      setNewPartner({
                        ...newPartner,
                        state: nextState,
                        city: nextCity,
                        operating_zone: nextAreas[0] || ''
                      });
                    }}
                  >
                    <option value="">Select state...</option>
                    {INDIA_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>City *</label>
                  <select
                    className="select"
                    required
                    disabled={Boolean(assignedCity)}
                    value={assignedCity || newPartner.city}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      const nextAreas = getAreasForCity(nextCity);
                      setNewPartner({
                        ...newPartner,
                        city: nextCity,
                        operating_zone: nextAreas[0] || ''
                      });
                    }}
                  >
                    <option value="">Select city...</option>
                    {(assignedCity ? [assignedCity] : getCitiesForState(newPartner.state)).map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Operating Zone</label>
                  <select
                    className="select"
                    value={newPartner.operating_zone}
                    onChange={(e) => setNewPartner({ ...newPartner, operating_zone: e.target.value })}
                  >
                    <option value="">Select operating zone...</option>
                    {getAreasForCity(assignedCity || newPartner.city).map((z) => (
                      <option key={z} value={z}>{z}</option>
                    ))}
                    <option value="__OTHER__">Other (Custom Area)</option>
                  </select>
                  {newPartner.operating_zone === '__OTHER__' && (
                    <input
                      className="input"
                      style={{ marginTop: 6 }}
                      placeholder="Enter custom operating zone..."
                      value={newPartner.custom_zone}
                      onChange={(e) => setNewPartner({ ...newPartner, custom_zone: e.target.value })}
                    />
                  )}
                </div>
                <div className="field"><label>Driver Photo</label><input className="input" type="file" accept="image/*" onChange={(e) => {
                  if (e.target.files?.[0]) setNewPartner({ ...newPartner, driver_photo: e.target.files[0] });
                }} /></div>
                <div className="field"><label>Vehicle Photo 1 (Front) *</label><input className="input" type="file" accept="image/*" required onChange={(e) => handleVehiclePhotoSelect('vehicle_photo', e.target.files?.[0])} /></div>
                <div className="field"><label>Vehicle Photo 2 (Back) *</label><input className="input" type="file" accept="image/*" required onChange={(e) => handleVehiclePhotoSelect('vehicle_photo_2', e.target.files?.[0])} /></div>
                <div className="field">
                  <label>Vehicle Registration No *</label>
                  <input
                    className="input"
                    required
                    style={{ textTransform: 'uppercase' }}
                    value={newPartner.registration_number}
                    onChange={(e) => setNewPartner({ ...newPartner, registration_number: e.target.value.toUpperCase() })}
                    placeholder="UP32ER9999"
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                <button type="button" className="btn" onClick={() => setShowAddPartner(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Onboard Partner</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showNotifyModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 520 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Send Notification to Partners</h3>
              <button type="button" className="btn btn-sm" onClick={() => setShowNotifyModal(false)}>Close</button>
            </div>
            <div className="alert-banner alert-info" data-static-banner="1" style={{ marginBottom: 12, fontSize: 12 }}>
              Scope:{' '}
              <strong>
                {assignedZone
                  ? `${assignedZone} (${assignedCity})`
                  : (assignedCity || assignedState || 'All India')}
              </strong>
              {' '}— Notification sirf aapke assigned area/city/state ke approved partners ko jayega.
            </div>
            <form onSubmit={handleSendPartnerNotification}>
              {!assignedCity && (
                <div className="field">
                  <label>Filter by City (Optional)</label>
                  <select
                    className="select"
                    value={notifyForm.target_city}
                    onChange={(e) => setNotifyForm({ ...notifyForm, target_city: e.target.value, target_area: '' })}
                  >
                    <option value="">All Cities in {assignedState || 'India'}</option>
                    {(assignedState ? getCitiesForState(assignedState) : Array.from(new Set(partners.map((p) => p.city).filter(Boolean)))).map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                </div>
              )}
              {!assignedZone && (notifyForm.target_city || assignedCity) && (
                <div className="field">
                  <label>Filter by Area / Zone (Optional)</label>
                  <select
                    className="select"
                    value={notifyForm.target_area}
                    onChange={(e) => setNotifyForm({ ...notifyForm, target_area: e.target.value })}
                  >
                    <option value="">All Areas in {notifyForm.target_city || assignedCity}</option>
                    {getAreasForCity(notifyForm.target_city || assignedCity).map((ar) => (
                      <option key={ar} value={ar}>{ar}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Notification Title *</label>
                <input
                  className="input"
                  required
                  value={notifyForm.title}
                  onChange={(e) => setNotifyForm({ ...notifyForm, title: e.target.value })}
                  placeholder="e.g. New Poster Installation Update"
                />
              </div>
              <div className="field">
                <label>Message *</label>
                <textarea
                  className="textarea"
                  rows={3}
                  required
                  value={notifyForm.message}
                  onChange={(e) => setNotifyForm({ ...notifyForm, message: e.target.value })}
                  placeholder="Write message for partners in your area..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                <button type="button" className="btn" onClick={() => setShowNotifyModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={notifySending}>
                  {notifySending ? 'Sending...' : 'Send Notification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
