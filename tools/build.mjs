// npm run build: renders the brain into one static page, site/index.html.
// Everything comes from data/, now.md, pages/ and meetings/. Edit those, never the page.
import { marked } from 'marked';
import { ID_RE, FILE_RE, config, exists, rows, brainFiles, loadRegisters, readMd, write, today, daysAgo, isLateAsk } from './lib.mjs';

const REPO_URL = 'https://github.com/lautarogiambroni/company-brain';
const { data } = loadRegisters();
const company = data.company.company;
const people = rows(data, 'people');
const teams = data.people.teams;
const objectives = rows(data, 'okrs');
const cards = rows(data, 'roadmap');
const themes = data.roadmap.themes;
const decisions = rows(data, 'decisions');
const questions = rows(data, 'questions');
const asks = rows(data, 'asks');
const terms = rows(data, 'glossary');
const never = data.glossary.never;
const links = rows(data, 'links');

const personName = new Map(people.map((p) => [p.id, p.name]));
const teamName = new Map(teams.map((t) => [t.id, t.name]));
const themeName = new Map(themes.map((t) => [t.id, t.title]));
const who = (slug) => personName.get(slug) || slug;

// ---------- text helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const anchorFor = (file) => `page-${file.replace(/\.md$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
const FILE_ANCHORS = { 'now.md': 'now', 'data/okrs.yml': 'goals', 'data/roadmap.yml': 'roadmap', 'data/decisions.yml': 'decisions', 'data/questions.yml': 'questions', 'data/asks.yml': 'asks', 'data/people.yml': 'people', 'data/glossary.yml': 'glossary', 'data/links.yml': 'links' };
const fileHref = (f) => FILE_ANCHORS[f] ? `#${FILE_ANCHORS[f]}` : new RegExp(`^${FILE_RE.source}$`).test(f) && exists(f) ? `#${anchorFor(f)}` : null;

