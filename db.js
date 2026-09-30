const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false // Neon DB-এর জন্য প্রয়োজনীয় SSL
  }
});

module.exports = pool;