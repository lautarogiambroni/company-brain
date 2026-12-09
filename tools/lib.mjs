// Shared helpers: paths, config, YAML registers and Markdown frontmatter.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import YAML from 'yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const abs = (p) => path.join(ROOT, p);
export const exists = (p) => fs.existsSync(abs(p));
export const read = (p) => fs.readFileSync(abs(p), 'utf8');
export const write = (p, text) => {
  fs.mkdirSync(path.dirname(abs(p)), { recursive: true });
  fs.writeFileSync(abs(p), text);
};
export const isMain = (url) => process.argv[1] && url === pathToFileURL(path.resolve(process.argv[1])).href;

export const config = JSON.parse(read('brain.config.json'));

// Register file -> the key that holds its rows
export const REGISTERS = {
  company: 'company',
  people: 'people',
  okrs: 'objectives',
  roadmap: 'cards',
  decisions: 'decisions',
  questions: 'questions',
  asks: 'asks',
  glossary: 'terms',
  links: 'links',
};

// Every ID the brain uses, in prose or in fields
export const ID_RE = /\b(?:OKR-\d+|KR-\d+\.\d+|[DQRA]-\d{2,})\b/g;
// Every path to a page or a meeting, in prose or in fields
export const FILE_RE = /\b(?:meetings|pages)\/[a-z0-9/-]+\.md\b/g;

// The rows of a register, or [] when it is missing or broken
export const rows = (data, name) => (Array.isArray(data[name]?.[REGISTERS[name]]) ? data[name][REGISTERS[name]] : []);

export function parseYaml(file) {
  const doc = YAML.parseDocument(read(file), { prettyErrors: true });
  if (doc.errors.length) throw new Error(doc.errors.map((e) => e.message).join('; '));
  return doc.toJS();
}

export function loadRegisters() {
  const out = {};
  const errors = [];
  for (const name of Object.keys(REGISTERS)) {
    const file = `data/${name}.yml`;
    if (!exists(file)) { errors.push({ file, msg: 'file is missing' }); continue; }
    try { out[name] = parseYaml(file); } catch (e) { errors.push({ file, msg: `YAML does not parse: ${e.message}` }); }
  }
  return { data: out, errors };
}

export function listFiles(dir, ext = '.md') {
  if (!exists(dir)) return [];
  const found = [];
  const walk = (d) => {
    for (const entry of fs.readdirSync(abs(d), { withFileTypes: true })) {
      const p = `${d}/${entry.name}`;
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith(ext)) found.push(p);
    }
  };
  walk(dir);
  return found.sort();
}

function frontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { data: null, body: text };
  try {
    return { data: YAML.parse(m[1]) ?? {}, body: text.slice(m[0].length) };
  } catch (e) {
    return { data: null, body: text.slice(m[0].length), error: `frontmatter does not parse: ${e.message.split('\n')[0]}` };
  }
}

export function readMd(file) {
  const text = read(file);
  return { file, text, ...frontmatter(text) };
}

// Pages, decision rooms and meetings (newest last), as the index and the page list them
export function brainFiles() {
  return {
    pages: listFiles('pages').filter((f) => !f.startsWith('pages/decisions/')),
    rooms: listFiles('pages/decisions'),
    meetings: listFiles('meetings'),
  };
}

// Every brain Markdown file the checks and the page read (inbox, sources and templates are excluded)
export function brainMarkdown() {
  return ['now.md', ...listFiles('pages'), ...listFiles('meetings')].filter(exists).map(readMd);
}

// Walk every string in a parsed register, with a readable path
export function walkStrings(node, cb, trail = '') {
  if (typeof node === 'string') cb(trail, node);
  else if (Array.isArray(node)) node.forEach((v, i) => walkStrings(v, cb, `${trail}[${v && v.id ? v.id : i}]`));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walkStrings(v, cb, trail ? `${trail}.${k}` : k);
}

export const today = () => new Date().toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
export const daysAgo = (d) => daysBetween(String(d), today());
export const isRealDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const isLateAsk = (a) => a.status === 'open' && Boolean(a.due) && a.due < today();
export const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
