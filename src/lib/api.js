import { APP_ENV } from './env';

const STORAGE_KEYS = {
  SUPER_ADMIN: 'evijay_superadmin_session',
  ADMIN: 'evijay_admin_session',
  CLIENT: 'evijay_client_session',
  PARTNER: 'evijay_partner_session'
};

function resolveStorageKey(portal) {
  if (
    portal === 'ADMIN' &&
    typeof window !== 'undefined' &&
    window.location.pathname.toLowerCase().startsWith('/superadmin')
  ) {
    return STORAGE_KEYS.SUPER_ADMIN;
  }
  return STORAGE_KEYS[portal];
}

export const API_BASE_URL = APP_ENV.apiBaseUrl;

export function apiUrl(path) {
  if (!path || path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getStoredSession(portal) {
  try {
    const key = resolveStorageKey(portal);
    const raw = key ? localStorage.getItem(key) : null;
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(portal, session) {
  const key = resolveStorageKey(portal);
  if (!key) return;
  if (!session) {
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(key, JSON.stringify(session));
}

export function clearStoredSession(portal) {
  const key = resolveStorageKey(portal);
  if (key) localStorage.removeItem(key);
}

export async function apiRequest(portal, path, { method = 'GET', body = null, skipAuth = false } = {}) {
  const session = portal ? getStoredSession(portal) : null;
  const headers = { 'Content-Type': 'application/json' };
  if (!skipAuth && session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }

  const targetUrl = apiUrl(path);
  let res = await fetch(targetUrl, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined
  });

  // Auto-refresh on 401 if refresh_token exists
  if (res.status === 401 && !skipAuth && session?.refresh_token) {
    const refreshRes = await fetch(apiUrl('/api/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });

    if (refreshRes.ok) {
      const refData = await refreshRes.json();
      const updated = { ...session, access_token: refData.access_token };
      saveStoredSession(portal, updated);
      headers.Authorization = `Bearer ${refData.access_token}`;
      res = await fetch(targetUrl, {
        method,
        headers,
        body: body !== null ? JSON.stringify(body) : undefined
      });
    } else {
      clearStoredSession(portal);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.details = data.details;
      throw err;
    }
    return data;
  }

  const text = await res.text();
  if (!res.ok) {
    throw new Error(text || `Request failed (${res.status})`);
  }
  return text;
}

export function formatCurrency(num) {
  const val = Number(num || 0);
  return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const normalized = iso.includes('T') || iso.endsWith('Z') ? iso : `${iso.replace(' ', 'T')}Z`;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatRelativeTime(iso) {
  if (!iso) return 'Never active (GPS Unavailable)';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} day${diffDay > 1 ? 's' : ''} ago`;
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function compressImageToDataUrl(file, { maxSize = 720, quality = 0.82 } = {}) {
  const raw = await fileToDataUrl(file);
  if (!raw || typeof raw !== 'string' || !raw.startsWith('data:image/') || raw.startsWith('data:image/svg+xml')) {
    return raw;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (!width || !height) {
          resolve(raw);
          return;
        }
        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed && compressed.startsWith('data:image/') ? compressed : raw);
      } catch {
        resolve(raw);
      }
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}
