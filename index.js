const express = require('express');
const cors = require('cors');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ১. নির্দিষ্ট indicator অনুযায়ী ডাটা পাওয়ার API (Recharts-এর জন্য)
app.get('/api/macro/:indicator', async (req, res) => {
  try {
    const { indicator } = req.params;
    
    const query = `
      SELECT date, value, unit, source 
      FROM "MacroData" 
      WHERE indicator = $1 
      ORDER BY date ASC
    `;
    
    const { rows } = await pool.query(query, [indicator]);
    res.json(rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});

// ২. সকল available indicators-এর লিস্ট দেখার API
app.get('/api/indicators', async (req, res) => {
  try {
    const query = 'SELECT DISTINCT indicator FROM "MacroData"';
    const { rows } = await pool.query(query);
    res.json(rows.map(r => r.indicator));
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});