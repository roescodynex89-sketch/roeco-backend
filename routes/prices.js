const express = require('express');
const pool = require('../db');
const { UNIT, MARKETS, VARIETIES } = require('../rice_pricing/config/priceConfig');

const router = express.Router();

// দ্রুত আইডি ও ক্যাটাগরি ম্যাপিংয়ের জন্য Map ও Set
const MARKET_IDS = new Set(MARKETS.map((m) => m.id));
const VARIETY_MAP = new Map(VARIETIES.map((v) => [v.id, v.category]));

const MIN_PRICE = 100;
const MAX_PRICE = 20000;

function isDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// ----------------------------------------------------
// GET /api/prices/config : কনফিগ লোড (Markets, Varieties, Unit)
// ----------------------------------------------------
router.get('/config', (req, res) => {
  res.json({ markets: MARKETS, varieties: VARIETIES, unit: UNIT });
});

// ----------------------------------------------------
// GET /api/prices?date=2026-10-07 : বর্তমান দিনের দাম + আগের সর্বশেষ দাম
// ----------------------------------------------------
router.get('/', async (req, res) => {
  try {
    const wanted = isDate(req.query.date) ? req.query.date : null;
    const { rows: [d] } = await pool.query(
      `SELECT COALESCE($1::date, (now() AT TIME ZONE 'Asia/Dhaka')::date)::text AS day`,
      [wanted]
    );
    const { rows } = await pool.query(
      `SELECT 'cur' AS kind, market, variety, category, price::float8 AS price, is_carried, date::text AS date
         FROM paddy_prices WHERE date = $1::date
       UNION ALL
       SELECT 'prev', market, variety, category, price::float8, is_carried, date::text
         FROM (SELECT DISTINCT ON (market, variety) market, variety, category, price, is_carried, date
                 FROM paddy_prices WHERE date < $1::date
                ORDER BY market, variety, date DESC) x`,
      [d.day]
    );
    res.json({ date: d.day, cells: rows });
  } catch (err) {
    console.error('GET /prices failed:', err);
    res.status(500).json({ error: 'Failed to load prices' });
  }
});

// ----------------------------------------------------
// PUT /api/prices : { date, entries: [{ market, variety, price|null, carried }] }
// ----------------------------------------------------
router.put('/', async (req, res) => {
  const { date, entries } = req.body || {};
  if (!isDate(date) || !Array.isArray(entries) || entries.length === 0 || entries.length > 100) {
    return res.status(400).json({ error: 'Invalid request' });
  }

  const clean = [];
  for (const e of entries) {
    if (!MARKET_IDS.has(e?.market) || !VARIETY_MAP.has(e?.variety)) {
      return res.status(400).json({ error: 'Unknown market or variety' });
    }

    const category = VARIETY_MAP.get(e.variety);

    if (e.price === null || e.price === undefined || e.price === '') {
      clean.push({ market: e.market, variety: e.variety, category, price: null });
      continue;
    }

    const price = Number(e.price);
    if (!Number.isFinite(price) || price < MIN_PRICE || price > MAX_PRICE) {
      return res.status(400).json({ error: `Price must be between ${MIN_PRICE} and ${MAX_PRICE}` });
    }

    clean.push({
      market: e.market,
      variety: e.variety,
      category,
      price,
      carried: e.carried === true,
    });
  }

  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      `SELECT ($1::date <= (now() AT TIME ZONE 'Asia/Dhaka')::date) AS ok`, [date]
    );
    if (!rows[0].ok) return res.status(400).json({ error: 'Future date not allowed' });

    await client.query('BEGIN');
    for (const c of clean) {
      if (c.price === null) {
        await client.query(
          'DELETE FROM paddy_prices WHERE date = $1::date AND market = $2 AND variety = $3',
          [date, c.market, c.variety]
        );
      } else {
        await client.query(
          `INSERT INTO paddy_prices (date, market, variety, category, price, unit, is_carried)
           VALUES ($1::date, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (date, market, variety)
           DO UPDATE SET 
             category = EXCLUDED.category,
             price = EXCLUDED.price, 
             is_carried = EXCLUDED.is_carried, 
             updated_at = now()`,
          [date, c.market, c.variety, c.category, c.price, UNIT.id, c.carried]
        );
      }
    }
    await client.query('COMMIT');
    res.json({
      saved: clean.filter((c) => c.price !== null).length,
      cleared: clean.filter((c) => c.price === null).length,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('PUT /prices failed:', err);
    res.status(500).json({ error: 'Failed to save prices' });
  } finally {
    client.release();
  }
});

module.exports = router;