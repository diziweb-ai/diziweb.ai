const { getPool } = require('./_db');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  try {
    const db = getPool();

    if (req.method === 'GET') {
      const settingsRes = await db.query(
        `SELECT brand_name AS "brandName", email, phone, whatsapp, handle, location,
                announcement_enabled AS "announcementEnabled",
                announcement_text AS "announcementText",
                announcement_link AS "announcementLink",
                admin_email AS "adminEmail"
         FROM site_settings WHERE id = 1`
      );
      const colRes = await db.query('SELECT collection_key, payload FROM cms_collections');
      const collections = {};
      colRes.rows.forEach((r) => { collections[r.collection_key] = r.payload; });
      const leadsRes = await db.query(
        'SELECT id, name, email, company, service, budget, source, status, message, notes, created_at AS "createdAt" FROM leads ORDER BY created_at DESC'
      );
      return res.status(200).json({
        settings: settingsRes.rows[0] || {},
        services: collections.services || null,
        portfolio: collections.portfolio || null,
        faqs: collections.faqs || null,
        leads: leadsRes.rows
      });
    }

    if (req.method === 'PUT') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      if (b.settings) {
        const s = b.settings;
        await db.query(
          `UPDATE site_settings
           SET brand_name=$1, email=$2, phone=$3, whatsapp=$4, handle=$5, location=$6,
               announcement_enabled=$7, announcement_text=$8, announcement_link=$9,
               updated_at=NOW()
           WHERE id=1`,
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
        );
      }
      for (const key of ['services', 'portfolio', 'faqs']) {
        if (Array.isArray(b[key])) {
          await db.query(
            `INSERT INTO cms_collections (collection_key, payload, updated_at)
             VALUES ($1, $2::jsonb, NOW())
             ON CONFLICT (collection_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
            [key, JSON.stringify(b[key])]
          );
        }
      }
      return res.status(200).json({ saved: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API /cms error:', err.message);
    return res.status(500).json({ error: 'Database operation failed' });
  }
};
