// Set DB_PATH before importing the db module — the connection is created on import.
if (!process.env.DB_PATH) process.env.DB_PATH = ':memory:';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { initSchema, db } from '../src/db.js';
import { ordersDal } from '../src/dal/orders-dal.js';
import { asMerchantId } from '../src/lib/tenant.js';

const ACME = asMerchantId('m_tenant_acme');
const BISTRO = asMerchantId('m_tenant_bistro');
const FROM = 1_759_771_200_000;
const TO = FROM + 3_600_000;

const SRC = new URL('../src/', import.meta.url);
const DAL_DIR = new URL('../src/dal/', import.meta.url);

/** A SQL statement that reads or writes the orders table. */
const ORDERS_IN_SQL = /\b(?:from|into|update|create\s+table(?:\s+if\s+not\s+exists)?)\s+orders\b/i;

/** The only files allowed to name `orders` in SQL (ADR-0009). */
const ORDERS_ALLOWLIST = new Map<string, string>([
  ['db.ts', 'owns the DDL'],
  ['dal/orders-dal.ts', 'the data access layer'],
  ['scripts/seed.ts', 'fixture generator, runs once against an empty database'],
  ['routes/metrics.ts', 'TEMPORARY: its inline SQL moves to the DAL in U2'],
]);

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

function tsFiles(root: URL): string[] {
  return (readdirSync(root, { recursive: true }) as string[])
    .map((name) => name.split('\\').join('/'))
    .filter((name) => name.endsWith('.ts'));
}

function sqlLiterals(source: string): string[] {
  return [...source.matchAll(/`([^`]*)`/g)].map((match) => match[1] ?? '');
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
 * The matrix above enumerates functions by hand, so a new DAL method escapes it.
 * This rule makes the DAL the only place where orders SQL may be written.
 */
test('guard: only the allowlisted files name the orders table in SQL', () => {
  const offenders: string[] = [];

  for (const file of tsFiles(SRC)) {
    const source = readFileSync(new URL(file, SRC), 'utf8');
    const touchesOrders = sqlLiterals(source).some((sql) => ORDERS_IN_SQL.test(sql));
    if (touchesOrders && !ORDERS_ALLOWLIST.has(file)) {
      offenders.push(file);
    }
  }

  assert.deepEqual(offenders, [], 'new SQL touching orders must live in the DAL');
});

test('guard: every DAL statement touching orders carries the merchant id', () => {
  const statements = tsFiles(DAL_DIR)
    .flatMap((file) => sqlLiterals(readFileSync(new URL(file, DAL_DIR), 'utf8')))
    .filter((sql) => ORDERS_IN_SQL.test(sql));

  // Keeps the scan from passing vacuously if the queries are ever restructured.
  assert.ok(statements.length >= 4, 'expected the scan to find the DAL queries');

  for (const sql of statements) {
    const printable = sql.replace(/\s+/g, ' ').trim();

    if (/^\s*insert\s+into/i.test(sql)) {
      assert.match(
        sql,
        /insert\s+into\s+orders\s*\([^)]*merchant_id/i,
        `insert into orders without a merchant column: ${printable}`,
      );
      continue;
    }

    assert.match(
      sql,
      /merchant_id\s*=\s*\?/i,
      `statement reads or writes orders without a tenant filter: ${printable}`,
    );
  }
});
