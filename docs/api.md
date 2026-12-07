# API reference

All endpoints except `/api/health` require the `X-Merchant-Id` header. A missing header
returns `401 { "error": "missing_merchant_id" }`; a header that names a merchant which does
not exist returns `401 { "error": "unknown_merchant" }`. Errors use the shape
`{ "error": string, "detail"?: string }`.

## Timestamps

- Storage is Unix epoch milliseconds in UTC. The API never exposes that representation.
- Request timestamps (`from`, `to`) must be canonical ISO 8601 UTC:
  `YYYY-MM-DDTHH:mm:ss.sssZ`.
- Responses return `created_at` in the same canonical form.
- Rejected with `400`: date-only values (`2026-12-01`), values without a designator
  (`2026-12-01T00:00:00`), offsets such as `+00:00`, and non-ISO input. JavaScript parses
  the first form as UTC and the second as local time, so they are not portable.
- The server never converts timezones. The client chooses the window and renders results
  in whatever zone it wants.

## Date ranges

Ranges are closed: `from` and `to` are both inclusive (`from <= created_at <= to`). Both
must be sent together; a half-specified range returns `400 { error: "incomplete_date_range" }`.
A range where `from` is later than `to` returns `400 { error: "invalid_date_range" }`, even
when `from` equals `to`.

To select a full calendar day, send the first millisecond of the day as `from` and the last
millisecond as `to`: `to = start of the next day − 1 ms`. Consecutive ranges must not share a
bound — `[a, b]` then `[b + 1 ms, c]` — or the shared instant is counted twice.

## `GET /api/health`

No auth. Returns `{ ok: true }`.

## `GET /api/orders`

Query: `from`, `to` (ISO 8601 UTC, both or neither), `limit` (default 100).
Returns `{ orders: Order[] }`, newest first.

`Order`:

| Field | Type | Notes |
|---|---|---|
| `id` | string | UUID. |
| `merchant_id` | string | |
| `customer_email` | string | |
| `total_amount` | integer | Cents. A `refund` row stores a positive amount. |
| `type` | `"sale"` \| `"refund"` | A refund row does not reverse its sale row. |
| `status` | string | |
| `created_at` | string | Canonical ISO 8601 UTC. |

## `GET /api/orders/:id`

Returns `{ order: Order }`. An order that belongs to another merchant is indistinguishable
from a missing one: both return `404 { error: "not_found" }`.

## `POST /api/orders`

Body: `{ customer_email, total_amount, type? }`. Returns `201 { order: Order }`.

Known gaps: input is only type-checked, not validated (see `PLAN.md`, U9).

## `GET /api/revenue?from=<ISO>&to=<ISO>`

Both bounds required. Returns **net** revenue: sales minus refunds.

```json
{
  "merchant_id": "m_acme",
  "from": "2026-11-07T00:00:00.000Z",
  "to": "2026-12-07T00:00:00.000Z",
  "revenue_cents": 123400,
  "revenue": 1234
}
```

`from` and `to` echo the normalized bounds that were applied, not the raw input.
`revenue_cents` can be negative when the window contains more refunds than sales; that is
deliberate (ADR-0014). Netting is per merchant, email and window — there is no link between
a refund and the sale it reverses.

`revenue` is `revenue_cents / 100` in major units. It is **deprecated** and kept only for
compatibility with existing consumers (ADR-0015); new consumers must use `revenue_cents`.

## `GET /api/metrics/summary`

Returns `{ merchant_id, total_orders, unique_customers, avg_order_value_cents }`.

All three counts are sales-only: a refund is not an order, so it does not enter
`total_orders`, `unique_customers` or the average ticket (ADR-0014). `avg_order_value_cents`
is rounded to whole cents.

## `GET /api/metrics/top-customers`

Query: `limit` (default 5). Returns
`{ customers: [{ customer_email, order_count, total_spent }] }`, highest `total_spent`
first.

`total_spent` is net per email: sales minus refunds. `order_count` counts sales only, so a
customer with only refunds appears with a negative `total_spent` and `order_count` 0.
