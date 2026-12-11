const { createHmac, timingSafeEqual } = require('crypto');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const COOKIE = 'lineberty_admin';
const SESSION_MS = 8 * 60 * 60 * 1000;

function config() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const adminPassword = process.env.LINEBERTY_ADMIN_PASSWORD;
  if (!url || !serviceKey || !adminPassword) throw new HttpError(503, 'Service de gestion indisponible.');
  return { url, serviceKey, adminPassword };
}

function signature(payload, key) {
  return createHmac('sha256', key).update(payload).digest('base64url');
}

function cookieValue(req) {
  const raw = String(req.headers.cookie || '');
  const pair = raw.split(';').map(value => value.trim()).find(value => value.startsWith(COOKIE + '='));
  return pair ? decodeURIComponent(pair.slice(COOKIE.length + 1)) : '';
}

function validSession(req, serviceKey) {
  const token = cookieValue(req);
  const [payload, supplied, extra] = token.split('.');
  if (!payload || !supplied || extra) return false;
  const expected = signature(payload, serviceKey);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return session.role === 'admin' && Number.isFinite(session.exp) && session.exp > Date.now();
  } catch { return false; }
}

function setSessionCookie(res, serviceKey) {
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + SESSION_MS })).toString('base64url');
  const token = payload + '.' + signature(payload, serviceKey);
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${SESSION_MS / 1000}; HttpOnly; Secure; SameSite=Strict`);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);
}

function passwordMatches(provided, expected) {
  if (typeof provided !== 'string' || !provided || provided.length > 256) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function requireAdmin(req) {
  const ctx = config();
  if (!validSession(req, ctx.serviceKey)) throw new HttpError(401, 'Session admin expirée. Reconnecte-toi.');
  return ctx;
}

async function supabase(ctx, path, options = {}) {
  const response = await fetch(new URL(path, ctx.url), {
    ...options,
    headers: {
      apikey: ctx.serviceKey,
      Authorization: 'Bearer ' + ctx.serviceKey,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    signal: AbortSignal.timeout(10000),
  });
  const text = response.status === 204 ? '' : await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }
  if (!response.ok) {
    const message = data?.msg || data?.message || data?.hint || 'Opération Supabase refusée.';
    throw new HttpError(response.status >= 500 ? 503 : 400, message);
  }
  return data;
}

function respondError(res, error) {
  const status = error instanceof HttpError ? error.status : 503;
  const message = error instanceof HttpError ? error.message : 'Service temporairement indisponible.';
  return res.status(status).json({ error: message });
}

module.exports = { HttpError, config, passwordMatches, setSessionCookie, clearSessionCookie, requireAdmin, supabase, respondError };
