import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../lib/api';
import { APP_ENV } from '../lib/env';

let googleGsiPromise = null;

function isGoogleClientIdConfigured(clientId) {
  const val = String(clientId || '').trim();
  if (!val) return false;
  if (val.startsWith('your-google-')) return false;
  return true;
}

function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'));
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (googleGsiPromise) return googleGsiPromise;

  googleGsiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-evijay-google-gsi="1"]');
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
        return;
      }
      existing.addEventListener('load', () => resolve(window.google?.accounts?.id), { once: true });
      existing.addEventListener('error', () => {
        googleGsiPromise = null;
        existing.remove();
        reject(new Error('Failed to load Google Sign-In script'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.evijayGoogleGsi = '1';
    script.onload = () => {
      if (window.google?.accounts?.id) {
        resolve(window.google.accounts.id);
      } else {
        googleGsiPromise = null;
        reject(new Error('Google Identity Services failed to initialize'));
      }
    };
    script.onerror = () => {
      googleGsiPromise = null;
      reject(new Error('Could not load Google Sign-In SDK'));
    };
    document.head.appendChild(script);
  });

  return googleGsiPromise;
}

export default function GoogleSignInButton({
  portal,
  extraBody = null,
  onSuccess,
  onError,
  dividerText = 'or',
  buttonLabel = 'Continue with Google',
  loadingLabel = 'Signing in with Google...',
  locale = 'en'
}) {
  const clientId = APP_ENV.googleClientId;
  const configured = isGoogleClientIdConfigured(clientId);

  const wrapperRef = useRef(null);
  const gsiContainerRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const portalRef = useRef(portal);
  const extraBodyRef = useRef(extraBody);

  const [gsiReady, setGsiReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { onSuccessRef.current = onSuccess; }, [onSuccess]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);
  useEffect(() => { portalRef.current = portal; }, [portal]);
  useEffect(() => { extraBodyRef.current = extraBody; }, [extraBody]);

  useEffect(() => {
    if (!configured) {
      return undefined;
    }

    let cancelled = false;
    let observer = null;
    loadGoogleIdentityScript()
      .then((gsi) => {
        if (cancelled || !gsi || !gsiContainerRef.current) return;

        gsi.initialize({
          client_id: clientId,
          callback: async (response) => {
            const credential = response?.credential;
            if (!credential) {
              onErrorRef.current?.('Google Sign-In did not return a credential token.');
              return;
            }
            setSubmitting(true);
            onErrorRef.current?.('');
            try {
              const res = await apiRequest(null, '/api/auth/google', {
                method: 'POST',
                body: { portal: portalRef.current, id_token: credential, ...(extraBodyRef.current || {}) },
                skipAuth: true
              });
              onSuccessRef.current?.(res);
            } catch (err) {
              onErrorRef.current?.(err?.message || 'Google Sign-In failed');
            } finally {
              if (!cancelled) setSubmitting(false);
            }
          },
          ux_mode: 'popup'
        });

        let lastWidth = 0;
        const renderGsiButton = () => {
          const targetEl = gsiContainerRef.current;
          const wrapEl = wrapperRef.current;
          if (!targetEl || !wrapEl) return;
          const measured = Math.floor(wrapEl.getBoundingClientRect().width || wrapEl.clientWidth || 260);
          if (measured <= 0) return;
          const btnWidth = Math.max(200, Math.min(400, measured));
          if (btnWidth === lastWidth && targetEl.childElementCount > 0) return;
          lastWidth = btnWidth;
          targetEl.innerHTML = '';
          gsi.renderButton(targetEl, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: 'continue_with',
            shape: 'rectangular',
            logo_alignment: 'center',
            width: btnWidth,
            locale
          });
        };

        requestAnimationFrame(() => {
          if (cancelled) return;
          renderGsiButton();
          setGsiReady(true);
          if (typeof ResizeObserver !== 'undefined' && wrapperRef.current) {
            observer = new ResizeObserver(() => {
              if (!cancelled) renderGsiButton();
            });
            observer.observe(wrapperRef.current);
          }
        });
      })
      .catch(() => {
        if (!cancelled) setGsiReady(false);
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [clientId, configured, portal, locale]);

  const showGsiButton = configured && gsiReady;

  function handleFallbackClick() {
    if (!configured) {
      onError?.('Google Sign-In is not configured yet. Please set VITE_GOOGLE_CLIENT_ID in Frontend/.env and GOOGLE_CLIENT_ID in Backend/.env.');
      return;
    }
    onError?.('Google Sign-In could not load. Please check your internet connection and disable script blockers.');
  }

  return (
    <div ref={wrapperRef} style={{ marginTop: 12, width: '100%', maxWidth: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{ flex: 1, height: 1, background: 'var(--border, #e2e8f0)' }} />
        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-muted, #64748b)', fontWeight: 600, textTransform: 'uppercase' }}>
          {dividerText}
        </span>
        <div style={{ flex: 1, height: 1, background: 'var(--border, #e2e8f0)' }} />
      </div>

      {submitting && (
        <div style={{ textAlign: 'center', fontSize: 'var(--fs-xs)', color: 'var(--text-muted, #64748b)', marginBottom: 8, fontWeight: 600 }}>
          {loadingLabel}
        </div>
      )}

      <div
        ref={gsiContainerRef}
        style={{
          display: showGsiButton ? 'flex' : 'none',
          justifyContent: 'center',
          width: '100%',
          maxWidth: '100%',
          overflow: 'hidden',
          borderRadius: 8,
          minHeight: 42,
          pointerEvents: submitting ? 'none' : 'auto',
          opacity: submitting ? 0.6 : 1
        }}
      />

      {!showGsiButton && (
        <button
          type="button"
          onClick={handleFallbackClick}
          disabled={submitting}
          className="btn"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            padding: '10px 14px',
            background: '#ffffff',
            color: '#1f2937',
            border: '1px solid #cbd5e1',
            borderRadius: 8,
            fontWeight: 600,
            fontSize: 'var(--fs-sm)'
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          <span>{buttonLabel}</span>
        </button>
      )}
    </div>
  );
}
