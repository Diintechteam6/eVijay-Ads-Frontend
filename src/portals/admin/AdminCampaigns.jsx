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
  const assignedCity = getStoredSession('ADMIN')?.user?.assigned_city || '';
  const [campaigns, setCampaigns] = useState([]);
  const [clients, setClients] = useState([]);
  const [broadcasts, setBroadcasts] = useState([]);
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
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    client_id: '',
    name: '',
    objective: '',
    city: assignedCity || 'Lucknow',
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
      const [cm, cl, br] = await Promise.all([
        apiRequest('ADMIN', '/api/admin/campaigns'),
        apiRequest('ADMIN', '/api/admin/clients'),
        apiRequest('ADMIN', '/api/admin/broadcasts').catch(() => ({ broadcasts: [] }))
      ]);
      setCampaigns(cm.campaigns || []);
      setClients(cl.clients || []);
      setBroadcasts(br.broadcasts || []);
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

  function handleCampaignVehiclePhoto(field, file) {
    if (!file) return;
    setForm((prev) => ({ ...prev, [field]: file }));
  }

  async function handleCreateCampaign(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    if (!form.vehicle_photo_1 || !form.vehicle_photo_2) {
      setError('Please upload both Vehicle Photo 1 and Vehicle Photo 2.');
      return;
    }
    try {
      const [initialArtworkUrl, vehPhoto1Url, vehPhoto2Url] = await Promise.all([
        form.creative_title && form.creative_artwork
          ? uploadImageFile('ADMIN', form.creative_artwork, { category: 'creatives', prefix: form.creative_title || 'creative', maxSize: 1400 })
          : Promise.resolve(undefined),
        uploadImageFile('ADMIN', form.vehicle_photo_1, { category: 'vehicles', prefix: form.vehicle_number || 'campaign-veh-1', maxSize: 1080 }),
        uploadImageFile('ADMIN', form.vehicle_photo_2, { category: 'vehicles', prefix: `${form.vehicle_number || 'campaign-veh'}-2`, maxSize: 1080 })
      ]);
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
        vehicle_photos: [vehPhoto1Url, vehPhoto2Url].filter(Boolean),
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
      setForm((prev) => ({ ...prev, vehicle_photo_1: null, vehicle_photo_2: null, vehicle_number: '' }));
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
      scheduleForm.install_location,
      scheduleForm.install_area,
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
          install_date_time: scheduleForm.install_date_time,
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
                  <tr key={b.id}>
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
                                  onClick={() => setBroadcastModal({ type: 'locations', broadcast: b })}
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
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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

      {showCreate && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Create Campaign</h3>
              <button type="button" className="btn btn-sm" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <form onSubmit={handleCreateCampaign}>
              <div className="grid-2">
                <div className="field">
                  <label>Client *</label>
                  <select className="select" required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
                    <option value="">Select client...</option>
                    {clients.map((cl) => <option key={cl.id} value={cl.id}>{cl.company_name} ({cl.client_code})</option>)}
                  </select>
                </div>
                <div className="field"><label>Campaign Name *</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="field"><label>City *</label><input className="input" required readOnly={Boolean(assignedCity)} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                <div className="field"><label>Target Areas</label><input className="input" value={form.target_areas} onChange={(e) => setForm({ ...form, target_areas: e.target.value })} placeholder="Gomti Nagar, Hazratganj..." /></div>
                <div className="field"><label>Start Date *</label><input className="input" type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="field"><label>End Date *</label><input className="input" type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
                <div className="field">
                  <label>Client Billing Model</label>
                  <select className="select" value={form.billing_model} onChange={(e) => setForm({ ...form, billing_model: e.target.value })}>
                    <option value="PER_VEHICLE_PER_DAY">Per Vehicle Per Day</option>
                    <option value="FIXED_PACKAGE">Fixed Package</option>
                    <option value="NEGOTIATED">Negotiated Amount</option>
                  </select>
                </div>
                <div className="field"><label>Partner Rate Per Day (₹)</label><input className="input" type="number" value={form.default_partner_daily_rate} onChange={(e) => setForm({ ...form, default_partner_daily_rate: e.target.value })} /></div>
                <div className="field"><label>Vehicle Photo 1 (Front) *</label><input className="input" type="file" accept="image/*" required onChange={(e) => handleCampaignVehiclePhoto('vehicle_photo_1', e.target.files?.[0])} /></div>
                <div className="field"><label>Vehicle Photo 2 (Back) *</label><input className="input" type="file" accept="image/*" required onChange={(e) => handleCampaignVehiclePhoto('vehicle_photo_2', e.target.files?.[0])} /></div>
              </div>
              <div className="field">
                <label>Vehicle Number</label>
                <input
                  className="input"
                  value={form.vehicle_number}
                  onChange={(e) => setForm({ ...form, vehicle_number: e.target.value.toUpperCase() })}
                  placeholder="e.g. UP32ER9999"
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                <button type="button" className="btn" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Campaign</button>
              </div>
            </form>
          </div>
        </div>
      )}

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
        const sendAreas = scheduleForm.install_city ? getAreasForCity(scheduleForm.install_city) : [];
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
              <div className="grid-2">
                <div className="field">
                  <label>Partner Daily Rate (₹/day) *</label>
                  <input className="input" type="number" min="1" required value={partnerRateInput} onChange={(e) => setPartnerRateInput(e.target.value)} />
                </div>
                <div className="field">
                  <label>Installation Date & Time *</label>
                  <input
                    className="input"
                    required
                    value={scheduleForm.install_date_time}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, install_date_time: e.target.value })}
                    placeholder="e.g. 16 Dec 2026, 10:00 AM"
                  />
                </div>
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
                <div className="field">
                  <label>Area / Zone *</label>
                  <input
                    className="input"
                    required
                    list="send-broadcast-area-options"
                    value={scheduleForm.install_area}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, install_area: e.target.value })}
                    placeholder="Select or type area"
                  />
                  <datalist id="send-broadcast-area-options">
                    {sendAreas.map((ar) => <option key={ar} value={ar} />)}
                  </datalist>
                </div>
                <div className="field">
                  <label>Installation Location / Hub Address *</label>
                  <input
                    className="input"
                    required
                    value={scheduleForm.install_location}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, install_location: e.target.value })}
                    placeholder="e.g. Near Town Hall Gate"
                  />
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
