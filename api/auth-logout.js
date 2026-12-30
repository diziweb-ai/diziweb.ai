const { getPool } = require('./_db');
const { sha256, getSessionToken, clearSessionCookie } = require('./_auth');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  try {
    const token = getSessionToken(req);
    if (token) {
      const db = getPool();
      await db.query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(token)]);
    }
  } catch (err) {
    console.error('auth-logout error:', err.message);
  }
  clearSessionCookie(res);
  return res.status(200).json({ authenticated: false });
};
