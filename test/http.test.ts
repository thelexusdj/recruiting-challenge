// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';
import { asMerchantId } from '../src/lib/tenant.js';

const OWNER = 'm_http_acme';
const OTHER = 'm_http_bistro';

let server: Server;
let baseUrl: string;

before(async () => {
  initSchema();
  const insertMerchant = db.prepare(
    `INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`,
  );
  insertMerchant.run(OWNER, 'Acme', Date.now());
  insertMerchant.run(OTHER, 'Bistro', Date.now());

  ordersDal.create(
    {
      id: 'o_http',
      merchant_id: asMerchantId(OWNER),
      customer_email: 'http@example.com',
      total_amount: 500,
      type: 'sale',
      status: 'completed',
    },
    1_759_771_200_000,
  );

  const listening = createApp().listen(0);
  await new Promise<void>((resolve) => listening.once('listening', () => resolve()));
  server = listening;

  const address = listening.address();
  if (address === null || typeof address === 'string') {
    throw new Error('the test server did not bind a TCP port');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

test('http: health needs no merchant header', async () => {
  const res = await fetch(`${baseUrl}/api/health`);

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('http: a missing merchant header is rejected', async () => {
  const res = await fetch(`${baseUrl}/api/orders`);

  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: 'missing_merchant_id' });
});

test('http: an unknown merchant is rejected', async () => {
  const res = await fetch(`${baseUrl}/api/orders`, {
    headers: { 'X-Merchant-Id': 'm_ghost' },
  });

  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: 'unknown_merchant' });
});

test('http: the owner reads its own order as canonical ISO 8601', async () => {
  const res = await fetch(`${baseUrl}/api/orders/o_http`, {
    headers: { 'X-Merchant-Id': OWNER },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { order: { id: string; created_at: unknown } };
  assert.equal(body.order.id, 'o_http');
  assert.equal(typeof body.order.created_at, 'string');
  assert.match(String(body.order.created_at), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
});

test('http: another merchant gets 404, not 403', async () => {
  const res = await fetch(`${baseUrl}/api/orders/o_http`, {
    headers: { 'X-Merchant-Id': OTHER },
  });

  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'not_found' });
});

test('http: a reversed date range is rejected', async () => {
  const query = `from=${encodeURIComponent('2026-12-02T00:00:00.000Z')}&to=${encodeURIComponent(
    '2026-12-01T00:00:00.000Z',
  )}`;

  for (const path of ['/api/orders', '/api/revenue']) {
    const res = await fetch(`${baseUrl}${path}?${query}`, {
      headers: { 'X-Merchant-Id': OWNER },
    });

    assert.equal(res.status, 400, path);
    const body = (await res.json()) as { error: string };
    assert.equal(body.error, 'invalid_date_range', path);
  }
});

test('http: revenue keeps the deprecated float field for compatibility', async () => {
  // Closed range over the single instant where the seeded order lives.
  const instant = encodeURIComponent(new Date(1_759_771_200_000).toISOString());
  const res = await fetch(`${baseUrl}/api/revenue?from=${instant}&to=${instant}`, {
    headers: { 'X-Merchant-Id': OWNER },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { revenue_cents: number; revenue: number };
  assert.equal(body.revenue_cents, 500);
  assert.equal(body.revenue, 5);
  assert.equal(body.revenue, body.revenue_cents / 100, 'revenue must stay derived from cents');
});
