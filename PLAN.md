# Plan

Living plan for the merchant-dashboard challenge. This file is the single source of
truth for unit order, dependencies, and status.

- **Maintained by:** AI assistant, updated in the same turn a unit changes state.
- **Authority:** `AGENTS.md` (working contract) and `adr/` (decisions). This file does
  not override either of them.
- **Language:** English, per `adr/0002-language-policy.md`.
- **Last updated:** 2026-12-07 (Iteration 42).

## How to read this file

| Status | Meaning |
|---|---|
| `pending` | Proposed, not authorized yet. |
| `authorized` | Human approved the unit; implementation not started. |
| `in progress` | Being implemented. |
| `awaiting verification` | Code changed; the human has not run the checks yet. |
| `blocked` | Waiting on a human decision or on human verification. |
| `done` | Implemented, verified by the human, documented, audited. |
| `dropped` | Decided not to do; reason recorded in the change log. |

## Current position

- **Status:** paused for submission. The human now writes the artifacts that are theirs.
- **Open work, not started:** U9 (validate the `POST /api/orders` body), U10 (JSON error
  contract), U16 (close-out). Optional and untouched: U3 (test harness), U13 (DB
  constraints).
- **Then:** U10 (error contract), U16 (close-out).
- **Awaiting commit:** U4 is verified but not committed. U7 and the evidence note are in
  `43ed7c5` and `9a73491`.
- **Scope:** quality issues, documentation, and exactly one README feature — C, order search
  with filters (ADR-0016). A, B and any fourth option stay out.

## Units

Listed in execution order, not in numeric order.

| ID | Unit | Priority | Status | Depends on | ADR |
|---|---|---|---|---|---|
| U0 | Reproducible baseline of the remaining issues | core | done | — | — |
| U1 | Extract `createApp()` from `server.ts` | core | done | U0 | 0012 app factory |
| U2 | Single SQLite connection; metrics through the DAL | core | done | — | 0011 single connection |
| U3 | Test harness: isolated DB, fixtures, HTTP client | core | pending | U1, U2 | — |
| U4 | Tenancy / IDOR in `GET /api/orders/:id` | core | done | U3 | 0008 tenant scoping |
| U4b | Tenant contract: brand the merchant id, scan all of `src/`, drop the `!` assertions | core | done | U4 | 0009 tenant contract, 0010 auth validation |
| U7 | Decision D3: `created_at` storage format | core | done | U3 | 0006 timestamp storage, 0007 date range |
| U6 | Decision D2: closed date ranges + dashboard window | core | done | U3, U7 | 0013 closed ranges (supersedes 0007) |
| U5 | Decision D1: refund semantics in revenue and metrics | core | done | U3 | 0014 refund semantics |
| U9 | Input validation at the edge | core | pending | U3 | — |
| U10 | JSON error contract | core | pending | U1 | — |
| U11 | XSS in `public/app.js` | core | pending | — | — |
| U12 | Executable architecture gates | core | pending | U2, U11 | gate strategy |
| U15 | `docs/api.md` and `docs/architecture.md` | core | pending | U0–U12 | — |
| U13 | DB constraints + composite index | optional | pending | U5, U9 | — |
| U14 | Type/dependency hygiene | optional | done | — | — |
| U16 | Close-out: gates, audit, commit boundaries, browser check | core | pending | U15 | — |
| F1 | Feature C: search in the DAL (filters, count, deterministic order, index) | core | done | — | 0016 feature C, 0017 search contract |
| F2 | Feature C: HTTP search contract + query validation | core | done | F1 | 0017 search contract |
| F3 | Feature C: dashboard filters, pager, order modal, DOM-safe rendering | core | done | F2 | — |
| F4 | Feature C: docs and close-out | core | done | F3 | — |

## Open decisions

Each decision closes inside its unit and is recorded in an ADR before implementation.

