// npm run reset -- --yes
// Removes the example company (Larchway) and leaves an empty brain that passes the check.
// The brain-setup skill runs this, then fills the brain from an interview.
import fs from 'node:fs';
import { REGISTERS, abs, config, exists, listFiles, parseYaml, write, today, isMain } from './lib.mjs';
import { buildIndex } from './index.mjs';
import YAML from 'yaml';

const yaml = (obj) => YAML.stringify(obj, { lineWidth: 0 });

export function reset() {
  const day = today();
  for (const name of Object.keys(REGISTERS)) {
    const file = `data/${name}.yml`;
    const meta = exists(file) ? parseYaml(file).meta : { title: name, description: '' };
    let doc;
    if (name === 'company') {
      doc = { meta, company: { name: 'Your company', tagline: 'One line on what you do.', one_liner: 'Two lines on what the company does and for whom.', updated: day, source: `npm run reset, ${day}` } };
    } else if (name === 'people') doc = { meta, teams: [], people: [] };
    else if (name === 'roadmap') doc = { meta, themes: [], cards: [] };
    else if (name === 'glossary') doc = { meta, terms: [], never: [] };
    else doc = { meta, [REGISTERS[name]]: [] };
    write(file, yaml(doc));
  }
  for (const f of [...listFiles('meetings'), ...listFiles('pages/decisions')]) fs.rmSync(abs(f));
  write('pages/home.md', `---\ntitle: Your company in one page\nsummary: What the company does, for whom, how it makes money and where it stands.\nupdated: ${day}\n---\n\n# Your company in one page\n\n## What we do\n\n## Who it is for\n\n## How we make money\n\n## Where we stand\n\n## How we work\n`);
  write('now.md', `---\ntitle: Now\nsummary: What is happening this fortnight, what is next, and what is blocked.\nupdated: ${day}\n---\n\n# Now\n\n## Focus\n\n## Next milestones\n\n## Blocked\n\n## Recently decided\n`);
  write('brain.config.json', `${JSON.stringify({ ...config, example: false }, null, 2)}\n`);
  write('index.md', buildIndex());
}

if (isMain(import.meta.url)) {
  if (!process.argv.includes('--yes')) {
    console.log('This deletes the example company: every register row, every meeting and decision room, home.md and now.md.');
    console.log('Run again with --yes to do it: npm run reset -- --yes');
    process.exitCode = 1;
  } else {
    reset();
    console.log('Brain reset. Fill it with the brain-setup skill, or by hand, then run npm run check.');
  }
}
