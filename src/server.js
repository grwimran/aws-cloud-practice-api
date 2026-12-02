
require('dotenv').config();
const express = require('express');
const pool = require('./db');
const redisClient = require('./config/redis');
const customersRouter = require('./routes/customers');
const ordersRouter = require('./routes/orders');

const app = express();
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    name: 'AWS Cloud Practice API',
    message: 'Customer and order API is running',
    endpoints: ['/health', '/api/customers', '/api/orders']
  });
});

app.get('/health', async (_req, res) => {
  const health = {
    status: 'ok',
    database: 'connected',
    redis: 'connected'
  };

  try {
    await pool.query('SELECT 1');

    if (!redisClient.isReady) {
      throw new Error('Redis is not ready');
    }

    await redisClient.ping();
    res.json(health);
  } catch (error) {
    console.error('Health check failed:', error.message);

    res.status(503).json({
      status: 'error',
      database: pool ? 'unknown' : 'unavailable',
      redis: redisClient.isReady ? 'connected' : 'unavailable'
    });
  }
});

app.use('/api/customers', customersRouter);
app.use('/api/orders', ordersRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT || 3000);

async function startServer() {
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL connected');

    await redisClient.connect();
    console.log('Redis connected');

    app.listen(port, () => {
      console.log(`API listening on port ${port}`);
    });
  } catch (error) {
    console.error('Application startup failed:', error);
    process.exit(1);
  }
}

startServer();
