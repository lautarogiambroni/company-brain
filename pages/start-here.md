---
title: Start here
summary: How to read this brain in ten minutes, and how to change it.
updated: 2026-12-01
---

# Start here

## Read in this order

1. `pages/home.md`: the company in one page.
2. `now.md`: what is happening this fortnight.
3. `data/okrs.yml`: what we are trying to move this quarter.
4. `data/decisions.yml`: why the product is the way it is. Start with the newest.
5. `data/questions.yml`: what nobody knows yet. Open ones first.

## How to change something

- After a meeting: run the `brain-ingest` skill, or follow its steps by hand.
- A decision, a question or a roadmap card: edit its register in `data/`. Every row needs a `source`.
- Not sure where something goes: drop a note in `inbox/` and it gets sorted at the next ingest.

## How to ask the brain

Ask your agent anything about the company. It answers only from these files, cites the ID or file behind each fact, and says "not in the brain" when it does not know.

## Three rules to remember

- One home per fact. Link by ID, never copy.
- Every change has a source.
- Absolute dates only.
