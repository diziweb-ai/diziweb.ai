const { getPool, ensureCoreTables } = require('./_db');
const { isAdminAuthenticated } = require('./_auth');

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  try {
    const db = getPool();
    await ensureCoreTables(db);

    if (req.method === 'GET') {
      if (!(await isAdminAuthenticated(req, db))) {
        return res.status(401).json({ error: 'Unauthorized. Please sign in to the Admin Panel.' });
      }
      const { rows } = await db.query(
        'SELECT id, name, email, company, service, budget, source, status, message, notes, created_at AS "createdAt" FROM leads ORDER BY created_at DESC'
      );
      return res.status(200).json({ leads: rows });
    }

    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const id = b.id || ('LD-' + (1000 + Math.floor(Math.random() * 9000)));
      const { rows } = await db.query(
        `INSERT INTO leads (id, name, email, company, service, budget, source, status, message, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (id) DO UPDATE SET
           name=EXCLUDED.name,
           email=EXCLUDED.email,
           company=EXCLUDED.company,
           service=EXCLUDED.service,
           budget=EXCLUDED.budget,
           source=EXCLUDED.source,
           status=EXCLUDED.status,
           message=EXCLUDED.message,
           notes=EXCLUDED.notes
         RETURNING id, name, email, company, service, budget, source, status, message, notes, created_at AS "createdAt"`,
        [
          id,
          String(b.name || 'Website Visitor').trim(),
          String(b.email || '').trim(),
          String(b.company || '').trim(),
          String(b.service || 'General Inquiry').trim(),
          String(b.budget || 'Not specified').trim(),
          String(b.source || 'Contact Form').trim(),
          String(b.status || 'New').trim(),
          String(b.message || '').trim(),
          String(b.notes || '').trim()
        ]
      );
      return res.status(201).json({ lead: rows[0] });
    }

    if (req.method === 'PATCH') {
      if (!(await isAdminAuthenticated(req, db))) {
        return res.status(401).json({ error: 'Unauthorized. Please sign in to the Admin Panel.' });
      }
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      if (!b.id) return res.status(400).json({ error: 'Missing lead id' });
      const { rows } = await db.query(
        `UPDATE leads
         SET status = COALESCE($2, status),
             notes = COALESCE($3, notes)
         WHERE id = $1
         RETURNING id, name, email, company, service, budget, source, status, message, notes, created_at AS "createdAt"`,
        [b.id, b.status ?? null, b.notes ?? null]
      );
      return res.status(200).json({ lead: rows[0] || null });
    }

    if (req.method === 'DELETE') {
      if (!(await isAdminAuthenticated(req, db))) {
        return res.status(401).json({ error: 'Unauthorized. Please sign in to the Admin Panel.' });
      }
      const id = req.query.id || (req.body && req.body.id);
      if (!id) return res.status(400).json({ error: 'Missing lead id' });
      await db.query('DELETE FROM leads WHERE id = $1', [id]);
      return res.status(200).json({ deleted: true, id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API /leads error:', err.message);
    return res.status(500).json({ error: 'Database operation failed' });
  }
};
