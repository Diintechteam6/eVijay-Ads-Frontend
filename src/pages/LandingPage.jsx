import { useState } from 'react';
import ThemeToggle from '../components/ThemeToggle';

const AD_FORMATS = [
  {
    id: 'stepney',
    badge: 'Most Popular • High Dwell Time',
    title: 'E-Rickshaw Stepney Cover',
    subtitle: 'Circular 12-inch weatherproof rear spare-wheel cover engineered for eye-level commuter visibility in dense market corridors.',
    image: '/images/erickshaw-stepney-ad.jpg',
    imageAlt: 'E-Rickshaw rear stepney wheel cover advertisement in deep mauve and coral',
    rateRange: '₹150 – ₹220 / vehicle / day',
    dailyReach: '4,500+ Daily Impressions',
    coverage: 'Markets, Metro Feeders, Colleges & Residential Lanes',
    specs: [
      'Heavy UV-protected vinyl flex with zip-lock rim tensioning',
      'Photo-verified physical installation with timestamped proof',
      'Strict 1-active-ad-per-vehicle guarantee (zero brand clutter)'
    ]
  },
  {
    id: 'cab',
    badge: 'Premium Corporate & Airport Reach',
    title: 'Taxi & Cab Fleet Branding',
    subtitle: 'Sleek side-door vinyl wraps and backlit roof-topper units cruising business districts, IT parks, malls, and airport expressways.',
    image: '/images/cab-fleet-branding.jpg',
    imageAlt: 'Modern city taxi cab with side-door branding and glowing roof display',
    rateRange: '₹320 – ₹480 / cab / day',
    dailyReach: '7,200+ Daily Impressions',
    coverage: 'Business Parks, Airports, Tech Hubs & Highways',
    specs: [
      'Full door wrap + optional illuminated roof-top ad unit',
      'Live Google Maps route playback & speed telemetry',
      'City-wise multi-space pricing & GST-compliant invoicing'
    ]
  },
  {
    id: 'network',
    badge: 'Synchronized Multi-Vehicle Blitz',
    title: 'City-Wide Multi-Zone Fleet',
    subtitle: 'Combine E-Rickshaws for hyperlocal neighborhood penetration with Taxi Cabs for arterial road dominance in one campaign.',
    image: '/images/hero-transit-ads.jpg',
    imageAlt: 'eVijay Ads synchronized E-Rickshaw and city cab outdoor advertising fleet',
    rateRange: 'Custom City Packages',
    dailyReach: '50,000 – 500,000+ Daily Reach',
    coverage: 'Lucknow, Delhi NCR, Gurugram, Noida, Jaipur & 5+ Cities',
    specs: [
      'Live campaign analytics filtered by city & target zone',
      'Downloadable CSV route reports & proof-of-play logs',
      'Real-time status tracking with photo verification'
    ]
  },
  {
    id: 'partner',
    badge: 'Zero Joining Fee • Daily Earnings',
    title: 'Driver Partner Fleet Network',
    subtitle: 'Vehicle owners and drivers earn guaranteed daily ad rent by carrying verified brand covers while driving their normal routes.',
    image: '/images/partner-driver-happy.jpg',
    imageAlt: 'Smiling eVijay Ads driver partner with electric rickshaw',
    rateRange: '₹75 – ₹180 / day Driver Payout',
    dailyReach: 'Direct UPI & Bank Payouts',
    coverage: 'Works Seamlessly on Any Android Smartphone',
    specs: [
      'Transparent daily earnings tracking per active campaign',
      'Direct Bank & UPI withdrawal support',
      'Consent-gated GPS tracking with offline queue sync'
    ]
  }
];

const CITIES = [
  { name: 'Lucknow', vehicles: '420+ Fleet', zones: 'Gomti Nagar, Hazratganj, Charbagh, Alambagh' },
  { name: 'Delhi NCR', vehicles: '680+ Fleet', zones: 'Connaught Place, Saket, Rohini, Dwarka' },
  { name: 'Gurugram', vehicles: '310+ Fleet', zones: 'Cyber Hub, MG Road, Sohna Road, Udyog Vihar' },
  { name: 'Noida', vehicles: '290+ Fleet', zones: 'Sector 18, Sector 62, Expressway, Greater Noida' },
  { name: 'Jaipur', vehicles: '240+ Fleet', zones: 'MI Road, Malviya Nagar, Vaishali Nagar, Raja Park' },
  { name: 'Kanpur', vehicles: '210+ Fleet', zones: 'Civil Lines, Kakadeo, Swaroop Nagar, Kidwai Nagar' },
  { name: 'Varanasi', vehicles: '185+ Fleet', zones: 'Lanka, Sigra, Godowlia, Cantt' },
  { name: 'Agra', vehicles: '160+ Fleet', zones: 'MG Road, Sanjay Place, Tajganj, Sikandra' }
];

