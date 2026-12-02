
const express = require('express');
const pool = require('../db');
const redisClient = require('../config/redis');

const router = express.Router();

const CACHE_TTL = 60;
const ORDER_LIST_KEY = 'cloud-practice:orders:all';

// Get all orders
router.get('/', async (req, res, next) => {
  try {
    if (redisClient.isReady) {
      const cached = await redisClient.get(ORDER_LIST_KEY);

      if (cached) {
        res.set('X-Cache', 'HIT');
        return res.json(JSON.parse(cached));
      }
    }

    const result = await pool.query(`
      SELECT o.id, o.description, o.amount, o.status, o.created_at,
             c.id AS customer_id, c.name AS customer_name, c.email AS customer_email
      FROM orders o
      JOIN customers c ON c.id = o.customer_id
      ORDER BY o.id
    `);

    if (redisClient.isReady) {
      await redisClient.set(ORDER_LIST_KEY, JSON.stringify(result.rows), {
        EX: CACHE_TTL
      });
    }

    res.set('X-Cache', 'MISS');
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
