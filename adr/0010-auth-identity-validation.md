# ADR-0010: Reject unknown merchants at the identity layer

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`X-Merchant-Id` is a placeholder identity: the client asserts who it is and the server
believes it. Before this ADR the middleware accepted any non-empty string, so
`X-Merchant-Id: m_typo` produced empty lists and `0` revenue instead of an error, and
`POST /api/orders` failed later on the foreign key with a `500`.

The contract in ADR-0009 makes the tenant flow typed and scoped, but it does not make the
identity true. This ADR closes the smallest honest part of that gap.

## Decision

- `authMiddleware` keeps reading `X-Merchant-Id` as the identity source. It stays the only
  file that reads the header.
- If the header is missing, respond `401 missing_merchant_id`.
- If the header names a merchant that does not exist, respond `401 unknown_merchant`.
- The check is one indexed lookup by primary key in `merchantsDal.exists`.
- A signed token is explicitly out of scope. When it arrives, it replaces the body of this
  middleware and nothing else.

## Consequences

- A typo or a fabricated id fails at the edge with a clear error instead of producing
  silent empty results.
- Every request now performs one extra primary-key lookup. Acceptable at this scale; a
  cache or a token claim would remove it later.
- `401` is used for both cases: from the client's point of view, an identity that does not
  resolve is an authentication failure, not an authorization one.
- The system still trusts the client completely. This ADR is a validation, not a security
  boundary, and must not be described as one.

## Alternatives considered

- Leave it as a placeholder and document it: rejected, a fabricated id currently looks like
  an empty account, which hides mistakes instead of reporting them.
- Respond `403`: rejected, it implies the identity was accepted.
- Respond `404`: rejected, it conflates an unknown merchant with an unknown resource.
- Implement tokens now: rejected, it is a larger change than the current evidence supports
  and would obscure the contract work in ADR-0009.
