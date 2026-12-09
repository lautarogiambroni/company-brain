# AGENTS.md

You are working in a **company brain**: the one place where this company keeps what it is building, where it stands, where it is going and why.
People read it as a web page (`npm run build`, then `site/index.html`). People and agents edit it here, as plain YAML and Markdown files.

This file is the rulebook for every agent (Claude Code, Codex, Cursor, Copilot, any other). `CLAUDE.md` only adds Claude-specific notes.

## Start of every session

1. Read this file.
2. Read `now.md`: what is happening right now.
3. Read `index.md`: one line per file, so you know where everything is.
4. Open only the files the task needs. Do not read the whole brain.

## The company in one paragraph

Read `data/company.yml` and `pages/home.md`. Never describe the company from memory or from outside sources.

## Where every fact lives

One home per fact. If you need a fact, read its home. If you change a fact, change it only there.

| Fact | Home | ID format |
| --- | --- | --- |
| Current focus, this fortnight, next milestones | `now.md` | none |
| Company name, one-liner, stage | `data/company.yml` | none |
| Objectives and key results | `data/okrs.yml` | `OKR-1`, `KR-1.2` |
| Roadmap cards and themes | `data/roadmap.yml` | `R-01` |
| Decisions | `data/decisions.yml` | `D-01` |
| Open questions | `data/questions.yml` | `Q-01` |
| What one team needs from another | `data/asks.yml` | `A-01` |
| People and teams | `data/people.yml` | slug, `maya-okafor` |
| Words, what they mean, and words we never use | `data/glossary.yml` | the term |
| Links to tools, docs and channels | `data/links.yml` | slug |
| Narrative pages (home, start here) | `pages/` | file path |
| Big open decisions, worked through | `pages/decisions/<slug>.md` (decision rooms) | slug |
| What happened in each meeting, and what it changed here | `meetings/YYYY-MM-DD-<slug>.md` | file name |
| Raw input waiting to be processed | `inbox/` | file name |
| Where the raw sources live (notes, recordings, docs) | `sources/README.md` | none |

The exact fields of every register are in `data/_schema/`. Read the schema before you add a row.

## Hard rules

1. **One home per fact.** Never copy a fact into a second file. Link to it by ID instead: "blocked by Q-04", "see D-07", "counts toward KR-1.2".
2. **Generated files are never edited by hand:** `index.md` and everything in `site/`. Edit the source and rebuild. `npm run check` tells you when they drift.
3. **Every change cites its source.** Rows have a `source` field: the meeting file, the document, or the person and the date. No source, no change.
4. **Decided means a named person decided it.** Anything else is an open question.
5. **Never settle a disagreement by rewording it.** When two sources disagree, record an open question with both facts side by side.
6. **Absolute dates only.** `2026-12-01`, never "next week" or "Thursday".
7. **No secrets.** No passwords, keys, tokens, bank details or private phone numbers. Write where they are kept ("in the team password manager") instead.
8. **People may be named,** with the slugs in `data/people.yml`. Do not add contact details.
9. **Use the company's words.** `data/glossary.yml` lists the terms the team uses and the ones it never uses, with what to write instead.
10. **Short beats complete.** Limits below. If a page grows past its limit, split it or cut it.
11. **Do not touch `tools/`** unless the task is about the checks or the page.

## Writing

- Write for the whole company, not for engineers. Plain English, short sentences, one idea per bullet.
- No em dashes and no double dashes in prose. Use commas, colons or periods. Code is exempt. (Turn this off in `brain.config.json` if your team disagrees.)
- Titles: at most 10 words. Summaries and one-line answers: at most 30 words. Pages in `pages/`: at most 120 lines. `now.md`: at most 80 lines.
- Lead with the answer. No preamble.

## Answering a question about the company

- Answer only from the brain. Cite where each fact comes from: the ID or the file (`D-07`, `now.md`, `data/okrs.yml`).
- If the brain does not have it, say "not in the brain", name who is likely to know (from `data/people.yml`), and offer to add a note to `inbox/`.
- When a fact's `source` is older than 14 days and the topic moves fast (dates, statuses, numbers), say how old it is.
- Never fill a gap with what seems likely. A wrong answer here is worse than no answer.

## Changing things

| To | Do this |
| --- | --- |
| Set up the brain for a new company | Claude: run the `brain-setup` skill. Others: follow `.claude/skills/brain-setup/SKILL.md`. |
| Update the brain after a meeting | Claude: run the `brain-ingest` skill. Others: follow `.claude/skills/brain-ingest/SKILL.md` step by step. |
| Answer a question from the brain | Claude: the `brain-ask` skill. Others: the rules in "Answering a question" above. |
| Refresh `now.md` and find what went stale | Claude: the `brain-weekly` skill. Others: follow its `SKILL.md`. |
| Record a decision | Next free `D-` ID in `data/decisions.yml`: what, why, who decided, when, source. |
| Answer an open question | In `data/questions.yml`: `status: answered`, `answer`, `answered_by: D-xx`, `answered_on`. Record the decision too. |
| Add or move a roadmap card | `data/roadmap.yml`: set `horizon` (now, next, later, done) and `status`, with a source. |
| Update a key result | `data/okrs.yml`: `current`, `updated`, `source`. |
| Open a big decision | Copy `templates/decision-room.md` to `pages/decisions/<slug>.md` and add a question that points to it. |
| Drop raw notes for later | A file in `inbox/`, named `YYYY-MM-DD-<topic>.md`. |
| Add, remove or rename a file | Run `npm run index` to regenerate `index.md`. |

## Checks

- `npm install` once per local copy.
- `npm run check` after every change. It validates schemas, unique IDs, every ID that is referenced, sources, dates, glossary words, dashes, secrets, length limits, the freshness of `now.md`, and that `index.md` matches the files.
- It either passes or it does not. Fix the cause, never the check.
- `npm run build` runs the check and writes the page to `site/index.html`.
