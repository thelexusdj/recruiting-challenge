// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';

const ACME = 'm_tenant_acme';
const BISTRO = 'm_tenant_bistro';
const FROM = 1_759_771_200_000;
const TO = FROM + 3_600_000;

let seeded = false;

function seedTenants(): void {
  if (seeded) return;
  seeded = true;

  initSchema();
  const insertMerchant = db.prepare(
    `INSERT OR IGNORE INTO merchants (id, name, created_at) VALUES (?, ?, ?)`,
  );
  insertMerchant.run(ACME, 'Acme', Date.now());
  insertMerchant.run(BISTRO, 'Bistro', Date.now());

  const base = {
    customer_email: 'tenant@example.com',
    type: 'sale' as const,
    status: 'completed',
  };
  ordersDal.create({ ...base, id: 'o_acme', merchant_id: ACME, total_amount: 1000 }, FROM);
  ordersDal.create({ ...base, id: 'o_bistro', merchant_id: BISTRO, total_amount: 2000 }, FROM);
}

test('tenancy: listByMerchant never returns another merchant rows', () => {
  seedTenants();

  assert.deepEqual(
    ordersDal.listByMerchant(ACME).map((order) => order.id),
    ['o_acme'],
  );
  assert.deepEqual(
    ordersDal.listByMerchant(BISTRO).map((order) => order.id),
    ['o_bistro'],
  );
});

test('tenancy: getById is scoped to the merchant', () => {
  seedTenants();

  assert.equal(ordersDal.getById(ACME, 'o_acme')?.id, 'o_acme');
  assert.equal(ordersDal.getById(BISTRO, 'o_acme'), undefined);
  assert.equal(ordersDal.getById(ACME, 'o_bistro'), undefined);
  assert.equal(ordersDal.getById(ACME, 'does-not-exist'), undefined);
});

test('tenancy: sumAmountByMerchant ignores another merchant rows', () => {
  seedTenants();

  assert.equal(ordersDal.sumAmountByMerchant(ACME, FROM, TO), 1000);
  assert.equal(ordersDal.sumAmountByMerchant(BISTRO, FROM, TO), 2000);
});

/**
 * The matrix above enumerates functions by hand, so a new DAL method would escape it.
 * This scan fails as soon as a query reads `orders` without a tenant filter.
 */
test('guard: every DAL query reading orders filters by merchant_id', () => {
  const source = readFileSync(new URL('../src/dal/orders-dal.ts', import.meta.url), 'utf8');
  const statements = [...source.matchAll(/`([^`]*)`/g)]
    .map((match) => match[1] ?? '')
    .filter((statement) => /from\s+orders/i.test(statement));

  // Keeps the scan from passing vacuously if the queries are ever restructured.
  assert.ok(statements.length >= 3, 'expected the scan to find the DAL read queries');

  for (const statement of statements) {
    assert.match(
      statement,
      /merchant_id\s*=\s*\?/i,
      `query reads orders without a tenant filter: ${statement.replace(/\s+/g, ' ').trim()}`,
    );
  }
});
