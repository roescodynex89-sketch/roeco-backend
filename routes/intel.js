const express = require('express');
const pool = require('../db');
const router = express.Router();

// GET /api/intel/latest : সর্বশেষ দিনের সারাংশ + outlook + প্রমাণের খবর
router.get('/latest', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT day::text AS day, risk_level, headline, summary, drivers, model, created_at,
        inputs->'season' AS season
         FROM daily_intel ORDER BY day DESC LIMIT 1`
    );
    if (!rows.length) return res.json(null);
    const intel = rows[0];

    const ids = new Set();
    for (const seg of intel.drivers?.market_outlook ?? [])
      for (const r of seg.reasons ?? [])
        for (const id of r.news_ids ?? []) ids.add(Number(id));

    let evidence = {};
    if (ids.size) {
      const ev = await pool.query(
        `SELECT id, title, source, url, published_at
         FROM news WHERE id = ANY($1::bigint[])`,
        [[...ids]]
      );
      evidence = Object.fromEntries(ev.rows.map((e) => [e.id, e]));
    }
    res.json({ ...intel, evidence });
  } catch (err) {
    console.error('GET /intel/latest failed:', err);
    res.status(500).json({ error: 'Failed to load intelligence' });
  }
});

// GET /api/intel/history?days=30
router.get('/history', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(req.query.days) || 30, 1), 90);
    const { rows } = await pool.query(
      `SELECT day::text AS day, risk_level, headline, model
       FROM daily_intel
       WHERE day >= (now() AT TIME ZONE 'Asia/Dhaka')::date - $1::int
       ORDER BY day DESC`,
      [days]
    );
    res.json(rows);
  } catch (err) {
    console.error('GET /intel/history failed:', err);
    res.status(500).json({ error: 'Failed to load history' });
  }
});

module.exports = router;