import { API_BASE } from './config.js';

const TOKEN_KEY = 'atlas_auth_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// A token is present and not past its own `exp`. The Worker is still the
// source of truth; this only avoids showing the app when we already know
// the session is dead.
export function isAuthenticated() {
  const token = getToken();
  if (!token) return false;
  try {
    let b64 = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const payload = JSON.parse(atob(b64));
    return !!payload.exp && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export async function login(username, password) {
  if (!API_BASE) throw new Error('VITE_API_BASE no está configurado');
  const response = await fetch(`${API_BASE}/?action=login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok || !data.token) {
    throw new Error(data.error || 'No se pudo iniciar sesión');
  }
  setToken(data.token);
  return data.token;
}

export function logout() {
  clearToken();
  location.reload();
}
