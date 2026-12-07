# ADR-0015: Keep the legacy float `revenue` field

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none (amends ADR-0014)

## Context

ADR-0014 removed the `revenue` field from `/api/revenue` because it is a float in major
units and the repository convention says money stays in integer cents. The human rejected
that removal during review: other systems may already read `revenue`, and dropping a field
from a public response breaks them silently.

The convention in `AGENTS.md` is real, but a breaking change to a published field is a
different kind of cost, and the decision on which cost to pay belongs to the human.

## Decision

- `/api/revenue` returns both fields: `revenue_cents` (integer, authoritative) and
  `revenue` (`revenue_cents / 100`, in major units).
- `revenue` is documented as deprecated and kept for compatibility only.
- New consumers must use `revenue_cents`. `revenue` may lose precision for amounts that are
  not a whole number of major units.
- The integer-cents convention still governs storage and every other field; this is a
  documented, deliberate exception for one compatibility field, not a general relaxation.

## Consequences

- Existing consumers keep working.
- Two representations of the same amount can drift if someone edits one and not the other;
  they are computed from the same variable in one place to keep the risk low.
- The exception has to be mentioned whenever the "no floats" convention is enforced, so it
  does not become precedent.

## Alternatives considered

- Remove the field and accept the break (ADR-0014's original decision): rejected by the
  human, compatibility wins.
- Keep `revenue` as an integer in major units: rejected, it would silently change the
  meaning for every existing consumer.
- Return `revenue` as a string with fixed decimals: rejected, it is still a breaking change
  for consumers doing arithmetic.
