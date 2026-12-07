// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';
import { asMerchantId, type MerchantId } from '../src/lib/tenant.js';

const SHOP = asMerchantId('m_search_shop');
const OTHER = asMerchantId('m_search_other');
const T0 = 1_759_771_200_000;

let seeded = false;

function order(
  id: string,
  merchant: MerchantId,
  email: string,
  amount: number,
  type: 'sale' | 'refund',
  status: string,
  createdAt: number,
): void {
  ordersDal.create(
    {
      id,
      merchant_id: merchant,
      customer_email: email,
      total_amount: amount,
      type,
      status,
    },
    createdAt,
  );
}

function seed(): void {
  if (seeded) return;
  seeded = true;

  initSchema();
  const insertMerchant = db.prepare(
    `INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`,
  );
  insertMerchant.run(SHOP, 'Shop', Date.now());
  insertMerchant.run(OTHER, 'Other', Date.now());

  // Three rows share the same millisecond on purpose: it is what makes the `id` tiebreaker
  // in the ORDER BY observable.
  order('s1', SHOP, 'a@x.com', 1000, 'sale', 'completed', T0);
  order('s2', SHOP, 'A@X.COM', 2000, 'sale', 'completed', T0);
  order('s3', SHOP, 'b@x.com', 300, 'refund', 'completed', T0);
  order('s4', SHOP, 'a@x.com', 5000, 'sale', 'pending', T0 + 1000);
  order('s5', SHOP, 'c@x.com', 700, 'refund', 'cancelled', T0 + 2000);

  order('t1', OTHER, 'x@t.com', 9999, 'sale', 'completed', T0);
}

function ids(filters: Parameters<typeof ordersDal.searchByMerchant>[1]): string[] {
  return ordersDal.searchByMerchant(SHOP, filters).map((row) => row.id);
}

test('search: no filters returns everything, newest first, ties broken by id', () => {
  seed();

  assert.deepEqual(ids({}), ['s5', 's4', 's3', 's2', 's1']);
  assert.equal(ordersDal.countByMerchant(SHOP), 5);
});

test('search: status filter is exact', () => {
  seed();

  assert.deepEqual(ids({ status: 'completed' }), ['s3', 's2', 's1']);
  assert.deepEqual(ids({ status: 'pending' }), ['s4']);
  assert.deepEqual(ids({ status: 'shipped' }), []);
});

test('search: type filter separates sales from refunds', () => {
  seed();

  assert.deepEqual(ids({ type: 'sale' }), ['s4', 's2', 's1']);
  assert.deepEqual(ids({ type: 'refund' }), ['s5', 's3']);
});

test('search: email filter is exact and case-insensitive', () => {
  seed();

  // s2 was stored as A@X.COM and must match the lowercase query.
  assert.deepEqual(ids({ email: 'a@x.com' }), ['s4', 's2', 's1']);
  assert.deepEqual(ids({ email: 'a@x' }), [], 'partial matches are not supported');
});

test('search: amount bounds are inclusive', () => {
  seed();

  assert.deepEqual(ids({ minAmountCents: 1000 }), ['s4', 's2', 's1']);
  assert.deepEqual(ids({ maxAmountCents: 1000 }), ['s5', 's3', 's1']);
  assert.deepEqual(ids({ minAmountCents: 1000, maxAmountCents: 2000 }), ['s2', 's1']);
});

test('search: date range is closed', () => {
  seed();

  // The three rows at T0 are included at both bounds.
  assert.deepEqual(ids({ from: T0, to: T0 }), ['s3', 's2', 's1']);
});

test('search: count matches the same filters, ignoring pagination', () => {
  seed();

  const filters = [
    {},
    { status: 'completed' },
    { type: 'sale' },
    { email: 'a@x.com' },
    { minAmountCents: 1000 },
    { maxAmountCents: 1000 },
    { from: T0, to: T0 + 1000 },
  ];

  for (const filter of filters) {
    const expected = ordersDal.searchByMerchant(SHOP, { ...filter, limit: 1000 }).length;
    assert.equal(ordersDal.countByMerchant(SHOP, filter), expected, JSON.stringify(filter));
  }
});

test('search: concatenating pages returns every row once, in the same order', () => {
  seed();

  const all = ordersDal.searchByMerchant(SHOP, { limit: 1000 }).map((row) => row.id);

  const paged: string[] = [];
  for (let offset = 0; offset < all.length; offset += 2) {
    paged.push(...ordersDal.searchByMerchant(SHOP, { limit: 2, offset }).map((row) => row.id));
  }

  assert.deepEqual(paged, all);
});

test('search: an offset past the end is empty, not an error', () => {
  seed();

  assert.deepEqual(ids({ limit: 2, offset: 50 }), []);
});

test('search: filters never cross merchants', () => {
  seed();

  const combinations: Array<Record<string, unknown>> = [
    {},
    { status: 'completed' },
    { type: 'sale' },
    { email: 'x@t.com' },
    { minAmountCents: 0 },
    { maxAmountCents: 1_000_000 },
    { from: T0 - 1, to: T0 + 10_000 },
    { status: 'completed', type: 'sale', email: 'x@t.com', minAmountCents: 0 },
  ];

  for (const filters of combinations) {
    const rows = ordersDal.searchByMerchant(SHOP, { ...filters, limit: 1000 });
    assert.ok(
      rows.every((row) => row.merchant_id === SHOP),
      `another merchant leaked through ${JSON.stringify(filters)}`,
    );
  }

  assert.equal(ordersDal.countByMerchant(OTHER, { email: 'a@x.com' }), 0);
  assert.equal(ordersDal.countByMerchant(OTHER, { status: 'completed' }), 1);
});
