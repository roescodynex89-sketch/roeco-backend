const express = require('express');
const pool = require('../db');
const router = express.Router();

const ZONE_NAMES = {
  naogaon: 'নওগাঁ', dinajpur: 'দিনাজপুর', mymensingh: 'ময়মনসিংহ',
  bogura: 'বগুড়া', chapainawabganj: 'চাঁপাইনবাবগঞ্জ',
  jashore: 'যশোর', sunamganj: 'সুনামগঞ্জ',
};
const RANK = { green: 0, yellow: 1, red: 2 };

// GET /api/weather : প্রতি জেলার আজ থেকে ৩ দিনের পূর্বাভাস ও ঝুঁকি
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT zone, day::text AS day, max_temp_c, min_temp_c, rain_mm,
              rain_chance, risk_level, risk_reason, fetched_at
       FROM weather_daily
       WHERE day >= (now() AT TIME ZONE 'Asia/Dhaka')::date
       ORDER BY zone, day`
    );

    const zones = {};
    for (const r of rows) {
      const z = (zones[r.zone] ??= {
        zone: r.zone, name_bn: ZONE_NAMES[r.zone] ?? r.zone, worst: 'green', days: [],
      });
      z.days.push(r);
      if (RANK[r.risk_level] > RANK[z.worst]) z.worst = r.risk_level;
    }
    res.json(Object.values(zones));
  } catch (err) {
    console.error('GET /weather failed:', err);
    res.status(500).json({ error: 'Failed to load weather' });
  }
});

module.exports = router;