# ADR-0011: One connection, one DAL

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`src/routes/metrics.ts` opened its own `better-sqlite3` handle at import time and issued
four aggregate queries inline. Three consequences:

- with `DB_PATH=:memory:`, a second handle is a second, empty database, so metrics was
  untestable;
- the tenancy contract from ADR-0009 had to allowlist that file as a temporary exception;
- schema changes had two places to stay in sync.

A read-only handle was considered as a way to keep the `readonly` protection and to prepare
for a read replica. It was rejected for this unit: an in-memory database cannot be shared
between handles, better-sqlite3 exposes no URI flag to use `file::memory:?cache=shared`, and
the honest alternative — one temporary database file per test file — belongs to the test
harness (U3).

## Decision

- Exactly one SQLite handle exists, created in `src/db.ts`. Nothing else opens a connection,
  and a source scan fails when a file outside `db.ts` imports `better-sqlite3`.
- All SQL over `orders` lives in `src/dal/orders-dal.ts`, aggregates included.
- A single function, `readConnection()`, decides which handle stale-tolerant reads use.
  Today it returns the writer. It exists so a future read path is one function, not a
  refactor. Reads that must observe the caller's own write — the order list and order by id,
  which `create()` also resolves through — deliberately bypass it.
- A second handle is explicitly deferred. Adding one requires the test harness to move off
  `:memory:` first.

## Consequences

- Metrics runs on the same database as everything else, including in tests.
- The orders-SQL allowlist in `test/tenancy.test.ts` has no exceptions left.
- The accidental protection of `readonly` is gone. The boundary is now the DAL plus the
  scan, not a SQLite flag.
- "Read replica ready" is a seam, not a capability: SQLite has no native replication. The
  same shape would work against a different engine, but claiming replica support today
  would be a promise the stack does not keep.
- If a replica is ever wired, lag changes the contract per endpoint: `/api/metrics/*`
  tolerates stale reads, `GET /api/orders/:id` does not, because a create followed by a read
  must see its own write.
- The schema-version guard must be applied to any additional handle, or a replica with an
  older schema would return rows shaped like the previous version.

## Alternatives considered

- Keep the dedicated readonly handle as it was: rejected, it is the original defect.
- Add a lazy readonly handle in `db.ts` now: rejected, it breaks `:memory:` tests and leaves
  the two-handle path untested.
- `PRAGMA query_only` on the shared handle: rejected, it would block the writes the same
  handle serves.
- Introduce a query builder that picks the connection per call: rejected, it hides the SQL
  that reviewers need to read and adds a dependency.
