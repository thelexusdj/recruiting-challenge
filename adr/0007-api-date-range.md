# ADR-0007: Speak ISO 8601 UTC at the HTTP boundary

- **Status:** Superseded by ADR-0013
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

ADR-0006 stores timestamps as epoch milliseconds. Consumers of the API, including the
dashboard in `public/`, read and write dates. Exposing raw integers would force every
client to know the unit and would make `curl` output unreadable, while exposing text
would reintroduce the ambiguity the storage change removed.

The API is also instant-based: a dashboard that shows "last 30 days" means 30 local
calendar days for the person looking at the screen, not 30 days in the server's zone.

## Decision

- Request and response timestamps use the canonical ISO 8601 UTC form
  `YYYY-MM-DDTHH:mm:ss.sssZ`.
- The `Z` designator is required. Date-only values (`2026-12-01`) and date-time values
  without a designator (`2026-12-01T00:00:00`) are rejected with `400`. JavaScript
  parses the first as UTC and the second as local time, so the same string denotes
  different instants on different machines.
- Validation is canonical, not permissive: a strict shape check, then `Date.parse`, then
  re-serialization with `toISOString()` and a character-by-character comparison. Values
  such as `December 1, 2026` or `2026-02-30T00:00:00.000Z` are rejected.
- More than three fractional digits is rejected rather than silently truncated.
- Date ranges are half-open: `from` is inclusive, `to` is exclusive. Both are required
  together; a half-specified range returns `400 incomplete_date_range`.
- `/api/revenue` echoes the normalized bounds that were applied, not the raw input.
- Database rows never reach JSON directly. An explicit row-to-DTO mapper converts
  `created_at` from integer to ISO string in every response.
- The client decides day boundaries. The dashboard computes the start of the local day
  and sends instants.

## Consequences

- Consumers get readable, unambiguous values; the dashboard can render in the browser's
  timezone with `toLocaleDateString()` and no extra work.
- Two representations exist (integer in storage, string on the wire), so the mapper is
  mandatory. A route that returns raw rows would leak integers.
- Payloads grow by roughly 16 bytes per timestamp. Irrelevant at this scale.
- Strictness surprises clients that send date-only strings or offsets such as `+00:00`.
  That is intentional: accepting them would move the ambiguity back into the parser.
- Two clients in different timezones asking for "today" receive different windows. That
  is correct for a dashboard and is documented.

## Alternatives considered

- Epoch milliseconds on the wire: rejected because it makes every consumer know the unit
  and makes debugging by hand harder.
- ISO with optional designator or date-only forms: rejected, it makes the instant depend
  on the parser and the machine, which is the original bug.
- Permissive `Date.parse` with no shape check: rejected, it accepts non-ISO input and
  hides format drift.
- Let routes serialize rows implicitly: rejected, the response shape would change
  silently whenever storage changes.
