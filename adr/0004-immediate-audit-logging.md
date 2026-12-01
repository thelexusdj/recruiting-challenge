# ADR-0004: Append the audit entry on every AI response

- **Status:** Accepted
- **Date:** 2026-12-01
- **Deciders:** Human (Erick Laureano Lechuga) and AI assistant
- **Supersedes:** none

## Context

`INIT.md:15` requires an audit of every human-AI interaction, starting from the first
prompt. `AGENTS.md:3.5` makes `prompt_history.md` append-only and verbatim.
`AGENTS.md:3.1` requires explicit human authorization before writing any file. In
practice that gate delayed the audit write, and one turn was produced and never
recorded (Iteration 4, the work-plan response).

Iteration 1 already asked for a standing authorization to maintain the audit after
each iteration, and Iteration 2 granted it. The practice was never written into
`AGENTS.md`, so it did not survive the turn and failed on the first long response.

## Decision

- Every assistant response is appended to `prompt_history.md` in the same turn,
  before the human reads it.
- This is a standing, narrowly scoped authorization: appending to `prompt_history.md`
  does not require per-turn human approval. No other file is covered.
- The entry contains the human prompt and the assistant response verbatim, with the
  human analysis fields empty.
- The entry is written before the response is emitted, and the emitted text must match
  the recorded text.
- If the write fails, the assistant reports the failure and does not claim the turn is
  recorded.
- Only append. Never edit, reorder, renumber, summarize, or curate earlier entries.
- Turns without an assistant response produce no entry.
- The rule applies from Iteration 4, which is backfilled together with the first entry
  written under this rule.

## Consequences

- The audit can no longer silently lose a turn.
- `prompt_history.md` grows by one entry per turn, including long planning responses.
  This cost is accepted.
- Every turn performs one write; a failed write is visible instead of silent.
- The authorization gate in `AGENTS.md:3.1` keeps applying to every other file.
- The AI still never fills the human analysis fields.

## Alternatives considered

- Keep per-turn authorization for audit writes: rejected, it is the failure mode this
  ADR fixes.
- Append at the end of the session: rejected, turns get lost and reconstruction is not
  verbatim.
- Summarize turns to keep the file small: rejected, it violates `SUBMISSION.md:17`.
- Write the entry after emitting the response: rejected, the response can be emitted
  and the write forgotten.
