
const express = require('express');

const pool = require('../db');
const redisClient = require('../config/redis');

function createCustomersRouter({
  database = pool,
  redis = redisClient
} = {}) {
  const router = express.Router();

  const CACHE_TTL = 60;
  const CUSTOMER_LIST_KEY = 'cloud-practice:customers:all';

  async function clearCustomerCache(customerId = null) {
    if (!redis.isReady) return;

    await redis.del(CUSTOMER_LIST_KEY);

    if (customerId !== null) {
      await redis.del(`cloud-practice:customers:${customerId}`);
    }
  }

  // Get all customers
  router.get('/', async (req, res, next) => {
    try {
      if (redis.isReady) {
        const cached = await redis.get(CUSTOMER_LIST_KEY);

        if (cached) {
          res.set('X-Cache', 'HIT');
          return res.json(JSON.parse(cached));
        }
      }

      const result = await database.query(
        'SELECT * FROM customers ORDER BY id'
      );

      if (redis.isReady) {
        await redis.set(
          CUSTOMER_LIST_KEY,
          JSON.stringify(result.rows),
          { EX: CACHE_TTL }
        );
      }

      res.set('X-Cache', 'MISS');
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  });

  // Get customer by ID
  router.get('/:id', async (req, res, next) => {
    try {
      const cacheKey = `cloud-practice:customers:${req.params.id}`;

      if (redis.isReady) {
        const cached = await redis.get(cacheKey);

        if (cached) {
          res.set('X-Cache', 'HIT');
          return res.json(JSON.parse(cached));
        }
      }

      const result = await database.query(
        'SELECT * FROM customers WHERE id = $1',
        [req.params.id]
      );

      if (!result.rowCount) {
        return res.status(404).json({ error: 'Customer not found' });
      }

      if (redis.isReady) {
        await redis.set(
          cacheKey,
          JSON.stringify(result.rows[0]),
          { EX: CACHE_TTL }
        );
      }

      res.set('X-Cache', 'MISS');
      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  });

  // Create customer
  router.post('/', async (req, res, next) => {
    try {
      const { name, email, city = null } = req.body;

      if (!name || !email) {
        return res.status(400).json({
          error: 'name and email are required'
        });
      }

      const result = await database.query(
        'INSERT INTO customers (name, email, city) VALUES ($1, $2, $3) RETURNING *',
        [name, email, city]
      );

      await clearCustomerCache();

      res.status(201).json(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Email already exists' });
      }

      next(error);
    }
  });

  // Update customer
  router.put('/:id', async (req, res, next) => {
    try {
      const { name, email, city = null } = req.body;

      if (!name || !email) {
        return res.status(400).json({
          error: 'name and email are required'
        });
      }

      const result = await database.query(
        'UPDATE customers SET name = $1, email = $2, city = $3 WHERE id = $4 RETURNING *',
        [name, email, city, req.params.id]
      );

      if (!result.rowCount) {
        return res.status(404).json({ error: 'Customer not found' });
      }

      await clearCustomerCache(req.params.id);

      res.json(result.rows[0]);
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Email already exists' });
      }

      next(error);
    }
  });

  // Delete customer
  router.delete('/:id', async (req, res, next) => {
    try {
      const result = await database.query(
        'DELETE FROM customers WHERE id = $1 RETURNING id',
        [req.params.id]
      );

      if (!result.rowCount) {
        return res.status(404).json({ error: 'Customer not found' });
      }

      await clearCustomerCache(req.params.id);

      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = createCustomersRouter;
