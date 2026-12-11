const { createHmac, timingSafeEqual } = require('crypto');

const COOKIE = 'lineberty_user';
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

function sign(payload, key) {
  return createHmac('sha256', key).update(payload).digest('base64url');
}

function readCookie(req) {
  const pair = String(req.headers.cookie || '').split(';').map(value => value.trim()).find(value => value.startsWith(COOKIE + '='));
  if (!pair) return '';
  try { return decodeURIComponent(pair.slice(COOKIE.length + 1)); } catch { return ''; }
}

function readProfileSession(req, key) {
  const [payload, supplied, extra] = readCookie(req).split('.');
  if (!payload || !supplied || extra) return null;
  const expected = sign(payload, key);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (session.role !== 'user' || !/^[0-9a-f-]{36}$/i.test(session.uid) || !Number.isFinite(session.exp) || session.exp <= Date.now()) return null;
    return session;
  } catch { return null; }
}

function setProfileCookie(res, key, userId) {
  const payload = Buffer.from(JSON.stringify({ role: 'user', uid: userId, exp: Date.now() + SESSION_MS })).toString('base64url');
  const token = payload + '.' + sign(payload, key);
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${SESSION_MS / 1000}; HttpOnly; Secure; SameSite=Lax`);
}

function clearProfileCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
}

module.exports = { readProfileSession, setProfileCookie, clearProfileCookie };

