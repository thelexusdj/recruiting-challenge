# ADR-0009: Make tenant scoping a compiler and repository contract

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

ADR-0008 fixed the leak and added two tests scoped to `src/dal/orders-dal.ts`. The
contract was still weak in three ways:

1. `req.merchantId` was a plain `string`, and so was the DAL parameter. Nothing stopped a
   handler from passing `req.query.merchant_id` instead of the authenticated merchant;
   the compiler accepted it.
2. `req.merchantId!` (six call sites) asserted non-null instead of proving it. A router
   mounted without the auth middleware would compile and fail at runtime.
3. The scan only inspected one file. A new `reports-dal.ts`, or SQL written inline in a
   route, escaped it entirely.

## Decision

Three layers, each catching what the previous one cannot.

- **Type.** `MerchantId` is a branded string. `asMerchantId` is the only producer and is
  called from the identity layer only. DAL signatures take `MerchantId`, so a raw request
  string no longer compiles.
- **Structure.** Two repository-wide rules, enforced by tests over `src/`:
  - only `db.ts` (DDL), `dal/orders-dal.ts` and `scripts/seed.ts` may name the `orders`
    table in SQL;
  - every SQL literal in `src/dal/` that touches `orders` must carry `merchant_id`:
    `merchant_id = ?` for reads, updates and deletes, and the column present in the
    column list for inserts.
- **HTTP edge.** `withTenant(handler)` receives a resolved `TenantContext` as an argument.
  Handlers cannot read `req.tenant` at all. If no tenant was resolved, the wrapper answers
  `401 missing_merchant_id` and the handler never runs, so a router mounted without the
  middleware fails loudly instead of querying unscoped.

## Consequences

- Passing a request-supplied string where a tenant is expected is a compile error, caught
  by `npm run build` over `src/`.
- New SQL has to live in the DAL, and new DAL queries are scanned automatically.
- `req.merchantId` disappears; six non-null assertions go with it.
- The wrapper erases Express's route-parameter inference: a path like `/:id` is no longer
  narrowed from the route string, so `req.params.id` is `string | undefined` under
  `noUncheckedIndexedAccess` and must be narrowed explicitly.
- The scans are heuristics over SQL literals. Dynamically composed SQL escapes them, which
  is another reason not to compose SQL dynamically.
- Test files are not type-checked today, so the brand protects production code only.

## Alternatives considered

- Keep the documentation rule only: rejected, a rule that is not executed is a suggestion.
- Validate tenancy in each route: rejected, duplicates the rule at every call site.
- Runtime assertion helper instead of a brand: rejected, it fails at the first request
  rather than at build time.
- Generate SQL through a query builder that injects the filter: rejected, it adds a
  dependency and hides the SQL the reviewers need to read.
