import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// Helper to create orders in a transaction
async function createOrder({ userId, items }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Create base order with 0 total
    const [orderResult] = await conn.query(
      'INSERT INTO orders (user_id, status, total_amount) VALUES (?, "PENDING", 0.00)',
      [userId]
    );
    const orderId = orderResult.insertId;

    // Insert items: fetch product price for each item
    for (const it of items) {
      const productId = Number(it.productId);
      const qty = Number(it.quantity);
      if (!productId || !qty || qty <= 0) {
        throw Object.assign(new Error('Invalid item payload'), { status: 400 });
      }
      const [[product]] = await conn.query('SELECT id, price, stock FROM products WHERE id = ?', [productId]);
      if (!product) throw Object.assign(new Error(`Product ${productId} not found`), { status: 404 });
      if (product.stock < qty) throw Object.assign(new Error(`Insufficient stock for product ${productId}`), { status: 400 });

      // Reserve stock (simple decrement)
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, productId]);
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, productId, qty, product.price]
      );
    }

    // Calculate total
    const [[{ total }]] = await conn.query(
      'SELECT SUM(quantity * unit_price) AS total FROM order_items WHERE order_id = ?',
      [orderId]
    );
    await conn.query('UPDATE orders SET total_amount = ? WHERE id = ?', [total || 0, orderId]);

    await conn.commit();
    const [[order]] = await conn.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [orderItems] = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    return { order, items: orderItems };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// List orders (basic, latest first)
router.get('/', async (req, res, next) => {
  try {
    const [orders] = await pool.query('SELECT * FROM orders ORDER BY id DESC LIMIT 100');
    res.json(orders);
  } catch (err) { next(err); }
});

// Get order with items
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [[order]] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [id]);
    res.json({ order, items });
  } catch (err) { next(err); }
});

// Create order
router.post('/', async (req, res, next) => {
  try {
    const { userId, items } = req.body || {};
    if (!userId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'userId and non-empty items[] are required' });
    }
    // Validate user exists
    const [[user]] = await pool.query('SELECT id FROM users WHERE id = ?', [Number(userId)]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const data = await createOrder({ userId: user.id, items });
    res.status(201).json(data);
  } catch (err) { next(err); }
});

// Update order status only (simple example)
router.patch('/:id/status', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const allowed = new Set(['PENDING', 'PAID', 'SHIPPED', 'CANCELLED']);
    if (!allowed.has(status)) return res.status(400).json({ error: 'Invalid status' });
    const [result] = await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Order not found' });
    const [[order]] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    res.json(order);
  } catch (err) { next(err); }
});

export default router;

