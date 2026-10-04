const express = require('express');
const pool = require('../db');
const router = express.Router();

const CATEGORIES = [
  'Rice Price', 'Import', 'Export', 'Government Policy',
  'Agriculture', 'International', 'Corporate',
];

const REGIONS = ['Bangladesh', 'India', 'Global'];

// GET /api/news?category=Import&policy=true&region=Bangladesh&limit=20&offset=0
router.get('/', async (req, res) => {
  try {
    const category = CATEGORIES.includes(req.query.category) ? req.query.category : null;
    const policy = req.query.policy === 'true' ? true : null;
    const region = REGIONS.includes(req.query.region) ? req.query.region : null;
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const offset = Math.max(parseInt(req.query.offset) || 0, 0);

    const { rows } = await pool.query(
      `SELECT id, title, source, url, published_at, category, summary, language, is_policy, region
       FROM news
       WHERE ($1::text IS NULL OR category = $1)
         AND ($2::boolean IS NULL OR is_policy = $2)
         AND ($5::text IS NULL OR region = $5)
       ORDER BY published_at DESC NULLS LAST, id DESC
       LIMIT $3 OFFSET $4`,
      [category, policy, limit, offset, region]
    );
    res.json(rows);
  } catch (err) {
    console.error('GET /news failed:', err);
    res.status(500).json({ error: 'Failed to load news' });
  }
});

// GET /api/news/categories : filter chip-এর জন্য count
router.get('/categories', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT category, count(*)::int AS count
       FROM news GROUP BY category ORDER BY count DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('GET /news/categories failed:', err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

module.exports = router;