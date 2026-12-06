import { getToken, setToken, clearToken } from './auth.js';
import { API_BASE } from './config.js';

function authHeaders(extra = {}) {
  const token = getToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

// Session is gone: drop the token and bounce back to the login screen.
function handleAuthFailure() {
  clearToken();
  location.reload();
}

async function readResponse(response) {
  if (response.status === 401) {
    handleAuthFailure();
    throw new Error('Sesión expirada');
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (data.token) setToken(data.token); // sliding 30-minute session
  return data;
}

export async function getRooms() {
  try {
    const response = await fetch(`${API_BASE}/?action=getRooms`, { headers: authHeaders() });
    return await readResponse(response);
  } catch (err) {
    console.error('getRooms error:', err);
    return { ok: false, error: String(err.message || err) };
  }
}

export async function saveRoom(room) {
  try {
    if (!room || !room.id) throw new Error('A valid room record is required');
    const response = await fetch(`${API_BASE}/?action=saveRoom`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ room })
    });
    return await readResponse(response);
  } catch (err) {
    console.error('saveRoom error:', err);
    return { ok: false, error: String(err.message || err) };
  }
}

export async function saveRooms(rooms) {
  try {
    if (!Array.isArray(rooms) || !rooms.length) throw new Error('No rooms to save');
    const response = await fetch(`${API_BASE}/?action=saveRooms`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ rooms })
    });
    return await readResponse(response);
  } catch (err) {
    console.error('saveRooms error:', err);
    return { ok: false, error: String(err.message || err) };
  }
}
