import { useEffect, useState } from 'react';

const DEFAULT_STRINGS = {
  en: {
    pwaTitle: 'Install eVijay App',
    pwaInstallBtn: 'Install',
    pwaInstalledMsg: 'eVijay App installed!',
    pwaIosGuide: 'Tap Share (⎙) at the bottom and choose "Add to Home Screen".',
    pwaBrowserGuide: 'Open browser menu (⋮) and tap "Install app" / "Add to Home Screen".'
  },
  hi: {
    pwaTitle: 'eVijay ऐप इंस्टॉल करें',
    pwaInstallBtn: 'इंस्टॉल',
    pwaInstalledMsg: 'eVijay ऐप सफलतापूर्वक इंस्टॉल हो गया!',
    pwaIosGuide: 'नीचे Share (⎙) दबाकर "Add to Home Screen" चुनें।',
    pwaBrowserGuide: 'ब्राउज़र मेन्यू (⋮) खोलें और "Install app" या "Add to Home screen" चुनें।'
  }
};

/**
 * Compact bottom-left floating PWA install popup for the Partner App.
 */
export default function PartnerInstallPopup({ isAuth = false, lang = 'en', strings = null, onInstalled = null }) {
  const [installPrompt, setInstallPrompt] = useState(() => (typeof window !== 'undefined' ? window.__evijayInstallPrompt : null));
  const [isInstalledApp, setIsInstalledApp] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone);
  });
  const [installDismissed, setInstallDismissed] = useState(false);
  const [installGuideText, setInstallGuideText] = useState('');

  useEffect(() => {
    const onPromptReady = () => setInstallPrompt(window.__evijayInstallPrompt || null);
    const onInstalledEvt = () => {
      setInstallPrompt(null);
      setIsInstalledApp(true);
    };
    const onBeforeInstall = (e) => {
      e.preventDefault();
      window.__evijayInstallPrompt = e;
      setInstallPrompt(e);
    };
    window.addEventListener('evijay-pwa-prompt-ready', onPromptReady);
    window.addEventListener('evijay-pwa-installed', onInstalledEvt);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('evijay-pwa-prompt-ready', onPromptReady);
      window.removeEventListener('evijay-pwa-installed', onInstalledEvt);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  if (isInstalledApp || installDismissed) return null;

  const copy = strings || DEFAULT_STRINGS[lang === 'hi' ? 'hi' : 'en'];

  async function handleInstallAppClick() {
    if (installPrompt && typeof installPrompt.prompt === 'function') {
      try {
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        window.__evijayInstallPrompt = null;
        setInstallPrompt(null);
        if (choice?.outcome === 'accepted') {
          setIsInstalledApp(true);
          if (onInstalled) onInstalled(copy.pwaInstalledMsg);
        }
        return;
      } catch {
        /* fallback to manual guide below */
      }
    }
    const isIos = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    setInstallGuideText(isIos ? copy.pwaIosGuide : copy.pwaBrowserGuide);
  }

  function handleDismiss() {
    setInstallDismissed(true);
    setInstallGuideText('');
  }

  return (
    <div className={`partner-pwa-float ${isAuth ? 'auth-bottom' : ''}`} role="dialog" aria-label={copy.pwaTitle}>
      <div className="partner-pwa-card">
        <div className="partner-pwa-row">
          <div className="partner-pwa-info">
            <img src="/images/evijay-logo.jpg" alt="eVijay App" className="partner-pwa-logo" />
            <div className="partner-pwa-title">{copy.pwaTitle}</div>
          </div>
          <div className="partner-pwa-actions">
            <button type="button" className="btn btn-sm partner-pwa-btn" onClick={handleInstallAppClick}>
              📲 {copy.pwaInstallBtn}
            </button>
            <button type="button" aria-label="Close" className="partner-pwa-close" onClick={handleDismiss}>
              ✕
            </button>
          </div>
        </div>
        {installGuideText && <div className="partner-pwa-guide">{installGuideText}</div>}
      </div>
    </div>
  );
}
