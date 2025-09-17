import express from 'express';
import morgan from 'morgan';

import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';

const app = express();

app.use(morgan('dev'));
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({
    name: 'E-commerce API',
    status: 'ok',
    docs: '/api'
  });
});

app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

export default app;

