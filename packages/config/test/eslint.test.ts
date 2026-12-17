import { fileURLToPath } from 'node:url';
import { ESLint, type Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
import node from '../eslint/node.mjs';
import reactNative from '../eslint/react-native.mjs';
import react from '../eslint/react.mjs';

const cwd = fileURLToPath(new URL('..', import.meta.url));

async function ruleIds(config: Linter.Config[], filePath: string, code: string) {
  const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: config });
  const [result] = await eslint.lintText(code, { filePath });
  return result?.messages.map((message) => message.ruleId ?? message.message);
}

const component = (body: string) => `export function Price() {\n${body}\n}\n`;

describe('ESLint presets', () => {
  it('node: keeps the root rules and requires type imports', async () => {
    const code = `import { Stock } from './stock';\nexport const a: any = {} as Stock;\n`;
    expect(await ruleIds(node, 'a.ts', code)).toEqual([
      '@typescript-eslint/consistent-type-imports',
      '@typescript-eslint/no-explicit-any',
    ]);
  });

  it.each([
    ['react', react],
    ['react-native', reactNative],
  ])('%s: checks hooks and accepts JSX without a React import', async (_name, config) => {
    const hook = `import { useState } from 'react';\n`;
    const bad = component('  if (Math.random() > 1) useState(0);\n  return <p />;');
    expect(await ruleIds(config, 'a.tsx', hook + bad)).toEqual(['react-hooks/rules-of-hooks']);
    expect(await ruleIds(config, 'a.tsx', component('  return <p />;'))).toEqual([]);
  });

  it.each([
    ['react', react],
    ['react-native', reactNative],
  ])('%s: treats *.config.js as a Node file', async (_name, config) => {
    const code = `const path = require('node:path');\nmodule.exports = path.join(__dirname);\n`;
    expect(await ruleIds(config, 'metro.config.js', code)).toEqual([]);
  });

  it('react-native: allows require for assets only', async () => {
    const asset = `export const logo = require('./logo.png');\n`;
    const code = `export const fs = require('./helper');\n`;
    expect(await ruleIds(reactNative, 'a.js', asset)).toEqual([]);
    expect(await ruleIds(reactNative, 'a.js', code)).toEqual([
      '@typescript-eslint/no-require-imports',
    ]);
  });

  it('react-native: rejects DOM globals and react-dom', async () => {
    const code = `import 'react-dom/client';\nwindow.alert('hi');\n`;
    expect(await ruleIds(reactNative, 'a.ts', code)).toEqual([
      'no-restricted-imports',
      'no-restricted-globals',
    ]);
    expect(await ruleIds(react, 'a.ts', code)).toEqual([]);
  });
});
