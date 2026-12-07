import Database from 'better-sqlite3';
import { mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

const DB_PATH = process.env.DB_PATH ?? 'data/dashboard.db';

/**
 * Schema version kept in `PRAGMA user_version`.
 *
 * - v1 (implicit): `created_at` was TEXT, mixing `CURRENT_TIMESTAMP` and ISO strings.
 * - v2: `created_at` is INTEGER, Unix epoch milliseconds, UTC.
 */
export const SCHEMA_VERSION = 2;

if (!existsSync(dirname(DB_PATH))) {
  mkdirSync(dirname(DB_PATH), { recursive: true });
}

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/**
 * Refuse to run on a database created by an older schema.
 *
 * `CREATE TABLE IF NOT EXISTS` never alters an existing table, so a stale file would
 * keep TEXT timestamps while the code writes integers. Failing loudly is the only
 * alternative to silently returning wrong results.
 */
export function checkSchemaCompatibility(version: number, hasOrdersTable: boolean): void {
  if (version === SCHEMA_VERSION) return;
  if (version === 0 && !hasOrdersTable) return;

  if (version === 0) {
    throw new Error(
      'legacy schema detected (user_version = 0 but the orders table exists); ' +
        'delete data/dashboard.db and run `npm run seed` to rebuild it',
    );
  }

  throw new Error(
    `unsupported schema version ${version}; this build expects ${SCHEMA_VERSION}; ` +
      'delete data/dashboard.db and run `npm run seed` to rebuild it',
  );
}

export function initSchema(): void {
  const version = db.pragma('user_version', { simple: true }) as number;
  const hasOrdersTable = Boolean(
    db.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'orders'`).get(),
  );
  checkSchemaCompatibility(version, hasOrdersTable);

  db.exec(`
    CREATE TABLE IF NOT EXISTS merchants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES merchants(id),
      customer_email TEXT NOT NULL,
      total_amount INTEGER NOT NULL,
      type TEXT NOT NULL DEFAULT 'sale',
      status TEXT NOT NULL DEFAULT 'completed',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_merchant ON orders(merchant_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    -- Serves the search sort: filter by merchant, order by created_at then id (ADR-0017).
    CREATE INDEX IF NOT EXISTS idx_orders_merchant_created
      ON orders(merchant_id, created_at DESC, id DESC);
  `);

  db.pragma(`user_version = ${SCHEMA_VERSION}`);
}
