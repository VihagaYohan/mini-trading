#!/usr/bin/env node
// PostToolUse hook: after Claude edits a file, format it and enforce UI rules.
// Exit code 2 sends stderr back to Claude so it fixes the problem in the same turn.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

let input = '';
process.stdin.on('data', (c) => (input += c));
process.stdin.on('end', () => {
  let file;
  try {
    file = JSON.parse(input)?.tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!file || !existsSync(file)) process.exit(0);

  if (/\.(ts|tsx|js|jsx|mjs|cjs|json|md|ya?ml|css)$/.test(file)) {
    try {
      execFileSync('pnpm', ['exec', 'prettier', '--write', '--log-level', 'warn', file], {
        stdio: 'pipe',
      });
    } catch {
      // Prettier missing (deps not installed) or file ignored: never block on formatting.
    }
  }

  if (/(^|[\\/])(apps|packages[\\/]ui)[\\/].*\.(tsx?|jsx?)$/.test(file)) {
    try {
      execFileSync('node', ['scripts/check-ui-rules.mjs', file], { stdio: 'pipe' });
    } catch (err) {
      process.stderr.write(String(err.stderr || err.stdout || err.message));
      process.exit(2);
    }
  }
  process.exit(0);
});
