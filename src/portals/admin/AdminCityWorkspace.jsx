import { useEffect, useState } from 'react';
import { apiRequest, formatCurrency, formatDateTime } from '../../lib/api';
import { AdminLoader } from '../../components/AdminUi';
import AdminAssignments from './AdminAssignments';
import { AdminSupport } from './AdminFinanceSupport';
import AdminPricing from './AdminPricing';

function downloadCsv(filename, headers, rows) {
  const escape = (val) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CityAreasView({ city = '', onNavigate }) {
  const [loading, setLoading] = useState(true);
  const [vehicles, setVehicles] = useState([]);
  const [managers, setManagers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('ADMIN', '/api/admin/vehicles'),
      apiRequest('ADMIN', '/api/admin/staff'),
      apiRequest('ADMIN', '/api/admin/assignments')
    ])
      .then(([vRes, sRes, aRes]) => {
        if (!active) return;
        setVehicles(vRes.vehicles || []);
        setManagers((sRes.staff || []).filter((u) => u.role_code === 'AREA_MANAGER'));
        setAssignments(aRes.assignments || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const areaMap = new Map();
  const ensureArea = (rawZone) => {
    const label = String(rawZone || 'General / Unassigned').trim() || 'General / Unassigned';
    const key = label.toLowerCase();
    if (!areaMap.has(key)) {
      areaMap.set(key, {
        name: label,
        vehicles: 0,
        onlineGps: 0,
        activeAds: 0,
        todayKm: 0,
        managers: []
      });
    }
    return areaMap.get(key);
  };

  vehicles.forEach((v) => {
    const entry = ensureArea(v.operating_zone);
    entry.vehicles += 1;
    if (v.gps_freshness === 'LIVE') entry.onlineGps += 1;
    entry.todayKm += Number(v.today_distance_km || 0);
  });

  assignments.forEach((a) => {
    if (a.status === 'ACTIVE') {
      const entry = ensureArea(a.operating_zone || a.zone);
      entry.activeAds += 1;
    }
  });

  managers.forEach((m) => {
    const entry = ensureArea(m.assigned_zone || 'City-wide');
    entry.managers.push(m.name);
  });

  const areas = Array.from(areaMap.values())
    .filter((a) => !search.trim() || a.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => b.vehicles - a.vehicles || a.name.localeCompare(b.name));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {loading && <AdminLoader compact label="Loading city areas..." />}
      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">City</div>
          <div className="stat-value" style={{ fontSize: 20 }}>{city || 'All Cities'}</div>
          <div className="stat-sub">City Admin Scope</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Areas / Zones</div>
          <div className="stat-value">{areas.length}</div>
          <div className="stat-sub">Operating zones</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">City Vehicles</div>
          <div className="stat-value">{vehicles.length}</div>
          <div className="stat-sub">{vehicles.filter((v) => v.gps_freshness === 'LIVE').length} live GPS</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Area Managers</div>
          <div className="stat-value">{managers.length}</div>
          <div className="stat-sub">Assigned to {city || 'city'}</div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <input
          className="input"
          style={{ maxWidth: 320 }}
          placeholder="Search area / operating zone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate?.('area-manager')}>Manage Area Managers</button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => onNavigate?.('rides')}>View All Rides & Vehicles</button>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">City Areas & Zone Breakdown</h3>
        {areas.length === 0 ? (
          <div className="empty-state">No operating areas found yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Area / Zone</th>
                  <th>Area Manager(s)</th>
                  <th>Vehicles</th>
                  <th>Live GPS</th>
                  <th>Active Ads</th>
                  <th>Today Distance</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.name}>
                    <td><strong>📍 {a.name}</strong></td>
                    <td>{a.managers.length > 0 ? a.managers.join(', ') : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                    <td><strong>{a.vehicles}</strong></td>
                    <td><span className="badge badge-green">{a.onlineGps} Live</span></td>
                    <td><span className="badge badge-blue">{a.activeAds} Active</span></td>
                    <td>{a.todayKm.toFixed(2)} km</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function CityServiceView() {
  const [subTab, setSubTab] = useState('assignments');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '12px 16px' }}>
        <div>
          <strong style={{ fontSize: 15 }}>City Service & Operations</strong>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Manage vehicle ad assignments, cover verifications, and driver/client support requests.</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-sm ${subTab === 'assignments' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('assignments')}
          >
            Ad Assignments & Verification
          </button>
          <button
            type="button"
            className={`btn btn-sm ${subTab === 'tickets' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('tickets')}
          >
            Support & Service Tickets
          </button>
        </div>
      </div>

      {subTab === 'assignments' ? <AdminAssignments /> : <AdminSupport />}
    </div>
  );
}

export function CityReportsView({ city = '' }) {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('ADMIN', '/api/admin/overview'),
      apiRequest('ADMIN', '/api/admin/campaigns'),
      apiRequest('ADMIN', '/api/admin/vehicles'),
      apiRequest('ADMIN', '/api/admin/finance/partner-earnings')
    ])
      .then(([ovRes, cRes, vRes, eRes]) => {
        if (!active) return;
        setOverview(ovRes);
        setCampaigns(cRes.campaigns || []);
        setVehicles(vRes.vehicles || []);
        setEarnings(eRes.earnings || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const totalDistanceKm = vehicles.reduce((acc, v) => acc + Number(v.today_distance_km || 0), 0);
  const totalPartnerEarned = earnings.reduce((acc, e) => acc + Number(e.amount_inr || 0), 0);
  const activeCampaignsCount = campaigns.filter((c) => c.status === 'ACTIVE').length;

  function exportCampaignsCsv() {
    downloadCsv(
      `city-campaigns-${city || 'all'}.csv`,
      ['Code', 'Campaign', 'Client', 'City', 'Status', 'Active Vehicles', 'Start Date', 'End Date'],
      campaigns.map((c) => [
        c.campaign_code,
        c.name,
        c.client_name,
        c.city,
        c.status,
        c.active_vehicle_count || 0,
        c.start_date ? formatDateTime(c.start_date) : '',
        c.end_date ? formatDateTime(c.end_date) : ''
      ])
    );
  }

  function exportRidesCsv() {
    downloadCsv(
      `city-rides-${city || 'all'}.csv`,
      ['Vehicle Code', 'Registration', 'Partner', 'Mobile', 'City', 'Zone', 'GPS Status', 'Today Km', 'Last GPS'],
      vehicles.map((v) => [
        v.vehicle_code,
        v.registration_number,
        v.partner_name,
        v.partner_mobile,
        v.city,
        v.operating_zone,
        v.gps_freshness,
        Number(v.today_distance_km || 0).toFixed(2),
        v.last_gps_at ? formatDateTime(v.last_gps_at) : ''
      ])
    );
  }

  function exportEarningsCsv() {
    downloadCsv(
      `city-earnings-${city || 'all'}.csv`,
      ['Date', 'Partner', 'Vehicle', 'Amount (INR)', 'Status', 'Note'],
      earnings.map((e) => [
        e.earning_date ? formatDateTime(e.earning_date) : '',
        e.partner_name,
        e.vehicle_code,
        Number(e.amount_inr || 0),
        e.status,
        e.note || ''
      ])
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {loading && <AdminLoader compact label="Generating city reports..." />}
      {error && <div className="alert-banner alert-error">{error}</div>}

      <div className="grid-4">
        <div className="stat-card">
          <div className="stat-label">City Campaigns</div>
          <div className="stat-value">{campaigns.length}</div>
          <div className="stat-sub">{activeCampaignsCount} active</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Registered Vehicles</div>
          <div className="stat-value">{vehicles.length}</div>
          <div className="stat-sub">{totalDistanceKm.toFixed(1)} km today</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Partner Earnings Logged</div>
          <div className="stat-value">{formatCurrency(totalPartnerEarned)}</div>
          <div className="stat-sub">{earnings.length} entries</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Partners</div>
          <div className="stat-value">{overview?.kpis?.approved_partners ?? 0}</div>
          <div className="stat-sub">{city || 'City Scope'}</div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Download City CSV Reports</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
          <button type="button" className="btn btn-primary" onClick={exportCampaignsCsv}>
            Export Campaigns Report (CSV)
          </button>
          <button type="button" className="btn btn-mauve" onClick={exportRidesCsv}>
            Export Rides & GPS Report (CSV)
          </button>
          <button type="button" className="btn" onClick={exportEarningsCsv}>
            Export Partner Earnings (CSV)
          </button>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recent City Campaign Performance</h3>
        {campaigns.length === 0 ? (
          <div className="empty-state">No campaigns available for report.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Campaign</th>
                  <th>Client</th>
                  <th>Status</th>
                  <th>Active Vehicles</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.slice(0, 10).map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.campaign_code}</strong></td>
                    <td>{c.name}</td>
                    <td>{c.client_name}</td>
                    <td><span className={`badge ${c.status === 'ACTIVE' ? 'badge-green' : 'badge-slate'}`}>{c.status}</span></td>
                    <td>{c.active_vehicle_count || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function CitySettingsView({ user }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="card">
        <h3 className="card-title">City Configuration & Profile</h3>
        <div className="grid-3" style={{ marginTop: 10 }}>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>ASSIGNED CITY</div>
            <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>📍 {user?.assigned_city || 'Not Assigned'}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>CITY ADMIN</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user?.email || user?.mobile}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--surface-muted)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>ACCOUNT STATUS</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4, color: 'var(--success)' }}>ACTIVE · City Scoped</div>
          </div>
        </div>
      </div>

      <AdminPricing />
    </div>
  );
}
