@AGENTS.md

## Claude Code only

- Skills in `.claude/skills/`:
  - `brain-setup`: interview the team and turn this template into their brain.
  - `brain-ingest`: update the brain from a meeting. Run it after every meeting that changed something.
  - `brain-ask`: answer a question from the brain only, with citations.
  - `brain-weekly`: refresh `now.md` and list what went stale.
- Hooks in `.claude/settings.json`: a health summary at session start, `npm run check` after every edit, and a block on edits to generated files.
- If meeting notes live in a connected tool (Google Drive, Notion, Slack), read them with that connector. `sources/README.md` says where they are.
