#!/usr/bin/env node
// Used by `pnpm tokens:check` after a sync: fails when the generated files are not what is
// committed (or staged), including new files nobody added.
import { execFileSync } from 'node:child_process';

const PATHS = ['design/out', 'packages/tokens/generated'];
const git = (...args) => execFileSync('git', [...args, '--', ...PATHS], { encoding: 'utf8' });

const untracked = git('ls-files', '--others', '--exclude-standard').trim();
const changes = git('diff');

if (untracked || changes) {
  console.error('Generated tokens do not match the design. Run `pnpm tokens:sync` and commit.');
  if (untracked) console.error(`New files:\n${untracked}`);
  if (changes) console.error(changes);
  process.exit(1);
}
console.log('Generated tokens match the design');
