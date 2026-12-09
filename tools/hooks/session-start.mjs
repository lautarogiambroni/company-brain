// SessionStart hook: prints the brain's health so Claude starts every session with it in context.
import { health } from '../health.mjs';

try {
  console.log(health());
} catch (e) {
  console.log(`Company brain: could not read the health summary (${e.message}). Run npm install, then npm run check.`);
}
