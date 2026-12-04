import mongoose from 'mongoose';
import { Router } from 'express';
import Customer from '../models/Customer.js';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import { checkoutSchema } from '../schemas/requests.js';
import { calculateDiscount, calculateLoyaltyPoints, generateReceipt } from '../utils/business.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const sales = await Sale.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json({ success: true, data: sales });
}));

router.post('/checkout', validateBody(checkoutSchema), asyncHandler(async (req, res) => {
  const input = req.validatedBody;
  if (input.paymentMethod !== 'cash' && input.simulateOutcome === 'failure') {
    return res.status(402).json({
      success: false,
      error: { message: 'Payment simulation declined.', details: { paymentStatus: 'failure' } },
    });
  }

  const grouped = new Map();
  for (const item of input.items) {
    grouped.set(item.productId, (grouped.get(item.productId) || 0) + item.quantity);
  }
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const products = await Product.find({ _id: { $in: [...grouped.keys()] } }).session(session);
      if (products.length !== grouped.size) throw new HttpError(404, 'One or more cart products do not exist.');

      const items = products.map((product) => {
        const quantity = grouped.get(String(product._id));
        if (quantity > product.quantity) {
          throw new HttpError(409, `Insufficient stock for ${product.name}.`, {
            available: product.quantity,
            requested: quantity,
          });
        }
        return {
          product: product._id,
          name: product.name,
          barcode: product.barcode,
          quantity,
          unitPrice: product.sellingPrice,
          lineTotal: Number((quantity * product.sellingPrice).toFixed(2)),
        };
      });
      const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
      const { discount, total } = calculateDiscount(subtotal, input.discountPercentage);

      for (const item of items) {
        const update = await Product.updateOne(
          { _id: item.product, quantity: { $gte: item.quantity } },
          { $inc: { quantity: -item.quantity } },
          { session }
        );
        if (update.modifiedCount !== 1) {
          throw new HttpError(409, `Insufficient stock for ${item.name}.`);
        }
      }

      let customer = null;
      if (input.customer) {
        customer = await Customer.findOneAndUpdate(
          { phone: input.customer.phone },
          { $setOnInsert: { name: input.customer.name, phone: input.customer.phone } },
          { new: true, upsert: true, runValidators: true, session }
        );
      }
      const pointsEarned = customer ? calculateLoyaltyPoints(total) : 0;
      if (customer && pointsEarned > 0) {
        customer.loyaltyPoints += pointsEarned;
        await customer.save({ session });
      }

      const saleId = new mongoose.Types.ObjectId();
      const createdAt = new Date();
      const receipt = generateReceipt({
        saleId,
        items: items.map(({ product, ...item }) => ({ productId: product, ...item })),
        subtotal,
        discount,
        total,
        pointsEarned,
        createdAt,
      });
      const [sale] = await Sale.create([{
        _id: saleId,
        receiptNumber: receipt.receiptNumber,
        customer: customer?._id || null,
        customerName: customer?.name || 'Walk-in customer',
        customerPhone: customer?.phone || '',
        items,
        subtotal,
        discountName: input.discountName,
        discountPercentage: input.discountPercentage,
        discountAmount: discount,
        total,
        pointsEarned,
        paymentMethod: input.paymentMethod,
        createdAt,
        updatedAt: createdAt,
      }], { session });

      result = {
        sale: sale.toObject(),
        receipt: { ...receipt, customerName: sale.customerName, customerPhone: sale.customerPhone },
        customer: customer?.toObject() || null,
      };
    });
  } finally {
    await session.endSession();
  }

  res.status(201).json({ success: true, data: result });
}));

export default router;

