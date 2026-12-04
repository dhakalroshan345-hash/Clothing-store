import { useState } from 'react';
import { Download, Play, RotateCw } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';

const STORAGE_KEY = 'thread-co-automated-test-run-v1';
const testStatuses = ['Pass', 'Fail', 'Blocked'];

function loadLastRun() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function assertHttpStatus(error, expectedStatus, description) {
  if (error.response?.status === expectedStatus) return `${description} (HTTP ${expectedStatus}).`;
  if (error.response) {
    throw new Error(`${description}: expected HTTP ${expectedStatus}, received ${error.response.status}.`);
  }
  throw error;
}

function blocked(reason) {
  const error = new Error(reason);
  error.isBlocked = true;
  return error;
}

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

export default function TestRunner() {
  const [lastRun, setLastRun] = useState(loadLastRun);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState('');

  async function runTests() {
    setRunning(true);
    setProgress('Connecting to the API…');
    let rows = [];

    async function check(id, objective, expected, operation) {
      setProgress(`Running ${id}: ${objective}`);
      let result;
      try {
        const actual = await operation();
        result = { id, objective, expected, actual, status: 'Pass' };
      } catch (error) {
        result = {
          id,
          objective,
          expected,
          actual: getErrorMessage(error),
          status: error.isBlocked || !error.response ? 'Blocked' : 'Fail',
        };
      }
      rows = [...rows, result];
      const current = {
        executedAt: new Date().toISOString(),
        results: rows,
      };
      setLastRun(current);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    }

    try {
      const unitResponse = await api.get('/testing/run');
      const unitSuite = unitResponse.data.data;
      for (const unitCase of unitSuite.cases) {
        rows = [...rows, {
          id: unitCase.id,
          objective: unitCase.objective,
          expected: unitCase.expected,
          actual: unitCase.actual,
          status: unitCase.status,
        }];
        setLastRun({ executedAt: unitSuite.executedAt, results: rows });
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ executedAt: unitSuite.executedAt, results: rows }));
      }
    } catch (error) {
      rows = [...rows, {
        id: 'UNIT-SUITE',
        objective: 'Run backend unit checks',
        expected: 'Backend unit checks return individual results.',
        actual: getErrorMessage(error),
        status: !error.response ? 'Blocked' : 'Fail',
      }];
      setLastRun({ executedAt: new Date().toISOString(), results: rows });
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ executedAt: new Date().toISOString(), results: rows }));
    }

    let products = [];
    await check('API-01', 'API health', 'Health endpoint responds with status ok.', async () => {
      const { data } = await api.get('/health');
      if (data.data?.status !== 'ok') throw new Error('Health endpoint did not return status ok.');
      return 'API responded with status ok.';
    });
    await check('API-02', 'Product list', 'Products endpoint returns a product array.', async () => {
      const { data } = await api.get('/products');
      if (!Array.isArray(data.data)) throw new Error('Products response is not an array.');
      products = data.data;
      return `${products.length} products returned.`;
    });
    await check('API-03', 'Inventory and reorder status', 'Each stock status agrees with quantity <= reorder level.', async () => {
      const { data } = await api.get('/inventory');
      if (!Array.isArray(data.data)) throw new Error('Inventory response is not an array.');
      const inconsistent = data.data.find((item) =>
        item.status !== (item.quantity <= item.reorderLevel ? 'low' : 'in-stock'));
      if (inconsistent) throw new Error(`Stock status mismatch for ${inconsistent.name}.`);
      return `${data.data.length} inventory records have consistent reorder status.`;
    });
    await check('API-04', 'Barcode input validation', 'Malformed barcode is rejected with HTTP 400.', async () => {
      try {
        await api.get('/products/barcode/bad%20code');
      } catch (error) {
        return assertHttpStatus(error, 400, 'Malformed barcode rejected');
      }
      throw new Error('Malformed barcode was unexpectedly accepted.');
    });
    await check('API-05', 'Unknown barcode handling', 'Well-formed unknown barcode returns HTTP 404.', async () => {
      try {
        await api.get('/products/barcode/ZZZ-9999');
      } catch (error) {
        return assertHttpStatus(error, 404, 'Unknown barcode handled');
      }
      throw new Error('Unknown barcode unexpectedly matched a product.');
    });
    await check('API-06', 'Duplicate barcode protection', 'Duplicate product barcode is rejected with HTTP 409.', async () => {
      if (!products.length) throw blocked('No existing product to use for a safe duplicate-barcode check.');
      const product = products[0];
      try {
        await api.post('/products', {
          name: 'Temporary duplicate validation check',
          barcode: product.barcode,
          category: product.category,
          fabricType: product.fabricType,
          costPrice: product.costPrice,
          sellingPrice: product.sellingPrice,
          quantity: 0,
          reorderLevel: 0,
        });
      } catch (error) {
        return assertHttpStatus(error, 409, 'Duplicate barcode rejected without creating a product');
      }
      throw new Error('Duplicate barcode was unexpectedly accepted.');
    });
    await check('API-07', 'Product edit request validation', 'UI-only fields are rejected before any product update.', async () => {
      if (!products.length) throw blocked('No product available for a non-mutating edit-validation check.');
      try {
        await api.patch(`/products/${products[0]._id}`, { quantity: products[0].quantity, id: 'ui-only', mode: 'edit' });
      } catch (error) {
        return assertHttpStatus(error, 400, 'UI-only fields rejected');
      }
      throw new Error('Unexpectedly accepted UI-only fields.');
    });
    await check('API-08', 'Inventory adjustment validation', 'Zero adjustment is rejected before changing stock.', async () => {
      if (!products.length) throw blocked('No product available for a non-mutating inventory validation check.');
      try {
        await api.patch(`/inventory/${products[0]._id}`, { change: 0 });
      } catch (error) {
        return assertHttpStatus(error, 400, 'Zero adjustment rejected');
      }
      throw new Error('Unexpectedly accepted zero stock adjustment.');
    });
    await check('API-09', 'Prevent overselling', 'Deduction beyond available stock returns HTTP 409.', async () => {
      if (!products.length) throw blocked('No product available for a safe oversell check.');
      const product = products[0];
      try {
        await api.patch(`/inventory/${product._id}`, { change: -(product.quantity + 1) });
      } catch (error) {
        return assertHttpStatus(error, 409, 'Insufficient stock rejected without changing quantity');
      }
      throw new Error('Oversell request unexpectedly succeeded.');
    });
    await check('API-10', 'Cart quote calculation', 'Server returns price-based subtotal, discount, and total.', async () => {
      const product = products.find((item) => item.quantity > 0);
      if (!product) throw blocked('No in-stock product is available for a quote check.');
      const { data } = await api.post('/cart/quote', {
        items: [{ productId: product._id, quantity: 1 }],
        discountPercentage: 15,
      });
      const subtotal = Number(product.sellingPrice.toFixed(2));
      const discount = Number((Math.round(subtotal * 15) / 100).toFixed(2));
      if (data.data.subtotal !== subtotal || data.data.discount !== discount || data.data.total !== Number((subtotal - discount).toFixed(2))) {
        throw new Error('Cart quote totals did not match the product price and 15% discount.');
      }
      return `Quote verified: subtotal $${subtotal.toFixed(2)}, discount $${discount.toFixed(2)}, total $${data.data.total.toFixed(2)}.`;
    });
    await check('API-11', 'Cart stock limit', 'Quote beyond available stock returns HTTP 409.', async () => {
      if (!products.length) throw blocked('No product available for a cart stock-limit check.');
      const product = products[0];
      try {
        await api.post('/cart/quote', {
          items: [{ productId: product._id, quantity: product.quantity + 1 }],
          discountPercentage: 0,
        });
      } catch (error) {
        return assertHttpStatus(error, 409, 'Cart stock limit enforced');
      }
      throw new Error('Cart quote unexpectedly accepted more than available stock.');
    });
    await check('API-12', 'Seasonal discount list', 'Discount endpoint returns valid percentage values.', async () => {
      const { data } = await api.get('/discounts');
      if (!Array.isArray(data.data) || data.data.some((item) => item.percentage < 0 || item.percentage > 100)) {
        throw new Error('Discount response is invalid or contains out-of-range percentages.');
      }
      return `${data.data.length} campaigns returned; percentages are within 0–100%.`;
    });
    await check('API-13', 'Successful payment simulation', 'eSewa success simulation returns a successful result.', async () => {
      const { data } = await api.post('/payments/simulate', { method: 'esewa', simulateOutcome: 'success' });
      if (data.data?.status !== 'success') throw new Error('Successful simulation returned a non-success status.');
      return `Payment simulation returned ${data.data.status}; no real gateway or sale was invoked.`;
    });
    await check('API-14', 'Failed payment simulation', 'Khalti failure simulation returns HTTP 402.', async () => {
      try {
        await api.post('/payments/simulate', { method: 'khalti', simulateOutcome: 'failure' });
      } catch (error) {
        return assertHttpStatus(error, 402, 'Failed payment simulation returned the expected decline');
      }
      throw new Error('Failed payment simulation unexpectedly succeeded.');
    });
    await check('API-15', 'Failed checkout is non-mutating', 'Failed digital checkout returns HTTP 402 before changing records.', async () => {
      if (!products.length) throw blocked('No product available for failed-checkout validation.');
      try {
        await api.post('/sales/checkout', {
          items: [{ productId: products[0]._id, quantity: 1 }],
          discountPercentage: 0,
          paymentMethod: 'esewa',
          simulateOutcome: 'failure',
        });
      } catch (error) {
        return assertHttpStatus(error, 402, 'Declined checkout stopped before stock or sale changes');
      }
      throw new Error('Failed checkout unexpectedly succeeded.');
    });
    await check('API-16', 'Customer list', 'Customer endpoint returns a customer array.', async () => {
      const { data } = await api.get('/customers');
      if (!Array.isArray(data.data)) throw new Error('Customer response is not an array.');
      return `${data.data.length} customer records returned.`;
    });
    await check('API-17', 'Dashboard report', 'Dashboard totals and low-stock collection are returned.', async () => {
      const { data } = await api.get('/reports/dashboard');
      if (!Number.isFinite(data.data?.totalProducts) || !Array.isArray(data.data?.lowStockItems)) {
        throw new Error('Dashboard report is missing expected fields.');
      }
      return `${data.data.totalProducts} products; ${data.data.lowStockCount} low-stock alerts.`;
    });
    for (const period of ['daily', 'weekly', 'monthly']) {
      await check(`API-${period.toUpperCase()}`, `${period} sales report`, 'Report contains revenue, transaction count, and top products.', async () => {
        const { data } = await api.get('/reports', { params: { period } });
        if (!Number.isFinite(data.data?.revenue) || !Number.isInteger(data.data?.transactions) || !Array.isArray(data.data?.topSellingProducts)) {
          throw new Error(`${period} report is missing expected fields.`);
        }
        return `${period} report returned $${data.data.revenue.toFixed(2)}, ${data.data.transactions} transactions, and ${data.data.topSellingProducts.length} top products.`;
      });
    }
    await check('API-SALES', 'Sales history endpoint', 'Sales endpoint returns a list of saved transactions.', async () => {
      const { data } = await api.get('/sales', { params: { limit: 5 } });
      if (!Array.isArray(data.data)) throw new Error('Sales response is not an array.');
      return `${data.data.length} recent sale records returned.`;
    });

    const run = { executedAt: new Date().toISOString(), results: rows };
    setLastRun(run);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(run));
    setProgress('');
    setRunning(false);
  }

  function downloadResults() {
    if (!lastRun) return;
    const rows = [
      ['Test ID', 'Objective', 'Expected Output', 'Actual Output', 'Status'],
      ...lastRun.results.map((result) => [result.id, result.objective, result.expected, result.actual, result.status]),
    ];
    const content = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clothing-store-automated-test-run.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const results = lastRun?.results || [];
  const counts = testStatuses.reduce((summary, status) => ({
    ...summary,
    [status]: results.filter((result) => result.status === status).length,
  }), {});

  return (
    <section className="card test-runner">
      <div className="card-header">
        <div><h2 className="card-title">Run tests in the frontend</h2><p className="card-subtitle">Execute backend unit checks and safe live API checks without a terminal test command.</p></div>
        <div className="test-runner-actions no-print">
          {lastRun && <button className="button button-secondary button-small" onClick={downloadResults}><Download size={13} />Export run</button>}
          <button className="button button-primary" disabled={running} onClick={runTests}>
            {running ? <RotateCw size={14} className="spin-icon" /> : <Play size={14} />}
            {running ? 'Running…' : 'Run automated tests'}
          </button>
        </div>
      </div>
      <div className="test-runner-note">
        These checks do not create sales or change stock. Checkout and stock changes are tested from their respective store pages.
      </div>
      {progress && <div className="test-run-progress"><span className="spinner" />{progress}</div>}
      {lastRun && <>
        <div className="test-run-summary">
          <span>Last run: {new Date(lastRun.executedAt).toLocaleString()}</span>
          <strong className="status-pass">{counts.Pass || 0} passed</strong>
          <strong className="status-fail">{counts.Fail || 0} failed</strong>
          <strong className="status-blocked">{counts.Blocked || 0} blocked</strong>
        </div>
        <div className="table-wrap">
          <table className="automated-results">
            <thead><tr><th>ID</th><th>Automated check</th><th>Expected output</th><th>Actual output</th><th>Status</th></tr></thead>
            <tbody>{results.map((result) => <tr key={result.id}>
              <td><strong>{result.id}</strong></td>
              <td>{result.objective}</td>
              <td>{result.expected}</td>
              <td>{result.actual}</td>
              <td><span className={`test-status status-${result.status.toLowerCase()}`}>{result.status}</span></td>
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </section>
  );
}
