const API_BASE = '/api';
const TOKEN_KEY = 'treasury_auth_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setAuthToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    ...options
  });
  const text = await res.text();
  let data = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        res.ok
          ? 'Invalid JSON response from server.'
          : `Server error (${res.status}). Make sure the backend server is running.`
      );
    }
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login')) {
      clearAuthToken();
      window.dispatchEvent(new Event('treasury:unauthorized'));
    }
    throw new Error(
      data.error ||
        (res.status === 500
          ? 'Backend API (port 3001) is unreachable. Run "npm run dev" from the root folder.'
          : `Request failed (${res.status})`)
    );
  }
  return data;
}

export const api = {
  getAuthStatus: () => request('/auth/status'),
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  setupAdmin: (payload) =>
    request('/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getMe: () => request('/auth/me'),
  getSummary: (period = 'today') => request(`/summary?period=${encodeURIComponent(period)}`),
  getEntries: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.type && params.type !== 'ALL') qs.set('type', params.type);
    if (params.category && params.category !== 'ALL') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.offset) qs.set('offset', String(params.offset));
    const query = qs.toString();
    return request(`/entries${query ? `?${query}` : ''}`);
  },
  createEntry: (payload) =>
    request('/entries', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  deleteEntry: (id, period = 'today') =>
    request(`/entries/${id}?period=${encodeURIComponent(period)}`, {
      method: 'DELETE'
    }),
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', {
      method: 'PUT',
      body: JSON.stringify(payload)
    })
};

export function formatPHP(value, { showSign = false } = {}) {
  const num = Number(value || 0);
  const abs = Math.abs(num).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (showSign) {
    if (num > 0) return `+₱${abs}`;
    if (num < 0) return `-₱${abs}`;
  }
  return num < 0 ? `-₱${abs}` : `₱${abs}`;
}

export function formatDateTime(isoString) {
  const d = new Date(isoString);
  return {
    date: d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }),
    time: d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })
  };
}

export function suggestFee(amount, feeTiers = []) {
  const amt = Number(amount);
  if (!Number.isFinite(amt) || amt <= 0) return 0;
  const match = feeTiers.find((t) => amt >= Number(t.min) && amt <= Number(t.max));
  if (match) return Number(match.fee);
  // Fallback: 2% rounded to nearest 10 for amounts above highest tier
  if (amt > 10000) {
    return Math.ceil((amt * 0.02) / 10) * 10;
  }
  return 0;
}
