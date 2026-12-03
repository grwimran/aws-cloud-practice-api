const { test } = require('node:test');
const assert = require('node:assert/strict');

const createApp = require('../src/app');

function createTestApp() {
  const database = {
    query: async () => ({ rows: [{ '?column?': 1 }] })
  };

  const redis = {
    isReady: true,
    ping: async () => 'PONG'
  };

  return createApp({ database, redis });
}

test('GET / should return API information', async () => {
  const app = createTestApp();
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/`);

    assert.equal(response.status, 200);

    const data = await response.json();

    assert.equal(data.name, 'AWS Cloud Practice API');
    assert.equal(data.message, 'Customer and order API is running');

    assert.deepEqual(data.endpoints, [
      '/health',
      '/api/customers',
      '/api/orders'
    ]);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test('GET /health should report healthy dependencies', async () => {
  const app = createTestApp();
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);

    assert.equal(response.status, 200);

    assert.deepEqual(await response.json(), {
      status: 'ok',
      database: 'connected',
      redis: 'connected'
    });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test('GET /health should return 503 when PostgreSQL fails', async () => {
  const database = {
    query: async () => {
      throw new Error('Database connection failed');
    }
  };

  const redis = {
    isReady: true,
    ping: async () => 'PONG'
  };

  const app = createApp({ database, redis });
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);

    assert.equal(response.status, 503);

    assert.deepEqual(await response.json(), {
      status: 'error',
      database: 'unknown',
      redis: 'connected'
    });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});

test('GET /health should return 503 when Redis is not ready', async () => {
  const database = {
    query: async () => ({ rows: [{ '?column?': 1 }] })
  };

  const redis = {
    isReady: false,
    ping: async () => 'PONG'
  };

  const app = createApp({ database, redis });
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);

    assert.equal(response.status, 503);

    assert.deepEqual(await response.json(), {
      status: 'error',
      database: 'unknown',
      redis: 'unavailable'
    });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
});