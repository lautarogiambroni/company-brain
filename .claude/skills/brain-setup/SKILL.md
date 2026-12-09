---
name: brain-setup
description: Turn this template into the brain of a real company. Interviews the team, removes the example company (Larchway), and fills the registers, now.md and the home page. Use when someone says "set up the brain", "start our brain", or opens this repo for the first time with the example still in it.
---

# brain-setup

Goal: in one session, go from the Larchway example to a brain that describes the user's company, passes `npm run check`, and is useful on day one. Small and true beats big and guessed.

## 1. Check the ground

1. Run `npm install` if `node_modules/` is missing, then `npm run check`. It must pass before you start.
2. Read `AGENTS.md`. Every rule in it applies to what you write here.
3. Tell the user what will happen: the example is deleted, then you interview them, then you write the first version together.

## 2. Interview

Ask in small batches (three or four questions at a time), in the user's language. Write down their words; do not improve them yet.

1. **Company:** name, what it does in one sentence, for whom, stage, team size.
2. **People:** teams and their leads; each person's name, role and what they own. No contact details.
3. **Goals:** this quarter's objectives and two to four key results each: start value, target, current value, unit, owner.
4. **Roadmap:** what is being built now, next and later; who owns each; what is blocked and by what. Group them into three to five themes.
5. **Decisions:** the five to ten decisions that shaped the product, with who decided and roughly when. Only decisions a named person made.
6. **Open questions:** what the team does not know yet, who is finding out, what it blocks.
7. **Words:** terms the team uses with a specific meaning, and words they never want to see (with the replacement).
8. **Sources:** where meeting notes, specs and customer feedback live.

If the user has documents (a strategy doc, a roadmap, OKRs, meeting notes), ask for them and read them instead of asking. Every fact you take from a document gets that document as its `source`.

## 3. Reset and write

1. Run `npm run reset -- --yes`. It empties every register, deletes the example meetings and decision rooms, and leaves placeholders in `pages/home.md` and `now.md`.
2. Fill `data/company.yml`, `data/people.yml` (teams first), `data/glossary.yml`, `data/links.yml`.
3. Fill `data/okrs.yml`, `data/roadmap.yml`, `data/decisions.yml`, `data/questions.yml`, `data/asks.yml`. IDs start at `D-01`, `Q-01`, `R-01`, `A-01`, `OKR-1`, `KR-1.1`.
4. Every row gets a `source`: the document, or "<person>, setup interview <date>".
5. A fact you are not sure about is an open question, not a decision.
6. Write `pages/home.md` (the company in one page) and `now.md` (focus for the next two weeks, milestones with dates, what is blocked).
7. Update `sources/README.md` with where the raw material lives.
8. If a big decision is open, copy `templates/decision-room.md` to `pages/decisions/<slug>.md` and point its question at it with `room`.

## 4. Verify and hand over

1. Run `npm run index`, then `npm run check`. Fix every error at its source. Never weaken a check to pass.
2. Run `npm run build` and open `site/index.html` so the user sees their brain as a page.
3. Show the user, in a short list: what you wrote, every open question you created, and anything you left out on purpose.
4. Suggest the habit: run `brain-ingest` after every meeting that changes something, and `brain-weekly` every Monday.
