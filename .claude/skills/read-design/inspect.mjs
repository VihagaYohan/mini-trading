#!/usr/bin/env node
// Prints a readable layer tree for one frame of the decoded design.
// Usage: node .claude/skills/read-design/inspect.mjs "<frame name>" [--depth N]
import { existsSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const depthArg = args.indexOf('--depth');
const maxDepth = depthArg >= 0 ? Number(args[depthArg + 1]) : 5;
if (!name) {
  console.error('Usage: inspect.mjs "<frame name>" [--depth N]');
  process.exit(1);
}

if (!existsSync('design/out/nodes.json')) {
  console.error('design/out/nodes.json not found. Run `pnpm design:extract` first.');
  process.exit(1);
}
const nodes = JSON.parse(readFileSync('design/out/nodes.json', 'utf8'));
const tokens = JSON.parse(readFileSync('design/out/tokens.json', 'utf8')).variables;
const id = (g) => (g ? `${g.sessionID}:${g.localID}` : null);
const hex = (c) =>
  '#' +
  [c.r, c.g, c.b]
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
// Match colours against the mode the frame is drawn in (frame names contain "Dark" for dark mode).
let mode = 'Light';
const tokenFor = (h) =>
  Object.entries(tokens)
    // Token values may carry opacity (#rrggbbaa); compare the colour only.
    .filter(([, v]) => String(v[mode]).slice(0, 7) === h)
    .map(([k]) => k)
    .sort(
      (a, b) =>
        (a.startsWith('text.') || a.startsWith('bg.') ? -1 : 0) -
        (b.startsWith('text.') || b.startsWith('bg.') ? -1 : 0),
    )
    .slice(0, 3)
    .join('|');

const kids = new Map();
for (const n of nodes) {
  const p = id(n.parentIndex?.guid);
  if (!p) continue;
  if (!kids.has(p)) kids.set(p, []);
  kids.get(p).push(n);
}
for (const list of kids.values())
  list.sort((a, b) => (a.parentIndex.position < b.parentIndex.position ? -1 : 1));

const root = nodes.find((n) => n.name === name && n.type !== 'CANVAS');
if (!root) {
  console.error(`Frame "${name}" not found. See design/out/frames.md`);
  process.exit(1);
}
if (/dark/i.test(name)) mode = 'Dark';

function describe(n) {
  const parts = [`${n.type} "${n.name}"`];
  if (n.size) parts.push(`${Math.round(n.size.x)}×${Math.round(n.size.y)}`);
  if (n.stackMode && n.stackMode !== 'NONE') {
    const pad = [
      n.stackVerticalPadding,
      n.stackPaddingRight,
      n.stackPaddingBottom,
      n.stackHorizontalPadding,
    ]
      .map((v) => v ?? 0)
      .join('/');
    parts.push(`layout:${n.stackMode} gap:${n.stackSpacing ?? 0} pad:${pad}`);
  }
  const fill = (n.fillPaints || []).find((p) => p.type === 'SOLID' && p.visible !== false);
  if (fill?.color) {
    const h = hex(fill.color);
    parts.push(`fill:${h}${tokenFor(h) ? `(${tokenFor(h)})` : ''}`);
  }
  if (n.cornerRadius) parts.push(`radius:${n.cornerRadius}`);
  if (n.type === 'TEXT') {
    if (n.fontName) parts.push(`${n.fontName.family} ${n.fontName.style} ${n.fontSize ?? ''}`);
    const text = n.textData?.characters;
    if (text) parts.push(JSON.stringify(text.length > 60 ? text.slice(0, 57) + '…' : text));
  }
  return parts.join('  ');
}

(function walk(n, depth) {
  console.log('  '.repeat(depth) + describe(n));
  if (depth >= maxDepth) return;
  for (const c of kids.get(id(n.guid)) || []) walk(c, depth + 1);
})(root, 0);
