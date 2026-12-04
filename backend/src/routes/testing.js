import { Router } from 'express';
import { inventorySchema, productUpdateSchema } from '../schemas/requests.js';
import {
  calculateDiscount,
  calculateLoyaltyPoints,
  deductStock,
  generateReceipt,
  isValidBarcode,
} from '../utils/business.js';

const router = Router();

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertThrows(callback, pattern) {
  try {
    callback();
  } catch (error) {
    assert(pattern.test(error.message), `Unexpected error: ${error.message}`);
    return;
  }
  throw new Error('Expected the operation to throw, but it succeeded.');
}

function runCase(id, objective, expected, operation) {
  try {
    const actual = operation();
    return { id, objective, expected, actual, status: 'Pass' };
  } catch (error) {
    return { id, objective, expected, actual: error.message, status: 'Fail' };
  }
}

router.get('/run', (req, res) => {
  const cases = [
    runCase('UT-01', 'Validate barcode format', 'Supported barcode accepted; malformed values rejected.', () => {
      assert(isValidBarcode('TSH-1001'), 'Expected supported barcode to be valid.');
      assert(!isValidBarcode('ab') && !isValidBarcode('bad code'), 'Expected malformed barcodes to be invalid.');
      return 'Valid and invalid barcode examples behaved as expected.';
    }),
    runCase('UT-02', 'Calculate discount and enforce bounds', '$80 at 15% gives $12 discount and $68 total; invalid bounds throw.', () => {
      const result = calculateDiscount(80, 15);
      assert(result.discount === 12 && result.total === 68, 'Discount calculation returned an unexpected total.');
      assertThrows(() => calculateDiscount(80, -1), /between 0 and 100/);
      assertThrows(() => calculateDiscount(80, 101), /between 0 and 100/);
      return '15% discount is $12; total is $68; -1% and 101% rejected.';
    }),
    runCase('UT-03', 'Calculate customer loyalty points', 'One point per complete $10 spent.', () => {
      assert(calculateLoyaltyPoints(10) === 1, 'Expected one point at $10.');
      assert(calculateLoyaltyPoints(29.99) === 2, 'Expected two points at $29.99.');
      return '$10 earned 1 point; $29.99 earned 2 points.';
    }),
    runCase('UT-04', 'Deduct stock safely', 'Valid deduction succeeds; overselling and zero requests are rejected.', () => {
      assert(deductStock(8, 3) === 5, 'Expected stock to become 5.');
      assertThrows(() => deductStock(2, 3), /Insufficient stock/);
      assertThrows(() => deductStock(2, 0), /positive integer/);
      return 'Stock 8 - 3 = 5; overselling and zero deduction rejected.';
    }),
    runCase('UT-05', 'Generate receipt data', 'Valid receipt contains a stable number and correct total; invalid date is rejected.', () => {
      const receipt = generateReceipt({
        saleId: '0123456789abcdef01234567',
        items: [{ name: 'Shirt', quantity: 1, lineTotal: 20 }],
        subtotal: 20,
        discount: 2,
        total: 18,
        pointsEarned: 1,
        createdAt: '2025-01-01T10:00:00.000Z',
      });
      assert(receipt.receiptNumber === 'RCP-1735725600000-234567', 'Receipt number mismatch.');
      assert(receipt.total === 18 && receipt.items.length === 1, 'Receipt totals/items mismatch.');
      assertThrows(() => generateReceipt({ createdAt: 'invalid' }), /date must be valid/);
      return 'Receipt number, item, $18 total, and invalid-date handling verified.';
    }),
    runCase('UT-06', 'Validate product edit request shape', 'Valid product fields accepted; UI-only id/mode fields rejected.', () => {
      assert(productUpdateSchema.safeParse({ quantity: 12, reorderLevel: 4 }).success, 'Valid edit fields were rejected.');
      assert(!productUpdateSchema.safeParse({ quantity: 12, id: 'ui-id', mode: 'edit' }).success, 'UI-only fields were accepted.');
      return 'Valid edit accepted; id/mode metadata correctly rejected by the API schema.';
    }),
    runCase('UT-07', 'Validate inventory adjustments', 'Whole-number increase/decrease accepted; fractional and zero changes rejected.', () => {
      assert(inventorySchema.safeParse({ change: 5 }).success, 'Valid increase was rejected.');
      assert(inventorySchema.safeParse({ change: -2 }).success, 'Valid decrease was rejected.');
      assert(!inventorySchema.safeParse({ change: 1.5 }).success, 'Fractional change was accepted.');
      assert(!inventorySchema.safeParse({ change: 0 }).success, 'Zero change was accepted.');
      return 'Integer changes accepted; fractional and zero changes rejected.';
    }),
  ];

  const passed = cases.filter((item) => item.status === 'Pass').length;
  res.json({
    success: passed === cases.length,
    data: {
      suite: 'Backend unit checks',
      executedAt: new Date().toISOString(),
      summary: { total: cases.length, passed, failed: cases.length - passed },
      cases,
      note: 'These checks execute the backend business functions and request schemas. They do not modify MongoDB data.',
    },
  });
});

export default router;
