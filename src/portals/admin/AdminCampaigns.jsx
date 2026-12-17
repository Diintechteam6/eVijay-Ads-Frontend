import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, formatCurrency, formatDate, getStoredSession, uploadImageFile } from '../../lib/api';
import { ApprovalBadge } from '../../components/Badges';
import { ActionMenu, AdminConfirmPage, AdminLatestFooter, AdminLoader, AdminSubPageHeader } from '../../components/AdminUi';
import { getVisibleLatest } from '../../lib/adminHelpers';
import { getAreasForCity, getCitiesForState, getStateForCity, INDIA_STATES, INDIA_STATES_AND_CITIES } from '../../lib/indiaLocations';

function parseTargetGroups(cityText) {
  const raw = String(cityText || '').trim();
  if (!raw) return [{ state: '—', cities: '—' }];

  const segments = raw.split('|').map((s) => s.trim()).filter(Boolean);
  const grouped = [];
  for (const seg of segments) {
    const match = seg.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (match) {
      grouped.push({ state: match[2].trim(), cities: match[1].trim() });
    }
  }
  if (grouped.length > 0) return grouped;

  const lower = raw.toLowerCase();
  const matchedState = INDIA_STATES.find((st) => lower.includes(st.toLowerCase()));
  if (matchedState) return [{ state: matchedState, cities: raw }];
  for (const [st, cities] of Object.entries(INDIA_STATES_AND_CITIES)) {
    if (cities.some((ct) => lower.includes(ct.toLowerCase()))) {
      return [{ state: st, cities: raw }];
    }
  }
  if (lower.includes('motihari') || lower.includes('muzaffarpur') || lower.includes('patna')) {
    return [{ state: 'Bihar', cities: raw }];
  }
  const fallback = getStateForCity(raw);
  return [{ state: fallback || '—', cities: raw }];
}

