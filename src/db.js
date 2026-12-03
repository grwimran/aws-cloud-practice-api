const { Pool } = require('pg');
const fs = require('node:fs');
const path = require('node:path');

const ssl = process.env.DB_SSL === 'true'
  ? {
      ca: fs.readFileSync(
        process.env.DB_SSL_CA_PATH ||
          path.join(__dirname, '../certs/prod-ca-2021.crt'),
        'utf8'
      ),
      rejectUnauthorized: true
    }
  : undefined;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  options: '-c search_path=cloud_practice',
  ssl
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

module.exports = pool;