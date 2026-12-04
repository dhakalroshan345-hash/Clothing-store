import { Router } from 'express';
import { paymentSchema } from '../schemas/requests.js';
import { asyncHandler } from '../utils/http.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

router.post('/simulate', validateBody(paymentSchema), asyncHandler(async (req, res) => {
  const { method, simulateOutcome } = req.validatedBody;
  const successful = method === 'cash' || simulateOutcome === 'success';
  if (!successful) {
    return res.status(402).json({
      success: false,
      error: { message: 'Payment simulation declined.', details: { paymentStatus: 'failure', method } },
    });
  }
  res.json({
    success: true,
    data: {
      method,
      status: 'success',
      transactionReference: `SIM-${Date.now()}`,
      message: 'Payment simulation approved.',
      simulated: method !== 'cash',
    },
  });
}));

export default router;

