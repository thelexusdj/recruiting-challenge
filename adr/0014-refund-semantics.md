# ADR-0014: Net revenue and sales-only metrics

- **Status:** Accepted — amended by ADR-0015
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

A `refund` row stores a positive amount and its own `type`. Every aggregate summed
`total_amount` without looking at the type, so a refund *increased* revenue. U0 reproduced
it: a sale of 1000 followed by a refund of 300 moved `revenue_cents` from 0 to 1300 instead
of 700.

The data model has no link between a refund and the sale it reverses (see
`docs/architecture.md`), so netting cannot be done pairwise. It has to be defined per
aggregate.

## Decision

- **Revenue** is net: `sum(sales) − sum(refunds)` over the requested window. It may be
  negative when a window contains more refunds than sales. Negative is kept, not clamped to
  zero.
- **Average order value** is computed over sales only. A refund is not an order, so it must
  not enter the denominator.
- **`total_orders`** counts sales only, and **`unique_customers`** counts distinct emails
  among sales.
- **`top-customers.total_spent`** is net per email: sales minus refunds for that email.
  **`order_count`** counts sales only. A customer with only refunds appears with a negative
  total and `order_count` 0.
- The float `revenue` field is removed from `/api/revenue`; `revenue_cents` is the contract.
- Netting is per merchant, email and window. It is not a reversal relationship.
- Unknown `type` values are treated as sales until validation (U9) and a `CHECK` (U13)
  make them impossible.

## Consequences

- Dashboard numbers change for merchants that have refunds. That is the fix, not a
  regression.
- `revenue_cents / total_orders` no longer equals `avg_order_value_cents`, because the first
  is net and the second is gross. Documented in the API reference.
- A refund-only customer becomes visible with a negative net, which is honest and slightly
  surprising the first time it is seen.
- Removing `revenue` is a breaking change for the response shape. The only consumer is the
  dashboard, which uses `revenue_cents`.

## Alternatives considered

- **Gross only** (ignore refunds in revenue): rejected, a refund would never affect the
  bottom line, which is worse than the original bug for anyone reading revenue as income.
- **Net everywhere, including the average**: rejected, it produces a per-order number that
  corresponds to no real order.
- **Link refunds to their sale with a `refunded_order_id`**: the structurally correct fix,
  but it changes the schema, the seed, the write path and every aggregate, and the challenge
  does not require partial refunds today. Recorded as the better long-term shape.
- **Clamp negative revenue to zero**: rejected, it hides an accounting fact and makes the
  number impossible to audit.
