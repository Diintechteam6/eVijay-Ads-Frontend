import { useCallback, useEffect, useState } from 'react';
import {
  apiRequest,
  apiUrl,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatRelativeTime
} from '../../lib/api';
import { ApprovalBadge, AssignmentStatusBadge, GpsFreshnessBadge } from '../../components/Badges';
import ActionDropdown from '../../components/ActionDropdown';
import RouteMap from '../../components/RouteMap';

/**
 * Dedicated full-page Partner Profile, Vehicles, Support & Ad Requests, Assignments, and Earnings view.
 * Mounted at /superAdmin/partners/:partnerId and /admin/partners/:partnerId.
 */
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
      reason = window.prompt(`Enter reason for ${status.toLowerCase()} partner ${data.partner.partner_code}:`);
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
      reason = window.prompt(`Reason for ${status.toLowerCase()} vehicle ${v.vehicle_code}:`);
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
    return (
      <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading partner details...
      </div>
    );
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
            ← Back to Partners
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
              {partner.operating_zone ? ` (${partner.operating_zone})` : ''} ·{' '}
              {partner.gps_consent_given ? 'GPS Consented' : 'No GPS Consent'}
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

      {/* Identity, Payout & Quick Summary */}
      <div className="grid-3">
        <div className="card" style={{ padding: 16 }}>
          <h4 className="card-title" style={{ marginBottom: 8 }}>Identity & Onboarding</h4>
          <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div><strong>Partner ID:</strong> {partner.partner_code}</div>
            <div><strong>Mobile:</strong> {partner.mobile}</div>
            <div><strong>City:</strong> {partner.city}</div>
            <div><strong>Approval Status:</strong> <ApprovalBadge status={partner.approval_status} /></div>
            {partner.approval_reason && <div><strong>Status Note:</strong> {partner.approval_reason}</div>}
            <div><strong>Registered On:</strong> {formatDateTime(partner.created_at)}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <h4 className="card-title" style={{ marginBottom: 8 }}>Payout & Wallet Summary</h4>
          <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div><strong>Payout Method:</strong> {partner.payout_method || 'UPI'}</div>
            <div><strong>Masked Account:</strong> {partner.payout_masked || 'Not configured'}</div>
            {partner.payout_details ? (
              <div style={{ color: 'var(--primary-mauve)', fontWeight: 600, fontSize: 12.5 }}>
                Authorized View:{' '}
                {partner.payout_details.upi_id ||
                  `${partner.payout_details.bank_account_number || ''} (${partner.payout_details.bank_ifsc || ''})`}
              </div>
            ) : (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Full payout details restricted to Super Admin / Finance</div>
            )}
            <div style={{ marginTop: 4 }}><strong>Total Earned:</strong> {formatCurrency(totalEarned)}</div>
            <div><strong>Payouts Recorded:</strong> {payouts.length}</div>
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <h4 className="card-title" style={{ marginBottom: 8 }}>Support & Campaign Activity</h4>
          <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div><strong>Registered Vehicles:</strong> {vehicles.length}</div>
            <div><strong>Ad Assignments:</strong> {assignments.length}</div>
            <div>
              <strong>Red-Button Ad Requests:</strong>{' '}
              {tickets.filter((t) => t.ticket_type === 'AD_REQUEST').length}
            </div>
            <div>
              <strong>Support Tickets:</strong>{' '}
              {tickets.filter((t) => t.ticket_type !== 'AD_REQUEST').length}
            </div>
            <div>
              <strong>Open / Active Requests:</strong>{' '}
              <span className="badge badge-blue">
                {tickets.filter((t) => ['OPEN', 'IN_PROGRESS', 'SCHEDULED'].includes(t.status)).length}
              </span>
            </div>
          </div>
        </div>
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
                <th>Priority</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="empty-state">No support tickets or ad requests for this partner.</td>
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
                    <td><ApprovalBadge status={t.priority === 'HIGH' || t.priority === 'URGENT' ? 'OPEN' : 'IN_PROGRESS'} /></td>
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
                  <th>Campaign & Client</th>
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
