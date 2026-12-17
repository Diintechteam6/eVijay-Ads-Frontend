import { useCallback, useEffect, useState } from 'react';
import {
  apiRequest,
  apiUrl,
  compressImageToDataUrl,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRelativeTime
} from '../../lib/api';
import { ApprovalBadge, AssignmentStatusBadge, GpsFreshnessBadge } from '../../components/Badges';
import { promptReasonAlert } from '../../lib/swal';
import ActionDropdown from '../../components/ActionDropdown';
import { AdminLoader } from '../../components/AdminUi';
import RouteMap from '../../components/RouteMap';


export default function AdminPartnerDetail({ partnerId, onBack }) {
  const [data, setData] = useState(null);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticketFilter, setTicketFilter] = useState('');
  const [editingTicket, setEditingTicket] = useState(null);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newTicketForm, setNewTicketForm] = useState({
    ticket_type: 'SUPPORT',
    category: 'OTHER',
    priority: 'MEDIUM',
    subject: '',
    description: ''
  });
  const [selectedVehicleGps, setSelectedVehicleGps] = useState(null);
  const [kycEditing, setKycEditing] = useState(false);
  const [kycBusy, setKycBusy] = useState(false);
  const [kycForm, setKycForm] = useState({
    identity_doc_type: 'AADHAAR',
    identity_doc_number: '',
    identity_doc_url: '',
    kyc_notes: ''
  });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    if (!partnerId) return;
    try {
      setError('');
      const detail = await apiRequest('ADMIN', `/api/admin/partners/${partnerId}`);
      setData(detail);
      try {
        const sRes = await apiRequest('ADMIN', '/api/admin/staff');
        setStaff(sRes.staff || []);
      } catch {
        // City Admin without admin:users:manage does not load staff list
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [partnerId]);

  function startKycEdit() {
    const p = data?.partner;
    if (!p) return;
    setKycForm({
      identity_doc_type: p.identity_doc_type || 'AADHAAR',
      identity_doc_number: p.identity_doc_number || '',
      identity_doc_url: p.identity_doc_url || '',
      kyc_notes: p.kyc_notes || ''
    });
    setKycEditing(true);
  }

  async function handleKycSubmit(nextStatus) {
    if (!partnerId) return;
    setKycBusy(true);
    setError('');
    setMsg('');
    try {
      const payload = {
        identity_doc_type: kycForm.identity_doc_type,
        identity_doc_number: kycForm.identity_doc_number,
        kyc_status: nextStatus,
        kyc_notes: kycForm.kyc_notes
      };
      if (kycForm.identity_doc_url && kycForm.identity_doc_url.startsWith('data:')) {
        payload.identity_doc_url = kycForm.identity_doc_url;
      } else if (!kycForm.identity_doc_url) {
        payload.identity_doc_url = '';
      }
      await apiRequest('ADMIN', `/api/admin/partners/${partnerId}/kyc`, {
        method: 'PATCH',
        body: payload
      });
      setMsg(`Partner KYC marked ${nextStatus}`);
      setKycEditing(false);
      await loadDetail();
    } catch (err) {
      setError(err.message);
    } finally {
      setKycBusy(false);
    }
  }

  useEffect(() => {
    if (!partnerId) return undefined;
    let active = true;
    apiRequest('ADMIN', `/api/admin/partners/${partnerId}`)
      .then((detail) => {
        if (!active) return;
        setData(detail);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      });
    apiRequest('ADMIN', '/api/admin/staff')
      .then((sRes) => {
        if (active) setStaff(sRes.staff || []);
      })
      .catch(() => {
        // optional permission
      });
    return () => {
      active = false;
    };
  }, [partnerId]);

  async function handlePartnerApproval(status) {
    if (!data?.partner) return;
    let reason = '';
    if (status === 'REJECTED' || status === 'SUSPENDED') {
      reason = await promptReasonAlert({
        title: `${status === 'SUSPENDED' ? 'Suspend' : 'Reject'} Partner ${data.partner.partner_code}`,
        text: `Please enter a reason for ${status.toLowerCase()} ${data.partner.full_name}.`,
        placeholder: 'Enter reason...'
      });
      if (!reason) return;
    }
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/partners/${data.partner.id}/approval`, {
        method: 'PATCH',
        body: { approval_status: status, reason }
      });
      setMsg(`Partner ${data.partner.partner_code} marked ${status}`);
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVehicleStatus(v, status) {
    let reason = '';
    if (status === 'SUSPENDED' || status === 'REJECTED') {
      reason = await promptReasonAlert({
        title: `${status === 'SUSPENDED' ? 'Suspend' : 'Reject'} Vehicle ${v.vehicle_code}`,
        text: `Please enter a reason for ${status.toLowerCase()} vehicle ${v.registration_number || v.vehicle_code}.`,
        placeholder: 'Enter reason...'
      });
      if (!reason) return;
    }
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/vehicles/${v.id}/approval`, {
        method: 'PATCH',
        body: { approval_status: status, status_reason: reason }
      });
      setMsg(`Vehicle ${v.vehicle_code} marked ${status}`);
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  }

  async function openVehicleGps(vehicleId) {
    try {
      setError('');
      const res = await apiRequest('ADMIN', `/api/admin/vehicles/${vehicleId}/gps`);
      setSelectedVehicleGps(res);
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveTicketUpdate(e) {
    e.preventDefault();
    if (!editingTicket) return;
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/tickets/${editingTicket.id}`, {
        method: 'PATCH',
        body: {
          status: editingTicket.status,
          priority: editingTicket.priority,
          assigned_to: editingTicket.assigned_to || null,
          call_notes: editingTicket.call_notes,
          visit_scheduled_at: editingTicket.visit_scheduled_at || null,
          resolution_notes: editingTicket.resolution_notes
        }
      });
      setMsg(`Ticket ${editingTicket.ticket_code} updated`);
      setEditingTicket(null);
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createPartnerTicket(e) {
    e.preventDefault();
    if (!data?.partner) return;
    try {
      setError('');
      const primaryVeh = data.vehicles?.[0];
      const res = await apiRequest('ADMIN', '/api/admin/tickets', {
        method: 'POST',
        body: {
          ...newTicketForm,
          partner_id: data.partner.id,
          vehicle_id: primaryVeh?.id || null
        }
      });
      setMsg(`Created ticket ${res.ticket.ticket_code}`);
      setShowNewTicket(false);
      setNewTicketForm({ ticket_type: 'SUPPORT', category: 'OTHER', priority: 'MEDIUM', subject: '', description: '' });
      loadDetail();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading && !data) {
    return <AdminLoader variant="detail" label="Loading partner profile, vehicles & support history..." />;
  }

  if (!data?.partner) {
    return (
      <div className="card" style={{ padding: 24 }}>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <button type="button" className="btn" onClick={onBack}>← Back to Partners & Onboarding</button>
      </div>
    );
  }

  const { partner, vehicles = [], assignments = [], earnings = [], payouts = [], tickets = [] } = data;
  const filteredTickets = ticketFilter ? tickets.filter((t) => t.ticket_type === ticketFilter) : tickets;
  const totalEarned = earnings.reduce(
    (sum, e) => sum + (e.entry_type === 'DEDUCTION' ? -Number(e.amount || 0) : Number(e.amount || 0)),
    0
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-theme">{msg}</div>}

      {/* Top Header Bar */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={onBack}>
            ← Back
          </button>
          {partner.driver_photo_url ? (
            <img
              src={apiUrl(partner.driver_photo_url)}
              alt={partner.full_name}
              style={{ width: 54, height: 54, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary-mauve)' }}
            />
          ) : (
            <div style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'var(--light-pink)',
              border: '2px solid var(--secondary-peach)',
              color: 'var(--primary-mauve)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 18
            }}>
              {String(partner.full_name || 'PT').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
            </div>
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 20, color: 'var(--text-strong)' }}>{partner.full_name}</h2>
              <span className="badge badge-blue">{partner.partner_code}</span>
              <ApprovalBadge status={partner.approval_status} />
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
              📞 {partner.mobile}{partner.alternate_mobile ? ` / ${partner.alternate_mobile}` : ''} · 📍 {partner.city}
              {partner.operating_zone ? ` (${partner.operating_zone})` : ''}
            </div>
          </div>
        </div>

        <div>
          {partner.approval_status === 'PENDING' ? (
            <ActionDropdown
              label="Partner Actions"
              items={[
                { key: 'approve', icon: '✓', label: 'Approve Partner', tone: 'success', onClick: () => handlePartnerApproval('APPROVED') },
                { key: 'reject', icon: '✕', label: 'Reject Partner', tone: 'danger', divider: true, onClick: () => handlePartnerApproval('REJECTED') }
              ]}
            />
          ) : partner.approval_status === 'APPROVED' ? (
            <button type="button" className="btn btn-sm btn-danger" onClick={() => handlePartnerApproval('SUSPENDED')}>Suspend Partner</button>
          ) : (
            <button type="button" className="btn btn-sm btn-mauve" onClick={() => handlePartnerApproval('APPROVED')}>Reactivate Partner</button>
          )}
        </div>
      </div>

      {/* Compact Key Info Strip */}
      <div className="grid-4" style={{ gap: 12 }}>
        <div className="stat-card">
          <div className="stat-label">Payout Account ({partner.payout_method || 'UPI'})</div>
          <div className="stat-value" style={{ fontSize: 15 }}>
            {partner.payout_details
              ? (partner.payout_details.upi_id || `${partner.payout_details.bank_account_number || ''} (${partner.payout_details.bank_ifsc || ''})`)
              : (partner.payout_masked || 'Not configured')}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Earned</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{formatCurrency(totalEarned)}</div>
          <div className="stat-sub">{payouts.length} payout(s) recorded</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Vehicles & Active Ads</div>
          <div className="stat-value">{vehicles.length} / {assignments.length}</div>
          <div className="stat-sub">{tickets.filter((t) => ['OPEN', 'IN_PROGRESS', 'SCHEDULED'].includes(t.status)).length} open request(s)</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Registered On</div>
          <div className="stat-value" style={{ fontSize: 15 }}>{formatDateTime(partner.created_at)}</div>
          {partner.approval_reason && <div className="stat-sub">{partner.approval_reason}</div>}
        </div>
      </div>

      {/* Partner KYC Verification Section */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 className="card-title" style={{ margin: 0 }}>Partner KYC Verification</h3>
            {partner.kyc_status === 'REJECTED' ? (
              <ApprovalBadge status="REJECTED" />
            ) : (partner.identity_doc_type && partner.identity_doc_number && partner.identity_doc_url) ? (
              <span className="badge badge-green">✓ KYC Complete</span>
            ) : (
              <span className="badge badge-amber">Pending KYC</span>
            )}
          </div>
          {!kycEditing ? (
            <button type="button" className="btn btn-sm btn-primary" onClick={startKycEdit}>
              🪪 Verify KYC
            </button>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => setKycEditing(false)}>
              Cancel
            </button>
          )}
        </div>

        {kycEditing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Document Type *</label>
                <select
                  className="select"
                  value={kycForm.identity_doc_type}
                  onChange={(e) => setKycForm({ ...kycForm, identity_doc_type: e.target.value })}
                >
                  <option value="AADHAAR">Aadhaar Card</option>
                  <option value="PAN">PAN Card</option>
                  <option value="DRIVING_LICENSE">Driving License</option>
                  <option value="VOTER_ID">Voter ID</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Document Number *</label>
                <input
                  className="input"
                  value={kycForm.identity_doc_number}
                  onChange={(e) => setKycForm({ ...kycForm, identity_doc_number: e.target.value.toUpperCase() })}
                  placeholder="Enter Aadhaar / PAN / DL Number"
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>KYC Document Photo</label>
                <input
                  className="input"
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const dataUrl = await compressImageToDataUrl(file, 960, 0.85);
                      setKycForm((prev) => ({ ...prev, identity_doc_url: dataUrl }));
                    } catch {
                      setError('Failed to read KYC document image');
                    }
                  }}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>KYC Verification Notes</label>
                <input
                  className="input"
                  value={kycForm.kyc_notes}
                  onChange={(e) => setKycForm({ ...kycForm, kyc_notes: e.target.value })}
                  placeholder="Optional verification or rejection remark"
                />
              </div>
            </div>

            {kycForm.identity_doc_url && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img
                  src={apiUrl(kycForm.identity_doc_url)}
                  alt="KYC Document Preview"
                  style={{ width: 140, height: 88, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }}
                />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setKycForm((prev) => ({ ...prev, identity_doc_url: '' }))}
                >
                  Remove Photo
                </button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
              <button type="button" className="btn btn-sm" disabled={kycBusy} onClick={() => handleKycSubmit('PENDING')}>
                Save Draft
              </button>
              <button type="button" className="btn btn-sm btn-danger" disabled={kycBusy} onClick={() => handleKycSubmit('REJECTED')}>
                ✕ Reject KYC
              </button>
              <button type="button" className="btn btn-sm btn-primary" disabled={kycBusy} onClick={() => handleKycSubmit('VERIFIED')}>
                {kycBusy ? 'Saving...' : '✓ Save & Verify KYC'}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {partner.kyc_status !== 'REJECTED' && partner.identity_doc_type && partner.identity_doc_number && partner.identity_doc_url && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: 'var(--success-bg)',
                  border: '1px solid rgba(46, 139, 87, 0.35)',
                  color: 'var(--success)',
                  fontSize: 13,
                  fontWeight: 700
                }}
              >
                ✓ Partner KYC is complete — all documents are verified and saved.
              </div>
            )}
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, flex: 1 }}>
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Document Type</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{partner.identity_doc_type || 'AADHAAR'}</div>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Document Number</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 3 }}>{partner.identity_doc_number || 'Not submitted'}</div>
              </div>
              <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Verification Note</div>
                <div style={{ fontSize: 13, fontWeight: 600, marginTop: 3 }}>
                  {partner.kyc_notes || (partner.kyc_verified_at ? `Verified on ${formatDateTime(partner.kyc_verified_at)}` : 'Awaiting verification')}
                </div>
              </div>
            </div>
            {partner.identity_doc_url ? (
              <a href={apiUrl(partner.identity_doc_url)} target="_blank" rel="noreferrer" title="Open full KYC document">
                <img
                  src={apiUrl(partner.identity_doc_url)}
                  alt="KYC Document"
                  style={{ width: 124, height: 78, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)', display: 'block' }}
                />
              </a>
            ) : (
              <div style={{ width: 124, height: 78, borderRadius: 10, border: '1px dashed var(--border)', background: 'var(--surface-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center', padding: 6 }}>
                No KYC Photo
              </div>
            )}
            </div>
          </div>
        )}
      </div>

      {/* SUPPORT & AD REQUESTS SECTION (Moved here per Partner) */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>Support Tickets & Red-Button Ad Requests ({filteredTickets.length})</h3>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Partner&apos;s &quot;I WANT AN AD&quot; requests, damaged cover reports, GPS issues, and support call logs.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="select" style={{ width: 'auto' }} value={ticketFilter} onChange={(e) => setTicketFilter(e.target.value)}>
              <option value="">All Requests & Tickets ({tickets.length})</option>
              <option value="AD_REQUEST">&quot;I WANT AN AD&quot; Requests</option>
              <option value="SUPPORT">Support Tickets</option>
            </select>
            <button type="button" className="btn btn-sm btn-mauve" onClick={() => setShowNewTicket(true)}>
              + Log Support Ticket
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Type & Category</th>
                <th>Subject & Notes</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="empty-state">No support tickets or ad requests for this partner.</td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.ticket_code}</strong></td>
                    <td>
                      <span className={`badge ${t.ticket_type === 'AD_REQUEST' ? 'badge-red' : 'badge-blue'}`}>{t.ticket_type}</span>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{t.category}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{t.subject}</div>
                      {t.description && <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t.description}</div>}
                      {t.call_notes && <div style={{ fontSize: 11.5, color: 'var(--primary-mauve)', marginTop: 2 }}>📞 Call: {t.call_notes}</div>}
                      {t.resolution_notes && <div style={{ fontSize: 11.5, color: 'var(--text-strong)', marginTop: 2 }}>✓ Resolution: {t.resolution_notes}</div>}
                      {t.assigned_to_name && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Assigned: {t.assigned_to_name}</div>}
                    </td>
                    <td>
                      {t.vehicle_code ? (
                        <>
                          <strong>{t.vehicle_code}</strong>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.registration_number}</div>
                        </>
                      ) : '—'}
                    </td>
                    <td><ApprovalBadge status={t.status} /></td>
                    <td style={{ fontSize: 12 }}>{formatDateTime(t.updated_at)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setEditingTicket({
                          ...t,
                          visit_scheduled_at: t.visit_scheduled_at ? String(t.visit_scheduled_at).slice(0, 16) : ''
                        })}
                      >
                        Update / Log Call
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* REGISTERED VEHICLES */}
      <div className="card">
        <h3 className="card-title">Registered Vehicles ({vehicles.length})</h3>
        {vehicles.length === 0 ? (
          <div className="empty-state">No vehicles linked to this partner.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {vehicles.map((v) => (
              <div
                key={v.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14
                }}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {v.vehicle_photo_url && (
                      <img
                        src={apiUrl(v.vehicle_photo_url)}
                        alt={v.vehicle_code}
                        style={{ width: 84, height: 68, borderRadius: 9, objectFit: 'cover', border: '1px solid var(--border)' }}
                      />
                    )}
                    {v.vehicle_photo_2_url && (
                      <img
                        src={apiUrl(v.vehicle_photo_2_url)}
                        alt={`${v.vehicle_code} photo 2`}
                        style={{ width: 84, height: 68, borderRadius: 9, objectFit: 'cover', border: '1px solid var(--border)' }}
                      />
                    )}
                  </div>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <strong>{v.vehicle_code}</strong>
                      <span className="badge badge-blue">{v.vehicle_category === 'TAXI_CAB' ? 'Taxi / Cab' : 'E-Rickshaw'}</span>
                      <ApprovalBadge status={v.approval_status} />
                      <GpsFreshnessBadge freshness={v.gps_freshness} />
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                      Reg No: <strong>{v.registration_number}</strong> · City: {v.city} · Cover: {v.physical_cover_status}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      Last GPS: {formatRelativeTime(v.last_gps_at)} ({formatDateTime(v.last_gps_at)})
                    </div>
                  </div>
                </div>
                <div>
                  <ActionDropdown
                    items={[
                      { key: 'route', icon: '📍', label: 'View Route Map', tone: 'primary', onClick: () => openVehicleGps(v.id) },
                      v.approval_status === 'APPROVED'
                        ? { key: 'suspend', icon: '⏸', label: 'Suspend Vehicle', tone: 'danger', divider: true, onClick: () => handleVehicleStatus(v, 'SUSPENDED') }
                        : { key: 'approve', icon: '✓', label: 'Approve Vehicle', tone: 'success', onClick: () => handleVehicleStatus(v, 'APPROVED') }
                    ]}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AD ASSIGNMENTS & PAYOUTS */}
      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Ad Assignments History ({assignments.length})</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Campaign</th>
                  <th>Vehicle</th>
                  <th>Daily Rate</th>
                  <th>Dates</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {assignments.length === 0 ? (
                  <tr><td colSpan={6} className="empty-state">No ad assignments yet.</td></tr>
                ) : (
                  assignments.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.assignment_code}</strong></td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{a.campaign_name || '—'}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.client_name || '—'}</div>
                      </td>
                      <td>{a.vehicle_code || '—'}</td>
                      <td>{formatCurrency(a.partner_daily_rate)}/d</td>
                      <td style={{ fontSize: 11.5 }}>{formatDate(a.start_at)} → {formatDate(a.planned_end_at)}</td>
                      <td><AssignmentStatusBadge status={a.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">Payout History ({payouts.length})</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payout Code</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payouts.length === 0 ? (
                  <tr><td colSpan={5} className="empty-state">No payouts recorded yet.</td></tr>
                ) : (
                  payouts.map((py) => (
                    <tr key={py.id}>
                      <td><strong>{py.payout_code}</strong></td>
                      <td>{formatCurrency(py.amount)}</td>
                      <td>{py.payment_method}</td>
                      <td>{py.transaction_reference || '—'}</td>
                      <td style={{ fontSize: 12 }}>{formatDateTime(py.paid_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* UPDATE TICKET MODAL */}
      {editingTicket && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Update Request {editingTicket.ticket_code}</h3>
              <button type="button" className="btn btn-sm" onClick={() => setEditingTicket(null)}>Close</button>
            </div>
            <form onSubmit={saveTicketUpdate}>
              <div className="grid-2">
                <div className="field">
                  <label>Status</label>
                  <select className="select" value={editingTicket.status} onChange={(e) => setEditingTicket({ ...editingTicket, status: e.target.value })}>
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </div>
                <div className="field">
                  <label>Priority</label>
                  <select className="select" value={editingTicket.priority || 'MEDIUM'} onChange={(e) => setEditingTicket({ ...editingTicket, priority: e.target.value })}>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
              </div>
              {staff.length > 0 && (
                <div className="field">
                  <label>Assign Staff</label>
                  <select className="select" value={editingTicket.assigned_to || ''} onChange={(e) => setEditingTicket({ ...editingTicket, assigned_to: e.target.value })}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role_code})</option>)}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Visit Scheduled At</label>
                <input className="input" type="datetime-local" value={editingTicket.visit_scheduled_at || ''} onChange={(e) => setEditingTicket({ ...editingTicket, visit_scheduled_at: e.target.value })} />
              </div>
              <div className="field">
                <label>Call Log Notes</label>
                <textarea className="textarea" rows={2} value={editingTicket.call_notes || ''} onChange={(e) => setEditingTicket({ ...editingTicket, call_notes: e.target.value })} />
              </div>
              <div className="field">
                <label>Resolution Notes</label>
                <textarea className="textarea" rows={2} value={editingTicket.resolution_notes || ''} onChange={(e) => setEditingTicket({ ...editingTicket, resolution_notes: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setEditingTicket(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE NEW PARTNER SUPPORT TICKET MODAL */}
      {showNewTicket && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Log Ticket for {partner.full_name}</h3>
              <button type="button" className="btn btn-sm" onClick={() => setShowNewTicket(false)}>Close</button>
            </div>
            <form onSubmit={createPartnerTicket}>
              <div className="grid-3">
                <div className="field">
                  <label>Type</label>
                  <select className="select" value={newTicketForm.ticket_type} onChange={(e) => setNewTicketForm({ ...newTicketForm, ticket_type: e.target.value })}>
                    <option value="SUPPORT">SUPPORT</option>
                    <option value="AD_REQUEST">AD_REQUEST</option>
                  </select>
                </div>
                <div className="field">
                  <label>Category</label>
                  <select className="select" value={newTicketForm.category} onChange={(e) => setNewTicketForm({ ...newTicketForm, category: e.target.value })}>
                    <option value="NEW_AD">NEW_AD</option>
                    <option value="DAMAGED_COVER">DAMAGED_COVER</option>
                    <option value="GPS_ISSUE">GPS_ISSUE</option>
                    <option value="PAYOUT_QUERY">PAYOUT_QUERY</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
                <div className="field">
                  <label>Priority</label>
                  <select className="select" value={newTicketForm.priority} onChange={(e) => setNewTicketForm({ ...newTicketForm, priority: e.target.value })}>
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Subject *</label>
                <input className="input" required value={newTicketForm.subject} onChange={(e) => setNewTicketForm({ ...newTicketForm, subject: e.target.value })} />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea className="textarea" rows={3} value={newTicketForm.description} onChange={(e) => setNewTicketForm({ ...newTicketForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setShowNewTicket(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VEHICLE GPS ROUTE MODAL */}
      {selectedVehicleGps && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 840 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0 }}>{selectedVehicleGps.vehicle.vehicle_code} — GPS Route & Freshness</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {selectedVehicleGps.vehicle.registration_number} · Last Update: {formatDateTime(selectedVehicleGps.vehicle.last_gps_at)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <GpsFreshnessBadge freshness={selectedVehicleGps.vehicle.gps_freshness} />
                <button type="button" className="btn btn-sm" onClick={() => setSelectedVehicleGps(null)}>Close</button>
              </div>
            </div>
            <RouteMap
              vehicles={[selectedVehicleGps.vehicle]}
              routePoints={selectedVehicleGps.points}
              gaps={selectedVehicleGps.gaps}
              height={380}
            />
          </div>
        </div>
      )}
    </div>
  );
}