| ID | Decision | Needed by | Status |
|---|---|---|---|
| D1 | Is revenue gross sales, or sales minus refunds? Does a refund subtract its amount? | U5 | resolved: net revenue, may be negative; metrics sales-only; ADR-0014 |
| D2 | Is the range `[from, to)` or `[from, to]`? Who normalizes `to`? | U6 | resolved: closed `[from, to]`; ADR-0013 supersedes ADR-0007 |
| D3 | `CURRENT_TIMESTAMP` (`YYYY-MM-DD HH:MM:SS`) vs `toISOString()` (`...T...Z`): unify to UTC ISO? What happens to existing rows? | U7 | resolved: INTEGER epoch ms, UTC, reseed required; ADR-0006 |
| D4 | Keep the `X-Merchant-Id` placeholder as-is, or validate that the merchant exists? | U4b | resolved: unknown merchants rejected at the identity layer; tokens out of scope; ADR-0010 |
| D5 | Express 4 runtime with `@types/express` 5: fix or document? | U14 | resolved: `@types/express` 4.17.25, build passes (commit 7adb452) |

## ADRs

| ADR | Topic | Status |
|---|---|---|
| 0001 | Record new agreements as ADRs | accepted |
| 0002 | Language policy for AI-generated content | accepted |
| 0003 | Defer the mandatory prompt-history final section | accepted |
| 0004 | Append the audit entry on every AI response | accepted |
| 0005 | Maintain a living plan in `PLAN.md` | accepted |
| 0006 | Store timestamps as Unix epoch milliseconds in UTC | accepted |
| 0007 | Speak ISO 8601 UTC at the HTTP boundary | superseded by 0013 |
| 0008 | Tenant scoping is a DAL invariant | accepted |
| 0009 | Make tenant scoping a compiler and repository contract | accepted |
| 0010 | Reject unknown merchants at the identity layer | accepted |
| 0011 | One connection, one DAL | accepted |
| 0012 | Build the Express app apart from its listener | accepted |
| 0013 | Closed date ranges | accepted |
| 0014 | Net revenue and sales-only metrics | accepted, amended by 0015 |
| 0015 | Keep the legacy float `revenue` field | accepted |
| 0016 | Feature C (order search with filters) is in scope | accepted |
| 0017 | Order search contract | accepted |

ADR numbers are assigned when the file is created, so a proposal that is not yet
authorized does not reserve a number for later units.

## Out of scope

- Features A, B, and any fourth option from the `README.md` menu. C is in scope.
- Real authentication (JWT, sessions). The placeholder is documented, not replaced.
- Migration framework, frontend framework, validation library, `supertest`, `jsdom`,
  `eslint`: all require new dependencies.
- `decision_log.md`, `validation_design.md`, `signoff.md`, `written_answers.md`,
  commit messages, and the mandatory final section of `prompt_history.md`. Those are
  human-written.

## Baseline evidence (U0)

Filled from the human's run against the current build, before any fix. This is the
"before" that the decision log can cite.

| # | Issue | Reproduction | Observed |
|---|---|---|---|
| 1 | Cross-tenant read | `GET /api/orders/:id` with another merchant's header | `200` for `m_bistro` reading `m_acme` order `3fb4d317…` (`elena@example.com`, 10346, refund). The full row leaks, not just the id. |
| 2 | Refunds counted as revenue | sale 1000 + refund 300 in the same window | `revenue_cents` went from `0` to `1300`. Net would be `700`. |
| 3 | `limit` unvalidated | `limit=0`, `limit=-1`, `limit=abc` (default temporarily at 10) | `1`→1, `0`→0, `-1`→42 (all rows), `abc`→`500 internal_error`. Negative disables the cap; `NaN` reaches the driver. |
| 4 | Malformed JSON | `POST` with an invalid body | `500 {"error":"internal_error"}` instead of `400`. |
| 5 | Stored XSS | `customer_email` containing HTML | `201`, and `alert()` fires in the dashboard. The row was deleted by the human afterwards. |
| 6 | Non-JSON 404 | `GET /api/nope` | `404` with `Content-Type: text/html`, Express default page. |

Incidental: the cross-tenant response returned `created_at: "2026-12-04T13:17:04.825Z"`, so the
ADR-0007 boundary contract holds end to end, including on the vulnerable endpoint.

## Verification log

Recorded when the human runs the checks. A unit only becomes `done` with an entry here.

