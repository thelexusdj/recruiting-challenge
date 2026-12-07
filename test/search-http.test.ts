// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';
import { asMerchantId } from '../src/lib/tenant.js';

const SHOP = 'm_search_http';
const T0 = 1_759_771_200_000;

let server: Server;
let baseUrl: string;

before(async () => {
  initSchema();
  db.prepare(`INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`).run(
    SHOP,
    'Shop',
    Date.now(),
  );

  const merchant = asMerchantId(SHOP);
  const base = { merchant_id: merchant, status: 'completed', type: 'sale' as const };
  ordersDal.create({ ...base, id: 'h1', customer_email: 'a@x.com', total_amount: 1000 }, T0);
  ordersDal.create({ ...base, id: 'h2', customer_email: 'A@X.COM', total_amount: 2000 }, T0);
  ordersDal.create(
    { ...base, id: 'h3', customer_email: 'b@x.com', total_amount: 300, type: 'refund' },
    T0,
  );
  ordersDal.create(
    { ...base, id: 'h4', customer_email: 'a@x.com', total_amount: 5000, status: 'pending' },
    T0 + 1000,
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

interface SearchResponse {
  orders: Array<{ id: string; created_at: unknown }>;
  total: number;
  limit: number;
  offset: number;
}

async function search(params: Record<string, string> = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${baseUrl}/api/orders${query === '' ? '' : `?${query}`}`, {
    headers: { 'X-Merchant-Id': SHOP },
  });
  return { res, body: (await res.json()) as SearchResponse };
}

test('search http: defaults are limit 100, offset 0 and a total', async () => {
  const { res, body } = await search();

  assert.equal(res.status, 200);
  assert.equal(body.total, 4);
  assert.equal(body.limit, 100);
  assert.equal(body.offset, 0);
  assert.equal(body.orders.length, 4);
  assert.deepEqual(
    body.orders.map((row) => row.id),
    ['h4', 'h3', 'h2', 'h1'],
  );
});

test('search http: created_at is canonical ISO, not a number', async () => {
  const { body } = await search({ limit: '1' });

  assert.equal(typeof body.orders[0]?.created_at, 'string');
  assert.match(String(body.orders[0]?.created_at), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
});

test('search http: filters narrow the page and the total together', async () => {
  const byType = await search({ type: 'refund' });
  assert.deepEqual(
    byType.body.orders.map((row) => row.id),
    ['h3'],
  );
  assert.equal(byType.body.total, 1);

  const byEmail = await search({ email: 'a@x.com' });
  assert.deepEqual(
    byEmail.body.orders.map((row) => row.id),
    ['h4', 'h2', 'h1'],
  );
  assert.equal(byEmail.body.total, 3);

  const byAmount = await search({ min_amount_cents: '2000' });
  assert.deepEqual(
    byAmount.body.orders.map((row) => row.id),
    ['h4', 'h2'],
  );

  const byStatus = await search({ status: 'pending' });
  assert.deepEqual(
    byStatus.body.orders.map((row) => row.id),
    ['h4'],
  );
});

test('search http: pagination slices the page and keeps the total', async () => {
  const first = await search({ limit: '2' });
  assert.deepEqual(
    first.body.orders.map((row) => row.id),
    ['h4', 'h3'],
  );
  assert.equal(first.body.total, 4);

  const second = await search({ limit: '2', offset: '2' });
  assert.deepEqual(
    second.body.orders.map((row) => row.id),
    ['h2', 'h1'],
  );
  assert.equal(second.body.total, 4);
});

test('search http: an empty filter value behaves as absent', async () => {
  const { res, body } = await search({ email: '', status: '', limit: '2' });

  assert.equal(res.status, 200);
  assert.equal(body.total, 4);
});

test('search http: malformed parameters are rejected with a stable code', async () => {
  const cases: Array<[Record<string, string>, string]> = [
    [{ limit: '0' }, 'invalid_limit'],
    [{ limit: '301' }, 'invalid_limit'],
    [{ limit: 'abc' }, 'invalid_limit'],
    [{ limit: '1.5' }, 'invalid_limit'],
    [{ offset: '-1' }, 'invalid_offset'],
    [{ offset: 'abc' }, 'invalid_offset'],
    [{ status: 'x'.repeat(33) }, 'invalid_status'],
    [{ type: 'REFUND' }, 'invalid_type'],
    [{ email: 'nope' }, 'invalid_email'],
    [{ min_amount_cents: '1.5' }, 'invalid_min_amount'],
    [{ min_amount_cents: '10', max_amount_cents: '1' }, 'invalid_amount_range'],
    [{ from: '2026-12-01T00:00:00.000Z' }, 'incomplete_date_range'],
    [{ from: '2026-12-01', to: '2026-12-02T00:00:00.000Z' }, 'invalid_from'],
  ];

  for (const [params, expected] of cases) {
    const { res, body } = await search(params);
    assert.equal(res.status, 400, JSON.stringify(params));
    assert.equal((body as unknown as { error: string }).error, expected, JSON.stringify(params));
  }
});
