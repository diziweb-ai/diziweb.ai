const crypto = require('crypto');
const { getPool } = require('./_db');
const { ALLOWED_EMAIL, sha256, setSessionCookie } = require('./_auth');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const email = String(b.email || '').trim().toLowerCase();
    const otp = String(b.otp || '').replace(/\D/g, '');

    if (!email || email !== ALLOWED_EMAIL) {
      return res.status(403).json({ error: 'Unauthorized email address.' });
    }
    if (otp.length !== 6) {
      return res.status(400).json({ error: 'Please enter the exact 6-digit OTP.' });
    }

    const db = getPool();
    const latest = await db.query(
      `SELECT id, code_hash, attempts, used, expires_at
       FROM admin_otps
       WHERE email = $1 AND used = FALSE
       ORDER BY created_at DESC
       LIMIT 1`,
      [email]
    );

    if (latest.rows.length === 0) {
      return res.status(401).json({ error: 'No active OTP found. Please request a new OTP.' });
    }

    const row = latest.rows[0];
    if (new Date(row.expires_at).getTime() < Date.now()) {
      await db.query('UPDATE admin_otps SET used = TRUE WHERE id = $1', [row.id]);
      return res.status(401).json({ error: 'This OTP has expired. Please request a new OTP.' });
    }
    if (row.attempts >= 5) {
      await db.query('UPDATE admin_otps SET used = TRUE WHERE id = $1', [row.id]);
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
    }

    const expectedHash = sha256(`${email}:${otp}`);
    const ok = crypto.timingSafeEqual(
      Buffer.from(row.code_hash, 'hex'),
      Buffer.from(expectedHash, 'hex')
    );

    if (!ok) {
      await db.query('UPDATE admin_otps SET attempts = attempts + 1 WHERE id = $1', [row.id]);
      return res.status(401).json({ error: 'Invalid OTP code. Please check your inbox and try again.' });
    }

    // Mark OTP as used (single-use)
    await db.query('UPDATE admin_otps SET used = TRUE WHERE id = $1', [row.id]);

    // Create 7-day persistent session stored hashed in Neon PostgreSQL
    const sessionToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(sessionToken);
    const maxAgeSec = 7 * 24 * 60 * 60;

    await db.query(
      `INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [tokenHash, email]
    );

    setSessionCookie(res, sessionToken, maxAgeSec);
    return res.status(200).json({
      authenticated: true,
      email,
      token: sessionToken
    });
  } catch (err) {
    console.error('auth-verify-otp error:', err.message);
    return res.status(500).json({ error: 'Verification failed. Check Neon DATABASE_URL configuration.' });
  }
};
