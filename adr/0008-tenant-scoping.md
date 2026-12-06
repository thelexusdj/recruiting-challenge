# ADR-0008: Tenant scoping is a DAL invariant

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`GET /api/orders/:id` returned any order by id, regardless of the authenticated merchant.
U0 reproduced it: a request with `X-Merchant-Id: m_bistro` read an `m_acme` order and
received `200` with the full row, including customer email and amount.

The filter was missing in the DAL and the route had no way to add it: `getById(id)` did not
even receive the merchant. This is a class of defect, not a single bug. Every new query
written the same way would repeat it.

## Decision

- Every order query in `ordersDal` takes `merchantId` explicitly and filters by
  `merchant_id` in SQL.
- Routes never build tenancy filters. They pass the authenticated merchant and nothing
  else; the tenant boundary lives in one layer.
- A cross-tenant read is indistinguishable from a missing row: both return
  `404 { error: "not_found" }`. Returning `403` would confirm that the id exists.
- The invariant is enforced by tests, not by convention:
  - a behavioral matrix that exercises every read function against two merchants;
  - a source scan that fails when a query selects from `orders` without `merchant_id`.
- The scan is a heuristic, not a proof: it inspects SQL literals in the DAL file. Dynamic
  SQL built from fragments would slip past it, which is one more reason not to build SQL
  dynamically.

## Consequences

- The signature change ripples to every caller; the compiler finds them.
- New DAL methods are covered by the scan the moment they are written, which a
  hand-written matrix cannot do.
- Two tests must be maintained in step with the DAL: the matrix when functions change,
  the scan when the file layout changes.
- Aggregate queries are covered by the same rule, so `sumAmountByMerchant` cannot
  accidentally sum another merchant's orders.

## Alternatives considered

- Filter in each route: rejected, it duplicates the rule at every call site and is the
  exact shape that produced the original bug.
- Row-level security in the database: rejected, SQLite has none, and introducing a second
  mechanism would not remove the need for the DAL rule.
- Return `403` for foreign rows: rejected, it leaks existence and lets a caller enumerate
  ids.
- Rely on code review alone: rejected, the gate has to be executable.
