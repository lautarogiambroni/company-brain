---
title: Product sync
date: 2026-12-01
attendees: [tomas-varga, maya-okafor, jonas-weber, lea-brandt, sam-oduya]
summary: Onboarding drops the setup call, SMS costs need a decision, and the guided first rota goes to five test clinics.
source: Meeting notes folder (links.yml, meeting-notes), 2026-12-01 product sync
---

# Product sync, 2026-12-01

## Summary

- Setup calls are gone. A clinic is onboarded when its manager publishes a first rota in one sitting (D-08). This replaces D-04.
- SMS gap alerts cost more than expected in busy clinics. Whether to charge for them is now a decision room (Q-04).
- Paying clinics: 31. Days to first rota: 3.

## Decisions

- D-08: onboarding is done when a manager publishes a first rota in one sitting, with no call. Supersedes D-04.

## New questions

- Q-04: should SMS alerts be charged on top of seats? Decision room: `pages/decisions/sms-costs.md`.
- Q-06: who helps a clinic that gets stuck, now that there is no call?

## Asks

- A-01: customer team finds five clinics to test R-01 by 2026-12-12.
- A-03: product writes a help article on publishing a first rota by 2026-12-15.

## Actions

- Lea: ship the guided first rota to the five test clinics.
- Maya: bring the SMS cost numbers to the decision room by 2026-12-08.

## What changed in the brain

- `data/decisions.yml`: added D-08; D-04 superseded.
- `data/questions.yml`: added Q-04, Q-06.
- `data/asks.yml`: added A-01, A-03.
- `data/roadmap.yml`: R-01 in progress; R-02 blocked by Q-04.
- `data/okrs.yml`: KR-1.1 current 31, KR-1.3 current 3.
- `pages/decisions/sms-costs.md`: new decision room.
