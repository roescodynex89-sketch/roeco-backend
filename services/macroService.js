const pool = require("../db");

// ১. Condition logic
function getCondition(indicator, value, change12m = null) {
  if (value === null || value === undefined) return "unknown";

  switch (indicator) {
    case "inflation_general_p2p":
    case "inflation_food_p2p":
      if (value >= 5.0 && value <= 8.5) return "good";
      return "medium";

    case "forex_reserve_gross":
    case "forex_reserve_bpm6":
      if (value >= 25000) return "good";
      if (value >= 18000) return "medium";
      return "bad";

    case "remittance":
      if (value >= 2500) return "good";
      if (value >= 1700) return "medium";
      return "bad";

    case "credit_growth_private_yoy":
      if (value >= 12.0 && value <= 15.0) return "good";
      if (value >= 7.0 && value < 12.0) return "medium";
      return "bad";

    case "usd_bdt":
      if (change12m === null) return "good";
      const absChange = Math.abs(change12m);
      if (absChange <= 2.0) return "good";
      if (absChange <= 5.0) return "medium";
      return "bad";

    default:
      return "medium";
  }
}

// ২. Paddy & Rice Market Signal Logic
function calculateMarketSignal(snapshot) {
  const conditions = snapshot.map((s) => s.condition);
  const badCount = conditions.filter((c) => c === "bad").length;
  const mediumCount = conditions.filter((c) => c === "medium").length;

  let signal = "MODERATE PRESSURE";
  let color = "YELLOW";
  let description = "Current macro conditions indicate moderate upward pressure on rice prices.";

  if (badCount >= 3) {
    signal = "HIGH PRESSURE";
    color = "RED";
    description = "Adverse macroeconomic factors are creating strong upward pressure on paddy and rice prices.";
  } else if (badCount <= 1 && mediumCount <= 2) {
    signal = "LOW PRESSURE";
    color = "GREEN";
    description = "Stable macroeconomic conditions are helping keep paddy and rice prices balanced.";
  }

  const mainFactors = snapshot.map((item) => ({
    label: item.label,
    condition: item.condition,
  }));

  return { signal, color, description, mainFactors };
}

// ৩. Main Snapshot Fetcher Function
async function getMacroSnapshot() {
  try {
    // ১. টেস্ট ক্যোয়ারি (সব কিছু ঠিক আছে কিনা দেখতে)
    const countRes = await pool.query('SELECT COUNT(*) FROM "MacroData"');
    console.log("👉 Total rows in DB:", countRes.rows[0].count);

    // ২. প্রতিটি Indicator-এর জন্য সবশেষ রেকর্ড বের করার নিরাপদ SQL
    const queryLatest = `
      SELECT m1.indicator, m1.date, m1.value, m1.unit, m1.source
      FROM "MacroData" m1
      INNER JOIN (
          SELECT indicator, MAX(date) AS max_date
          FROM "MacroData"
          GROUP BY indicator
      ) m2 ON m1.indicator = m2.indicator AND m1.date = m2.max_date;
    `;

    const queryUsd12m = `
      SELECT "value" 
      FROM "MacroData" 
      WHERE "indicator" = 'usd_bdt' 
      ORDER BY "date" DESC 
      OFFSET 12 LIMIT 1;
    `;

    const { rows: latestRows } = await pool.query(queryLatest);
    const { rows: usd12mRows } = await pool.query(queryUsd12m);

    console.log("👉 Fetched Latest Rows:", latestRows.length);

    if (!latestRows || latestRows.length === 0) {
      return { latestDate: null, snapshot: [], marketSignal: null };
    }

    // USD/BDT 12-Month Change
    const currentUsd = latestRows.find((r) => r.indicator === "usd_bdt");
    let usdChange12m = null;
    if (currentUsd && usd12mRows.length > 0) {
      usdChange12m = parseFloat(currentUsd.value) - parseFloat(usd12mRows[0].value);
    }

    const labelMap = {
      inflation_general_p2p: "Inflation",
      inflation_food_p2p: "Food Inflation",
      interest_rate_deposit_avg: "Interest Rate (Deposit)",
      interest_rate_lending_avg: "Interest Rate",
      credit_growth_private_yoy: "Credit Growth",
      usd_bdt: "USD/BDT",
      forex_reserve_gross: "Forex Reserve (Gross)",
      forex_reserve_bpm6: "Forex Reserve",
      remittance: "Remittance",
      rmg_export: "RMG Export",
    };

    const snapshotData = [];
    let maxDate = null;

    latestRows.forEach((r) => {
      if (labelMap[r.indicator]) {
        const val = parseFloat(r.value);
        const cond = getCondition(
          r.indicator,
          val,
          r.indicator === "usd_bdt" ? usdChange12m : null
        );

        snapshotData.push({
          indicator: r.indicator,
          label: labelMap[r.indicator],
          value: val,
          unit: r.unit,
          condition: cond,
          date: r.date,
        });

        if (!maxDate || new Date(r.date) > new Date(maxDate)) {
          maxDate = r.date;
        }
      }
    });

    const marketSignal = calculateMarketSignal(snapshotData);

    return {
      latestDate: maxDate,
      snapshot: snapshotData,
      marketSignal,
    };

  } catch (err) {
    console.error("❌ SQL Exec Error:", err.message);
    throw err;
  }
}








// 4. Fetch Last 3 Years Historical Data for Charts
async function getMacroHistory() {
  const queryHistory = `
    SELECT "indicator", "date", "value", "unit"
    FROM "MacroData"
    WHERE "date" >= CURRENT_DATE - INTERVAL '3 years'
    ORDER BY "date" ASC, "indicator" ASC;
  `;

  try {
    const { rows } = await pool.query(queryHistory);

    // Date onusare data organize kora (Frontend chart-er jonnho shohoj hobe)
    const historyMap = {};

    rows.forEach((r) => {
      // Date formate: YYYY-MM
      const dateKey = new Date(r.date).toISOString().slice(0, 7);

      if (!historyMap[dateKey]) {
        historyMap[dateKey] = { date: dateKey };
      }

      historyMap[dateKey][r.indicator] = parseFloat(r.value);
    });

    // Object theke Array te convert kora
    const historicalData = Object.values(historyMap);

    return {
      totalMonths: historicalData.length,
      history: historicalData,
    };
  } catch (err) {
    console.error("❌ History SQL Error:", err.message);
    throw err;
  }
}

// Module Exports-e new function add korun
module.exports = {
  getMacroSnapshot,
  getMacroHistory,
};























