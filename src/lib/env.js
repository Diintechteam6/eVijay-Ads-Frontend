export const APP_ENV = {
  appName: (import.meta.env.VITE_APP_NAME || 'eVijay Ads').trim(),
  appTagline: (import.meta.env.VITE_APP_TAGLINE || 'Every Ride, A Moving Advertisement.').trim(),
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, ''),
  supportPhone: (import.meta.env.VITE_DEFAULT_SUPPORT_PHONE || '+91-9876543210').trim(),
  googleClientId: (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim(),
  googleMapsApiKey: (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim()
};
