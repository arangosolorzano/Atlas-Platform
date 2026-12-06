// Standalone Cloudflare Worker - Atlas Space Inventory API
// Authenticates to Google Sheets via a Service Account (JWT/OAuth2).
// Configuration (wrangler vars / secrets): SPREADSHEET_ID, SHEET_NAME,
// GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, APP_USERNAME, APP_PASSWORD, AUTH_SECRET.

import { HEADERS, rowToRecord, recordToRow, columnLetter } from '../shared/schema.js';

const LAST_COL = columnLetter(HEADERS.length);

// Session lifetime, in seconds. The token is re-issued on every authenticated
// request, so this behaves as a 30-minute inactivity timeout.
const SESSION_TTL = 30 * 60;

export default {
  async fetch(request, env) {
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };

    if (request.method === 'OPTIONS') return new Response(null, { headers });

    const url = new URL(request.url);
    const action = url.searchParams.get('action');

    try {
      if (action === 'login') {
        const body = await request.json().catch(() => ({}));
        const okUser = safeEqual(String(body.username || ''), env.APP_USERNAME || '\0');
        const okPass = safeEqual(String(body.password || ''), env.APP_PASSWORD || '\0');
        if (!okUser || !okPass) throw new AuthError('Usuario o contraseña incorrectos');
        const token = await signToken(env, env.APP_USERNAME);
        return new Response(JSON.stringify({ ok: true, token }), { headers });
      }

      const username = await verifyToken(request, env);
      const freshToken = await signToken(env, username);
      const token = await getAccessToken(env);
      const sheet = sheetConfig(env);

      let response;
      switch (action) {
        case 'getRooms':
          response = await getRooms(sheet, token);
          break;
        case 'saveRoom': {
          const body = await request.json();
          response = await saveRoom(sheet, token, body.room);
          break;
        }
        case 'saveRooms': {
          const body = await request.json();
          response = await saveRooms(sheet, token, body.rooms);
          break;
        }
        default:
          response = { ok: false, error: 'Unknown action' };
      }

      response.token = freshToken;
      return new Response(JSON.stringify(response), { headers });
    } catch (err) {
      const status = err instanceof AuthError ? 401 : 500;
      return new Response(JSON.stringify({ ok: false, error: err.message }), { status, headers });
    }
  }
};

// --- Authentication ---------------------------------------------------------

class AuthError extends Error {}

const authEnc = new TextEncoder();

function safeEqual(a, b) {
  const ab = authEnc.encode(a);
  const bb = authEnc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

function b64urlBytes(bytes) {
  let str = '';
  bytes.forEach(b => str += String.fromCharCode(b));
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}

async function hmacKey(secret) {
  if (!secret) throw new Error('Missing AUTH_SECRET');
  return crypto.subtle.importKey('raw', authEnc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function signToken(env, username) {
  const payload = { u: username, exp: Math.floor(Date.now() / 1000) + SESSION_TTL };
  const payloadB64 = b64urlBytes(authEnc.encode(JSON.stringify(payload)));
  const key = await hmacKey(env.AUTH_SECRET);
  const sig = await crypto.subtle.sign('HMAC', key, authEnc.encode(payloadB64));
  return `${payloadB64}.${b64urlBytes(new Uint8Array(sig))}`;
}

async function verifyToken(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) throw new AuthError('No autenticado');

  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) throw new AuthError('Token inválido');

  const key = await hmacKey(env.AUTH_SECRET);
  let valid = false;
  try {
    valid = await crypto.subtle.verify('HMAC', key, b64urlToBytes(sigB64), authEnc.encode(payloadB64));
  } catch {
    throw new AuthError('Token inválido');
  }
  if (!valid) throw new AuthError('Token inválido');

  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(payloadB64)));
  } catch {
    throw new AuthError('Token inválido');
  }
  if (!payload.exp || payload.exp * 1000 < Date.now()) throw new AuthError('Sesión expirada');
  return payload.u;
}

