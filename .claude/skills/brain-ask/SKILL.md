---
name: brain-ask
description: Answer a question about the company only from the company brain, citing the ID or file behind every fact, and saying "not in the brain" instead of guessing. Use for any question about the company's decisions, goals, roadmap, people, open questions or status ("why did we...", "who owns...", "what's blocking...", "where are we on...").
---

# brain-ask

Goal: a short, correct answer a person can verify in one click. A wrong answer is worse than "not in the brain".

## Steps

1. Read `index.md` to find where the answer lives (the table in `AGENTS.md` says which file holds which kind of fact).
2. Open only those files. For "why" questions, start at `data/decisions.yml`; for "what's next", `now.md` and `data/roadmap.yml`; for "who", `data/people.yml`.
3. Follow IDs: a decision that answers a question, a card blocked by a question, a question with a decision room.
4. Answer.

## How to answer

- Lead with the answer in one or two sentences. Then the supporting facts, each with its citation: `(D-07)`, `(now.md)`, `(KR-1.1, updated 2026-12-01)`.
- If a decision was superseded, give the current one and mention the old one only if it explains the history.
- If the fact's `source` or `updated` date is older than 14 days and the topic moves fast (dates, statuses, numbers), say how old it is.
- If the brain has two facts that disagree, show both and point to the open question about it.
- Use the company's words from `data/glossary.yml`.

## When the brain does not have it

Say "Not in the brain." Then:

- name who is most likely to know, from `data/people.yml` (`owns`),
- offer to add the question to `data/questions.yml` or a note to `inbox/`.

Never fill the gap with what seems likely, with general knowledge, or with what another source on the internet says about the company.
