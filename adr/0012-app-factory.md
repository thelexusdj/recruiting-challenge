# ADR-0012: Build the Express app apart from its listener

- **Status:** Accepted
- **Date:** 2026-12-06
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`server.ts` called `app.listen()` at import time. That made the HTTP layer untestable in
process: any test that imported the app started a real listener on a fixed port.

The tenancy contract (ADR-0008, ADR-0009) and the identity rule (ADR-0010) were therefore
verified at three levels that never included the route translation: a DAL matrix, a unit
test over `withTenant`, and a `curl` run by hand. "The endpoint returns 404 for a foreign
order" was asserted by a human once, not by the suite.

## Decision

- `createApp()` lives in `src/app.ts` and returns a configured Express app without listening.
- `src/server.ts` is the only place that calls `listen`, and the only place that reads
  `PORT`.
- The middleware order inside `createApp` is part of the contract: JSON parser, static
  files, `/api/health`, then the three routers behind `authMiddleware`, then the error
  handler last.
- Tests bind an ephemeral port with `listen(0)` and use the built-in `fetch`. No new
  dependency is introduced.
- Tests close the server and its connections in an `after` hook, otherwise the runner does
  not exit.

## Consequences

- Route-level behaviour is now in the suite: `200`, `401 missing_merchant_id`,
  `401 unknown_merchant` and `404 not_found` are asserted against the real middleware chain.
- There are two entry points to keep straight: `app.ts` composes, `server.ts` runs.
- The error handler must keep four parameters; with three, Express would treat it as a
  normal handler and silently stop catching errors.
- `express.static('public')` resolves against the process working directory, so tests run
  from the repository root.

## Alternatives considered

- Export the app from `server.ts`: rejected, importing it would start listening.
- Add `supertest`: rejected, a dependency for what native `fetch` already covers.
- Keep verifying with `curl`: rejected, it is not repeatable and easy to skip.
- Start the server manually in a `before` hook with a fixed port: rejected, it collides with
  a developer's running instance and with parallel test files.
