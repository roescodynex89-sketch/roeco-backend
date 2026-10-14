const express = require("express");
const router = express.Router();
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const pool = require("./db");
const newRoutes = require("./routes/news");

const intelRoutes = require("./routes/intel");

const weatherRoutes = require("./routes/weather");

const pricesRoutes = require("./routes/prices");

require("dotenv").config();
const {
  getMacroSnapshot,
  getMacroHistory,
} = require("./services/macroService");
const app = express();
const PORT = process.env.PORT ;

const allowedOrigins = [process.env.FRONTEND_URL].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
  }),
);

app.use(express.json());

// intel

app.use("/api/intel", intelRoutes);

// wether
app.use("/api/weather", weatherRoutes);

// supply-demand api
app.use("/api", router);
// news....................
app.use("/api/news", newRoutes);

// pricing
app.use("/api/prices", pricesRoutes);

app.get("/api/macro/snapshot", async (req, res) => {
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
  try {
    const data = await getMacroHistory();
    res.json(data);
  } catch (err) {
    console.error("❌ History Route Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// supply-demand

router.get("/supply-demand", (req, res) => {
  try {
    const filePath = path.join(
      __dirname,
      "../roeco-backend/data/supply-demand.json",
    );
    const rawData = fs.readFileSync(filePath, "utf8");
    const supplyDemandData = JSON.parse(rawData);

    res.status(200).json(supplyDemandData);
  } catch (error) {
    console.error("Error reading supplyDemand JSON:", error);
    res.status(500).json({ error: "Failed to fetch supply demand data" });
  }
});

// 1. API to fetch data based on specific indicators (for Recharts)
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

// 2. all available indicators-list API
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