const FAQS = [
  {
    q: 'How do advertisers verify that their ads are actually running on the road?',
    a: 'Every assigned vehicle undergoes photo-verified physical installation before going live, plus continuous GPS telemetry. Advertisers can view live vehicle pins, saved route paths, active days, and download CSV reports.'
  },
  {
    q: 'What is the one-active-ad-per-vehicle lock?',
    a: 'Our platform enforces a strict one-ad-per-vehicle policy ensuring a single vehicle carries only one active campaign at a time. Your brand never shares visual space with a competitor on the same slot.'
  },
  {
    q: 'How do E-Rickshaw and Cab drivers receive their payments?',
    a: 'Drivers earn daily rent for every active campaign day. Available earnings update automatically and can be withdrawn directly to a verified UPI ID or Bank Account.'
  },
  {
    q: 'Can brands run campaigns across multiple cities and vehicle types together?',
    a: 'Yes! eVijay Ads supports city-wise pricing for both E-Rickshaws (Stepney Cover, Side Panels, Roof Hood) and Taxi/Cabs (Side Doors, Rear Glass, Roof Topper) from one unified network.'
  }
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFormatId, setActiveFormatId] = useState('stepney');
  const [selectedCity, setSelectedCity] = useState(CITIES[0]);
  const [howMode, setHowMode] = useState('advertiser'); // advertiser | partner
  const [openFaq, setOpenFaq] = useState(0);
  const [planSavedMsg, setPlanSavedMsg] = useState('');

  // Interactive ROI Calculator State
  const [calcVehicle, setCalcVehicle] = useState('E_RICKSHAW');
  const [calcCount, setCalcCount] = useState(25);
  const [calcDays, setCalcDays] = useState(30);

  const activeFormat = AD_FORMATS.find((f) => f.id === activeFormatId) || AD_FORMATS[0];

  // Calculator math
  const dailyImpressionsPerVehicle = calcVehicle === 'TAXI_CAB' ? 7200 : 4500;
  const dailyRatePerVehicle = calcVehicle === 'TAXI_CAB' ? 350 : 180;
  const dailyKmPerVehicle = calcVehicle === 'TAXI_CAB' ? 110 : 62;
  const totalImpressions = calcCount * calcDays * dailyImpressionsPerVehicle;
  const totalKm = calcCount * calcDays * dailyKmPerVehicle;
  const estimatedBudget = calcCount * calcDays * dailyRatePerVehicle;

  function scrollToSection(id) {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="lp-shell">
      {/* Top Sticky Navbar */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="sidebar-logo-mark">eV</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--text-strong)', lineHeight: 1.1 }}>eVijay Ads</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Every Ride, A Moving Advertisement</div>
            </div>
          </div>

          <nav className="lp-nav-links" aria-label="Main Navigation">
            <span className="lp-nav-link" onClick={() => scrollToSection('cities')}>Cities</span>
            <span className="lp-nav-link" onClick={() => scrollToSection('formats')}>Ad Formats</span>
            <span className="lp-nav-link" onClick={() => scrollToSection('estimator')}>ROI Estimator</span>
            <span className="lp-nav-link" onClick={() => scrollToSection('how-it-works')}>How It Works</span>
            <span className="lp-nav-link" onClick={() => scrollToSection('stories')}>Stories</span>
            <span className="lp-nav-link" onClick={() => scrollToSection('faq')}>FAQ</span>
          </nav>

          <div className="lp-nav-desktop-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle compact />
            <button type="button" className="btn btn-primary" onClick={() => scrollToSection('estimator')}>
              Plan Campaign →
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="lp-mobile-toggle-wrap">
            <button
              type="button"
              className="lp-mobile-toggle"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen((o) => !o)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                {mobileMenuOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <div className={`lp-mobile-drawer ${mobileMenuOpen ? 'open' : ''}`}>
          <span className="lp-nav-link" onClick={() => scrollToSection('cities')}>Active Cities</span>
          <span className="lp-nav-link" onClick={() => scrollToSection('formats')}>Ad Formats & Pictures</span>
          <span className="lp-nav-link" onClick={() => scrollToSection('estimator')}>Campaign ROI Estimator</span>
          <span className="lp-nav-link" onClick={() => scrollToSection('how-it-works')}>How It Works</span>
          <span className="lp-nav-link" onClick={() => scrollToSection('stories')}>Impact Stories</span>
          <span className="lp-nav-link" onClick={() => scrollToSection('faq')}>FAQ</span>
          <div style={{ display: 'flex', gap: 8, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <ThemeToggle />
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => scrollToSection('estimator')}>
              Plan Campaign →
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="lp-hero">
        <div className="lp-container">
          <div className="lp-hero-grid">
            <div>
              <div className="lp-pill">
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
                GPS-Verified Transit Media • 10+ Indian Cities
              </div>
              <h1 className="lp-hero-title">
                Every Ride, A <span className="lp-hero-highlight">Moving Advertisement.</span>
              </h1>
              <p style={{ fontSize: 16.5, color: 'var(--text-muted)', margin: '0 0 26px', maxWidth: 560, lineHeight: 1.65 }}>
                Launch hyperlocal <strong style={{ color: 'var(--text-strong)' }}>E-Rickshaw Stepney Cover</strong> and{' '}
                <strong style={{ color: 'var(--text-strong)' }}>Taxi/Cab Fleet</strong> campaigns backed by live Google Maps GPS tracking,
                photo-verified installation proof, and automated driver UPI payouts.
              </p>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 28 }}>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => scrollToSection('formats')}>
                  Explore Ad Formats →
                </button>
                <button type="button" className="btn btn-mauve btn-lg" onClick={() => scrollToSection('estimator')}>
                  Estimate Reach & Budget
                </button>
              </div>

              <div className="grid-4" style={{ gap: 10 }}>
                <div className="card" style={{ padding: '12px 14px', boxShadow: 'none' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary-mauve)' }}>2,400+</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Verified Vehicles</div>
                </div>
                <div className="card" style={{ padding: '12px 14px', boxShadow: 'none' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-coral)' }}>10+</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Active Metro Cities</div>
                </div>
                <div className="card" style={{ padding: '12px 14px', boxShadow: 'none' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--success)' }}>99.2%</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>GPS Uptime Sync</div>
                </div>
                <div className="card" style={{ padding: '12px 14px', boxShadow: 'none' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--info-purple)' }}>1:1</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>Exclusive Ad Lock</div>
                </div>
              </div>
            </div>

            <div className="lp-hero-visual">
              <img
                src="/images/hero-transit-ads.jpg"
                alt="eVijay Ads branded E-Rickshaw and Taxi Cab fleet cruising a modern Indian boulevard"
                className="lp-hero-img"
              />
              <div className="lp-float-card" style={{ top: -18, right: 18 }}>
                <span style={{ width: 11, height: 11, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 0 4px var(--success-bg)' }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-strong)' }}>LIVE GPS • Real-Time Sync</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Gomti Nagar, Lucknow · 28 km/h</div>
                </div>
              </div>
              <div className="lp-float-card" style={{ bottom: -18, left: 18 }}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--light-pink)', color: 'var(--accent-coral)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                  ✓
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-strong)' }}>Photo-Verified Installation</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Stepney Cover & Cab Wraps</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive City Coverage Strip */}
      <section id="cities" style={{ padding: '28px 0', background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="lp-container">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-strong)' }}>
              Explore Live Transit Coverage by City:
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--accent-coral)' }}>{selectedCity.name}</strong> · {selectedCity.vehicles} · Active Zones:{' '}
              <strong style={{ color: 'var(--text-strong)' }}>{selectedCity.zones}</strong>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {CITIES.map((city) => {
              const active = selectedCity.name === city.name;
              return (
                <button
                  key={city.name}
                  type="button"
                  className={`lp-tab-pill ${active ? 'active' : ''}`}
                  onClick={() => { setSelectedCity(city); setPlanSavedMsg(''); }}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ad Formats & Visual Showcase with Real Pictures */}
      <section id="formats" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head">
            <span className="lp-section-kicker">Transit Ad Formats</span>
            <h2 className="lp-section-title">High-Visibility Formats Built for Indian Streets</h2>
            <p className="lp-section-sub">
              Select any format below to preview real fleet photography, daily impression benchmarks, and installation safeguards.
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 28 }}>
            {AD_FORMATS.map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                className={`lp-tab-pill ${activeFormatId === fmt.id ? 'active' : ''}`}
                onClick={() => setActiveFormatId(fmt.id)}
              >
                {fmt.title}
              </button>
            ))}
          </div>

          <div className="lp-format-card">
            <div>
              <img src={activeFormat.image} alt={activeFormat.imageAlt} className="lp-format-img" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <span className="badge badge-blue" style={{ marginBottom: 10 }}>{activeFormat.badge}</span>
                <h3 style={{ margin: '0 0 8px', fontSize: 26, fontWeight: 800, color: 'var(--text-strong)' }}>
                  {activeFormat.title}
                </h3>
                <p style={{ margin: 0, fontSize: 14.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {activeFormat.subtitle}
                </p>
              </div>

              <div className="mini-stat-grid">
                <div className="mini-stat-tile">
                  <div className="stat-label">Benchmark Pricing</div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--primary-mauve)', marginTop: 4 }}>{activeFormat.rateRange}</div>
                </div>
                <div className="mini-stat-tile">
                  <div className="stat-label">Estimated Visibility</div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--accent-coral)', marginTop: 4 }}>{activeFormat.dailyReach}</div>
                </div>
              </div>

              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                <strong style={{ color: 'var(--text-strong)' }}>Key Corridors:</strong> {activeFormat.coverage}
              </div>

              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: 'var(--text)', lineHeight: 1.8 }}>
                {activeFormat.specs.map((spec) => (
                  <li key={spec}>{spec}</li>
                ))}
              </ul>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', paddingTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (activeFormat.id === 'cab') setCalcVehicle('TAXI_CAB');
                    if (activeFormat.id === 'stepney') setCalcVehicle('E_RICKSHAW');
                    scrollToSection('estimator');
                  }}
                >
                  Estimate Budget for This Format →
                </button>
                <button type="button" className="btn" onClick={() => scrollToSection('how-it-works')}>
                  See Workflow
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
              <span className="badge" style={{ background: 'rgba(245, 162, 143, 0.2)', color: '#F5A28F', border: '1px solid rgba(245, 162, 143, 0.4)', marginBottom: 12 }}>
                Interactive Campaign Planner
              </span>
              <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, color: '#FFFFFF' }}>
                Calculate Your Fleet Reach & Investment
              </h2>
              <p style={{ margin: '0 0 24px', fontSize: 14, color: '#E0D3DD', lineHeight: 1.6 }}>
                Slide vehicle count and campaign duration to preview real-time impressions, distance covered across {selectedCity.name}, and estimated budget.
              </p>

              <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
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
                  E-Rickshaw Stepney (₹180/day)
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
                  Taxi / Cab Wrap (₹350/day)
                </button>
              </div>

              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: '#E0D3DD' }}>Fleet Size in {selectedCity.name}</span>
                  <strong style={{ color: '#F5A28F' }}>{calcCount} Vehicles</strong>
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
                  <span style={{ color: '#E0D3DD' }}>Campaign Duration</span>
                  <strong style={{ color: '#F5A28F' }}>{calcDays} Days</strong>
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
              <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', fontWeight: 700, marginBottom: 12 }}>
                Live Campaign Projection
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: 11.5, color: '#E0D3DD' }}>Estimated Impressions</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#FFFFFF' }}>
                    {(totalImpressions / 100000).toFixed(1)}L+
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#E0D3DD' }}>Road Distance Covered</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#FFFFFF' }}>
                    {totalKm.toLocaleString('en-IN')} km
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#E0D3DD' }}>Estimated Campaign Cost</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#F5A28F' }}>
                    ₹{estimatedBudget.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#E0D3DD' }}>Cost Per 1,000 Views</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#2E8B57', background: '#E6F4EC', padding: '2px 10px', borderRadius: 8, display: 'inline-block', marginTop: 2 }}>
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
                    `Plan Summary: ${calcCount} ${calcVehicle === 'TAXI_CAB' ? 'Taxi/Cab' : 'E-Rickshaw'} units in ${selectedCity.name} for ${calcDays} days (~₹${estimatedBudget.toLocaleString('en-IN')}, ${(totalImpressions / 100000).toFixed(1)}L+ impressions).`
                  )
                }
              >
                Generate Campaign Summary
              </button>
              {planSavedMsg && (
                <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 10, background: 'rgba(46, 139, 87, 0.22)', border: '1px solid rgba(46, 139, 87, 0.45)', color: '#E6F4EC', fontSize: 12.5, lineHeight: 1.5 }}>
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
            <span className="lp-section-kicker">End-to-End Workflow</span>
            <h2 className="lp-section-title">Built for Brands, Drivers & Operations Teams</h2>
            <p className="lp-section-sub">
              Toggle between the Brand Advertiser journey and the Driver Partner journey to see how eVijay Ads automates every step.
            </p>
            <div style={{ display: 'inline-flex', gap: 8, marginTop: 18, padding: 6, background: 'var(--light-mauve)', borderRadius: 999, border: '1px solid var(--border)' }}>
              <button
                type="button"
                className={`lp-tab-pill ${howMode === 'advertiser' ? 'active' : ''}`}
                style={{ border: 'none' }}
                onClick={() => setHowMode('advertiser')}
              >
                For Brands & Advertisers
              </button>
              <button
                type="button"
                className={`lp-tab-pill ${howMode === 'partner' ? 'active' : ''}`}
                style={{ border: 'none' }}
                onClick={() => setHowMode('partner')}
              >
                For Driver Partners
              </button>
            </div>
          </div>

          {howMode === 'advertiser' ? (
            <div className="grid-4">
              {[
                { step: '01', title: 'Select City & Format', desc: 'Pick target neighborhoods, vehicle types (E-Rickshaw or Taxi/Cab), and ad spaces with transparent city-wise pricing.' },
                { step: '02', title: 'Print & Photo-Verify', desc: 'Creatives are printed on weatherproof UV vinyl, fitted onto verified vehicles, and logged with timestamped photos.' },
                { step: '03', title: 'Track Live Google Maps', desc: 'Watch your fleet move in real time with GPS updates, route history polylines, and active day counters.' },
                { step: '04', title: 'Download Proof & GST Bills', desc: 'Export vehicle-wise CSV telemetry logs and GST-compliant tax invoices for complete campaign transparency.' }
              ].map((item) => (
                <div key={item.step} className="card" style={{ borderTop: '4px solid var(--accent-coral)' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--accent-coral)', marginBottom: 8 }}>STEP {item.step}</div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 17, color: 'var(--text-strong)' }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid-4">
              {[
                { step: '01', title: 'Quick Vehicle Signup', desc: 'Register with mobile number, vehicle RC number, city zone, vehicle photo, and encrypted UPI/Bank details.' },
                { step: '02', title: 'Instant Ad Request', desc: 'Once approved by Operations, request an ad slot immediately with one tap whenever your vehicle is free.' },
                { step: '03', title: 'Drive Your Normal Route', desc: 'Keep mobile GPS consent active while driving. Completed campaign days are tracked and credited automatically.' },
                { step: '04', title: 'Instant UPI Withdrawals', desc: 'Track available vs future earnings transparently and withdraw payouts directly to your UPI or Bank.' }
              ].map((item) => (
                <div key={item.step} className="card" style={{ borderTop: '4px solid var(--primary-mauve)' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary-mauve)', marginBottom: 8 }}>STEP {item.step}</div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 17, color: 'var(--text-strong)' }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Fleet Gallery & Impact Stories */}
      <section id="stories" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="lp-section-head">
            <span className="lp-section-kicker">Community & Impact</span>
            <h2 className="lp-section-title">Trusted by Growing Brands & Fleet Owners</h2>
            <p className="lp-section-sub">
              Real campaigns running across Indian metros with verified routes, clean creatives, and reliable driver payouts.
            </p>
          </div>
          <div className="grid-2" style={{ gap: 22 }}>
            <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
              <img
                src="/images/partner-driver-happy.jpg"
                alt="Driver partner earning steady monthly income with eVijay Ads"
                style={{ width: 124, height: 124, borderRadius: 16, objectFit: 'cover', flexShrink: 0, border: '2px solid var(--secondary-peach)' }}
              />
              <div style={{ flex: 1, minWidth: 220 }}>
                <span className="badge badge-green" style={{ marginBottom: 8 }}>Driver Story • Lucknow</span>
                <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>
                  "I earn ₹2,400+ extra every month just by keeping a clean Stepney cover on my e-rickshaw across Gomti Nagar. Payouts hit my UPI reliably."
                </p>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary-mauve)' }}>Ramesh Kumar · E-Rickshaw Partner</div>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
              <img
                src="/images/erickshaw-stepney-ad.jpg"
                alt="MetroFresh Dairy brand visibility on e-rickshaw stepney cover"
                style={{ width: 124, height: 124, borderRadius: 16, objectFit: 'cover', flexShrink: 0, border: '2px solid var(--accent-coral)' }}
              />
              <div style={{ flex: 1, minWidth: 220 }}>
                <span className="badge badge-blue" style={{ marginBottom: 8 }}>Brand Case Study • FMCG</span>
                <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>
                  "With 20 GPS-tracked e-rickshaws, we could literally see our morning milk launch routes across Hazratganj and Indira Nagar in real time."
                </p>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary-mauve)' }}>MetroFresh Dairy · Brand Campaign</div>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
              <img
                src="/images/cab-fleet-branding.jpg"
                alt="Cab fleet side-door wrap and rooftop branding"
                style={{ width: 124, height: 124, borderRadius: 16, objectFit: 'cover', flexShrink: 0, border: '2px solid var(--info-purple)' }}
              />
              <div style={{ flex: 1, minWidth: 220 }}>
                <span className="badge badge-purple" style={{ marginBottom: 8 }}>Tech Hub Blitz • Gurugram</span>
                <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>
                  "Side-door wraps and glowing cab roof units gave our hyperlocal grocery app high-frequency recall along Cyber Hub and MG Road."
                </p>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary-mauve)' }}>DesiKart Hyperlocal · Transit Blitz</div>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
              <img
                src="/images/hero-transit-ads.jpg"
                alt="Synchronized eVijay Ads multi-vehicle urban transit network"
                style={{ width: 124, height: 124, borderRadius: 16, objectFit: 'cover', flexShrink: 0, border: '2px solid var(--primary-mauve)' }}
              />
              <div style={{ flex: 1, minWidth: 220 }}>
                <span className="badge badge-amber" style={{ marginBottom: 8 }}>Multi-City Fleet • 10+ Cities</span>
                <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>
                  "Combining E-Rickshaw neighborhood reach with Taxi/Cab arterial presence delivered 3.2x stronger brand recall vs static hoardings."
                </p>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--primary-mauve)' }}>eVijay Ads Fleet Operations</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="lp-section">
        <div className="lp-container" style={{ maxWidth: 860 }}>
          <div className="lp-section-head">
            <span className="lp-section-kicker">Questions Answered</span>
            <h2 className="lp-section-title">Frequently Asked Questions</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`lp-faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="lp-faq-btn"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span style={{ color: 'var(--accent-coral)', fontSize: 20, lineHeight: 1 }}>{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 20px 18px', fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.65 }}>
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
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 28, paddingBottom: 32, borderBottom: '1px solid rgba(224, 211, 221, 0.2)' }}>
            <div style={{ maxWidth: 380 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div className="sidebar-logo-mark">eV</div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 18, color: '#FFFFFF' }}>eVijay Ads</div>
                  <div style={{ fontSize: 11.5, color: '#F5A28F' }}>Every Ride, A Moving Advertisement.</div>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: 13.5, color: '#E0D3DD', lineHeight: 1.65 }}>
                GPS-verified outdoor transit advertising connecting brands with E-Rickshaw & Cab fleets across India.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 44, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', marginBottom: 12 }}>
                  Explore
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('cities')}>Active Cities</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('formats')}>Ad Formats</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('estimator')}>ROI Estimator</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('how-it-works')}>How It Works</span>
                  <span style={{ cursor: 'pointer', color: '#E0D3DD' }} onClick={() => scrollToSection('faq')}>FAQ</span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', marginBottom: 12 }}>
                  Coverage Cities
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: '#E0D3DD' }}>
                  <span>Lucknow • Kanpur • Varanasi</span>
                  <span>Delhi NCR • Gurugram • Noida</span>
                  <span>Jaipur • Agra • Prayagraj</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, paddingTop: 20, fontSize: 12.5, color: '#E0D3DD' }}>
            <div>© {new Date().getFullYear()} eVijay Ads. All rights reserved.</div>
            <div>GPS Transit Media • Photo-Verified Proof • Instant UPI Payouts</div>
          </div>
        </div>
      </footer>
    </div>
  );
}
