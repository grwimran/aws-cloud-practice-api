
const { test } = require('node:test');
const assert = require('node:assert/strict');

const createApp = require('../src/app');

function createTestEnvironment() {
  let customers = [
    {
      id: 1,
      name: 'Ayesha Khan',
      email: 'ayesha@example.com',
      city: 'Lahore'
    },
    {
      id: 2,
      name: 'Bilal Ahmed',
      email: 'bilal@example.com',
      city: 'Karachi'
    }
  ];

  let nextId = 3;
  const cache = new Map();

  const database = {
    async query(sql, params = []) {
      if (sql.includes('SELECT * FROM customers ORDER BY id')) {
        return { rows: [...customers], rowCount: customers.length };
      }

      if (sql.includes('SELECT * FROM customers WHERE id')) {
        const customer = customers.find(
          (item) => item.id === Number(params[0])
        );

        return {
          rows: customer ? [customer] : [],
          rowCount: customer ? 1 : 0
        };
      }

      if (sql.includes('INSERT INTO customers')) {
        const [name, email, city] = params;

        if (customers.some((item) => item.email === email)) {
          const error = new Error('Duplicate email');
          error.code = '23505';
          throw error;
        }

        const customer = {
          id: nextId++,
          name,
          email,
          city
        };

        customers.push(customer);

        return { rows: [customer], rowCount: 1 };
      }

      if (sql.includes('UPDATE customers')) {
        const [name, email, city, id] = params;

        if (customers.some(
          (item) => item.email === email && item.id !== Number(id)
        )) {
          const error = new Error('Duplicate email');
          error.code = '23505';
          throw error;
        }

        const index = customers.findIndex(
          (item) => item.id === Number(id)
        );

        if (index === -1) {
          return { rows: [], rowCount: 0 };
        }

        customers[index] = {
          ...customers[index],
          name,
          email,
          city
        };

        return { rows: [customers[index]], rowCount: 1 };
      }

      if (sql.includes('DELETE FROM customers')) {
        const index = customers.findIndex(
          (item) => item.id === Number(params[0])
        );

        if (index === -1) {
          return { rows: [], rowCount: 0 };
        }

        const [deleted] = customers.splice(index, 1);

        return {
          rows: [{ id: deleted.id }],
          rowCount: 1
        };
      }

      if (sql === 'SELECT 1') {
        return { rows: [{ '?column?': 1 }] };
      }

      throw new Error(`Unexpected SQL query: ${sql}`);
    }
  };

  const redis = {
    isReady: true,

    async get(key) {
      return cache.get(key) ?? null;
    },

    async set(key, value) {
      cache.set(key, value);
      return 'OK';
    },

    async del(key) {
      return cache.delete(key) ? 1 : 0;
    },

    async ping() {
      return 'PONG';
    }
  };

  return {
    app: createApp({ database, redis }),
    cache
  };
}

async function withServer(app, callback) {
  const server = app.listen(0);

  try {
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;

    await callback(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }
}

test('GET /api/customers should return all customers', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.length, 2);
    assert.equal(data[0].name, 'Ayesha Khan');
    assert.equal(response.headers.get('x-cache'), 'MISS');
  });
});

test('GET /api/customers/:id should return one customer', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers/1`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.name, 'Ayesha Khan');
  });
});

test('POST /api/customers should create a customer', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sara Malik',
        email: 'sara@example.com',
        city: 'Islamabad'
      })
    });

    const data = await response.json();

    assert.equal(response.status, 201);
    assert.equal(data.id, 3);
    assert.equal(data.name, 'Sara Malik');
  });
});

test('PUT /api/customers/:id should update a customer', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ayesha Khan Updated',
        email: 'ayesha.updated@example.com',
        city: 'Islamabad'
      })
    });

    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.name, 'Ayesha Khan Updated');
    assert.equal(data.city, 'Islamabad');
  });
});

test('DELETE /api/customers/:id should delete a customer', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers/1`, {
      method: 'DELETE'
    });

    assert.equal(response.status, 204);

    const getResponse = await fetch(`${baseUrl}/api/customers/1`);

    assert.equal(getResponse.status, 404);
  });
});

test('POST should reject a customer without required fields', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Missing Email' })
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: 'name and email are required'
    });
  });
});

test('POST should reject a duplicate email', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Another Ayesha',
        email: 'ayesha@example.com',
        city: 'Lahore'
      })
    });

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      error: 'Email already exists'
    });
  });
});

test('GET should return 404 for a nonexistent customer', async () => {
  const { app } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/customers/999`);

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      error: 'Customer not found'
    });
  });
});

test('POST should invalidate the customer list cache', async () => {
  const { app, cache } = createTestEnvironment();

  await withServer(app, async (baseUrl) => {
    // First request populates the list cache.
    await fetch(`${baseUrl}/api/customers`);

    assert.equal(
      cache.has('cloud-practice:customers:all'),
      true
    );

    // Create a new customer.
    const response = await fetch(`${baseUrl}/api/customers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'New Customer',
        email: 'new@example.com',
        city: 'Lahore'
      })
    });

    assert.equal(response.status, 201);

    // The old list cache must have been deleted.
    assert.equal(
      cache.has('cloud-practice:customers:all'),
      false
    );
  });
});