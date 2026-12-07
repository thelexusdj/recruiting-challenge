// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';
import { asMerchantId, type MerchantId } from '../src/lib/tenant.js';

const NET = asMerchantId('m_revenue_net');
const NEGATIVE = asMerchantId('m_revenue_negative');
const OTHER = asMerchantId('m_revenue_other');
const BOUNDS = asMerchantId('m_revenue_bounds');
const FROM = 1_759_771_200_000;
const TO = FROM + 3_600_000;

let seeded = false;

function order(
  id: string,
  merchant: MerchantId,
  amount: number,
  type: 'sale' | 'refund' = 'sale',
  createdAt: number = FROM,
): void {
  ordersDal.create(
    {
      id,
      merchant_id: merchant,
      customer_email: 'revenue@example.com',
      total_amount: amount,
      type,
      status: 'completed',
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
  for (const merchant of [NET, NEGATIVE, OTHER, BOUNDS]) {
    insertMerchant.run(merchant, String(merchant), Date.now());
  }

  order('r1', NET, 1000, 'sale');
  order('r2', NET, 300, 'refund');

  order('r3', NEGATIVE, 200, 'refund');

  // Same window, different merchant: must not leak into the totals above.
  order('r4', OTHER, 9999, 'sale');

  // Closed-range probes: one row exactly at each bound and one just past `to`.
  order('r5', BOUNDS, 50, 'sale', FROM);
  order('r6', BOUNDS, 100, 'sale', TO);
  order('r7', BOUNDS, 800, 'sale', TO + 1);
}

test('revenue: net is sales minus refunds', () => {
  seed();

  assert.equal(ordersDal.sumAmountByMerchant(NET, FROM, TO), 700);
});

test('revenue: a window with only refunds is negative', () => {
  seed();

  // Allowed on purpose: hiding a negative window would hide an accounting fact.
  assert.equal(ordersDal.sumAmountByMerchant(NEGATIVE, FROM, TO), -200);
});

test('revenue: totals never include another merchant', () => {
  seed();

  assert.equal(ordersDal.sumAmountByMerchant(OTHER, FROM, TO), 9999);
  assert.equal(ordersDal.sumAmountByMerchant(NET, FROM, TO), 700);
});

test('revenue: the range is closed, the row past `to` is excluded', () => {
  seed();

  // 50 at `from` + 100 at `to`; the 800 sitting at `to + 1` does not count.
  assert.equal(ordersDal.sumAmountByMerchant(BOUNDS, FROM, TO), 150);
});
