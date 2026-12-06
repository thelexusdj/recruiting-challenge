# Plan

Living plan for the merchant-dashboard challenge. This file is the single source of
truth for unit order, dependencies, and status.

- **Maintained by:** AI assistant, updated in the same turn a unit changes state.
- **Authority:** `AGENTS.md` (working contract) and `adr/` (decisions). This file does
  not override either of them.
- **Language:** English, per `adr/0002-language-policy.md`.
- **Last updated:** 2026-12-06 (Iteration 9).

## How to read this file

| Status | Meaning |
|---|---|
| `pending` | Proposed, not authorized yet. |
| `authorized` | Human approved the unit; implementation not started. |
| `in progress` | Being implemented. |
| `blocked` | Waiting on a human decision or on human verification. |
| `done` | Implemented, verified by the human, documented, audited. |
| `dropped` | Decided not to do; reason recorded in the change log. |

## Current position

- **Next unit:** U0 — reproducible baseline.
- **In flight:** U14 (dependency alignment), pulled forward at human request on
  2026-12-06, before U0. `package.json` is updated; human verification is pending.
- **Blocked by:** nothing.
- **Scope:** quality issues and documentation only. No feature from the `README.md`
  menu (A, B, C, or a fourth option) is part of this plan.

## Units

Listed in execution order, not in numeric order.

| ID | Unit | Priority | Status | Depends on | ADR |
|---|---|---|---|---|---|
| U0 | Reproducible baseline + build evidence for D5 | core | pending | — | — |
| U1 | Extract `createApp()` from `server.ts` | core | pending | U0 | app factory |
| U2 | Single SQLite connection; metrics through the DAL | core | pending | U1 | single connection |
| U3 | Test harness: isolated DB, fixtures, HTTP client | core | pending | U1, U2 | — |
| U4 | Tenancy / IDOR in `GET /api/orders/:id` | core | pending | U3 | — |
| U7 | Decision D3: `created_at` storage format | core | pending | U3 | timestamp format |
| U6 | Decision D2: date-range contract + dashboard window | core | pending | U3, U7 | date range |
| U5 | Decision D1: refund semantics in revenue and metrics | core | pending | U3 | refund semantics |
| U8 | Decision D4: auth placeholder scope | core | pending | U3 | auth scope |
| U9 | Input validation at the edge | core | pending | U3 | — |
| U10 | JSON error contract | core | pending | U1 | — |
| U11 | XSS in `public/app.js` | core | pending | — | — |
| U12 | Executable architecture gates | core | pending | U2, U11 | gate strategy |
| U15 | `docs/api.md` and `docs/architecture.md` | core | pending | U0–U12 | — |
| U13 | DB constraints + composite index | optional | pending | U5, U9 | — |
| U14 | Type/dependency hygiene | optional | in progress | — | — |
| U16 | Close-out: gates, audit, commit boundaries, browser check | core | pending | U15 | — |

## Open decisions

Each decision closes inside its unit and is recorded in an ADR before implementation.

| ID | Decision | Needed by | Status |
|---|---|---|---|
| D1 | Is revenue gross sales, or sales minus refunds? Does a refund subtract its amount? | U5 | open |
| D2 | Is the range `[from, to)` or `[from, to]`? Who normalizes `to`? | U6 | open |
| D3 | `CURRENT_TIMESTAMP` (`YYYY-MM-DD HH:MM:SS`) vs `toISOString()` (`...T...Z`): unify to UTC ISO? What happens to existing rows? | U7 | open |
| D4 | Keep the `X-Merchant-Id` placeholder as-is, or validate that the merchant exists? | U8 | open |
| D5 | Express 4 runtime with `@types/express` 5: fix or document? | U14 | resolved: dev types aligned to Express 4; build evidence pending |

## ADRs

| ADR | Topic | Status |
|---|---|---|
| 0001 | Record new agreements as ADRs | accepted |
| 0002 | Language policy for AI-generated content | accepted |
| 0003 | Defer the mandatory prompt-history final section | accepted |
| 0004 | Append the audit entry on every AI response | accepted |
| 0005 | Maintain a living plan in `PLAN.md` | accepted |

ADR numbers are assigned when the file is created, so a proposal that is not yet
authorized does not reserve a number for later units.

## Out of scope

- Features A, B, C, and any fourth option from the `README.md` menu.
- Real authentication (JWT, sessions). The placeholder is documented, not replaced.
- Migration framework, frontend framework, validation library, `supertest`, `jsdom`,
  `eslint`: all require new dependencies.
- `decision_log.md`, `validation_design.md`, `signoff.md`, `written_answers.md`,
  commit messages, and the mandatory final section of `prompt_history.md`. Those are
  human-written.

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
