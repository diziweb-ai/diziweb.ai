const { getPool, ensureCoreTables } = require('./_db');
const { isAdminAuthenticated } = require('./_auth');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  try {
    const db = getPool();
    await ensureCoreTables(db);

    if (req.method === 'GET') {
      const authed = await isAdminAuthenticated(req, db);
      const [settingsRes, colRes, leadsRes] = await Promise.all([
        db.query(
          `SELECT brand_name AS "brandName", email, phone, whatsapp, handle, location,
                  announcement_enabled AS "announcementEnabled",
                  announcement_text AS "announcementText",
                  announcement_link AS "announcementLink"
           FROM site_settings WHERE id = 1`
        ),
        db.query('SELECT collection_key, payload FROM cms_collections'),
        authed
          ? db.query(
              'SELECT id, name, email, company, service, budget, source, status, message, notes, created_at AS "createdAt" FROM leads ORDER BY created_at DESC'
            )
          : Promise.resolve({ rows: null })
      ]);

      const collections = {};
      colRes.rows.forEach((r) => { collections[r.collection_key] = r.payload; });

      let aiSupport = collections.aiSupport || null;
      if (aiSupport && !authed) {
        aiSupport = Object.assign({}, aiSupport, { chats: [] });
      }

      return res.status(200).json({
        authenticated: authed,
        settings: settingsRes.rows[0] || {},
        services: collections.services || null,
        portfolio: collections.portfolio || null,
        faqs: collections.faqs || null,
        aiSupport,
        leads: leadsRes.rows
      });
    }

    if (req.method === 'PUT') {
      const authed = await isAdminAuthenticated(req, db);
      if (!authed) {
        return res.status(401).json({ error: 'Unauthorized. Please sign in to the Admin Panel.' });
      }

      const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const tasks = [];

      if (b.settings) {
        const s = b.settings;
        tasks.push(
          db.query(
            `INSERT INTO site_settings (
               id, brand_name, email, phone, whatsapp, handle, location,
               announcement_enabled, announcement_text, announcement_link, updated_at
             )
             VALUES (1,$1,$2,$3,$4,$5,$6,$7,$8,$9,NOW())
             ON CONFLICT (id) DO UPDATE SET
               brand_name=EXCLUDED.brand_name,
               email=EXCLUDED.email,
               phone=EXCLUDED.phone,
               whatsapp=EXCLUDED.whatsapp,
               handle=EXCLUDED.handle,
               location=EXCLUDED.location,
               announcement_enabled=EXCLUDED.announcement_enabled,
               announcement_text=EXCLUDED.announcement_text,
               announcement_link=EXCLUDED.announcement_link,
               updated_at=NOW()`,
            [
              s.brandName || 'Diziweb.pro',
              s.email || 'diziweb.ai@gmail.com',
              s.phone || '+91 94669 03690',
              s.whatsapp || '919466903690',
              s.handle || '@diziweb.pro',
              s.location || 'India · Remote Worldwide',
              Boolean(s.announcementEnabled),
              s.announcementText || '',
              s.announcementLink || 'contact.html'
            ]
          )
        );
      }

      for (const key of ['services', 'portfolio', 'faqs']) {
        if (Array.isArray(b[key])) {
          tasks.push(
            db.query(
              `INSERT INTO cms_collections (collection_key, payload, updated_at)
               VALUES ($1, $2::jsonb, NOW())
               ON CONFLICT (collection_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
              [key, JSON.stringify(b[key])]
            )
          );
        }
      }

      if (b.aiSupport && typeof b.aiSupport === 'object') {
        tasks.push(
          db.query(
            `INSERT INTO cms_collections (collection_key, payload, updated_at)
             VALUES ('aiSupport', $1::jsonb, NOW())
             ON CONFLICT (collection_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
            [JSON.stringify(b.aiSupport)]
          )
        );
      }

      await Promise.all(tasks);
      return res.status(200).json({ saved: true, syncedAt: new Date().toISOString() });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API /cms error:', err.message);
    return res.status(500).json({ error: 'Database operation failed' });
  }
};
