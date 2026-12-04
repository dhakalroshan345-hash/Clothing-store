import { Router } from 'express';
import Product from '../models/Product.js';
import { quoteSchema } from '../schemas/requests.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { calculateDiscount } from '../utils/business.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/quote', validateBody(quoteSchema), asyncHandler(async (req, res) => {
  const grouped = new Map();
  for (const item of req.validatedBody.items) {
    grouped.set(item.productId, (grouped.get(item.productId) || 0) + item.quantity);
  }

  const products = await Product.find({ _id: { $in: [...grouped.keys()] } }).lean();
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
      productId: product._id,
      name: product.name,
      barcode: product.barcode,
      quantity,
      unitPrice: product.sellingPrice,
      lineTotal: Number((quantity * product.sellingPrice).toFixed(2)),
    };
  });
  const subtotal = Number(items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  const { discount, total } = calculateDiscount(subtotal, req.validatedBody.discountPercentage);
  res.json({ success: true, data: { items, subtotal, discount, total } });
}));

export default router;

