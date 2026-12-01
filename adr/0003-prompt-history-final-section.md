# ADR-0003: Defer the mandatory prompt-history final section

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`SUBMISSION.md` requires `prompt_history.md` to end with a section named
"What Claude (or your AI tool) got wrong", containing three or more specific examples.
The project is still in progress. The audit file is append-only and must remain a raw
transcript, not a curated document.

## Decision

- The mandatory final section is removed from `prompt_history.md` while the project is
  in progress.
- The human adds that section at the end of the project, before submission.
- The AI must not create, draft, or fill the section.
- `prompt_history.md` continues to receive append-only iterations with empty human
  analysis fields.
- `AGENTS.md` records this deferral so any future agent preserves it.

## Consequences

- The audit stays focused on the raw interaction during development.
- The human owns the final retrospective section and its examples.
- The human must remember to add the section before submission; `AGENTS.md` and this ADR
  make that requirement explicit.

## Alternatives considered

- Keep an empty placeholder in `prompt_history.md`: rejected because it adds noise and
  risks an AI filling it.
- Have the AI draft the section: rejected because it is a human-written submission
  artifact and must reflect the human's own review.
- Add the section incrementally after each iteration: rejected because the user wants to
  write it once, at the end, with the full project context.
