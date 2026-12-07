# Decision Log — Erick Laureano Lechuga

## Authorship declaration

> - *"I wrote this sign-off entirely without AI assistance."*
---

## Issues addressed

> Defects, security smells, architectural problems, missing pieces, scaling risks — anything you decided was worth your time. For each, fill in **every** sub-field. An empty field is a worse signal than an awkward answer.

- **Issue 1 — datetimes without standar**
  - **What was wrong or weak:** the app use non standar datetimes for save information and requests
  - **Shape of my improvement:** i decide use a epoch time in UTC for save information and use ISO 8601 UTC for request for UX whit strings and fast querys with integer comparation.
  - **Confidence (1–10):** 10
  - **What would falsify this fix:** stresst test that prove is better compare string datetimes with ms that integer
  - **I disagreed with Claude on:** IA propose only use ISO format, i decide use both forms
  - Alternatives I considered and rejected:

- **Issue 2 — <short title>**
  - What was wrong or weak:
  - Shape of my improvement:
  - **Confidence (1–10):**
  - **What would falsify this fix:**
  - **I disagreed with Claude on:**
  - Alternatives I considered and rejected:

- **Issue 3 — <short title>**
  - What was wrong or weak:
  - Shape of my improvement:
  - **Confidence (1–10):**
  - **What would falsify this fix:**
  - **I disagreed with Claude on:**
  - Alternatives I considered and rejected:

## Feature chosen

- **Feature:**
- **Why this one and not the others:**
- **What I cut to ship it in budget:**
- **Confidence (1–10) that the shape I picked is the right one:**
- **What would change my mind:**

## Things I noticed but did NOT fix

> Class-of-bug instances you saw and chose not to touch. For each, name the *reason* you cut it (scope / time / dependency / "needs a larger conversation").

-

## Docs / code I left alone deliberately

-

## What I'd do with another 6 hours

-

## Where I felt uncertain

> At least three places in this submission where you were not confident. Genuine uncertainty is a strength signal. "Nothing — I was confident everywhere" is itself a red flag and will be probed.

-
-
-
