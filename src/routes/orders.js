const express = require('express');
const pool = require('../db');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT o.id, o.description, o.amount, o.status, o.created_at,
             c.id AS customer_id, c.name AS customer_name, c.email AS customer_email
      FROM orders o
      JOIN customers c ON c.id = o.customer_id
      ORDER BY o.id
    `);
    res.json(result.rows);
  } catch (error) { next(error); }
});

module.exports = router;
