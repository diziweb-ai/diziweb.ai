const crypto = require('crypto');

const ALLOWED_EMAIL = (process.env.ADMIN_ALLOWED_EMAIL || 'diziweb.pro@gmail.com').trim().toLowerCase();
const COOKIE_NAME = 'diziweb_admin_session';

function sha256(val) {
  return crypto.createHash('sha256').update(String(val)).digest('hex');
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      out[k] = v;
    }
  });
  return out;
}

function getSessionToken(req) {
  const cookies = parseCookies(req.headers && req.headers.cookie);
  if (cookies[COOKIE_NAME]) return cookies[COOKIE_NAME];
  const auth = (req.headers && req.headers.authorization) || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function setSessionCookie(res, token, maxAgeSec) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
  );
}

async function isAdminAuthenticated(req, db) {
  const token = getSessionToken(req);
  if (!token) return false;
  const { rows } = await db.query(
    `SELECT 1 FROM admin_sessions WHERE token_hash = $1 AND expires_at > NOW() LIMIT 1`,
    [sha256(token)]
  );
  return rows.length > 0;
}

module.exports = {
  ALLOWED_EMAIL,
  COOKIE_NAME,
  sha256,
  getSessionToken,
  setSessionCookie,
  clearSessionCookie,
  isAdminAuthenticated
};
