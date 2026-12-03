const express = require('express');

const pool = require('./db');
const redisClient = require('./config/redis');

const createCustomersRouter = require('./routes/customers');
const ordersRouter = require('./routes/orders');

function createApp({
  database = pool,
  redis = redisClient
} = {}) {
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
    try {
      await database.query('SELECT 1');

      if (!redis.isReady) {
        throw new Error('Redis is not ready');
      }

      await redis.ping();

      res.json({
        status: 'ok',
        database: 'connected',
        redis: 'connected'
      });
    } catch (error) {
      console.error('Health check failed:', error.message);

      res.status(503).json({
        status: 'error',
        database: 'unknown',
        redis: redis.isReady ? 'connected' : 'unavailable'
      });
    }
  });

  
  app.use('/api/customers', createCustomersRouter({
  database,
  redis
}));
  app.use('/api/orders', ordersRouter);

  app.use((error, _req, res, _next) => {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = createApp;