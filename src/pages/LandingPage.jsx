import { useState } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import { LANDING_CONTENT } from './landingContent';

export default function LandingPage() {
  const [lang, setLang] = useState('en'); // 'en' | 'hi'
  const [activeNav, setActiveNav] = useState('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeFormatId, setActiveFormatId] = useState('stepney');
  const [selectedCityIdx, setSelectedCityIdx] = useState(0);
  const [howMode, setHowMode] = useState('advertiser'); // 'advertiser' | 'partner'
  const [openFaq, setOpenFaq] = useState(0);
  const [planSavedMsg, setPlanSavedMsg] = useState('');

  // Interactive ROI Calculator State
  const [calcVehicle, setCalcVehicle] = useState('E_RICKSHAW');
  const [calcCount, setCalcCount] = useState(25);
  const [calcDays, setCalcDays] = useState(30);

  const t = LANDING_CONTENT[lang];
  const cities = t.citiesSection.items;
  const selectedCity = cities[selectedCityIdx] || cities[0];
  const formats = t.formatsSection.items;
  const activeFormat = formats.find((f) => f.id === activeFormatId) || formats[0];

  // Calculator math
  const dailyImpressionsPerVehicle = calcVehicle === 'TAXI_CAB' ? 7200 : 4500;
  const dailyRatePerVehicle = calcVehicle === 'TAXI_CAB' ? 350 : 180;
  const dailyKmPerVehicle = calcVehicle === 'TAXI_CAB' ? 110 : 62;
  const totalImpressions = calcCount * calcDays * dailyImpressionsPerVehicle;
  const totalKm = calcCount * calcDays * dailyKmPerVehicle;
  const estimatedBudget = calcCount * calcDays * dailyRatePerVehicle;
  const impressionsLakhs = (totalImpressions / 100000).toFixed(1);

  function toggleLanguage() {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
    setPlanSavedMsg('');
  }

  function scrollToTop() {
    setActiveNav('home');
    setDrawerOpen(false);
    setNotifOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToSection(id) {
    setActiveNav(id);
    setDrawerOpen(false);
    setNotifOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="lp-shell">
      {/* Top Fixed Navbar */}
      <header className="lp-nav">
        {/* Desktop Header */}
        <div className="lp-nav-inner">
          <div className="lp-brand-wrap" onClick={scrollToTop}>
            <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img" />
            <div>
              <div style={{ fontWeight: 800, fontSize: 16.5, color: 'var(--text-strong)', lineHeight: 1.1 }}>{t.brandName}</div>
              <div className="lp-brand-sub">{t.brandTagline}</div>
            </div>
          </div>

          <nav className="lp-nav-links" aria-label="Main Navigation">
            <span className={`lp-nav-link ${activeNav === 'home' ? 'active' : ''}`} onClick={scrollToTop}>{t.nav.bottom.home}</span>
            <span className={`lp-nav-link ${activeNav === 'cities' ? 'active' : ''}`} onClick={() => scrollToSection('cities')}>{t.nav.cities}</span>
            <span className={`lp-nav-link ${activeNav === 'how-it-works' ? 'active' : ''}`} onClick={() => scrollToSection('how-it-works')}>{t.nav.bottom.tracking}</span>
            <span className={`lp-nav-link ${activeNav === 'estimator' ? 'active' : ''}`} onClick={() => scrollToSection('estimator')}>{t.nav.bottom.estimator}</span>
            <span className={`lp-nav-link ${activeNav === 'stories' ? 'active' : ''}`} onClick={() => scrollToSection('stories')}>{t.nav.stories}</span>
          </nav>

          <div className="lp-nav-desktop-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-sm lp-lang-btn"
              onClick={toggleLanguage}
              aria-label={t.langToggleAria}
            >
              {t.langToggleLabel}
            </button>
            <ThemeToggle compact />
            <button type="button" className="btn btn-primary" onClick={() => scrollToSection('estimator')}>
              {t.nav.planBtn}
            </button>
          </div>
        </div>

        {/* Mobile Header (Brand + Tagline + City Pill on Left, Bell + Top Menu on Right) */}
        <div className="lp-mobile-top-bar">
          <div className="lp-mobile-top-row">
            <div className="lp-mobile-brand" onClick={scrollToTop}>
              <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img brand-logo-sm" />
              <div style={{ minWidth: 0 }}>
                <div className="lp-mobile-brand-name">
                  <span style={{ color: 'var(--accent-coral)' }}>{t.mobileHeader.brandPrefix}</span>
                  <span>{t.mobileHeader.brandSuffix}</span>
                </div>
                <div className="lp-mobile-brand-tag">{t.brandTagline}</div>
              </div>
            </div>

            <div className="lp-mobile-right-icons">
              <button
                type="button"
                className="lp-icon-circle-btn"
                aria-label={t.mobileHeader.notificationsTitle}
                onClick={() => { setNotifOpen((o) => !o); setDrawerOpen(false); }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span className="lp-bell-dot" />
              </button>
              <button
                type="button"
                className="lp-icon-circle-btn"
                aria-label={t.mobileHeader.menuTitle}
                onClick={() => { setDrawerOpen(true); setNotifOpen(false); }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          <div className="lp-mobile-sub-row">
            <button
              type="button"
              className="lp-mobile-city-chip"
              onClick={() => scrollToSection('cities')}
            >
              <span className="lp-pin-dot">📍</span>
              <span>{selectedCity.name}</span>
            </button>
          </div>

          {notifOpen && (
            <div className="lp-notif-popover">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 12.5, color: 'var(--text-strong)' }}>{t.mobileHeader.notificationsTitle}</strong>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  style={{ border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 14, fontWeight: 700 }}
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {t.mobileHeader.notifications.map((note) => (
                  <div key={note} className="lp-notif-item">{note}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="lp-hero">
        <div className="lp-container">
          <div className="lp-hero-grid">
            <div>
              <div className="lp-pill">
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block', flexShrink: 0 }} />
                <span>{t.hero.pill}</span>
              </div>
              <h1 className="lp-hero-title">
                {t.hero.titleStart} <span className="lp-hero-highlight">{t.hero.titleHighlight}</span>
              </h1>
              <p className="lp-hero-subtitle">
                {t.hero.subtitle}
              </p>

              <div className="lp-hero-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={() => scrollToSection('formats')}>
                  {t.hero.ctaPrimary}
                </button>
                <button type="button" className="btn btn-mauve btn-lg" onClick={() => scrollToSection('estimator')}>
                  {t.hero.ctaSecondary}
                </button>
              </div>

              <div className="lp-hero-stats">
                {t.hero.stats.map((st) => (
                  <div key={st.label} className="card lp-stat-mini">
                    <div style={{ fontSize: 19, fontWeight: 800, color: st.color }}>{st.value}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>{st.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lp-hero-visual">
              <img
                src="/images/hero-transit-ads.jpg"
                alt="eVijay Ads branded E-Rickshaw and Taxi Cab fleet cruising a modern Indian boulevard"
                className="lp-hero-img"
              />
              <div className="lp-hero-floats">
                <div className="lp-float-card lp-float-top">
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 0 4px var(--success-bg)', flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-strong)' }}>{t.hero.float1Title}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t.hero.float1Sub}</div>
                  </div>
                </div>
                <div className="lp-float-card lp-float-bottom">
                  <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--light-pink)', color: 'var(--accent-coral)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>
                    ✓
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-strong)' }}>{t.hero.float2Title}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t.hero.float2Sub}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive City Coverage Strip */}
      <section id="cities" className="lp-city-strip">
        <div className="lp-container">
          <div className="lp-city-layout">
            <div className="lp-city-label" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-strong)' }}>
              {t.citiesSection.label}
            </div>
            <div className="lp-city-detail">
              <strong style={{ color: 'var(--accent-coral)' }}>{selectedCity.name}</strong> · {selectedCity.vehicles} · {t.citiesSection.activeZonesLabel}{' '}
              <strong style={{ color: 'var(--text-strong)' }}>{selectedCity.zones}</strong>
            </div>
            <div className="lp-city-grid">
              {cities.map((city, idx) => {
                const active = selectedCityIdx === idx;
                return (
                  <button
                    key={city.name}
                    type="button"
                    className={`lp-tab-pill lp-city-btn ${active ? 'active' : ''}`}
                    onClick={() => { setSelectedCityIdx(idx); setPlanSavedMsg(''); }}
                  >
                    {city.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Ad Formats & Visual Showcase with Real Pictures */}
      <section id="formats" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head">
            <span className="lp-section-kicker">{t.formatsSection.kicker}</span>
            <h2 className="lp-section-title">{t.formatsSection.title}</h2>
            <p className="lp-section-sub">{t.formatsSection.subtitle}</p>
          </div>

          <div className="lp-format-tabs">
            {formats.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                className={`lp-tab-pill lp-format-tab-btn ${activeFormatId === fmt.id ? 'active' : ''}`}
                onClick={() => setActiveFormatId(fmt.id)}
              >
                <span className="lp-tab-desktop-text">{fmt.title}</span>
                <span className="lp-tab-mobile-text">{fmt.shortTitle}</span>
              </button>
            ))}
          </div>

          <div className="lp-format-card">
            <div className="lp-format-media-wrap">
              <img src={activeFormat.image} alt={activeFormat.imageAlt} className="lp-format-img" />
              <div className="lp-format-mobile-aside">
                <span className="badge badge-blue" style={{ marginBottom: 6, whiteSpace: 'normal', textAlign: 'left' }}>{activeFormat.badge}</span>
                <h3 style={{ margin: '0 0 6px', fontSize: 17, fontWeight: 800, color: 'var(--text-strong)', lineHeight: 1.25 }}>
                  {activeFormat.title}
                </h3>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--accent-coral)' }}>
                  {activeFormat.rateRange}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="lp-format-desktop-head">
                <span className="badge badge-blue" style={{ marginBottom: 10 }}>{activeFormat.badge}</span>
                <h3 style={{ margin: '0 0 8px', fontSize: 26, fontWeight: 800, color: 'var(--text-strong)' }}>
                  {activeFormat.title}
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.58 }}>
                {activeFormat.subtitle}
              </p>

              <div className="mini-stat-grid">
                <div className="mini-stat-tile">
                  <div className="stat-label">{t.formatsSection.rateLabel}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--primary-mauve)', marginTop: 4 }}>{activeFormat.rateRange}</div>
                </div>
                <div className="mini-stat-tile">
                  <div className="stat-label">{t.formatsSection.reachLabel}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--accent-coral)', marginTop: 4 }}>{activeFormat.dailyReach}</div>
                </div>
              </div>

              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-strong)' }}>{t.formatsSection.corridorsLabel}</strong> {activeFormat.coverage}
              </div>

              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text)', lineHeight: 1.72 }}>
                {activeFormat.specs.map((spec) => (
                  <li key={spec}>{spec}</li>
                ))}
              </ul>

              <div className="lp-format-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (activeFormat.id === 'cab') setCalcVehicle('TAXI_CAB');
                    if (activeFormat.id === 'stepney') setCalcVehicle('E_RICKSHAW');
                    scrollToSection('estimator');
                  }}
                >
                  {t.formatsSection.ctaEstimate}
                </button>
                <button type="button" className="btn" onClick={() => scrollToSection('how-it-works')}>
                  {t.formatsSection.ctaWorkflow}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Campaign Reach & Budget Estimator */}
      <section id="estimator" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="lp-calc-box">
            <div>
              <span className="badge" style={{ background: 'rgba(245, 162, 143, 0.2)', color: '#F5A28F', border: '1px solid rgba(245, 162, 143, 0.4)', marginBottom: 10 }}>
                {t.estimator.kicker}
              </span>
              <h2 style={{ margin: '0 0 8px', fontSize: 'clamp(22px, 3vw, 34px)', fontWeight: 800, color: '#FFFFFF' }}>
                {t.estimator.title}
              </h2>
              <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#E0D3DD', lineHeight: 1.55 }}>
                {t.estimator.subtitlePrefix} {selectedCity.name} {t.estimator.subtitleSuffix}
              </p>

              <div className="lp-calc-toggles">
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: calcVehicle === 'E_RICKSHAW' ? '#E87963' : 'rgba(255,255,255,0.1)',
                    borderColor: calcVehicle === 'E_RICKSHAW' ? '#E87963' : 'rgba(224,211,221,0.3)',
                    color: '#FFFFFF'
                  }}
                  onClick={() => { setCalcVehicle('E_RICKSHAW'); setPlanSavedMsg(''); }}
                >
                  {t.estimator.eRickshawBtn}
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: calcVehicle === 'TAXI_CAB' ? '#E87963' : 'rgba(255,255,255,0.1)',
                    borderColor: calcVehicle === 'TAXI_CAB' ? '#E87963' : 'rgba(224,211,221,0.3)',
                    color: '#FFFFFF'
                  }}
                  onClick={() => { setCalcVehicle('TAXI_CAB'); setPlanSavedMsg(''); }}
                >
                  {t.estimator.cabBtn}
                </button>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: '#E0D3DD' }}>{t.estimator.fleetSizeLabel} {selectedCity.name}</span>
                  <strong style={{ color: '#F5A28F' }}>{calcCount} {t.estimator.vehiclesUnit}</strong>
                </div>
                <input
                  type="range"
                  min="5"
                  max="200"
                  step="5"
                  value={calcCount}
                  onChange={(e) => { setCalcCount(Number(e.target.value)); setPlanSavedMsg(''); }}
                  className="lp-range"
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: '#E0D3DD' }}>{t.estimator.durationLabel}</span>
                  <strong style={{ color: '#F5A28F' }}>{calcDays} {t.estimator.daysUnit}</strong>
                </div>
                <input
                  type="range"
                  min="7"
                  max="90"
                  step="1"
                  value={calcDays}
                  onChange={(e) => { setCalcDays(Number(e.target.value)); setPlanSavedMsg(''); }}
                  className="lp-range"
                />
              </div>
            </div>

            <div className="lp-calc-result">
              <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', fontWeight: 700, marginBottom: 10 }}>
                {t.estimator.projectionHeader}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 11, color: '#E0D3DD' }}>{t.estimator.impressionsLabel}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#FFFFFF' }}>
                    {impressionsLakhs}{t.estimator.impressionsSuffix}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#E0D3DD' }}>{t.estimator.distanceLabel}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#FFFFFF' }}>
                    {totalKm.toLocaleString('en-IN')} {t.estimator.kmUnit}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#E0D3DD' }}>{t.estimator.costLabel}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#F5A28F' }}>
                    ₹{estimatedBudget.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#E0D3DD' }}>{t.estimator.cpmLabel}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#2E8B57', background: '#E6F4EC', padding: '2px 10px', borderRadius: 6, display: 'inline-block', marginTop: 2 }}>
                    ₹{((estimatedBudget / totalImpressions) * 1000).toFixed(0)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', padding: 12, fontSize: 14 }}
                onClick={() =>
                  setPlanSavedMsg(
                    t.estimator.summaryText(
                      calcCount,
                      t.estimator.vehicleNames[calcVehicle],
                      selectedCity.name,
                      calcDays,
                      estimatedBudget.toLocaleString('en-IN'),
                      impressionsLakhs
                    )
                  )
                }
              >
                {t.estimator.generateBtn}
              </button>
              {planSavedMsg && (
                <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: 'rgba(46, 139, 87, 0.22)', border: '1px solid rgba(46, 139, 87, 0.45)', color: '#E6F4EC', fontSize: 12.5, lineHeight: 1.5 }}>
                  {planSavedMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works: Advertisers vs Partners */}
      <section id="how-it-works" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head">
            <span className="lp-section-kicker">{t.howSection.kicker}</span>
            <h2 className="lp-section-title">{t.howSection.title}</h2>
            <p className="lp-section-sub">{t.howSection.subtitle}</p>
            <div className="lp-how-toggle">
              <button
                type="button"
                className={`lp-tab-pill ${howMode === 'advertiser' ? 'active' : ''}`}
                style={{ border: 'none' }}
                onClick={() => setHowMode('advertiser')}
              >
                {t.howSection.advertiserTab}
              </button>
              <button
                type="button"
                className={`lp-tab-pill ${howMode === 'partner' ? 'active' : ''}`}
                style={{ border: 'none' }}
                onClick={() => setHowMode('partner')}
              >
                {t.howSection.partnerTab}
              </button>
            </div>
          </div>

          <div className="grid-4">
            {(howMode === 'advertiser' ? t.howSection.advertiserSteps : t.howSection.partnerSteps).map((item) => (
              <div
                key={item.step}
                className="card"
                style={{ borderTop: `4px solid ${howMode === 'advertiser' ? 'var(--accent-coral)' : 'var(--primary-mauve)'}` }}
              >
                <div style={{ fontSize: 12, fontWeight: 800, color: howMode === 'advertiser' ? 'var(--accent-coral)' : 'var(--primary-mauve)', marginBottom: 6 }}>
                  {t.howSection.stepPrefix} {item.step}
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: 16.5, color: 'var(--text-strong)' }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.58 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Fleet Gallery & Impact Stories */}
      <section id="stories" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="lp-section-head">
            <span className="lp-section-kicker">{t.storiesSection.kicker}</span>
            <h2 className="lp-section-title">{t.storiesSection.title}</h2>
            <p className="lp-section-sub">{t.storiesSection.subtitle}</p>
          </div>
          <div className="grid-2" style={{ gap: 16 }}>
            {t.storiesSection.items.map((st) => (
              <div key={st.author} className="card lp-story-card">
                <img
                  src={st.image}
                  alt={st.alt}
                  className="lp-story-img"
                  style={{ borderColor: st.borderColor }}
                />
                <div style={{ minWidth: 0 }}>
                  <span className={`badge ${st.badgeClass}`} style={{ marginBottom: 6 }}>{st.badge}</span>
                  <p style={{ margin: '0 0 8px', fontSize: 13.5, color: 'var(--text)', lineHeight: 1.55 }}>
                    {st.quote}
                  </p>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary-mauve)' }}>{st.author}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="lp-section">
        <div className="lp-container" style={{ maxWidth: 860 }}>
          <div className="lp-section-head">
            <span className="lp-section-kicker">{t.faqSection.kicker}</span>
            <h2 className="lp-section-title">{t.faqSection.title}</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {t.faqSection.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`lp-faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="lp-faq-btn"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span style={{ color: 'var(--accent-coral)', fontSize: 20, lineHeight: 1, flexShrink: 0 }}>{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 18px 16px', fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.62 }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24, paddingBottom: 24, borderBottom: '1px solid rgba(224, 211, 221, 0.2)' }}>
            <div style={{ maxWidth: 380 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 18, color: '#FFFFFF' }}>{t.brandName}</div>
                  <div style={{ fontSize: 11.5, color: '#F5A28F' }}>{t.brandTagline}</div>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, color: '#E0D3DD', lineHeight: 1.6 }}>
                {t.footer.desc}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 36, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', marginBottom: 10 }}>
                  {t.footer.exploreTitle}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13.5 }}>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={scrollToTop}>{t.nav.bottom.home}</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('cities')}>{t.nav.cities}</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('how-it-works')}>{t.nav.bottom.tracking}</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('estimator')}>{t.nav.bottom.estimator}</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('stories')}>{t.nav.stories}</span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', marginBottom: 10 }}>
                  {t.footer.citiesTitle}
                </div>
                <ul className="lp-footer-city-list">
                  {cities.map((city, idx) => (
                    <li
                      key={city.name}
                      className="lp-footer-city-item"
                      onClick={() => {
                        setSelectedCityIdx(idx);
                        scrollToSection('cities');
                      }}
                    >
                      {city.name}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, paddingTop: 18, fontSize: 12.5, color: '#E0D3DD' }}>
            <div>© {new Date().getFullYear()} {t.brandName}. {t.footer.copyright}</div>
            <div>{t.footer.bottomTag}</div>
          </div>
        </div>
      </footer>

      {/* Fixed Bottom Navigation Menu for Mobile/Phone (Home, Cities, Tracking, Budget, Stories) */}
      <nav className="lp-mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
        <div className="lp-mobile-bottom-inner">
          <button
            type="button"
            className={`lp-bottom-item ${activeNav === 'home' ? 'active' : ''}`}
            onClick={scrollToTop}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>{t.nav.bottom.home}</span>
          </button>
          <button
            type="button"
            className={`lp-bottom-item ${activeNav === 'cities' ? 'active' : ''}`}
            onClick={() => scrollToSection('cities')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{t.nav.bottom.cities}</span>
          </button>
          <button
            type="button"
            className={`lp-bottom-item ${activeNav === 'how-it-works' ? 'active' : ''}`}
            onClick={() => scrollToSection('how-it-works')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="3" />
              <line x1="12" y1="2" x2="12" y2="5" />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="2" y1="12" x2="5" y2="12" />
              <line x1="19" y1="12" x2="22" y2="12" />
            </svg>
            <span>{t.nav.bottom.tracking}</span>
          </button>
          <button
            type="button"
            className={`lp-bottom-item ${activeNav === 'estimator' ? 'active' : ''}`}
            onClick={() => scrollToSection('estimator')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="2" width="16" height="20" rx="2" />
              <line x1="8" y1="6" x2="16" y2="6" />
              <line x1="8" y1="11" x2="10" y2="11" />
              <line x1="14" y1="11" x2="16" y2="11" />
              <line x1="8" y1="16" x2="10" y2="16" />
              <line x1="14" y1="16" x2="16" y2="16" />
            </svg>
            <span>{t.nav.bottom.estimator}</span>
          </button>
          <button
            type="button"
            className={`lp-bottom-item ${activeNav === 'stories' ? 'active' : ''}`}
            onClick={() => scrollToSection('stories')}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>{t.nav.bottom.stories}</span>
          </button>
        </div>
      </nav>

      {/* Slide-Over Top-Right Menu & Preferences Drawer (No Profile/Login) */}
      {drawerOpen && (
        <div className="lp-profile-backdrop" onClick={() => setDrawerOpen(false)}>
          <aside className="lp-profile-drawer" onClick={(e) => e.stopPropagation()} aria-label={t.mobileHeader.menuTitle}>
            <div className="lp-profile-drawer-head">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#F5A28F', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  {t.mobileHeader.menuTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close"
                  style={{ border: 'none', background: 'rgba(255,255,255,0.16)', color: '#FFFFFF', borderRadius: 4, width: 28, height: 28, cursor: 'pointer', fontSize: 15, fontWeight: 700 }}
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12 }}>
                <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: '#FFFFFF' }}>{t.brandName}</div>
                  <div style={{ fontSize: 11.5, color: '#F5A28F', marginTop: 2 }}>{t.mobileHeader.menuSubtitle}</div>
                </div>
              </div>
            </div>

            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              <div className="mini-stat-tile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{t.mobileHeader.activeCityLabel}</span>
                <strong style={{ fontSize: 12.5, color: 'var(--accent-coral)' }}>📍 {selectedCity.name}</strong>
              </div>

              <div className="mini-stat-tile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{t.mobileHeader.languageLabel}</span>
                <button type="button" className="btn btn-sm lp-lang-btn" onClick={toggleLanguage}>
                  {t.langToggleLabel}
                </button>
              </div>

              <div className="mini-stat-tile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{t.mobileHeader.themeLabel}</span>
                <ThemeToggle />
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
