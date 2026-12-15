import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, formatDateTime, uploadImageFile } from '../../lib/api';
import { ApprovalBadge } from '../../components/Badges';
import { ActionMenu, AdminConfirmPage, AdminLatestFooter, AdminLoader, AdminSubPageHeader } from '../../components/AdminUi';
import { getVisibleLatest } from '../../lib/adminHelpers';
import { getAreasForCity, getCitiesForState, getStateForCity, INDIA_STATES, INDIA_STATES_AND_CITIES } from '../../lib/indiaLocations';

function cityMatchesState(cityName, stateName) {
  const c = String(cityName || '').trim().toLowerCase();
  const s = String(stateName || '').trim().toLowerCase();
  if (!c || !s) return false;
  const matchedKey = INDIA_STATES.find((k) => k.toLowerCase() === s);
  const list = matchedKey ? (INDIA_STATES_AND_CITIES[matchedKey] || []) : [];
  return list.some((item) => item.toLowerCase() === c);
}

const STATE_PRESETS = INDIA_STATES;
const CITY_PRESETS = Object.values(INDIA_STATES_AND_CITIES).flat();

function createHandoffId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return String(Date.now());
}

export default function AdminStaffDirectory({ roleFilter = 'CITY_ADMIN', scopedCity = '', scopedState = '' }) {
  const isStateRole = roleFilter === 'STATE_ADMIN';
  const isAreaRole = roleFilter === 'AREA_MANAGER';
  const roleLabel = isStateRole ? 'State Admin' : (isAreaRole ? (scopedCity ? 'Area Manager' : 'Area Admin') : 'City Admin');
  const rolePlural = isStateRole ? 'State Admins' : (isAreaRole ? (scopedCity ? 'Area Managers' : 'Area Admins') : 'City Admins');

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionPage, setActionPage] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  function detectErrorFields(errMessage) {
    const m = String(errMessage || '').toLowerCase();
    const next = {};
    if (m.includes('email')) next.email = errMessage;
    if (m.includes('mobile')) next.mobile = errMessage;
    if (m.includes('password')) next.password = errMessage;
    if (m.includes('upload') || m.includes('category') || m.includes('image') || m.includes('photo') || m.includes('file') || m.includes('mime')) {
      next.avatar_file = errMessage;
    }
    if (m.includes('assigned_state') || m.includes('state')) next.assigned_state = errMessage;
    if (m.includes('assigned_city') || m.includes('city')) next.assigned_city = errMessage;
    if (m.includes('assigned_zone') || m.includes('area')) next.assigned_zone = errMessage;
    if (m.includes('name') && !m.includes('email')) next.name = errMessage;
    return next;
  }

  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    assigned_state: '',
    assigned_city: '',
    assigned_zone: '',
    avatar_file: null
  });

  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    mobile: '',
    assigned_state: '',
    assigned_city: '',
    assigned_zone: '',
    status: 'ACTIVE',
    password: '',
    avatar_file: null
  });

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest('ADMIN', '/api/admin/staff');
      setStaff(res.staff || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('ADMIN', '/api/admin/staff')
      .then((res) => {
        if (!active) return;
        setStaff(res.staff || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  function closeActionPage() {
    setActionPage(null);
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setFieldErrors({});
    try {
      const avatarUrl = createForm.avatar_file
        ? await uploadImageFile('ADMIN', createForm.avatar_file, { category: 'avatars', prefix: createForm.name || 'staff', maxSize: 512 })
        : undefined;
      await apiRequest('ADMIN', '/api/admin/staff', {
        method: 'POST',
        body: {
          ...createForm,
          avatar_url: avatarUrl || undefined,
          role_code: roleFilter,
          assigned_state: createForm.assigned_state || scopedState,
          assigned_city: isStateRole ? null : (createForm.assigned_city || scopedCity),
          assigned_zone: isAreaRole ? createForm.assigned_zone : null
        }
      });
      setMsg(`${roleLabel} "${createForm.name}" created successfully.`);
      setCreateForm({
        name: '',
        email: '',
        mobile: '',
        password: '',
        assigned_state: '',
        assigned_city: '',
        assigned_zone: '',
        avatar_file: null
      });
      closeActionPage();
      loadStaff();
    } catch (err) {
      setError(err.message);
      setFieldErrors(detectErrorFields(err.message));
    }
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!actionPage?.user) return;
    setError('');
    setMsg('');
    setFieldErrors({});
    try {
      const avatarUrl = editForm.avatar_file
        ? await uploadImageFile('ADMIN', editForm.avatar_file, { category: 'avatars', prefix: editForm.name || 'staff', maxSize: 512 })
        : undefined;
      const payload = {
        name: editForm.name,
        email: editForm.email || null,
        mobile: editForm.mobile || null,
        assigned_state: editForm.assigned_state || scopedState,
        assigned_city: isStateRole ? null : (editForm.assigned_city || scopedCity),
        assigned_zone: isAreaRole ? editForm.assigned_zone : null,
        status: editForm.status
      };
      if (avatarUrl) payload.avatar_url = avatarUrl;
      if (editForm.password.trim()) {
        payload.password = editForm.password.trim();
      }
      await apiRequest('ADMIN', `/api/admin/staff/${actionPage.user.id}`, {
        method: 'PATCH',
        body: payload
      });
      setMsg(`Updated ${roleLabel} "${editForm.name}".`);
      closeActionPage();
      loadStaff();
    } catch (err) {
      setError(err.message);
      setFieldErrors(detectErrorFields(err.message));
    }
  }

  async function handleToggleStatus(u) {
    setError('');
    setMsg('');
    const nextStatus = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiRequest('ADMIN', `/api/admin/staff/${u.id}`, {
        method: 'PATCH',
        body: { status: nextStatus }
      });
      setMsg(`${u.name} marked ${nextStatus}.`);
      closeActionPage();
      loadStaff();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(u) {
    setError('');
    setMsg('');
    try {
      await apiRequest('ADMIN', `/api/admin/staff/${u.id}`, { method: 'DELETE' });
      setMsg(`Deleted ${roleLabel} "${u.name}".`);
      closeActionPage();
      loadStaff();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleImpersonate(u) {
    setError('');
    setMsg('');
    const popup = window.open('about:blank', '_blank');
    try {
      const res = await apiRequest('ADMIN', `/api/admin/staff/${u.id}/impersonate`, {
        method: 'POST',
        body: {}
      });
      const handoffId = createHandoffId();
      const storageKey = isStateRole
        ? `evijay_state_admin_handoff_${handoffId}`
        : (isAreaRole ? `evijay_area_manager_handoff_${handoffId}` : `evijay_city_admin_handoff_${handoffId}`);
      localStorage.setItem(storageKey, JSON.stringify(res));
      const targetUrl = isStateRole
        ? `/stateAdmin?handoff=${encodeURIComponent(handoffId)}`
        : (isAreaRole ? `/areaManager?handoff=${encodeURIComponent(handoffId)}` : `/cityAdmin?handoff=${encodeURIComponent(handoffId)}`);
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

  const roleUsers = staff.filter((u) => u.role_code === roleFilter);
  const states = Array.from(new Set(roleUsers.map((u) => u.assigned_state).filter(Boolean))).sort();
  const staffCities = staff.map((u) => u.assigned_city).filter(Boolean);
  const cities = isStateRole
    ? Array.from(new Set([...staffCities, ...CITY_PRESETS])).sort()
    : Array.from(new Set(roleUsers.map((u) => u.assigned_city).filter(Boolean))).sort();

  const filtered = roleUsers.filter((u) => {
    if (stateFilter && String(u.assigned_state || '').toLowerCase() !== stateFilter.toLowerCase()) return false;
    if (cityFilter) {
      if (isStateRole) {
        if (!cityMatchesState(cityFilter, u.assigned_state)) return false;
      } else if (String(u.assigned_city || '').toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
    }
    if (statusFilter && u.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${u.name || ''} ${u.email || ''} ${u.mobile || ''} ${u.user_uid || ''} ${u.assigned_state || ''} ${u.assigned_city || ''} ${u.assigned_zone || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const ordered = [...filtered].reverse();
  const { visible, total } = getVisibleLatest(ordered, showAll);

  if (actionPage?.type === 'create') {
    const activeCreateState = createForm.assigned_state;
    const createCities = activeCreateState ? getCitiesForState(activeCreateState) : [];
    const activeCreateCity = createCities.includes(createForm.assigned_city) ? createForm.assigned_city : '';
    const createAreas = activeCreateCity ? getAreasForCity(activeCreateCity) : [];
    const activeCreateArea = createAreas.includes(createForm.assigned_zone) ? createForm.assigned_zone : '';

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow={`Super Admin • ${rolePlural}`}
          title={`Add New ${roleLabel}`}
          subtitle={`Create a new ${roleLabel} account with state${!isStateRole ? ', city' : ''}${isAreaRole ? ' and area' : ''} access.`}
          onBack={closeActionPage}
        />
        <div className="card">
          {error && (
            <div data-static-banner="1" className="alert-banner alert-error" style={{ marginBottom: 14 }}>
              <strong>⚠️ Fix Required:</strong> {error}
            </div>
          )}
          <form onSubmit={handleCreate}>
            <div className="grid-2">
              <div className="field">
                <label>Full Name *</label>
                <input className="input" style={fieldErrors.name ? { borderColor: '#DC2626', background: '#FEF2F2' } : undefined} required value={createForm.name} onChange={(e) => { setFieldErrors((p) => ({ ...p, name: '' })); setCreateForm({ ...createForm, name: e.target.value }); }} placeholder={`e.g. ${isAreaRole ? 'Rohit Verma' : 'Aarav Singh'}`} />
                {fieldErrors.name && <div style={{ color: '#DC2626', fontSize: 11.5, marginTop: 4 }}>{fieldErrors.name}</div>}
              </div>
              <div className="field">
                <label>Email Address *</label>
                <input className="input" style={fieldErrors.email ? { borderColor: '#DC2626', background: '#FEF2F2' } : undefined} type="email" required value={createForm.email} onChange={(e) => { setFieldErrors((p) => ({ ...p, email: '' })); setCreateForm({ ...createForm, email: e.target.value }); }} placeholder="admin@evijayads.in" />
                {fieldErrors.email && <div style={{ color: '#DC2626', fontSize: 11.5, marginTop: 4 }}>{fieldErrors.email}</div>}
              </div>
              <div className="field">
                <label>Mobile Number *</label>
                <input className="input" style={fieldErrors.mobile ? { borderColor: '#DC2626', background: '#FEF2F2' } : undefined} required value={createForm.mobile} onChange={(e) => { setFieldErrors((p) => ({ ...p, mobile: '' })); setCreateForm({ ...createForm, mobile: e.target.value }); }} placeholder="98XXXXXXXX" />
                {fieldErrors.mobile && <div style={{ color: '#DC2626', fontSize: 11.5, marginTop: 4 }}>{fieldErrors.mobile}</div>}
              </div>
              <div className="field">
                <label>Password *</label>
                <input className="input" style={fieldErrors.password ? { borderColor: '#DC2626', background: '#FEF2F2' } : undefined} type="text" required minLength={5} value={createForm.password} onChange={(e) => { setFieldErrors((p) => ({ ...p, password: '' })); setCreateForm({ ...createForm, password: e.target.value }); }} placeholder="Min 5 characters" />
                {fieldErrors.password && <div style={{ color: '#DC2626', fontSize: 11.5, marginTop: 4 }}>{fieldErrors.password}</div>}
              </div>
              <div className="field">
                <label>Assigned State *</label>
                <select
                  className="select"
                  required
                  value={activeCreateState}
                  onChange={(e) => {
                    const nextState = e.target.value;
                    setFieldErrors((p) => ({ ...p, assigned_state: '', assigned_city: '', assigned_zone: '' }));
                    setCreateForm({
                      ...createForm,
                      assigned_state: nextState,
                      assigned_city: '',
                      assigned_zone: ''
                    });
                  }}
                >
                  <option value="">Select State</option>
                  {STATE_PRESETS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {!isStateRole && (
                <div className="field">
                  <label>Assigned City *</label>
                  <select
                    className="select"
                    required
                    value={activeCreateCity}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      setFieldErrors((p) => ({ ...p, assigned_city: '', assigned_zone: '' }));
                      setCreateForm({
                        ...createForm,
                        assigned_city: nextCity,
                        assigned_zone: ''
                      });
                    }}
                  >
                    <option value="">Select City</option>
                    {createCities.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
              {isAreaRole && (
                <div className="field">
                  <label>Assigned Area *</label>
                  <select
                    className="select"
                    required
                    value={activeCreateArea}
                    onChange={(e) => {
                      setFieldErrors((p) => ({ ...p, assigned_zone: '' }));
                      setCreateForm({ ...createForm, assigned_zone: e.target.value });
                    }}
                  >
                    <option value="">Select Area</option>
                    {createAreas.map((area) => <option key={area} value={area}>{area}</option>)}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Profile Photo *</label>
                <input
                  className="input"
                  style={fieldErrors.avatar_file ? { borderColor: '#DC2626', background: '#FEF2F2' } : undefined}
                  type="file"
                  required
                  accept="image/*"
                  onChange={(e) => {
                    setFieldErrors((p) => ({ ...p, avatar_file: '' }));
                    if (e.target.files?.[0]) setCreateForm({ ...createForm, avatar_file: e.target.files[0] });
                  }}
                />
                {fieldErrors.avatar_file && <div style={{ color: '#DC2626', fontSize: 11.5, marginTop: 4 }}>{fieldErrors.avatar_file}</div>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="submit" className="btn btn-primary">Create {roleLabel}</button>
              <button type="button" className="btn" onClick={closeActionPage}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'edit' && actionPage.user) {
    const activeEditState = editForm.assigned_state || scopedState || getStateForCity(editForm.assigned_city);
    const editCitiesRaw = getCitiesForState(activeEditState);
    const editCities = editForm.assigned_city && !editCitiesRaw.includes(editForm.assigned_city)
      ? [editForm.assigned_city, ...editCitiesRaw]
      : editCitiesRaw;
    const activeEditCity = editForm.assigned_city || scopedCity || editCities[0] || '';
    const editAreasRaw = getAreasForCity(activeEditCity);
    const editAreas = editForm.assigned_zone && !editAreasRaw.includes(editForm.assigned_zone)
      ? [editForm.assigned_zone, ...editAreasRaw]
      : editAreasRaw;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminSubPageHeader
          eyebrow={`Super Admin • ${roleLabel}`}
          title={`Edit ${actionPage.user.name}`}
          subtitle={`${actionPage.user.user_uid} · ${actionPage.user.email || actionPage.user.mobile || ''}`}
          onBack={closeActionPage}
        />
        <div className="card">
          <form onSubmit={handleEditSubmit}>
            <div className="grid-2">
              <div className="field">
                <label>Full Name *</label>
                <input className="input" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="field">
                <label>Email</label>
                <input className="input" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="field">
                <label>Mobile</label>
                <input className="input" value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} />
              </div>
              <div className="field">
                <label>Assigned State *</label>
                <select
                  className="select"
                  required
                  value={activeEditState}
                  onChange={(e) => {
                    const nextState = e.target.value;
                    const nextCities = getCitiesForState(nextState);
                    const nextCity = nextCities[0] || '';
                    const nextAreas = getAreasForCity(nextCity);
                    setEditForm({
                      ...editForm,
                      assigned_state: nextState,
                      assigned_city: nextCity,
                      assigned_zone: nextAreas[0] || ''
                    });
                  }}
                >
                  <option value="">Select state...</option>
                  {STATE_PRESETS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {!isStateRole && (
                <div className="field">
                  <label>Assigned City *</label>
                  <select
                    className="select"
                    required
                    value={activeEditCity}
                    onChange={(e) => {
                      const nextCity = e.target.value;
                      const nextAreas = getAreasForCity(nextCity);
                      setEditForm({
                        ...editForm,
                        assigned_city: nextCity,
                        assigned_zone: nextAreas[0] || ''
                      });
                    }}
                  >
                    <option value="">Select city...</option>
                    {editCities.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
              {isAreaRole && (
                <div className="field">
                  <label>Assigned Area / Zone</label>
                  <select
                    className="select"
                    value={editForm.assigned_zone}
                    onChange={(e) => setEditForm({ ...editForm, assigned_zone: e.target.value })}
                  >
                    <option value="">Select area...</option>
                    {editAreas.map((area) => <option key={area} value={area}>{area}</option>)}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Account Status</label>
                <select className="select" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>
              <div className="field">
                <label>New Password (Optional)</label>
                <input className="input" type="text" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep existing" />
              </div>
              <div className="field">
                <label>Profile Photo (Optional)</label>
                <input className="input" type="file" accept="image/*" onChange={(e) => {
                  if (e.target.files?.[0]) setEditForm({ ...editForm, avatar_file: e.target.files[0] });
                }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="submit" className="btn btn-primary">Save Changes</button>
              <button type="button" className="btn" onClick={closeActionPage}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (actionPage?.type === 'delete' && actionPage.user) {
    return (
      <>
        {error && <div className="alert-banner alert-error">{error}</div>}
        <AdminConfirmPage
          eyebrow={`Delete ${roleLabel}`}
          title={`Delete ${actionPage.user.name}?`}
          subtitle={`${actionPage.user.user_uid} · ${actionPage.user.assigned_city || 'No city'}`}
          danger
          confirmLabel={`Delete ${roleLabel}`}
          onBack={closeActionPage}
          onConfirm={() => handleDelete(actionPage.user)}
        >
          This permanently removes this {roleLabel} account and revokes portal access immediately.
        </AdminConfirmPage>
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {loading && <AdminLoader compact label={`Loading ${rolePlural.toLowerCase()}...`} />}
      {error && <div className="alert-banner alert-error">{error}</div>}
      {msg && <div className="alert-banner alert-success">{msg}</div>}

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          <input
            className="input"
            style={{ maxWidth: 280 }}
            placeholder={`Search ${rolePlural.toLowerCase()} by name, city, email...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {isStateRole && (
            <select className="select" style={{ maxWidth: 180 }} value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
              <option value="">All States ({states.length})</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
          {!isStateRole && !scopedCity && (
            <select className="select" style={{ maxWidth: 180 }} value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
              <option value="">All Cities ({cities.length})</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <select className="select" style={{ maxWidth: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setError('');
            setMsg('');
            setActionPage({ type: 'create' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          + Add {roleLabel}
        </button>
      </div>

      <div className="card">
        {visible.length === 0 ? (
          <div className="empty-state">No {rolePlural.toLowerCase()} found.</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>UID</th>
                    <th>Name & Contact</th>
                    <th>{isStateRole ? 'Assigned State' : 'Assigned City'}</th>
                    {isAreaRole && <th>Area</th>}
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((u) => {
                    const initials = String(u.name || 'AD').split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
                    return (
                    <tr key={u.id}>
                      <td><strong>{u.user_uid}</strong></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {u.avatar_url ? (
                            <img src={apiUrl(u.avatar_url)} alt={u.name} style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }} />
                          ) : (
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg, #542B4B 0%, #E86F52 100%)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 11.5, flexShrink: 0 }}>
                              {initials}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 700 }}>{u.name}</div>
                            {u.email && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{u.email}</div>}
                            {u.mobile && <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{u.mobile}</div>}
                            {!u.email && !u.mobile && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>—</div>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-purple">
                          {isStateRole ? `🏛️ ${u.assigned_state || 'All States'}` : `📍 ${u.assigned_city || 'All Cities'}`}
                        </span>
                      </td>
                      {isAreaRole && (
                        <td>
                          {u.assigned_zone ? (
                            <strong>{u.assigned_zone}</strong>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>City-wide</span>
                          )}
                        </td>
                      )}
                      <td><ApprovalBadge status={u.status} /></td>
                      <td style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{u.last_login_at ? formatDateTime(u.last_login_at) : 'Never'}</td>
                      <td>
                        <ActionMenu
                          items={[
                            {
                              key: 'login-as',
                              icon: '🔑',
                              tone: 'coral',
                              label: `${roleLabel} Login`,
                              onClick: () => handleImpersonate(u)
                            },
                            {
                              key: 'edit',
                              icon: '✏️',
                              tone: 'purple',
                              label: 'Edit Details',
                              onClick: () => {
                                setEditForm({
                                  name: u.name || '',
                                  email: u.email || '',
                                  mobile: u.mobile || '',
                                  assigned_state: u.assigned_state || getStateForCity(u.assigned_city),
                                  assigned_city: u.assigned_city || '',
                                  assigned_zone: u.assigned_zone || '',
                                  status: u.status || 'ACTIVE',
                                  password: '',
                                  avatar_file: null
                                });
                                setActionPage({ type: 'edit', user: u });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }
                            },
                            {
                              key: 'status',
                              icon: u.status === 'ACTIVE' ? '⏸️' : '🔄',
                              tone: u.status === 'ACTIVE' ? 'warning' : 'success',
                              label: u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate',
                              onClick: () => handleToggleStatus(u)
                            },
                            {
                              key: 'delete',
                              icon: '🗑️',
                              label: `Delete ${roleLabel}`,
                              danger: true,
                              onClick: () => {
                                setActionPage({ type: 'delete', user: u });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }
                            }
                          ]}
                        />
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <AdminLatestFooter total={total} showAll={showAll} onToggle={() => setShowAll((s) => !s)} noun={rolePlural.toLowerCase()} />
          </>
        )}
      </div>
    </div>
  );
}