export default function AdminCampaigns() {
  const adminUser = getStoredSession('ADMIN')?.user;
  const assignedState = adminUser?.assigned_state || '';
  const assignedCity = adminUser?.assigned_city || '';
  const stateCityOptions = assignedCity
    ? [assignedCity]
    : (assignedState
      ? getCitiesForState(assignedState)
      : Array.from(new Set(Object.values(INDIA_STATES_AND_CITIES).flat())).sort());
  const [campaigns, setCampaigns] = useState([]);
  const [clients, setClients] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [renderNowMs] = useState(() => Date.now());
  const [broadcastModal, setBroadcastModal] = useState(null); // null | { type: 'send' | 'schedule', broadcast }
  const [partnerRateInput, setPartnerRateInput] = useState('75');
  const [scheduleForm, setScheduleForm] = useState({
    install_date_time: '',
    install_state: '',
    install_city: '',
    install_area: '',
    install_location: '',
    install_notes: ''
  });
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [actionPage, setActionPage] = useState(null); // null | { type: 'details' | 'delete', campaign, data?, detailLoading? }
  const [showCreate, setShowCreate] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    client_id: '',
    name: '',
    objective: '',
    city: assignedCity || (assignedState ? (getCitiesForState(assignedState)[0] || '') : 'Lucknow'),
    target_areas: '',
    start_date: '2026-12-01',
    end_date: '2026-12-31',
    target_vehicle_capacity: 15,
    billing_model: 'PER_VEHICLE_PER_DAY',
    client_billing_rate: 180,
    campaign_budget: 81000,
    default_partner_daily_rate: 75,
    vehicle_photo_1: null,
    vehicle_photo_2: null,
    vehicle_number: '',
    creative_title: '',
    creative_artwork: '',
    cover_size: '12-inch Rear Stepney Cover',
    material: 'Weatherproof Vinyl Flex',
    print_vendor: ''
  });

  const [creativeForm, setCreativeForm] = useState({
    title: '',
    version: 'v1.0',
    artwork: '',
    cover_size: '12-inch Rear Stepney Cover',
    material: 'Weatherproof Vinyl Flex',
    print_vendor: '',
    production_batch: '',
    installation_notes: ''
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cm, cl, br, vh, asn] = await Promise.all([
        apiRequest('ADMIN', '/api/admin/campaigns'),
        apiRequest('ADMIN', '/api/admin/clients'),
        apiRequest('ADMIN', '/api/admin/broadcasts').catch(() => ({ broadcasts: [] })),
        apiRequest('ADMIN', '/api/admin/vehicles').catch(() => ({ vehicles: [] })),
        apiRequest('ADMIN', '/api/admin/assignments').catch(() => ({ assignments: [] }))
      ]);
      setCampaigns(cm.campaigns || []);
      setClients(cl.clients || []);
      setBroadcasts(br.broadcasts || []);
      setVehicles(vh.vehicles || []);
      setAssignments(asn.assignments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  function closeActionPage() {
    setActionPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function openCampaignPage(camp) {
    setError('');
    setActionPage({ type: 'details', campaign: camp, data: null, detailLoading: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await apiRequest('ADMIN', `/api/admin/campaigns/${camp.id}`);
      setActionPage({ type: 'details', campaign: res.campaign, data: res, detailLoading: false });
    } catch (err) {
      setError(err.message);
      setActionPage(null);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('ADMIN', '/api/admin/campaigns'),
      apiRequest('ADMIN', '/api/admin/clients'),
      apiRequest('ADMIN', '/api/admin/broadcasts').catch(() => ({ broadcasts: [] }))
    ]).then(([cm, cl, br]) => {
      if (!active) return;
      setCampaigns(cm.campaigns || []);
      setClients(cl.clients || []);
      setBroadcasts(br.broadcasts || []);
    }).catch((err) => {
      if (active) setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    const brTimer = setInterval(() => {
      apiRequest('ADMIN', '/api/admin/broadcasts')
        .then((br) => {
          if (active && br?.broadcasts) setBroadcasts(br.broadcasts);
        })
        .catch(() => {});
    }, 10000);
    return () => {
      active = false;
      clearInterval(brTimer);
    };
  }, []);

  async function confirmDeleteCampaign(camp) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/campaigns/${camp.id}`, { method: 'DELETE' });
      setMsg(`Deleted campaign ${camp.name} (${camp.campaign_code})`);
      setActionPage(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateCampaign(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const initialArtworkUrl = form.creative_title && form.creative_artwork
        ? await uploadImageFile('ADMIN', form.creative_artwork, { category: 'creatives', prefix: form.creative_title || 'creative', maxSize: 1400 })
        : undefined;
      const payload = {
        client_id: form.client_id,
        name: form.name,
        objective: form.vehicle_number ? `Vehicle: ${form.vehicle_number}` : form.objective,
        city: form.city,
        target_areas: form.target_areas,
        start_date: form.start_date,
        end_date: form.end_date,
        status: 'ACTIVE',
        target_vehicle_capacity: Number(form.target_vehicle_capacity),
        billing_model: form.billing_model,
        default_partner_daily_rate: Number(form.default_partner_daily_rate),
        vehicle_number: form.vehicle_number || undefined,
        initial_creative: form.creative_title ? {
          title: form.creative_title,
          artwork: initialArtworkUrl || undefined,
          cover_size: form.cover_size,
          material: form.material,
          print_vendor: form.print_vendor
        } : undefined
      };
      const res = await apiRequest('ADMIN', '/api/admin/campaigns', { method: 'POST', body: payload });
      setMsg(`Campaign ${res.campaign.campaign_code} created!`);
      setShowCreate(false);
      setForm((prev) => ({ ...prev, vehicle_number: '' }));
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddCreative(e) {
    e.preventDefault();
    const targetCampaign = actionPage?.data?.campaign || actionPage?.campaign;
    if (!targetCampaign) return;
    try {
      const artworkUrl = creativeForm.artwork
        ? await uploadImageFile('ADMIN', creativeForm.artwork, { category: 'creatives', prefix: creativeForm.title || 'creative', maxSize: 1400 })
        : '';
      await apiRequest('ADMIN', `/api/admin/campaigns/${targetCampaign.id}/creatives`, {
        method: 'POST',
        body: { ...creativeForm, artwork: artworkUrl || undefined }
      });
      setMsg('Creative added to campaign');
      setCreativeForm({ title: '', version: 'v1.0', artwork: '', cover_size: '12-inch Rear Stepney Cover', material: 'Weatherproof Vinyl Flex', print_vendor: '', production_batch: '', installation_notes: '' });
      openCampaignPage(targetCampaign);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  if (actionPage?.type === 'delete') {
    const c = actionPage.campaign;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Campaign"
          title={`Delete ${c.name}?`}
          subtitle={`Campaign Code: ${c.campaign_code} · Client: ${c.client_name}`}
          backLabel="← Back to Campaigns"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={c.status} />}
          noticeTone="danger"
          notice="This removes the campaign and its stepney cover creatives if no active vehicle assignments are running."
          details={[
            { label: 'City', value: c.city },
            { label: 'Duration', value: `${formatDate(c.start_date)} → ${formatDate(c.end_date)}` },
            { label: 'Running Vehicles', value: `${c.running_count} / ${c.target_vehicle_capacity}` },
            { label: 'Budget', value: formatCurrency(c.campaign_budget) }
          ]}
          confirmLabel="Permanently Delete Campaign"
          confirmTone="danger"
          onConfirm={() => confirmDeleteCampaign(c)}
        />
      </>
    );
  }

  if (actionPage?.type === 'details') {
    const selected = actionPage.data;
    const c = selected?.campaign || actionPage.campaign;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        {msg && <div className="alert-banner alert-success">{msg}</div>}

        <AdminSubPageHeader
          eyebrow="Campaign & Creatives Page"
          title={`${c.name} (${c.campaign_code})`}
          subtitle={`Client: ${c.client_name || ''} · City: ${c.city} · Objective: ${c.objective || 'N/A'}`}
          backLabel="← Back to Campaigns"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={c.status} />}
        />

        {actionPage.detailLoading || !selected ? (
          <AdminLoader variant="detail" label={`Loading ${c.name} creatives & fleet...`} />
        ) : (
          <div className="card">
            <div className="grid-2">
              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Stepney Cover Creatives ({selected.creatives.length})</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                  {selected.creatives.map((cr) => (
                    <div key={cr.id} style={{ display: 'flex', gap: 12, padding: 10, border: '1px solid var(--border)', borderRadius: 10, alignItems: 'center' }}>
                      {cr.artwork_url && <img src={apiUrl(cr.artwork_url)} alt={cr.title} style={{ width: 64, height: 64, borderRadius: 8, objectFit: 'cover' }} />}
                      <div style={{ fontSize: 12 }}>
                        <div style={{ fontWeight: 700 }}>{cr.creative_code} · {cr.title} ({cr.version})</div>
                        <div>{cr.cover_size} · {cr.material}</div>
                        <div style={{ color: 'var(--text-muted)' }}>Vendor: {cr.print_vendor || 'N/A'} · Batch: {cr.production_batch || 'N/A'}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddCreative} style={{ background: 'var(--surface-muted)', padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Upload Creative & Production Details</div>
                  <div className="grid-2">
                    <div className="field"><label>Creative Title *</label><input className="input" required value={creativeForm.title} onChange={(e) => setCreativeForm({ ...creativeForm, title: e.target.value })} /></div>
                    <div className="field"><label>Version</label><input className="input" value={creativeForm.version} onChange={(e) => setCreativeForm({ ...creativeForm, version: e.target.value })} /></div>
                    <div className="field"><label>Print Vendor</label><input className="input" value={creativeForm.print_vendor} onChange={(e) => setCreativeForm({ ...creativeForm, print_vendor: e.target.value })} /></div>
                    <div className="field"><label>Artwork Image</label><input className="input" type="file" accept="image/*" onChange={(e) => {
                      if (e.target.files?.[0]) setCreativeForm({ ...creativeForm, artwork: e.target.files[0] });
                    }} /></div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">Add Creative</button>
                </form>
              </div>

              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: 14 }}>Assigned Vehicles ({selected.assignments.length})</h4>
                <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead><tr><th>Vehicle</th><th>Partner</th><th>Rate</th><th>Status</th><th>GPS</th></tr></thead>
                    <tbody>
                      {selected.assignments.map((a) => (
                        <tr key={a.id}>
                          <td><strong>{a.vehicle_code}</strong><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.registration_number}</div></td>
                          <td>{a.partner_name}</td>
                          <td>{formatCurrency(a.partner_daily_rate)}/d</td>
                          <td><ApprovalBadge status={a.status} /></td>
                          <td><span className="badge badge-slate">{a.gps_freshness?.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  async function handleSendBroadcast(e) {
    e.preventDefault();
    if (!broadcastModal?.broadcast) return;
    setError('');
    setMsg('');
    const fullInstallLocation = [
      scheduleForm.install_city,
      scheduleForm.install_state
    ]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join(', ');
    try {
      const res = await apiRequest('ADMIN', `/api/admin/broadcasts/${broadcastModal.broadcast.id}/send`, {
        method: 'POST',
        body: {
          partner_daily_rate: Number(partnerRateInput) || 75,
          install_location: fullInstallLocation,
          install_notes: scheduleForm.install_notes
        }
      });
      setMsg(`Request sent to ${res.partners_notified || 0} verified Partner App users!`);
      setBroadcastModal(null);
      setScheduleForm({ install_date_time: '', install_state: '', install_city: '', install_area: '', install_location: '', install_notes: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleScheduleBroadcast(e) {
    e.preventDefault();
    if (!broadcastModal?.broadcast) return;
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/broadcasts/${broadcastModal.broadcast.id}/schedule`, {
        method: 'POST',
        body: scheduleForm
      });
      setMsg('Banner installation schedule notification sent to all accepted partners!');
      setBroadcastModal(null);
      setScheduleForm({ install_date_time: '', install_location: '', install_notes: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const { visible: visibleCampaigns, total: totalCampaigns } = getVisibleLatest(campaigns, showAll);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      {broadcasts.length > 0 && (
        <div className="card" style={{ marginBottom: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>Paid Client Requests & Partner Broadcasts ({broadcasts.length})</h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Send incoming paid requests to E-Rickshaw partners (first-come, first-serve) and share banner installation schedules.</div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Client & Campaign</th>
                  <th>Target State & Cities</th>
                  <th>E-Rickshaws</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {broadcasts.slice(0, 8).map((b) => (
                  <tr
                    key={b.id}
                    style={{ cursor: 'pointer' }}
                    title="Click to view full shop & request details"
                    onClick={() => setBroadcastModal({ type: 'details', broadcast: b })}
                  >
                    <td><strong>{b.broadcast_code}</strong></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{b.campaign_title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{b.client_name} · {b.duration_days} Days</div>
                    </td>
                    <td>
                      {(() => {
                        const groups = parseTargetGroups(b.city);
                        const preview = groups.slice(0, 2);
                        const extraCount = groups.length - 2;
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {preview.map((grp, idx) => (
                              <div key={`${grp.state}-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span className="badge badge-purple">🏛️ {grp.state}</span>
                                <span style={{ fontWeight: 600, fontSize: 12.5 }}>📍 {grp.cities}</span>
                              </div>
                            ))}
                            {extraCount > 0 && (
                              <div>
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  style={{ padding: '2px 9px', fontSize: 11, fontWeight: 700, color: '#542B4B' }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setBroadcastModal({ type: 'locations', broadcast: b });
                                  }}
                                >
                                  + {extraCount} more (View All {groups.length} States)
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td>
                      <strong>{b.accepted_count} / {b.vehicles_needed}</strong> accepted
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{b.slots_remaining} slots left</div>
                    </td>
                    <td>{b.total_paid_credits} Credits</td>
                    <td>
                      <span className={`badge ${b.status === 'SCHEDULED' ? 'badge-green' : b.status === 'FILLED' ? 'badge-purple' : b.status === 'BROADCASTED' ? 'badge-blue' : 'badge-amber'}`}>
                        {b.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                        {b.status === 'PENDING_BROADCAST' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => {
                              setPartnerRateInput(String(b.partner_daily_rate || 75));
                              setScheduleForm({
                                install_date_time: b.install_date_time || '',
                                install_state: '',
                                install_city: '',
                                install_area: '',
                                install_location: b.install_location || '',
                                install_notes: b.install_notes || ''
                              });
                              setBroadcastModal({ type: 'send', broadcast: b });
                            }}
                          >
                            Send to Partners
                          </button>
                        )}
                        {b.accepted_count > 0 && (
                          <button
                            type="button"
                            className="btn btn-sm btn-mauve"
                            onClick={() => {
                              setScheduleForm({
                                install_date_time: b.install_date_time || '',
                                install_state: '',
                                install_city: '',
                                install_area: '',
                                install_location: b.install_location || '',
                                install_notes: b.install_notes || ''
                              });
                              setBroadcastModal({ type: 'schedule', broadcast: b });
                            }}
                          >
                            {b.status === 'SCHEDULED' ? 'Update Schedule' : 'Send Install Schedule'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 className="card-title" style={{ margin: 0 }}>Campaigns & Stepney Cover Creatives</h3>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Each campaign belongs to one client. Partner daily rate is configured independently from client billing.</div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Campaign</button>
      </div>

      {loading && campaigns.length > 0 && <AdminLoader compact label="Refreshing campaigns..." />}
      {loading && campaigns.length === 0 ? (
        <AdminLoader label="Fetching campaigns & creatives..." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Campaign</th>
                <th>City</th>
                <th>Partner Rate</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleCampaigns.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.campaign_code}</strong></td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{c.name}</div>
                  </td>
                  <td>{c.city}</td>
                  <td>{formatCurrency(c.default_partner_daily_rate)}/day</td>
                  <td><ApprovalBadge status={c.status} /></td>
                  <td>
                    <ActionMenu
                      items={[
                        { key: 'details', icon: '🎨', tone: 'purple', label: 'Details & Creatives', onClick: () => openCampaignPage(c) },
                        { key: 'delete', icon: '🗑️', label: 'Delete Campaign', danger: true, onClick: () => { setActionPage({ type: 'delete', campaign: c }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && (
        <AdminLatestFooter total={totalCampaigns} showAll={showAll} onToggle={() => setShowAll((s) => !s)} noun="campaigns" />
      )}

      {showCreate && (() => {
        const baseCityAreas = getAreasForCity(form.city);
        const dynamicAreas = [
          ...campaigns
            .filter((c) => !form.city || String(c.city || '').trim().toLowerCase() === String(form.city).trim().toLowerCase())
            .flatMap((c) => String(c.target_areas || '').split(/[,&/|]+/).map((s) => s.trim()).filter(Boolean)),
          ...vehicles
            .filter((v) => !form.city || String(v.city || '').trim().toLowerCase() === String(form.city).trim().toLowerCase())
            .flatMap((v) => String(v.operating_zone || '').split(/[,&/|]+/).map((s) => s.trim()).filter(Boolean))
        ];
        const cityAreas = Array.from(new Set([...baseCityAreas, ...dynamicAreas]));
        const areaTokens = String(form.target_areas || '')
          .split(/[,&/|]+/)
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const activeAsnByVehicle = new Map();
        for (const a of assignments) {
          if (a.status === 'ACTIVE' && a.vehicle_id) {
            const endMs = a.planned_end_at ? new Date(a.planned_end_at).getTime() : null;
            const daysLeft = endMs ? Math.ceil((endMs - renderNowMs) / 86400000) : null;
            activeAsnByVehicle.set(String(a.vehicle_id), { ...a, daysLeft });
          }
        }
        const cityVehicles = vehicles
          .filter((v) => {
            if (v.approval_status !== 'APPROVED') return false;
            if (form.city && String(v.city || '').trim().toLowerCase() !== String(form.city).trim().toLowerCase()) return false;
            return true;
          })
          .map((v) => {
            const activeAsn = activeAsnByVehicle.get(String(v.id)) || null;
            const isFree = !activeAsn && v.ad_state !== 'RUNNING';
            const daysLeft = activeAsn?.daysLeft ?? null;
            const endingSoon = !isFree && daysLeft !== null && daysLeft <= 2;
            const sortRank = isFree ? 0 : (endingSoon ? 1 : 2);
            return { ...v, activeAsn, isFree, endingSoon, daysLeft, sortRank };
          })
          .sort((a, b) => a.sortRank - b.sortRank || (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

        const exactAreaVehicles = areaTokens.length > 0
          ? cityVehicles.filter((v) => {
              const vz = String(v.operating_zone || '').trim().toLowerCase();
              return vz && areaTokens.some((tok) => vz.includes(tok) || tok.includes(vz));
            })
          : cityVehicles;
        const showingCityFallback = areaTokens.length > 0 && exactAreaVehicles.length === 0 && cityVehicles.length > 0;
        const areaVehicles = showingCityFallback ? cityVehicles : exactAreaVehicles;

        const areaCampaigns = campaigns.filter((c) => {
          if (form.city && String(c.city || '').trim().toLowerCase() !== String(form.city).trim().toLowerCase()) return false;
          if (areaTokens.length > 0) {
            const areaText = String(c.target_areas || c.city || '').toLowerCase();
            return areaTokens.some((tok) => areaText.includes(tok));
          }
          return true;
        });

        return (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 740, padding: '18px 22px', overflowY: 'visible' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>Create Campaign</h3>
              <button type="button" className="btn btn-sm" onClick={() => { setShowCreate(false); setSelectedCampaignId(''); }}>Close</button>
            </div>
            <form onSubmit={handleCreateCampaign}>
              <div className="grid-2" style={{ gap: '8px 14px' }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>1. City *</label>
                  <select
                    className="select"
                    required
                    disabled={Boolean(assignedCity)}
                    value={form.city}
                    onChange={(e) => {
                      setSelectedCampaignId('');
                      setForm({ ...form, city: e.target.value, target_areas: '', vehicle_number: '' });
                    }}
                  >
                    <option value="">Select City</option>
                    {stateCityOptions.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>2. Select Area / Zone *</label>
                  <select
                    className="select"
                    required
                    value={form.target_areas}
                    onChange={(e) => {
                      setSelectedCampaignId('');
                      setForm({ ...form, target_areas: e.target.value, vehicle_number: '' });
                    }}
                  >
                    <option value="">Select Area / Zone</option>
                    {cityAreas.map((ar) => <option key={ar} value={ar}>{ar}</option>)}
                  </select>
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label>3. Select Campaign in Area</label>
                  <select
                    className="select"
                    value={selectedCampaignId}
                    onChange={(e) => {
                      const campId = e.target.value;
                      setSelectedCampaignId(campId);
                      const selectedCamp = areaCampaigns.find((c) => String(c.id) === String(campId));
                      if (!selectedCamp) return;
                      const linkedAsn = assignments.find((a) => String(a.campaign_id) === String(selectedCamp.id) && a.registration_number);
                      const objMatch = String(selectedCamp.objective || '').match(/Vehicle:\s*([A-Z0-9-]+)/i);
                      const autoVehicle = linkedAsn?.registration_number || objMatch?.[1] || areaVehicles.find((v) => v.isFree)?.registration_number || areaVehicles[0]?.registration_number || form.vehicle_number || '';
                      setForm((prev) => ({
                        ...prev,
                        client_id: selectedCamp.client_id ? String(selectedCamp.client_id) : prev.client_id,
                        name: selectedCamp.name || prev.name,
                        start_date: selectedCamp.start_date ? String(selectedCamp.start_date).slice(0, 10) : prev.start_date,
                        end_date: selectedCamp.end_date ? String(selectedCamp.end_date).slice(0, 10) : prev.end_date,
                        default_partner_daily_rate: selectedCamp.default_partner_daily_rate ?? prev.default_partner_daily_rate,
                        vehicle_number: autoVehicle
                      }));
                    }}
                  >
                    <option value="">
                      {areaCampaigns.length > 0
                        ? `Select from ${areaCampaigns.length} campaign(s)...`
                        : `No campaigns in ${form.target_areas || form.city || 'area'}`}
                    </option>
                    {areaCampaigns.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.campaign_code})</option>
                    ))}
                  </select>
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label>4. Select Vehicle ({showingCityFallback ? form.city : 'Area'}: {areaVehicles.length})</label>
                  <select
                    className="select"
                    value={form.vehicle_number}
                    onChange={(e) => setForm((prev) => ({ ...prev, vehicle_number: e.target.value }))}
                  >
                    <option value="">
                      {areaVehicles.length > 0
                        ? 'Select vehicle (Free at top)...'
                        : 'No approved vehicles in this city/area'}
                    </option>
                    {areaVehicles.map((v) => {
                      const statusLabel = v.isFree
                        ? 'Free'
                        : v.endingSoon
                          ? `Ends in ${Math.max(0, v.daysLeft)}d`
                          : `Busy${v.activeAsn?.campaign_name ? ` (${v.activeAsn.campaign_name})` : ''}`;
                      return (
                        <option key={v.id} value={v.registration_number}>
                          {v.registration_number} · {v.partner_name} [{statusLabel}]
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Client *</label>
                  <select className="select" required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
                    <option value="">Select client...</option>
                    {clients.map((cl) => <option key={cl.id} value={cl.id}>{cl.company_name} ({cl.client_code})</option>)}
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Campaign Name *</label>
                  <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Start Date *</label>
                  <input className="input" type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>End Date *</label>
                  <input className="input" type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Client Billing Model</label>
                  <select className="select" value={form.billing_model} onChange={(e) => setForm({ ...form, billing_model: e.target.value })}>
                    <option value="PER_VEHICLE_PER_DAY">Per Vehicle Per Day</option>
                    <option value="FIXED_PACKAGE">Fixed Package</option>
                    <option value="NEGOTIATED">Negotiated Amount</option>
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Partner Rate Per Day (₹)</label>
                  <input className="input" type="number" value={form.default_partner_daily_rate} onChange={(e) => setForm({ ...form, default_partner_daily_rate: e.target.value })} />
                </div>

                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Vehicle Number</label>
                  <input
                    className="input"
                    value={form.vehicle_number}
                    onChange={(e) => setForm({ ...form, vehicle_number: e.target.value.toUpperCase() })}
                    placeholder="Auto-filled or type e.g. UP32ER9999"
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn" onClick={() => { setShowCreate(false); setSelectedCampaignId(''); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Save Campaign</button>
                </div>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {broadcastModal?.type === 'details' && broadcastModal.broadcast && (() => {
        const b = broadcastModal.broadcast;
        const cl = b.client_details || {};
        const groups = parseTargetGroups(b.city);
        const adLocs = Array.isArray(b.ad_locations) ? b.ad_locations : [];
        const acceptances = Array.isArray(b.acceptances) ? b.acceptances : [];
        return (
          <div className="modal-backdrop">
            <div className="modal-box" style={{ maxWidth: 720, maxHeight: '88vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <h3 style={{ margin: 0 }}>Request & Shop Details ({b.broadcast_code})</h3>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {b.campaign_title} · Created {formatDate(b.createdAt || b.created_at)}
                  </div>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => setBroadcastModal(null)}>Close</button>
              </div>

              <div className="grid-2" style={{ gap: 12, marginBottom: 12 }}>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-strong)', marginBottom: 8 }}>Shop / Client Details</div>
                  <div style={{ display: 'grid', gap: 5, fontSize: 12.5 }}>
                    <div><strong>Shop / Company:</strong> {cl.company_name || b.client_name || '—'}</div>
                    {cl.brand_name && <div><strong>Brand Name:</strong> {cl.brand_name}</div>}
                    {cl.business_category && <div><strong>Category:</strong> {cl.business_category}</div>}
                    <div><strong>Client Code:</strong> {cl.client_code || b.client_code || '—'}</div>
                    <div><strong>Contact Person:</strong> {cl.contact_name || '—'}</div>
                    <div><strong>Mobile:</strong> {cl.contact_mobile || '—'}</div>
                    {cl.contact_email && <div><strong>Email:</strong> {cl.contact_email}</div>}
                    <div><strong>Shop City:</strong> {cl.city || '—'}</div>
                    <div><strong>Shop Address:</strong> {cl.address || '—'}</div>
                    {cl.gstin && <div><strong>GSTIN:</strong> {cl.gstin}</div>}
                  </div>
                </div>

                <div style={{ padding: 12, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-strong)', marginBottom: 8 }}>Campaign Request Summary</div>
                  <div style={{ display: 'grid', gap: 5, fontSize: 12.5 }}>
                    <div><strong>Plan / Title:</strong> {b.campaign_title || '—'}</div>
                    <div><strong>Package:</strong> {b.package_name || '—'}</div>
                    <div><strong>Duration:</strong> {b.duration_days || 0} Days</div>
                    <div><strong>E-Rickshaws Needed:</strong> {b.accepted_count || 0} / {b.vehicles_needed || 0} accepted ({b.slots_remaining || 0} left)</div>
                    <div><strong>Credits Paid:</strong> {b.total_paid_credits || 0} Credits</div>
                    <div><strong>Partner Rate:</strong> {formatCurrency(b.partner_daily_rate || 75)}/day</div>
                    <div><strong>Status:</strong> <span className="badge badge-amber">{b.status}</span></div>
                    {b.install_date_time && <div><strong>Install Schedule:</strong> {b.install_date_time}</div>}
                    {b.install_location && <div><strong>Install Location:</strong> {b.install_location}</div>}
                    {b.install_notes && <div><strong>Install Notes:</strong> {b.install_notes}</div>}
                  </div>
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', marginBottom: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-strong)', marginBottom: 6 }}>Target State, Cities & Ad Areas</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {groups.map((grp, idx) => (
                    <div key={`${grp.state}-${idx}`} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
                      <span className="badge badge-purple">🏛️ {grp.state}</span>
                      <strong>📍 {grp.cities}</strong>
                    </div>
                  ))}
                  {adLocs.length > 0 && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      <strong>Selected Areas:</strong> {adLocs.join(', ')}
                    </div>
                  )}
                  {(b.notes || b.campaign_objective) && (
                    <div style={{ fontSize: 12.5, marginTop: 2 }}>
                      <strong>Request Note:</strong> {b.notes || b.campaign_objective}
                    </div>
                  )}
                  {b.design_artwork_url && (
                    <div style={{ marginTop: 4 }}>
                      <a href={apiUrl(b.design_artwork_url)} target="_blank" rel="noreferrer" className="btn btn-sm">
                        View Uploaded Banner / Artwork
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {acceptances.length > 0 && (
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-strong)', marginBottom: 6 }}>
                    Accepted Partners ({acceptances.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                    {acceptances.map((a) => (
                      <div key={a.id}>
                        <strong>{a.partner_name}</strong> ({a.partner_code}) · {a.registration_number || a.vehicle_code || '—'} · {a.partner_mobile || '—'}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                {b.status === 'PENDING_BROADCAST' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setPartnerRateInput(String(b.partner_daily_rate || 75));
                      setScheduleForm({
                        install_date_time: b.install_date_time || '',
                        install_state: '',
                        install_city: '',
                        install_area: '',
                        install_location: b.install_location || '',
                        install_notes: b.install_notes || ''
                      });
                      setBroadcastModal({ type: 'send', broadcast: b });
                    }}
                  >
                    Send to Partners
                  </button>
                )}
                <button type="button" className="btn" onClick={() => setBroadcastModal(null)}>Close</button>
              </div>
            </div>
          </div>
        );
      })()}

      {broadcastModal?.type === 'locations' && broadcastModal.broadcast && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 500, maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>All Selected States & Cities ({broadcastModal.broadcast.broadcast_code})</h3>
              <button type="button" className="btn btn-sm" onClick={() => setBroadcastModal(null)}>Close</button>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
              <strong>{broadcastModal.broadcast.campaign_title}</strong> · {broadcastModal.broadcast.client_name}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {parseTargetGroups(broadcastModal.broadcast.city).map((grp, idx) => (
                <div
                  key={`${grp.state}-${idx}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-muted)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <span className="badge badge-purple" style={{ alignSelf: 'flex-start' }}>🏛️ {grp.state}</span>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>📍 {grp.cities}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setBroadcastModal(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {broadcastModal?.type === 'send' && broadcastModal.broadcast && (() => {
        const sendCities = scheduleForm.install_state ? getCitiesForState(scheduleForm.install_state) : [];
        return (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Send Request to Verified Partners</h3>
              <button type="button" className="btn btn-sm" onClick={() => setBroadcastModal(null)}>Close</button>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
              This will notify all verified Partner App drivers. First <strong>{broadcastModal.broadcast.vehicles_needed}</strong> drivers to accept will lock the slots for <strong>{broadcastModal.broadcast.city}</strong>.
            </p>
            <form onSubmit={handleSendBroadcast}>
              <div className="field">
                <label>Partner Daily Rate (₹/day) *</label>
                <input className="input" type="number" min="1" required value={partnerRateInput} onChange={(e) => setPartnerRateInput(e.target.value)} />
              </div>
              <div className="grid-2">
                <div className="field">
                  <label>State *</label>
                  <select
                    className="select"
                    required
                    value={scheduleForm.install_state}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, install_state: e.target.value, install_city: '', install_area: '' })}
                  >
                    <option value="">Select State</option>
                    {INDIA_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>City *</label>
                  <select
                    className="select"
                    required
                    value={scheduleForm.install_city}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, install_city: e.target.value, install_area: '' })}
                  >
                    <option value="">Select City</option>
                    {sendCities.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Instructions (Optional)</label>
                <textarea
                  className="textarea"
                  rows={2}
                  value={scheduleForm.install_notes}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, install_notes: e.target.value })}
                  placeholder="Bring RC & E-Rickshaw clean for banner fitting"
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setBroadcastModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send Request Now</button>
              </div>
            </form>
          </div>
        </div>
        );
      })()}

      {broadcastModal?.type === 'schedule' && broadcastModal.broadcast && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 580 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Send Banner Installation Schedule ({broadcastModal.broadcast.accepted_count} Accepted)</h3>
              <button type="button" className="btn btn-sm" onClick={() => setBroadcastModal(null)}>Close</button>
            </div>
            <div style={{ maxHeight: 160, overflowY: 'auto', marginBottom: 12, padding: 10, borderRadius: 10, background: 'var(--surface-muted)', fontSize: 12 }}>
              {broadcastModal.broadcast.acceptances.map((a) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                  <span><strong>{a.partner_name}</strong> ({a.partner_code}) · {a.partner_mobile || '—'}</span>
                  <span style={{ color: 'var(--primary-mauve)', fontWeight: 700 }}>{a.registration_number || a.vehicle_code || 'Partner'}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleScheduleBroadcast}>
              <div className="field">
                <label>Installation Date & Time *</label>
                <input className="input" required value={scheduleForm.install_date_time} onChange={(e) => setScheduleForm({ ...scheduleForm, install_date_time: e.target.value })} placeholder="e.g. 15 Dec 2026, 10:00 AM - 1:00 PM" />
              </div>
              <div className="field">
                <label>Installation Hub / Address *</label>
                <input className="input" required value={scheduleForm.install_location} onChange={(e) => setScheduleForm({ ...scheduleForm, install_location: e.target.value })} placeholder="e.g. eVijay Ads Hub, Near Motijheel Gate, Muzaffarpur" />
              </div>
              <div className="field">
                <label>Additional Instructions (Optional)</label>
                <textarea className="textarea" rows={2} value={scheduleForm.install_notes} onChange={(e) => setScheduleForm({ ...scheduleForm, install_notes: e.target.value })} placeholder="Bring RC & E-Rickshaw clean for banner/stepney fitting" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setBroadcastModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send 2nd Notification</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
