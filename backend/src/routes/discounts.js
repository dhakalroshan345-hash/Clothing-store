import { Router } from 'express';
import Discount from '../models/Discount.js';
import { discountSchema } from '../schemas/requests.js';
import { asyncHandler } from '../utils/http.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const discounts = await Discount.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: discounts });
}));

router.post('/', validateBody(discountSchema), asyncHandler(async (req, res) => {
  const discount = await Discount.create(req.validatedBody);
  res.status(201).json({ success: true, data: discount });
}));

export default router;

