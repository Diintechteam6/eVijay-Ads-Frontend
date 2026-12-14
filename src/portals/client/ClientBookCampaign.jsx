import { useState } from 'react';
import { apiRequest, formatCurrency } from '../../lib/api';

const BOOKING_CITIES = [
  'Muzaffarnagar',
  'Lucknow',
  'Delhi',
  'Varanasi',
  'Kanpur',
  'Gurugram',
  'Noida',
  'Jaipur',
  'Agra'
];

const PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    icon: '🌿',
    price: 7000,
    vehicles: 10,
    days: 7,
    locationsLabel: 'Rear',
    accent: '#23864E',
    softBg: '#F4FBF7',
    border: '#BDE4CD',
    previewType: 'rear'
  },
  {
    id: 'growth',
    name: 'Growth',
    icon: '📊',
    price: 18000,
    vehicles: 20,
    days: 15,
    locationsLabel: 'Rear + Side',
    accent: '#E86F52',
    softBg: '#FFF5F2',
    border: '#F5A28F',
    previewType: 'side'
  },
  {
    id: 'pro',
    name: 'Pro',
    icon: '👑',
    price: 25500,
    vehicles: 30,
    days: 30,
    locationsLabel: 'All Locations',
    accent: '#542B4B',
    softBg: '#F8F2F7',
    border: '#D5B8CE',
    previewType: 'top'
  }
];

const AD_LOCATIONS = [
  { id: 'rear', label: 'Rear', summaryLabel: 'Rear', rateLabel: '₹100/Day', dailyRate: 100 },
  { id: 'side', label: 'Side', summaryLabel: 'Side (Both)', rateLabel: '₹50/Side', dailyRate: 100 },
  { id: 'top', label: 'Top', summaryLabel: 'Top Roof', rateLabel: '₹75/Day', dailyRate: 75 },
  { id: 'inside', label: 'Inside', summaryLabel: 'Inside Cabin', rateLabel: '₹50/Day', dailyRate: 50 },
  { id: 'display', label: 'Display', summaryLabel: 'Digital Display', rateLabel: '₹200/Day', dailyRate: 200 }
];

function RickshawPlacementPreview({ type = 'rear', size = 64 }) {
  const w = size;
  const h = Math.round(size * 0.72);
  if (type === 'rear') {
    return (
      <svg width={w} height={h} viewBox="0 0 96 70" fill="none" aria-hidden="true">
        <rect x="20" y="7" width="56" height="44" rx="10" fill="#42203B" />
        <rect x="26" y="12" width="44" height="13" rx="4" fill="#FCE8E2" />
        <circle cx="48" cy="39" r="13.5" fill="#E86F52" stroke="#FFFFFF" strokeWidth="2" />
        <text x="48" y="37.5" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="800">YOUR AD</text>
        <text x="48" y="44.5" textAnchor="middle" fill="#FFFFFF" fontSize="5.2" fontWeight="700">HERE</text>
        <rect x="22" y="49" width="9" height="12" rx="3" fill="#1E293B" />
        <rect x="65" y="49" width="9" height="12" rx="3" fill="#1E293B" />
      </svg>
    );
  }
  if (type === 'side') {
    return (
      <svg width={w} height={h} viewBox="0 0 96 70" fill="none" aria-hidden="true">
        <path d="M16 14 H66 L78 32 V50 H16 Z" fill="#542B4B" rx="6" />
        <rect x="22" y="18" width="20" height="14" rx="3" fill="#FCE8E2" />
        <rect x="46" y="18" width="18" height="14" rx="3" fill="#FCE8E2" />
        <rect x="22" y="35" width="46" height="12" rx="3" fill="#E86F52" stroke="#FFFFFF" strokeWidth="1.5" />
        <text x="45" y="43" textAnchor="middle" fill="#FFFFFF" fontSize="5.5" fontWeight="800">YOUR AD HERE</text>
        <circle cx="28" cy="54" r="8.5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2" />
        <circle cx="70" cy="54" r="8.5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2" />
      </svg>
    );
  }
  if (type === 'top') {
    return (
      <svg width={w} height={h} viewBox="0 0 96 70" fill="none" aria-hidden="true">
        <rect x="20" y="8" width="56" height="12" rx="4" fill="#E86F52" stroke="#542B4B" strokeWidth="1.5" />
        <text x="48" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="5.5" fontWeight="800">YOUR AD HERE</text>
        <path d="M18 20 H74 L82 36 V50 H18 Z" fill="#542B4B" />
        <rect x="24" y="24" width="22" height="13" rx="3" fill="#FCE8E2" />
        <rect x="50" y="24" width="20" height="13" rx="3" fill="#FCE8E2" />
        <circle cx="30" cy="54" r="8.5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2" />
        <circle cx="70" cy="54" r="8.5" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2" />
      </svg>
    );
  }
  if (type === 'inside') {
    return (
      <svg width={w} height={h} viewBox="0 0 96 70" fill="none" aria-hidden="true">
        <rect x="16" y="10" width="64" height="44" rx="8" fill="#42203B" />
        <rect x="22" y="15" width="52" height="22" rx="4" fill="#FCE8E2" />
        <rect x="28" y="19" width="40" height="14" rx="3" fill="#E86F52" />
        <text x="48" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="5.4" fontWeight="800">CABIN AD</text>
        <rect x="24" y="40" width="48" height="9" rx="3" fill="#7D4C72" />
      </svg>
    );
  }
  return (
    <svg width={w} height={h} viewBox="0 0 96 70" fill="none" aria-hidden="true">
      <rect x="18" y="8" width="60" height="46" rx="9" fill="#42203B" />
      <rect x="25" y="14" width="46" height="28" rx="4" fill="#E86F52" stroke="#F5A28F" strokeWidth="2" />
      <text x="48" y="26" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="800">DIGITAL</text>
      <text x="48" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="5.4" fontWeight="700">DISPLAY</text>
      <rect x="22" y="52" width="10" height="10" rx="3" fill="#1E293B" />
      <rect x="64" y="52" width="10" height="10" rx="3" fill="#1E293B" />
    </svg>
  );
}

