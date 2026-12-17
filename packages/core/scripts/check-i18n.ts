// `pnpm i18n:check`: fails when the built-in English and Arabic texts are not ready to ship.
import { findProblems } from '../src/i18n/check';
import { defaultMessages, namespaces } from '../src/i18n/messages';

const problems = findProblems(namespaces);
if (problems.length) {
  console.error(`Translations failed (${problems.length}):\n${problems.join('\n')}`);
  process.exit(1);
}
const count = Object.keys(defaultMessages.en).length;
console.log(`Translations OK (${count} English texts, all with Arabic)`);
