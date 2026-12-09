# Company Brain

**One place where your team and your AI agents read the same truth: what you decided, why, what is still open, and what comes next.**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/demo-light.png">
    <img src="assets/demo-dark.png" alt="The company brain page for Larchway, a fictional company: what is happening now, open questions and decisions, each linked by ID" width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://lautarogiambroni.github.io/company-brain/">Live demo</a> ·
  <a href="AGENTS.md">Rules for agents</a> ·
  <a href=".claude/skills">Skills</a> ·
  <a href="data">Example data</a>
</p>

A company brain is a repo of plain files (YAML and Markdown) that holds the decisions, open questions, goals, roadmap and people of a company or a product team. Your team reads it as a web page. Your agents read the files directly. A set of checks keeps it honest, and four Claude Code skills keep it current after every meeting.

It comes with an example company already in it, so you can see a full brain before you build yours.

## Why

Most teams keep their decisions in meeting notes nobody rereads, their goals in a slide, their roadmap in a tool, and the "why" in somebody's head. New people ask the same questions. Old decisions get made again.

AI agents make it worse when they have nothing solid to read: they answer confidently from whatever they find.

A company brain fixes both with a few strict habits:

- **One home per fact.** A decision lives in one place, with an ID (`D-07`). Everything else links to it.
- **Every change has a source.** A meeting file, a document, or a person and a date.
- **Decided means a named person decided it.** Everything else is an open question with an owner.
- **"Not in the brain" beats a guess.** Agents answer only from the files, and cite them.

## What's inside

| Part | What it holds |
| --- | --- |
| `now.md` | What is happening this fortnight: focus, milestones, what is blocked |
| `data/decisions.yml` | Decisions (`D-01`): what, why, who decided, when, and what replaced them |
| `data/questions.yml` | Open questions (`Q-01`): owner, what they block, and answers once they exist |
| `data/okrs.yml` | Objectives and key results (`OKR-1`, `KR-1.2`), with progress computed from the numbers |
| `data/roadmap.yml` | Roadmap cards (`R-01`) by horizon: now, next, later, done |
| `data/asks.yml` | What one team needs from another (`A-01`), with a date |
| `data/people.yml`, `data/glossary.yml` | Who owns what, and the words the company uses (and never uses) |
| `meetings/` | One file per meeting, ending with what it changed in the brain |
| `pages/decisions/` | Decision rooms: a big open question, its options and who decides by when |
| `AGENTS.md` | The rulebook every agent follows: where facts live and how to change them |
| `.claude/skills/` | Four skills: set up, ingest a meeting, answer a question, weekly review |
| `tools/` | The checks, the page builder, and tests that prove the checks catch mistakes |

## How it works

Three loops keep the brain alive:

1. **After a meeting**, run `brain-ingest` with the notes or the transcript. It writes the meeting file and records every decision, question, ask and number that changed, each with the meeting as its source. Disagreements become questions with both facts side by side.
2. **When someone asks**, `brain-ask` answers from the files only, cites the ID behind every fact, and says "not in the brain" instead of guessing.
3. **Every Monday**, `brain-weekly` refreshes `now.md` and lists what went stale: old open questions, late asks, blocked cards, numbers nobody updated.

`npm run check` runs after every edit (a Claude Code hook does it for you) and in CI. `npm run build` turns the files into a single static page you can publish.

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer and [Claude Code](https://docs.anthropic.com/en/docs/claude-code) (or any agent that reads `AGENTS.md`).

```bash
git clone https://github.com/lautarogiambroni/company-brain my-brain
cd my-brain
npm install
npm run check      # the example brain passes
npm run build      # open site/index.html
```

Then make it yours:

```bash
claude
> set up the brain for my company
```

The `brain-setup` skill interviews you (or reads your strategy docs, OKRs and roadmap), removes the example, and writes the first version of your brain. Keep the repo private if your brain holds anything you would not publish.

## The skills

| Skill | Use it when | What it does |
| --- | --- | --- |
| `brain-setup` | You start | Interviews the team, removes the example, fills every register with sources |
| `brain-ingest` | After a meeting | Turns notes into decisions, questions, asks and updates, and writes the meeting file |
| `brain-ask` | Anyone asks about the company | Answers from the brain only, with citations, or says "not in the brain" |
| `brain-weekly` | Every Monday | Refreshes `now.md` and lists what needs a person this week |

Other agents (Codex, Cursor, Copilot) read `AGENTS.md` and can follow each `SKILL.md` as a step list.

## The checks

`npm run check` fails when the brain stops being trustworthy:

- a register does not match its schema, or two rows share an ID
- an ID is mentioned anywhere but does not exist
- an owner or attendee is not in `data/people.yml`
- a row has no source, or a source points to a file that does not exist
- a date is not real, or a meeting's date does not match its file name
- a superseded decision has no replacement, or a blocked card has no blocker
- the text uses a word from the glossary's never list, or an em dash
- something looks like a password, a key or a token
- a title, a summary or a page is longer than its limit
- `index.md` no longer matches the files

It warns when `now.md` is older than two weeks, a question has been open for a month, or an ask is late. `npm run check:strict` turns warnings into failures. `npm test` breaks the brain on purpose, one rule at a time, and makes sure the check catches every break.

Every limit lives in `brain.config.json`.

## Publish the page

The page is one HTML file built from the data: Now, Goals, Roadmap, Decisions, Questions, Asks, People, Glossary, Meetings and Pages, with search (press `/`), links between IDs, and light and dark modes.

- **GitHub Pages:** the included workflow builds and publishes it on every push to `main`. Turn it on once in Settings > Pages > Source: GitHub Actions.
- **Anywhere else:** run `npm run build` and upload `site/index.html`.

## FAQ

**Why files instead of a wiki?** Agents read files natively, every change is a reviewable diff, checks can run on them, and nothing is locked into a tool.

**Who edits it?** Mostly the agent, after meetings. People can edit any file directly; the checks catch the mistakes.

**Where do long documents go?** Where they already are. The brain keeps what changed and links to the source (`sources/README.md`).

**Can I change the registers?** Yes. Each one has a schema in `data/_schema/`; change the schema, the data and the page together.

## About

Built by [Lautaro Giambroni](https://lautarogiambroni.com), from running a brain like this for a product team building a new product and then for an early-stage startup. Larchway, its people and its numbers are fictional.

Released under the [MIT License](LICENSE).
