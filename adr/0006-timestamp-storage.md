# ADR-0006: Store timestamps as Unix epoch milliseconds in UTC

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`orders.created_at` and `merchants.created_at` were `TEXT NOT NULL DEFAULT
CURRENT_TIMESTAMP`. The seed wrote `new Date(...).toISOString()` while the default wrote
SQLite's `YYYY-MM-DD HH:MM:SS`. Two lexical formats lived in the same column, so
`ORDER BY created_at` and `created_at >= ?` produced different results depending on how
a row was inserted. `'2026-12-01 10:00:00' < '2026-12-01T10:00:00.000Z'` because the
space sorts before `T`, even though both describe the same instant.

The same column also carried an implicit timezone: `CURRENT_TIMESTAMP` is UTC, while a
client-supplied ISO string without a designator is local time in JavaScript.

## Decision

- Every timestamp is stored as `INTEGER`: Unix epoch milliseconds, UTC.
- Application code writes `created_at` (`Date.now()`), not a SQL default. SQLite cannot
  produce millisecond precision from `CURRENT_TIMESTAMP`, which is second-precision text.
- `orders.created_at` and `merchants.created_at` change together. No table keeps a text
  timestamp.
- `PRAGMA user_version` is set to `2` after the schema is created.
- On startup, a database whose `user_version` does not match the build is refused with an
  explicit error instead of running against a stale schema. `CREATE TABLE IF NOT EXISTS`
  never alters an existing table, so without this guard an old file silently keeps TEXT
  while the code writes integers.

## Consequences

- Comparisons and ordering are numeric, exact, and index-friendly. The mixed-format
  class of bug disappears at the storage layer.
- Existing databases must be deleted and reseeded. There is no in-place migration; the
  seed data is disposable.
- Human-readable output and human-readable input require translation at the API boundary,
  which is ADR-0007.
- Milliseconds are preserved. Second-precision storage is rejected because two orders
  created in the same second would sort ambiguously.

## Alternatives considered

- Keep ISO 8601 text in UTC: rejected, it keeps format drift possible (`Z` vs `+00:00`
  vs space), and string comparison is slower than integer comparison.
- Store epoch seconds: rejected, it loses millisecond precision and makes same-second
  ordering ambiguous.
- Use a SQL default such as `strftime('%s','now') * 1000`: rejected, it is second
  precision dressed as milliseconds and hides the unit in the schema.
- Migrate existing rows in place: rejected for now, the data is seeded sample data and a
  migration path would add code that nothing exercises.