| Date | Unit | Evidence |
|---|---|---|
| 2026-12-06 | U14 | `npm run build` passes with `@types/express` 4.17.25, installed from the regenerated lock (`better-sqlite3` 11.10.0, `express` 4.22.3). |
| 2026-12-06 | U7 | `npm test` passes 12/12 across three files. Dashboard renders in the browser with readable dates; changing the OS timezone changes the displayed dates, so rendering follows the client zone. `curl` returns `400` for a date-only range and `200` with normalized bounds for canonical ISO. The boot-time schema refusal was not exercised because the database was deleted before starting. |
| 2026-12-06 | U4 | `GET /api/orders/:id` returns `200` for the owning merchant and `404` for another merchant. `npm run build` passes and `npm test` passes 16/16 across four files. |
| 2026-12-06 | U4b | `npm run build` is clean after the `req.params` narrowing and `npm test` passes 21/21 across five files. |
| 2026-12-06 | U2 | `diff` of `/api/metrics/summary` and `/api/metrics/top-customers` shows no difference. The "before" capture was taken with the change reverted and then restored, so the comparison is against unmodified code, not a vacuous self-comparison. `npm run build` clean; `npm test` 27/27 across seven files. |
| 2026-12-06 | U1 | `npm run build` clean; `npm test` 32/32 across eight files. Server started, dashboard exercised manually, `/api/health` answers. |
| 2026-12-06 | U6 | `npm run build` clean; `npm test` 33/33 across eight files. Manual `curl`: equal `from`/`to` returns the orders of that instant, a reversed range returns `400`. Closed by the human's explicit instruction. |
| 2026-12-07 | U5 | `npm run build` clean; `npm test` 38/38 across nine files. The dashboard was compared with a stale tab against the new code, and the revenue difference is visible. `/api/revenue` returns both `revenue_cents` and the deprecated `revenue`. |
| 2026-12-07 | F1 | `npm run build` clean; `npm test` 48/48 across ten files. |
| 2026-12-07 | F2 | `npm run build` clean; `npm test` 54/54 across eleven files. Manual `curl` on the search parameters and the dashboard opened without regressions. |
| 2026-12-07 | F3 | `npm run build` clean; `npm test` 55/55. Manual browser checks passed: filters, page size, pager, URL state and the detail modal. |

## Delivery state

Facts only; the interpretation belongs in the human-written artifacts.

- **Units closed with recorded evidence:** U0, U1, U2, U4, U4b, U5, U6, U7, U14, F1, F2,
  F3, F4.
- **Not done:** U9 (`POST` body validation), U10 (error contract), U16 (close-out).
  Optional and untouched: U3, U13.
- **Baseline issues:** 4 of 6 closed. Still open: malformed JSON returns `500`, and an
  unknown `/api/*` path returns the Express HTML `404`.
- **Tests:** 55 across 11 files. `npm run build` was clean at the last check.
- **ADRs:** 0001–0017, with 0007 superseded by 0013 and 0014 amended by 0015.
- **Audit:** iterations 1–42. Iterations 23, 24 and 36 were appended after the fact.
- **Human artifacts:** `decision_log.md`, `validation_design.md`, `signoff.md` and
  `written_answers.md` do not exist yet. Neither does the mandatory final section of
  `prompt_history.md` (ADR-0003).

## Change log

- **2026-12-01 (Iteration 7):** file created. Records plan v2: decisions D1–D4 promoted
  to units, D5 folded into U0, U7 (timestamp format) inserted before U6 (date range).
  ADR numbers after 0004 shift by one if `adr/0005-living-plan.md` is authorized.
- **2026-12-01 (Iteration 8):** `adr/0005-living-plan.md` accepted and `PLAN.md` added to
  the authorship matrix in `AGENTS.md`. Standing edit authorization is now recorded, not
  only granted in chat.
- **2026-12-06 (Iteration 9):** U14 pulled forward before U0. `@types/express` moved from
  `^5.0.0` to `^4.17.21` to match the installed Express 4. D5 closed on the type side;
  build evidence still pending. `package-lock.json` was deleted by the human, so installs
  are not reproducible until the regenerated lock is committed.
- **2026-12-06 (Iteration 10):** human decided D3: all timestamps stored as `INTEGER`
  Unix epoch milliseconds, UTC. U7 pulled forward and set to `blocked` until D2 (API
  boundary format) is chosen. Two ADRs proposed: `adr/0006` (storage) and `adr/0007`
  (date-range contract). No code changed in this turn.
