const { Pool } = require('pg');

const pool = new Pool({
  database: process.env.DB_DATABASE || 'business_ideas',
  // We rely on standard PG environment variables or local defaults for the rest
});

module.exports = pool;
