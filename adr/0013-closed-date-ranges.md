# ADR-0013: Closed date ranges

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** ADR-0007

## Context

ADR-0007 chose half-open ranges: `from` inclusive, `to` exclusive. The reasoning was that
half-open ranges tile without overlap and that a calendar day is naturally expressed as
`[start, next start)`.

Someone reading `from=10:00&to=12:00` reasonably expects 12:00 to be included. Half-open
surprises that reader, and the surprise is silent: the missing instant is invisible in the
response. The human decided that user-facing clarity wins and that the range must be closed.

## Decision

- Bounds are inclusive on both ends: `from <= created_at <= to`.
- `from` must be less than or equal to `to`; otherwise the request is rejected with
  `400 invalid_date_range`. A reversed range is a client error, not an empty result.
- A full calendar day is `from = first millisecond of the day`, `to = last millisecond of
  the day`, that is `start of the next day − 1 ms`.
- Consecutive ranges must not share a bound: `[a, b]` followed by `[b + 1 ms, c]`. Sharing
  `b` counts that instant twice.
- The dashboard computes the end of the local day in one named helper, not inline at each
  call site.

Everything else from ADR-0007 stands unchanged: canonical ISO 8601 UTC at the boundary,
`Z` required, both bounds required together, epoch milliseconds in storage, no timezone
conversion on the server, and client-owned day boundaries.

## Consequences

- The contract matches how people read a date range.
- The off-by-one moves to the caller. A client that sends the next midnight as `to` silently
  loses that day; the documentation states the `−1 ms` rule explicitly.
- Two adjacent closed ranges cannot share a bound, so a naive split double counts. This is
  the price of closure and is documented next to the contract.
- Boundary tests change meaning: `to` is now expected to be present and `to + 1 ms` absent.

## Alternatives considered

- Keep half-open (ADR-0007): rejected by human decision, less intuitive for readers.
- Use date-only strings to sidestep the instant problem: rejected, it reintroduces the
  timezone ambiguity that ADR-0007 removed.
- Accept `to` as "end of the period" and normalize on the server: rejected, the server would
  need to guess a period length and a timezone that the client never stated.
