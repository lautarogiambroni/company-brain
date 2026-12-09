// A short health summary: what an agent (or a person) should know before touching the brain.
// Claude Code shows it at the start of every session (.claude/settings.json).
import { rows, brainFiles, listFiles, daysAgo, isLateAsk, plural, config, isMain } from './lib.mjs';
import { runCheck } from './check.mjs';

export function health() {
  const { errors, warnings, data, docs } = runCheck();
  const lines = [`Company brain: ${data.company?.company?.name || 'this company'}`];

  const now = docs.find((d) => d.file === 'now.md')?.data;
  if (now?.updated) {
    const age = daysAgo(now.updated);
    lines.push(`- now.md updated ${now.updated} (${age === 0 ? 'today' : `${plural(age, 'day')} ago`}${age > config.nowMaxAgeDays ? ', stale: run brain-weekly' : ''})`);
  }
  const open = rows(data, 'questions').filter((x) => x.status === 'open');
  lines.push(`- ${plural(open.length, 'open question')}${open.length ? `: ${open.map((x) => x.id).join(', ')}` : ''}`);
  const blocked = rows(data, 'roadmap').filter((c) => c.status === 'blocked');
  if (blocked.length) lines.push(`- Blocked: ${blocked.map((c) => `${c.id} (by ${(c.blocked_by || []).join(', ')})`).join('; ')}`);
  const late = rows(data, 'asks').filter(isLateAsk);
  if (late.length) lines.push(`- Late asks: ${late.map((a) => a.id).join(', ')}`);
  const { meetings } = brainFiles();
  if (meetings.length) lines.push(`- Last meeting ingested: ${meetings[meetings.length - 1]}`);
  const inbox = listFiles('inbox').filter((f) => f !== 'inbox/README.md');
  if (inbox.length) lines.push(`- ${plural(inbox.length, 'note')} waiting in inbox/: run brain-ingest`);

  lines.push(errors.length ? `- Check: ${plural(errors.length, 'error')}. Run npm run check before changing anything.` : `- Check: passing${warnings.length ? ` with ${plural(warnings.length, 'warning')}` : ''}`);
  lines.push('Read AGENTS.md and now.md before changing anything.');
  return lines.join('\n');
}

if (isMain(import.meta.url)) console.log(health());
