# ADR-0017: Order search contract

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

Feature C needs a query shape: which filters exist, how pagination works, how results are
ordered, and how the caller knows how many rows match. The choices are not cosmetic — a
non-deterministic order silently breaks pagination, and a missing total makes a page
selector impossible.

## Decision

`GET /api/orders` accepts these query parameters:

| Parameter | Type | Rule |
|---|---|---|
| `from`, `to` | canonical ISO 8601 UTC | closed range, both or neither (ADR-0013) |
| `status` | string | exact match |
| `type` | `sale` \| `refund` | exact match |
| `email` | string | exact match, case-insensitive |
| `min_amount_cents`, `max_amount_cents` | integer | inclusive bounds |
| `limit` | integer | page size, 1..300, default 100 |
| `offset` | integer | ≥ 0, default 0 |

- The response is `{ orders, total, limit, offset }`. Additive: existing consumers keep
  working.
- `total` is a `COUNT(*)` with the same filters, computed in a second statement.
- Ordering is `created_at DESC, id DESC`. The `id` tiebreaker is mandatory: timestamps have
  millisecond resolution, so ties exist, and without a tiebreaker SQLite may return them in
  a different order on each query, which makes pages overlap or skip rows.
- An absent filter means no filter. An empty string is treated as absent by the HTTP layer,
  not by the DAL.
- The tenant predicate is **not** produced by the filter builder. Each statement hardcodes
  `WHERE merchant_id = ?` and the builder only appends `AND ...` conditions, so a bug in the
  builder cannot remove the tenant filter (ADR-0009).
- Pagination is offset-based. A composite index `(merchant_id, created_at DESC, id DESC)`
  serves the filter-and-sort pattern.
- Search runs on the writer connection: it is user-facing data that must reflect the
  caller's own writes. `readConnection()` stays reserved for stale-tolerant aggregates
  (ADR-0011).

## Consequences

- Page selectors need `total`; `offset` maps to `(page - 1) * limit` in the client.
- `COUNT(*)` and deep `OFFSET` both degrade with volume. Keyset pagination is the fix if it
  ever matters; documented, not built.
- The email filter cannot use an index unless a `COLLATE NOCASE` index is added. At this
  size it scans the merchant's rows; noted as the next optimisation, not current work.
- Two endpoints now read orders; the tenancy scan covers both because they live in the DAL.
- `limit` changes meaning from "maximum rows" to "page size" with a ceiling of 300. That
  supersedes the 1..100 ceiling proposed in U9 for this parameter.

## Alternatives considered

- A separate `/api/orders/search` route: rejected, it duplicates the resource and doubles
  the tenancy surface for no gain.
- Keyset (cursor) pagination: rejected for now, it cannot express "page 3 of 9" without
  extra state, and the UI is a page selector.
- Partial email search (`LIKE '%x%'`): rejected, it can never use an index and turns a
  lookup into a full scan per request.
- Ordering by `created_at` alone: rejected, ties make pagination non-deterministic.
- Returning only `has_more` instead of `total`: rejected, the UI needs the count to render
  page numbers, and a second round trip would be worse than one extra count.
