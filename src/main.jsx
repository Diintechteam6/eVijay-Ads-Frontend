import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { initTheme } from './lib/theme';
import App from './App.jsx';

initTheme();

window.__evijayInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__evijayInstallPrompt = e;
  window.dispatchEvent(new Event('evijay-pwa-prompt-ready'));
});

window.addEventListener('appinstalled', () => {
  window.__evijayInstallPrompt = null;
  window.dispatchEvent(new Event('evijay-pwa-installed'));
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
