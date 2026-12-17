import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, formatCurrency, getStoredSession, uploadImageFile } from '../../lib/api';
import { ApprovalBadge } from '../../components/Badges';
import { ActionMenu, AdminConfirmPage, AdminLatestFooter, AdminLoader, AdminSubPageHeader } from '../../components/AdminUi';
import { getVisibleLatest } from '../../lib/adminHelpers';

function createHandoffId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return String(Date.now());
}

const BUSINESS_CATEGORIES = [
  'Cosmetics & Gifting',
  'Jewellery',
  'EV Vehicles',
  'Saree & Suits',
  'Electronics Super Market',
  'Real Estate',
  'Wedding Halls',
  'Cafe / Restaurant',
  'Schools / Institutes',
  'Pharmacy/ Chemistry',
  'Dental Clinic',
  'Grocery',
  'Tiles & Marbles',
  'Car Care / Detailing',
  'Advesting/Display Boards',
  'Driving Schools',
  'Mithai / Sweet Shops',
  'Gym',
  'Furniture',
  'Salon / Parlour',
  'Hotels & Hospitality',
  'Transport & Travels',
  'Banking & Finance',
  'Ply Mills & Wood Work',
  'Printing Press',
  'Govt. Schemes',
  'Product Company',
  'NGO / Foundation',
  'Hospitals & Clinics',
  'All Others'
];

