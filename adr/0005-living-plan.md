# ADR-0005: Maintain a living plan in PLAN.md

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

The unit plan was proposed in chat only. Chat is not durable: a new session, agent, or
model cannot see the order, the dependencies, or what is already done. `AGENTS.md:3.1`
requires explicit authorization before writing any file, which makes a continuously
updated plan impractical.

## Decision

- `PLAN.md` is the single source of truth for the unit plan, its order, and its status.
- The AI may create and edit `PLAN.md` at any time without per-turn authorization.
- This authorization covers `PLAN.md` only. Every other file keeps the gate in
  `AGENTS.md:3.1`.
- `PLAN.md` records unit id, scope, priority, status, dependencies, related ADR, and open
  decisions.
- `PLAN.md` is updated in the same turn a unit changes state, before the response is
  emitted.
- `PLAN.md` is written in English, following `adr/0002-language-policy.md`.
- `PLAN.md` does not replace `AGENTS.md`, the ADRs, or the human-written artifacts.

## Consequences

- The plan survives session and model changes.
- One more file changes on most turns; accepted.
- The plan can drift from reality if it is not updated; the same-turn rule mitigates it.
- `PLAN.md` is not a delivery artifact and is not scored as one.

## Alternatives considered

- Keep the plan in chat only: rejected, it is not durable.
- Use GitHub issues: rejected, requires network and accounts, out of scope.
- Put the plan inside `AGENTS.md`: rejected, it mixes a stable contract with volatile
  state.
