import { Router } from 'express';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import { HttpError, asyncHandler } from '../utils/http.js';

function getDateRange(period, dateInput) {
  const baseDate = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(baseDate.getTime())) throw new HttpError(400, 'Invalid report date.');
  const start = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate()));
  let end;
  if (period === 'daily') {
    end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
  } else if (period === 'weekly') {
    const day = start.getUTCDay() || 7;
    start.setUTCDate(start.getUTCDate() - day + 1);
    end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
  } else if (period === 'monthly') {
    start.setUTCDate(1);
    end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  } else {
    throw new HttpError(400, 'Period must be daily, weekly, or monthly.');
  }
  return { start, end };
}

const router = Router();

router.get('/dashboard', asyncHandler(async (req, res) => {
  const [totalProducts, lowStockItems, salesSummary] = await Promise.all([
    Product.countDocuments(),
    Product.find({
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    }).sort({ quantity: 1 }).lean(),
    Sale.aggregate([{ $group: { _id: null, transactions: { $sum: 1 }, revenue: { $sum: '$total' } } }]),
  ]);
  res.json({
    success: true,
    data: {
      totalProducts,
      totalSales: salesSummary[0]?.transactions || 0,
      revenue: Number((salesSummary[0]?.revenue || 0).toFixed(2)),
      lowStockCount: lowStockItems.length,
      lowStockItems,
    },
  });
}));

router.get('/', asyncHandler(async (req, res) => {
  const period = String(req.query.period || 'daily');
  const { start, end } = getDateRange(period, req.query.date ? String(req.query.date) : undefined);
  const [sales, topSellingProducts] = await Promise.all([
    Sale.find({ createdAt: { $gte: start, $lt: end } }).lean(),
    Sale.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: 5 },
      { $project: { _id: 0, productId: '$_id', name: 1, quantity: 1, revenue: 1 } },
    ]),
  ]);
  const revenue = sales.reduce((sum, sale) => sum + sale.total, 0);
  res.json({
    success: true,
    data: {
      period,
      start,
      end,
      revenue: Number(revenue.toFixed(2)),
      transactions: sales.length,
      topSellingProducts,
    },
  });
}));

export default router;

