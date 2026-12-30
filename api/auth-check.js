const { getPool } = require('./_db');
const { sha256, getSessionToken } = require('./_auth');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const token = getSessionToken(req);
    if (!token) {
      return res.status(200).json({ authenticated: false });
    }
    const db = getPool();
    const { rows } = await db.query(
      `SELECT email, expires_at FROM admin_sessions WHERE token_hash = $1 AND expires_at > NOW() LIMIT 1`,
      [sha256(token)]
    );
    if (rows.length === 0) {
      return res.status(200).json({ authenticated: false });
    }
    return res.status(200).json({
      authenticated: true,
      email: rows[0].email,
      expiresAt: rows[0].expires_at
    });
  } catch (err) {
    console.error('auth-check error:', err.message);
    return res.status(503).json({ authenticated: false, error: 'Database unavailable' });
  }
};
