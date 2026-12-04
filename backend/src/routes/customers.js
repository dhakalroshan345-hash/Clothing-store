import { Router } from 'express';
import Customer from '../models/Customer.js';
import Sale from '../models/Sale.js';
import { customerSchema } from '../schemas/requests.js';
import { HttpError, asyncHandler } from '../utils/http.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const customers = await Customer.find().sort({ name: 1 }).lean();
  res.json({ success: true, data: customers });
}));

router.get('/:id/history', asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id).lean();
  if (!customer) throw new HttpError(404, 'Customer not found.');
  const sales = await Sale.find({ customer: customer._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { customer, sales } });
}));

router.post('/', validateBody(customerSchema), asyncHandler(async (req, res) => {
  const customer = await Customer.create(req.validatedBody);
  res.status(201).json({ success: true, data: customer });
}));

export default router;

