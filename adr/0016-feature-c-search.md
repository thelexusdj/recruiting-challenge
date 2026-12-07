# ADR-0016: Feature C (order search with filters) is in scope

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`README.md:14` requires exactly one feature from the menu. The plan approved on
2026-12-01 deliberately excluded all of them to focus on quality issues first. That
exclusion was a sequencing decision, not a rejection of the requirement.

With the remaining time available, the human chose feature C. The reason is fit: the
codebase has just been through tenancy, timestamps and validation work, and search sits on
top of exactly those three seams. A different feature (CSV export, webhooks) would start a
new axis instead of deepening an existing one.

## Decision

- The selected feature is **C: order search with filters**, and it is the only feature.
- `GET /api/orders` is extended rather than duplicated with a `/search` route: same
  resource, more filters.
- Filters arrive as query parameters. Pagination is server-side, also by query parameters.
- The UI stays on plain HTML and JavaScript. The order detail opens in a centred modal,
  closable with an X.
- Page size is selectable: 5, 10, 20, 50, 100 or 300 rows.
- The `type` filter is included because the menu entry names it (`README.md:61`).
- The `status` filter is included even though the current seed only produces `completed`;
  the filter is exercised by tests with varied statuses, not by the demo data.
- Validation of the `POST /api/orders` body remains a separate unit (U9). This feature
  validates query parameters only.

## Consequences

- The plan now contains a feature and the "no features" scope line is obsolete.
- The dashboard's recent-orders table becomes a search result table, driven by filters.
- The new UI must render rows without `innerHTML`, otherwise it would multiply the XSS
  surface that `public/app.js` already has. That pulls U11 into the feature's UI unit.
- `EVALUATION.md:51` asks where the AI was pushed back on; the filter list, the ordering
  tiebreaker and the `total` count are all places where the human's brief and the
  implementation reasoning had to be reconciled.

## Alternatives considered

- **Feature A (CSV export)**: rejected, it adds a serialisation format and a large-result
  strategy without exercising any seam the project already has.
- **Feature B (webhooks)**: rejected, it needs delivery guarantees, retries and an outbound
  caller, which is a much larger surface than the remaining time supports.
- **A fourth option**: rejected, there is no gap in the system that a custom feature would
  fill better than search.
- **No feature at all**: rejected, it fails an explicit requirement of the challenge.
