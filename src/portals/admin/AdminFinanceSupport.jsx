import { useCallback, useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { apiRequest, formatCurrency, formatDateTime } from '../../lib/api';
import { ApprovalBadge } from '../../components/Badges';
import { ActionMenu, AdminConfirmPage, AdminLatestFooter, AdminLoader, AdminSubPageHeader } from '../../components/AdminUi';
import { getVisibleLatest } from '../../lib/adminHelpers';

export function AdminSupport() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAllTickets, setShowAllTickets] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [staff, setStaff] = useState([]);
  const [actionPage, setActionPage] = useState(null); // null | { type: 'edit' | 'delete', ticket }
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const tRes = await apiRequest('ADMIN', `/api/admin/tickets?ticket_type=${encodeURIComponent(filterType)}`);
      setTickets(tRes.tickets || []);
      try {
        const sRes = await apiRequest('ADMIN', '/api/admin/staff');
        setStaff(sRes.staff || []);
      } catch {
        // non-super-admin staff may not have admin:users:manage permission
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterType]);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return apiRequest('ADMIN', `/api/admin/tickets?ticket_type=${encodeURIComponent(filterType)}`);
      })
      .then((tRes) => {
        if (!active) return;
        setTickets(tRes.tickets || []);
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    apiRequest('ADMIN', '/api/admin/staff')
      .then((sRes) => { if (active) setStaff(sRes.staff || []); })
      .catch(() => { /* optional permission */ });
    return () => { active = false; };
  }, [filterType]);

  function closeSupportPage() {
    setActionPage(null);
    setEditing(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function confirmDeleteTicket(ticket) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/tickets/${ticket.id}`, { method: 'DELETE' });
      setMsg(`Deleted ticket ${ticket.ticket_code}`);
      closeSupportPage();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveTicketUpdate(e) {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest('ADMIN', `/api/admin/tickets/${editing.id}`, {
        method: 'PATCH',
        body: {
          status: editing.status,
          priority: editing.priority,
          assigned_to: editing.assigned_to || null,
          call_notes: editing.call_notes,
          visit_scheduled_at: editing.visit_scheduled_at,
          resolution_notes: editing.resolution_notes
        }
      });
      setMsg(`Ticket ${editing.ticket_code} updated`);
      closeSupportPage();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (actionPage?.type === 'delete') {
    const t = actionPage.ticket;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Support Ticket"
          title={`Delete Ticket ${t.ticket_code}?`}
          subtitle={`${t.subject} · ${t.ticket_type}`}
          backLabel="← Back"
          onBack={closeSupportPage}
          badge={<ApprovalBadge status={t.status} />}
          noticeTone="danger"
          notice="This permanently deletes this support ticket / ad request from the queue."
          details={[
            { label: 'Ticket Code', value: t.ticket_code },
            { label: 'Category', value: t.category },
            { label: 'Partner / Client', value: t.partner_name ? `${t.partner_name} (${t.partner_mobile})` : t.client_name || '—' },
            { label: 'Priority', value: t.priority }
          ]}
          confirmLabel="Permanently Delete Ticket"
          confirmTone="danger"
          onConfirm={() => confirmDeleteTicket(t)}
        />
      </>
    );
  }

  if (actionPage?.type === 'edit' && editing) {
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Support Ticket Action Page"
          title={`Update Ticket ${editing.ticket_code}`}
          subtitle={`${editing.subject} · ${editing.partner_name ? `${editing.partner_name} (${editing.partner_mobile})` : editing.client_name || '—'}`}
          backLabel="← Back"
          onBack={closeSupportPage}
          badge={<ApprovalBadge status={editing.status} />}
        />
        <div className="card">
          <form onSubmit={saveTicketUpdate}>
            <div className="grid-2">
              <div className="field">
                <label>Status</label>
                <select className="select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="SCHEDULED">SCHEDULED</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
              <div className="field">
                <label>Assign Staff</label>
                <select className="select" value={editing.assigned_to || ''} onChange={(e) => setEditing({ ...editing, assigned_to: e.target.value })}>
                  <option value="">Unassigned</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.role_code})</option>)}
                </select>
              </div>
            </div>
            <div className="field"><label>Visit Scheduled At</label><input className="input" type="datetime-local" value={editing.visit_scheduled_at || ''} onChange={(e) => setEditing({ ...editing, visit_scheduled_at: e.target.value })} /></div>
            <div className="field"><label>Call Log Notes</label><textarea className="textarea" rows={2} value={editing.call_notes || ''} onChange={(e) => setEditing({ ...editing, call_notes: e.target.value })} /></div>
            <div className="field"><label>Resolution Notes</label><textarea className="textarea" rows={2} value={editing.resolution_notes || ''} onChange={(e) => setEditing({ ...editing, resolution_notes: e.target.value })} /></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={closeSupportPage}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Update</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const { visible: visibleTickets, total: totalTickets } = getVisibleLatest(tickets, showAllTickets);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 className="card-title" style={{ margin: 0 }}>Operations Support & Red-Button Ad Requests</h3>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Includes requests from partner app's red "I WANT AN AD" button, damaged cover, GPS issues, and client requests.</div>
        </div>
        <select className="select" style={{ width: 'auto' }} value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">All Requests & Tickets</option>
          <option value="AD_REQUEST">Partner "I WANT AN AD" Requests</option>
          <option value="SUPPORT">Partner Support Tickets</option>
          <option value="CLIENT_REQUEST">Client Requests</option>
        </select>
      </div>

      {loading && tickets.length > 0 && <AdminLoader compact label="Refreshing support queue..." />}

      {loading && tickets.length === 0 ? (
        <AdminLoader label="Fetching support tickets & ad requests..." />
      ) : (
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Type & Category</th>
              <th>Subject & Notes</th>
              <th>Partner</th>
              <th>Updated</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleTickets.map((t) => (
              <tr key={t.id}>
                <td><strong>{t.ticket_code}</strong></td>
                <td>
                  <span className={`badge ${t.ticket_type === 'AD_REQUEST' ? 'badge-red' : 'badge-blue'}`}>{t.ticket_type}</span>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{t.category}</div>
                </td>
                <td>
                  <div style={{ fontWeight: 700 }}>{t.subject}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.description}</div>
                  {t.call_notes && <div style={{ fontSize: 11, color: 'var(--info-purple)' }}>Call: {t.call_notes}</div>}
                </td>
                <td>
                  {t.partner_name ? `${t.partner_name} (${t.partner_mobile})` : t.client_name || '—'}
                  {t.vehicle_code && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.vehicle_code}</div>}
                </td>
                <td style={{ fontSize: 12 }}>{formatDateTime(t.updated_at)}</td>
                <td>
                  <ActionMenu
                    items={[
                      {
                        key: 'edit',
                        icon: '✏️',
                        tone: 'coral',
                        label: 'Update / Log Call',
                        onClick: () => {
                          setEditing({ ...t });
                          setActionPage({ type: 'edit', ticket: t });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }
                      },
                      { key: 'delete', icon: '🗑️', label: 'Delete Ticket', danger: true, onClick: () => { setActionPage({ type: 'delete', ticket: t }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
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
        <AdminLatestFooter total={totalTickets} showAll={showAllTickets} onToggle={() => setShowAllTickets((s) => !s)} noun="tickets" />
      )}
    </div>
  );
}

export function AdminFinance() {
  const [tab, setTab] = useState('withdrawals');
  const [loading, setLoading] = useState(true);
  const [showAllWithdrawals, setShowAllWithdrawals] = useState(false);
  const [showAllPartners, setShowAllPartners] = useState(false);
  const [showAllPayouts, setShowAllPayouts] = useState(false);
  const [actionPage, setActionPage] = useState(null);
  const [earningsData, setEarningsData] = useState({ earnings: [], partner_summaries: [] });
  const [payouts, setPayouts] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [invoicesData, setInvoicesData] = useState({ invoices: [], receipts: [] });
  const [clients, setClients] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [payoutForm, setPayoutForm] = useState({ amount: '', payment_method: 'CASHFREE', transaction_reference: '', batch_label: '', notes: '' });
  const [withdrawPayForm, setWithdrawPayForm] = useState({ payment_method: 'CASHFREE', transaction_id: '', notes: '' });
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'CASHFREE', transaction_reference: '', notes: '' });
  const [invForm, setInvForm] = useState({ client_id: '', campaign_id: '', subtotal_amount: '', tax_percent: '18', notes: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, pRes, wRes, iRes, cRes, cmRes] = await Promise.all([
        apiRequest('ADMIN', '/api/admin/finance/partner-earnings'),
        apiRequest('ADMIN', '/api/admin/finance/payouts'),
        apiRequest('ADMIN', '/api/admin/finance/withdrawals'),
        apiRequest('ADMIN', '/api/admin/finance/invoices'),
        apiRequest('ADMIN', '/api/admin/clients'),
        apiRequest('ADMIN', '/api/admin/campaigns')
      ]);
      setEarningsData(eRes);
      setPayouts(pRes.payouts || []);
      setWithdrawals(wRes.withdrawals || []);
      setInvoicesData(iRes);
      setClients(cRes.clients || []);
      setCampaigns(cmRes.campaigns || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('ADMIN', '/api/admin/finance/partner-earnings'),
      apiRequest('ADMIN', '/api/admin/finance/payouts'),
      apiRequest('ADMIN', '/api/admin/finance/withdrawals'),
      apiRequest('ADMIN', '/api/admin/finance/invoices'),
      apiRequest('ADMIN', '/api/admin/clients'),
      apiRequest('ADMIN', '/api/admin/campaigns')
    ]).then(([eRes, pRes, wRes, iRes, cRes, cmRes]) => {
      if (!active) return;
      setEarningsData(eRes);
      setPayouts(pRes.payouts || []);
      setWithdrawals(wRes.withdrawals || []);
      setInvoicesData(iRes);
      setClients(cRes.clients || []);
      setCampaigns(cmRes.campaigns || []);
    }).catch((err) => {
      if (active) setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function closeFinancePage(keepMsg = false) {
    setActionPage(null);
    setError('');
    if (keepMsg !== true) setMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function confirmDeleteWithdrawal(w) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/finance/withdrawals/${w.id}`, { method: 'DELETE' });
      setMsg(`Deleted withdrawal ${w.withdrawal_code}`);
      closeFinancePage(true);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeleteInvoice(inv) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/finance/invoices/${inv.id}`, { method: 'DELETE' });
      setMsg(`Deleted invoice ${inv.invoice_number}`);
      closeFinancePage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeletePartnerSummary(s) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/partners/${s.partner_id}`, { method: 'DELETE' });
      setMsg(`Deleted partner ${s.full_name} (${s.partner_code})`);
      closeFinancePage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSyncAccruals() {
    try {
      const res = await apiRequest('ADMIN', '/api/admin/finance/partner-earnings/sync', { method: 'POST', body: {} });
      setMsg(`Synced ${res.processed_assignments} active assignments: +${res.accrued_days} days (${formatCurrency(res.added_amount)})`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleProcessPayout(e) {
    e.preventDefault();
    const target = actionPage?.partnerSummary;
    if (!target) return;
    try {
      const res = await apiRequest('ADMIN', '/api/admin/finance/payouts', {
        method: 'POST',
        body: {
          partner_id: target.partner_id,
          ...payoutForm,
          amount: payoutForm.amount ? Number(payoutForm.amount) : undefined
        }
      });
      setMsg(`Payout ${res.payout.payout_code} recorded (${formatCurrency(res.payout.amount)})`);
      closeFinancePage(true);
      setPayoutForm({ amount: '', payment_method: 'UPI', transaction_reference: '', batch_label: '', notes: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateInvoice(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('ADMIN', '/api/admin/finance/invoices', {
        method: 'POST',
        body: {
          client_id: invForm.client_id,
          campaign_id: invForm.campaign_id,
          subtotal_amount: Number(invForm.subtotal_amount),
          tax_percent: Number(invForm.tax_percent),
          notes: invForm.notes
        }
      });
      setMsg(`Invoice ${res.invoice.invoice_number} created`);
      setShowInvoiceModal(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRecordReceipt(e) {
    e.preventDefault();
    const target = actionPage?.invoice;
    if (!target) return;
    try {
      const res = await apiRequest('ADMIN', `/api/admin/finance/invoices/${target.id}/payments`, {
        method: 'POST',
        body: {
          amount: Number(payForm.amount),
          payment_method: payForm.payment_method,
          transaction_reference: payForm.transaction_reference,
          notes: payForm.notes
        }
      });
      setMsg(`Receipt ${res.receipt.receipt_number} recorded`);
      closeFinancePage();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmWithdrawalAction(w, action, rejection_reason = '') {
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/finance/withdrawals/${w.id}`, {
        method: 'PATCH',
        body: { action, rejection_reason }
      });
      setMsg(`Withdrawal ${w.withdrawal_code} marked ${action === 'APPROVE' ? 'APPROVED' : 'REJECTED'}`);
      closeFinancePage(true);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleConfirmWithdrawalPay(e) {
    e.preventDefault();
    const target = actionPage?.withdrawal;
    if (!target) return;
    try {
      setError('');
      await apiRequest('ADMIN', `/api/admin/finance/withdrawals/${target.id}`, {
        method: 'PATCH',
        body: {
          action: 'MARK_PAID',
          payment_method: withdrawPayForm.payment_method,
          transaction_id: withdrawPayForm.transaction_id,
          notes: withdrawPayForm.notes
        }
      });
      setMsg(`Withdrawal ${target.withdrawal_code} marked PAID (${withdrawPayForm.transaction_id})`);
      closeFinancePage(true);
      setWithdrawPayForm({ payment_method: 'UPI', transaction_id: '', notes: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCashfreeWithdrawalPayout(w) {
    if (!w) return;
    const confirmed = await Swal.fire({
      title: `Cashfree Payout — ${w.withdrawal_code}`,
      text: `Send ${formatCurrency(w.amount)} to ${w.partner_name} (${w.payout_masked}) via Cashfree Payout?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Send via Cashfree',
      confirmButtonColor: '#5B21B6'
    });
    if (!confirmed.isConfirmed) return;
    try {
      setError('');
      const res = await apiRequest('ADMIN', `/api/admin/finance/withdrawals/${w.id}/cashfree-payout`, {
        method: 'POST',
        body: { notes: withdrawPayForm.notes }
      });
      setMsg(`Withdrawal ${w.withdrawal_code} paid via Cashfree (${res.cashfree_payout?.utr || res.cashfree_payout?.reference_id})`);
      closeFinancePage(true);
      setWithdrawPayForm({ payment_method: 'UPI', transaction_id: '', notes: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCashfreeDirectPayout(s) {
    const activePayAmount = Number(payoutForm.amount || s.pending_payout || 0);
    if (!Number.isFinite(activePayAmount) || activePayAmount <= 0) {
      setError('Please enter a valid payout amount');
      return;
    }
    const confirmed = await Swal.fire({
      title: `Cashfree Payout — ${s.full_name}`,
      text: `Send ${formatCurrency(activePayAmount)} to ${s.full_name} (${s.payout_masked}) via Cashfree Payout?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Send via Cashfree',
      confirmButtonColor: '#5B21B6'
    });
    if (!confirmed.isConfirmed) return;
    try {
      setError('');
      const res = await apiRequest('ADMIN', '/api/admin/finance/payouts/cashfree', {
        method: 'POST',
        body: {
          partner_id: s.partner_id,
          amount: activePayAmount,
          batch_label: payoutForm.batch_label,
          notes: payoutForm.notes
        }
      });
      setMsg(`Cashfree Payout ${res.payout?.payout_code} sent (${formatCurrency(activePayAmount)})`);
      closeFinancePage(true);
      setPayoutForm({ amount: '', payment_method: 'UPI', transaction_reference: '', batch_label: '', notes: '' });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const pendingWithdrawalCount = withdrawals.filter((w) => w.status === 'PENDING' || w.status === 'APPROVED').length;

  if (actionPage?.type === 'withdrawal-action') {
    const { withdrawal: w, action } = actionPage;
    const isReject = action === 'REJECT';
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Withdrawal Request Action"
          title={`${isReject ? 'Reject' : 'Approve'} Withdrawal ${w.withdrawal_code}`}
          subtitle={`Driver: ${w.partner_name} (${w.partner_code}) · ${formatCurrency(w.amount)}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          badge={<ApprovalBadge status={w.status} />}
          noticeTone={isReject ? 'danger' : 'success'}
          notice={isReject
            ? `Rejecting restores ${formatCurrency(w.amount)} back to the driver's wallet.`
            : `Approving marks ${w.withdrawal_code} ready for payout settlement.`}
          details={[
            { label: 'Driver', value: `${w.partner_name} (${w.partner_code})` },
            { label: 'Amount', value: formatCurrency(w.amount) },
            { label: 'Payout Account', value: w.payout_masked },
            { label: 'Method', value: w.payout_method }
          ]}
          reasonLabel={isReject ? 'Rejection Reason' : 'Approval Note'}
          reasonRequired={isReject}
          reasonPlaceholder={isReject ? 'Enter rejection reason for driver...' : 'Optional approval note...'}
          confirmLabel={isReject ? 'Confirm Reject Withdrawal' : 'Confirm Approve Withdrawal'}
          confirmTone={isReject ? 'danger' : 'success'}
          onConfirm={(reason) => confirmWithdrawalAction(w, action, reason)}
        />
      </>
    );
  }

  if (actionPage?.type === 'withdrawal-delete') {
    const w = actionPage.withdrawal;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Withdrawal Request"
          title={`Delete ${w.withdrawal_code}?`}
          subtitle={`Driver: ${w.partner_name} (${w.partner_code}) · ${formatCurrency(w.amount)}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          badge={<ApprovalBadge status={w.status} />}
          noticeTone="danger"
          notice="This permanently deletes this pending/rejected withdrawal request."
          details={[
            { label: 'Code', value: w.withdrawal_code },
            { label: 'Amount', value: formatCurrency(w.amount) },
            { label: 'Requested', value: formatDateTime(w.requested_at) },
            { label: 'Status', value: w.status }
          ]}
          confirmLabel="Permanently Delete Request"
          confirmTone="danger"
          onConfirm={() => confirmDeleteWithdrawal(w)}
        />
      </>
    );
  }

  if (actionPage?.type === 'withdrawal-detail') {
    const w = actionPage.withdrawal;
    return (
      <div className="admin-subpage-stack">
        <AdminSubPageHeader
          eyebrow="Driver Withdrawal Details"
          title={`${w.partner_name} — ${w.withdrawal_code}`}
          subtitle={`Partner Code: ${w.partner_code} · Mobile: ${w.partner_mobile || '—'}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          badge={<ApprovalBadge status={w.status} />}
        />
        <div className="card">
          <div className="grid-2" style={{ gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Driver Name</div>
              <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 4 }}>{w.partner_name}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Partner Code</div>
              <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 4 }}>{w.partner_code || '—'}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mobile Number</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{w.partner_mobile || '—'}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Withdrawal Amount</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)', marginTop: 4 }}>{formatCurrency(w.amount)}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Payout Method & Account</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{w.payout_method || 'UPI'} · {w.payout_account || w.payout_masked || '—'}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Requested At</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{formatDateTime(w.requested_at)}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Payment / Txn ID</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{w.transaction_id || '—'}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Processed / Notes</div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>
                {w.paid_at ? `Paid: ${formatDateTime(w.paid_at)}` : (w.rejection_reason || w.notes || 'Pending settlement')}
              </div>
            </div>
          </div>
          {['PENDING', 'APPROVED'].includes(w.status) && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
              {w.status === 'PENDING' && (
                <button type="button" className="btn btn-sm" onClick={() => setActionPage({ type: 'withdrawal-action', withdrawal: w, action: 'APPROVE' })}>
                  ✅ Approve
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  setWithdrawPayForm({ payment_method: w.payout_method || 'UPI', transaction_id: '', notes: '' });
                  setActionPage({ type: 'withdrawal-pay', withdrawal: w });
                }}
              >
                💸 Mark Paid
              </button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => setActionPage({ type: 'withdrawal-action', withdrawal: w, action: 'REJECT' })}>
                ✖️ Reject
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'withdrawal-pay') {
    const w = actionPage.withdrawal;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Withdrawal Payment Page"
          title={`Mark Withdrawal Paid — ${w.withdrawal_code}`}
          subtitle={`Driver: ${w.partner_name} (${w.partner_code}) · Amount: ${formatCurrency(w.amount)} (${w.payout_masked})`}
          backLabel="← Back"
          onBack={closeFinancePage}
          badge={<ApprovalBadge status={w.status} />}
        />
        <div className="card">
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Step 1: Pay To Driver Account ({w.payout_method || 'UPI'})</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-strong)', marginTop: 3 }}>
                {w.payout_account || w.payout_masked || 'Not provided'} · <span style={{ color: 'var(--primary)' }}>{formatCurrency(w.amount)}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Driver Mobile: {w.partner_mobile || '—'}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(w.payout_account || w.payout_masked) && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(String(w.payout_account || w.payout_masked));
                    setMsg(`Copied ${w.payout_account || w.payout_masked}`);
                  }}
                >
                  📋 Copy Account
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm btn-mauve"
                onClick={() => handleCashfreeWithdrawalPayout(w)}
              >
                ⚡ Pay via Cashfree Payout
              </button>
              {String(w.payout_account || '').includes('@') && (
                <a
                  href={`upi://pay?pa=${encodeURIComponent(w.payout_account.trim())}&pn=${encodeURIComponent(w.partner_name || 'Driver')}&am=${Number(w.amount || 0)}&cu=INR`}
                  className="btn btn-sm btn-primary"
                >
                  💳 Pay via UPI App
                </a>
              )}
            </div>
          </div>
          <form onSubmit={handleConfirmWithdrawalPay}>
            <div className="grid-2">
              <div className="field">
                <label>Payment Method *</label>
                <select className="select" value={withdrawPayForm.payment_method} onChange={(e) => setWithdrawPayForm({ ...withdrawPayForm, payment_method: e.target.value })}>
                  <option value="CASHFREE">CASHFREE</option><option value="UPI">UPI</option><option value="IMPS">IMPS</option><option value="NEFT">NEFT</option><option value="BANK">BANK</option>
                </select>
              </div>
              <div className="field">
                <label>Transaction ID / UTR *</label>
                <input className="input" required value={withdrawPayForm.transaction_id} onChange={(e) => setWithdrawPayForm({ ...withdrawPayForm, transaction_id: e.target.value })} placeholder="UTR / UPI Ref No." />
              </div>
            </div>
            <div className="field"><label>Notes</label><input className="input" value={withdrawPayForm.notes} onChange={(e) => setWithdrawPayForm({ ...withdrawPayForm, notes: e.target.value })} /></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={closeFinancePage}>Cancel</button>
              <button type="submit" className="btn btn-success">Confirm Payment & Record Txn</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'partner-history') {
    const s = actionPage.partnerSummary;
    const partnerPayouts = payouts.filter((p) => String(p.partner_id) === String(s.partner_id));
    const partnerEarnings = (earningsData.earnings || []).filter((er) => String(er.partner_id) === String(s.partner_id));
    const lastPayout = partnerPayouts[0] || null;
    return (
      <div className="admin-subpage-stack">
        <AdminSubPageHeader
          eyebrow="Partner Payment & Campaign History"
          title={`${s.full_name} (${s.partner_code})`}
          subtitle={`Mobile: ${s.mobile || '—'} · Payout Account: ${s.payout_account || s.payout_masked || '—'}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          actions={
            s.pending_payout > 0 ? (
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => {
                  setPayoutForm({ amount: String(s.pending_payout), payment_method: 'CASHFREE', transaction_reference: '', batch_label: '', notes: '' });
                  setActionPage({ type: 'partner-payout', partnerSummary: s });
                }}
              >
                💸 Pay Pending
              </button>
            ) : null
          }
        />

        <div className="grid-4" style={{ gap: 12 }}>
          <div className="stat-card">
            <div className="stat-label">Gross Earned</div>
            <div className="stat-value">{formatCurrency(s.gross_earned)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Payout</div>
            <div className="stat-value" style={{ color: 'var(--warning-text)' }}>{formatCurrency(s.pending_payout)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Paid</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{formatCurrency(s.paid_amount)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Last Pay</div>
            <div className="stat-value" style={{ color: 'var(--primary)' }}>{formatCurrency(lastPayout ? lastPayout.amount : 0)}</div>
            <div className="stat-sub">{lastPayout ? formatDateTime(lastPayout.paid_at) : 'No payout yet'}</div>
          </div>
        </div>

        <div className="card">
          <h4 className="card-title">Payout Transactions ({partnerPayouts.length})</h4>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Payout Code</th><th>Amount</th><th>Method</th><th>Transaction Ref / UTR</th><th>Remark</th><th>Date & Time</th></tr>
              </thead>
              <tbody>
                {partnerPayouts.length === 0 ? (
                  <tr><td colSpan={6} className="empty-state">No payouts recorded yet for this driver.</td></tr>
                ) : (
                  partnerPayouts.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.payout_code}</strong></td>
                      <td style={{ fontWeight: 800, color: 'var(--success)' }}>{formatCurrency(p.amount)}</td>
                      <td>{p.payment_method}</td>
                      <td>{p.transaction_reference}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.batch_label || p.notes || '—'}</td>
                      <td style={{ fontSize: 12 }}>{formatDateTime(p.paid_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h4 className="card-title">Shop & Campaign Earnings Breakdown ({partnerEarnings.length})</h4>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Code</th><th>Shop / Campaign</th><th>Vehicle</th><th>Earning Date</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {partnerEarnings.length === 0 ? (
                  <tr><td colSpan={6} className="empty-state">No campaign earning entries found.</td></tr>
                ) : (
                  partnerEarnings.map((er) => (
                    <tr key={er.id}>
                      <td><strong>{er.earning_code}</strong></td>
                      <td>
                        <strong>{er.shop_name || er.campaign_name || '—'}</strong>
                        {er.campaign_name && er.shop_name && (
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{er.campaign_name}</div>
                        )}
                      </td>
                      <td>{er.vehicle_code || '—'}</td>
                      <td style={{ fontSize: 12 }}>{er.earning_date || '—'}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(er.amount)}</td>
                      <td><ApprovalBadge status={er.payout_status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'partner-payout') {
    const s = actionPage.partnerSummary;
    const activePayAmount = Number(payoutForm.amount || s.pending_payout || 0);
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Partner Payout Page"
          title={`Mark Partner Payout — ${s.full_name}`}
          subtitle={`Pending Payout: ${formatCurrency(s.pending_payout)} · Account: ${s.payout_account || s.payout_masked}`}
          backLabel="← Back"
          onBack={closeFinancePage}
        />
        <div className="card">
          <div style={{ padding: 14, borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Step 1: Pay To Driver Account ({s.payout_method || 'UPI'})</div>
              <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-strong)', marginTop: 3 }}>
                {s.payout_account || s.payout_masked || 'Not provided'} · <span style={{ color: 'var(--primary)' }}>{formatCurrency(activePayAmount)}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Driver Mobile: {s.mobile || '—'} · Total Due: {formatCurrency(s.pending_payout)}</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(s.payout_account || s.payout_masked) && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(String(s.payout_account || s.payout_masked));
                    setMsg(`Copied ${s.payout_account || s.payout_masked}`);
                  }}
                >
                  📋 Copy Account
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm btn-mauve"
                onClick={() => handleCashfreeDirectPayout(s)}
              >
                ⚡ Pay {formatCurrency(activePayAmount)} via Cashfree Payout
              </button>
              {String(s.payout_account || '').includes('@') && (
                <a
                  href={`upi://pay?pa=${encodeURIComponent(s.payout_account.trim())}&pn=${encodeURIComponent(s.full_name || 'Driver')}&am=${activePayAmount}&cu=INR`}
                  className="btn btn-sm btn-primary"
                >
                  💳 Pay {formatCurrency(activePayAmount)} via UPI
                </a>
              )}
            </div>
          </div>
          <form onSubmit={handleProcessPayout}>
            <div className="grid-3">
              <div className="field">
                <label>Pay Amount (₹) * (Max: ₹{s.pending_payout})</label>
                <input
                  className="input"
                  type="number"
                  min="1"
                  max={s.pending_payout}
                  step="0.01"
                  required
                  value={payoutForm.amount}
                  onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                  placeholder={String(s.pending_payout)}
                />
              </div>
              <div className="field">
                <label>Payment Method</label>
                <select className="select" value={payoutForm.payment_method} onChange={(e) => setPayoutForm({ ...payoutForm, payment_method: e.target.value })}>
                  <option value="CASHFREE">CASHFREE</option><option value="UPI">UPI</option><option value="IMPS">IMPS</option><option value="NEFT">NEFT</option><option value="BANK_TRANSFER">BANK_TRANSFER</option><option value="CASH">CASH</option>
                </select>
              </div>
              <div className="field"><label>Transaction Reference *</label><input className="input" required value={payoutForm.transaction_reference} onChange={(e) => setPayoutForm({ ...payoutForm, transaction_reference: e.target.value })} placeholder="Paste UTR / UPI Ref here" /></div>
            </div>
            <div className="field"><label>Payment Note / Remark (Optional)</label><input className="input" value={payoutForm.batch_label} onChange={(e) => setPayoutForm({ ...payoutForm, batch_label: e.target.value })} placeholder="e.g. Partial payment, Advance, or Weekly settlement" /></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={closeFinancePage}>Cancel</button>
              <button type="submit" className="btn btn-success">Confirm Payout</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'partner-delete') {
    const s = actionPage.partnerSummary;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Partner Record"
          title={`Delete Partner ${s.full_name}?`}
          subtitle={`Partner Code: ${s.partner_code} · Account: ${s.payout_masked}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          noticeTone="danger"
          notice="This permanently deletes this partner and unengaged vehicle records if no active ads exist."
          details={[
            { label: 'Gross Earned', value: formatCurrency(s.gross_earned) },
            { label: 'Pending Payout', value: formatCurrency(s.pending_payout) },
            { label: 'Paid Amount', value: formatCurrency(s.paid_amount) },
            { label: 'Partner Code', value: s.partner_code }
          ]}
          confirmLabel="Permanently Delete Partner"
          confirmTone="danger"
          onConfirm={() => confirmDeletePartnerSummary(s)}
        />
      </>
    );
  }

  if (actionPage?.type === 'invoice-receipt') {
    const inv = actionPage.invoice;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow="Client Receipt Page"
          title={`Record Client Receipt — ${inv.invoice_number}`}
          subtitle={`${inv.client_name} · ${inv.campaign_name} · Outstanding: ${formatCurrency(inv.outstanding_balance)}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          badge={<ApprovalBadge status={inv.status} />}
        />
        <div className="card">
          <form onSubmit={handleRecordReceipt}>
            <div className="grid-2">
              <div className="field"><label>Amount (₹) *</label><input className="input" type="number" step="0.01" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></div>
              <div className="field"><label>Method</label><input className="input" value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })} /></div>
            </div>
            <div className="field"><label>Transaction Reference *</label><input className="input" required value={payForm.transaction_reference} onChange={(e) => setPayForm({ ...payForm, transaction_reference: e.target.value })} /></div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn" onClick={closeFinancePage}>Cancel</button>
              <button type="submit" className="btn btn-success">Record Receipt</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'invoice-delete') {
    const inv = actionPage.invoice;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Client Invoice"
          title={`Delete Invoice ${inv.invoice_number}?`}
          subtitle={`${inv.client_name} · ${inv.campaign_name}`}
          backLabel="← Back"
          onBack={closeFinancePage}
          badge={<ApprovalBadge status={inv.status} />}
          noticeTone="danger"
          notice="This permanently deletes the invoice if no payments have been recorded against it."
          details={[
            { label: 'Client', value: inv.client_name },
            { label: 'Total Amount', value: formatCurrency(inv.total_amount) },
            { label: 'Paid Amount', value: formatCurrency(inv.paid_amount) },
            { label: 'Outstanding', value: formatCurrency(inv.outstanding_balance) }
          ]}
          confirmLabel="Permanently Delete Invoice"
          confirmTone="danger"
          onConfirm={() => confirmDeleteInvoice(inv)}
        />
      </>
    );
  }

  const { visible: visibleWithdrawals, total: totalWithdrawals } = getVisibleLatest(withdrawals, showAllWithdrawals);
  const { visible: visiblePartnerSummaries, total: totalPartnerSummaries } = getVisibleLatest(earningsData.partner_summaries, showAllPartners);
  const { visible: visiblePayouts, total: totalPayouts } = getVisibleLatest(payouts, showAllPayouts);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className={`btn ${tab === 'withdrawals' ? 'btn-primary' : ''}`} onClick={() => setTab('withdrawals')}>
            Driver Withdrawals {pendingWithdrawalCount > 0 ? `(${pendingWithdrawalCount})` : ''}
          </button>
          <button type="button" className={`btn ${tab === 'partner' ? 'btn-primary' : ''}`} onClick={() => setTab('partner')}>Partner Earnings & Payouts</button>
        </div>
        <button type="button" className="btn btn-mauve" onClick={handleSyncAccruals}>Run Daily Earnings Accrual</button>
      </div>

      {loading && (withdrawals.length > 0 || invoicesData.invoices.length > 0) && (
        <AdminLoader compact label="Refreshing earnings, withdrawals & invoices..." />
      )}

      {loading && withdrawals.length === 0 && earningsData.partner_summaries.length === 0 && invoicesData.invoices.length === 0 ? (
        <AdminLoader variant="finance" label="Fetching driver withdrawals, earnings & billing..." />
      ) : tab === 'withdrawals' ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Driver & Account</th>
                <th>Amount</th>
                <th>Request Date</th>
                <th>Payment / Txn ID</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleWithdrawals.length === 0 ? (
                <tr><td colSpan={7} className="empty-state">No driver withdrawal requests yet.</td></tr>
              ) : (
                visibleWithdrawals.map((w) => (
                  <tr
                    key={w.id}
                    onClick={() => {
                      setActionPage({ type: 'withdrawal-detail', withdrawal: w });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{ cursor: 'pointer' }}
                    title="Click to view full withdrawal details"
                  >
                    <td><strong>{w.withdrawal_code}</strong></td>
                    <td>
                      <strong style={{ color: 'var(--primary-mauve)' }}>{w.partner_name}</strong>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{w.partner_mobile}</div>
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCurrency(w.amount)}</td>
                    <td style={{ fontSize: 12 }}>{formatDateTime(w.requested_at)}</td>
                    <td style={{ fontSize: 12 }}>
                      {w.status === 'PAID' ? (
                        <>
                          <strong>{w.payment_method}</strong> · {w.transaction_id}
                          <div style={{ color: 'var(--success)', fontSize: 11 }}>Paid: {formatDateTime(w.paid_at)}</div>
                        </>
                      ) : w.status === 'REJECTED' ? (
                        <span style={{ color: 'var(--danger)' }}>{w.rejection_reason || 'Rejected'}</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>{w.payout_method} requested</span>
                      )}
                    </td>
                    <td><ApprovalBadge status={w.status} /></td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <ActionMenu
                        items={[
                          w.status === 'PENDING' && { key: 'approve', icon: '✅', tone: 'success', label: 'Approve', onClick: () => { setActionPage({ type: 'withdrawal-action', withdrawal: w, action: 'APPROVE' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          ['PENDING', 'APPROVED'].includes(w.status) && {
                            key: 'cashfree-pay',
                            icon: '⚡',
                            tone: 'success',
                            label: 'Pay via Cashfree',
                            onClick: () => handleCashfreeWithdrawalPayout(w)
                          },
                          ['PENDING', 'APPROVED'].includes(w.status) && {
                            key: 'paid',
                            icon: '💸',
                            tone: 'success',
                            label: 'Mark Paid',
                            onClick: () => {
                              setWithdrawPayForm({ payment_method: 'CASHFREE', transaction_id: '', notes: '' });
                              setActionPage({ type: 'withdrawal-pay', withdrawal: w });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          },
                          ['PENDING', 'APPROVED'].includes(w.status) && { key: 'reject', icon: '✖️', tone: 'warning', label: 'Reject', onClick: () => { setActionPage({ type: 'withdrawal-action', withdrawal: w, action: 'REJECT' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          { key: 'delete', icon: '🗑️', label: 'Delete Request', danger: true, onClick: () => { setActionPage({ type: 'withdrawal-delete', withdrawal: w }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                        ]}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          <div style={{ marginTop: 10 }}>
            <AdminLatestFooter total={totalWithdrawals} showAll={showAllWithdrawals} onToggle={() => setShowAllWithdrawals((s) => !s)} noun="withdrawals" />
          </div>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Partner</th><th>Payout Profile</th><th>Gross Earned</th><th>Pending</th><th>Last Pay</th><th>Action</th></tr></thead>
              <tbody>
                {visiblePartnerSummaries.map((s) => {
                  const lastPayout = payouts.find((p) => String(p.partner_id) === String(s.partner_id));
                  return (
                  <tr
                    key={s.partner_id}
                    onClick={() => {
                      setActionPage({ type: 'partner-history', partnerSummary: s });
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{ cursor: 'pointer' }}
                    title="Click to view full payment & shop history"
                  >
                    <td><strong style={{ color: 'var(--primary-mauve)' }}>{s.full_name}</strong> ({s.partner_code})</td>
                    <td>{s.payout_masked}</td>
                    <td>{formatCurrency(s.gross_earned)}</td>
                    <td style={{ fontWeight: 700, color: s.pending_payout > 0 ? 'var(--warning-text)' : 'var(--text-muted)' }}>{formatCurrency(s.pending_payout)}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 700 }}>
                      {formatCurrency(lastPayout ? lastPayout.amount : 0)}
                      {lastPayout?.paid_at && (
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 500 }}>{formatDateTime(lastPayout.paid_at)}</div>
                      )}
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <ActionMenu
                        items={[
                          { key: 'history', icon: '📜', label: 'Payment History', onClick: () => { setActionPage({ type: 'partner-history', partnerSummary: s }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          { key: 'pay', icon: '💸', tone: 'success', label: 'Pay Pending (Cashfree)', disabled: s.pending_payout <= 0, onClick: () => { setPayoutForm({ amount: String(s.pending_payout), payment_method: 'CASHFREE', transaction_reference: '', batch_label: '', notes: '' }); setActionPage({ type: 'partner-payout', partnerSummary: s }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                          { key: 'delete', icon: '🗑️', label: 'Delete Partner', danger: true, onClick: () => { setActionPage({ type: 'partner-delete', partnerSummary: s }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                        ]}
                      />
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <AdminLatestFooter total={totalPartnerSummaries} showAll={showAllPartners} onToggle={() => setShowAllPartners((s) => !s)} noun="partner ledgers" />

          <div className="card">
            <h4 className="card-title">Recent Payout Batches ({payouts.length})</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Payout Code</th><th>Partner</th><th>Amount</th><th>Method</th><th>Transaction Ref</th><th>Date</th></tr></thead>
                <tbody>
                  {visiblePayouts.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.payout_code}</strong></td>
                      <td>{p.partner_name} ({p.partner_code})</td>
                      <td>{formatCurrency(p.amount)}</td>
                      <td>{p.payment_method}</td>
                      <td>{p.transaction_reference}</td>
                      <td>{formatDateTime(p.paid_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 10 }}>
              <AdminLatestFooter total={totalPayouts} showAll={showAllPayouts} onToggle={() => setShowAllPayouts((s) => !s)} noun="payout batches" />
            </div>
          </div>
        </>
      )}

      {showInvoiceModal && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ marginTop: 0 }}>Create Client Campaign Invoice</h3>
            <form onSubmit={handleCreateInvoice}>
              <div className="grid-2">
                <div className="field">
                  <label>Client *</label>
                  <select className="select" required value={invForm.client_id} onChange={(e) => setInvForm({ ...invForm, client_id: e.target.value, campaign_id: '' })}>
                    <option value="">Select client...</option>
                    {clients.map((cl) => <option key={cl.id} value={cl.id}>{cl.company_name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Campaign *</label>
                  <select className="select" required value={invForm.campaign_id} onChange={(e) => setInvForm({ ...invForm, campaign_id: e.target.value })}>
                    <option value="">Select campaign...</option>
                    {campaigns.filter((c) => String(c.client_id) === String(invForm.client_id)).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field"><label>Subtotal (₹) *</label><input className="input" type="number" required value={invForm.subtotal_amount} onChange={(e) => setInvForm({ ...invForm, subtotal_amount: e.target.value })} /></div>
                <div className="field"><label>GST %</label><input className="input" type="number" value={invForm.tax_percent} onChange={(e) => setInvForm({ ...invForm, tax_percent: e.target.value })} /></div>
              </div>
              <div className="field"><label>Notes</label><input className="input" value={invForm.notes} onChange={(e) => setInvForm({ ...invForm, notes: e.target.value })} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setShowInvoiceModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Issue Invoice</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export function AdminSettingsAudit() {
  const [staff, setStaff] = useState([]);
  const [settings, setSettings] = useState({});
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAllStaff, setShowAllStaff] = useState(false);
  const [showAllLogs, setShowAllLogs] = useState(false);
  const [actionPage, setActionPage] = useState(null);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '', role_code: 'CITY_ADMIN', assigned_city: 'Lucknow', two_factor_enabled: false });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cfgRes, logRes] = await Promise.all([
        apiRequest('ADMIN', '/api/admin/staff'),
        apiRequest('ADMIN', '/api/admin/settings'),
        apiRequest('ADMIN', '/api/admin/audit-logs?limit=60')
      ]);
      setStaff(sRes.staff || []);
      setSettings(cfgRes.settings || {});
      setLogs(logRes.audit_logs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('ADMIN', '/api/admin/staff'),
      apiRequest('ADMIN', '/api/admin/settings'),
      apiRequest('ADMIN', '/api/admin/audit-logs?limit=60')
    ]).then(([sRes, cfgRes, logRes]) => {
      if (!active) return;
      setStaff(sRes.staff || []);
      setSettings(cfgRes.settings || {});
      setLogs(logRes.audit_logs || []);
    }).catch((err) => {
      if (active) setError(err.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function closeSettingsPage() {
    setActionPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveSettings(e) {
    e.preventDefault();
    try {
      await apiRequest('ADMIN', '/api/admin/settings', { method: 'PUT', body: settings });
      setMsg('System settings updated');
    } catch (err) { setError(err.message); }
  }

  async function createStaff(e) {
    e.preventDefault();
    try {
      await apiRequest('ADMIN', '/api/admin/staff', { method: 'POST', body: staffForm });
      setMsg('Admin staff user created');
      setStaffForm({ name: '', email: '', password: '', role_code: 'CITY_ADMIN', assigned_city: 'Lucknow', two_factor_enabled: false });
      load();
    } catch (err) { setError(err.message); }
  }

  async function confirmToggle2FA(u) {
    try {
      await apiRequest('ADMIN', `/api/admin/staff/${u.id}`, {
        method: 'PATCH',
        body: { two_factor_enabled: !u.two_factor_enabled }
      });
      setMsg(`2FA ${!u.two_factor_enabled ? 'enabled' : 'disabled'} for ${u.name}`);
      closeSettingsPage();
      load();
    } catch (err) { setError(err.message); }
  }

  async function confirmDeleteStaff(u) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/staff/${u.id}`, { method: 'DELETE' });
      setMsg(`Deleted staff user ${u.name}`);
      closeSettingsPage();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading && staff.length === 0 && logs.length === 0) {
    return <AdminLoader variant="settings" label="Fetching staff permissions, settings & audit logs..." />;
  }

  if (actionPage?.type === 'toggle-2fa') {
    const u = actionPage.user;
    const next2fa = !u.two_factor_enabled;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Staff Security Page"
          title={`${next2fa ? 'Enable' : 'Disable'} 2FA for ${u.name}`}
          subtitle={`${u.email} · Role: ${u.role_code}`}
          backLabel="← Back to Settings & Staff"
          onBack={closeSettingsPage}
          badge={<ApprovalBadge status={u.status} />}
          noticeTone={next2fa ? 'success' : 'warn'}
          notice={`Two-Factor Authentication will be ${next2fa ? 'enabled' : 'disabled'} for this staff account.`}
          details={[
            { label: 'Staff Name', value: u.name },
            { label: 'Email', value: u.email },
            { label: 'Role', value: u.role_code },
            { label: 'Assigned City', value: u.assigned_city || 'All Cities' }
          ]}
          confirmLabel={next2fa ? 'Confirm Enable 2FA' : 'Confirm Disable 2FA'}
          confirmTone={next2fa ? 'success' : 'primary'}
          onConfirm={() => confirmToggle2FA(u)}
        />
      </>
    );
  }

  if (actionPage?.type === 'delete-staff') {
    const u = actionPage.user;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Admin Staff User"
          title={`Delete ${u.name}?`}
          subtitle={`${u.email} · Role: ${u.role_code}`}
          backLabel="← Back to Settings & Staff"
          onBack={closeSettingsPage}
          badge={<ApprovalBadge status={u.status} />}
          noticeTone="danger"
          notice="This permanently deletes this admin staff account and revokes portal access."
          details={[
            { label: 'Staff Name', value: u.name },
            { label: 'Email', value: u.email },
            { label: 'Role', value: u.role_code },
            { label: 'City', value: u.assigned_city || 'All Cities' }
          ]}
          confirmLabel="Permanently Delete Staff"
          confirmTone="danger"
          onConfirm={() => confirmDeleteStaff(u)}
        />
      </>
    );
  }

  const latestStaffFirst = [...staff].reverse();
  const { visible: visibleStaff, total: totalStaff } = getVisibleLatest(latestStaffFirst, showAllStaff);
  const { visible: visibleLogs, total: totalLogs } = getVisibleLatest(logs, showAllLogs);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {loading && <AdminLoader compact label="Refreshing staff & settings..." />}
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Admin Staff & 2FA Controls</h3>
          <div className="table-wrap" style={{ marginBottom: 10 }}>
            <table className="data-table">
              <thead><tr><th>Name</th><th>Role</th><th>2FA</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {visibleStaff.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td>
                      <span className="badge badge-blue">{u.role_code}</span>
                      {u.assigned_city && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>📍 {u.assigned_city}</div>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${u.two_factor_enabled ? 'badge-green' : 'badge-slate'}`}>
                        {u.two_factor_enabled ? '2FA On' : '2FA Off'}
                      </span>
                    </td>
                    <td><ApprovalBadge status={u.status} /></td>
                    <td>
                      <ActionMenu
                        items={[
                          {
                            key: '2fa',
                            icon: '🔐',
                            tone: u.two_factor_enabled ? 'warning' : 'success',
                            label: u.two_factor_enabled ? 'Disable 2FA' : 'Enable 2FA',
                            onClick: () => { setActionPage({ type: 'toggle-2fa', user: u }); window.scrollTo({ top: 0, behavior: 'smooth' }); }
                          },
                          { key: 'delete', icon: '🗑️', label: 'Delete Staff', danger: true, onClick: () => { setActionPage({ type: 'delete-staff', user: u }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginBottom: 14 }}>
            <AdminLatestFooter total={totalStaff} showAll={showAllStaff} onToggle={() => setShowAllStaff((s) => !s)} noun="staff members" />
          </div>
          <form onSubmit={createStaff} style={{ background: 'var(--surface-muted)', padding: 12, borderRadius: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Add Staff User</div>
            <div className="grid-2">
              <div className="field"><label>Name</label><input className="input" required value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} /></div>
              <div className="field"><label>Email</label><input className="input" type="email" required value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} /></div>
              <div className="field"><label>Password</label><input className="input" required value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} /></div>
              <div className="field"><label>Role</label>
                <select className="select" value={staffForm.role_code} onChange={(e) => setStaffForm({ ...staffForm, role_code: e.target.value })}>
                  <option value="CITY_ADMIN">City Admin (City-Scoped)</option>
                  <option value="AREA_MANAGER">Area Manager (City & Area-Scoped)</option>
                  <option value="OPERATIONS_ADMIN">Operations Admin</option>
                  <option value="FINANCE_ADMIN">Finance Admin</option>
                  <option value="SUPPORT_STAFF">Support Staff</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                </select>
              </div>
              {staffForm.role_code !== 'SUPER_ADMIN' && (
                <div className="field">
                  <label>Assigned City {staffForm.role_code === 'CITY_ADMIN' ? '*' : '(Optional)'}</label>
                  <input
                    className="input"
                    list="evijay-admin-cities"
                    required={staffForm.role_code === 'CITY_ADMIN'}
                    placeholder="e.g. Lucknow, Kanpur, Delhi"
                    value={staffForm.assigned_city}
                    onChange={(e) => setStaffForm({ ...staffForm, assigned_city: e.target.value })}
                  />
                  <datalist id="evijay-admin-cities">
                    <option value="Muzaffarpur" />
                    <option value="Lucknow" />
                    <option value="Kanpur" />
                    <option value="Delhi" />
                    <option value="Gurugram" />
                    <option value="Varanasi" />
                    <option value="Muzaffarnagar" />
                    <option value="Muzaffarpur" />
                    <option value="Samastipur" />
                    <option value="Noida" />
                    <option value="Jaipur" />
                  </datalist>
                </div>
              )}
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Create Staff User</button>
          </form>
        </div>

        <div className="card">
          <h3 className="card-title">GPS, Retention & Support Settings</h3>
          <form onSubmit={saveSettings}>
            <div className="grid-2">
              <div className="field"><label>Support Phone</label><input className="input" value={settings.support_phone || ''} onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })} /></div>
              <div className="field"><label>GPS Update Interval (sec)</label><input className="input" type="number" value={settings.gps_default_interval_seconds || ''} onChange={(e) => setSettings({ ...settings, gps_default_interval_seconds: e.target.value })} /></div>
              <div className="field"><label>GPS Stale Threshold (min)</label><input className="input" type="number" value={settings.gps_stale_minutes || ''} onChange={(e) => setSettings({ ...settings, gps_stale_minutes: e.target.value })} /></div>
              <div className="field"><label>GPS Unavailable Threshold (min)</label><input className="input" type="number" value={settings.gps_unavailable_minutes || ''} onChange={(e) => setSettings({ ...settings, gps_unavailable_minutes: e.target.value })} /></div>
              <div className="field"><label>Route Gap Threshold (min)</label><input className="input" type="number" value={settings.gps_gap_minutes || ''} onChange={(e) => setSettings({ ...settings, gps_gap_minutes: e.target.value })} /></div>
              <div className="field"><label>GPS Data Retention (days)</label><input className="input" type="number" value={settings.gps_retention_days || ''} onChange={(e) => setSettings({ ...settings, gps_retention_days: e.target.value })} /></div>
            </div>
            <div className="field"><label>Partner & Client Privacy Notice</label><textarea className="textarea" rows={3} value={settings.privacy_notice_text || ''} onChange={(e) => setSettings({ ...settings, privacy_notice_text: e.target.value })} /></div>
            <button type="submit" className="btn btn-primary">Save Settings</button>
          </form>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Immutable Audit Trail ({logs.length})</h3>
        <div className="table-wrap" style={{ maxHeight: 300, overflowY: 'auto' }}>
          <table className="data-table">
            <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead>
            <tbody>
              {visibleLogs.map((l) => (
                <tr key={l.id}>
                  <td style={{ fontSize: 12 }}>{formatDateTime(l.created_at)}</td>
                  <td>{l.actor_name} <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>({l.actor_role || 'SYS'})</span></td>
                  <td><strong>{l.action}</strong></td>
                  <td>{l.entity_type} #{l.entity_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 10 }}>
          <AdminLatestFooter total={totalLogs} showAll={showAllLogs} onToggle={() => setShowAllLogs((s) => !s)} noun="audit logs" />
        </div>
      </div>
    </div>
  );
}
