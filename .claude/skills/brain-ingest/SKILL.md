---
name: brain-ingest
description: Update the company brain from a meeting, a call transcript, a document or notes in inbox/. Records decisions, open questions, asks, roadmap and key result changes with sources, writes the meeting file, and runs the check. Use after any meeting that changed something, or when someone says "ingest", "update the brain from this call", or drops notes in inbox/.
---

# brain-ingest

Goal: everything the meeting changed lands in its one home, with a source, and nothing else changes. A meeting that changed nothing gets no file.

## 1. Get the input

- Pasted notes or a transcript, a file in `inbox/`, or a document from a connector (see `sources/README.md`).
- If the meeting date or the attendees are unclear, ask. Dates are absolute (`2026-12-01`).
- Read `AGENTS.md`, `now.md`, and the registers you are about to touch. Do not read the whole brain.

## 2. Extract, then sort

Go through the input once and list every candidate item, then sort each one:

| It is | Only if | Goes to |
| --- | --- | --- |
| A decision | A named person decided it, in this meeting or before | `data/decisions.yml`, next free `D-` |
| An answer | It settles an open question | That row in `data/questions.yml`: `answered`, `answer`, `answered_on`, `answered_by` |
| A new question | Nobody knows yet, or two sources disagree | `data/questions.yml`, next free `Q-`, with an owner |
| An ask | One team needs something from another, with a date | `data/asks.yml`, next free `A-` |
| A roadmap change | A card moved, started, got blocked, shipped or was dropped | `data/roadmap.yml` |
| A new number | A key result moved | `data/okrs.yml`: `current`, `updated`, `source` |
| A new term | The team used a word with a specific meaning | `data/glossary.yml` |
| A focus change | The fortnight's priorities or milestones moved | `now.md` |

Rules while sorting:

- "We should", "let's", "probably" are not decisions. They are questions or nothing.
- When two people or two documents disagree, do not pick one. Write a question with both facts side by side.
- A decision that replaces an older one: mark the old one `status: superseded` with `superseded_by`.
- Check the glossary's `never` list before you write. Use the company's words.
- Leave out small talk, status updates that changed nothing, and personal details.

## 3. Write

1. Create `meetings/YYYY-MM-DD-<slug>.md` from `templates/meeting.md`. Its "What changed in the brain" section lists every ID you added or changed.
2. Apply every change from step 2. Each row's `source` is the meeting file.
3. If the input was in `inbox/`, delete that note once every fact in it has a home.
4. Run `npm run index` (a new meeting file changes the index), then `npm run check`. Fix every error at its source.

## 4. Report

Reply with a short list: decisions added, questions opened and answered, asks, roadmap and number changes, and anything you were unsure about and left as a question. Quote IDs so the user can check each one.