async function getAccessToken(env) {
  const clientEmail = env.GOOGLE_CLIENT_EMAIL;
  const privateKeyRaw = env.GOOGLE_PRIVATE_KEY;
  if (!clientEmail || !privateKeyRaw) throw new Error('Missing service account credentials');

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claims = {
    iss: clientEmail,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };

  const enc = new TextEncoder();
  const b64url = str => btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64urlBuf = buf => {
    let str = '';
    new Uint8Array(buf).forEach(b => str += String.fromCharCode(b));
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;

  const pem = privateKeyRaw.replace(/\\n/g, '\n');
  const pemBody = pem.replace(/-----BEGIN PRIVATE KEY-----/, '').replace(/-----END PRIVATE KEY-----/, '').replace(/\s/g, '');
  const binaryDer = Uint8Array.from(atob(pemBody), c => c.charCodeAt(0));

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    binaryDer.buffer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cryptoKey, enc.encode(unsigned));
  const jwt = `${unsigned}.${b64urlBuf(signature)}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${jwt}`
  });

  if (!res.ok) throw new Error(`Token exchange failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}

function sheetConfig(env) {
  if (!env.SPREADSHEET_ID) throw new Error('Missing SPREADSHEET_ID');
  return { id: env.SPREADSHEET_ID, name: env.SHEET_NAME || 'App Data' };
}

async function sheetsFetch(sheet, token, path, options = {}) {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheet.id}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  if (!res.ok) throw new Error(`Sheets API ${res.status}: ${await res.text()}`);
  return res.json();
}

const valuesPath = range => `/values/${encodeURIComponent(range)}`;

// Row 1 holds the column headers, data rows start at row 2. Reads match
// columns by header name; writes always use the HEADERS layout from the schema.

function headersMatch(row) {
  return !!row && HEADERS.every((h, i) => row[i] === h);
}

async function readAll(sheet, token) {
  const data = await sheetsFetch(sheet, token, valuesPath(`${sheet.name}!A:${LAST_COL}`));
  return data.values || [];
}

async function getRooms(sheet, token) {
  const rows = await readAll(sheet, token);
  if (!rows.length || rows[0][0] !== HEADERS[0]) return { ok: true, rooms: [] };
  const rooms = rows.slice(1).filter(r => r[0]).map(r => rowToRecord(rows[0], r));
  return { ok: true, rooms };
}

async function saveRoom(sheet, token, room) {
  if (!room?.id) throw new Error('Invalid room');
  const rows = await readAll(sheet, token);
  if (rows.length && rows[0].some(Boolean) && !headersMatch(rows[0])) {
    throw new Error(`Sheet "${sheet.name}" has a different column layout. Use an empty tab or restore a backup (Settings) to rewrite it.`);
  }
  if (!headersMatch(rows[0])) {
    await sheetsFetch(sheet, token, `${valuesPath(`${sheet.name}!A1:${LAST_COL}1`)}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      body: JSON.stringify({ values: [HEADERS] })
    });
  }

  const dataRows = rows.slice(1);
  const idx = dataRows.findIndex(r => String(r[0] || '') === String(room.id));
  const rowNumber = (idx >= 0 ? idx : dataRows.length) + 2;
  await sheetsFetch(sheet, token, `${valuesPath(`${sheet.name}!A${rowNumber}:${LAST_COL}${rowNumber}`)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    body: JSON.stringify({ values: [recordToRow(room)] })
  });

  return { ok: true, room };
}

// Rewrites the whole tab with the given records (used by backup restore).
async function saveRooms(sheet, token, rooms) {
  if (!Array.isArray(rooms) || !rooms.length) throw new Error('No rooms provided');
  await sheetsFetch(sheet, token, `${valuesPath(`${sheet.name}!A:${LAST_COL}`)}:clear`, { method: 'POST' });
  const body = [HEADERS, ...rooms.map(recordToRow)];
  await sheetsFetch(sheet, token, `${valuesPath(`${sheet.name}!A1:${LAST_COL}${body.length}`)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    body: JSON.stringify({ values: body })
  });
  return { ok: true, count: rooms.length };
}
