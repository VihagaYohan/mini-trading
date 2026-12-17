#!/usr/bin/env node
// Usage: node extract.js <design.op.fig> <outDir>
// Writes:
//   nodes.json   full node list (git-ignored, large)
//   frames.md    every page and top-level frame with size: the design map agents read first
//   tokens.json  variables grouped by mode (Light/Dark) and font families: input for @sarwa/tokens
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { decodeFigFile, guid, toHexAlpha } = require('./fig');

const [input, outDir = 'design/out'] = process.argv.slice(2);
if (!input) {
  console.error('Usage: node extract.js <file.fig> [outDir]');
  process.exit(1);
}

const { message, thumbnail } = decodeFigFile(fs.readFileSync(input));
const nodes = message.nodeChanges;
fs.mkdirSync(outDir, { recursive: true });

const replacer = (_k, v) =>
  typeof v === 'bigint' ? v.toString() : v instanceof Uint8Array ? undefined : v;
fs.writeFileSync(path.join(outDir, 'nodes.json'), JSON.stringify(nodes, replacer));
if (thumbnail) fs.writeFileSync(path.join(outDir, 'thumbnail.png'), thumbnail);

// Frame map
const byId = new Map(nodes.map((n) => [guid(n.guid), n]));
const children = new Map();
for (const n of nodes) {
  const parent = guid(n.parentIndex && n.parentIndex.guid);
  if (!parent) continue;
  if (!children.has(parent)) children.set(parent, []);
  children.get(parent).push(guid(n.guid));
}
const lines = ['# Design map', '', `Generated from \`${path.basename(input)}\`. Do not edit by hand.`, ''];
for (const page of nodes.filter((n) => n.type === 'CANVAS')) {
  const top = (children.get(guid(page.guid)) || []).map((id) => byId.get(id)).filter((n) => n.type !== 'VARIABLE' && n.type !== 'VARIABLE_SET');
  if (!top.length) continue;
  lines.push(`## ${page.name}`, '', '| Frame | Type | Size | Node id |', '|---|---|---|---|');
  for (const f of top) {
    const size = f.size ? `${Math.round(f.size.x)}×${Math.round(f.size.y)}` : '';
    lines.push(`| ${f.name} | ${f.type} | ${size} | ${guid(f.guid)} |`);
  }
  lines.push('');
}
fs.writeFileSync(path.join(outDir, 'frames.md'), lines.join('\n'));

// Variables → tokens
const set = nodes.find((n) => n.type === 'VARIABLE_SET');
const modes = (set && set.variableSetModes ? set.variableSetModes : []).map((m) => ({ id: guid(m.id), name: m.name }));
const fontFamilies = [...new Set(nodes.filter((n) => n.type === 'TEXT' && n.fontName).map((n) => n.fontName.family))].sort();
const tokens = { $source: path.basename(input), modes: modes.map((m) => m.name), fontFamilies, variables: {} };
for (const v of nodes.filter((n) => n.type === 'VARIABLE')) {
  const entries = (v.variableDataValues && v.variableDataValues.entries) || [];
  const values = {};
  entries.forEach((e, i) => {
    const mode = modes.find((m) => m.id === guid(e.modeID)) || modes[i] || { name: `mode${i}` };
    const d = e.variableData && e.variableData.value;
    if (!d) return;
    values[mode.name] = d.colorValue ? toHexAlpha(d.colorValue) : (d.floatValue ?? d.textValue ?? d.boolValue ?? null);
  });
  tokens.variables[v.name] = values;
}
fs.writeFileSync(path.join(outDir, 'tokens.json'), JSON.stringify(tokens, null, 2) + '\n');

console.log(`nodes: ${nodes.length}, variables: ${Object.keys(tokens.variables).length}, out: ${outDir}`);
