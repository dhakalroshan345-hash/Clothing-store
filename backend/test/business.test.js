import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDiscount,
  calculateLoyaltyPoints,
  deductStock,
  generateReceipt,
  isValidBarcode,
} from '../src/utils/business.js';

test('barcode validation accepts supported letters, digits, and hyphens', () => {
  assert.equal(isValidBarcode('TSH-1001'), true);
  assert.equal(isValidBarcode('ab'), false);
  assert.equal(isValidBarcode('bad code'), false);
});

test('discount calculation applies a percentage and rejects out-of-range values', () => {
  assert.deepEqual(calculateDiscount(80, 15), { discount: 12, total: 68 });
  assert.throws(() => calculateDiscount(80, 101), RangeError);
  assert.throws(() => calculateDiscount(80, -1), RangeError);
});

test('loyalty points award one point for each complete ten dollars spent', () => {
  assert.equal(calculateLoyaltyPoints(29.99), 2);
  assert.equal(calculateLoyaltyPoints(10), 1);
});

test('stock deduction rejects overselling and invalid quantities', () => {
  assert.equal(deductStock(8, 3), 5);
  assert.throws(() => deductStock(2, 3), /Insufficient stock/);
  assert.throws(() => deductStock(2, 0), RangeError);
});

test('receipt generation returns a stable printable shape', () => {
  const receipt = generateReceipt({
    saleId: '0123456789abcdef01234567',
    items: [{ name: 'Shirt', quantity: 1, lineTotal: 20 }],
    subtotal: 20,
    discount: 2,
    total: 18,
    pointsEarned: 1,
    createdAt: '2025-01-01T10:00:00.000Z',
  });
  assert.equal(receipt.receiptNumber, 'RCP-1735725600000-234567');
  assert.equal(receipt.total, 18);
  assert.equal(receipt.items.length, 1);
  assert.throws(() => generateReceipt({ createdAt: 'invalid' }), RangeError);
});

