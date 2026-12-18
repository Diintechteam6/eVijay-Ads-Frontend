import { useEffect, useRef, useState } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LANDING_CONTENT } from './landingContent';
import { apiRequest } from '../lib/api';
import { INDIA_STATES_AND_CITIES } from '../lib/indiaLocations';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const shellRef = useRef(null);
  const [loadPct, setLoadPct] = useState(0);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [preloaderHidden, setPreloaderHidden] = useState(false);
  const [lang, setLang] = useState('en'); // 'en' | 'hi'
  const [activeNav, setActiveNav] = useState('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activeFormatId, setActiveFormatId] = useState('stepney');
  const [selectedCityIdx, setSelectedCityIdx] = useState(0);
  const [howMode, setHowMode] = useState('advertiser'); // 'advertiser' | 'partner'
  const [openFaq, setOpenFaq] = useState(0);
  const [planSavedMsg, setPlanSavedMsg] = useState('');
  const [typedIdx, setTypedIdx] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  // Interactive ROI Calculator State
  const [calcVehicle, setCalcVehicle] = useState('E_RICKSHAW');
  const [calcCount, setCalcCount] = useState(25);
  const [calcDays, setCalcDays] = useState(30);
  const [estimatorCity, setEstimatorCity] = useState('');
  const [publicPricing, setPublicPricing] = useState({
    city_pricing: [],
    ad_spaces: [],
    city_stats: [],
    total_approved_vehicles: 0,
    credit_per_day_rate: 100
  });

  const t = LANDING_CONTENT[lang];
  const typedPhrases = t.hero.typedPhrases || [t.hero.titleHighlight];
  const currentPhrase = typedPhrases[typedIdx % typedPhrases.length] || t.hero.titleHighlight;
  const typedDisplay = currentPhrase.slice(0, typedChars);

  useEffect(() => {
    const fullLen = currentPhrase.length;
    const delay = isDeleting ? 42 : (typedChars === fullLen ? 1700 : 75);
    const timer = setTimeout(() => {
      if (!isDeleting && typedChars < fullLen) {
        setTypedChars((c) => c + 1);
      } else if (!isDeleting && typedChars === fullLen) {
        setIsDeleting(true);
      } else if (isDeleting && typedChars > 0) {
        setTypedChars((c) => c - 1);
      } else {
        setIsDeleting(false);
        setTypedIdx((i) => (i + 1) % typedPhrases.length);
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [currentPhrase, typedChars, isDeleting, typedPhrases.length]);
  const cities = t.citiesSection.items;
  const selectedCity = cities[selectedCityIdx] || cities[0];
  const backendTopCity = [...(publicPricing.city_stats || [])]
    .sort((a, b) => (b.total_vehicles || 0) - (a.total_vehicles || 0))[0]?.city
    || publicPricing.city_pricing[0]?.city
    || '';
  const activeEstimatorCity = estimatorCity || backendTopCity || selectedCity.name;
  const estimatorCityOptions = Array.from(
    new Set([
      activeEstimatorCity,
      ...publicPricing.city_stats.map((s) => s.city).filter(Boolean),
      ...publicPricing.city_pricing.map((p) => p.city).filter(Boolean),
      ...cities.map((c) => c.name).filter(Boolean),
      ...Object.values(INDIA_STATES_AND_CITIES).flat()
    ].filter(Boolean))
  ).sort();
  const activeCityStats = publicPricing.city_stats.find(
    (s) => String(s.city || '').trim().toLowerCase() === String(activeEstimatorCity || '').trim().toLowerCase()
  ) || null;

  const resolveCategoryRate = (category) => {
    const cityLower = String(activeEstimatorCity || '').trim().toLowerCase();
    const cityRows = publicPricing.city_pricing.filter(
      (p) => String(p.city || '').trim().toLowerCase() === cityLower && p.vehicle_category === category && Number(p.advertiser_price_per_day) > 0
    );
    if (cityRows.length > 0) {
      return Math.round(cityRows[0].advertiser_price_per_day);
    }
    const spaceRow = publicPricing.ad_spaces.find(
      (s) => s.vehicle_category === category && Number(s.default_advertiser_price_per_day) > 0
    );
    if (spaceRow) return Math.round(spaceRow.default_advertiser_price_per_day);
    return category === 'TAXI_CAB' ? 350 : (publicPricing.credit_per_day_rate || 100);
  };

  const eRickshawRate = resolveCategoryRate('E_RICKSHAW');
  const cabRate = resolveCategoryRate('TAXI_CAB');

  const formats = t.formatsSection.items;
  const activeFormat = formats.find((f) => f.id === activeFormatId) || formats[0];

  // Calculator math
  const dailyImpressionsPerVehicle = calcVehicle === 'TAXI_CAB' ? 7200 : 4500;
  const dailyRatePerVehicle = calcVehicle === 'TAXI_CAB' ? cabRate : eRickshawRate;
  const dailyKmPerVehicle = calcVehicle === 'TAXI_CAB' ? 110 : 62;
  const totalImpressions = calcCount * calcDays * dailyImpressionsPerVehicle;
  const totalKm = calcCount * calcDays * dailyKmPerVehicle;
  const estimatedBudget = calcCount * calcDays * dailyRatePerVehicle;
  const impressionsLakhs = (totalImpressions / 100000).toFixed(1);

  function toggleLanguage() {
    setLang((prev) => (prev === 'en' ? 'hi' : 'en'));
    setPlanSavedMsg('');
  }

  useEffect(() => {
    let active = true;
    apiRequest(null, '/api/public/pricing', { skipAuth: true })
      .then((res) => {
        if (active && res) {
          setPublicPricing({
            city_pricing: res.city_pricing || [],
            ad_spaces: res.ad_spaces || [],
            city_stats: res.city_stats || [],
            total_approved_vehicles: res.total_approved_vehicles || 0,
            credit_per_day_rate: res.credit_per_day_rate || 100
          });
        }
      })
      .catch(() => {});

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      const detectVisitorCity = () => {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            if (!active) return;
            try {
              const { latitude, longitude } = pos.coords;
              const geoRes = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=en`
              );
              if (geoRes.ok) {
                const geoData = await geoRes.json();
                const addr = geoData?.address || {};
                const detected = addr.city || addr.town || addr.state_district || '';
                if (active && detected) {
                  setEstimatorCity((prev) => prev || detected);
                }
              }
            } catch {
              /* ignore reverse-geocode failure */
            }
          },
          () => { /* keep backend top city if permission denied */ },
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
        );
      };
      if (navigator.permissions?.query) {
        navigator.permissions.query({ name: 'geolocation' })
          .then((perm) => {
            if (active && perm.state !== 'denied') detectVisitorCity();
          })
          .catch(() => { if (active) detectVisitorCity(); });
      } else {
        detectVisitorCity();
      }
    }

    return () => { active = false; };
  }, []);

  useEffect(() => {
    let pct = 0;
    const stepTimer = setInterval(() => {
      pct = Math.min(100, pct + 1);
      setLoadPct(pct);
      if (pct >= 100) {
        clearInterval(stepTimer);
        setTimeout(() => setPreloaderDone(true), 200);
        setTimeout(() => setPreloaderHidden(true), 680);
      }
    }, 16);
    return () => clearInterval(stepTimer);
  }, []);

  useEffect(() => {
    AOS.init({
      duration: 750,
      easing: 'ease-out-cubic',
      once: false,
      mirror: true,
      offset: 50
    });
  }, []);

  useEffect(() => {
    AOS.refresh();
  }, [lang, activeFormatId, howMode]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.lp-hero-copy > *', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      });

      gsap.to('.lp-float-top', {
        y: -7,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

      gsap.to('.lp-float-bottom', {
        y: 7,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

      gsap.from('.lp-fleet-left', {
        x: -60,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.lp-fleet-showcase',
          start: 'top 85%',
          toggleActions: 'play none none reverse'
        }
      });

      gsap.from('.lp-fleet-center', {
        y: 40,
        scale: 0.88,
        opacity: 0,
        duration: 0.85,
        ease: 'back.out(1.4)',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.lp-fleet-showcase',
          start: 'top 85%',
          toggleActions: 'play none none reverse'
        }
      });

      gsap.from('.lp-fleet-right', {
        x: 60,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.lp-fleet-showcase',
          start: 'top 85%',
          toggleActions: 'play none none reverse'
        }
      });
    }, shellRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll('[data-reveal]'));
    if (!nodes.length) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((el) => el.classList.add('lp-reveal-in'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('lp-reveal-in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    nodes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add('lp-reveal-in');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, [lang]);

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
    <div className="lp-shell" ref={shellRef}>
      {!preloaderHidden && (
        <div className={`lp-preloader ${preloaderDone ? 'is-done' : ''}`} aria-hidden={preloaderDone}>
          <div className="lp-preloader-ring r1" />
          <div className="lp-preloader-ring r2" />
          <div className="lp-preloader-logo-box">
            <img src="/images/evijay-logo.jpg" alt={t.brandName} />
          </div>
          <div className="lp-preloader-tagline">{t.brandTagline}</div>
          <div className="lp-preloader-progress-wrap">
            <div className="lp-preloader-track">
              <div className="lp-preloader-fill" style={{ width: `${loadPct}%` }} />
            </div>
            <span className="lp-preloader-pct">{loadPct}</span>
          </div>
        </div>
      )}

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
          {/* Animated Top E-Rickshaw Fleet Parade */}
          <div className="lp-transit-track" aria-hidden="true">
            <div className="lp-transit-road" />
            <div className="lp-transit-rickshaw">
              <svg className="lp-rickshaw-body" width="54" height="34" viewBox="0 0 110 66" fill="none">
                <path d="M16 12 H74 L88 32 V48 H16 Z" fill="#542B4B" rx="7" />
                <rect x="22" y="16" width="22" height="14" rx="3" fill="#FCE8E2" />
                <rect x="48" y="16" width="20" height="14" rx="3" fill="#FCE8E2" />
                <rect x="22" y="33" width="52" height="12" rx="3" fill="#E87963" />
                <text x="48" y="41" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="800">eVijay Ads</text>
                <circle cx="88" cy="36" r="3.5" fill="#FACC15" />
                <g className="lp-wheel" style={{ transformOrigin: '28px 52px' }}>
                  <circle cx="28" cy="52" r="8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2.2" />
                  <line x1="28" y1="45" x2="28" y2="59" stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1="21" y1="52" x2="35" y2="52" stroke="#94A3B8" strokeWidth="1.5" />
                </g>
                <g className="lp-wheel" style={{ transformOrigin: '76px 52px' }}>
                  <circle cx="76" cy="52" r="8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2.2" />
                  <line x1="76" y1="45" x2="76" y2="59" stroke="#94A3B8" strokeWidth="1.5" />
                  <line x1="69" y1="52" x2="83" y2="52" stroke="#94A3B8" strokeWidth="1.5" />
                </g>
              </svg>
              <span className="lp-transit-tag">{selectedCity.name} • LIVE GPS</span>
            </div>
            <div className="lp-transit-rickshaw lp-transit-rickshaw-2">
              <svg className="lp-rickshaw-body" width="46" height="29" viewBox="0 0 110 66" fill="none">
                <path d="M16 12 H74 L88 32 V48 H16 Z" fill="#E87963" rx="7" />
                <rect x="22" y="16" width="22" height="14" rx="3" fill="#FFF8F5" />
                <rect x="48" y="16" width="20" height="14" rx="3" fill="#FFF8F5" />
                <rect x="22" y="33" width="52" height="12" rx="3" fill="#542B4B" />
                <text x="48" y="41" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="800">STEPNEY AD</text>
                <g className="lp-wheel" style={{ transformOrigin: '28px 52px' }}>
                  <circle cx="28" cy="52" r="8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2.2" />
                  <line x1="28" y1="45" x2="28" y2="59" stroke="#94A3B8" strokeWidth="1.5" />
                </g>
                <g className="lp-wheel" style={{ transformOrigin: '76px 52px' }}>
                  <circle cx="76" cy="52" r="8" fill="#1E293B" stroke="#E2E8F0" strokeWidth="2.2" />
                  <line x1="76" y1="45" x2="76" y2="59" stroke="#94A3B8" strokeWidth="1.5" />
                </g>
              </svg>
              <span className="lp-transit-tag">4,500+ Views/Day</span>
            </div>
          </div>

          <div className="lp-hero-grid">
            <div className="lp-hero-copy">
              <div className="lp-pill">
                <span className="lp-pulse-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block', flexShrink: 0 }} />
                <span>{t.hero.pill}</span>
              </div>
              <h1 className="lp-hero-title">
                {t.hero.titleStart}{' '}
                <span className="lp-hero-highlight">
                  {typedDisplay || '\u00A0'}
                  <span className="lp-type-cursor" aria-hidden="true">|</span>
                </span>
              </h1>
              <p className="lp-hero-subtitle">
                {t.hero.subtitle}
              </p>

              <div className="lp-hero-actions">
                <button type="button" className="btn btn-primary btn-lg lp-cta-shine" onClick={() => scrollToSection('formats')}>
                  {t.hero.ctaPrimary}
                </button>
                <button type="button" className="btn btn-mauve btn-lg" onClick={() => scrollToSection('estimator')}>
                  {t.hero.ctaSecondary}
                </button>
              </div>

              <div className="lp-hero-stats">
                {t.hero.stats.map((st, idx) => (
                  <div key={st.label} className="card lp-stat-mini" style={{ '--stagger': idx }}>
                    <div style={{ fontSize: 19, fontWeight: 800, color: st.color }}>{st.value}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>{st.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lp-hero-visual">
              <div className="lp-hero-img-frame">
                <img
                  src="/images/hero-transit-ads.jpg"
                  alt="eVijay Ads branded E-Rickshaw and Taxi Cab fleet cruising a modern Indian boulevard"
                  className="lp-hero-img"
                />
              </div>
              <div className="lp-hero-floats">
                <div className="lp-float-card lp-float-top">
                  <span className="lp-pulse-dot" style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 0 4px var(--success-bg)', flexShrink: 0 }} />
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
            <div key={selectedCity.name} className="lp-city-detail lp-animate-switch">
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

      {/* 3-Angle E-Rickshaw Fleet Visual Showcase (GSAP Scroll-Animated) */}
      <section className="lp-fleet-showcase" aria-label="eVijay E-Rickshaw Fleet Showcase">
        <div className="lp-container">
          <div className="lp-fleet-trio">
            <div className="lp-fleet-trio-card lp-fleet-left">
              <img src="/images/erickshaw-left.jpg" alt="eVijay Ads E-Rickshaw Left Side Banner" loading="lazy" />
            </div>
            <div className="lp-fleet-trio-card center lp-fleet-center">
              <img src="/images/erickshaw-front.jpg" alt="eVijay Ads E-Rickshaw Front View" loading="lazy" />
            </div>
            <div className="lp-fleet-trio-card lp-fleet-right">
              <img src="/images/erickshaw-right.jpg" alt="eVijay Ads E-Rickshaw Rear & Side Panel" loading="lazy" />
            </div>
          </div>
        </div>
      </section>

      {/* Ad Formats & Visual Showcase with Real Pictures */}
      <section id="formats" className="lp-section">
        <div className="lp-container">
          <div className="lp-section-head lp-reveal" data-reveal="up">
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

          <div key={activeFormat.id} className="lp-format-card lp-animate-switch">
            <div className="lp-format-media-wrap">
              {activeFormat.id === 'stepney' ? (
                <div className="lp-format-mosaic">
                  {[
                    { src: '/images/erickshaw-left.jpg', alt: 'E-Rickshaw Left Side Branding' },
                    { src: '/images/erickshaw-front.jpg', alt: 'E-Rickshaw Front Branding' },
                    { src: '/images/erickshaw-right.jpg', alt: 'E-Rickshaw Rear & Side Panel' },
                    { src: activeFormat.image, alt: activeFormat.imageAlt }
                  ].map((photo, idx) => (
                    <div
                      key={photo.src}
                      className="lp-format-mosaic-tile"
                      data-aos="zoom-in"
                      data-aos-delay={idx * 90}
                    >
                      <img src={photo.src} alt={photo.alt} loading="lazy" />
                    </div>
                  ))}
                </div>
              ) : (
                <img src={activeFormat.image} alt={activeFormat.imageAlt} className="lp-format-img" />
              )}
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

          {/* Live Fleet Video Showcase */}
          <div className="lp-video-card" data-aos="fade-up">
            <div className="lp-video-frame">
              <div className="lp-video-live-badge">
                <span className="lp-pulse-dot" style={{ width: 7, height: 7, borderRadius: '50%', background: '#F5A28F', display: 'inline-block' }} />
                <span>{t.formatsSection.videoShowcase.badge}</span>
              </div>
              <video
                src="/images/video_2026-12-10_15-28-21.mp4"
                poster="/images/hero-transit-ads.jpg"
                controls
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="lp-showcase-video"
              />
            </div>

            <div className="lp-video-info">
              <h3 style={{ margin: '0 0 8px', fontSize: 'clamp(18px, 2.3vw, 24px)', fontWeight: 800, color: 'var(--text-strong)', lineHeight: 1.25 }}>
                {t.formatsSection.videoShowcase.title}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                {t.formatsSection.videoShowcase.subtitle}
              </p>
              <div className="lp-video-highlights">
                {t.formatsSection.videoShowcase.highlights.map((hl) => (
                  <div key={hl} className="lp-video-hl-item">
                    <span className="lp-video-hl-check">✓</span>
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 14 }}>
                <button type="button" className="btn btn-primary" onClick={() => scrollToSection('estimator')}>
                  {t.formatsSection.videoShowcase.ctaBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Campaign Reach & Budget Estimator */}
      <section id="estimator" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="lp-calc-box" data-aos="fade-up">
            <div>
              <span className="badge" style={{ background: 'rgba(245, 162, 143, 0.2)', color: '#F5A28F', border: '1px solid rgba(245, 162, 143, 0.4)', marginBottom: 10 }}>
                {t.estimator.kicker}
              </span>
              <h2 style={{ margin: '0 0 8px', fontSize: 'clamp(22px, 3vw, 34px)', fontWeight: 800, color: '#FFFFFF' }}>
                {t.estimator.title}
              </h2>
              <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#E0D3DD', lineHeight: 1.55 }}>
                {t.estimator.subtitlePrefix} {activeEstimatorCity} {t.estimator.subtitleSuffix}
              </p>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, color: '#E0D3DD', marginBottom: 5, fontWeight: 600 }}>
                  {lang === 'hi' ? 'शहर चुनें (Location)' : 'Select City / Location'}
                </label>
                <select
                  className="select"
                  value={activeEstimatorCity}
                  onChange={(e) => {
                    setEstimatorCity(e.target.value);
                    setPlanSavedMsg('');
                  }}
                  style={{
                    background: 'rgba(255,255,255,0.12)',
                    borderColor: 'rgba(224,211,221,0.35)',
                    color: '#FFFFFF',
                    fontWeight: 700
                  }}
                >
                  {estimatorCityOptions.map((ct) => (
                    <option key={ct} value={ct} style={{ color: '#0F172A' }}>{ct}</option>
                  ))}
                </select>
              </div>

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
                  {lang === 'hi' ? `ई-रिक्शा (₹${eRickshawRate}/दिन)` : `E-Rickshaw (₹${eRickshawRate}/d)`}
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
                  {lang === 'hi' ? `टैक्सी / कैब (₹${cabRate}/दिन)` : `Taxi / Cab (₹${cabRate}/d)`}
                </button>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                  <span style={{ color: '#E0D3DD' }}>{t.estimator.fleetSizeLabel} {activeEstimatorCity}</span>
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#F5A28F', fontWeight: 700 }}>
                  {t.estimator.projectionHeader}
                </div>
                {(activeCityStats || publicPricing.total_approved_vehicles > 0) && (
                  <span style={{ fontSize: 11, color: '#E6F4EC', background: 'rgba(46, 139, 87, 0.25)', border: '1px solid rgba(46, 139, 87, 0.5)', borderRadius: 999, padding: '2px 8px', fontWeight: 700 }}>
                    {activeCityStats
                      ? `${activeCityStats.total_vehicles} Live Vehicles · ${activeCityStats.active_campaigns} Campaigns`
                      : `${publicPricing.total_approved_vehicles} Total Live Vehicles`}
                  </span>
                )}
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
                      activeEstimatorCity,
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
          <div className="lp-section-head" data-aos="fade-up">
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

          <div key={howMode} className="grid-4 lp-animate-switch">
            {(howMode === 'advertiser' ? t.howSection.advertiserSteps : t.howSection.partnerSteps).map((item, idx) => (
              <div
                key={item.step}
                className="card lp-step-card"
                data-aos="fade-up"
                data-aos-delay={idx * 90}
                style={{
                  '--stagger': idx,
                  borderTop: `4px solid ${howMode === 'advertiser' ? 'var(--accent-coral)' : 'var(--primary-mauve)'}`
                }}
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
          <div className="lp-section-head" data-aos="fade-up">
            <span className="lp-section-kicker">{t.storiesSection.kicker}</span>
            <h2 className="lp-section-title">{t.storiesSection.title}</h2>
            <p className="lp-section-sub">{t.storiesSection.subtitle}</p>
          </div>
          <div className="grid-2" style={{ gap: 16 }}>
            {t.storiesSection.items.map((st, idx) => (
              <div key={st.author} className="card lp-story-card" data-aos="fade-up" data-aos-delay={idx * 100}>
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
          <div className="lp-section-head" data-aos="fade-up">
            <span className="lp-section-kicker">{t.faqSection.kicker}</span>
            <h2 className="lp-section-title">{t.faqSection.title}</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {t.faqSection.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`lp-faq-item ${isOpen ? 'open' : ''}`} data-aos="fade-up" data-aos-delay={idx * 70}>
                  <button
                    type="button"
                    className="lp-faq-btn"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span className={`lp-faq-icon ${isOpen ? 'open' : ''}`}>+</span>
                  </button>
                  {isOpen && (
                    <div className="lp-faq-answer">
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
          <div className="lp-footer-grid">
            <div className="lp-footer-brand-col">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img" />
                <div>
                  <div style={{ fontWeight: 800, fontSize: 17, color: '#FFFFFF', lineHeight: 1.15 }}>{t.brandName}</div>
                  <div style={{ fontSize: 11, color: '#F5A28F' }}>{t.brandTagline}</div>
                </div>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#E0D3DD', lineHeight: 1.5 }}>
                {t.footer.desc}
              </p>
              <div className="lp-footer-social-row" aria-label="Social Media">
                <a href="https://instagram.com" target="_blank" rel="noreferrer" className="lp-social-btn" aria-label="Instagram" title="Instagram">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a href="https://facebook.com" target="_blank" rel="noreferrer" className="lp-social-btn" aria-label="Facebook" title="Facebook">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
                <a href="https://youtube.com" target="_blank" rel="noreferrer" className="lp-social-btn" aria-label="YouTube" title="YouTube">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
                    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
                  </svg>
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="lp-social-btn" aria-label="LinkedIn" title="LinkedIn">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect x="2" y="9" width="4" height="12" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
              </div>
            </div>

            <div>
              <div className="lp-footer-heading">{t.footer.exploreTitle}</div>
              <div className="lp-footer-link-list">
                <span className="lp-footer-link" onClick={scrollToTop}>{t.nav.bottom.home}</span>
                <span className="lp-footer-link" onClick={() => scrollToSection('cities')}>{t.nav.cities}</span>
                <span className="lp-footer-link" onClick={() => scrollToSection('how-it-works')}>{t.nav.bottom.tracking}</span>
                <span className="lp-footer-link" onClick={() => scrollToSection('estimator')}>{t.nav.bottom.estimator}</span>
                <span className="lp-footer-link" onClick={() => scrollToSection('stories')}>{t.nav.stories}</span>
              </div>
            </div>

            <div>
              <div className="lp-footer-heading">{t.footer.citiesTitle}</div>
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

            <div className="lp-footer-contact-col">
              <div className="lp-footer-heading">{t.footer.contactTitle}</div>
              <div className="lp-footer-contact-list">
                <a href={`tel:${t.footer.phone}`} className="lp-footer-contact-link">
                  <span className="lp-contact-icon">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </span>
                  <span>{t.footer.phone}</span>
                </a>
                <a href={`mailto:${t.footer.email}`} className="lp-footer-contact-link">
                  <span className="lp-contact-icon">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </span>
                  <span>{t.footer.email}</span>
                </a>
                <div className="lp-footer-contact-link" style={{ cursor: 'default' }}>
                  <span className="lp-contact-icon">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <span>{t.footer.location}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lp-footer-bottom">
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
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
