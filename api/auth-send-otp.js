const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { getPool } = require('./_db');
const { ALLOWED_EMAIL, sha256 } = require('./_auth');

async function sendOtpEmail(toEmail, otp) {
  const subject = `${otp} is your Diziweb.pro Admin Login OTP`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:28px;border:1px solid #e2e8f0;border-radius:16px;background:#f8fbff;">
      <h2 style="margin:0 0 8px;color:#0a162e;">Diziweb<span style="color:#2563eb;">.pro</span> Admin Login</h2>
      <p style="color:#475569;font-size:14px;line-height:1.6;">Use this one-time verification code to sign in to your Admin Panel. It expires in <strong>10 minutes</strong>.</p>
      <div style="margin:20px 0;padding:18px;border-radius:12px;background:#0a162e;color:#38bdf8;font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;">${otp}</div>
      <p style="color:#64748b;font-size:12px;margin:0;">If you did not request this code, you can safely ignore this email.</p>
    </div>
  `;

  // Option A: Gmail / Custom SMTP (Nodemailer)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const smtpUser = String(process.env.SMTP_USER).trim();
    const smtpPass = String(process.env.SMTP_PASS).replace(/\s+/g, '');
    const transportConfig = process.env.SMTP_HOST
      ? {
          host: process.env.SMTP_HOST.trim(),
          port: Number(process.env.SMTP_PORT || 465),
          secure: String(process.env.SMTP_PORT || '465') === '465',
          auth: { user: smtpUser, pass: smtpPass }
        }
      : {
          service: 'gmail',
          auth: { user: smtpUser, pass: smtpPass }
        };
    const transporter = nodemailer.createTransport(transportConfig);
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `Diziweb.pro <${smtpUser}>`,
      to: toEmail,
      subject,
      html
    });
    return 'smtp';
  }

  // Option B: Resend HTTP API
  if (process.env.RESEND_API_KEY) {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'Diziweb.pro <onboarding@resend.dev>',
        to: [toEmail],
        subject,
        html
      })
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error('Resend email failed: ' + errText);
    }
    return 'resend';
  }

  throw new Error('EMAIL_NOT_CONFIGURED');
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const email = String(b.email || '').trim().toLowerCase();

    if (!email || email !== ALLOWED_EMAIL) {
      return res.status(403).json({
        error: `Access restricted. Only the authorized admin email (${ALLOWED_EMAIL}) can request an OTP.`
      });
    }

    const db = getPool();

    // Ensure OTP tables exist even if schema wasn't manually re-run
    await db.query(`
      CREATE TABLE IF NOT EXISTS admin_otps (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        used BOOLEAN NOT NULL DEFAULT FALSE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS admin_sessions (
        token_hash TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Rate-limit: 1 OTP per 45 seconds
    const recent = await db.query(
      `SELECT id FROM admin_otps WHERE email = $1 AND created_at > NOW() - INTERVAL '45 seconds' LIMIT 1`,
      [email]
    );
    if (recent.rows.length > 0) {
      return res.status(429).json({
        error: 'Please wait 45 seconds before requesting another OTP.'
      });
    }

    // Generate cryptographically secure 6-digit OTP
    const otp = String(crypto.randomInt(100000, 1000000));
    const codeHash = sha256(`${email}:${otp}`);

    // Send email BEFORE telling user OTP was sent
    const provider = await sendOtpEmail(email, otp);

    // Store hashed OTP in Neon PostgreSQL (valid 10 minutes)
    await db.query(
      `INSERT INTO admin_otps (email, code_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '10 minutes')`,
      [email, codeHash]
    );

    return res.status(200).json({
      sent: true,
      email,
      provider,
      expiresInSeconds: 600,
      message: `6-digit OTP sent to ${email}. Valid for 10 minutes.`
    });
  } catch (err) {
    if (err.message === 'EMAIL_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Email provider is not configured on Vercel yet. Add SMTP_USER + SMTP_PASS (Gmail App Password) or RESEND_API_KEY in Vercel Environment Variables.'
      });
    }
    if (err.message && err.message.includes('DATABASE_URL')) {
      return res.status(503).json({
        error: 'DATABASE_URL is not configured in Vercel Environment Variables yet.'
      });
    }
    console.error('auth-send-otp error:', err.message);
    if (err.code === 'EAUTH' || (err.message && err.message.includes('535'))) {
      return res.status(502).json({
        error: 'Gmail login failed (535). Use a 16-char Google App Password for SMTP_USER in Vercel (not your regular Gmail password), then Redeploy.'
      });
    }
    return res.status(500).json({ error: 'Could not send OTP right now. Check Vercel logs and SMTP/Resend settings.' });
  }
};
