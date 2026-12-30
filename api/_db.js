const { Pool } = require('pg');

let pool;
let tablesReady = false;

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 15000,
      statement_timeout: 8000
    });
  }
  return pool;
}

async function ensureCoreTables(db) {
  if (tablesReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      brand_name TEXT NOT NULL DEFAULT 'Diziweb.pro',
      email TEXT NOT NULL DEFAULT 'diziweb.ai@gmail.com',
      phone TEXT NOT NULL DEFAULT '+91 94669 03690',
      whatsapp TEXT NOT NULL DEFAULT '919466903690',
      handle TEXT NOT NULL DEFAULT '@diziweb.pro',
      location TEXT NOT NULL DEFAULT 'India · Remote Worldwide',
      announcement_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      announcement_text TEXT NOT NULL DEFAULT 'Book a Free Website, SaaS or AI Consultation — Get Your Custom Roadmap in 24 Hours!',
      announcement_link TEXT NOT NULL DEFAULT 'contact.html',
      admin_email TEXT NOT NULL DEFAULT 'diziweb.pro@gmail.com',
      admin_password TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT DEFAULT '',
      service TEXT NOT NULL DEFAULT 'General Inquiry',
      budget TEXT DEFAULT 'Not specified',
      source TEXT DEFAULT 'Contact Form',
      status TEXT NOT NULL DEFAULT 'New',
      message TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS cms_collections (
      collection_key TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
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
    INSERT INTO site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
  `);
  tablesReady = true;
}

module.exports = { getPool, ensureCoreTables };
