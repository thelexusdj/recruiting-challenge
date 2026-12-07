# Architecture

> This file is maintained alongside the code. Update what you change.

## Modules

- **`server.ts`** — runtime bootstrap. Calls `initSchema()`, seeds an empty database, reads
  `PORT` and starts listening. It is the only file that calls `listen`.
- **`app.ts`** — `createApp()` returns the configured Express app without listening, so the
  route layer can be tested in process. Middleware order lives here (ADR-0012).
- **`db.ts`** — SQLite connection, schema, and the schema-version guard. Single shared
  `db` instance; nothing else opens a connection.
- **`auth.ts`** — request identity. Reads `X-Merchant-Id`, rejects unknown merchants, and
  resolves it into a `TenantContext`. A signed token would replace this file and nothing
  else. See `adr/0010-auth-identity-validation.md`.
- **`dal/`** — data-access layer. Every order query, aggregates included, goes through
  `ordersDal` so tenancy filters, auditing, and caching have one home. `readConnection()` is
  the single seam that decides which handle stale-tolerant reads use (ADR-0011).
- **`routes/`** — Express routers, one file per resource. Routes validate input, call the
  DAL, and serialize through the DTO mappers.
- **`lib/`** — shared helpers with no Express or SQLite dependency:
  - `time.ts` — the only translation between epoch milliseconds and canonical ISO 8601
    UTC.
  - `order-dto.ts` — maps a database row to the HTTP resource.

## Data flow

```
HTTP request
  → app.ts (middleware chain)
  → auth middleware (X-Merchant-Id → TenantContext)
  → route (parse and validate the edge)
  → ordersDal (SQL, tenant filter)
  → db.ts (single connection)
  → back up through order-dto (row → JSON resource)
```

## Dashboard

Plain HTML and JavaScript, no framework (ADR-0016).

- Rendering is DOM-only: `textContent` and `createElement`. `test/architecture.test.ts` fails
  if any file in `public/` mentions `innerHTML`, `outerHTML` or `insertAdjacentHTML`, so the
  XSS class cannot come back through a new screen.
- The order detail uses the native `<dialog>` element: centred by the browser, closed by
  ESC, by the X button and by clicking the backdrop.
- Filters, page size and offset live in the query string, so a refresh keeps the current
  search. The URL stores what the user typed, not the ISO instants.
- Date inputs become local day boundaries: `from` is the first millisecond of the local day,
  `to` is the last. The end of a day is "start of the next day minus 1 ms", because a DST day
  is 23 or 25 hours long.
- API errors are rendered in a status line instead of being swallowed: a `400` from the
  search contract is visible, not an empty table.

## Data model

Two tables: `merchants`, `orders`. See `db.ts` for the canonical DDL.

`orders.type` is one of `'sale' | 'refund'`. A refund row stores a positive amount and does
not reverse the sale row it refers to; there is no link between the two. Aggregates net them
per merchant, email and window instead (ADR-0014).

## Tenancy

Tenant scoping is a contract in three layers (ADR-0009).

- **Type.** `MerchantId` is a branded string produced only by `asMerchantId` in the
  identity layer. DAL signatures take `MerchantId`, so a request-supplied string does not
  compile.
- **Structure.** Only `db.ts` (DDL), `dal/orders-dal.ts` and `scripts/seed.ts` may name the
  `orders` table in SQL, and every DAL statement touching it must carry `merchant_id`.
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

## Persistence

Exactly one SQLite handle exists, created in `db.ts`. A source scan in
`test/architecture.test.ts` fails if any other file imports `better-sqlite3` (ADR-0011).

Reads that must observe the caller's own write (order list, order by id) use the writer.
Stale-tolerant aggregates (metrics, revenue) go through `readConnection()`, which today
returns the same handle; pointing it at a replica would be a change in one function. SQLite
has no native replication, so that seam is preparation, not a capability.

## Open items

- No migration path between schema versions; only reseed.
- No request logging or rate limiting.
