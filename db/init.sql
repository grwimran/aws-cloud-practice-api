CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  city VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  description VARCHAR(255) NOT NULL,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO customers (name, email, city) VALUES
  ('Ayesha Khan', 'ayesha@example.com', 'Lahore'),
  ('Bilal Ahmed', 'bilal@example.com', 'Karachi'),
  ('Sara Malik', 'sara@example.com', 'Islamabad'),
  ('Usman Raza', 'usman@example.com', 'Faisalabad')
ON CONFLICT (email) DO NOTHING;

INSERT INTO orders (customer_id, description, amount, status)
SELECT c.id, v.description, v.amount, v.status
FROM (VALUES
  ('ayesha@example.com', 'Website maintenance', 250.00::NUMERIC, 'paid'),
  ('ayesha@example.com', 'API integration', 450.00::NUMERIC, 'pending'),
  ('bilal@example.com', 'Cloud deployment', 800.00::NUMERIC, 'paid'),
  ('sara@example.com', 'Database setup', 350.00::NUMERIC, 'processing'),
  ('usman@example.com', 'Technical support', 120.00::NUMERIC, 'pending')
) AS v(email, description, amount, status)
JOIN customers c ON c.email = v.email
WHERE NOT EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.id AND o.description = v.description
);
