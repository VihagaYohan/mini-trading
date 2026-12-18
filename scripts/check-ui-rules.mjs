#!/usr/bin/env node
// Guardrail used by the pre-commit hook, the Claude Code hook and CI.
// Fails when UI code in apps/* or packages/ui contains:
//   1. raw colour literals (#hex, rgb(), hsl()) — use @sarwa/tokens instead
//   2. sizes outside the design's scale (text-[13px], fontSize: 13) — use a token or a Text variant
//   3. hard-coded user-facing text in JSX — use t('key') from the i18n layer
// Token source files and tests are exempt. Add `// ui-rules-ignore-line` to silence a deliberate case.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const SCAN_DIRS = ['apps', 'packages/ui'];
const EXEMPT = [
  /packages[\\/]tokens[\\/]/,
  /\.test\.tsx?$/,
  /\.stories\.tsx?$/,
  /[\\/]__tests__[\\/]/,
  /[\\/]node_modules[\\/]/,
  /[\\/](dist|dist-package|storybook-static)[\\/]/,
  /apps[\\/]api[\\/]/,
  // The CMS authoring surface is intentionally English-only; localized copy is edited as content.
  /apps[\\/]cms[\\/]/,
];
const COLOUR = /(#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\()/;
// Arbitrary Tailwind lengths for text, spacing, offsets and corners, and font sizes written as a number.
// Widths and borders have no tokens. Numbers in other style properties and in CSS files are not seen.
const RAW_SIZE =
  /\b(text|leading|[pm][xytbse]?|gap(-[xy])?|space-[xy]|rounded(-[a-z]+)?|inset(-[xy])?|top|bottom|start|end)-\[(length:)?-?[\d.]+(px|rem|em)\]|\bfontSize\s*(:|=\{?)\s*([^,;{}]*[?:]\s*)?['"`]?\d/;
// Text between JSX tags that contains a letter, e.g. <Text>Buy now</Text>
// Requires a closing tag so comparisons like `a > b && c < d` are not flagged.
const JSX_TEXT = />\s*([A-Za-z\u0600-\u06FF][^<>{}=&|]*?)\s*<\//;

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : SCAN_DIRS.flatMap((d) => walk(join(ROOT, d)));

function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((name) => {
    const p = join(dir, name);
    if (/^(node_modules|dist|dist-package|storybook-static)$/.test(name)) return [];
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|jsx?)$/.test(name) ? [p] : [];
  });
}

const problems = [];
for (const file of files) {
  const rel = relative(ROOT, file).split(sep).join('/');
  if (!/^(apps|packages\/ui)\//.test(rel) || EXEMPT.some((re) => re.test(rel))) continue;
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (line.includes('ui-rules-ignore-line') || /^\s*(\/\/|\*|import )/.test(line)) return;
      if (COLOUR.test(line))
        problems.push(`${rel}:${i + 1}  raw colour: use a token from @sarwa/tokens`);
      if (RAW_SIZE.test(line))
        problems.push(`${rel}:${i + 1}  size outside the scale: use a token from @sarwa/tokens`);
      if (/\.(tsx|jsx)$/.test(rel) && JSX_TEXT.test(line))
        problems.push(`${rel}:${i + 1}  hard-coded UI text: use t('…')`);
    });
}

if (problems.length) {
  console.error(`UI rules failed (${problems.length}):\n` + problems.join('\n'));
  process.exit(1);
}
console.log(`UI rules OK (${files.length} files checked)`);
