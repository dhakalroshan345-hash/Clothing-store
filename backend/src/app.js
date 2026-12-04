import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cartRoutes from './routes/cart.js';
import customersRoutes from './routes/customers.js';
import discountsRoutes from './routes/discounts.js';
import inventoryRoutes from './routes/inventory.js';
import paymentsRoutes from './routes/payments.js';
import productsRoutes from './routes/products.js';
import reportsRoutes from './routes/reports.js';
import salesRoutes from './routes/sales.js';
import testingRoutes from './routes/testing.js';
import { errorHandler, notFound } from './middleware/errors.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/products', productsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/discounts', discountsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/testing', testingRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;

