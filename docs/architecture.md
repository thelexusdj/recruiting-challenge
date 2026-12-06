# Architecture

> This file is maintained alongside the code. Update what you change.

## Modules

- **`server.ts`** — Express bootstrapper. Calls `initSchema()`, seeds an empty database,
  and starts listening.
- **`db.ts`** — SQLite connection, schema, and the schema-version guard. Single shared
  `db` instance; nothing else opens a connection.
- **`auth.ts`** — request identity. Reads `X-Merchant-Id`, rejects unknown merchants, and
  resolves it into a `TenantContext`. A signed token would replace this file and nothing
  else. See `adr/0010-auth-identity-validation.md`.
- **`dal/`** — data-access layer. Order queries go through `ordersDal` so tenancy
  filters, auditing, and caching have one home. `metrics.ts` still opens its own
  connection and issues its own SQL; that is outstanding work.
- **`routes/`** — Express routers, one file per resource. Routes validate input, call the
  DAL, and serialize through the DTO mappers.
- **`lib/`** — shared helpers with no Express or SQLite dependency:
  - `time.ts` — the only translation between epoch milliseconds and canonical ISO 8601
    UTC.
  - `order-dto.ts` — maps a database row to the HTTP resource.

## Data flow

```
HTTP request
  → auth middleware (X-Merchant-Id)
  → route (parse and validate the edge)
  → ordersDal (SQL, tenant filter)
  → db.ts (single connection)
  → back up through order-dto (row → JSON resource)
```

## Data model

Two tables: `merchants`, `orders`. See `db.ts` for the canonical DDL.

`orders.type` is one of `'sale' | 'refund'`. A refund row records that a sale was
reversed; it does not by itself reverse the sale row.

## Tenancy

Tenant scoping is a contract in three layers (ADR-0009).

- **Type.** `MerchantId` is a branded string produced only by `asMerchantId` in the
  identity layer. DAL signatures take `MerchantId`, so a request-supplied string does not
  compile.
- **Structure.** Only `db.ts` (DDL), `dal/orders-dal.ts` and `scripts/seed.ts` may name the
  `orders` table in SQL, and every DAL statement touching it must carry `merchant_id`.
  `routes/metrics.ts` is a temporary exception until its SQL moves to the DAL (U2).
- **HTTP edge.** `withTenant(handler)` hands the handler a resolved `TenantContext` and
  answers `401` if none exists, so a router mounted without the auth middleware cannot run
  unscoped.

A foreign row and a missing row produce the same `404`, so a caller cannot use the endpoint
to discover whether an id exists in another account.

The rules are enforced by `test/tenancy.test.ts`: a behavioral matrix over the read
functions plus two repository scans.

## Timestamps

Every timestamp is `INTEGER`: Unix epoch milliseconds, UTC. Application code writes
`created_at`; there is no SQL default. See `adr/0006-timestamp-storage.md`.

The HTTP boundary speaks canonical ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`). The
translation lives only in `src/lib/time.ts`, and rows are mapped through
`src/lib/order-dto.ts` before they reach JSON. See `adr/0007-api-date-range.md`.

The client owns timezone display. The server never converts zones.

## Schema version

`PRAGMA user_version` is `2`. On startup, `initSchema()` refuses a database whose version
does not match, because `CREATE TABLE IF NOT EXISTS` does not alter existing tables. A
refused database must be deleted and reseeded.

## Open items

- `metrics.ts` bypasses the DAL and opens a second connection; with `DB_PATH=:memory:`
  that is a different database.
- No migration path between schema versions; only reseed.
- No request logging or rate limiting.
