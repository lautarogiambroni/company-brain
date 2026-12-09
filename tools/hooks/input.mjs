// Shared by the edit hooks: reads the tool call from stdin and returns the edited file's path,
// relative to the repo. No dependencies on purpose: these hooks run on every edit and must stay fast.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function readEditedPath() {
  return new Promise((resolve) => {
    let input = '';
    process.stdin.on('data', (c) => { input += c; });
    process.stdin.on('end', () => {
      let file = '';
      try { file = JSON.parse(input)?.tool_input?.file_path || ''; } catch { /* not a tool call */ }
      resolve(file ? path.relative(ROOT, path.resolve(ROOT, file)).split(path.sep).join('/') : '');
    });
  });
}
