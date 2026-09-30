const express = require("express");
const cors = require("cors");
const pool = require("./db");
require("dotenv").config();
const {
  getMacroSnapshot,
  getMacroHistory,
} = require("./services/macroService");
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/macro/snapshot", async (req, res) => {
  console.log("🚀 API Endpoint called!"); // হিট হচ্ছে কিনা চেক করতে
  try {
    const data = await getMacroSnapshot();
    res.json(data);
  } catch (err) {
    console.error("API Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Historical Data Endpoint (3 Years)
app.get("/api/macro/history", async (req, res) => {
  console.log("👉 Request Received on /api/macro/history");
  try {
    const data = await getMacroHistory();
    res.json(data);
  } catch (err) {
    console.error("❌ History Route Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ১. নির্দিষ্ট indicator অনুযায়ী ডাটা পাওয়ার API (Recharts-এর জন্য)
app.get("/api/macro/:indicator", async (req, res) => {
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
    res.status(500).json({ error: "Server Error" });
  }
});

// ২. সকল available indicators-এর লিস্ট দেখার API
app.get("/api/indicators", async (req, res) => {
  try {
    const query = 'SELECT DISTINCT indicator FROM "MacroData"';
    const { rows } = await pool.query(query);
    res.json(rows.map((r) => r.indicator));
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Server Error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
