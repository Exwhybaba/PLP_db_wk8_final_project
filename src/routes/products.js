import { Router } from 'express';
import pool from '../db.js';

const router = Router();

// List products with simple pagination
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 20)));
    const offset = (page - 1) * pageSize;

    const [rows] = await pool.query(
      'SELECT id, name, sku, description, price, stock, created_at FROM products ORDER BY id DESC LIMIT ? OFFSET ?',
      [pageSize, offset]
    );

    const [[{ total }]] = await pool.query('SELECT COUNT(*) as total FROM products');
    res.json({ page, pageSize, total, data: rows });
  } catch (err) { next(err); }
});

// Get a single product
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

// Create product
router.post('/', async (req, res, next) => {
  try {
    const { name, sku, description = null, price, stock = 0 } = req.body || {};
    if (!name || !sku || price == null) {
      return res.status(400).json({ error: 'Missing required fields: name, sku, price' });
    }
    const p = Number(price);
    const s = Number(stock);
    if (Number.isNaN(p) || p < 0) return res.status(400).json({ error: 'Invalid price' });
    if (Number.isNaN(s) || s < 0) return res.status(400).json({ error: 'Invalid stock' });

    const [result] = await pool.query(
      'INSERT INTO products (name, sku, description, price, stock) VALUES (?, ?, ?, ?, ?)',
      [name, sku, description, p, s]
    );
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'SKU must be unique' });
    }
    next(err);
  }
});

// Update product
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, sku, description, price, stock } = req.body || {};

    // Fetch to ensure exists
    const [existingRows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existingRows.length === 0) return res.status(404).json({ error: 'Product not found' });

    const payload = {
      name: name ?? existingRows[0].name,
      sku: sku ?? existingRows[0].sku,
      description: description ?? existingRows[0].description,
      price: price ?? existingRows[0].price,
      stock: stock ?? existingRows[0].stock
    };

    const p = Number(payload.price);
    const s = Number(payload.stock);
    if (Number.isNaN(p) || p < 0) return res.status(400).json({ error: 'Invalid price' });
    if (Number.isNaN(s) || s < 0) return res.status(400).json({ error: 'Invalid stock' });

    await pool.query(
      'UPDATE products SET name = ?, sku = ?, description = ?, price = ?, stock = ? WHERE id = ?',
      [payload.name, payload.sku, payload.description, p, s, id]
    );
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'SKU must be unique' });
    }
    next(err);
  }
});

// Delete product
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
    res.status(204).send();
  } catch (err) { next(err); }
});

export default router;

