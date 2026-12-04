import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import app from '../src/app.js';

test('frontend test runner endpoint returns passing read-only unit results', async () => {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/testing/run`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.summary.total, 7);
    assert.equal(body.data.summary.failed, 0);
    assert.ok(body.data.cases.every((item) => item.status === 'Pass'));
    assert.match(body.data.note, /do not modify MongoDB data/);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
