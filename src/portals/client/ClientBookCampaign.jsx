import { useState } from 'react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { getCitiesForState, INDIA_STATES } from '../../lib/indiaLocations';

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
  { id: 'rear', label: 'Rear', summaryLabel: 'Rear', rateLabel: '100 Cr/Day', dailyRate: 100 },
  { id: 'side', label: 'Side', summaryLabel: 'Side (Both)', rateLabel: '50 Cr/Side', dailyRate: 100 },
  { id: 'top', label: 'Top', summaryLabel: 'Top Roof', rateLabel: '75 Cr/Day', dailyRate: 75 },
  { id: 'inside', label: 'Inside', summaryLabel: 'Inside Cabin', rateLabel: '50 Cr/Day', dailyRate: 50 },
  { id: 'display', label: 'Display', summaryLabel: 'Digital Display', rateLabel: '200 Cr/Day', dailyRate: 200 }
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

let nextStateGroupId = 2;

export default function ClientBookCampaign({
  lang = 'en',
  defaultCity = '',
  onBooked,
  creditBalance = 0,
  onGoToAddMoney
}) {
  const city = String(defaultCity || '').trim() || 'Muzaffarnagar';
  const [mode, setMode] = useState('plan'); // plan | custom
  const [selectedPlanId, setSelectedPlanId] = useState('growth');
  const [selectedLocs, setSelectedLocs] = useState(['rear', 'side']);
  const [vehiclesCount, setVehiclesCount] = useState(25);
  const [daysCount, setDaysCount] = useState(20);
  const [campaignTitle, setCampaignTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [showTargetModal, setShowTargetModal] = useState(false);
  const [stateGroups, setStateGroups] = useState([{ id: 1, state: '', cityInput: '', cities: [] }]);
  const [modalErr, setModalErr] = useState('');

  const isHi = lang === 'hi';
  const activePlan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[1];
  const activeCustomLocs = AD_LOCATIONS.filter((l) => selectedLocs.includes(l.id));
  const customLineItems = activeCustomLocs.map((l) => ({
    ...l,
    subtotal: l.dailyRate * vehiclesCount * daysCount
  }));
  const customTotal = customLineItems.reduce((sum, item) => sum + item.subtotal, 0);
  const requiredCredits = mode === 'plan' ? activePlan.price : customTotal;
  const availableCredits = Number(creditBalance || 0);
  const hasEnoughCredits = availableCredits >= requiredCredits;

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

  function handleOpenTargetModal() {
    if (!hasEnoughCredits) {
      setErrMsg(
        isHi
          ? `कैंपेन बुक करने के लिए पर्याप्त क्रेडिट्स नहीं हैं (उपलब्ध: ${availableCredits.toLocaleString('en-IN')}, आवश्यक: ${requiredCredits.toLocaleString('en-IN')})। कृपया पहले पैसे जोड़ें।`
          : `Insufficient Ad Credits (Available: ${availableCredits.toLocaleString('en-IN')}, Required: ${requiredCredits.toLocaleString('en-IN')}). Please add money first.`
      );
      return;
    }
    setErrMsg('');
    setModalErr('');
    if (stateGroups.length === 0) {
      setStateGroups([{ id: nextStateGroupId++, state: '', cityInput: '', cities: [] }]);
    }
    setShowTargetModal(true);
  }

  function handleStateChange(groupId, nextState) {
    setModalErr('');
    setStateGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, state: nextState, cityInput: '', cities: [] } : g))
    );
  }

  function handleCityInputChange(groupId, nextCity) {
    setModalErr('');
    setStateGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, cityInput: nextCity } : g))
    );
  }

  function handleAddCityToGroup(groupId) {
    setModalErr('');
    setStateGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        if (!g.state || !g.cityInput) {
          setModalErr(isHi ? 'कृपया पहले State और City चुनें।' : 'Please select both State and City first.');
          return g;
        }
        if (g.cities.includes(g.cityInput)) {
          return { ...g, cityInput: '' };
        }
        return { ...g, cities: [...g.cities, g.cityInput], cityInput: '' };
      })
    );
  }

  function handleRemoveCityFromGroup(groupId, cityName) {
    setStateGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, cities: g.cities.filter((c) => c !== cityName) } : g))
    );
  }

  function handleAddStateGroup() {
    setModalErr('');
    setStateGroups((prev) => [...prev, { id: nextStateGroupId++, state: '', cityInput: '', cities: [] }]);
  }

  function handleRemoveStateGroup(groupId) {
    setModalErr('');
    setStateGroups((prev) => (prev.length > 1 ? prev.filter((g) => g.id !== groupId) : prev));
  }

  async function handleBookSubmit() {
    if (!hasEnoughCredits) {
      setErrMsg(
        isHi
          ? `कैंपेन बुक करने के लिए पर्याप्त क्रेडिट्स नहीं हैं (उपलब्ध: ${availableCredits.toLocaleString('en-IN')}, आवश्यक: ${requiredCredits.toLocaleString('en-IN')})। कृपया पहले पैसे जोड़ें।`
          : `Insufficient Ad Credits (Available: ${availableCredits.toLocaleString('en-IN')}, Required: ${requiredCredits.toLocaleString('en-IN')}). Please add money first.`
      );
      return;
    }

    const resolvedGroups = stateGroups.map((g) => {
      const mergedCities = [...g.cities];
      if (g.cityInput && !mergedCities.includes(g.cityInput)) {
        mergedCities.push(g.cityInput);
      }
      return { state: g.state, cities: mergedCities };
    });

    if (resolvedGroups.length === 0 || resolvedGroups.some((g) => !g.state || g.cities.length === 0)) {
      setModalErr(
        isHi
          ? 'हर State में कम से कम 1 City चुनना अनिवार्य है।'
          : 'Please select a State and at least 1 City for each state block.'
      );
      return;
    }

    const bookingCityLabel = resolvedGroups.map((g) => `${g.cities.join(', ')} (${g.state})`).join(' | ');
    setSubmitting(true);
    setFeedback('');
    setErrMsg('');
    setModalErr('');
    try {
      const titleTag = campaignTitle.trim() ? `${campaignTitle.trim()} · ` : '';
      let subject = '';
      let description = '';
      let vehiclesNeeded = activePlan.vehicles;
      let durationDays = activePlan.days;
      let adLocations = [activePlan.locationsLabel];
      let totalCost = activePlan.price;

      if (mode === 'plan') {
        subject = `[Paid Campaign · ${bookingCityLabel}] ${titleTag}${activePlan.name} Plan (${activePlan.vehicles} E-Rickshaws × ${activePlan.days} Days)`;
        description = `Mode: Plan Mode | Plan: ${activePlan.name} | Target Locations: ${bookingCityLabel} | Vehicles: ${activePlan.vehicles} | Duration: ${activePlan.days} Days | Ad Spaces: ${activePlan.locationsLabel} | Paid Credits: ${activePlan.price}`;
      } else {
        const locSummary = customLineItems
          .map((item) => `${item.summaryLabel}: ${formatCurrency(item.dailyRate)} × ${vehiclesCount} × ${daysCount} = ${formatCurrency(item.subtotal)}`)
          .join('; ');
        vehiclesNeeded = vehiclesCount;
        durationDays = daysCount;
        adLocations = customLineItems.map((item) => item.summaryLabel);
        totalCost = customTotal;
        subject = `[Paid Campaign · ${bookingCityLabel}] ${titleTag}Custom Plan (${vehiclesCount} E-Rickshaws × ${daysCount} Days)`;
        description = `Mode: Custom Mode | Target Locations: ${bookingCityLabel} | Vehicles: ${vehiclesCount} | Duration: ${daysCount} Days | Breakdown: ${locSummary} | Paid Credits: ${customTotal}`;
      }

      const res = await apiRequest('CLIENT', '/api/client/book-campaign', {
        method: 'POST',
        body: {
          city: bookingCityLabel,
          campaign_title: campaignTitle.trim() || `${mode === 'plan' ? activePlan.name : 'Custom'} Plan (${vehiclesNeeded} E-Rickshaws)`,
          vehicles_needed: vehiclesNeeded,
          duration_days: durationDays,
          ad_locations: adLocations,
          total_cost: totalCost,
          subject,
          description
        }
      });

      setFeedback(
        isHi
          ? `कैंपेन पेमेंट सफल (${totalCost} Credits) और अनुरोध (${res.broadcast?.broadcast_code || 'OK'}) Super Admin को भेज दिया गया है!`
          : `Payment successful (${totalCost} Credits) & campaign request (${res.broadcast?.broadcast_code || 'Submitted'}) sent to Super Admin!`
      );
      setCampaignTitle('');
      setShowTargetModal(false);
      setStateGroups([{ id: nextStateGroupId++, state: '', cityInput: '', cities: [] }]);
      onBooked?.();
    } catch (err) {
      setModalErr(err.message);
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div
            onClick={() => onGoToAddMoney?.()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onGoToAddMoney?.();
            }}
            title={isHi ? 'क्रेडिट्स जोड़ने के लिए क्लिक करें' : 'Click to manage or add credits'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px 6px 8px',
              borderRadius: 999,
              background: hasEnoughCredits
                ? 'linear-gradient(135deg, #542B4B 0%, #6B3A5D 100%)'
                : 'linear-gradient(135deg, #B42318 0%, #E86F52 100%)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              boxShadow: '0 4px 12px rgba(84, 43, 75, 0.2)',
              fontSize: 12.5,
              fontWeight: 700,
              color: '#FFFFFF',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: hasEnoughCredits ? '#E86F52' : '#FFFFFF',
                color: hasEnoughCredits ? '#FFFFFF' : '#B42318',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 900,
                flexShrink: 0
              }}
            >
              ★
            </span>
            <span>
              <span style={{ opacity: 0.85, fontWeight: 500, marginRight: 4 }}>
                {isHi ? 'क्रेडिट्स:' : 'Credits:'}
              </span>
              {availableCredits.toLocaleString('en-IN')}
            </span>
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.18)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: 999,
                padding: '2px 8px',
                fontSize: 11,
                fontWeight: 800,
                marginLeft: 2
              }}
            >
              + {isHi ? 'जोड़ें' : 'Add'}
            </span>
          </div>

          <div className="cb-city-wrap" style={{ paddingRight: 12 }}>
            <span className="cb-city-pin" aria-hidden="true">📍</span>
            <span className="cb-city-select" style={{ display: 'inline-block', paddingRight: 0, cursor: 'default' }}>{city}</span>
          </div>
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
                        <div className="cb-plan-price">★ {plan.price.toLocaleString('en-IN')} <span style={{ fontSize: 12, fontWeight: 700 }}>{isHi ? 'क्रेडिट्स' : 'Credits'}</span></div>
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
                  <strong>★ {activePlan.price.toLocaleString('en-IN')} {isHi ? 'क्रेडिट्स' : 'Credits'}</strong>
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
                            {item.dailyRate} Cr × {vehiclesCount} × {daysCount}
                          </div>
                        </div>
                      </div>
                      <div className="cb-breakdown-amt">{item.subtotal.toLocaleString('en-IN')} Cr</div>
                    </div>
                  ))}
                </div>
                <div className="cb-total-box">
                  <span>{isHi ? 'कुल क्रेडिट्स' : 'Total Credits'}</span>
                  <strong>★ {customTotal.toLocaleString('en-IN')} {isHi ? 'क्रेडिट्स' : 'Credits'}</strong>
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

            <div style={{ padding: '7px 10px', borderRadius: 8, background: hasEnoughCredits ? '#F0FDF4' : '#FEF3F2', border: `1px solid ${hasEnoughCredits ? '#BBF7D0' : '#FECDCA'}`, fontSize: 11.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: hasEnoughCredits ? '#166534' : '#B42318', fontWeight: 600 }}>
                {isHi ? 'उपलब्ध क्रेडिट्स' : 'Available Credits'}
              </span>
              <strong style={{ color: hasEnoughCredits ? '#166534' : '#B42318' }}>
                {availableCredits.toLocaleString('en-IN')} / {requiredCredits.toLocaleString('en-IN')}
              </strong>
            </div>

            {!hasEnoughCredits ? (
              <button
                type="button"
                className="btn btn-primary cb-book-btn"
                onClick={() => onGoToAddMoney?.()}
              >
                <span>★</span>
                <span>{isHi ? 'क्रेडिट्स जोड़ें (Add Credits)' : 'Add Credits'}</span>
                <span>›</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary cb-book-btn"
                disabled={submitting}
                onClick={handleOpenTargetModal}
              >
                <span>📅</span>
                <span>
                  {submitting
                    ? (isHi ? 'सबमिट हो रहा है...' : 'Booking...')
                    : (isHi ? 'क्रेडिट्स से बुक करें' : 'Book with Credits')}
                </span>
                <span>›</span>
              </button>
            )}
          </div>
            </aside>
      </div>

      {/* Bottom Highlights Strip so 100vh feels balanced & informative */}
      <div className="grid-3" style={{ marginTop: 4 }}>
        <div className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>💳</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 12.5 }}>{isHi ? '1. ₹ जोड़ें → Ad Credits पाएं' : '1. Add ₹ → Convert to Credits'}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{isHi ? '₹1 = 1 Ad Credit। वॉलेट में पैसे जोड़कर क्रेडिट्स बनाएं।' : '₹1 = 1 Ad Credit. Top up wallet and convert anytime.'}</div>
          </div>
        </div>
        <div className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>🛺</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 12.5 }}>{isHi ? '2. क्रेडिट्स से तुरंत बुकिंग' : '2. Instant Credit Booking'}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{isHi ? 'बुकिंग पर क्रेडिट्स कटते ही ई-रिक्शा पार्टनर्स को ऑफर जाता है।' : 'Credits debit on booking and notify verified E-Rickshaw drivers.'}</div>
          </div>
        </div>
        <div className="card" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>📍</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 12.5 }}>{isHi ? '3. लाइव GPS और फोटो सबूत' : '3. Live GPS & Photo Proof'}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{isHi ? 'मैप पर हर वाहन की लाइव लोकेशन और बैनर फोटो देखें।' : 'Track routes live on Google Maps with verified cover photos.'}</div>
          </div>
        </div>
      </div>
      {showTargetModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 580, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>
                {isHi ? 'कैंपेन के लिए State और City चुनें' : 'Select Target States & Cities'}
              </h3>
              <button type="button" className="btn btn-sm" onClick={() => setShowTargetModal(false)}>
                {isHi ? 'बंद करें' : 'Close'}
              </button>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 12 }}>
              {isHi
                ? 'हर State में कम से कम 1 City चुनें। आप एक State में कई Cities और + Add State से कई States जोड़ सकते हैं।'
                : 'Select at least 1 City for each State. Add multiple cities per state or click + Add State for more states.'}
            </p>
            {modalErr && <div className="alert-banner alert-error" style={{ marginBottom: 10 }}>{modalErr}</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
              {stateGroups.map((group, idx) => {
                const availCities = group.state ? getCitiesForState(group.state) : [];
                return (
                  <div
                    key={group.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      padding: 12,
                      background: 'var(--surface-muted)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <strong style={{ fontSize: 12.5, color: '#542B4B' }}>
                        {isHi ? `State #${idx + 1}` : `State #${idx + 1}`}
                      </strong>
                      {stateGroups.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => handleRemoveStateGroup(group.id)}
                          style={{ padding: '2px 8px', fontSize: 11 }}
                        >
                          ✕ {isHi ? 'हटाएं' : 'Remove State'}
                        </button>
                      )}
                    </div>

                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>{isHi ? 'State चुनें *' : 'State *'}</label>
                        <select
                          className="select"
                          value={group.state}
                          onChange={(e) => handleStateChange(group.id, e.target.value)}
                        >
                          <option value="">{isHi ? 'State चुनें' : 'Select State'}</option>
                          {INDIA_STATES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label>{isHi ? 'City चुनें *' : 'City *'}</label>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <select
                            className="select"
                            value={group.cityInput}
                            disabled={!group.state}
                            onChange={(e) => handleCityInputChange(group.id, e.target.value)}
                            style={{ flex: 1 }}
                          >
                            <option value="">{isHi ? 'City चुनें' : 'Select City'}</option>
                            {availCities.map((ct) => (
                              <option key={ct} value={ct}>{ct}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-sm btn-mauve"
                            disabled={!group.state || !group.cityInput}
                            onClick={() => handleAddCityToGroup(group.id)}
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            + {isHi ? 'City' : 'Add City'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {group.cities.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                        {group.cities.map((ct) => (
                          <span
                            key={ct}
                            className="badge badge-purple"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 9px' }}
                          >
                            <span>📍 {ct}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCityFromGroup(group.id, ct)}
                              style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 800, color: '#542B4B', padding: 0 }}
                              aria-label="Remove city"
                            >
                              ✕
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 14 }}>
              <button type="button" className="btn btn-sm btn-mauve" onClick={handleAddStateGroup}>
                + {isHi ? 'और State जोड़ें' : 'Add Another State'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12.5 }}>
                <strong>{requiredCredits.toLocaleString('en-IN')} Credits</strong>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn" onClick={() => setShowTargetModal(false)}>
                  {isHi ? 'रद्द करें' : 'Cancel'}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={handleBookSubmit}
                >
                  {submitting
                    ? (isHi ? 'भेजा जा रहा है...' : 'Sending...')
                    : (isHi ? 'Super Admin को भेजें →' : 'Send to Super Admin →')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
