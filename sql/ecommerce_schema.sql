-- E-commerce Store Database Schema (MySQL)
-- Deliverable for Question 1

-- Drop and create database for a clean setup (optional)
-- USE WITH CAUTION IN PRODUCTION ENVIRONMENTS
DROP DATABASE IF EXISTS ecommerce_db;
CREATE DATABASE ecommerce_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE ecommerce_db;

-- Users table
CREATE TABLE users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE categories (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

-- Products table
CREATE TABLE products (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  sku VARCHAR(64) NOT NULL UNIQUE,
  description TEXT NULL,
  price DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_products_price CHECK (price >= 0),
  CONSTRAINT chk_products_stock CHECK (stock >= 0)
);

-- Product-Categories (Many-to-Many)
CREATE TABLE product_categories (
  product_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (product_id, category_id),
  CONSTRAINT fk_pc_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pc_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- Addresses (One-to-Many: user -> addresses)
CREATE TABLE addresses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  addr_type ENUM('SHIPPING','BILLING') NOT NULL,
  line1 VARCHAR(150) NOT NULL,
  line2 VARCHAR(150) NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL,
  CONSTRAINT fk_addresses_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- Orders (Many-to-One: orders -> users)
CREATE TABLE orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  status ENUM('PENDING','PAID','SHIPPED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_orders_total CHECK (total_amount >= 0),
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Order Items (Many-to-Many with payload: orders <-> products)
CREATE TABLE order_items (
  order_id BIGINT UNSIGNED NOT NULL,
  product_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (order_id, product_id),
  CONSTRAINT chk_oi_quantity CHECK (quantity > 0),
  CONSTRAINT chk_oi_unit_price CHECK (unit_price >= 0),
  CONSTRAINT fk_oi_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_oi_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Useful indexes
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_oi_product ON order_items(product_id);

-- Sample seed data (optional) to quickly test
INSERT INTO users (full_name, email) VALUES
('Alice Example', 'alice@example.com'),
('Bob Buyer', 'bob@example.com');

INSERT INTO categories (name) VALUES ('Books'), ('Electronics');

INSERT INTO products (name, sku, description, price, stock) VALUES
('Intro to Databases', 'BOOK-DB-001', 'A great book about DBs', 29.99, 100),
('Wireless Mouse', 'ELEC-MOU-123', 'Ergonomic wireless mouse', 15.50, 200);

INSERT INTO product_categories (product_id, category_id)
SELECT p.id, c.id FROM products p, categories c
WHERE (p.sku = 'BOOK-DB-001' AND c.name = 'Books')
   OR (p.sku = 'ELEC-MOU-123' AND c.name = 'Electronics');

-- Example order (Alice buys 1 book and 2 mice)
INSERT INTO orders (user_id, status, total_amount)
VALUES ((SELECT id FROM users WHERE email='alice@example.com'), 'PENDING', 0.00);

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.id, p.id, 1, p.price
FROM orders o
JOIN products p ON p.sku = 'BOOK-DB-001'
WHERE o.user_id = (SELECT id FROM users WHERE email='alice@example.com')
ORDER BY o.id DESC LIMIT 1;

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.id, p.id, 2, p.price
FROM orders o
JOIN products p ON p.sku = 'ELEC-MOU-123'
WHERE o.user_id = (SELECT id FROM users WHERE email='alice@example.com')
ORDER BY o.id DESC LIMIT 1;

-- Recalculate the order total from items
UPDATE orders o
JOIN (
  SELECT order_id, SUM(quantity * unit_price) AS total
  FROM order_items
  GROUP BY order_id
) x ON x.order_id = o.id
SET o.total_amount = x.total;

