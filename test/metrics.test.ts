// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';
import { asMerchantId, type MerchantId } from '../src/lib/tenant.js';

const ALPHA = asMerchantId('m_metrics_alpha');
const BETA = asMerchantId('m_metrics_beta');
const ROUNDING = asMerchantId('m_metrics_round');
const T0 = 1_759_771_200_000;

let seeded = false;

function order(
  id: string,
  merchant: MerchantId,
  email: string,
  amount: number,
  type: 'sale' | 'refund' = 'sale',
): void {
  ordersDal.create(
    {
      id,
      merchant_id: merchant,
      customer_email: email,
      total_amount: amount,
      type,
      status: 'completed',
    },
    T0,
  );
}

function seed(): void {
  if (seeded) return;
  seeded = true;

  initSchema();
  const insertMerchant = db.prepare(
    `INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`,
  );
  insertMerchant.run(ALPHA, 'Alpha', Date.now());
  insertMerchant.run(BETA, 'Beta', Date.now());
  insertMerchant.run(ROUNDING, 'Rounding', Date.now());

  order('m1', ALPHA, 'ana@example.com', 1000);
  order('m2', ALPHA, 'ana@example.com', 1201);
  order('m3', ALPHA, 'bruno@example.com', 300, 'refund');

  // Same email in another merchant, to prove the aggregates do not mix tenants.
  order('m4', BETA, 'ana@example.com', 9999);

  // 1000 and 1201 average to 1100.5 cents.
  order('m5', ROUNDING, 'round@example.com', 1000);
  order('m6', ROUNDING, 'round@example.com', 1201);
}

test('metrics: summary counts sales only, per merchant', () => {
  seed();

  const alpha = ordersDal.summaryByMerchant(ALPHA);
  // Two sales and one refund: the refund is not an order and its customer is not counted.
  assert.equal(alpha.total_orders, 2);
  assert.equal(alpha.unique_customers, 1);

  const beta = ordersDal.summaryByMerchant(BETA);
  assert.equal(beta.total_orders, 1);
  assert.equal(beta.unique_customers, 1);
});

test('metrics: summary rounds the average to whole cents', () => {
  seed();

  // 1100.5 must not survive as a float.
  assert.equal(ordersDal.summaryByMerchant(ROUNDING).avg_order_value_cents, 1101);
});

test('metrics: the average excludes refunds from its denominator', () => {
  seed();

  // (1000 + 1201) / 2 = 1100.5, not (1000 + 1201 + 300) / 3.
  assert.equal(ordersDal.summaryByMerchant(ALPHA).avg_order_value_cents, 1101);
});

test('metrics: top-customers ranks by net spend and counts sales only', () => {
  seed();

  const all = ordersDal.topCustomersByMerchant(ALPHA, 5);
  assert.deepEqual(
    all.map((row) => [row.customer_email, row.order_count, row.total_spent]),
    [
      ['ana@example.com', 2, 2201],
      // A customer with only a refund: zero orders and a negative net.
      ['bruno@example.com', 0, -300],
    ],
  );

  const limited = ordersDal.topCustomersByMerchant(ALPHA, 1);
  assert.equal(limited.length, 1);
  assert.equal(limited[0]?.customer_email, 'ana@example.com');
});

test('metrics: top-customers never mixes merchants', () => {
  seed();

  const beta = ordersDal.topCustomersByMerchant(BETA, 5);
  assert.deepEqual(
    beta.map((row) => [row.customer_email, row.total_spent]),
    [['ana@example.com', 9999]],
  );
});