// Turn IDs and file paths in already-escaped HTML into links, outside tags, links and code
function linkify(html) {
  let inA = 0;
  let inCode = 0;
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith('<')) {
      if (/^<a[\s>]/i.test(part)) inA++;
      else if (/^<\/a>/i.test(part)) inA = Math.max(0, inA - 1);
      else if (/^<code[\s>]/i.test(part)) inCode++;
      else if (/^<\/code>/i.test(part)) inCode = Math.max(0, inCode - 1);
      return part;
    }
    if (inA) return part;
    if (inCode) {
      const href = fileHref(part.trim());
      return href ? `<a class="file" href="${href}">${part}</a>` : part;
    }
    return part
      .replace(FILE_RE, (f) => { const href = fileHref(f); return href ? `<a class="file" href="${href}">${f}</a>` : f; })
      .replace(ID_RE, (id) => `<a class="id" href="#${id}">${id}</a>`);
  }).join('');
}
const text = (s) => linkify(esc(s));
const md = (body) => linkify(marked.parse(body.replace(/^\s*#\s.+\n+/, '')));
const date = (d) => {
  if (!d) return '';
  const [y, m, day] = String(d).split('-').map(Number);
  return `${day} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`;
};
const ago = (d) => {
  const n = daysAgo(d);
  return n <= 0 ? 'today' : n === 1 ? '1 day ago' : `${n} days ago`;
};
const q = (...parts) => esc(parts.flat().filter(Boolean).join(' ').toLowerCase());
const chip = (label, kind = '') => `<span class="chip${kind ? ` chip--${kind}` : ''}">${esc(label)}</span>`;
const idTag = (id) => `<span class="idtag">${esc(id)}</span>`;
const sourceLine = (s) => (s ? `<p class="src">Source: ${text(s)}</p>` : '');

// ---------- sections ----------
const nowDoc = readMd('now.md');
const files = brainFiles();
const pages = files.pages.map(readMd);
const rooms = files.rooms.map(readMd);
const meetings = [...files.meetings].reverse().map(readMd);
const openQs = questions.filter((x) => x.status === 'open');
const doneQs = questions.filter((x) => x.status !== 'open');

function section(id, title, count, body, lead = '') {
  return `<section id="${id}" class="sec" aria-labelledby="${id}-h">
  <header class="sec-head"><h2 id="${id}-h">${esc(title)}</h2>${count !== null ? `<span class="count">${count}</span>` : ''}</header>
  ${lead ? `<p class="lead">${lead}</p>` : ''}
  ${body}
  <p class="nores" hidden>No matches in ${esc(title.toLowerCase())}.</p>
</section>`;
}

const nowHtml = section('now', 'Now', null, `<article class="card prose it" data-q="${q(nowDoc.body)}">${md(nowDoc.body)}</article>`,
  `Updated ${date(nowDoc.data.updated)} <span class="dim">(${ago(nowDoc.data.updated)})</span>`);

function krRow(k) {
  const pct = Math.max(0, Math.min(100, Math.round(((k.current - k.start) / (k.target - k.start)) * 100)));
  const fmt = (v) => (k.unit === 'EUR' ? `EUR ${Number(v).toLocaleString('en-US')}` : k.unit === '%' ? `${v}%` : `${Number(v).toLocaleString('en-US')}`);
  const unit = k.unit === 'EUR' || k.unit === '%' ? '' : ` ${esc(k.unit)}`;
  return `<li class="it" id="${k.id}" data-q="${q(k.id, k.title)}">
    <div class="kr-top">${idTag(k.id)}<span class="kr-title">${esc(k.title)}</span><span class="kr-val"><b>${fmt(k.current)}</b> / ${fmt(k.target)}${unit}</span></div>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(k.title)}: ${pct}% of the way"><span style="width:${pct}%"></span></div>
    <p class="kr-meta">${pct}% of the way from ${fmt(k.start)} · updated ${date(k.updated)} · ${text(k.source)}</p>
  </li>`;
}
const goalsHtml = section('goals', 'Goals', objectives.length, objectives.map((o) => `
  <article class="card goal" id="${o.id}">
    <div class="goal-head">${idTag(o.id)}<h3>${esc(o.title)}</h3><span class="dim">${esc(o.period)} · ${esc(who(o.owner))}</span></div>
    ${o.why ? `<p class="why">${text(o.why)}</p>` : ''}
    <ul class="krs">${o.key_results.map(krRow).join('')}</ul>
  </article>`).join(''));

function cardHtml(c) {
  const blocked = text((c.blocked_by || []).join(', '));
  const status = { 'in-progress': chip('In progress', 'accent'), blocked: chip('Blocked', 'red'), planned: chip('Planned'), shipped: chip('Shipped', 'green'), dropped: chip('Dropped') }[c.status];
  return `<li class="rcard it" id="${c.id}" data-q="${q(c.id, c.title, c.summary, themeName.get(c.theme), who(c.owner), c.status)}">
    <div class="rcard-top">${idTag(c.id)}${status}</div>
    <h3>${esc(c.title)}</h3>
    <p>${text(c.summary)}</p>
    <p class="rcard-meta"><span>${esc(themeName.get(c.theme) || c.theme)}</span><span>${esc(who(c.owner))}</span>${c.okr ? `<span>for ${text(c.okr)}</span>` : ''}${blocked ? `<span class="warn">blocked by ${blocked}</span>` : ''}${c.shipped_on ? `<span>shipped ${date(c.shipped_on)}</span>` : ''}</p>
  </li>`;
}
const lanes = [['now', 'Now'], ['next', 'Next'], ['later', 'Later']].map(([h, label]) => {
  const list = cards.filter((c) => c.horizon === h);
  return `<div class="lane"><h3 class="lane-h">${label} <span class="count">${list.length}</span></h3><ul class="lane-list">${list.map(cardHtml).join('')}</ul></div>`;
}).join('');
const done = cards.filter((c) => c.horizon === 'done');
const roadmapHtml = section('roadmap', 'Roadmap', cards.length, `<div class="lanes">${lanes}</div>
  ${done.length ? `<details class="more"><summary>Done <span class="count">${done.length}</span></summary><ul class="lane-list lane-list--done">${done.map(cardHtml).join('')}</ul></details>` : ''}`);

const decisionsHtml = section('decisions', 'Decisions', decisions.length, `<ol class="list">${[...decisions].reverse().map((d) => `
  <li class="row it${d.status !== 'active' ? ' row--old' : ''}" id="${d.id}" data-q="${q(d.id, d.title, d.decision, d.why, d.decided_by.map(who))}">
    <div class="row-head">${idTag(d.id)}<h3>${esc(d.title)}</h3><span class="dim">${date(d.date)}</span></div>
    <p class="row-main">${text(d.decision)}</p>
    ${d.why ? `<p class="row-why"><span class="label">Why</span> ${text(d.why)}</p>` : ''}
    <p class="row-meta"><span>Decided by ${esc(d.decided_by.map(who).join(', '))}</span>${d.status === 'superseded' ? `<span class="warn">Superseded by ${text(d.superseded_by)}</span>` : ''}${d.status === 'reversed' ? '<span class="warn">Reversed</span>' : ''}${d.built ? `<span>Built: ${esc(d.built)}</span>` : ''}${d.answers ? `<span>Answers ${text(d.answers)}</span>` : ''}</p>
    ${sourceLine(d.source)}
  </li>`).join('')}</ol>`, 'Newest first. A decision always has a named person behind it.');

function questionHtml(x) {
  const age = x.status === 'open' ? `open ${ago(x.raised_on).replace(' ago', '')}` : `answered ${date(x.answered_on)}`;
  return `<li class="row it" id="${x.id}" data-q="${q(x.id, x.title, x.context, x.answer, who(x.owner))}">
    <div class="row-head">${idTag(x.id)}<h3>${esc(x.title)}</h3><span class="dim">${esc(age)}</span></div>
    ${x.context ? `<p class="row-main">${text(x.context)}</p>` : ''}
    ${x.answer ? `<p class="row-why"><span class="label">Answer</span> ${text(x.answer)}</p>` : ''}
    <p class="row-meta"><span>Owner ${esc(who(x.owner))}</span>${(x.blocks || []).length ? `<span class="warn">Blocks ${text(x.blocks.join(', '))}</span>` : ''}${x.answered_by ? `<span>Answered by ${text(x.answered_by)}</span>` : ''}${x.room ? `<span><a class="file" href="#${anchorFor(x.room)}">Decision room</a></span>` : ''}</p>
    ${sourceLine(x.source)}
  </li>`;
}
const questionsHtml = section('questions', 'Questions', `${openQs.length} open`, `<ol class="list">${openQs.map(questionHtml).join('')}</ol>
  ${doneQs.length ? `<details class="more"><summary>Answered <span class="count">${doneQs.length}</span></summary><ol class="list">${doneQs.map(questionHtml).join('')}</ol></details>` : ''}`,
  'What nobody knows yet, who is finding out, and what it holds up.');

const asksHtml = section('asks', 'Asks', asks.filter((a) => a.status === 'open').length + ' open', `<ol class="list">${asks.map((a) => `
  <li class="row it${a.status !== 'open' ? ' row--old' : ''}" id="${a.id}" data-q="${q(a.id, a.title, teamName.get(a.from), teamName.get(a.to), who(a.owner))}">
    <div class="row-head">${idTag(a.id)}<h3>${esc(a.title)}</h3><span class="dim">${a.status === 'done' ? `done ${date(a.done_on)}` : a.due ? `due ${date(a.due)}` : ''}</span></div>
    <p class="row-meta"><span>${esc(teamName.get(a.from) || a.from)} → ${esc(teamName.get(a.to) || a.to)}</span><span>Owner ${esc(who(a.owner))}</span>${isLateAsk(a) ? '<span class="warn">Late</span>' : ''}</p>
  </li>`).join('')}</ol>`, 'What one team needs from another.');

const peopleHtml = section('people', 'People', people.length, `<div class="teams">${teams.map((t) => `
  <div class="team"><h3>${esc(t.name)}</h3><ul>${people.filter((p) => p.team === t.id).map((p) => `
    <li class="person it" id="person-${p.id}" data-q="${q(p.name, p.role, t.name, p.owns)}"><span class="avatar" aria-hidden="true">${esc(p.name.split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span><div><p class="pname">${esc(p.name)}${t.lead === p.id ? ' <span class="dim">· lead</span>' : ''}</p><p class="prole">${esc(p.role)}</p>${(p.owns || []).length ? `<p class="powns">Owns ${esc(p.owns.join(', '))}</p>` : ''}</div></li>`).join('')}</ul></div>`).join('')}</div>`);

const glossaryHtml = section('glossary', 'Glossary', terms.length, `<dl class="terms">${terms.map((t) => `
  <div class="term it" data-q="${q(t.term, t.meaning)}"><dt>${esc(t.term)}</dt><dd>${text(t.meaning)}</dd></div>`).join('')}</dl>
  ${never.length ? `<h3 class="sub">Words we never use</h3><table class="never"><thead><tr><th scope="col">Never</th><th scope="col">Write</th><th scope="col">Why</th></tr></thead><tbody>${never.map((n) => `<tr class="it" data-q="${q(n.never, n.write)}"><td><s>${esc(n.never)}</s></td><td>${esc(n.write)}</td><td class="dim">${esc(n.why || '')}</td></tr>`).join('')}</tbody></table>` : ''}`);

const docBlock = (d, kind) => `<details class="doc it" id="${anchorFor(d.file)}" data-q="${q(d.data?.title, d.data?.summary, d.body)}">
  <summary><span class="doc-title">${esc(d.data?.title || d.file)}</span>${kind === 'meeting' ? `<span class="dim">${date(d.data?.date)}</span>` : ''}<span class="doc-sum">${text(d.data?.summary || '')}</span></summary>
  <div class="prose">${md(d.body)}<p class="src">File: <code>${esc(d.file)}</code></p></div>
</details>`;
const meetingsHtml = section('meetings', 'Meetings', meetings.length, meetings.map((m) => docBlock(m, 'meeting')).join(''), 'What each meeting changed in the brain. Newest first.');
const pagesHtml = section('pages', 'Pages', pages.length + rooms.length, `${pages.map((p) => docBlock(p, 'page')).join('')}
  ${rooms.length ? `<h3 class="sub">Decision rooms</h3>${rooms.map((r) => docBlock(r, 'room')).join('')}` : ''}`);
const linksHtml = section('links', 'Links', links.length, `<ul class="links">${links.map((l) => `<li class="it" data-q="${q(l.title, l.kind)}"><a href="${esc(l.url)}" rel="noreferrer">${esc(l.title)}</a><span class="dim">${esc(l.kind)}</span>${l.note ? `<span class="dim">${esc(l.note)}</span>` : ''}</li>`).join('')}</ul>`);

const NAV = [['now', 'Now'], ['goals', 'Goals'], ['roadmap', 'Roadmap'], ['decisions', 'Decisions'], ['questions', 'Questions'], ['asks', 'Asks'], ['people', 'People'], ['glossary', 'Glossary'], ['meetings', 'Meetings'], ['pages', 'Pages'], ['links', 'Links']];

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(company.name)} · company brain</title>
<meta name="description" content="${esc(company.one_liner)}">
<script>(()=>{let t=new URLSearchParams(location.search).get('theme');try{t=/^(dark|light)$/.test(t||'')?t:localStorage.getItem('brain-theme')}catch(e){}if(t)document.documentElement.dataset.theme=t})()</script>
<style>${CSS()}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${config.example ? `<div class="banner">Example brain for <b>${esc(company.name)}</b>, a fictional company. <a href="${REPO_URL}">Get the template</a> and run the <code>brain-setup</code> skill to build yours.</div>` : ''}
<header class="top">
  <div class="wrap top-in">
    <div>
      <p class="kicker">Company brain${company.stage ? ` · ${esc(company.stage)}` : ''}${company.team_size ? ` · ${company.team_size} people` : ''}</p>
      <h1>${esc(company.name)}</h1>
      <p class="tagline">${esc(company.tagline)}</p>
      <p class="oneliner">${esc(company.one_liner)}</p>
    </div>
    <div class="stats" aria-label="At a glance">
      <a href="#decisions"><b>${decisions.filter((d) => d.status === 'active').length}</b><span>decisions in effect</span></a>
      <a href="#questions"><b>${openQs.length}</b><span>open questions</span></a>
      <a href="#roadmap"><b>${cards.filter((c) => c.horizon === 'now').length}</b><span>cards in progress now</span></a>
      <a href="#now"><b>${esc(ago(nowDoc.data.updated))}</b><span>now.md updated</span></a>
    </div>
  </div>
</header>
<nav class="nav" aria-label="Sections">
  <div class="wrap nav-in">
    <ul class="tabs">${NAV.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('')}</ul>
    <div class="tools">
      <label class="search"><span class="sr">Search the brain</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg><input id="q" type="search" placeholder="Search IDs, people, words" autocomplete="off"><kbd>/</kbd></label>
      <button class="theme" type="button" aria-label="Switch between light and dark"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg></button>
    </div>
  </div>
  <p class="wrap results" aria-live="polite"></p>
</nav>
<main id="main" class="wrap">
${nowHtml}
${goalsHtml}
${roadmapHtml}
${decisionsHtml}
${questionsHtml}
${asksHtml}
${peopleHtml}
${glossaryHtml}
${meetingsHtml}
${pagesHtml}
${linksHtml}
</main>
<footer class="wrap foot">
  <p>Generated from the files in this repository by <code>npm run build</code> on ${date(today())}. Edit the files, not this page.</p>
  <p>Made with <a href="${REPO_URL}">company-brain</a>.</p>
</footer>
<script>${JS()}</script>
</body>
</html>
`;

write('site/index.html', html);
console.log(`site/index.html written (${Math.round(html.length / 1024)} KB)`);

function CSS() {
  return `
:root{--bg:#0b0b0c;--s1:#141416;--s2:#1b1b1e;--line:#26262a;--t1:#f4f4f5;--t2:#a8a8b0;--t3:#71717a;--acc:#38bdf8;--acc-bg:rgba(56,189,248,.12);--green:#4ade80;--green-bg:rgba(74,222,128,.12);--red:#f87171;--red-bg:rgba(248,113,113,.12);--amber:#fbbf24;--flash:rgba(56,189,248,.16);
--sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;color-scheme:dark}
@media (prefers-color-scheme:light){:root:not([data-theme=dark]){--bg:#fafafa;--s1:#fff;--s2:#f4f4f5;--line:#e4e4e7;--t1:#18181b;--t2:#52525b;--t3:#8a8a93;--acc:#0369a1;--acc-bg:rgba(3,105,161,.08);--green:#15803d;--green-bg:rgba(21,128,61,.09);--red:#b91c1c;--red-bg:rgba(185,28,28,.08);--amber:#b45309;--flash:rgba(3,105,161,.1);color-scheme:light}}
:root[data-theme=light]{--bg:#fafafa;--s1:#fff;--s2:#f4f4f5;--line:#e4e4e7;--t1:#18181b;--t2:#52525b;--t3:#8a8a93;--acc:#0369a1;--acc-bg:rgba(3,105,161,.08);--green:#15803d;--green-bg:rgba(21,128,61,.09);--red:#b91c1c;--red-bg:rgba(185,28,28,.08);--amber:#b45309;--flash:rgba(3,105,161,.1);color-scheme:light}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:128px}
body{margin:0;background:var(--bg);color:var(--t1);font:15px/1.6 var(--sans);-webkit-font-smoothing:antialiased}
a{color:var(--acc);text-decoration:none}a:hover{text-decoration:underline}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:4px}
code,kbd{font-family:var(--mono);font-size:.86em}
h1,h2,h3,p{margin:0}
.wrap{max-width:1120px;margin:0 auto;padding:0 24px}
.skip{position:absolute;left:-999px}.skip:focus{left:16px;top:12px;z-index:9;background:var(--s1);padding:8px 12px;border-radius:8px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.dim{color:var(--t3)}
.banner{padding:10px 24px;text-align:center;font-size:13px;color:var(--t2);background:var(--s2);border-bottom:1px solid var(--line)}
.banner code{color:var(--t1)}
.top{padding:56px 0 36px}
.top-in{display:grid;grid-template-columns:1.35fr 1fr;gap:48px;align-items:end}
.kicker{font:12px/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--t3)}
h1{margin-top:10px;font-size:52px;line-height:1.02;letter-spacing:-.03em;font-weight:600}
.tagline{margin-top:14px;font-size:20px;line-height:1.35;color:var(--acc);letter-spacing:-.01em}
.oneliner{margin-top:10px;max-width:58ch;color:var(--t2)}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.stats a{display:flex;flex-direction:column;gap:2px;padding:16px 18px;background:var(--s1);color:var(--t1);text-decoration:none;transition:background .2s}
.stats a:hover{background:var(--s2)}
.stats b{font-size:26px;line-height:1.1;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.stats span{font-size:12.5px;color:var(--t3)}
.nav{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 84%,transparent);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px);border-bottom:1px solid var(--line)}
.nav-in{display:flex;align-items:center;gap:16px;height:60px}
.tabs{display:flex;gap:2px;margin:0;padding:0 24px 0 0;list-style:none;overflow-x:auto;scrollbar-width:none;flex:1;min-width:0;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 32px),transparent)}
.tabs::-webkit-scrollbar{display:none}
.tabs a{display:block;padding:7px 11px;border-radius:8px;color:var(--t2);font-size:13.5px;white-space:nowrap;text-decoration:none;transition:color .15s,background .15s}
.tabs a:hover{color:var(--t1);background:var(--s2)}
.tabs a.on{color:var(--t1);background:var(--s2)}
.tools{display:flex;align-items:center;gap:8px;flex:none}
.search{position:relative;display:flex;align-items:center}
.search svg{position:absolute;left:10px;width:15px;height:15px;fill:none;stroke:var(--t3);stroke-width:2;stroke-linecap:round}
.search input{width:230px;height:36px;padding:0 34px 0 32px;border-radius:9px;border:1px solid var(--line);background:var(--s1);color:var(--t1);font:13.5px var(--sans);outline:none;transition:border-color .15s,width .25s}
.search input:focus{border-color:var(--acc)}
.search input::-webkit-search-cancel-button{display:none}
.search kbd{position:absolute;right:9px;padding:1px 6px;border:1px solid var(--line);border-radius:5px;color:var(--t3);font-size:11px}
.theme{display:grid;place-items:center;width:36px;height:36px;border-radius:9px;border:1px solid var(--line);background:var(--s1);color:var(--t2);cursor:pointer}
.theme svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.theme:hover{color:var(--t1)}
.results{min-height:0;font-size:12.5px;color:var(--t3)}.results:not(:empty){padding:0 24px 10px}
.sec{padding-top:64px}
.sec-head{display:flex;align-items:baseline;gap:10px;margin-bottom:6px}
h2{font-size:24px;letter-spacing:-.02em;font-weight:600}
.count{font:12px var(--mono);color:var(--t3)}
.lead{margin-bottom:18px;color:var(--t2);font-size:14px}
.sec>.card,.sec>.lanes,.sec>.list,.sec>.teams,.sec>.terms,.sec>.links{margin-top:18px}
.card{border:1px solid var(--line);border-radius:14px;background:var(--s1);padding:22px 24px}
.idtag{flex:none;display:inline-block;padding:1px 7px;border-radius:6px;border:1px solid var(--line);font:11.5px/1.6 var(--mono);color:var(--t2);background:var(--s2)}
a.id{font-family:var(--mono);font-size:.88em;padding:0 3px;border-radius:4px;background:var(--acc-bg)}
a.id:hover{text-decoration:none;filter:brightness(1.15)}
a.file{font-family:var(--mono);font-size:.9em}
.chip{display:inline-block;padding:1px 8px;border-radius:999px;font-size:11.5px;line-height:1.7;color:var(--t2);background:var(--s2)}
.chip--accent{color:var(--acc);background:var(--acc-bg)}.chip--red{color:var(--red);background:var(--red-bg)}.chip--green{color:var(--green);background:var(--green-bg)}
.warn{color:var(--amber)}
.label{display:inline-block;margin-right:6px;font:11px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--t3)}
.src{margin-top:8px;font-size:12px;color:var(--t3)}.src a.id,.src a.file{font-size:.95em}
.prose{color:var(--t2)}.prose h2{font-size:15px;letter-spacing:0;color:var(--t1);margin:22px 0 8px}.prose h2:first-child{margin-top:0}
.prose ul,.prose ol{margin:0;padding-left:20px}.prose li{margin:4px 0}.prose p{margin:8px 0}.prose strong,.prose b{color:var(--t1);font-weight:600}
.prose table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13.5px}.prose th,.prose td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}.prose th{color:var(--t1);font-weight:600}
.prose blockquote{margin:12px 0;padding:10px 14px;border-left:2px solid var(--acc);background:var(--s2);border-radius:0 8px 8px 0}
.prose code{color:var(--t1)}
#now .prose{columns:2;column-gap:48px}#now .prose h2{break-after:avoid}#now .prose ul{break-inside:avoid}
.goal+.goal{margin-top:16px}
.goal-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.goal-head h3{font-size:17px;font-weight:600;letter-spacing:-.01em;flex:1;min-width:200px}
.why{margin-top:8px;color:var(--t2);font-size:14px}
.krs{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:16px}
.kr-top{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.kr-title{flex:1;min-width:180px;font-size:14.5px}
.kr-val{font-size:13.5px;color:var(--t2);font-variant-numeric:tabular-nums}.kr-val b{color:var(--t1);font-weight:600}
.bar{margin-top:8px;height:6px;border-radius:999px;background:var(--s2);overflow:hidden}.bar span{display:block;height:100%;border-radius:inherit;background:var(--acc)}
.kr-meta{margin-top:6px;font-size:12px;color:var(--t3)}
.lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.lane{border:1px solid var(--line);border-radius:14px;background:color-mix(in srgb,var(--s1) 60%,var(--bg));padding:14px}
.lane-h{display:flex;align-items:baseline;gap:8px;font-size:13px;font-weight:600;color:var(--t2);padding:2px 4px 12px}
.lane-list{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.lane-list--done{grid-template-columns:repeat(3,1fr);margin-top:12px}
.rcard{border:1px solid var(--line);border-radius:10px;background:var(--s1);padding:14px}
.rcard-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.rcard h3{margin-top:10px;font-size:14.5px;font-weight:600;letter-spacing:-.005em}
.rcard p{margin-top:4px;font-size:13.5px;color:var(--t2);line-height:1.5}
.rcard-meta{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:10px!important;font-size:12px!important;color:var(--t3)!important}
.more{margin-top:16px}.more>summary{display:inline-flex;align-items:baseline;gap:8px;cursor:pointer;color:var(--t2);font-size:14px;list-style:none;padding:6px 10px;border-radius:8px;border:1px solid var(--line)}
.more>summary::-webkit-details-marker{display:none}.more>summary:hover{color:var(--t1)}
.more[open]>summary{margin-bottom:4px}
.list{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.row{padding:18px 0;border-bottom:1px solid var(--line)}
.row-head{display:flex;align-items:baseline;gap:10px}.row-head h3{flex:1;font-size:15.5px;font-weight:600;letter-spacing:-.005em}.row-head .dim{font-size:12.5px;white-space:nowrap}
.row-main{margin-top:6px;color:var(--t1);max-width:78ch}
.row-why{margin-top:6px;color:var(--t2);font-size:14px;max-width:78ch}
.row-meta{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:8px;font-size:12.5px;color:var(--t3)}
.row--old .row-head h3,.row--old .row-main{color:var(--t3)}
.teams{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.team{border:1px solid var(--line);border-radius:14px;background:var(--s1);padding:16px}
.team h3{font-size:13px;font-weight:600;color:var(--t2);margin-bottom:10px}
.team ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.person{display:flex;gap:12px;align-items:flex-start}
.avatar{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--s2);border:1px solid var(--line);font:600 12px var(--sans);color:var(--t2)}
.pname{font-weight:600;font-size:14px}.prole{font-size:13px;color:var(--t2)}.powns{font-size:12px;color:var(--t3);margin-top:2px}
.terms{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1px;margin:0;background:var(--line);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.term{background:var(--s1);padding:14px 16px}.term dt{font-weight:600}.term dd{margin:4px 0 0;color:var(--t2);font-size:13.5px}
.sub{margin:28px 0 10px;font-size:14px;font-weight:600;color:var(--t2)}
.never{width:100%;border-collapse:collapse;font-size:14px}.never th{text-align:left;font:11px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--t3);padding:8px 10px;border-bottom:1px solid var(--line)}
.never td{padding:10px;border-bottom:1px solid var(--line)}.never s{color:var(--red);text-decoration-thickness:1.5px}
.doc{border:1px solid var(--line);border-radius:12px;background:var(--s1);margin-top:10px}
.doc>summary{display:grid;grid-template-columns:auto auto 1fr;align-items:baseline;gap:4px 12px;padding:14px 18px;cursor:pointer;list-style:none}
.doc>summary::-webkit-details-marker{display:none}
.doc-title{font-weight:600}.doc-sum{grid-column:1/-1;color:var(--t2);font-size:13.5px}
.doc[open]>summary{border-bottom:1px solid var(--line)}
.doc>.prose{padding:16px 18px 18px}
.links{list-style:none;padding:0;display:grid;gap:8px}.links li{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
.nores{margin-top:14px;color:var(--t3);font-size:14px}
:target,.flash{animation:flash 1.6s ease-out}
@keyframes flash{0%,30%{background:var(--flash);box-shadow:0 0 0 8px var(--flash)}100%{background:transparent;box-shadow:0 0 0 8px transparent}}
.rcard:target,.rcard.flash{animation:flashc 1.6s ease-out}@keyframes flashc{0%,30%{border-color:var(--acc)}100%{border-color:var(--line)}}
.foot{padding:72px 24px 48px;color:var(--t3);font-size:13px;display:grid;gap:4px}
.hide{display:none!important}
@media (max-width:900px){.top-in{grid-template-columns:1fr;gap:28px}.lanes,.lane-list--done{grid-template-columns:1fr}#now .prose{columns:1}.search input{width:170px}}
@media (max-width:640px){.wrap{padding:0 16px}.top{padding:36px 0 24px}h1{font-size:40px}.tagline{font-size:18px}.nav-in{height:auto;flex-wrap:wrap;padding:10px 0;gap:8px}.tools{width:100%}.search{flex:1}.search input{width:100%}.search kbd{display:none}.tabs{order:2;width:100%;flex:none}html{scroll-padding-top:150px}.row-head{flex-wrap:wrap}.doc>summary{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}:target,.flash,.rcard:target,.rcard.flash{animation:none}}
`;
}

function JS() {
  return `
(()=>{
const root=document.documentElement,input=document.getElementById('q'),results=document.querySelector('.results');
const btn=document.querySelector('.theme');
btn.addEventListener('click',()=>{const dark=getComputedStyle(root).colorScheme.includes('dark');const t=dark?'light':'dark';root.dataset.theme=t;try{localStorage.setItem('brain-theme',t)}catch(e){}});
// Open closed <details> that hold the target, then flash it
function reveal(id){const el=id&&document.getElementById(id);if(!el)return;let p=el.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}if(el.tagName==='DETAILS')el.open=true;el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=decodeURIComponent(a.getAttribute('href').slice(1));const el=document.getElementById(id);if(!el)return;if(input.value){input.value='';filter()}if(el.closest('details:not([open])')||el.tagName==='DETAILS'){e.preventDefault();history.pushState(null,'','#'+id);reveal(id)}});
window.addEventListener('hashchange',()=>reveal(decodeURIComponent(location.hash.slice(1))));
if(location.hash)setTimeout(()=>reveal(decodeURIComponent(location.hash.slice(1))),60);
// Search: every item with data-q, all words must match
const items=[...document.querySelectorAll('.it')].map(el=>({el,q:el.dataset.q})),secs=[...document.querySelectorAll('.sec')];
function filter(){const query=input.value.toLowerCase().trim(),words=query.split(/\\s+/).filter(Boolean);let n=0;
items.forEach(({el,q})=>{const hit=!words.length||words.every(w=>q.includes(w));el.classList.toggle('hide',!hit);if(hit)n++;if(hit&&query.length>1){let p=el.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}}});
document.querySelectorAll('.lane,.team,.more').forEach(g=>g.classList.toggle('hide',words.length>0&&!g.querySelector('.it:not(.hide)')));
secs.forEach(s=>{const any=s.querySelector('.it:not(.hide)');s.querySelector('.nores').hidden=!words.length||!!any;s.classList.toggle('hide',words.length>0&&!any)});
results.textContent=words.length?(n?n+' match'+(n===1?'':'es')+' for \\u201c'+input.value.trim()+'\\u201d':'Nothing matches \\u201c'+input.value.trim()+'\\u201d. The brain may not have it yet.'):''}
input.addEventListener('input',filter);
document.addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==input&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();input.focus()}if(e.key==='Escape'&&document.activeElement===input){input.value='';filter();input.blur()}});
// Current section in the nav
const tabs=new Map([...document.querySelectorAll('.tabs a')].map(a=>[a.getAttribute('href').slice(1),a]));
const bar=document.querySelector('.tabs');
const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){tabs.forEach(a=>a.classList.remove('on'));const a=tabs.get(e.target.id);if(a){a.classList.add('on');if(bar.scrollWidth>bar.clientWidth)bar.scrollTo({left:a.offsetLeft-bar.clientWidth/2+a.clientWidth/2,behavior:'smooth'})}}})},{rootMargin:'-45% 0px -50% 0px'});
secs.forEach(s=>io.observe(s));
})();
`;
}
