// npm run check: keeps the brain honest. Errors fail; warnings print (and fail with --strict).
//   --strict   warnings count as errors
//   --quiet    print only problems and the result line
import Ajv from 'ajv';
import {
  REGISTERS, ID_RE, FILE_RE, config, exists, read, rows, loadRegisters, brainMarkdown, walkStrings,
  daysAgo, isRealDate, isLateAsk, words, plural, isMain,
} from './lib.mjs';
import { buildIndex } from './index.mjs';

const SECRET_PATTERNS = [
  [/sk-[A-Za-z0-9_-]{20,}/, 'an API key'],
  [/gh[pousr]_[A-Za-z0-9]{20,}/, 'a GitHub token'],
  [/AKIA[0-9A-Z]{16}/, 'an AWS key'],
  [/xox[abprs]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/\b(password|passwd|pwd)\s*[:=]\s*\S+/i, 'a password'],
];
const SUMMARY_FIELDS = /^(summary|decision|why|answer|one_liner)$/;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const fmt = (e) => `${e.file}${e.where ? ` ${e.where}` : ''}: ${e.msg}`;

export function runCheck() {
  const errors = [];
  const warnings = [];
  const err = (file, where, msg) => errors.push({ file, where, msg });
  const warn = (file, where, msg) => warnings.push({ file, where, msg });

  // 1. Registers parse and match their schema (dates must be real: format "date")
  const { data, errors: loadErrors } = loadRegisters();
  for (const e of loadErrors) err(e.file, '', e.msg);
  const ajv = new Ajv({ allErrors: true, strict: false, verbose: true });
  ajv.addFormat('date', isRealDate);
  for (const name of Object.keys(REGISTERS)) {
    if (!data[name]) continue;
    const schemaFile = `data/_schema/${name}.schema.json`;
    if (!exists(schemaFile)) { err(schemaFile, '', 'schema is missing'); continue; }
    const validate = ajv.compile(JSON.parse(read(schemaFile)));
    if (validate(data[name])) continue;
    for (const e of validate.errors) {
      const msg = e.keyword === 'format' && e.params.format === 'date'
        ? `"${e.data}" is not a real date (YYYY-MM-DD)`
        : `${e.message}${e.params?.allowedValues ? ` (${e.params.allowedValues.join(', ')})` : ''}${e.params?.additionalProperty ? ` (${e.params.additionalProperty})` : ''}`;
      err(`data/${name}.yml`, e.instancePath || '/', msg);
    }
  }

  const people = rows(data, 'people');
  const teams = data.people?.teams || [];
  const objectives = rows(data, 'okrs');
  const krs = objectives.flatMap((o) => o.key_results || []);
  const cards = rows(data, 'roadmap');
  const themes = data.roadmap?.themes || [];
  const decisions = rows(data, 'decisions');
  const questions = rows(data, 'questions');
  const asks = rows(data, 'asks');

  // 2. Unique IDs
  const unique = (file, list, label) => {
    const seen = new Set();
    for (const r of list) {
      if (!r || r.id === undefined) continue;
      if (seen.has(r.id)) err(file, r.id, `duplicate ${label} id`);
      seen.add(r.id);
    }
    return seen;
  };
  const personIds = unique('data/people.yml', people, 'person');
  const teamIds = unique('data/people.yml', teams, 'team');
  const themeIds = unique('data/roadmap.yml', themes, 'theme');
  unique('data/links.yml', rows(data, 'links'), 'link');
  const known = new Set([
    ...unique('data/okrs.yml', [...objectives, ...krs], 'objective or key result'),
    ...unique('data/roadmap.yml', cards, 'card'),
    ...unique('data/decisions.yml', decisions, 'decision'),
    ...unique('data/questions.yml', questions, 'question'),
    ...unique('data/asks.yml', asks, 'ask'),
  ]);
  const decisionMap = new Map(decisions.map((d) => [d.id, d]));
  const questionMap = new Map(questions.map((x) => [x.id, x]));

  // 3. References between rows, and rules that need a related field
  const person = (file, id, field, slug) => { if (slug && !personIds.has(slug)) err(file, id, `${field} "${slug}" is not in data/people.yml`); };
  const ref = (file, id, field, target) => { if (target && !known.has(target)) err(file, id, `${field} ${target} does not exist`); };

  for (const t of teams) person('data/people.yml', t.id, 'lead', t.lead);
  for (const p of people) if (p.team && !teamIds.has(p.team)) err('data/people.yml', p.id, `team "${p.team}" is not a team id`);
  for (const o of objectives) {
    person('data/okrs.yml', o.id, 'owner', o.owner);
    if (o.id && o.key_results) for (const k of o.key_results) {
      if (k.id && !k.id.startsWith(`KR-${o.id.slice(4)}.`)) err('data/okrs.yml', k.id, `key result id should start with KR-${o.id.slice(4)}.`);
      if (k.start === k.target) err('data/okrs.yml', k.id, 'start and target are the same, so progress cannot be measured');
    }
  }
  for (const c of cards) {
    person('data/roadmap.yml', c.id, 'owner', c.owner);
    if (c.theme && !themeIds.has(c.theme)) err('data/roadmap.yml', c.id, `theme "${c.theme}" is not in themes`);
    ref('data/roadmap.yml', c.id, 'okr', c.okr);
    for (const b of c.blocked_by || []) ref('data/roadmap.yml', c.id, 'blocked_by', b);
    if (c.status === 'blocked' && !(c.blocked_by || []).length) err('data/roadmap.yml', c.id, 'status is blocked but blocked_by is empty');
    if (c.horizon === 'done' && !['shipped', 'dropped'].includes(c.status)) err('data/roadmap.yml', c.id, 'horizon done needs status shipped or dropped');
    if (c.status === 'shipped' && !c.shipped_on) err('data/roadmap.yml', c.id, 'status shipped needs shipped_on');
    if (c.status === 'shipped' && c.horizon !== 'done') err('data/roadmap.yml', c.id, 'a shipped card belongs in horizon done');
  }
  for (const d of decisions) {
    for (const p of d.decided_by || []) person('data/decisions.yml', d.id, 'decided_by', p);
    ref('data/decisions.yml', d.id, 'superseded_by', d.superseded_by);
    ref('data/decisions.yml', d.id, 'answers', d.answers);
    if (d.status === 'superseded' && !d.superseded_by) err('data/decisions.yml', d.id, 'status superseded needs superseded_by');
    if (d.superseded_by && decisionMap.get(d.superseded_by)?.date < d.date) err('data/decisions.yml', d.id, `superseded by ${d.superseded_by}, which is older`);
    if (d.answers && questionMap.get(d.answers) && questionMap.get(d.answers).status !== 'answered') err('data/decisions.yml', d.id, `answers ${d.answers}, but that question is not marked answered`);
  }
  for (const x of questions) {
    person('data/questions.yml', x.id, 'owner', x.owner);
    ref('data/questions.yml', x.id, 'answered_by', x.answered_by);
    for (const b of x.blocks || []) ref('data/questions.yml', x.id, 'blocks', b);
    if (x.room && !exists(x.room)) err('data/questions.yml', x.id, `room ${x.room} does not exist`);
    if (x.status === 'answered' && (!x.answer || !x.answered_on)) err('data/questions.yml', x.id, 'an answered question needs answer and answered_on');
    if (x.status === 'open' && x.raised_on && daysAgo(x.raised_on) > config.openQuestionMaxAgeDays) warn('data/questions.yml', x.id, `open for ${daysAgo(x.raised_on)} days (limit ${config.openQuestionMaxAgeDays})`);
  }
  for (const a of asks) {
    person('data/asks.yml', a.id, 'owner', a.owner);
    for (const f of ['from', 'to']) if (a[f] && !teamIds.has(a[f])) err('data/asks.yml', a.id, `${f} "${a[f]}" is not a team id`);
    if (a.status === 'done' && !a.done_on) err('data/asks.yml', a.id, 'status done needs done_on');
    if (isLateAsk(a)) warn('data/asks.yml', a.id, `was due ${a.due}`);
  }

  // IDs and page/meeting paths mentioned in any text must exist
  const mentions = (file, where, s) => {
    for (const m of s.match(ID_RE) || []) if (!known.has(m)) err(file, where, `mentions ${m}, which does not exist`);
    for (const m of s.match(FILE_RE) || []) if (!exists(m)) err(file, where, `points to ${m}, which does not exist`);
  };

  // 4. Every string in every register: mentions and lengths; collect prose for step 6
  const limits = config.limits;
  const prose = [];
  for (const name of Object.keys(REGISTERS)) {
    if (!data[name]) continue;
    const file = `data/${name}.yml`;
    walkStrings(data[name], (trail, s) => {
      const field = trail.split('.').pop();
      mentions(file, trail, s);
      if (field === 'title' && words(s) > limits.titleWords) err(file, trail, `title has ${words(s)} words (limit ${limits.titleWords})`);
      if (SUMMARY_FIELDS.test(field) && words(s) > limits.summaryWords) err(file, trail, `${field} has ${words(s)} words (limit ${limits.summaryWords})`);
      // The glossary's never list names the banned words, so it is exempt from them
      prose.push({ file, where: trail, text: s, neverList: name === 'glossary' && trail.startsWith('never') });
    });
  }

  // 5. Markdown: frontmatter, meeting names, mentions, people, lengths, freshness
  const docs = brainMarkdown();
  for (const d of docs) {
    if (!d.data) { err(d.file, '', d.error || 'missing frontmatter (--- title, summary ... ---)'); continue; }
    const fm = d.data;
    if (d.file.startsWith('pages/') || d.file === 'now.md') {
      for (const k of ['title', 'summary', 'updated']) if (!fm[k]) err(d.file, '', `frontmatter needs ${k}`);
    }
    if (d.file.startsWith('meetings/')) {
      const m = /^meetings\/(\d{4}-\d{2}-\d{2})-[a-z0-9-]+\.md$/.exec(d.file);
      if (!m) err(d.file, '', 'meeting files are named YYYY-MM-DD-<slug>.md');
      for (const k of ['title', 'date', 'attendees', 'summary', 'source']) if (!fm[k]) err(d.file, '', `frontmatter needs ${k}`);
      if (m && fm.date && String(fm.date) !== m[1]) err(d.file, '', `frontmatter date ${fm.date} does not match the file name`);
      for (const p of fm.attendees || []) person(d.file, 'attendees', 'attendee', p);
    }
    for (const k of ['updated', 'date']) if (fm[k] && !isRealDate(String(fm[k]))) err(d.file, k, `"${fm[k]}" is not a real date (YYYY-MM-DD)`);
    if (fm.summary && words(fm.summary) > limits.summaryWords) err(d.file, 'summary', `summary has ${words(fm.summary)} words (limit ${limits.summaryWords})`);
    mentions(d.file, '', d.text);
    const lines = d.text.split('\n').length;
    const limit = d.file === 'now.md' ? limits.nowLines : d.file.startsWith('pages/') ? limits.pageLines : Infinity;
    if (lines > limit) err(d.file, '', `${lines} lines (limit ${limit}). Split it or cut it.`);
    prose.push({ file: d.file, where: '', text: d.text });
  }
  const now = docs.find((d) => d.file === 'now.md');
  if (!now) err('now.md', '', 'now.md is missing');
  else if (now.data?.updated && isRealDate(String(now.data.updated)) && daysAgo(now.data.updated) > config.nowMaxAgeDays) {
    warn('now.md', 'updated', `last updated ${daysAgo(now.data.updated)} days ago (limit ${config.nowMaxAgeDays}). Run the brain-weekly skill.`);
  }

  // 6. Prose rules: the glossary's never list, dashes, secrets
  const never = (data.glossary?.never || []).filter((n) => n?.never)
    .map((n) => ({ ...n, re: new RegExp(`(^|[^A-Za-z])${escapeRe(n.never)}(?:s|es)?(?=$|[^A-Za-z])`, 'i') }));
  for (const p of prose) {
    const plain = p.text.replace(/`[^`]*`/g, '').replace(/"[^"\n]*"/g, '');
    if (!p.neverList) for (const n of never) if (n.re.test(plain)) err(p.file, p.where, `uses "${n.never}". Write: ${n.write} (data/glossary.yml)`);
    if (config.style?.noEmDashes && /—| -- /.test(plain)) err(p.file, p.where, 'em dash or double dash in prose. Use a comma, a colon or a period.');
    for (const [re, what] of SECRET_PATTERNS) if (re.test(p.text)) err(p.file, p.where, `looks like ${what}. Write where it is kept instead.`);
  }

  // 7. Generated files match their sources
  if (!exists('index.md')) err('index.md', '', 'missing. Run npm run index.');
  else if (read('index.md').replace(/\r\n/g, '\n') !== buildIndex(data)) err('index.md', '', 'out of date with the files. Run npm run index.');

  const stats = {
    markdown: docs.length, decisions: decisions.length, questions: questions.length,
    open: questions.filter((x) => x.status === 'open').length, cards: cards.length,
  };
  return { errors, warnings, stats, data, docs };
}

function print({ errors, warnings, stats }, { strict, quiet }) {
  if (!quiet) console.log('company-brain check');
  for (const e of errors) console.log(`  x ${fmt(e)}`);
  for (const w of warnings) console.log(`  ${strict ? 'x' : '!'} ${fmt(w)}`);
  const failed = errors.length + (strict ? warnings.length : 0);
  const line = `${plural(stats.decisions, 'decision')}, ${plural(stats.questions, 'question')} (${stats.open} open), ${plural(stats.cards, 'card')}, ${stats.markdown} pages and meetings: `
    + `${plural(errors.length, 'error')}, ${plural(warnings.length, 'warning')}`;
  if (!quiet || failed) console.log(failed ? `FAILED. ${line}` : `OK. ${line}`);
  return failed;
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  process.exitCode = print(runCheck(), { strict: args.includes('--strict'), quiet: args.includes('--quiet') }) ? 1 : 0;
}
