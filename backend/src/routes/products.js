import { Router } from 'express';
import Product from '../models/Product.js';
import { productSchema, productUpdateSchema } from '../schemas/requests.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.search) {
    const search = String(req.query.search).trim();
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { barcode: { $regex: search, $options: 'i' } },
      { category: { $regex: search, $options: 'i' } },
    ];
  }
  const products = await Product.find(filter).sort({ name: 1 }).lean();
  res.json({ success: true, data: products });
}));

router.get('/barcode/:barcode', asyncHandler(async (req, res) => {
  const barcode = req.params.barcode.trim();
  if (!/^[A-Za-z0-9-]{3,32}$/.test(barcode)) {
    throw new HttpError(400, 'Invalid barcode. Use 3-32 letters, numbers, or hyphens.');
  }
  const product = await Product.findOne({ barcode }).lean();
  if (!product) throw new HttpError(404, 'No product was found for that barcode.');
  res.json({ success: true, data: product });
}));

router.post('/', validateBody(productSchema), asyncHandler(async (req, res) => {
  const product = await Product.create(req.validatedBody);
  res.status(201).json({ success: true, data: product });
}));

router.patch('/:id', validateBody(productUpdateSchema), asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.validatedBody, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ success: true, data: product });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found.');
  res.json({ success: true, data: { id: product.id } });
}));

export default router;

