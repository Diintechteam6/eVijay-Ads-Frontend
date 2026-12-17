import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, formatCurrency, formatDate, formatDateTime, uploadImageFile } from '../../lib/api';
import { AssignmentStatusBadge, GpsFreshnessBadge } from '../../components/Badges';
import { ActionMenu, AdminConfirmPage, AdminLatestFooter, AdminLoader, AdminSubPageHeader } from '../../components/AdminUi';
import { getVisibleLatest } from '../../lib/adminHelpers';

const DEFAULT_SPACES = {
  E_RICKSHAW: ['Back Side'],
  TAXI_CAB: ['Roof / Luggage Carrier']
};

function formatShortAdSpace(space) {
  const s = String(space || '').trim();
  const lower = s.toLowerCase();
  if (lower === 'back side') return 'B/S';
  if (lower === 'left side') return 'L/S';
  if (lower === 'right side') return 'R/S';
  if (lower === 'middle space') return 'M/S';
  if (lower === 'rear stepney cover') return 'R/C';
  const words = s.split(/[\s/]+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0].toUpperCase()}/${words[1][0].toUpperCase()}`;
  return s;
}

function getEffectiveAssignmentStatus(a) {
  if (a?.status === 'ACTIVE') {
    const gpsOnline = a?.gps_freshness?.status === 'ONLINE';
    if (!a?.physical_verified || !gpsOnline) return 'PENDING';
  }
  return a?.status;
}

export default function AdminAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [actionPage, setActionPage] = useState(null);
  const [detailModalRow, setDetailModalRow] = useState(null);
  const [clients, setClients] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [campaignDetail, setCampaignDetail] = useState(null);
  const [allVehicles, setAllVehicles] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [cityPricing, setCityPricing] = useState([]);
  const [pricingPreview, setPricingPreview] = useState(null);

  const [filterCity, setFilterCity] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [editSpacesSelection, setEditSpacesSelection] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState(() => ({
    client_id: '',
    campaign_id: '',
    creative_id: '',
    city: 'Lucknow',
    vehicle_category: 'E_RICKSHAW',
    ad_spaces: ['Back Side'],
    vehicle_ids: [],
    start_at: new Date().toISOString().slice(0, 10),
    planned_end_at: new Date(Date.now() + 29 * 86400000).toISOString().slice(0, 10),
    package_type: 'DAILY',
    partner_daily_rate: '',
    advertiser_price_per_day: '',
    earning_policy: 'ACTIVE_DAYS_ONLY',
    special_terms: ''
  }));

  const [verifyForm, setVerifyForm] = useState({
    verification_type: 'INSTALLATION',
    installer_name: '',
    photo: '',
    geo_lat: '26.8467',
    geo_lng: '80.9462',
    notes: ''
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filterCity) qs.set('city', filterCity);
      if (filterCategory) qs.set('vehicle_category', filterCategory);
      if (filterStatus) qs.set('status', filterStatus);

      const [asRes, clRes, cmRes, vhRes, spRes, prRes] = await Promise.all([
        apiRequest('ADMIN', `/api/admin/assignments?${qs.toString()}`),
        apiRequest('ADMIN', '/api/admin/clients'),
        apiRequest('ADMIN', '/api/admin/campaigns'),
        apiRequest('ADMIN', '/api/admin/vehicles'),
        apiRequest('ADMIN', '/api/admin/spaces?active_only=true'),
        apiRequest('ADMIN', '/api/admin/pricing?status=ACTIVE')
      ]);
      setAssignments(asRes.assignments || []);
      setClients(clRes.clients || []);
      setCampaigns(cmRes.campaigns || []);
      setAllVehicles(vhRes.vehicles || []);
      setSpaces(spRes.spaces || []);
      setCityPricing(prRes.pricing || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterCity, filterCategory, filterStatus]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (filterCity) qs.set('city', filterCity);
    if (filterCategory) qs.set('vehicle_category', filterCategory);
    if (filterStatus) qs.set('status', filterStatus);

    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return Promise.all([
          apiRequest('ADMIN', `/api/admin/assignments?${qs.toString()}`),
          apiRequest('ADMIN', '/api/admin/clients'),
          apiRequest('ADMIN', '/api/admin/campaigns'),
          apiRequest('ADMIN', '/api/admin/vehicles'),
          apiRequest('ADMIN', '/api/admin/spaces?active_only=true'),
          apiRequest('ADMIN', '/api/admin/pricing?status=ACTIVE')
        ]);
      })
      .then(([asRes, clRes, cmRes, vhRes, spRes, prRes]) => {
        if (!active) return;
        setAssignments(asRes.assignments || []);
        setClients(clRes.clients || []);
        setCampaigns(cmRes.campaigns || []);
        setAllVehicles(vhRes.vehicles || []);
        setSpaces(spRes.spaces || []);
        setCityPricing(prRes.pricing || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [filterCity, filterCategory, filterStatus]);

  const isCreatePage = actionPage?.type === 'create';

  // Recalculate city-wise pricing preview whenever city, category, spaces, dates, or package changes
  useEffect(() => {
    if (!isCreatePage || !form.city || !form.vehicle_category || form.ad_spaces.length === 0) {
      return;
    }
    let active = true;
    const qs = new URLSearchParams({
      city: form.city,
      vehicle_category: form.vehicle_category,
      spaces: form.ad_spaces.join(','),
      package_type: form.package_type,
      start_date: form.start_at,
      end_date: form.planned_end_at
    });
    apiRequest('ADMIN', `/api/admin/pricing/calculate?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setPricingPreview(res);
      })
      .catch(() => {
        if (active) setPricingPreview(null);
      });
    return () => { active = false; };
  }, [isCreatePage, form.city, form.vehicle_category, form.ad_spaces, form.package_type, form.start_at, form.planned_end_at]);

  async function handleSelectCampaign(campaignId) {
    setForm((f) => ({ ...f, campaign_id: campaignId, creative_id: '' }));
    if (!campaignId) {
      setCampaignDetail(null);
      return;
    }
    try {
      const det = await apiRequest('ADMIN', `/api/admin/campaigns/${campaignId}`);
      setCampaignDetail(det);
      setForm((f) => ({
        ...f,
        campaign_id: campaignId,
        city: det.campaign.city || f.city,
        creative_id: det.creatives?.length > 0 ? String(det.creatives[0].id) : ''
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleFormSpace(spaceName) {
    setForm((f) => {
      const exists = f.ad_spaces.includes(spaceName);
      const next = exists ? f.ad_spaces.filter((s) => s !== spaceName) : [...f.ad_spaces, spaceName];
      return { ...f, ad_spaces: next };
    });
  }

  function toggleVehicleSelection(id) {
    setForm((f) => {
      const exists = f.vehicle_ids.includes(id);
      return {
        ...f,
        vehicle_ids: exists ? f.vehicle_ids.filter((v) => v !== id) : [...f.vehicle_ids, id]
      };
    });
  }

  async function handleAssignSubmit(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    if (form.ad_spaces.length === 0) {
      setError('Select at least one advertisement space.');
      return;
    }
    try {
      const res = await apiRequest('ADMIN', '/api/admin/assignments', {
        method: 'POST',
        body: {
          client_id: form.client_id,
          campaign_id: form.campaign_id,
          creative_id: form.creative_id,
          city: form.city,
          vehicle_category: form.vehicle_category,
          ad_spaces: form.ad_spaces,
          vehicle_ids: form.vehicle_ids,
          start_at: new Date(`${form.start_at}T00:00:00Z`).toISOString(),
          planned_end_at: new Date(`${form.planned_end_at}T23:59:59Z`).toISOString(),
          package_type: form.package_type,
          partner_daily_rate: form.partner_daily_rate !== '' ? Number(form.partner_daily_rate) : undefined,
          advertiser_price_per_day: form.advertiser_price_per_day !== '' ? Number(form.advertiser_price_per_day) : undefined,
          earning_policy: form.earning_policy,
          special_terms: form.special_terms
        }
      });
      setMsg(res.message);
      closeActionPage();
      setForm((f) => ({ ...f, vehicle_ids: [] }));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  function closeActionPage() {
    setActionPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleUpdateSpacesSubmit(e) {
    e.preventDefault();
    const target = actionPage?.assignment;
    if (!target || editSpacesSelection.length === 0) return;
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/assignments/${target.id}/spaces`, {
        method: 'PATCH',
        body: { ad_spaces: editSpacesSelection }
      });
      setMsg(`Updated advertisement spaces for ${target.assignment_code} (${target.client_name})`);
      closeActionPage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExpireOverdue() {
    try {
      setError('');
      const res = await apiRequest('ADMIN', '/api/admin/assignments/expire-overdue', { method: 'POST', body: {} });
      setMsg(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmStateAction(assignment, action, reason = '') {
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/assignments/${assignment.id}/status`, {
        method: 'PATCH',
        body: { action, reason }
      });
      setMsg(`Assignment ${assignment.assignment_code} updated (${action})`);
      closeActionPage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerifySubmit(e) {
    e.preventDefault();
    const target = actionPage?.assignment;
    if (!target) return;
    try {
      const photoUrl = verifyForm.photo
        ? await uploadImageFile('ADMIN', verifyForm.photo, {
            category: 'installations',
            prefix: `ASN-${target.assignment_code || 'verify'}`,
            maxSize: 1280
          })
        : undefined;
      await apiRequest('ADMIN', `/api/admin/assignments/${target.id}/verifications`, {
        method: 'POST',
        body: {
          verification_type: verifyForm.verification_type,
          installer_name: verifyForm.installer_name,
          photo: photoUrl || undefined,
          geo_lat: verifyForm.geo_lat ? Number(verifyForm.geo_lat) : undefined,
          geo_lng: verifyForm.geo_lng ? Number(verifyForm.geo_lng) : undefined,
          notes: verifyForm.notes
        }
      });
      setMsg(`Physical cover verification recorded for ${target.vehicle_code}`);
      closeActionPage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function openHistoryPage(assignment) {
    setError('');
    setActionPage({ type: 'history', assignment, data: null, detailLoading: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await apiRequest('ADMIN', `/api/admin/assignments/${assignment.id}/history`);
      setActionPage({ type: 'history', assignment, data: res, detailLoading: false });
    } catch (err) {
      setError(err.message);
      setActionPage(null);
    }
  }

  async function confirmDeleteAssignment(assignment) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/assignments/${assignment.id}`, { method: 'DELETE' });
      setMsg(`Deleted assignment ${assignment.assignment_code}`);
      closeActionPage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const clientCampaigns = campaigns.filter((c) => !form.client_id || String(c.client_id) === String(form.client_id));
  const categoryVehicles = allVehicles.filter(
    (v) => v.approval_status === 'APPROVED' && (v.vehicle_category || 'E_RICKSHAW') === form.vehicle_category
  );
  const eligibleFreeVehicles = categoryVehicles.filter((v) => !v.active_assignment_id);
  const busyVehicles = categoryVehicles.filter((v) => Boolean(v.active_assignment_id));
  const categorySpaces = spaces.filter((s) => s.vehicle_category === form.vehicle_category);
  const cityList = Array.from(new Set(['Muzaffarpur', 'Lucknow', 'Kanpur', 'Delhi', 'Gurugram', 'Varanasi', 'Muzaffarnagar', ...cityPricing.map((p) => p.city)]));

  const getSpacePriceLabel = (spaceName, cat) => {
    const match = cityPricing.find(
      (p) =>
        p.city.toLowerCase() === String(form.city || '').toLowerCase() &&
        p.vehicle_category === cat &&
        p.ad_space.toLowerCase() === spaceName.toLowerCase()
    );
    const sp = spaces.find((s) => s.vehicle_category === cat && s.name.toLowerCase() === spaceName.toLowerCase());
    const adv = match ? match.advertiser_price_per_day : sp?.default_advertiser_price_per_day;
    return adv !== undefined ? `₹${adv}/d` : '';
  };

  if (actionPage?.type === 'state') {
    const { assignment: a, action } = actionPage;
    const isDanger = action === 'STOP';
    const needsReason = action === 'STOP' || action === 'PAUSE' || action === 'REPLACE';
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Assignment State Page"
          title={`${action} Assignment ${a.assignment_code}`}
          subtitle={`${a.client_name} · Vehicle: ${a.vehicle_code} (${a.registration_number})`}
          backLabel="← Back to Assignments"
          onBack={closeActionPage}
          badge={<AssignmentStatusBadge status={a.status} />}
          noticeTone={isDanger ? 'danger' : action === 'PAUSE' ? 'warn' : 'success'}
          notice={`This updates the assignment from ${a.status} via ${action}.`}
          details={[
            { label: 'Client / Shop', value: a.client_name },
            { label: 'Campaign', value: a.campaign_name },
            { label: 'Vehicle & Driver', value: `${a.vehicle_code} · ${a.partner_name}` },
            { label: 'City', value: a.city || 'Lucknow' }
          ]}
          reasonLabel={needsReason ? `Reason for ${action}` : 'Notes'}
          reasonRequired={action === 'STOP' || action === 'REPLACE'}
          reasonPlaceholder={`Enter reason for ${action.toLowerCase()}...`}
          confirmLabel={`Confirm ${action}`}
          confirmTone={isDanger ? 'danger' : action === 'COMPLETE' || action === 'RESUME' ? 'success' : 'primary'}
          onConfirm={(reason) => confirmStateAction(a, action, reason)}
        />
      </>
    );
  }

  if (actionPage?.type === 'delete') {
    const a = actionPage.assignment;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Assignment"
          title={`Delete Assignment ${a.assignment_code}?`}
          subtitle={`${a.client_name} · Vehicle: ${a.vehicle_code} (${a.registration_number})`}
          backLabel="← Back to Assignments"
          onBack={closeActionPage}
          badge={<AssignmentStatusBadge status={a.status} />}
          noticeTone="danger"
          notice="This permanently deletes the advertisement assignment, status history, and verification logs if not currently ACTIVE."
          details={[
            { label: 'Client / Shop', value: a.client_name },
            { label: 'Campaign', value: a.campaign_name },
            { label: 'Vehicle', value: `${a.vehicle_code} (${a.registration_number})` },
            { label: 'Status', value: a.status }
          ]}
          confirmLabel="Permanently Delete Assignment"
          confirmTone="danger"
          onConfirm={() => confirmDeleteAssignment(a)}
        />
      </>
    );
  }

  if (actionPage?.type === 'spaces') {
    const a = actionPage.assignment;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Edit Advertisement Spaces Page"
          title={`Update Ad Spaces — ${a.vehicle_code}`}
          subtitle={`Active Shop/Company: ${a.client_name} (${a.assignment_code})`}
          backLabel="← Back to Assignments"
          onBack={closeActionPage}
          badge={<AssignmentStatusBadge status={a.status} />}
        />
        <div className="card">
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 0 }}>
            Only this shop&apos;s spaces can run on this vehicle. Select one or more spaces below:
          </p>
          <form onSubmit={handleUpdateSpacesSubmit}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              {spaces
                .filter((s) => s.vehicle_category === (a.vehicle_category || 'E_RICKSHAW'))
                .map((sp) => {
                  const checked = editSpacesSelection.includes(sp.name);
                  return (
                    <label key={sp.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 10, border: '1px solid var(--border)', background: checked ? 'var(--light-pink)' : 'var(--surface-muted)', fontSize: 12.5, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setEditSpacesSelection((prev) =>
                            prev.includes(sp.name) ? prev.filter((x) => x !== sp.name) : [...prev, sp.name]
                          )
                        }
                      />
                      <span><strong>{sp.name}</strong></span>
                    </label>
                  );
                })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={closeActionPage}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={editSpacesSelection.length === 0}>Save Spaces</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'verify') {
    const a = actionPage.assignment;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Physical Cover Verification Page"
          title={`Verify Cover — ${a.vehicle_code}`}
          subtitle={`${a.assignment_code} · ${a.client_name} · Driver: ${a.partner_name}`}
          backLabel="← Back to Assignments"
          onBack={closeActionPage}
          badge={<AssignmentStatusBadge status={getEffectiveAssignmentStatus(a)} />}
        />
        <div className="card">
          <form onSubmit={handleVerifySubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="grid-2" style={{ gap: 14 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Verification Type</label>
                <select className="select" value={verifyForm.verification_type} onChange={(e) => setVerifyForm({ ...verifyForm, verification_type: e.target.value })}>
                  <option value="INSTALLATION">Initial Installation</option>
                  <option value="REPLACEMENT">Replacement Cover</option>
                  <option value="SPOT_CHECK">Field Spot Check</option>
                  <option value="REMOVAL">Removal</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Installer Name *</label>
                <input
                  className="input"
                  required
                  value={verifyForm.installer_name}
                  onChange={(e) => setVerifyForm({ ...verifyForm, installer_name: e.target.value })}
                  placeholder="e.g. Rajesh Kumar"
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 14, alignItems: 'stretch' }}>
              <div className="field" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
                <label>Photo Evidence</label>
                <label
                  style={{
                    flex: 1,
                    minHeight: 96,
                    border: '1.5px dashed var(--border)',
                    borderRadius: 12,
                    background: 'var(--surface-muted)',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-strong)' }}>
                      {verifyForm.photo ? `📷 ${verifyForm.photo.name}` : '📷 Upload Installed Cover Photo'}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                      {verifyForm.photo ? 'Click to change photo' : 'Click to select JPG / PNG photo proof'}
                    </div>
                  </div>
                  <span className="btn btn-sm" style={{ flexShrink: 0 }}>Choose Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      if (e.target.files?.[0]) setVerifyForm({ ...verifyForm, photo: e.target.files[0] });
                    }}
                  />
                </label>
              </div>

              <div className="field" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
                <label>Notes (Optional)</label>
                <textarea
                  className="textarea"
                  rows={3}
                  style={{ flex: 1, minHeight: 96 }}
                  value={verifyForm.notes}
                  onChange={(e) => setVerifyForm({ ...verifyForm, notes: e.target.value })}
                  placeholder="Installation details, banner condition, or remarks..."
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <button type="button" className="btn" onClick={closeActionPage}>Cancel</button>
              <button type="submit" className="btn btn-primary">Confirm Physical Installation</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'history') {
    const selectedHistory = actionPage.data;
    const a = selectedHistory?.assignment || actionPage.assignment;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Assignment History Page"
          title={`History — ${a.assignment_code}`}
          subtitle={`${a.client_name || ''} · Vehicle: ${a.vehicle_code || ''}`}
          backLabel="← Back to Assignments"
          onBack={closeActionPage}
          badge={<AssignmentStatusBadge status={a.status} />}
        />
        {actionPage.detailLoading || !selectedHistory ? (
          <AdminLoader variant="detail" label={`Loading history & verifications for ${a.assignment_code}...`} />
        ) : (
          <div className="card">
            <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Status Changes ({selectedHistory.status_history.length})</h4>
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table className="data-table">
                <thead><tr><th>From → To</th><th>Reason</th><th>By</th><th>Timestamp</th></tr></thead>
                <tbody>
                  {selectedHistory.status_history.map((h) => (
                    <tr key={h.id}>
                      <td>{h.old_status || 'NEW'} → <strong>{h.new_status}</strong></td>
                      <td>{h.reason}</td>
                      <td>{h.changed_by_name}</td>
                      <td>{formatDateTime(h.changed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Installation Verifications ({selectedHistory.verifications.length})</h4>
            {selectedHistory.verifications.length === 0 ? (
              <div className="empty-state">No cover verifications recorded yet.</div>
            ) : (
              selectedHistory.verifications.map((v) => (
                <div key={v.id} style={{ display: 'flex', gap: 12, padding: 10, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8 }}>
                  {v.photo_url && <img src={apiUrl(v.photo_url)} alt="" style={{ width: 64, height: 64, borderRadius: 8, objectFit: 'cover' }} />}
                  <div style={{ fontSize: 12 }}>
                    <strong>{v.verification_type}</strong> by {v.installer_name} · {formatDateTime(v.verified_at)}
                    <div>{v.notes}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  if (actionPage?.type === 'create') {
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="New Ad Assignment Page"
          title="Create Advertisement & Assign Vehicle"
          subtitle="Select a client, campaign, creative, city ad spaces, and free approved vehicles."
          backLabel="← Back to Ad Assignments"
          onBack={closeActionPage}
        />
        <div className="card">
          <form onSubmit={handleAssignSubmit}>
            <div className="grid-3">
              <div className="field">
                <label>1. Shop / Company *</label>
                <select className="select" required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value, campaign_id: '', creative_id: '' })}>
                  <option value="">Select shop / client...</option>
                  {clients.filter((c) => c.status === 'ACTIVE').map((cl) => (
                    <option key={cl.id} value={cl.id}>{cl.company_name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>2. Campaign *</label>
                <select className="select" required value={form.campaign_id} onChange={(e) => handleSelectCampaign(e.target.value)}>
                  <option value="">Select campaign...</option>
                  {clientCampaigns.map((cm) => (
                    <option key={cm.id} value={cm.id}>{cm.name} ({cm.city})</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>3. Creative *</label>
                <select className="select" required value={form.creative_id} onChange={(e) => setForm({ ...form, creative_id: e.target.value })}>
                  <option value="">Select creative...</option>
                  {(campaignDetail?.creatives || []).map((cr) => (
                    <option key={cr.id} value={cr.id}>{cr.title} ({cr.version})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid-3">
              <div className="field">
                <label>4. City *</label>
                <input className="input" list="asn-city-list" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                <datalist id="asn-city-list">
                  {cityList.map((c) => <option key={c} value={c} />)}
                </datalist>
              </div>
              <div className="field">
                <label>5. Vehicle Category *</label>
                <select
                  className="select"
                  value={form.vehicle_category}
                  onChange={(e) => setForm({
                    ...form,
                    vehicle_category: e.target.value,
                    ad_spaces: DEFAULT_SPACES[e.target.value] || [],
                    vehicle_ids: []
                  })}
                >
                  <option value="E_RICKSHAW">E-Rickshaw</option>
                  <option value="TAXI_CAB">Taxi / Cab</option>
                </select>
              </div>
              <div className="field">
                <label>Package Option</label>
                <select className="select" value={form.package_type} onChange={(e) => setForm({ ...form, package_type: e.target.value })}>
                  <option value="DAILY">Daily Pricing</option>
                  <option value="MONTHLY">Monthly Package</option>
                  <option value="QUARTERLY">3-Month Package</option>
                  <option value="HALF_YEARLY">6-Month Package</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label>6. Select Advertisement Spaces (Single Shop Can Book Multiple Spaces)</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {categorySpaces.map((sp) => {
                  const checked = form.ad_spaces.includes(sp.name);
                  return (
                    <label key={sp.id} style={{
                      display: 'flex', alignItems: 'center', gap: 6, fontSize: 12,
                      padding: '8px 12px', borderRadius: 10, cursor: 'pointer',
                      border: `1px solid ${checked ? 'var(--accent-coral)' : 'var(--border)'}`,
                      background: checked ? 'var(--light-pink)' : 'var(--surface-muted)'
                    }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleFormSpace(sp.name)} />
                      <span><strong>{sp.name}</strong> ({getSpacePriceLabel(sp.name, form.vehicle_category)})</span>
                    </label>
                  );
                })}
                {form.vehicle_category === 'E_RICKSHAW' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setForm((f) => ({ ...f, ad_spaces: categorySpaces.map((s) => s.name) }))}
                  >
                    Select All 4 Spaces (₹200/day)
                  </button>
                )}
              </div>
            </div>

            <div className="grid-3">
              <div className="field"><label>Start Date *</label><input className="input" type="date" required value={form.start_at} onChange={(e) => setForm({ ...form, start_at: e.target.value })} /></div>
              <div className="field"><label>End Date *</label><input className="input" type="date" required value={form.planned_end_at} onChange={(e) => setForm({ ...form, planned_end_at: e.target.value })} /></div>
              <div className="field"><label>Rate Per Day (₹)</label><input className="input" type="number" placeholder={pricingPreview ? String(pricingPreview.advertiser_price_per_day) : 'Auto'} value={form.advertiser_price_per_day} onChange={(e) => setForm({ ...form, advertiser_price_per_day: e.target.value })} /></div>
            </div>

            {pricingPreview && (
              <div className="alert-banner alert-info" style={{ fontSize: 12, marginBottom: 14 }}>
                <strong>Calculated Summary ({form.city}):</strong>{' '}
                {pricingPreview.total_valid_days} Valid Days · Rate: <strong>{formatCurrency(pricingPreview.advertiser_price_per_day)}/day</strong> (Total <strong>{formatCurrency(pricingPreview.total_advertiser_price)}</strong>)
              </div>
            )}

            <div className="grid-2">
              <div className="field">
                <label>Earning Policy Snapshot</label>
                <select className="select" value={form.earning_policy} onChange={(e) => setForm({ ...form, earning_policy: e.target.value })}>
                  <option value="ACTIVE_DAYS_ONLY">Active Days Only (Stops on Pause/Stop)</option>
                  <option value="PRORATED_HOURS">Prorated Partial Days</option>
                  <option value="FIXED_TERM">Fixed Assignment Term</option>
                </select>
              </div>
              <div className="field"><label>Special Terms</label><input className="input" value={form.special_terms} onChange={(e) => setForm({ ...form, special_terms: e.target.value })} /></div>
            </div>

            <div className="field">
              <label>7. Assign {form.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : 'E-Rickshaw'} ({form.vehicle_ids.length} selected · {eligibleFreeVehicles.length} available)</label>
              {eligibleFreeVehicles.length === 0 ? (
                <div className="alert-banner alert-info" style={{ margin: 0 }}>
                  No free approved vehicles in category {form.vehicle_category}. Expire, complete, or stop an active ad first.
                </div>
              ) : (
                <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 10, padding: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 8 }}>
                  {eligibleFreeVehicles.map((v) => (
                    <label key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, padding: 8, borderRadius: 8, border: `1px solid ${form.vehicle_ids.includes(v.id) ? 'var(--accent-coral)' : 'var(--border-subtle)'}`, background: form.vehicle_ids.includes(v.id) ? 'var(--light-pink)' : 'var(--surface-muted)', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.vehicle_ids.includes(v.id)} onChange={() => toggleVehicleSelection(v.id)} />
                      <span>
                        <strong>{v.vehicle_code}</strong> ({v.registration_number})
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{v.partner_name} · {v.city}</div>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {busyVehicles.length > 0 && (
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                  Busy vehicles (blocked from second shop):{' '}
                  {busyVehicles.slice(0, 4).map((bv) => `${bv.vehicle_code} (${bv.active_client_name || 'Active'})`).join(', ')}
                  {busyVehicles.length > 4 ? ` +${busyVehicles.length - 4} more` : ''}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={closeActionPage}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={form.vehicle_ids.length === 0 || form.ad_spaces.length === 0}>
                Confirm & Assign Advertisement
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const { visible: visibleAssignments, total: totalAssignments } = getVisibleLatest(assignments, showAll);
  const runningCount = assignments.filter((a) => getEffectiveAssignmentStatus(a) === 'ACTIVE').length;
  const pausedCount = assignments.filter((a) => a.status === 'PAUSED').length;
  const freeFleetCount = allVehicles.filter((v) => v.approval_status === 'APPROVED' && !v.active_assignment_id).length;
  const hasFilters = Boolean(filterCity || filterCategory || filterStatus);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 className="card-title" style={{ margin: 0 }}>Ad Assignments</h3>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            One shop/company per vehicle · Multiple ad spaces per vehicle · Live validity & rate tracking
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={handleExpireOverdue}>Expire Overdue Ads</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setActionPage({ type: 'create' });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            + Assign Advertisement
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">Running Ads</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{runningCount}</div>
          <div className="stat-sub">Active vehicle placements</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Paused Ads</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{pausedCount}</div>
          <div className="stat-sub">Awaiting resume or completion</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Free Approved Fleet</div>
          <div className="stat-value" style={{ color: 'var(--primary-mauve)' }}>{freeFleetCount}</div>
          <div className="stat-sub">Ready for new assignment</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Assignments</div>
          <div className="stat-value">{assignments.length}</div>
          <div className="stat-sub">Latest 5 displayed below</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: 12 }}>
        <select className="select" style={{ width: 'auto' }} value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
          <option value="">All Vehicle Categories</option>
          <option value="E_RICKSHAW">E-Rickshaw</option>
          <option value="TAXI_CAB">Taxi / Cab</option>
        </select>
        <select className="select" style={{ width: 'auto' }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PAUSED">PAUSED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="STOPPED">STOPPED</option>
          <option value="EXPIRED">EXPIRED</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setFilterCity('');
              setFilterCategory('');
              setFilterStatus('');
            }}
          >
            Reset Filters
          </button>
        )}
        <span className="badge badge-purple" style={{ marginLeft: 'auto' }}>
          {assignments.length} assignment{assignments.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading && assignments.length > 0 && <AdminLoader compact label="Refreshing ad assignments..." />}

      {loading && assignments.length === 0 ? (
        <AdminLoader label="Fetching advertisement assignments..." />
      ) : (
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Client</th>
              <th>Vehicle</th>
              <th>Ad Spaces</th>
              <th>Schedule</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleAssignments.length === 0 ? (
              <tr><td colSpan={7} className="empty-state">No ad assignments match the selected filters.</td></tr>
            ) : (
              visibleAssignments.map((a) => (
                <tr
                  key={a.id}
                  onClick={() => setDetailModalRow(a)}
                  style={{ cursor: 'pointer' }}
                  title="Click to view full assignment details"
                >
                  <td>
                    <strong style={{ color: 'var(--primary-mauve)' }}>{a.assignment_code}</strong>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{a.client_name}</div>
                  </td>
                  <td>
                    <strong>{a.registration_number}</strong>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 160 }}>
                      {(a.ad_spaces || []).map((sp) => (
                        <span key={sp} className="badge badge-blue" style={{ fontSize: 10.5 }} title={sp}>
                          {formatShortAdSpace(sp)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    <div style={{ fontWeight: 600 }}>
                      {formatDate(a.start_at)} → {formatDate(a.actual_end_at || a.planned_end_at)}
                    </div>
                  </td>
                  <td>
                    <AssignmentStatusBadge status={getEffectiveAssignmentStatus(a)} />
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                      <ActionMenu
                        items={[
                          { key: 'history', icon: '📜', tone: 'purple', label: 'History', onClick: () => openHistoryPage(a) },
                          ['ACTIVE', 'PAUSED'].includes(a.status) && {
                            key: 'spaces',
                            icon: '🧩',
                            tone: 'coral',
                            label: 'Edit Spaces',
                            onClick: () => {
                              setEditSpacesSelection(a.ad_spaces || []);
                              setActionPage({ type: 'spaces', assignment: a });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          },
                          ['ACTIVE', 'PAUSED'].includes(a.status) && {
                            key: 'verify',
                            icon: '📸',
                            tone: 'success',
                            label: 'Verify Cover',
                            onClick: () => {
                              setActionPage({ type: 'verify', assignment: a });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          },
                          a.status === 'ACTIVE' && { key: 'pause', icon: '⏸️', tone: 'warning', label: 'Pause', onClick: () => { setActionPage({ type: 'state', assignment: a, action: 'PAUSE' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          a.status === 'ACTIVE' && { key: 'complete', icon: '✅', tone: 'success', label: 'Complete', onClick: () => { setActionPage({ type: 'state', assignment: a, action: 'COMPLETE' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          a.status === 'PAUSED' && { key: 'resume', icon: '▶️', tone: 'success', label: 'Resume', onClick: () => { setActionPage({ type: 'state', assignment: a, action: 'RESUME' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          ['ACTIVE', 'PAUSED'].includes(a.status) && { key: 'stop', icon: '⏹️', tone: 'warning', label: 'Stop', onClick: () => { setActionPage({ type: 'state', assignment: a, action: 'STOP' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          { key: 'delete', icon: '🗑️', label: 'Delete Assignment', danger: true, onClick: () => { setActionPage({ type: 'delete', assignment: a }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                        ]}
                      />
                    </td>
                  </tr>
                ))
            )}
          </tbody>
        </table>
      </div>
      )}

      {detailModalRow && (() => {
        const a = detailModalRow;
        const totalDays = Number(a.total_valid_days || 0);
        const doneDays = Number(a.completed_days || 0);
        const pct = totalDays > 0 ? Math.min(100, Math.round((doneDays / totalDays) * 100)) : 0;
        return (
          <div className="modal-backdrop" onClick={() => setDetailModalRow(null)}>
            <div className="modal-box" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0 }}>{a.assignment_code} — {a.client_name}</h3>
                  <span className="badge badge-purple">{a.city || 'Lucknow'}</span>
                  <AssignmentStatusBadge status={getEffectiveAssignmentStatus(a)} />
                </div>
                <button type="button" className="btn btn-sm" onClick={() => setDetailModalRow(null)}>Close</button>
              </div>

              <div className="grid-2" style={{ gap: 12, marginBottom: 14 }}>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Vehicle & Category</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                    <strong>{a.registration_number}</strong>
                    <span className={`badge ${a.vehicle_category === 'TAXI_CAB' ? 'badge-blue' : 'badge-green'}`} style={{ fontSize: 10.5 }}>
                      {a.vehicle_category === 'TAXI_CAB' ? 'Taxi/Cab' : 'E-Rickshaw'}
                    </span>
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Driver Name</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>{a.partner_name || '—'}</div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Schedule & Progress</div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>
                    {formatDate(a.start_at)} → {formatDate(a.actual_end_at || a.planned_end_at)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                    <div style={{ flex: 1, height: 6, borderRadius: 999, background: 'var(--light-mauve)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary-mauve), var(--accent-coral))' }} />
                    </div>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700 }}>{doneDays}/{totalDays}d</span>
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Rate Per Day</div>
                  <div style={{ fontSize: 14, marginTop: 4 }}>
                    <strong>{formatCurrency(a.advertiser_price_per_day)}/day</strong>
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Ad Spaces</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                    {(a.ad_spaces || []).map((sp) => (
                      <span key={sp} className="badge badge-blue" style={{ fontSize: 11 }}>{sp}</span>
                    ))}
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Verification & GPS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6, alignItems: 'center' }}>
                    {a.physical_verified
                      ? <span className="badge badge-green">Cover Verified</span>
                      : <span className="badge badge-amber">Pending Photo</span>}
                    <GpsFreshnessBadge freshness={a.gps_freshness} showTime={false} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {!loading && (
        <AdminLatestFooter total={totalAssignments} showAll={showAll} onToggle={() => setShowAll((s) => !s)} noun="assignments" />
      )}
    </div>
  );
}
