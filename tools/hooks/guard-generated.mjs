// PreToolUse hook: blocks hand edits to generated files (index.md, site/).
// Exit code 2 stops the edit and shows the message to Claude.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readEditedPath } from './input.mjs';

const file = await readEditedPath();
if (file) {
  const { generated = [] } = JSON.parse(fs.readFileSync(path.join(ROOT, 'brain.config.json'), 'utf8'));
  const hit = generated.find((g) => (g.endsWith('/') ? file.startsWith(g) : file === g));
  if (hit) {
    console.error(`${file} is generated. Edit its sources instead, then run ${hit === 'index.md' ? 'npm run index' : 'npm run build'}.`);
    process.exit(2);
  }
}
