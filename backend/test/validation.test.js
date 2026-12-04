import test from 'node:test';
import assert from 'node:assert/strict';
import { inventorySchema, productUpdateSchema } from '../src/schemas/requests.js';

test('product update accepts editable fields without UI metadata', () => {
  const result = productUpdateSchema.safeParse({
    name: 'Updated Shirt',
    quantity: 12,
    reorderLevel: 4,
  });
  assert.equal(result.success, true);
});

test('product update rejects UI-only fields in the API payload', () => {
  const result = productUpdateSchema.safeParse({ quantity: 12, id: 'product-id', mode: 'edit' });
  assert.equal(result.success, false);
});

test('inventory adjustment accepts whole-number changes and rejects fractions or zero', () => {
  assert.equal(inventorySchema.safeParse({ change: 5 }).success, true);
  assert.equal(inventorySchema.safeParse({ change: -2 }).success, true);
  assert.equal(inventorySchema.safeParse({ change: 1.5 }).success, false);
  assert.equal(inventorySchema.safeParse({ change: 0 }).success, false);
});
