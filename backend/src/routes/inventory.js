import { Router } from 'express';
import Product from '../models/Product.js';
import { inventorySchema } from '../schemas/requests.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const products = await Product.find().sort({ quantity: 1, name: 1 }).lean();
  res.json({
    success: true,
    data: products.map((product) => ({
      ...product,
      status: product.quantity <= product.reorderLevel ? 'low' : 'in-stock',
    })),
  });
}));

router.patch('/:id', validateBody(inventorySchema), asyncHandler(async (req, res) => {
  const { change } = req.validatedBody;
  const filter = { _id: req.params.id };
  if (change < 0) filter.quantity = { $gte: Math.abs(change) };

  const product = await Product.findOneAndUpdate(filter, { $inc: { quantity: change } }, {
    new: true,
    runValidators: true,
  });
  if (product) {
    return res.json({
      success: true,
      data: { ...product.toObject(), status: product.quantity <= product.reorderLevel ? 'low' : 'in-stock' },
    });
  }

  const exists = await Product.exists({ _id: req.params.id });
  if (!exists) throw new HttpError(404, 'Product not found.');
  throw new HttpError(409, 'Insufficient stock for this deduction.');
}));

export default router;