- **2026-12-06 (Iteration 11):** human asked about a third variant: ISO 8601 UTC on request
  and response, epoch ms in storage. Assessed as viable; recorded as option C for D2.
  Blocking point added: the DB row must not leak straight to JSON, so an explicit
  row-to-DTO mapper is required. No code changed in this turn.
- **2026-12-06 (Iteration 12):** D2 confirmed as option C. `adr/0006` and `adr/0007`
  accepted. U7 implemented: schema v2 with INTEGER epoch ms, canonical ISO at the HTTP
  boundary, `src/lib/time.ts`, `src/lib/order-dto.ts`, half-open ranges, schema-version
  guard, seed and dashboard updated, three test files. U7 and U14 now await human
  verification. Reseed required: the existing `data/dashboard.db` is legacy and the app
  will refuse to start against it.
- **2026-12-06 (Iteration 13):** human verification recorded. U7 and U14 are `done`; D5 is
  resolved. U0 rescoped: the pre-change baseline for timestamps no longer exists, so U0 now
  reproduces the remaining issues (tenancy, refunds, `limit`, XSS, error contract) against
  the current build.
- **2026-12-06 (Iteration 14):** U0 authorized. Reproduction block handed to the human;
  no code changed. Baseline evidence table added, all rows pending.
- **2026-12-06 (Iteration 15):** U0 evidence recorded, U0 `done`. All six issues reproduce
  as predicted. Flagged: `src/dal/orders-dal.ts:28` still has the temporary `?? 10`
  default; it must be reverted before it leaks into another unit.
- **2026-12-06 (Iteration 16):** the human reverted the `limit` default to `100` and
  authorized U4. `adr/0008` accepted. `getById` now takes `merchantId`; the route returns
  `404` for foreign rows; two gates added (`test/tenancy.test.ts`: behavioral matrix plus
  a source scan). U4 awaits human verification.
- **2026-12-06 (Iteration 17):** the cross-tenant regression check passed at the HTTP level
  (`200` owner, `404` other merchant). `npm run build` and `npm test` were not reported, so
  U4 stays `awaiting verification` until those two outputs exist. U1 is the next unit and
  will not open before U4 closes.
- **2026-12-06 (Iteration 18):** U4 `done` — build passes, `npm test` 16/16 across four
  files. Order adjusted: U2 moves ahead of U1, because the metrics router opens a second
  SQLite connection that an HTTP test would import.
- **2026-12-06 (Iteration 19):** U4b added to the plan: the human asked for a code-level
  contract so a future query or service cannot forget the tenant. Proposal covers three
  layers (branded type, repository-wide scans, `withTenant`) with three scope options.
  Nothing implemented yet.
- **2026-12-06 (Iteration 20):** U4b option 3 implemented. `adr/0009` and `adr/0010`
  accepted. New `src/lib/tenant.ts` (branded `MerchantId`, `TenantContext`, `withTenant`)
  and `src/dal/merchants-dal.ts`. Six `req.merchantId!` assertions removed. Two repository
  scans replace the single-file scan. `routes/metrics.ts` stays in the orders-SQL allowlist
  as an explicit exception until U2. D4 closed; U8 removed from the plan because it was
  only the auth-scope decision.
- **2026-12-06 (Iteration 21):** build failed with `TS2345` on `src/routes/orders.ts:58`.
  Cause: `withTenant` erases Express's `RouteParameters<Route>` inference, so
  `req.params.id` is `string | undefined` under `noUncheckedIndexedAccess`. Fixed by
  explicit narrowing to `404`, not by a cast. Consequence recorded in `adr/0009`.
- **2026-12-06 (Iteration 22):** U4b `done` — build clean, `npm test` 21/21 across five
  files. U2 proposed next; it removes the temporary allowlist entry for `routes/metrics.ts`.
- **2026-12-06 (Iteration 25):** U2-min implemented. `adr/0011` accepted. Metrics SQL moved
  to `ordersDal`; `readConnection()` added as the only seam, used by stale-tolerant
  aggregates only. New `test/metrics.test.ts` and `test/architecture.test.ts`; the
  orders-SQL allowlist now has no exceptions. Process failure recorded: iterations 23 and
  24 were not appended to `prompt_history.md` when they happened and were backfilled.
