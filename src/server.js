require('dotenv').config();

const createApp = require('./app');
const pool = require('./db');
const redisClient = require('./config/redis');

const port = Number(process.env.PORT || 3000);

async function startServer() {
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL connected');

    await redisClient.connect();
    console.log('Redis connected');

    const app = createApp();

    app.listen(port, () => {
      console.log(`API listening on port ${port}`);
    });
  } catch (error) {
    console.error('Application startup failed:', error);
    process.exit(1);
  }
}

startServer();