// PostToolUse hook: after an edit to the brain, run the check and hand any errors back to Claude.
// Exit code 2 shows the errors to Claude so it fixes them before moving on.
import { readEditedPath } from './input.mjs';

const BRAIN = /^(data\/|pages\/|meetings\/|now\.md$|brain\.config\.json$)/;

const file = await readEditedPath();
if (BRAIN.test(file)) {
  // Loaded only for brain files: the check pulls in the YAML parser and the schema validator
  const [{ runCheck, fmt }, { plural }] = await Promise.all([import('../check.mjs'), import('../lib.mjs')]);
  const { errors } = runCheck();
  if (errors.length) {
    const shown = errors.slice(0, 12).map((e) => `- ${fmt(e)}`);
    if (errors.length > shown.length) shown.push(`- and ${errors.length - shown.length} more (npm run check)`);
    console.error(`npm run check found ${plural(errors.length, 'problem')} after editing ${file}:\n${shown.join('\n')}`);
    process.exit(2);
  }
}
