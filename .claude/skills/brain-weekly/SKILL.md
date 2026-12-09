---
name: brain-weekly
description: Weekly brain review. Refreshes now.md and lists what went stale: old open questions, late asks, blocked cards, key results without a recent update, superseded decisions still referenced. Use every Monday, when the session-start health summary says now.md is stale, or when someone asks "what needs attention in the brain".
---

# brain-weekly

Goal: `now.md` is true again, and the team knows the five things that need a person this week. Ten minutes, not an afternoon.

## 1. Measure

1. Run `npm run health` and `npm run check:strict`. Strict mode turns the freshness warnings into a list.
2. Read `now.md`, then scan the registers for:
   - open questions older than `openQuestionMaxAgeDays` (`brain.config.json`) or with no owner activity,
   - asks past their `due` date,
   - cards with `status: blocked`, and what blocks them,
   - key results whose `updated` is more than 14 days old,
   - milestones in `now.md` whose date has passed,
   - text that still points at a superseded decision.

## 2. Propose

Write the user a short list, most urgent first. For each item: the ID, what is stale, and the one action that fixes it ("ask Priya for the booking count, Q-03", "move R-02 to next if Q-04 slips past 2026-12-16").

Do not change a decision, answer a question or move a card on your own. Those need a person and a source.

## 3. Refresh now.md

With the user's answers:

1. Rewrite `now.md`: focus for the next two weeks, milestones with absolute dates, what is blocked, what was decided recently. Link by ID; do not copy numbers from `data/okrs.yml`.
2. Set `updated` to today.
3. Apply only the register changes the user confirmed, each with a source ("<person>, weekly review <date>").
4. Run `npm run check`. It must pass.

## 4. Report

Reply with what changed in `now.md`, the register changes you made, and the items still waiting on a person.
