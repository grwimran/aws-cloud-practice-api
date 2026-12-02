require('dotenv').config();
const express = require('express');
const pool = require('./db');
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
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (_error) {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.use('/api/customers', customersRouter);
app.use('/api/orders', ordersRouter);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`API listening on port ${port}`));
