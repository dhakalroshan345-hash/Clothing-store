export function isValidBarcode(value) {
  return typeof value === 'string' && /^[A-Za-z0-9-]{3,32}$/.test(value.trim());
}

export function calculateDiscount(subtotal, percentage) {
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new RangeError('Subtotal must be a non-negative number.');
  }
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    throw new RangeError('Discount percentage must be between 0 and 100.');
  }
  const discount = Math.round(subtotal * percentage) / 100;
  return { discount: Number(discount.toFixed(2)), total: Number((subtotal - discount).toFixed(2)) };
}

export function calculateLoyaltyPoints(amount) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError('Amount must be a non-negative number.');
  }
  return Math.floor(amount / 10);
}

export function deductStock(currentQuantity, requestedQuantity) {
  if (!Number.isInteger(currentQuantity) || currentQuantity < 0) {
    throw new RangeError('Current quantity must be a non-negative integer.');
  }
  if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) {
    throw new RangeError('Requested quantity must be a positive integer.');
  }
  if (requestedQuantity > currentQuantity) {
    throw new RangeError('Insufficient stock.');
  }
  return currentQuantity - requestedQuantity;
}

export function generateReceipt({ saleId, items, subtotal, discount, total, pointsEarned, createdAt }) {
  const timestamp = new Date(createdAt);
  if (Number.isNaN(timestamp.getTime())) {
    throw new RangeError('Receipt date must be valid.');
  }
  return {
    receiptNumber: `RCP-${timestamp.getTime()}-${String(saleId).slice(-6).toUpperCase()}`,
    items,
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    total: Number(total.toFixed(2)),
    pointsEarned,
    createdAt: timestamp,
  };
}

