// npm test: each test copies the brain to a temp folder, breaks one thing, and expects the check to catch it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './lib.mjs';

const SKIP = new Set(['.git', 'site', 'node_modules', '.claude']);

// Runs fn on a throwaway copy of the brain
function withBrain(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-'));
  try {
    for (const entry of fs.readdirSync(ROOT)) {
      if (!SKIP.has(entry)) fs.cpSync(path.join(ROOT, entry), path.join(dir, entry), { recursive: true });
    }
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
    fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function check(dir, args = []) {
  try {
    return { code: 0, out: execFileSync(process.execPath, ['tools/check.mjs', ...args], { cwd: dir, encoding: 'utf8' }) };
  } catch (e) {
    return { code: e.status, out: `${e.stdout}${e.stderr}` };
  }
}

function edit(dir, file, from, to) {
  const p = path.join(dir, file);
  const text = fs.readFileSync(p, 'utf8');
  assert.ok(text.includes(from), `${file} should contain ${from}`);
  fs.writeFileSync(p, text.replace(from, to));
}

function expectFailure(mutate, message) {
  withBrain((dir) => {
    mutate(dir);
    const r = check(dir);
    assert.equal(r.code, 1, `check should fail:\n${r.out}`);
    assert.match(r.out, message);
  });
}

test('the example brain passes', () => {
  const r = check(ROOT);
  assert.equal(r.code, 0, r.out);
});

test('an ID that does not exist', () => expectFailure(
  (d) => edit(d, 'now.md', 'R-02 waits on Q-04', 'R-02 waits on Q-99'),
  /mentions Q-99, which does not exist/,
));

test('a duplicate ID', () => expectFailure(
  (d) => edit(d, 'data/decisions.yml', 'id: D-02', 'id: D-01'),
  /duplicate decision id/,
));

test('an owner who is not in people', () => expectFailure(
  (d) => edit(d, 'data/roadmap.yml', 'owner: lea-brandt', 'owner: nobody-here'),
  /"nobody-here" is not in data\/people.yml/,
));

test('a word from the never list', () => expectFailure(
  (d) => edit(d, 'data/roadmap.yml', 'Practitioners get a text', 'Employees get a text'),
  /uses "employee"/,
));

test('an em dash in prose', () => expectFailure(
  (d) => edit(d, 'now.md', 'D-08: first rota in one sitting, no setup call.', 'D-08: first rota in one sitting — no setup call.'),
  /em dash/,
));

test('something that looks like a secret', () => expectFailure(
  (d) => edit(d, 'pages/home.md', '## How we work', '## How we work\n\npassword: hunter2'),
  /looks like a password/,
));

test('a date that does not exist', () => expectFailure(
  (d) => edit(d, 'data/decisions.yml', 'date: 2026-10-06', 'date: 2026-02-30'),
  /is not a real date/,
));

test('a meeting whose date does not match its file name', () => expectFailure(
  (d) => edit(d, 'meetings/2026-11-24-product-sync.md', 'date: 2026-11-24', 'date: 2026-11-25'),
  /does not match the file name/,
));

test('a title over the word limit', () => expectFailure(
  (d) => edit(d, 'data/questions.yml', 'title: Who helps a clinic that gets stuck during onboarding?', 'title: Who exactly helps a clinic that gets stuck at any point during onboarding, and how?'),
  /title has \d+ words/,
));

test('a superseded decision without its replacement', () => expectFailure(
  (d) => edit(d, 'data/decisions.yml', '    superseded_by: D-08\n', ''),
  /status superseded needs superseded_by/,
));

test('a blocked card with nothing blocking it', () => expectFailure(
  (d) => edit(d, 'data/roadmap.yml', '    blocked_by: [Q-03]\n', ''),
  /status is blocked but blocked_by is empty/,
));

test('a new page without npm run index', () => expectFailure(
  (d) => fs.writeFileSync(path.join(d, 'pages/new-page.md'), '---\ntitle: New page\nsummary: A page nobody indexed.\nupdated: 2026-12-01\n---\n\n# New page\n'),
  /index.md: out of date/,
));

test('a source that points to a meeting that does not exist', () => expectFailure(
  (d) => edit(d, 'data/decisions.yml', 'source: meetings/2026-12-01-product-sync.md', 'source: meetings/2026-12-02-product-sync.md, Tomás Varga'),
  /points to meetings\/2026-12-02-product-sync.md, which does not exist/,
));

test('a stale now.md is a warning, and an error with --strict', () => withBrain((dir) => {
  edit(dir, 'now.md', /updated: \d{4}-\d{2}-\d{2}/.exec(fs.readFileSync(path.join(dir, 'now.md'), 'utf8'))[0], 'updated: 2020-01-01');
  assert.equal(check(dir).code, 0);
  const strict = check(dir, ['--strict']);
  assert.equal(strict.code, 1);
  assert.match(strict.out, /now.md updated: last updated \d+ days ago/);
}));

test('reset leaves an empty brain that passes', () => withBrain((dir) => {
  execFileSync(process.execPath, ['tools/reset.mjs', '--yes'], { cwd: dir, encoding: 'utf8' });
  const r = check(dir);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /0 decisions/);
}));