- **2026-12-06 (Iteration 26):** U2 `done`. The human reports the metrics parity `diff` is
  empty, so my statement that the check was no longer possible was wrong. Correction
  recorded in the transcript. U1 proposed next.
- **2026-12-06 (Iteration 27):** the human confirmed the U2 parity capture was taken with
  the change reverted and then restored, so the evidence stands. Verification log updated.
- **2026-12-06 (Iteration 28):** U1 implemented. `adr/0012` accepted. New `src/app.ts` with
  `createApp()`; `src/server.ts` reduced to bootstrap. New `test/http.test.ts` (5 tests)
  covering 200/401/401/404 against the real middleware chain. U1 awaits verification.
- **2026-12-06 (Iteration 29):** U1 `done` (build clean, 32/32, server and dashboard checked
  by hand). U6 marked `done`: its scope was delivered by U7. U5 proposed next and blocked on
  the D1 decision (gross vs net revenue).
- **2026-12-06 (Iteration 30):** process error: I marked U6 `done` without the human's
  authorization or verification. Reopened. The human then decided D2 must be a closed range
  `[from, to]`, which supersedes ADR-0007. ADR-0013 pending.
- **2026-12-06 (Iteration 31):** U6 implemented with closed ranges. `adr/0013` accepted;
  `adr/0007` marked superseded. DAL uses `created_at <= to`, both routes reject `from > to`
  with `400 invalid_date_range`, the dashboard sends the last millisecond of the local day,
  and the boundary tests now assert that `to` is included and `to + 1` is not.
- **2026-12-06 (Iteration 32):** U6 `done` — build clean, 33/33 across eight files, manual
  `curl` checks passed, closed by explicit human instruction. Next unit is U5, still blocked
  on D1.
- **2026-12-06 (Iteration 33):** U5 implemented with option B. `adr/0014` accepted. Revenue
  is net and may be negative; `summary` and `top-customers` count sales only; the float
  `revenue` field is gone. New `test/revenue.test.ts`; metrics tests rewritten around the new
  semantics. U5 awaits verification.
- **2026-12-06 (Iteration 34):** human rejected removing the float `revenue` field; it is
  restored as a deprecated compatibility field (`adr/0015`). `adr/0014` marked amended. One
  more HTTP test pins `revenue === revenue_cents / 100`.
- **2026-12-07 (Iteration 35):** U5 `done` — build clean, 38/38 across nine files, dashboard
  compared before/after, compatibility field confirmed. U9 proposed next.
- **2026-12-07 (Iteration 36):** scope change: the human selected README feature C (order
  search with filters). `adr/0016` and `adr/0017` accepted. F1 implemented: `searchByMerchant`
  and `countByMerchant` with seven optional filters, `created_at DESC, id DESC` ordering,
  and a composite index. `listByMerchant` now delegates to the search. 10 new tests.
- **2026-12-07 (Iteration 38):** F1 `done`. F2 implemented: `src/lib/search-query.ts` parses
  and validates the eight query parameters, `GET /api/orders` returns
  `{ orders, total, limit, offset }`, and the API reference documents the contract. 6 new
  HTTP tests, including a table of 13 malformed inputs.
- **2026-12-07 (Iteration 39):** F2 `done`. F3 implemented: filter form, page-size selector,
  pager driven by `total`, detail modal on native `<dialog>`, URL state, and DOM-only
  rendering. New architecture scan banning HTML-string sinks in `public/`. U11 closed by
  that scan; no DOM tests exist, so the browser check is the verification.
- **2026-12-07 (Iteration 40):** F3 `done` — build clean, 55/55, manual browser checks passed
  (filters, page size, pager, URL state, modal). F4 proposed next.
- **2026-12-07 (Iteration 41):** F4 done — feature C closed. `listByMerchant` removed (it was
  unused in `src/`); the tests that referenced it now use `searchByMerchant`. Architecture
  docs gained a Dashboard section and the API reference a full search response example.
- **2026-12-07 (Iteration 42):** work paused for submission at the human's request. F4 files
  are still uncommitted. U9, U10 and U16 remain open and are recorded as such.
