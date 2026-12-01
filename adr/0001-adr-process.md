# ADR-0001: Record new agreements as ADRs

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

This repository is a human-AI collaboration with strict authorization and audit rules.
Agreements reached in one session must remain visible and binding when the AI tool,
session, or model changes. Chat history is not a reliable source of truth for future
agents.

## Decision

Every new agreement or decision is recorded as a separate Markdown file in `adr/`.

- Naming: `NNNN-short-title.md`, with `NNNN` zero-padded and sequential.
- One file per agreement; do not bundle multiple decisions into one ADR.
- Required sections: title, status, date, context, decision, consequences, and
  alternatives considered.
- ADRs are append-only. Do not rewrite an accepted ADR. If a decision changes, create a
  new ADR and mark the old one as superseded by the new one.
- The AI may draft an ADR, but it must not create or modify one without explicit human
  authorization. The human approves the decision.
- ADRs are written in English, following the repository language policy.
- `AGENTS.md` is the entry point; it must point agents to `adr/` before proposing
  changes.

## Consequences

- Decisions survive changes of AI, session, or model.
- Reviewers can trace why a choice was made without reading the whole chat history.
- The project gains one small file per agreement; this overhead is accepted.
- ADRs are not a substitute for `decision_log.md` (a human-written submission artifact)
  or `prompt_history.md` (the raw audit transcript).

## Alternatives considered

- Keep decisions only in chat: rejected because it is not durable and future agents
  cannot rely on it.
- Put all decisions in one file: rejected because it is harder to review, link, and
  supersede individual decisions.
- Let the AI create ADRs without approval: rejected because it violates the
  authorization gate.
