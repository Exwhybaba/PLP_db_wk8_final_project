# E-commerce Store DB + CRUD API

This repository contains two parts for the assignment:

1) MySQL database schema (Question 1)
2) Node.js (Express) CRUD API for Products and Orders (Question 2)

## 1) Database Schema (MySQL)

- File: `sql/ecommerce_schema.sql`
- Creates database `ecommerce_db` with tables:
  - `users`, `categories`, `products`, `product_categories`, `addresses`, `orders`, `order_items`
- Includes constraints: PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, and CHECK constraints (for non-negative values)
- Models relationships:
  - One-to-Many: `users -> orders`, `users -> addresses`
  - Many-to-Many: `products <-> categories` via `product_categories`
  - Many-to-Many with payload: `orders <-> products` via `order_items`
- Contains optional seed data for quick testing

### Run the schema

Use a MySQL 8+ instance and run:

```sql
SOURCE sql/ecommerce_schema.sql;
```

Or from the CLI:

```bash
mysql -u root -p < sql/ecommerce_schema.sql
```

## 2) CRUD API (Node.js + Express)

### Features

- `Products`: Full CRUD (`GET /api/products`, `GET /api/products/:id`, `POST`, `PUT`, `DELETE`)
- `Orders`: Create with items, list, get by id, update status (`PATCH /api/orders/:id/status`)
- Uses MySQL via `mysql2/promise` with a connection pool

### Requirements

- Node.js 18+
- MySQL 8+

### Setup

1. Create the database by running `sql/ecommerce_schema.sql` on your MySQL server.
2. Copy `.env.example` to `.env` and set your database credentials.

```
cp .env.example .env
# then edit .env
```

3. Install dependencies and start the server

```bash
npm install
npm run dev    # for development with nodemon
# or
npm start      # for production
```

The API listens on `http://localhost:3000` by default.

### Environment Variables

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `PORT`

### API Endpoints

Base: `http://localhost:3000`

- `GET /` – health/info

Products
- `GET /api/products` – list with pagination (`page`, `pageSize` query params)
- `GET /api/products/:id` – fetch one
- `POST /api/products` – create `{ name, sku, description?, price, stock? }`
- `PUT /api/products/:id` – update any of the above
- `DELETE /api/products/:id` – delete

Orders
- `GET /api/orders` – list latest orders
- `GET /api/orders/:id` – get order with items
- `POST /api/orders` – create order

Request body example:

```json
{
  "userId": 1,
  "items": [
    { "productId": 1, "quantity": 1 },
    { "productId": 2, "quantity": 2 }
  ]
}
```

- `PATCH /api/orders/:id/status` – update order status

Request body example:

```json
{ "status": "PAID" }
```

### Notes

- The app assumes your MySQL already has the schema loaded and some data. You can use the seed data in the SQL file for quick testing.
- Errors return JSON with an `error` message and appropriate HTTP status.

### GitHub

To publish this project to GitHub:

```bash
# Initialize and push
git init
git add .
git commit -m "E-commerce DB schema and CRUD API"
# Create a new repo on GitHub, then:
git remote add origin https://github.com/<your-username>/ecommerce-api.git
git branch -M main
git push -u origin main
```

---

If you want this adapted to a different use case (Library, Student Records, Clinic Booking, etc.), I can generate the schema and endpoints accordingly.
