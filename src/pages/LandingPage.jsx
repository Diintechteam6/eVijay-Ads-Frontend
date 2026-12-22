import { useEffect, useRef, useState } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LANDING_CONTENT } from './landingContent';
import { apiRequest } from '../lib/api';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const shellRef = useRef(null);
  const fleetRef = useRef(null);
  const navProgressRef = useRef(null);
  const navFillRef = useRef(null);
  const navRickshawRef = useRef(null);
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
  const [heroTilt, setHeroTilt] = useState({ x: 0, y: 0 });
  const heroSectionRef = useRef(null);
  const lastRoamRef = useRef({});
  const [roamCards, setRoamCards] = useState({});

  function moveHeroCard(cardId, clientX, clientY, eventTime = 0) {
    if (eventTime - (lastRoamRef.current[cardId] || 0) < 220) return;
    lastRoamRef.current[cardId] = eventTime;

    const sec = heroSectionRef.current;
    const rect = sec ? sec.getBoundingClientRect() : null;
    const curXPct = rect && rect.width ? ((clientX - rect.left) / rect.width) * 100 : 50;
    const curYPct = rect && rect.height ? ((clientY - rect.top) / rect.height) * 100 : 50;

    setRoamCards((prev) => {
      const cur = prev[cardId];
      let nextX = 50;
      let nextY = 50;
      for (let i = 0; i < 14; i += 1) {
        const candX = 3 + Math.random() * 72;
        const candY = 8 + Math.random() * 68;
        const distCursor = Math.hypot(candX - curXPct, candY - curYPct);
        const distPrev = cur ? Math.hypot(candX - cur.x, candY - cur.y) : 30;
        if (distCursor > 24 && distPrev > 20) {
          nextX = candX;
          nextY = candY;
          break;
        }
      }
      return { ...prev, [cardId]: { x: Math.round(nextX), y: Math.round(nextY) } };
    });
  }

  function handleHeroPointerMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setHeroTilt({
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny))
    });
  }

  function resetHeroPointer() {
    setHeroTilt({ x: 0, y: 0 });
  }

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
  const cities = t.citiesSection.items;
  const selectedCity = cities[selectedCityIdx] || cities[0];
  const backendTopCity = [...(publicPricing.city_stats || [])]
    .sort((a, b) => (b.total_vehicles || 0) - (a.total_vehicles || 0))[0]?.city
    || publicPricing.city_pricing[0]?.city
    || '';
  const activeEstimatorCity = estimatorCity || backendTopCity || selectedCity.name;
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

  async function detectCurrentCity(force = false) {
    if (typeof window === 'undefined') return;

    const applyCity = (cityName) => {
      if (!cityName) return;
      setEstimatorCity((prev) => (force || !prev ? cityName : prev));
    };

    const tryIpFallback = async () => {
      try {
        const ipRes = await fetch('https://ipapi.co/json/');
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          const detected = ipData?.city || ipData?.region || '';
          applyCity(detected);
        }
      } catch {
        /* ignore ip lookup failure */
      }
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const geoRes = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=en`
            );
            if (geoRes.ok) {
              const geoData = await geoRes.json();
              const addr = geoData?.address || {};
              const detected = addr.city || addr.town || addr.state_district || '';
              if (detected) {
                applyCity(detected);
                return;
              }
            }
            await tryIpFallback();
          } catch {
            await tryIpFallback();
          }
        },
        () => {
          tryIpFallback();
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }
      );
    } else {
      await tryIpFallback();
    }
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
      .catch(() => { });

    const timer = setTimeout(() => {
      detectCurrentCity(false);
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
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
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    AOS.init({
      duration: 680,
      easing: 'ease-out-cubic',
      once: true,
      mirror: false,
      offset: 40
    });

    gsap.ticker.lagSmoothing(0);

    let targetP = 0;
    let currentP = 0;
    let scrollIdleTimer = 0;

    const applyProgressStyles = (p) => {
      const track = navProgressRef.current;
      if (!track) return;
      const maxX = Math.max(0, track.clientWidth - 34);
      const travelPx = maxX * p;
      if (navFillRef.current) {
        navFillRef.current.style.transform = `scaleX(${p.toFixed(5)})`;
      }
      if (navRickshawRef.current) {
        navRickshawRef.current.style.transform = `translate3d(${travelPx.toFixed(2)}px, 0, 0)`;
      }
    };

    const syncTargetProgress = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetP = Math.min(1, Math.max(0, (window.scrollY || 0) / maxScroll));
    };

    const onScrollProgress = () => {
      syncTargetProgress();
      const track = navProgressRef.current;
      if (track) {
        track.classList.add('is-scrolling');
        clearTimeout(scrollIdleTimer);
        scrollIdleTimer = window.setTimeout(() => {
          track.classList.remove('is-scrolling');
        }, 220);
      }
    };

    const onProgressTick = (_time, deltaTime) => {
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0002) {
        if (currentP !== targetP) {
          currentP = targetP;
          applyProgressStyles(currentP);
        }
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (deltaTime || 16.67) / 1000));
      const ease = 1 - Math.exp(-14 * dt);
      currentP += diff * ease;
      applyProgressStyles(currentP);
    };

    const onResize = () => {
      ScrollTrigger.refresh();
      syncTargetProgress();
      applyProgressStyles(currentP);
    };

    syncTargetProgress();
    currentP = targetP;
    applyProgressStyles(currentP);

    window.addEventListener('scroll', onScrollProgress, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    gsap.ticker.add(onProgressTick);
    return () => {
      window.removeEventListener('scroll', onScrollProgress);
      window.removeEventListener('resize', onResize);
      gsap.ticker.remove(onProgressTick);
      clearTimeout(scrollIdleTimer);
    };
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

      if (fleetRef.current) {
        const isMobile = typeof window !== 'undefined' && window.innerWidth <= 900;
        const spreadPct = isMobile ? 48 : 66;
        const fleetTl = gsap.timeline({
          scrollTrigger: {
            trigger: fleetRef.current,
            start: 'top 92%',
            end: 'center 52%',
            scrub: 1.15
          }
        });
        fleetTl
          .fromTo(
            '.lp-fleet-orbit-item--left',
            { xPercent: -118, y: 18, scale: 0.86, opacity: 0.2 },
            { xPercent: -spreadPct, y: 0, scale: 1, opacity: 1, ease: 'power2.out', force3D: true },
            0
          )
          .fromTo(
            '.lp-fleet-orbit-item--center',
            { xPercent: 0, y: 44, scale: 0.84, opacity: 0.28 },
            { xPercent: 0, y: 0, scale: 1, opacity: 1, ease: 'power2.out', force3D: true },
            0
          )
          .fromTo(
            '.lp-fleet-orbit-item--right',
            { xPercent: 118, y: 18, scale: 0.86, opacity: 0.2 },
            { xPercent: spreadPct, y: 0, scale: 1, opacity: 1, ease: 'power2.out', force3D: true },
            0
          );
      }

      // Hero scroll parallax depth
      gsap.to('.lp-hero-bg-wordmark', {
        y: 50,
        scale: 1.08,
        force3D: true,
        ease: 'none',
        scrollTrigger: {
          trigger: '.lp-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.9
        }
      });

      gsap.to('.lp-hero-rickshaw-stage', {
        y: -36,
        force3D: true,
        ease: 'none',
        scrollTrigger: {
          trigger: '.lp-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.9
        }
      });

      // City strip scroll reveal
      gsap.from('.lp-city-layout', {
        y: 30,
        opacity: 0,
        duration: 0.75,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#cities',
          start: 'top 88%',
          once: true
        }
      });

      // Transit Ad Formats scroll reveal + stagger
      gsap.from('.lp-format-visual-stage', {
        x: -40,
        scale: 0.97,
        opacity: 0,
        duration: 0.75,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#formats',
          start: 'top 84%',
          once: true
        }
      });

      gsap.from('.lp-format-rail-item', {
        x: 36,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.lp-format-rail',
          start: 'top 86%',
          once: true
        }
      });

      // Video Showcase & Estimator scroll zoom-in
      gsap.from('.lp-video-card', {
        y: 38,
        scale: 0.97,
        opacity: 0,
        duration: 0.75,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.lp-video-card',
          start: 'top 86%',
          once: true
        }
      });

      gsap.from('.lp-video-info-chip', {
        x: 28,
        opacity: 0,
        duration: 0.6,
        stagger: 0.09,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.lp-video-card',
          start: 'top 84%',
          once: true
        }
      });

      gsap.from('.lp-calc-box', {
        y: 38,
        scale: 0.98,
        opacity: 0,
        duration: 0.75,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#estimator',
          start: 'top 86%',
          once: true
        }
      });

      // How It Works, Stories, and FAQ staggered scroll reveals
      gsap.from('.lp-step-card', {
        y: 32,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#how-it-works',
          start: 'top 84%',
          once: true
        }
      });

      gsap.from('.lp-story-card', {
        y: 34,
        scale: 0.97,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#stories',
          start: 'top 84%',
          once: true
        }
      });

      gsap.from('.lp-faq-item', {
        y: 24,
        opacity: 0,
        duration: 0.55,
        stagger: 0.07,
        force3D: true,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '#faq',
          start: 'top 86%',
          once: true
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
    if (!el) return;
    const navOffset = 78;
    const targetY = Math.max(0, el.getBoundingClientRect().top + (window.scrollY || 0) - navOffset);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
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
          <div className="lp-brand-wrap" onClick={scrollToTop} title={t.brandName}>
            <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img lp-nav-logo-lg" />
            <span className="lp-brand-name">eVijay</span>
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
            <button type="button" className="btn lp-nav-plan-btn lp-cta-shine" onClick={() => scrollToSection('estimator')}>
              <span>{t.nav.planBtn}</span>
              <span className="lp-nav-plan-arrow" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Header */}
        <div className="lp-mobile-top-bar">
          <div className="lp-mobile-top-row">
            <div className="lp-mobile-left-group">
              <div className="lp-mobile-brand" onClick={scrollToTop} title={t.brandName}>
                <img src="/images/evijay-logo.jpg" alt={t.brandName} className="brand-logo-img brand-logo-sm" />
                <span className="lp-mobile-brand-name">eVijay</span>
              </div>

              <button
                type="button"
                className="lp-mobile-city-chip"
                onClick={() => scrollToSection('cities')}
              >
                <span className="lp-pin-dot">📍</span>
                <span className="lp-mobile-city-text">{selectedCity.name}</span>
              </button>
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

        {/* Navbar Scroll Progress + Mini E-Rickshaw Track (0% -> 100%) */}
        <div
          ref={navProgressRef}
          className="lp-nav-scroll-track"
          aria-hidden="true"
        >
          <div ref={navFillRef} className="lp-nav-scroll-fill" />
          <div ref={navRickshawRef} className="lp-nav-scroll-rickshaw">
            <div className="lp-nav-scroll-rickshaw-inner">
              <svg width="32" height="22" viewBox="0 0 40 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Canopy / Roof */}
                <path d="M5 10C5 7.2 7.2 5 10 5H26C28 5 29.6 6.2 30.4 8L32.5 13H5V10Z" fill="#542B4B" />
                {/* Windshield */}
                <path d="M25.5 7.2L30.8 13H25.5V7.2Z" fill="#FFF8F5" fillOpacity="0.92" />
                {/* Passenger Cabin */}
                <rect x="6" y="13" width="18" height="7" rx="1.5" fill="#FCE8E2" stroke="#542B4B" strokeWidth="1.2" />
                {/* Ad Side Panel */}
                <rect x="8.5" y="14.5" width="9" height="4" rx="0.8" fill="#E87963" />
                {/* Front Nose */}
                <path d="M24 13H33.5C34.9 13 36 14.1 36 15.5V19C36 19.8 35.3 20.5 34.5 20.5H24V13Z" fill="#E87963" />
                {/* Headlight */}
                <circle cx="34.7" cy="15.8" r="1.3" fill="#FEF3C7" />
                {/* Rear Wheel */}
                <g className="lp-mini-wheel lp-mini-wheel-rear">
                  <circle cx="11" cy="22" r="3.4" fill="#302331" />
                  <circle cx="11" cy="22" r="1.4" fill="#F5A28F" />
                  <line x1="11" y1="19.2" x2="11" y2="24.8" stroke="#FFF8F5" strokeWidth="0.7" />
                  <line x1="8.2" y1="22" x2="13.8" y2="22" stroke="#FFF8F5" strokeWidth="0.7" />
                </g>
                {/* Front Wheel */}
                <g className="lp-mini-wheel lp-mini-wheel-front">
                  <circle cx="31" cy="22" r="3.4" fill="#302331" />
                  <circle cx="31" cy="22" r="1.4" fill="#F5A28F" />
                  <line x1="31" y1="19.2" x2="31" y2="24.8" stroke="#FFF8F5" strokeWidth="0.7" />
                  <line x1="28.2" y1="22" x2="33.8" y2="22" stroke="#FFF8F5" strokeWidth="0.7" />
                </g>
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        ref={heroSectionRef}
        className="lp-hero lp-hero-animatic"
        onMouseMove={handleHeroPointerMove}
        onMouseLeave={resetHeroPointer}
      >
        {/* 6 Interactive Roaming Feature Cards: 3 Left (20px from left), 3 Right (20px from right) */}
        {[
          { id: 'l1', side: 'left', row: 0, dot: 'pulse', title: t.hero.float1Title, sub: t.hero.float1Sub },
          { id: 'l2', side: 'left', row: 1, icon: '2.4K', title: '2,400+ Verified Vehicles', sub: '10+ Active Metro Cities' },
          { id: 'l3', side: 'left', row: 2, icon: '4.5K', title: '4,500+ Daily Views', sub: 'Street-Level Reach' },
          { id: 'r1', side: 'right', row: 0, icon: '✓', title: t.hero.float2Title, sub: t.hero.float2Sub },
          { id: 'r2', side: 'right', row: 1, icon: '99%', title: '99.2% GPS Uptime Sync', sub: 'Live Route & KM Logs' },
          { id: 'r3', side: 'right', row: 2, icon: '1:1', title: '1:1 Exclusive Ad Lock', sub: 'Zero Competitor Clutter' }
        ].map((card) => {
          const moved = roamCards[card.id];
          const topOffsets = ['calc(50% - 136px)', 'calc(50% - 32px)', 'calc(50% + 72px)'];
          const posStyle = moved
            ? { left: `${moved.x}%`, top: `${moved.y}%` }
            : {
              left: card.side === 'left' ? '20px' : 'calc(100% - 256px)',
              top: topOffsets[card.row]
            };
          return (
            <div
              key={card.id}
              className="lp-hero-roam-card"
              onMouseEnter={(e) => moveHeroCard(card.id, e.clientX, e.clientY, e.timeStamp)}
              style={posStyle}
            >
              {card.dot ? (
                <span className="lp-pulse-dot" style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 0 4px var(--success-bg)', flexShrink: 0 }} />
              ) : (
                <div className="lp-hero-side-badge">{card.icon}</div>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card.title}</div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{card.sub}</div>
              </div>
            </div>
          );
        })}

        <div className="lp-container">
          <div className="lp-hero-center-stack">
            {/* Interactive Animatic Stage: Giant "eVijay" Backdrop + Mouse-Reactive E-Rickshaw */}
            <div className="lp-hero-animatic-stage">
              <div
                className="lp-hero-glow-orb"
                aria-hidden="true"
                style={{
                  transform: `translate3d(${heroTilt.x * -18}px, ${heroTilt.y * -12}px, 0)`
                }}
              />
              <div
                className="lp-hero-bg-wordmark"
                aria-hidden="true"
                style={{
                  transform: `translate3d(${heroTilt.x * -28}px, ${heroTilt.y * -18}px, 0)`
                }}
              >
                eVijay
              </div>

              <div
                className="lp-hero-rickshaw-stage"
                style={{
                  transform: `perspective(1200px) translate3d(${heroTilt.x * 34}px, ${heroTilt.y * 20}px, 0) rotateY(${heroTilt.x * 12}deg) rotateX(${-heroTilt.y * 8}deg) rotateZ(${heroTilt.x * 2.4}deg)`
                }}
              >
                <div className="lp-hero-rickshaw-float">
                  <img
                    src="/images/erickshaw-hero.png"
                    alt="eVijay Electric E-Rickshaw"
                    className="lp-hero-rickshaw-cutout"
                  />
                </div>
                <div
                  className="lp-hero-rickshaw-shadow"
                  aria-hidden="true"
                  style={{
                    transform: `translateX(${heroTilt.x * -14}px) scale(${1 - Math.abs(heroTilt.y) * 0.06})`
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive City Coverage Strip */}
      <section id="cities" className="lp-city-strip lp-city-strip--animatic">
        <div className="lp-city-ambient" aria-hidden="true" />
        <div className="lp-container">
          <div className="lp-city-layout">
            <div className="lp-city-label">
              <span className="lp-city-live-dot" aria-hidden="true" />
              <span>{t.citiesSection.label}</span>
            </div>
            <div key={selectedCity.name} className="lp-city-detail lp-animate-switch">
              <strong className="lp-city-detail-name">{selectedCity.name}</strong>
              <span className="lp-city-detail-sep">•</span>
              <span className="lp-city-detail-fleet">{selectedCity.vehicles}</span>
              <span className="lp-city-detail-sep">•</span>
              <span className="lp-city-detail-zones">
                {t.citiesSection.activeZonesLabel}{' '}
                <strong>{selectedCity.zones}</strong>
              </span>
            </div>
            <div className="lp-city-grid">
              {cities.map((city, idx) => {
                const active = selectedCityIdx === idx;
                return (
                  <button
                    key={city.name}
                    type="button"
                    style={{ '--city-i': idx }}
                    className={`lp-tab-pill lp-city-btn ${active ? 'active' : ''}`}
                    onClick={() => { setSelectedCityIdx(idx); setPlanSavedMsg(''); }}
                  >
                    <span className="lp-city-btn-dot" aria-hidden="true" />
                    <span>{city.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3-Angle E-Rickshaw Fleet Visual Showcase (Scroll-Driven Slide & Settle) */}
      <section ref={fleetRef} className="lp-fleet-showcase" aria-label="eVijay E-Rickshaw Fleet Showcase">
        <div className="lp-container">
          <div className="lp-fleet-orbit-stage">
            <div className="lp-fleet-orbit-item lp-fleet-orbit-item--left">
              <img src="/images/fleet-erickshaw-1.png" alt="eVijay Emerald Green E-Rickshaw" className="lp-fleet-orbit-img" loading="lazy" />
            </div>
            <div className="lp-fleet-orbit-item lp-fleet-orbit-item--center">
              <img src="/images/fleet-erickshaw-2.png" alt="eVijay Royal Blue Front E-Rickshaw" className="lp-fleet-orbit-img" loading="lazy" />
            </div>
            <div className="lp-fleet-orbit-item lp-fleet-orbit-item--right">
              <img src="/images/fleet-erickshaw-3.png" alt="eVijay Sunset Coral E-Rickshaw" className="lp-fleet-orbit-img" loading="lazy" />
            </div>
          </div>
        </div>
      </section>

      {/* Ad Formats & Visual Showcase — Clean, Animatic, Real Data */}
      <section id="formats" className="lp-section lp-formats-animatic-section">
        <div className="lp-container">
          <div className="lp-section-head lp-reveal" data-reveal="up" style={{ marginBottom: 28 }}>
            <span className="lp-section-kicker">{t.formatsSection.kicker}</span>
            <h2 className="lp-section-title" style={{ marginBottom: 0 }}>{t.formatsSection.title}</h2>
          </div>

          <div className="lp-format-showcase">
            {/* Left: Visual Stage with Floating Real-Data Badges */}
            <div key={activeFormat.id} className="lp-format-visual-stage lp-animate-switch">
              <div className="lp-format-stage-glow" aria-hidden="true" />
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
                      style={{ '--tile-i': idx }}
                    >
                      <img src={photo.src} alt={photo.alt} loading="lazy" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="lp-format-single-frame">
                  <img src={activeFormat.image} alt={activeFormat.imageAlt} className="lp-format-img" />
                </div>
              )}

              <div className="lp-format-badge-float lp-format-badge-float--top">
                <span className="lp-pulse-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', flexShrink: 0 }} />
                <span>{activeFormat.dailyReach}</span>
              </div>

              <div className="lp-format-badge-float lp-format-badge-float--bottom">
                <strong style={{ color: 'var(--accent-coral)' }}>{activeFormat.rateRange}</strong>
              </div>
            </div>

            {/* Right: Minimal Interactive Format Switcher (Real Data Only) */}
            <div className="lp-format-rail" role="tablist" aria-label="Transit Ad Formats">
              {formats.map((fmt, idx) => {
                const active = activeFormatId === fmt.id;
                return (
                  <div
                    key={fmt.id}
                    role="tab"
                    tabIndex={0}
                    aria-selected={active}
                    className={`lp-format-rail-item ${active ? 'active' : ''}`}
                    onClick={() => setActiveFormatId(fmt.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveFormatId(fmt.id);
                      }
                    }}
                  >
                    <span className="lp-format-rail-num">0{idx + 1}</span>
                    <div className="lp-format-rail-body">
                      <div className="lp-format-rail-title">{fmt.title}</div>
                      <div className="lp-format-rail-meta">
                        <span>{fmt.rateRange}</span>
                        <span>•</span>
                        <span>{fmt.dailyReach}</span>
                      </div>
                    </div>
                    <span className="lp-format-rail-arrow" aria-hidden="true">→</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Separate Live Fleet Video Showcase Section */}
      <section id="fleet-reel" className="lp-section lp-video-section" aria-label="Live Fleet Video Showcase">
        <div className="lp-container">
          <div className="lp-video-card">
            <div className="lp-video-frame" data-aos="fade-right">
              <div className="lp-video-live-badge">
                <span className="lp-pulse-dot" style={{ width: 7, height: 7, borderRadius: '50%', background: '#4ADE80', display: 'inline-block' }} />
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

            <div className="lp-video-side-info" data-aos="fade-left">
              <span className="lp-section-kicker" style={{ marginBottom: 8 }}>ON-GROUND FLEET</span>
              <h3 className="lp-video-side-title">
                {t.formatsSection.videoShowcase.title}
              </h3>
              <p className="lp-video-side-sub">
                {t.formatsSection.videoShowcase.subtitle}
              </p>
              <div className="lp-video-info-chips">
                {[
                  { val: '2,400+ EVs', label: '10+ Active Cities' },
                  { val: '4,500+ Views/Day', label: 'Busy Market Routes' },
                  { val: '100% GPS + Photo', label: 'Real-Time Proof' }
                ].map((chip, idx) => (
                  <div
                    key={chip.val}
                    className="lp-video-info-chip"
                    data-aos="zoom-in"
                    data-aos-delay={idx * 90}
                  >
                    <strong className="lp-video-chip-val">{chip.val}</strong>
                    <span className="lp-video-chip-lbl">{chip.label}</span>
                  </div>
                ))}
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
              <h2 style={{ margin: '0 0 18px', fontSize: 'clamp(22px, 3vw, 32px)', fontWeight: 800, color: '#FFFFFF' }}>
                {t.estimator.title}
              </h2>

              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 14px',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(245, 162, 143, 0.32)',
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 700
                  }}
                >
                  <span className="lp-pulse-dot" style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ADE80', flexShrink: 0 }} />
                  <span style={{ color: '#E0D3DD', fontWeight: 600 }}>
                    {lang === 'hi' ? 'वर्तमान लोकेशन:' : 'Current Location:'}
                  </span>
                  <strong style={{ color: '#F5A28F' }}>{activeEstimatorCity}</strong>
                </div>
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