export default function ClientBookCampaign({
  lang = 'en',
  onBooked
}) {
  const [mode, setMode] = useState('plan'); // plan | custom
  const [city, setCity] = useState('Muzaffarnagar');
  const [selectedPlanId, setSelectedPlanId] = useState('growth');
  const [selectedLocs, setSelectedLocs] = useState(['rear', 'side']);
  const [vehiclesCount, setVehiclesCount] = useState(25);
  const [daysCount, setDaysCount] = useState(20);
  const [campaignTitle, setCampaignTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const isHi = lang === 'hi';
  const activePlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[1];
  const activeCustomLocs = AD_LOCATIONS.filter((l) => selectedLocs.includes(l.id));
  const customLineItems = activeCustomLocs.map((l) => ({
    ...l,
    subtotal: l.dailyRate * vehiclesCount * daysCount
  }));
  const customTotal = customLineItems.reduce((sum, item) => sum + item.subtotal, 0);

  function toggleLocation(locId) {
    setSelectedLocs((prev) => {
      if (prev.includes(locId)) {
        return prev.length > 1 ? prev.filter((id) => id !== locId) : prev;
      }
      return [...prev, locId];
    });
  }

  function stepValue(setter, current, delta, min, max) {
    const next = Math.min(max, Math.max(min, Number(current || min) + delta));
    setter(next);
  }

  async function handleBookSubmit() {
    setSubmitting(true);
    setFeedback('');
    setErrMsg('');
    try {
      const titleTag = campaignTitle.trim() ? `${campaignTitle.trim()} · ` : '';
      let subject = '';
      let description = '';

      if (mode === 'plan') {
        subject = `[Book Campaign · ${city}] ${titleTag}${activePlan.name} Plan (${activePlan.vehicles} E-Rickshaws × ${activePlan.days} Days)`;
        description = `Mode: Plan Mode | Plan: ${activePlan.name} | City: ${city} | Vehicles: ${activePlan.vehicles} | Duration: ${activePlan.days} Days | Locations: ${activePlan.locationsLabel} | Estimated Cost: ${formatCurrency(activePlan.price)}`;
      } else {
        const locSummary = customLineItems
          .map((item) => `${item.summaryLabel}: ${formatCurrency(item.dailyRate)} × ${vehiclesCount} × ${daysCount} = ${formatCurrency(item.subtotal)}`)
          .join('; ');
        subject = `[Book Campaign · ${city}] ${titleTag}Custom Plan (${vehiclesCount} E-Rickshaws × ${daysCount} Days)`;
        description = `Mode: Custom Mode | City: ${city} | Vehicles: ${vehiclesCount} | Duration: ${daysCount} Days | Breakdown: ${locSummary} | Total Cost: ${formatCurrency(customTotal)}`;
      }

      const res = await apiRequest('CLIENT', '/api/client/requests', {
        method: 'POST',
        body: {
          category: 'ASSIGNMENT_REQUEST',
          subject,
          description
        }
      });

      setFeedback(
        isHi
          ? `कैंपेन बुकिंग अनुरोध (${res.ticket?.ticket_code || 'OK'}) सबमिट हो गया है! हमारी टीम जल्द ही वाहन असाइन करेगी।`
          : `Campaign booking request (${res.ticket?.ticket_code || 'Submitted'}) sent! Our operations team will assign vehicles shortly.`
      );
      setCampaignTitle('');
      onBooked?.();
    } catch (err) {
      setErrMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="cb-root">
      {/* Compact Clean Top Row */}
      <div className="cb-top-row">
        <div className="cb-top-left">
          <div className="cb-title">
            {isHi ? 'ई-रिक्शा' : 'E-Rickshaw'} <span>{isHi ? 'विज्ञापन' : 'Ads'}</span>
          </div>
          <div className="cb-sub">
            {isHi ? 'तैयार प्लान चुनें या अपनी पसंद का कस्टम कैंपेन बनाएं' : 'Select a package or customize ad spaces, vehicles & duration'}
          </div>
        </div>

        <div className="cb-city-wrap">
          <span className="cb-city-pin" aria-hidden="true">📍</span>
          <select
            className="cb-city-select"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Select City"
          >
            {BOOKING_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode Segmented Pill */}
      <div className="cb-mode-row">
        <div className="cb-mode-switch" role="tablist" aria-label="Booking Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'plan'}
            className={`cb-mode-btn ${mode === 'plan' ? 'active' : ''}`}
            onClick={() => setMode('plan')}
          >
            <span>📚</span>
            <span>{isHi ? 'प्लान मोड' : 'Plan Mode'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'custom'}
            className={`cb-mode-btn ${mode === 'custom' ? 'active' : ''}`}
            onClick={() => setMode('custom')}
          >
            <span>🎛️</span>
            <span>{isHi ? 'कस्टम मोड' : 'Custom Mode'}</span>
          </button>
        </div>
      </div>

      {errMsg && <div className="alert-banner alert-error" style={{ marginBottom: 0 }}>{errMsg}</div>}
      {feedback && <div className="alert-banner alert-success" style={{ marginBottom: 0 }}>{feedback}</div>}

      {/* Main 2-Column Layout */}
      <div className="cb-layout">
        {/* Left Configuration Column */}
        <div className="cb-left-col">
          {mode === 'plan' ? (
            <div className="cb-plan-list">
              {PLANS.map((plan) => {
                const selected = plan.id === selectedPlanId;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    className={`cb-plan-card ${selected ? 'selected' : ''}`}
                    style={{
                      background: selected ? plan.softBg : '#FFFFFF',
                      borderColor: selected ? plan.accent : plan.border
                    }}
                    onClick={() => setSelectedPlanId(plan.id)}
                  >
                    <div className="cb-plan-left">
                      <span className={`cb-radio ${selected ? 'checked' : ''}`} style={selected ? { borderColor: plan.accent } : undefined}>
                        {selected && <span style={{ background: plan.accent }} />}
                      </span>
                      <div style={{ textAlign: 'left' }}>
                        <div className="cb-plan-name" style={{ color: plan.accent }}>
                          <span>{plan.icon}</span>
                          <span>{plan.name}</span>
                        </div>
                        <div className="cb-plan-price">{formatCurrency(plan.price)}</div>
                      </div>
                    </div>

                    <div className="cb-plan-specs">
                      <div><span className="cb-spec-ic">🛺</span> <strong>{plan.vehicles}</strong></div>
                      <div><span className="cb-spec-ic">📅</span> <strong>{plan.days} {isHi ? 'दिन' : 'Days'}</strong></div>
                      <div><span className="cb-spec-ic">🎯</span> <strong>{plan.locationsLabel}</strong></div>
                    </div>

                    <div className="cb-plan-thumb">
                      <RickshawPlacementPreview type={plan.previewType} size={74} />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="cb-custom-stack">
              {/* Step 1: Ad Location */}
              <div className="cb-step-card">
                <div className="cb-step-head">
                  <span className="cb-step-num">1</span>
                  <span className="cb-step-title">{isHi ? 'विज्ञापन स्थान' : 'Ad Location'}</span>
                </div>
                <div className="cb-loc-grid">
                  {AD_LOCATIONS.map((loc) => {
                    const checked = selectedLocs.includes(loc.id);
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        className={`cb-loc-card ${checked ? 'selected' : ''}`}
                        onClick={() => toggleLocation(loc.id)}
                      >
                        <span className={`cb-check ${checked ? 'checked' : ''}`}>
                          {checked ? '✓' : ''}
                        </span>
                        <div className="cb-loc-art">
                          <RickshawPlacementPreview type={loc.id} size={62} />
                        </div>
                        <div className="cb-loc-name">{loc.label}</div>
                        <div className="cb-loc-rate">{loc.rateLabel}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Number of E-Rickshaws */}
              <div className="cb-step-card cb-stepper-row">
                <div className="cb-step-head" style={{ marginBottom: 0 }}>
                  <span className="cb-step-num">2</span>
                  <span className="cb-step-title">🛺 {isHi ? 'ई-रिक्शा की संख्या' : 'Number of E-Rickshaws'}</span>
                </div>
                <div className="cb-stepper">
                  <button type="button" className="cb-step-btn" onClick={() => stepValue(setVehiclesCount, vehiclesCount, -1, 1, 500)}>−</button>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    className="cb-step-input"
                    value={vehiclesCount}
                    onChange={(e) => setVehiclesCount(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
                  />
                  <button type="button" className="cb-step-btn" onClick={() => stepValue(setVehiclesCount, vehiclesCount, 1, 1, 500)}>+</button>
                </div>
              </div>

              {/* Step 3: Campaign Duration */}
              <div className="cb-step-card cb-stepper-row">
                <div className="cb-step-head" style={{ marginBottom: 0 }}>
                  <span className="cb-step-num">3</span>
                  <span className="cb-step-title">📅 {isHi ? 'कैंपेन अवधि' : 'Campaign Duration'}</span>
                </div>
                <div className="cb-stepper">
                  <button type="button" className="cb-step-btn" onClick={() => stepValue(setDaysCount, daysCount, -1, 1, 365)}>−</button>
                  <div className="cb-step-val-wrap">
                    <input
                      type="number"
                      min="1"
                      max="365"
                      className="cb-step-input"
                      value={daysCount}
                      onChange={(e) => setDaysCount(Math.min(365, Math.max(1, Number(e.target.value) || 1)))}
                    />
                    <span className="cb-step-unit">{isHi ? 'दिन' : 'Days'}</span>
                  </div>
                  <button type="button" className="cb-step-btn" onClick={() => stepValue(setDaysCount, daysCount, 1, 1, 365)}>+</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Summary Column */}
        <aside className="cb-summary-card">
          <div className="cb-summary-head">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>{mode === 'plan' ? activePlan.icon : '🎛️'}</span>
              <span>{mode === 'plan' ? activePlan.name : (isHi ? 'आपका कस्टम प्लान' : 'Your Custom Plan')}</span>
            </span>
            <span className="cb-summary-city">{city}</span>
          </div>

          <div className="cb-summary-body">
            {mode === 'plan' ? (
              <>
                <div className="cb-summary-preview">
                  <RickshawPlacementPreview type="side" size={88} />
                  <span style={{ color: 'var(--accent-coral)', fontWeight: 800, fontSize: 16 }}>+</span>
                  <RickshawPlacementPreview type="rear" size={76} />
                </div>
                <div className="cb-summary-metrics">
                  <div><span>🛺</span> <strong>{activePlan.vehicles}</strong></div>
                  <div><span>📅</span> <strong>{activePlan.days} {isHi ? 'दिन' : 'Days'}</strong></div>
                  <div><span>🎯</span> <strong>{activePlan.locationsLabel}</strong></div>
                </div>
                <div className="cb-total-box cb-total-center">
                  <strong>{formatCurrency(activePlan.price)}</strong>
                </div>
              </>
            ) : (
              <>
                <div className="cb-breakdown-list">
                  {customLineItems.map((item) => (
                    <div key={item.id} className="cb-breakdown-row">
                      <div className="cb-breakdown-left">
                        <RickshawPlacementPreview type={item.id} size={46} />
                        <div>
                          <div className="cb-breakdown-title">{item.summaryLabel}</div>
                          <div className="cb-breakdown-sub">
                            {formatCurrency(item.dailyRate)} × {vehiclesCount} × {daysCount}
                          </div>
                        </div>
                      </div>
                      <div className="cb-breakdown-amt">{formatCurrency(item.subtotal)}</div>
                    </div>
                  ))}
                </div>
                <div className="cb-total-box">
                  <span>{isHi ? 'कुल लागत' : 'Total Cost'}</span>
                  <strong>{formatCurrency(customTotal)}</strong>
                </div>
              </>
            )}

            <input
              type="text"
              className="input"
              style={{ fontSize: 11.5, padding: '8px 10px' }}
              placeholder={isHi ? 'कैंपेन का नाम / मुख्य क्षेत्र (वैकल्पिक)' : 'Campaign title / target areas (optional)'}
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
            />

            <button
              type="button"
              className="btn btn-primary cb-book-btn"
              disabled={submitting}
              onClick={handleBookSubmit}
            >
              <span>📅</span>
              <span>
                {submitting
                  ? (isHi ? 'सबमिट हो रहा है...' : 'Submitting...')
                  : (isHi ? 'कैंपेन बुक करें' : 'Book Campaign')}
              </span>
              <span>›</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
