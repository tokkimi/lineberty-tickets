class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Public Supabase Auth project already used by the admin sign-in form.
const ADMIN_AUTH_URL = 'https://gzqtyostdacrfmhkapje.supabase.co';
const ADMIN_AUTH_KEY = 'sb_publishable_aRldqb5xj4jf3p7uhI6NIg_y5LOzsiX';

function config() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !serviceKey) throw new HttpError(503, 'Service de gestion indisponible.');
  return { url, serviceKey };
}

async function requireAdmin(req) {
  const ctx = config();
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) throw new HttpError(401, 'Connecte-toi avec un compte administrateur.');
  const response = await fetch(new URL('/auth/v1/user', ADMIN_AUTH_URL), {
    headers: { apikey: ADMIN_AUTH_KEY, Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new HttpError(401, 'Session expirée. Reconnecte-toi.');
  const user = await response.json();
  if (user.app_metadata?.catalog_role !== 'admin') throw new HttpError(403, 'Droits administrateur requis.');
  return { ...ctx, token, user };
}

async function supabase(ctx, path, options = {}) {
  const key = ctx.serviceKey;
  const response = await fetch(new URL(path, ctx.url), {
    ...options,
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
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
  return res.status(status).json({ error: status === 503 && !(error instanceof HttpError) ? 'Service temporairement indisponible.' : error.message });
}

module.exports = { HttpError, requireAdmin, supabase, respondError };
