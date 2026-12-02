# AWS Cloud Practice API

A small Node.js + Express + PostgreSQL CRUD API for practicing Docker, databases, EC2, CI/CD, and later Amazon S3.

## Included

- Express REST API
- PostgreSQL 16 database
- SQL schema and sample data (4 customers, 5 orders)
- Docker Compose setup with a persistent PostgreSQL volume
- Health endpoint that checks the database connection
- Parameterized SQL queries for customer CRUD

## Requirements

- Docker Desktop with Docker Compose, or Node.js 20+ and PostgreSQL 16+

## Run with Docker (recommended)

From this folder:

```powershell
docker compose up -d --build
```

Check containers:

```powershell
docker compose ps
```

Open or test:

- API home: http://localhost:3000/
- Health: http://localhost:3000/health
- Customers: http://localhost:3000/api/customers
- Orders: http://localhost:3000/api/orders

PostgreSQL is exposed on localhost port **5433** to avoid conflicting with a local PostgreSQL service on 5432.

## Useful API requests

List customers:

```powershell
Invoke-RestMethod http://localhost:3000/api/customers
```

Create a customer:

```powershell
$body = @{ name = 'Hassan Ali'; email = 'hassan@example.com'; city = 'Lahore' } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/customers -ContentType 'application/json' -Body $body
```

Get orders with customer information:

```powershell
Invoke-RestMethod http://localhost:3000/api/orders
```

Update a customer (replace `1` with an existing ID):

```powershell
$body = @{ name = 'Ayesha Khan'; email = 'ayesha@example.com'; city = 'Lahore' } | ConvertTo-Json
Invoke-RestMethod -Method Put -Uri http://localhost:3000/api/customers/1 -ContentType 'application/json' -Body $body
```

Delete a customer (replace `4` with an existing ID):

```powershell
Invoke-RestMethod -Method Delete -Uri http://localhost:3000/api/customers/4
```

## Database access

From a terminal:

```powershell
docker compose exec db psql -U app_user -d cloud_practice
```

Example SQL:

```sql
SELECT * FROM customers;
SELECT c.name, o.description, o.amount, o.status
FROM customers c JOIN orders o ON o.customer_id = c.id;
```

Local practice credentials (do not reuse in production):

- Host: `localhost`
- Port: `5433`
- Database: `cloud_practice`
- User: `app_user`
- Password: `app_password`

Inside Docker Compose, the database hostname is `db` and its port is `5432`.

## Stop and reset

Stop containers but keep database data:

```powershell
docker compose down
```

**Delete the local practice database volume and all data** (only when you intentionally want a fresh reset):

```powershell
docker compose down -v
```

## Next AWS exercises

1. Run locally and test the API and PostgreSQL seed data.
2. Deploy the API container to an EC2 instance.
3. Move PostgreSQL to a managed PostgreSQL service (for example, your existing Supabase project) after verifying project suitability.
4. Add Amazon S3 for shared file uploads.
5. Store production credentials in AWS Secrets Manager and retrieve them using an EC2 IAM role.
6. Add an ALB and a second app instance only after the app uses shared database and file storage.

Do not expose PostgreSQL port 5432/5433 publicly. The Compose port mapping is intended for local development only.
