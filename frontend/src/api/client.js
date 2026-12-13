const CONFIGURED_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const HAS_API_BASE = CONFIGURED_BASE_URL === '/api' || CONFIGURED_BASE_URL.endsWith('/api');
const API_BASE_URL = HAS_API_BASE ? CONFIGURED_BASE_URL : `${CONFIGURED_BASE_URL}/api`;
const TOKEN_KEY = 'gmu.auth.token';

function resolveUrl(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const endpointPath = normalizedPath.replace(/^\/api(?=\/|$)/, '');
  return `${API_BASE_URL}${endpointPath}`;
}

export function getToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(resolveUrl(path), { ...options, headers });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    throw new Error(payload?.message || `Request failed with status ${response.status}`);
  }

  return payload?.data ?? null;
}

export const api = {
  get: (path, params) => {
    const query = params
      ? `?${new URLSearchParams(
          Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
        ).toString()}`
      : '';
    return request(`${path}${query}`);
  },
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: (path) => request(path, { method: 'DELETE' }),
};