export default function AdminClients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [actionPage, setActionPage] = useState(null); // null | { type: 'manage' | 'status' | 'delete', client, data?, nextStatus?, detailLoading? }
  const [showCreate, setShowCreate] = useState(false);
  const [creditModalClient, setCreditModalClient] = useState(null);
  const [creditForm, setCreditForm] = useState({ credits: '1000', note: '' });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    company_name: '',
    brand_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    city: '',
    billing_address: '',
    gstin: '',
    business_category: 'Cosmetics & Gifting',
    custom_business_category: '',
    allow_campaign_creation: false,
    allow_assignment_requests: true,
    allow_support_requests: true,
    logo: '',
    owner_name: '',
    owner_email: '',
    owner_password: ''
  });

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    client_role: 'VIEWER'
  });

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('ADMIN', `/api/admin/clients?search=${encodeURIComponent(search)}`);
      setClients(res.clients || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  function closeActionPage() {
    setActionPage(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function openClientPage(client) {
    setError('');
    setActionPage({ type: 'manage', client, data: null, detailLoading: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const res = await apiRequest('ADMIN', `/api/admin/clients/${client.id}`);
      setActionPage({ type: 'manage', client: res.client, data: res, detailLoading: false });
    } catch (err) {
      setError(err.message);
      setActionPage(null);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) setLoading(true);
        return apiRequest('ADMIN', `/api/admin/clients?search=${encodeURIComponent(search)}`);
      })
      .then((res) => { if (active) setClients(res.clients || []); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search]);

  async function handleCreateClient(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const logoUrl = form.logo
        ? await uploadImageFile('ADMIN', form.logo, { category: 'logos', prefix: form.brand_name || form.company_name || 'client-logo', maxSize: 720 })
        : undefined;
      const payload = {
        company_name: form.company_name,
        brand_name: form.brand_name || form.company_name,
        contact_person: form.contact_person,
        mobile: form.mobile,
        email: form.email,
        city: form.city || undefined,
        billing_address: form.billing_address,
        gstin: form.gstin,
        business_category: form.business_category === 'All Others'
          ? (form.custom_business_category.trim() || 'All Others')
          : (form.business_category || 'All Others'),
        allow_campaign_creation: form.allow_campaign_creation,
        allow_assignment_requests: form.allow_assignment_requests,
        allow_support_requests: form.allow_support_requests,
        logo: logoUrl || undefined,
        initial_user: form.owner_email ? {
          name: form.owner_name || form.contact_person,
          email: form.owner_email,
          mobile: form.mobile,
          password: form.owner_password || undefined,
          client_role: 'CLIENT_OWNER'
        } : undefined
      };
      const res = await apiRequest('ADMIN', '/api/admin/clients', { method: 'POST', body: payload });
      setMsg(`Created client ${res.client.client_code}${res.initial_user?.invite_token ? ` (Invite token: ${res.initial_user.invite_token})` : ''}`);
      setShowCreate(false);
      setForm({
        company_name: '', brand_name: '', contact_person: '', mobile: '', email: '', city: '',
        billing_address: '', gstin: '', business_category: 'Cosmetics & Gifting', custom_business_category: '',
        allow_campaign_creation: false, allow_assignment_requests: true, allow_support_requests: true,
        logo: '', owner_name: '', owner_email: '', owner_password: ''
      });
      loadClients();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAdminAddCredits(e) {
    e.preventDefault();
    if (!creditModalClient) return;
    setError('');
    setMsg('');
    try {
      const res = await apiRequest('ADMIN', `/api/admin/clients/${creditModalClient.id}/credits`, {
        method: 'POST',
        body: { credits: Number(creditForm.credits), note: creditForm.note }
      });
      setMsg(`Added ${creditForm.credits} Credits to ${creditModalClient.company_name} (New Balance: ${res.credit_balance} Credits)`);
      setCreditModalClient(null);
      setCreditForm({ credits: '1000', note: '' });
      loadClients();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmToggleStatus(client, newStatus) {
    try {
      await apiRequest('ADMIN', `/api/admin/clients/${client.id}`, {
        method: 'PATCH',
        body: { status: newStatus }
      });
      setMsg(`Client ${client.client_code} updated to ${newStatus}`);
      setActionPage(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      loadClients();
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeleteClient(client) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/clients/${client.id}`, { method: 'DELETE' });
      setMsg(`Deleted client ${client.company_name} (${client.client_code})`);
      setActionPage(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      loadClients();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdateCategory(client, category) {
    try {
      await apiRequest('ADMIN', `/api/admin/clients/${client.id}`, {
        method: 'PATCH',
        body: { business_category: category }
      });
      setMsg(`Business category updated to ${category}`);
      openClientPage(client);
      loadClients();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleLoginAsClient(client) {
    setError('');
    setMsg('');
    const popup = window.open('about:blank', '_blank');
    try {
      const res = await apiRequest('ADMIN', `/api/admin/clients/${client.id}/impersonate`, {
        method: 'POST',
        body: {}
      });
      const handoffId = createHandoffId();
      localStorage.setItem(`evijay_client_handoff_${handoffId}`, JSON.stringify(res));
      const targetUrl = `/client?handoff=${encodeURIComponent(handoffId)}`;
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

  async function handleAddClientUser(e) {
    e.preventDefault();
    const targetClient = actionPage?.data?.client || actionPage?.client;
    if (!targetClient) return;
    setError('');
    try {
      const res = await apiRequest('ADMIN', `/api/admin/clients/${targetClient.id}/users`, {
        method: 'POST',
        body: userForm
      });
      setMsg(`Added client user ${res.user.name}${res.user.invite_token ? ` — Invite Token: ${res.user.invite_token}` : ''}`);
      setUserForm({ name: '', email: '', mobile: '', password: '', client_role: 'VIEWER' });
      openClientPage(targetClient);
      loadClients();
    } catch (err) {
      setError(err.message);
    }
  }

  if (actionPage?.type === 'status') {
    const c = actionPage.client;
    const isSuspend = actionPage.nextStatus === 'SUSPENDED';
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Client Account Status"
          title={`${isSuspend ? 'Suspend' : 'Activate'} ${c.company_name}`}
          subtitle={`Client Code: ${c.client_code} · Contact: ${c.contact_person}`}
          backLabel="← Back to Clients"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={c.status} />}
          noticeTone={isSuspend ? 'warn' : 'success'}
          notice={isSuspend
            ? 'Suspending this client will block portal login until reactivated.'
            : 'Activating this client restores full portal and campaign access.'}
          details={[
            { label: 'Client Code', value: c.client_code },
            { label: 'Current Status', value: c.status },
            { label: 'Target Status', value: actionPage.nextStatus },
            { label: 'Email / Mobile', value: `${c.email} · ${c.mobile}` }
          ]}
          confirmLabel={isSuspend ? 'Confirm Suspend Client' : 'Confirm Activate Client'}
          confirmTone={isSuspend ? 'primary' : 'success'}
          onConfirm={() => confirmToggleStatus(c, actionPage.nextStatus)}
        />
      </>
    );
  }

  if (actionPage?.type === 'delete') {
    const c = actionPage.client;
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow="Delete Client Record"
          title={`Delete ${c.company_name}?`}
          subtitle={`Client Code: ${c.client_code} · Contact: ${c.contact_person}`}
          backLabel="← Back to Clients"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={c.status} />}
          noticeTone="danger"
          notice="This permanently deletes the client account and associated records if no active ads are running."
          details={[
            { label: 'Client Code', value: c.client_code },
            { label: 'Campaigns', value: `${c.active_campaign_count} active / ${c.campaign_count} total` },
            { label: 'Portal Users', value: String(c.user_count) },
            { label: 'Outstanding', value: formatCurrency(c.outstanding_balance) }
          ]}
          confirmLabel="Permanently Delete Client"
          confirmTone="danger"
          onConfirm={() => confirmDeleteClient(c)}
        />
      </>
    );
  }

  if (actionPage?.type === 'manage') {
    const selected = actionPage.data;
    const c = selected?.client || actionPage.client;
    return (
      <div className="admin-subpage-stack">
        {error && <div className="alert-banner alert-error">{error}</div>}
        {msg && <div className="alert-banner alert-success">{msg}</div>}

        <AdminSubPageHeader
          eyebrow="Client Management Page"
          title={`${c.company_name} (${c.client_code})`}
          subtitle={`${c.billing_address || 'No billing address'} · GSTIN: ${c.gstin || 'N/A'}`}
          backLabel="← Back to Clients"
          onBack={closeActionPage}
          badge={<ApprovalBadge status={c.status} />}
          actions={selected && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <select
                className="select"
                style={{ width: 'auto' }}
                value={selected.client.business_category || 'All Others'}
                onChange={(e) => handleUpdateCategory(selected.client, e.target.value)}
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <button type="button" className="btn btn-sm btn-mauve" onClick={() => { setCreditModalClient(selected.client); setCreditForm({ credits: '1000', note: '' }); }}>
                💳 Add Credits ({Number(selected.client.credit_balance || 0)} Cr)
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => handleLoginAsClient(selected.client)}>
                Client Login →
              </button>
            </div>
          )}
        />

        {actionPage.detailLoading || !selected ? (
          <AdminLoader variant="detail" label={`Loading ${c.company_name} details...`} />
        ) : (
          <div className="card">
            <div className="grid-2">
              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Client Portal Users ({selected.users.length})</h4>
                <div className="table-wrap" style={{ marginBottom: 12 }}>
                  <table className="data-table">
                    <thead>
                      <tr><th>Name</th><th>Email / Mobile</th><th>Role</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {selected.users.map((u) => (
                        <tr key={u.id}>
                          <td>{u.name}</td>
                          <td>{u.email || u.mobile}{u.invite_token ? <div style={{ fontSize: 10, color: 'var(--accent-coral)' }}>Invite: {u.invite_token.slice(0, 12)}...</div> : null}</td>
                          <td><span className="badge badge-blue">{u.client_role}</span></td>
                          <td><ApprovalBadge status={u.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <form onSubmit={handleAddClientUser} style={{ background: 'var(--surface-muted)', padding: 12, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Add / Invite Client Portal User</div>
                  <div className="grid-2">
                    <div className="field"><label>Full Name</label><input className="input" required value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} /></div>
                    <div className="field"><label>Role</label>
                      <select className="select" value={userForm.client_role} onChange={(e) => setUserForm({ ...userForm, client_role: e.target.value })}>
                        <option value="CLIENT_OWNER">Client Owner</option>
                        <option value="CAMPAIGN_MANAGER">Campaign Manager</option>
                        <option value="VIEWER">Reporting Viewer</option>
                      </select>
                    </div>
                    <div className="field"><label>Email</label><input className="input" type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} /></div>
                    <div className="field"><label>Password (leave blank for invite link)</label><input className="input" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} /></div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">Add User to Client</button>
                </form>
              </div>

              <div>
                <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>Campaigns ({selected.campaigns.length}) & Billing ({selected.invoices.length})</h4>
                <div className="table-wrap" style={{ marginBottom: 12 }}>
                  <table className="data-table">
                    <thead><tr><th>Campaign</th><th>City</th><th>Status</th><th>Active Vehicles</th></tr></thead>
                    <tbody>
                      {selected.campaigns.map((cm) => (
                        <tr key={cm.id}>
                          <td><strong>{cm.campaign_code}</strong> · {cm.name}</td>
                          <td>{cm.city}</td>
                          <td><ApprovalBadge status={cm.status} /></td>
                          <td>{cm.active_assignments}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead><tr><th>Invoice</th><th>Total</th><th>Paid</th><th>Status</th></tr></thead>
                    <tbody>
                      {selected.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td><strong>{inv.invoice_number}</strong></td>
                          <td>{formatCurrency(inv.total_amount)}</td>
                          <td>{formatCurrency(inv.paid_amount)}</td>
                          <td><ApprovalBadge status={inv.status} /></td>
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

  const currentAdmin = getStoredSession('ADMIN')?.user;
  const isAreaManager = currentAdmin?.role_code === 'AREA_MANAGER';
  const getLocationVal = (c) => (isAreaManager ? (c.area || currentAdmin?.assigned_zone || '') : (c.city || ''));
  const clientLocations = Array.from(new Set(clients.map(getLocationVal).filter(Boolean))).sort();
  const filteredClients = clients.filter((c) => {
    if (categoryFilter && (c.business_category || 'All Others') !== categoryFilter) return false;
    if (cityFilter && String(getLocationVal(c)).toLowerCase() !== cityFilter.toLowerCase()) return false;
    if (statusFilter && c.status !== statusFilter) return false;
    return true;
  });
  const { visible: visibleClients, total: totalClients } = getVisibleLatest(filteredClients, showAll);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ maxWidth: 260 }}
            placeholder="Search clients by company, code, contact..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="select" style={{ maxWidth: 200 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Client Categories ({BUSINESS_CATEGORIES.length})</option>
            {BUSINESS_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select className="select" style={{ maxWidth: 170 }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
            <option value="">{isAreaManager ? `All Areas (${clientLocations.length})` : `All Cities (${clientLocations.length})`}</option>
            {clientLocations.map((loc) => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
          <select className="select" style={{ maxWidth: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add New Client</button>
      </div>

      {loading && clients.length > 0 && <AdminLoader compact label="Fetching clients..." />}
      {loading && clients.length === 0 ? (
        <AdminLoader label="Fetching clients & portal accounts..." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client ID</th>
                <th>Company</th>
                <th>Contact</th>
                <th>{isAreaManager ? 'Area' : 'City'}</th>
                <th>Status</th>
                <th>Category</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleClients.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.client_code}</strong></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {c.logo_url ? (
                        <img
                          src={apiUrl(c.logo_url)}
                          alt={c.company_name}
                          style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: 'linear-gradient(135deg, #542B4B 0%, #E66E51 100%)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: 11.5,
                            flexShrink: 0,
                            letterSpacing: '0.03em'
                          }}
                        >
                          {String(c.company_name || 'CL')
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700 }}>{c.company_name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{c.mobile || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td>{c.contact_person}</td>
                  <td>
                    {getLocationVal(c) ? (
                      <span className={isAreaManager ? 'badge badge-green' : 'badge badge-purple'}>
                        {isAreaManager ? `📌 ${getLocationVal(c)}` : `📍 ${getLocationVal(c)}`}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                  <td><ApprovalBadge status={c.status} /></td>
                  <td><span className="badge badge-blue">{c.business_category || 'All Others'}</span></td>
                  <td>
                    <ActionMenu
                      items={[
                        { key: 'login-as', icon: '🔑', tone: 'coral', label: 'Client Login', onClick: () => handleLoginAsClient(c) },
                        { key: 'add-credits', icon: '💳', tone: 'success', label: 'Add Credits', onClick: () => { setCreditModalClient(c); setCreditForm({ credits: '1000', note: '' }); } },
                        { key: 'manage', icon: '⚙️', tone: 'purple', label: 'Manage Client', onClick: () => openClientPage(c) },
                        c.status === 'ACTIVE'
                          ? { key: 'suspend', icon: '⏸️', tone: 'warning', label: 'Suspend', onClick: () => { setActionPage({ type: 'status', client: c, nextStatus: 'SUSPENDED' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
                          : { key: 'activate', icon: '✅', tone: 'success', label: 'Activate', onClick: () => { setActionPage({ type: 'status', client: c, nextStatus: 'ACTIVE' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
                        { key: 'delete', icon: '🗑️', label: 'Delete Client', danger: true, onClick: () => { setActionPage({ type: 'delete', client: c }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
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
        <AdminLatestFooter total={totalClients} showAll={showAll} onToggle={() => setShowAll((s) => !s)} noun="clients" />
      )}

      {creditModalClient && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Add Credits — {creditModalClient.company_name}</h3>
              <button type="button" className="btn btn-sm" onClick={() => setCreditModalClient(null)}>Close</button>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
              Client Code: <strong>{creditModalClient.client_code}</strong> · Current Credits:{' '}
              <strong style={{ color: 'var(--accent-coral)' }}>{Number(creditModalClient.credit_balance || 0).toLocaleString('en-IN')} Credits</strong>
            </div>
            <form onSubmit={handleAdminAddCredits}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {[500, 1000, 5000, 10000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`btn btn-sm ${Number(creditForm.credits) === preset ? 'btn-primary' : ''}`}
                    onClick={() => setCreditForm({ ...creditForm, credits: String(preset) })}
                  >
                    + {preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
              <div className="field">
                <label>Credits to Add *</label>
                <input
                  className="input"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={creditForm.credits}
                  onChange={(e) => setCreditForm({ ...creditForm, credits: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Note (Optional)</label>
                <input
                  className="input"
                  placeholder="e.g. Promotional / advance credits"
                  value={creditForm.note}
                  onChange={(e) => setCreditForm({ ...creditForm, note: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setCreditModalClient(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Credits →</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Create New Client Account</h3>
              <button type="button" className="btn btn-sm" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <form onSubmit={handleCreateClient}>
              <div className="grid-2">
                <div className="field"><label>Company Name *</label><input className="input" required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></div>
                <div className="field"><label>Brand Name</label><input className="input" value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} /></div>
                <div className="field"><label>Contact Person *</label><input className="input" required value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} /></div>
                <div className="field"><label>Mobile *</label><input className="input" required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
                <div className="field"><label>Email *</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="field"><label>City *</label><input className="input" required list="evijay-client-cities" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Muzaffarpur, Lucknow, Delhi" /></div>
                <datalist id="evijay-client-cities">
                  {['Muzaffarpur', 'Lucknow', 'Delhi', 'Varanasi', 'Kanpur', 'Gurugram', 'Noida', 'Muzaffarnagar', 'Jaipur', 'Patna'].map((ct) => <option key={ct} value={ct} />)}
                </datalist>
              </div>
              <div className="field"><label>Billing Address</label><input className="input" value={form.billing_address} onChange={(e) => setForm({ ...form, billing_address: e.target.value })} /></div>
              <div className="grid-2">
                <div className="field">
                  <label>Business Category *</label>
                  <select className="select" required value={form.business_category} onChange={(e) => setForm({ ...form, business_category: e.target.value })}>
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Client Logo</label>
                  <input className="input" type="file" accept="image/*" onChange={(e) => {
                    if (e.target.files?.[0]) setForm({ ...form, logo: e.target.files[0] });
                  }} />
                </div>
              </div>
              {form.business_category === 'All Others' && (
                <div className="field">
                  <label>Specify Other Category *</label>
                  <input
                    className="input"
                    required
                    placeholder="Enter custom business category..."
                    value={form.custom_business_category}
                    onChange={(e) => setForm({ ...form, custom_business_category: e.target.value })}
                  />
                </div>
              )}
              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '12px 0' }} />
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>Initial Client Portal Owner Login</div>
              <div className="grid-3">
                <div className="field"><label>Owner Name</label><input className="input" value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} /></div>
                <div className="field"><label>Login Email</label><input className="input" type="email" value={form.owner_email} onChange={(e) => setForm({ ...form, owner_email: e.target.value })} /></div>
                <div className="field"><label>Initial Password</label><input className="input" value={form.owner_password} onChange={(e) => setForm({ ...form, owner_password: e.target.value })} placeholder="Blank = invite token" /></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Client</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
