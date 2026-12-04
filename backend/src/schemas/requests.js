import { z } from 'zod';
import { isValidBarcode } from '../utils/business.js';

const productFields = {
  name: z.string().trim().min(1).max(120),
  barcode: z.string().trim().refine(isValidBarcode, 'Barcode must be 3-32 letters, numbers, or hyphens.'),
  category: z.string().trim().min(1).max(80),
  fabricType: z.string().trim().min(1).max(80),
  costPrice: z.number().finite().min(0),
  sellingPrice: z.number().finite().min(0),
  quantity: z.number().int().min(0),
  reorderLevel: z.number().int().min(0),
};

export const productSchema = z.object(productFields).strict();
export const productUpdateSchema = productSchema.partial().refine((value) => Object.keys(value).length > 0, {
  message: 'At least one product field is required.',
});
export const inventorySchema = z.object({
  change: z.number().int().refine((value) => value !== 0, 'Change cannot be zero.'),
}).strict();
export const quoteSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive(),
  }).strict()).min(1),
  discountPercentage: z.number().finite().min(0).max(100).default(0),
}).strict();
export const checkoutSchema = quoteSchema.extend({
  discountName: z.string().trim().max(80).optional().default(''),
  paymentMethod: z.enum(['cash', 'esewa', 'khalti']),
  simulateOutcome: z.enum(['success', 'failure']).optional().default('success'),
  customer: z.object({
    name: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(3).max(30),
  }).strict().optional(),
});
export const customerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(3).max(30),
}).strict();
export const discountSchema = z.object({
  name: z.string().trim().min(1).max(80),
  percentage: z.number().finite().min(0).max(100),
  active: z.boolean().optional().default(true),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
}).strict();
export const paymentSchema = z.object({
  method: z.enum(['cash', 'esewa', 'khalti']),
  simulateOutcome: z.enum(['success', 'failure']).optional().default('success'),
}).strict();

