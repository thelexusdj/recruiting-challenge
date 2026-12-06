// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';

/** Each test owns its merchant so the tests stay order-independent. */
function ensureMerchant(id: string): void {
  initSchema();
  db.prepare(`INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`).run(
    id,
    `Merchant ${id}`,
    Date.now(),
  );
}

test('orders DAL: create + listByMerchant returns the order', () => {
  ensureMerchant('m_test');
  const createdAt = 1759771234567;
  const created = ordersDal.create(
    {
      id: 'o1',
      merchant_id: 'm_test',
      customer_email: 'a@b.com',
      total_amount: 5000,
      type: 'sale',
      status: 'completed',
    },
    createdAt,
  );

  assert.equal(created.id, 'o1');
  assert.equal(created.created_at, createdAt);

  const list = ordersDal.listByMerchant('m_test');
  const stored = list.find((order) => order.id === 'o1');
  assert.ok(stored, 'the created order must be listed');
  assert.equal(stored.total_amount, 5000);
});

test('orders DAL: getById returns the order', () => {
  ensureMerchant('m_test_get');
  ordersDal.create(
    {
      id: 'o2',
      merchant_id: 'm_test_get',
      customer_email: 'c@d.com',
      total_amount: 1200,
      type: 'sale',
      status: 'completed',
    },
    1759771234567,
  );

  assert.equal(ordersDal.getById('m_test_get', 'o2')?.total_amount, 1200);
});

test('orders DAL: created_at keeps millisecond precision', () => {
  ensureMerchant('m_precision');
  ordersDal.create(
    {
      id: 'o_ms',
      merchant_id: 'm_precision',
      customer_email: 'e@f.com',
      total_amount: 100,
      type: 'sale',
      status: 'completed',
    },
    1759771234567,
  );

  // A second-precision column would truncate this to 1759771234000.
  assert.equal(ordersDal.getById('m_precision', 'o_ms')?.created_at, 1759771234567);
});

test('orders DAL: date range is half-open, to is excluded', () => {
  ensureMerchant('m_range');
  const from = 1759771200000;
  const to = from + 3_600_000;

  const base = {
    merchant_id: 'm_range',
    customer_email: 'r@b.com',
    type: 'sale' as const,
    status: 'completed',
  };
  ordersDal.create({ ...base, id: 'o_at_from', total_amount: 100 }, from);
  ordersDal.create({ ...base, id: 'o_before_to', total_amount: 200 }, to - 1);
  ordersDal.create({ ...base, id: 'o_at_to', total_amount: 400 }, to);

  const ids = ordersDal
    .listByMerchant('m_range', { from, to })
    .map((order) => order.id)
    .sort();

  assert.deepEqual(ids, ['o_at_from', 'o_before_to']);
});

test('orders DAL: sumAmountByMerchant respects the half-open range', () => {
  ensureMerchant('m_sum');
  const from = 1759771200000;
  const to = from + 3_600_000;

  const base = {
    merchant_id: 'm_sum',
    customer_email: 's@b.com',
    type: 'sale' as const,
    status: 'completed',
  };
  ordersDal.create({ ...base, id: 'o_sum_from', total_amount: 100 }, from);
  ordersDal.create({ ...base, id: 'o_sum_before_to', total_amount: 200 }, to - 1);
  ordersDal.create({ ...base, id: 'o_sum_at_to', total_amount: 400 }, to);

  // 100 + 200; the row exactly at `to` is excluded.
  assert.equal(ordersDal.sumAmountByMerchant('m_sum', from, to), 300);
});
