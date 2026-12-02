const express = require('express');
const pool = require('../db');
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM customers ORDER BY id');
    res.json(result.rows);
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Customer not found' });
    res.json(result.rows[0]);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, email, city = null } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'name and email are required' });
    const result = await pool.query(
      'INSERT INTO customers (name, email, city) VALUES ($1, $2, $3) RETURNING *',
      [name, email, city]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, email, city = null } = req.body;
    if (!name || !email) return res.status(400).json({ error: 'name and email are required' });
    const result = await pool.query(
      'UPDATE customers SET name = $1, email = $2, city = $3 WHERE id = $4 RETURNING *',
      [name, email, city, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Customer not found' });
    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM customers WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Customer not found' });
    res.status(204).send();
  } catch (error) { next(error); }
});

module.exports = router;
